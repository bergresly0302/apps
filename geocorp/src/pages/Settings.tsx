import { useEffect, useState } from 'react'
import { Badge, Button, Card, ConfirmDialog, Field, PageHeader, Segmented, ToggleRow, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useStore, DEFAULT_APPEARANCE, DEFAULT_FORM_LAYOUT } from '../lib/store'
import { useGuardedAction } from '../components/ui/PermissionGate'
import { resetThisBrowser } from '../lib/browserReset'
import { useI18n, useT, LANGS } from '../lib/i18n'
import { InterfaceEditor } from '../components/inspector/InterfaceEditor'
import { NavigationEditor } from '../components/inspector/NavigationEditor'
import { SectionManager } from '../components/SectionManager'
import { VerifyDataButton } from '../components/VerifyData'
import { flushProfile, getProfileStatus, onProfileStatus, PROFILE_KEYS } from '../lib/profileFile'
import { allocateStorage, ALLOCATE_TARGET_GB, storageInfo, deviceDiskInfo } from '../lib/rasterLayers'
import { useDevicePrefs, setDevicePrefs } from '../lib/devicePrefs'
import { SessionsList } from '../components/SessionsList'
import { buildDiagnostics, testConnection, type ConnectionReport } from '../lib/diagnostics'
import { SampleDataCard } from '../components/SampleData'

type Section = 'appearance' | 'formLayout' | 'interface' | 'navigation' | 'organization' | 'offline' | 'notifications' | 'security' | 'about'

const sections: { id: Section; label: string; i18n: string; icon: Parameters<typeof Icon>[0]['name'] }[] = [
  { id: 'appearance', label: 'Appearance', i18n: 'settings.appearance', icon: 'sun' },
  { id: 'formLayout', label: 'Form layout', i18n: 'settings.formLayout', icon: 'grid' },
  { id: 'interface', label: 'Interface', i18n: 'settings.interface', icon: 'eyedropper' },
  { id: 'navigation', label: 'Navigation', i18n: 'settings.navigation', icon: 'menu' },
  { id: 'organization', label: 'Organization', i18n: 'settings.organization', icon: 'building' },
  { id: 'offline', label: 'Offline & storage', i18n: 'settings.offline', icon: 'database' },
  { id: 'notifications', label: 'Notifications', i18n: 'nav.notifications', icon: 'bell' },
  { id: 'security', label: 'Security & session', i18n: 'settings.security', icon: 'shield' },
  { id: 'about', label: 'About', i18n: 'settings.about', icon: 'info' },
]

/** Human-readable byte size for the storage breakdown. */
const mbSize = (n: number) =>
  n >= 1024 ** 3
    ? `${(n / 1024 ** 3).toFixed(1)} GB`
    : n >= 1024 * 1024
      ? `${Math.round(n / 1024 / 1024)} MB`
      : `${Math.max(n > 0 ? 1 : 0, Math.round(n / 1024))} KB`

/** Live status of the project-directory profile file (Settings → Storage). */
function ProfileStorageStatus() {
  const t = useT()
  const toast = useToast()
  const [status, setStatus] = useState(getProfileStatus())
  useEffect(() => onProfileStatus(() => setStatus(getProfileStatus())), [])
  return (
    <div className="stack-2">
      <div className="row-between">
        <span className="row gap-2 t-xs fw-600 t-muted">
          <Icon name="database" size={13} />
          {t('settings.profileFile')}
        </span>
        {status.mode === 'file' ? (
          <Badge tone={status.saving ? 'warning' : status.error ? 'danger' : 'success'}>
            {status.saving
              ? t('settings.profileSaving')
              : status.error
                ? status.error
                : t('settings.profileSaved')}
          </Badge>
        ) : (
          <Badge tone="neutral">{t('settings.profileFallback')}</Badge>
        )}
      </div>
      <div className="row-between t-2xs t-subtle">
        <span>
          {t('settings.profileFilePath')}
          {status.mode === 'file' && status.savedAt
            ? ` · ${t('settings.profileSavedAt').replace('{when}', new Date(status.savedAt).toLocaleTimeString())}`
            : ''}
        </span>
        {status.mode === 'file' && (
          <Button
            size="sm"
            variant="ghost"
            icon="check"
            onClick={() => { void flushProfile({ force: true }).then(() => toast(t('settings.profileSaved'))) }}
          >
            {t('settings.saveNow')}
          </Button>
        )}
      </div>
    </div>
  )
}

export function Settings() {
  const toast = useToast()
  const guard = useGuardedAction()
  const {
    theme, setTheme, density, setDensity, online, companies,
    formLayout, setFormLayout, appearance, setAppearance,
    canAny, resetFormSections, categories, form, organization, setOrganization,
  } = useStore()
  /* Whole-app customization is permission-gated; without the permission the
     two advanced tabs are not shown at all. */
  const canCustomize = canAny(['settings.appearance.manage'])
  const visibleSectionList = sections.filter((sec) => (sec.id === 'interface' || sec.id === 'navigation') ? canCustomize : true)
  const { t, lang, setLang, dir } = useI18n()
  const [section, setSectionState] = useState<Section>(() => {
    const wanted = new URLSearchParams(window.location.search).get('section')
    return sections.some((x) => x.id === wanted) ? (wanted as Section) : 'appearance'
  })
  /* Fall back to Appearance if the current tab was hidden by a role change. */
  const setSection = (next: Section) => setSectionState(next)
  const activeSection: Section = (section === 'interface' || section === 'navigation') && !canCustomize ? 'appearance' : section
  /* Organization profile — stored on the server and shared by every device
     (C5). The form edits a copy; "Save changes" applies it everywhere. */
  const orgFromStore = () => ({
    name: organization.name, country: organization.country, currency: organization.currency || 'USD',
    units: organization.units ?? ('metric' as 'metric' | 'imperial'), dateFormat: organization.dateFormat ?? 'DD MMM YYYY',
  })
  const [org, setOrg] = useState(orgFromStore)
  useEffect(() => { setOrg(orgFromStore()) /* another device saved */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organization])
  const [storage, setStorage] = useState({ autoCache: true, limit: 78, usage: 0, quota: 0, persisted: null as boolean | null })
  const [confirmClear, setConfirmClear] = useState(false)
  const devicePrefs = useDevicePrefs()
  const [conn, setConn] = useState<ConnectionReport | null>(null)
  const [testing, setTesting] = useState(false)
  const runConnectionTest = async () => {
    setTesting(true)
    try {
      const r = await testConnection()
      setConn(r)
      toast(r.ok
        ? t('settings.connOk', 'Server reachable in {ms} ms').replace('{ms}', String(r.ms))
        : t('settings.connFail', 'The GeoCorp server is not reachable from this device'), r.ok ? 'success' : 'error')
    } finally { setTesting(false) }
  }
  const downloadDiagnostics = async () => {
    const report = await buildDiagnostics()
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `geocorp-diagnostics-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    toast(t('settings.diagnosticsSaved', 'Diagnostics saved — no passwords or record contents are included'))
  }

  /* Real device estimate — usage, quota and eviction-protection status. */
  const refreshStorageInfo = async () => {
    const info = await storageInfo()
    const pct = info.usage && info.quota ? Math.min(100, Math.round((info.usage / info.quota) * 100)) : null
    setStorage((s) => ({ ...s, limit: pct ?? s.limit, usage: info.usage ?? 0, quota: info.quota ?? 0, persisted: info.persisted }))
  }
  useEffect(() => { void refreshStorageInfo() }, [])
  /* Device disk behind the local GeoCorp server — maps saved there have no browser limit. */
  const [disk, setDisk] = useState<{ total: number; free: number; mapBytes: number; mapCount: number } | null>(null)
  useEffect(() => { void deviceDiskInfo().then(setDisk).catch(() => {}) }, [])
  const recordsBytes = Object.values(PROFILE_KEYS).reduce(
    (sum, key) => sum + (localStorage.getItem(key)?.length ?? 0),
    0,
  )

  return (
    <main className="page">
      <PageHeader
        eyebrow={t('nav.system')}
        title={t('settings.title')}
        description={t('settings.description')}
      />

      <div className="settings-layout">
        <nav className="settings-nav" aria-label={t('settings.sections')}>
          {visibleSectionList.map((s) => (
            <button key={s.id} className="settings-nav__item" data-active={activeSection === s.id} onClick={() => setSection(s.id)}>
              <Icon name={s.icon} size={15} />
              {t(s.i18n, s.label)}
            </button>
          ))}
          <div className="divider" style={{ margin: 'var(--sp-3) 0' }} />
          <div className="t-2xs t-subtle" style={{ padding: '0 10px', lineHeight: 1.6 }}>
            {t('app.name')} · {t('settings.versionLine')}
          </div>
        </nav>

        <div className="stack-5">
          {activeSection === 'appearance' && (
            <>
              <Card title={t('settings.language')}>
                <div className="stack-4">
                  <p className="t-xs t-subtle">{t('settings.languageHint')}</p>
                  <div className="lang-cards" role="radiogroup" aria-label={t('settings.language')}>
                    {LANGS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        role="radio"
                        aria-checked={lang === l.id}
                        className="lang-card"
                        data-active={lang === l.id || undefined}
                        onClick={() => setLang(l.id)}
                      >
                        <span className="lang-card__native" dir={l.dir}>{l.native}</span>
                        <span className="lang-card__label">{t(`lang.${l.id}`, l.label)}</span>
                        {lang === l.id && <Icon name="check" size={14} style={{ color: 'var(--accent)' }} />}
                      </button>
                    ))}
                  </div>
                  <div className="row-2 t-xs t-subtle">
                    <span>{t('settings.direction')}:</span>
                    <span className="badge badge--soft">{dir === 'rtl' ? t('settings.directionRtl') : t('settings.directionLtr')}</span>
                  </div>
                </div>
              </Card>

              <Card title={t('settings.theme')}>
                <div className="stack-4">
                  <div className="theme-picker">
                    {(['dark', 'light'] as const).map((mode) => (
                      <button key={mode} className="theme-card" data-active={theme === mode} onClick={() => setTheme(mode)}>
                        <span className="theme-card__preview" data-theme-preview={mode}>
                          <span className="theme-card__bar" />
                          <span className="theme-card__body">
                            <span className="theme-card__side" />
                            <span className="theme-card__main">
                              <span /><span /><span />
                            </span>
                          </span>
                        </span>
                        <span className="row-between">
                          <span className="t-sm fw-550">{mode === 'dark' ? t('settings.themeDark') : t('settings.themeLight')}</span>
                          {theme === mode && <Icon name="check" size={13} style={{ color: 'var(--accent)' }} />}
                        </span>
                      </button>
                    ))}
                  </div>
                  <ToggleRow title={t('settings.followSystem')} description={t('settings.followSystemDesc')} checked={appearance.followSystem} onChange={(v) => setAppearance({ followSystem: v })} />
                </div>
              </Card>
              <Card title={t('settings.customize')}>
                <div className="stack-4">
                  <p className="t-xs t-subtle">{t('settings.customizeHint')}</p>

                  <div className="stack-2">
                    <span className="t-xs fw-600 t-muted">{t('settings.accent')}</span>
                    <div className="accent-swatches" role="radiogroup" aria-label={t('settings.accent')}>
                      {([
                        { id: 'teal', color: '#2dd4bf', label: t('settings.accentTeal', 'Teal') },
                        { id: 'brass', color: '#caa25a', label: t('settings.accentBrass', 'Brass') },
                        { id: 'ocean', color: '#38bdf8', label: t('settings.accentOcean', 'Ocean') },
                        { id: 'violet', color: '#a78bfa', label: t('settings.accentViolet', 'Violet') },
                        { id: 'amber', color: '#fbbf24', label: t('settings.accentAmber', 'Amber') },
                        { id: 'rose', color: '#fb7185', label: t('settings.accentRose', 'Rose') },
                        { id: 'emerald', color: '#34d399', label: t('settings.accentEmerald', 'Emerald') },
                      ] as const).map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          className="accent-swatch"
                          role="radio"
                          aria-checked={appearance.accent === a.id}
                          aria-label={a.label}
                          title={a.label}
                          data-active={appearance.accent === a.id}
                          style={{ background: a.color }}
                          onClick={() => setAppearance({ accent: a.id })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.radius')}</span>
                      <Segmented
                        ariaLabel={t('settings.radius')}
                        value={appearance.radius}
                        onChange={(v) => setAppearance({ radius: v })}
                        options={[
                          { value: 'sharp', label: t('settings.radiusSharp', 'Sharp') },
                          { value: 'default', label: t('settings.radiusDefault', 'Default') },
                          { value: 'round', label: t('settings.radiusRound', 'Round') },
                        ]}
                      />
                    </div>
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.uiscale')}</span>
                      <Segmented
                        ariaLabel={t('settings.uiscale')}
                        value={appearance.uiscale}
                        onChange={(v) => setAppearance({ uiscale: v })}
                        options={[
                          { value: 'sm', label: t('settings.formSizeSm', 'Small') },
                          { value: 'md', label: t('settings.formSizeMd', 'Medium') },
                          { value: 'lg', label: t('settings.formSizeLg', 'Large') },
                        ]}
                      />
                      <span className="t-2xs t-subtle">{t('settings.uiscaleHint')}</span>
                    </div>
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.zoom')}</span>
                      <Segmented
                        ariaLabel={t('settings.zoom')}
                        value={appearance.zoom}
                        onChange={(v) => setAppearance({ zoom: v })}
                        options={[
                          { value: '90', label: '90%' },
                          { value: '100', label: '100%' },
                          { value: '110', label: '110%' },
                          { value: '125', label: '125%' },
                        ]}
                      />
                      <span className="t-2xs t-subtle">{t('settings.zoomHint')}</span>
                    </div>
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.motion')}</span>
                      <Segmented
                        ariaLabel={t('settings.motion')}
                        value={appearance.motion}
                        onChange={(v) => setAppearance({ motion: v })}
                        options={[
                          { value: 'full', label: t('settings.motionFull', 'Full') },
                          { value: 'reduced', label: t('settings.motionReduced', 'Reduced') },
                        ]}
                      />
                    </div>
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.elevation')}</span>
                      <Segmented
                        ariaLabel={t('settings.elevation')}
                        value={appearance.elevation}
                        onChange={(v) => setAppearance({ elevation: v })}
                        options={[
                          { value: 'flat', label: t('settings.elevationFlat', 'Flat') },
                          { value: 'default', label: t('settings.elevationDefault', 'Default') },
                          { value: 'deep', label: t('settings.elevationDeep', 'Deep') },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <Button size="sm" variant="ghost" icon="x" onClick={() => { setAppearance({ ...DEFAULT_APPEARANCE }); toast(t('settings.saved')) }}>
                      {t('settings.resetAppearance')}
                    </Button>
                  </div>
                </div>
              </Card>

              <Card title={t('settings.density')}>
                <Segmented
                  ariaLabel={t('settings.density')}
                  value={density}
                  onChange={setDensity}
                  options={[{ value: 'comfortable', label: t('settings.densityComfortable') }, { value: 'compact', label: t('settings.densityCompact') }]}
                />
                <p className="t-xs t-subtle mt-3">
                  {t('settings.densityHint')}
                </p>
              </Card>
              <Card title={t('settings.accessibility')}>
                <div className="stack-2">
                  <ToggleRow title={t('settings.reduceMotion')} description={t('settings.reduceMotionDesc')} checked={appearance.motion === 'reduced'} onChange={(v) => setAppearance({ motion: v ? 'reduced' : 'full' })} />
                  <ToggleRow title={t('settings.contrast')} description={t('settings.contrastDesc')} checked={appearance.contrast} onChange={(v) => setAppearance({ contrast: v })} />
                  <ToggleRow title={t('settings.touchTargets')} description={t('settings.touchTargetsDesc')} checked={appearance.touch} onChange={(v) => setAppearance({ touch: v })} />
                </div>
              </Card>
            </>
          )}

          {activeSection === 'formLayout' && (
            <>
              <Card
                title={t('settings.formLayout')}
                actions={
                  <Button size="sm" variant="ghost" icon="x" onClick={() => { setFormLayout({ ...DEFAULT_FORM_LAYOUT }); toast(t('settings.saved')) }}>
                    {t('settings.formLayoutReset')}
                  </Button>
                }
              >
                <div className="stack-4">
                  <p className="t-xs t-subtle">{t('settings.formLayoutDesc')}</p>
                  <div className="stack-2">
                    <span className="t-xs fw-600 t-muted">{t('settings.formColumns')}</span>
                    <Segmented
                      ariaLabel={t('settings.formColumns')}
                      value={String(formLayout.columns) as '1' | '2' | '3'}
                      onChange={(v) => setFormLayout({ columns: Number(v) as 1 | 2 | 3 })}
                      options={[
                        { value: '1', label: t('settings.formCols1', '1 column') },
                        { value: '2', label: t('settings.formCols2', '2 columns') },
                        { value: '3', label: t('settings.formCols3', '3 columns') },
                      ]}
                    />
                  </div>
                  <div className="form-grid-2">
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.formSize')}</span>
                      <Segmented
                        ariaLabel={t('settings.formSize')}
                        value={formLayout.fieldSize}
                        onChange={(v) => setFormLayout({ fieldSize: v })}
                        options={[
                          { value: 'sm', label: t('settings.formSizeSm', 'Small') },
                          { value: 'md', label: t('settings.formSizeMd', 'Medium') },
                          { value: 'lg', label: t('settings.formSizeLg', 'Large') },
                        ]}
                      />
                    </div>
                    <div className="stack-2">
                      <span className="t-xs fw-600 t-muted">{t('settings.formSpacing')}</span>
                      <Segmented
                        ariaLabel={t('settings.formSpacing')}
                        value={formLayout.spacing}
                        onChange={(v) => setFormLayout({ spacing: v })}
                        options={[
                          { value: 'compact', label: t('settings.formSpacingCompact', 'Compact') },
                          { value: 'comfortable', label: t('settings.formSpacingComfortable', 'Comfortable') },
                          { value: 'relaxed', label: t('settings.formSpacingRelaxed', 'Relaxed') },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="stack-2">
                    <span className="t-xs fw-600 t-muted">{t('settings.formLabels')}</span>
                    <Segmented
                      ariaLabel={t('settings.formLabels')}
                      value={formLayout.labelPosition}
                      onChange={(v) => setFormLayout({ labelPosition: v })}
                      options={[
                        { value: 'top', label: t('settings.formLabelTop', 'Top') },
                        { value: 'inline', label: t('settings.formLabelInline', 'Inline') },
                      ]}
                    />
                  </div>
                  <div className="stack-2">
                    <span className="t-xs fw-600 t-muted">{t('settings.formFieldOrder', 'Field order')}</span>
                    <Segmented
                      ariaLabel={t('settings.formFieldOrder', 'Field order')}
                      value={formLayout.fieldOrder}
                      onChange={(v) => setFormLayout({ fieldOrder: v })}
                      options={[
                        { value: 'builder', label: t('settings.formOrderBuilder', 'Form order') },
                        { value: 'required', label: t('settings.formOrderRequired', 'Required first') },
                        { value: 'alphabetical', label: t('settings.formOrderAlpha', 'Alphabetical') },
                      ]}
                    />
                    <span className="t-2xs t-subtle">{t('settings.formFieldOrderHint', 'Applied to the fields in the Add / edit company panel.')}</span>
                  </div>
                  <div className="divider" />
                  <div className="stack-2">
                    <ToggleRow
                      title={t('settings.formRequiredMarkers', 'Required markers')}
                      description={t('settings.formRequiredMarkersDesc', 'Show an asterisk next to mandatory fields.')}
                      checked={formLayout.showRequired}
                      onChange={(v) => setFormLayout({ showRequired: v })}
                    />
                    <ToggleRow
                      title={t('settings.formHints', 'Helper text')}
                      description={t('settings.formHintsDesc', 'Show the helper hint under each field when one is defined.')}
                      checked={formLayout.showHints}
                      onChange={(v) => setFormLayout({ showHints: v })}
                    />
                  </div>
                </div>
              </Card>

              <Card title={t('settings.sectionsTitle', 'Sections')} actions={
                <Button size="sm" variant="ghost" icon="x" onClick={() => { resetFormSections(); toast(t('settings.saved')) }}>
                  {t('settings.sectionsReset', 'Restore sections')}
                </Button>
              }>
                <div className="stack-4">
                  <p className="t-xs t-subtle">{t('settings.sectionsDesc')}</p>
                  <ToggleRow
                    title={t('settings.formGroupBySections', 'Group fields by section')}
                    description={t('settings.formGroupBySectionsDesc', 'Show section headings inside the Add / edit company panel.')}
                    checked={formLayout.groupBySections}
                    onChange={(v) => setFormLayout({ groupBySections: v })}
                  />
                  <SectionManager />
                </div>
              </Card>

              <Card title={t('settings.preview')}>
                <div className="form-preview" aria-hidden="true">
                  <div
                    className="form-grid-layout"
                    data-cols={formLayout.columns}
                    data-size={formLayout.fieldSize}
                    data-spacing={formLayout.spacing}
                    data-labels={formLayout.labelPosition}
                  >
                    <Field label={t('settings.previewName')} required={formLayout.showRequired} hint={formLayout.showHints ? t('settings.previewNameHint') : undefined}>
                      <input className="input" defaultValue="Nordwind Trading" disabled tabIndex={-1} readOnly />
                    </Field>
                    <Field label={t('settings.previewType')}>
                      <select className="select" disabled tabIndex={-1} defaultValue="Manufacturing">
                        <option>{t('cat.manufacturing')}</option>
                      </select>
                    </Field>
                    <Field label={t('settings.previewCity')}>
                      <input className="input" defaultValue="Sofia" disabled tabIndex={-1} readOnly />
                    </Field>
                    <Field label={t('settings.previewPhone')}>
                      <input className="input" defaultValue="+359 2 555 0184" disabled tabIndex={-1} readOnly />
                    </Field>
                    <div className="form-grid-item" data-span="all">
                      <Field label={t('settings.previewDescription')}>
                        <textarea className="textarea" rows={2} disabled tabIndex={-1} readOnly defaultValue={t('settings.previewDescValue')} />
                      </Field>
                    </div>
                  </div>
                </div>
              </Card>
            </>
          )}

          {activeSection === 'interface' && (
            <Card title={t('settings.interface')}>
              <InterfaceEditor />
            </Card>
          )}

          {activeSection === 'navigation' && (
            <Card title={t('settings.navigation')}>
              <NavigationEditor />
            </Card>
          )}

          {activeSection === 'organization' && (
            <>
              <Card title={t('settings.orgProfile')}>
                <div className="stack-4">
                  <Field label={t('settings.orgName')} htmlFor="org-name">
                    <input id="org-name" className="input" value={org.name} onChange={(e) => setOrg({ ...org, name: e.target.value })} />
                  </Field>
                  <div className="form-grid-2">
                    <Field label={t('common.country')} htmlFor="org-country">
                      <input id="org-country" className="input" value={org.country} onChange={(e) => setOrg({ ...org, country: e.target.value })} />
                    </Field>
                    <Field label={t('settings.currency')} htmlFor="org-cur">
                      <select id="org-cur" className="select" value={org.currency} onChange={(e) => setOrg({ ...org, currency: e.target.value })}>
                        {[...new Set(['USD', 'EUR', 'GBP', 'CHF', 'EGP', 'SAR', 'AED', 'JOD', 'ILS', org.currency].filter(Boolean))].map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </Field>
                  </div>
                  <div className="form-grid-2">
                    <Field label={t('settings.units')}>
                      <Segmented ariaLabel={t('settings.units')} value={org.units} onChange={(v) => setOrg({ ...org, units: v })} options={[{ value: 'metric', label: t('settings.unitsMetric') }, { value: 'imperial', label: t('settings.unitsImperial') }]} />
                    </Field>
                    <Field label={t('settings.dateFormat')} htmlFor="org-date">
                      <select id="org-date" className="select" value={org.dateFormat} onChange={(e) => setOrg({ ...org, dateFormat: e.target.value })}>
                        {['DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'].map((d) => <option key={d}>{d}</option>)}
                      </select>
                    </Field>
                  </div>
                  <div className="row gap-3">
                    <Button variant="primary" icon="check" onClick={() => guard('settings.organization.manage', () => {
                      setOrganization({ ...organization, ...org, name: org.name.trim(), country: org.country.trim() })
                      toast(t('settings.orgSavedEverywhere', 'Saved — every device uses these settings'))
                    })}>{t('action.saveChanges')}</Button>
                    <Button variant="ghost" onClick={() => { setOrg(orgFromStore()); toast(t('settings.discarded'), 'info') }}>{t('action.reset')}</Button>
                  </div>
                </div>
              </Card>
              <Card title={t('settings.registrySummary')}>
                <div className="stack-3">
                  {[
                    [t('nav.companies', 'Companies'), String(companies.filter((c) => !c.archived).length)],
                    [t('nav.categories', 'Categories'), String(categories.length)],
                    [t('settings.formDefinition', 'Form definition'), `${t('forms.companyRegistration', 'Company registration')} v${form.version}`],
                    [t('settings.dataLocation', 'Data location'), t('settings.dataLocationValue', 'This computer — data/ folder of the GeoCorp server')],
                  ].map(([k, v]) => (
                    <div key={k} className="row-between t-xs">
                      <span className="t-subtle">{k}</span>
                      <span className="fw-550">{v}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}

          {activeSection === 'offline' && (
            <>
              <Card title={t('settings.connectivity')}>
                <div className="stack-2">
                  <div className="row-between t-sm" style={{ padding: '6px 0' }}>
                    <span className="t-muted">{t('settings.connection', 'Connection')}</span>
                    <Badge tone={online ? 'success' : 'warning'} dot>{online ? t('header.online') : t('header.offline', 'Offline')}</Badge>
                  </div>
                  <ToggleRow
                    title={t('settings.backgroundSync')}
                    description={t('settings.autoSyncDesc2', 'Send and receive changes automatically. When off, changes stay safely on this device until you press Sync now.')}
                    checked={devicePrefs.autoSync}
                    onChange={(v) => setDevicePrefs({ autoSync: v })}
                  />
                </div>
              </Card>
              <Card title={t('settings.storage')}>
                <div className="stack-4">
                  <ProfileStorageStatus />
                  <div>
                    <div className="row-between" style={{ marginBottom: 6 }}>
                      <span className="t-xs t-muted">{t('settings.storageUsed')}</span>
                      <span className="t-xs t-num">
                        {storage.quota
                          ? t('settings.storageQuotaReal')
                              .replace('{used}', mbSize(storage.usage))
                              .replace('{total}', mbSize(storage.quota))
                          : t('settings.storageQuota', { n: storage.limit })}
                      </span>
                    </div>
                    <div className="form-progress">
                      <span style={{ width: `${storage.limit}%`, background: storage.limit > 85 ? 'var(--danger)' : undefined }} />
                    </div>
                  </div>
                  <div className="storage-breakdown">
                    {[
                      { label: t('settings.storageCompanyRecords'), value: mbSize(recordsBytes), color: 'var(--accent)' },
                      { label: t('settings.storageTotalUsed'), value: mbSize(storage.usage), color: '#a78bfa' },
                      { label: t('settings.storageTotalQuota'), value: mbSize(storage.quota), color: '#60a5fa' },
                      ...(disk ? [
                        { label: t('settings.storageDiskFree', 'Device disk — free'), value: mbSize(disk.free), color: '#34d399' },
                        { label: t('settings.storageDiskTotal', 'Device disk — total'), value: mbSize(disk.total), color: '#10b981' },
                        { label: t('settings.storageDiskMaps', 'Maps saved on the device disk'), value: `${disk.mapCount} · ${mbSize(disk.mapBytes)}`, color: '#059669' },
                      ] : []),
                    ].map((s) => (
                      <div key={s.label} className="row-between t-xs">
                        <span className="row" style={{ gap: 7 }}>
                          <span style={{ width: 7, height: 7, borderRadius: 2, background: s.color }} />
                          <span className="t-muted">{s.label}</span>
                        </span>
                        <span className="t-num">{s.value}</span>
                      </div>
                    ))}
                    <div className="row-between t-xs">
                      <span className="row" style={{ gap: 7 }}>
                        <span style={{ width: 7, height: 7, borderRadius: 2, background: storage.persisted ? 'var(--success)' : 'var(--warning)' }} />
                        <span className="t-muted">
                          {storage.persisted ? t('settings.storagePersisted') : t('settings.storageNotPersisted')}
                        </span>
                      </span>
                      {storage.persisted === false && (
                        <Button
                          size="sm"
                          variant="ghost"
                          icon="shield"
                          onClick={() => {
                            void allocateStorage(ALLOCATE_TARGET_GB).then((result) => {
                              toast(
                                result.granted
                                  ? t('settings.storageTargetGranted', 'Persistent browser storage was requested with a 100.0 GB target. The browser reports {quota}; it controls the actual quota, and this does not increase RAM.')
                                      .replace('{quota}', result.quota == null ? t('settings.storageUnknown', 'unavailable') : mbSize(result.quota))
                                  : t('settings.storageTargetDenied', 'The browser did not grant persistent storage. The browser controls its quota based on device capacity; this website cannot force 100.0 GB.'),
                                result.granted ? 'success' : 'warning',
                              )
                              void refreshStorageInfo()
                            })
                          }}
                        >
                          {t('settings.storageProtect')}
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="t-2xs t-subtle" style={{ margin: 0, lineHeight: 1.6 }}>
                    {t('settings.storageQuotaExplain', 'The available quota is set by the browser from the free space on this device’s disk — a website cannot raise it directly. Protecting storage can increase it. For larger maps, use “Save to device disk” on the Offline maps page: those files are limited only by the disk’s free space.')}
                  </p>
                  <div className="row gap-3">
                    <Button variant="secondary" icon="trash" onClick={() => setConfirmClear(true)}>{t('settings.resetBrowser', 'Clear this browser’s data')}</Button>
                    <VerifyDataButton />
                  </div>
                </div>
              </Card>
              <SampleDataCard />
            </>
          )}

          {activeSection === 'notifications' && (
            <Card title={t('settings.notifications')}>
              <div className="stack-2">
                <p className="t-xs t-subtle">{t('settings.notifDeviceHint', 'These choices apply to this device.')}</p>
                <ToggleRow title={t('settings.syncConflicts')} description={t('settings.syncConflictsDesc')} checked={devicePrefs.conflictNotify} onChange={(v) => setDevicePrefs({ conflictNotify: v })} />
                <ToggleRow title={t('settings.importCompletion')} description={t('settings.importCompletionDesc')} checked={devicePrefs.importNotify} onChange={(v) => setDevicePrefs({ importNotify: v })} />
                <ToggleRow title={t('settings.storageWarnings')} description={t('settings.storageWarningsDesc', 'Warn at 80% of the device quota')} checked={devicePrefs.storageWarn} onChange={(v) => setDevicePrefs({ storageWarn: v })} />
              </div>
            </Card>
          )}

          {activeSection === 'security' && (
            <>
              <Card title={t('settings.session')}>
                <div className="stack-4">
                  <Field label={t('settings.autoSignout')} hint={t('settings.autoSignoutDesc')}>
                    <Segmented
                      ariaLabel={t('settings.sessionTimeout', 'Session timeout')}
                      value={devicePrefs.idleSignOut}
                      onChange={(v) => setDevicePrefs({ idleSignOut: v })}
                      options={[
                        { value: '15', label: t('settings.min15', '15 min') }, { value: '30', label: t('settings.min30', '30 min') },
                        { value: '60', label: t('settings.hour1', '1 hour') }, { value: 'never', label: t('settings.never', 'Never') },
                      ]}
                    />
                  </Field>
                </div>
              </Card>
              <Card title={t('settings.activeSessions')}>
                <p className="t-xs t-subtle" style={{ marginBottom: 'var(--sp-3)' }}>{t('settings.sessionsHint', 'Every device signed in to your account. Sign out one you no longer use — it returns to the sign-in page within moments.')}</p>
                <SessionsList />
              </Card>
            </>
          )}

          {activeSection === 'about' && (
            <>
              <Card title={t('settings.application')}>
                <div className="stack-3">
                  {[
                    [t('settings.version', 'Version'), typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev'],
                    [t('settings.build', 'Build'), typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev'],
                    [t('settings.runtime', 'Runtime'), t('settings.runtimeValue', 'Web app (PWA) + GeoCorp server on this computer')],
                    [t('settings.engine', 'Engine'), 'React 18 + TypeScript'],
                    [t('settings.offlineStorage', 'Offline storage'), t('settings.offlineStorageValue', 'Server disk (data/) + browser cache')],
                    [t('settings.mapData', 'Map data'), t('settings.mapDataValue', 'Natural Earth (built in) + your map packs')],
                  ].map(([k, v]) => (
                    <div key={k} className="row-between t-xs">
                      <span className="t-subtle">{k}</span>
                      <span className="fw-550">{v}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card title={t('settings.diagnostics')}>
                <div className="stack-3">
                  <div className="row gap-3 flex-wrap">
                    <Button variant="secondary" icon="download" onClick={() => void downloadDiagnostics()}>{t('settings.downloadDiagnostics')}</Button>
                    <Button variant="ghost" icon="refresh" loading={testing} onClick={() => void runConnectionTest()}>{t('settings.testConnection')}</Button>
                  </div>
                  {conn && (
                    <div className="stack-1 t-xs">
                      {[
                        [t('settings.connServer', 'GeoCorp server'), conn.ok ? t('settings.connOkShort', 'Reachable · {ms} ms').replace('{ms}', String(conn.ms)) : t('settings.connDown', 'Not reachable')],
                        [t('settings.connLive', 'Live updates'), conn.live === null ? '—' : conn.live ? t('settings.connLiveOk', 'Connected · {ms} ms').replace('{ms}', String(conn.liveMs ?? 0)) : t('settings.connLiveDown', 'Not connected (changes still arrive every 30 s)')],
                        [t('settings.connSession', 'Your sign-in'), conn.session === null ? '—' : conn.session ? t('settings.connSessionOk', 'Valid') : t('settings.connSessionBad', 'Ended — sign in again')],
                        [t('settings.connDisk', 'Server disk free'), conn.diskFree ?? '—'],
                      ].map(([k, v]) => (
                        <div key={k} className="row-between"><span className="t-subtle">{k}</span><span className="fw-550">{v}</span></div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title={t('settings.resetBrowserTitle', 'Clear everything stored in this browser?')}
        body={t('settings.resetBrowserBody', 'Removes the data GeoCorp cached in this browser: the records copy, maps saved in the browser, layer caches, your sign-in and the offline app files. Data on the GeoCorp server (the data/ folder) is not touched — it loads again right after the page reloads.')}
        confirmLabel={t('settings.resetBrowserConfirm', 'Clear and reload')}
        onConfirm={() => {
          setConfirmClear(false)
          toast(t('settings.resetBrowserBusy', 'Clearing this browser’s data…'), 'info')
          void resetThisBrowser().finally(() => window.location.reload())
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  )
}
