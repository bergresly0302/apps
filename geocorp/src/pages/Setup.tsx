import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { BrandMark } from '../components/ui/BrandMark'
import { useStore } from '../lib/store'
import { useI18n, LANGS, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'
import { passwordPolicyError, passwordStrength, setupFirstAdmin } from '../lib/auth'

/**
 * First start of a new installation: there are no accounts yet, so the first
 * person creates the administrator account (no demo login exists). Shown on
 * /login until an administrator exists on the server.
 */
export function Setup({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate()
  const { applyActor } = useStore()
  const { t, lang, setLang } = useI18n()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const meter = useMemo(() => passwordStrength(password), [password])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) { setError(t('auth.nameRequired', 'Enter your full name.')); return }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim().toLowerCase())) { setError(t('auth.emailInvalid', 'Enter a valid email address.')); return }
    const policy = passwordPolicyError(password)
    if (policy) { setError(localizeMessage(policy, currentLang())); return }
    if (password !== confirm) { setError(t('auth.mismatch', 'Passwords do not match.')); return }
    setBusy(true)
    const result = await setupFirstAdmin({ name, email, password })
    setBusy(false)
    if (!result.ok) {
      setError(result.error === 'exists' || result.error === 'setup-done'
        ? t('setup.alreadyDone', 'An administrator already exists — sign in instead.')
        : result.error === 'offline'
          ? t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.')
          : t('common.failed', 'That did not work — please try again.'))
      if (result.error === 'exists' || result.error === 'setup-done') onDone()
      return
    }
    applyActor({ id: result.account.id, name: result.account.name, email: result.account.email, roleId: result.account.roleId })
    onDone()
    navigate('/', { replace: true })
  }

  return (
    <div className="auth-page">
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-visual__grid" />
        <div className="auth-visual__content">
          <div className="auth-brand">
            <span className="auth-brand__mark"><BrandMark size={22} /></span>
            <span><strong>GeoCorp GIS</strong><small>{t('app.tagline', 'Offline-first company registry')}</small></span>
          </div>
          <h1>{t('setup.heroTitle', 'Welcome — let’s set up your workspace.')}</h1>
          <p>{t('setup.heroText', 'Create the administrator account. You can then invite your team, approve new accounts and manage roles on Users & roles.')}</p>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-topbar">
          <span className="auth-brand auth-brand--compact">
            <span className="auth-brand__mark"><BrandMark size={19} /></span>
            <strong>GeoCorp GIS</strong>
          </span>
          <div className="lang-switch" role="group" aria-label={t('header.language')}>
            {LANGS.map((l) => (
              <button key={l.id} type="button" className="lang-switch__btn" data-active={lang === l.id || undefined}
                aria-pressed={lang === l.id} onClick={() => setLang(l.id)} title={l.label}>
                {l.id === 'ar' ? 'ع' : 'EN'}
              </button>
            ))}
          </div>
        </div>
        <div className="auth-card">
          <h2>{t('setup.title', 'Create the administrator')}</h2>
          <p className="auth-sub">{t('setup.sub', 'This is a new installation with no accounts yet. The account you create here has full access.')}</p>
          <form onSubmit={submit} className="auth-form" noValidate>
            <label className="auth-field">
              <span>{t('auth.fullName', 'Full name')}</span>
              <span className="auth-input"><Icon name="user" size={15} />
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('auth.placeholderName')} autoComplete="name" autoFocus />
              </span>
            </label>
            <label className="auth-field">
              <span>{t('field.email', 'Email address')}</span>
              <span className="auth-input"><Icon name="mail" size={15} />
                <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('ph.email')} autoComplete="email" />
              </span>
            </label>
            <label className="auth-field">
              <span>{t('auth.password', 'Password')}</span>
              <span className="auth-input"><Icon name="shield" size={15} />
                <input type={show ? 'text' : 'password'} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
                <button type="button" className="auth-eye" onClick={() => setShow((v) => !v)} aria-label={show ? t('action.hide', 'Hide') : t('action.show', 'Show')}>
                  <Icon name={show ? 'eyeOff' : 'eye'} size={15} />
                </button>
              </span>
              {password && (
                <span className="auth-meter" data-score={meter.score}>
                  <span className="auth-meter__bar"><span style={{ width: `${(meter.score / 5) * 100}%` }} /></span>
                  <small>{meter.label}</small>
                </span>
              )}
              <small className="t-2xs t-subtle">{t('pwd.hint', 'At least 8 characters, with upper- and lower-case letters, a digit and a symbol.')}</small>
            </label>
            <label className="auth-field">
              <span>{t('auth.confirmPassword', 'Confirm password')}</span>
              <span className="auth-input"><Icon name="check" size={15} />
                <input type={show ? 'text' : 'password'} dir="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
              </span>
            </label>
            {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
            <button type="submit" className="btn btn--primary btn--lg auth-submit" disabled={busy}>
              {busy ? t('auth.pleaseWait', 'Please wait…') : t('setup.create', 'Create administrator')}
              <Icon name="arrowRight" size={15} />
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
