import { useEffect, useMemo, useState } from 'react'
import { useT } from '../lib/i18n'
import { EXPORT_FIELDS, imageNameBase } from '../lib/dataExchange'
import type { Company } from '../lib/types'

/* v2: naming ships enabled with IP/port/username/password — a fresh key so
   browsers that persisted the old opt-in state pick up the new default. */
export const NAMING_KEY = 'geocorp.imageNaming.v2'

export interface NamingState {
  enabled: boolean
  /** Import-side selection of fields used to rename attachments (export reuses the export column selection). */
  fields: string[]
}

/* Per the product spec the default naming tokens are IP, port, username and
   password (192.168.1.101_80_admin_12345), and naming ships ENABLED so every
   exported attachment — file and folder — carries the password by default. */
const DEFAULT_STATE: NamingState = { enabled: true, fields: ['ipAddress', 'port', 'username', 'password'] }
const LEGACY_DEFAULT_FIELDS = ['name', 'city', 'username', 'password']

export function readNaming(): NamingState {
  try {
    const raw = localStorage.getItem(NAMING_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NamingState>
      return {
        enabled: Boolean(parsed.enabled),
        fields: Array.isArray(parsed.fields)
          ? JSON.stringify(parsed.fields) === JSON.stringify(LEGACY_DEFAULT_FIELDS) ? DEFAULT_STATE.fields : parsed.fields.filter((f) => EXPORT_FIELDS.some((d) => d.key === f))
          : DEFAULT_STATE.fields,
      }
    }
  } catch {
    /* private mode */
  }
  return { ...DEFAULT_STATE }
}

function writeNaming(state: NamingState) {
  try {
    localStorage.setItem(NAMING_KEY, JSON.stringify(state))
  } catch {
    /* private mode */
  }
}

/**
 * Shared state for the field-based image naming feature. Both the import and
 * the export tab render from the same persisted document.
 */
export function useImageNaming(): [NamingState, (update: Partial<NamingState> | ((prev: NamingState) => Partial<NamingState>)) => void] {
  const [state, setState] = useState<NamingState>(readNaming)
  useEffect(() => { writeNaming(state) }, [state])
  const update = (patch: Partial<NamingState> | ((prev: NamingState) => Partial<NamingState>)) =>
    setState((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
  return [state, update]
}

const GROUPS = ['Identity', 'Classification', 'Address', 'Geolocation', 'Contact', 'Access', 'Business', 'Record'] as const

/** The live example basename built from a real record when one is provided. */
function useExample(preview: Partial<Company> | undefined, fields: string[]): string {
  return useMemo(() => imageNameBase(preview ?? {
    id: 'example', name: 'Acme Holding', city: 'Sofia', ipAddress: '192.168.0.1', port: '443', username: 'username', password: 'password',
  }, fields), [preview, fields])
}

/**
 * The one naming control: choose (and persist) which fields rename attached
 * images — used identically on export and on import.
 */
export function ImageNamingControl({ preview, value, onChange }: {
  preview?: Company
  /** Controlled by the parent so export/import read the same state. */
  value: NamingState
  onChange: (patch: Partial<NamingState> | ((prev: NamingState) => Partial<NamingState>)) => void
}) {
  const t = useT()
  const state = value
  const setState = onChange
  const example = useExample(preview, state.fields)
  const toggle = (key: string) =>
    setState((prev) => ({
      fields: prev.fields.includes(key) ? prev.fields.filter((f) => f !== key) : [...prev.fields, key],
    }))

  return (
    <div className="naming-control" data-on={state.enabled || undefined}>
      <label className="export-fields__row" data-on={state.enabled} style={{ cursor: 'pointer' }}>
        <input type="checkbox" checked={state.enabled} onChange={(e) => setState({ enabled: e.target.checked })} />
        <span>
          <span style={{ display: 'block', fontWeight: 550 }}>{t('io.namingTitle', 'Name attached images from field values')}</span>
          <span className="t-2xs t-subtle" style={{ display: 'block', marginTop: 2 }}>
            {t('io.namingDesc', 'Attachments are renamed to the record values of the chosen fields, joined with “_” (e.g. name_city_username_password.jpg).')}
          </span>
        </span>
      </label>
      {state.enabled && (
        <div className="naming-control__body">
          <div className="export-fields naming-control__fields">
            {GROUPS.map((group) => {
              const list = EXPORT_FIELDS.filter((f) => f.group === group)
              if (!list.length) return null
              return (
                <div key={group} className="export-fields__group">
                  <div className="export-fields__head">
                    <span>{t(`export.group.${group.toLowerCase()}`)}</span>
                    <button
                      type="button"
                      className="export-fields__all"
                      onClick={() => {
                        const keys = list.map((f) => f.key)
                        const allOn = keys.every((k) => state.fields.includes(k))
                        setState({
                          fields: allOn
                            ? state.fields.filter((k) => !keys.includes(k))
                            : [...new Set([...state.fields, ...keys])],
                        })
                      }}
                    >
                      {list.every((f) => state.fields.includes(f.key)) ? t('io.groupNone', 'None') : t('io.groupAll', 'All')}
                    </button>
                  </div>
                  {list.map((f) => (
                    <label key={f.key} className="export-fields__row" data-on={state.fields.includes(f.key)}>
                      <input type="checkbox" checked={state.fields.includes(f.key)} onChange={() => toggle(f.key)} />
                      <span>{t(`export.col.${f.key}`, f.label)}</span>
                    </label>
                  ))}
                </div>
              )
            })}
          </div>
          <div className="naming-control__example" dir="ltr">
            <span className="t-2xs t-subtle">{t('io.namingExample', 'Example')}</span>
            <code>{example}.jpg</code>
          </div>
          {state.fields.includes('password') && (
            <p className="naming-control__warn">{t('io.namingPasswordWarn', 'The selection includes the password column — it will appear verbatim in file names.')}</p>
          )}
        </div>
      )}
    </div>
  )
}
