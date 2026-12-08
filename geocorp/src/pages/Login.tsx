import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/ui/Icon'
import { BrandMark } from '../components/ui/BrandMark'
import { useToast } from '../components/ui/primitives'
import { useStore } from '../lib/store'
import { useI18n, LANGS } from '../lib/i18n'
import { authenticate, passwordStrength, registerAccount, serverKnown } from '../lib/auth'
import { ForgotPasswordDialog } from '../components/PasswordForms'
import { translate, currentLang } from '../lib/i18n'

type Mode = 'signin' | 'register'

/**
 * Sign-in / Create-account — the modern front door.
 *
 * Two modes, one card: sign in with an existing account, or request one.
 * Self-registration creates an INACTIVE account: an administrator approves or
 * rejects it (in-app bell notification / Users screen) before first sign-in.
 */
export function Login() {
  const navigate = useNavigate()
  const toast = useToast()
  const { applyActor, roles, pushNotification } = useStore()
  const { t, lang, setLang } = useI18n()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [roleId, setRoleId] = useState('company-editor')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /** Name of the account that was just requested — renders the pending panel. */
  const [pendingName, setPendingName] = useState<string | null>(null)

  const meter = useMemo(() => passwordStrength(password), [password])

  const [forgotOpen, setForgotOpen] = useState(false)
  /** Why the previous session ended (signed out from another device, password changed…). */
  const [notice] = useState<string | null>(() => {
    try {
      const reason = sessionStorage.getItem('geocorp.signedOutReason')
      sessionStorage.removeItem('geocorp.signedOutReason')
      return reason === 'remote' ? reason : null
    } catch { return null }
  })

  /* authenticate() already opened the session (with the server token). */
  const enter = (account: { id: string; name: string; email: string; roleId: string }) => {
    applyActor({ id: account.id, name: account.name, email: account.email, roleId: account.roleId })
    navigate('/', { replace: true })
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    /* Small delay so the button state reads as a real sign-in attempt. */
    window.setTimeout(async () => {
      setBusy(false)
      if (mode === 'signin') {
        const result = await authenticate(email, password)
        if (!result.ok) {
          setError(
            result.error === 'pending'
              ? t('auth.pendingSignin', 'Your account is awaiting administrator approval. You will be able to sign in once it is approved.')
              : result.error === 'rejected'
                ? t('auth.rejectedSignin', 'This registration was rejected by an administrator. Please contact your administrator for access.')
                : result.error === 'suspended'
                  ? t('auth.suspendedSignin', 'This account is suspended. Please contact your administrator.')
                  : result.error === 'locked'
                    ? t('auth.lockedSignin', 'Too many attempts. Wait {n} seconds and try again.').replace('{n}', String(Math.max(1, Math.ceil(result.retryAfter ?? 30))))
                    : result.error === 'offline'
                      ? t('auth.offlineSignin', 'The GeoCorp server is not reachable and this device has not signed in to this account before. Connect and try again.')
                      : t('auth.invalid', 'Email or password is incorrect. Check them and try again.'),
          )
          return
        }
        toast(result.offline
          ? t('auth.welcomeOffline', 'Signed in offline as {name} — changes are sent when the server is reachable.').replace('{name}', result.account.name.split(' ')[0])
          : t('auth.welcomeBack', 'Welcome back, {name}').replace('{name}', result.account.name.split(' ')[0]))
        enter(result.account)
        return
      }
      if (password !== confirm) {
        setError(t('auth.mismatch', 'Passwords do not match.'))
        return
      }
      const result = await registerAccount({ name, email, password, roleId })
      if (!result.ok) {
        setError(
          result.error === 'exists' ? t('auth.exists', 'An account with this email already exists — sign in instead.')
            : result.error === 'offline' ? t('auth.offlineRegister', 'The GeoCorp server is not reachable. New accounts can only be requested while connected.')
            : result.error === 'password' || result.error === 'policy' ? t('pwd.hint', 'At least 8 characters, with upper- and lower-case letters, a digit and a symbol.')
              : result.error === 'name' ? t('auth.nameRequired', 'Enter your full name.')
                : t('auth.emailInvalid', 'Enter a valid email address.'),
        )
        return
      }
      /* Inactive until an administrator approves it — the server notifies
         every administrator; a browser-only copy notifies locally. */
      if (serverKnown()) { setPendingName(result.account.name); return }
      const roleLabel = roles.find((r) => r.id === result.account.roleId)?.name ?? result.account.roleId
      const lang = currentLang()
      pushNotification({
        title: translate(lang, 'auth.approvalNotifTitle', undefined, 'Registration awaiting approval'),
        body: translate(lang, 'auth.approvalNotifBody', { name: result.account.name, email: result.account.email, role: t(`role.${result.account.roleId}`, roleLabel) }, '{name} ({email}) requested a {role} account.'),
        action: { kind: 'account-approval', accountId: result.account.id, name: result.account.name, email: result.account.email, roleId: result.account.roleId },
      })
      setPendingName(result.account.name)
    }, 350)
  }

  return (
    <div className="auth-page">
      {/* Visual panel */}
      <aside className="auth-visual" aria-hidden="true">
        <div className="auth-visual__grid" />
        <svg className="auth-visual__map" viewBox="0 0 600 520" fill="none">
          <path d="M40 400 C150 320 190 420 300 330 S470 180 560 220" stroke="url(#g1)" strokeWidth="1.5" strokeDasharray="5 7" />
          <path d="M60 120 C180 190 260 90 380 160 S520 300 560 380" stroke="url(#g1)" strokeWidth="1.5" strokeDasharray="5 7" opacity=".55" />
          <defs>
            <linearGradient id="g1" x1="0" y1="0" x2="600" y2="520">
              <stop stopColor="#caa25a" /><stop offset="1" stopColor="#e8dcc0" />
            </linearGradient>
          </defs>
          {[[120, 350], [300, 330], [455, 205], [180, 150], [390, 155]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <circle r="22" fill="#caa25a" opacity=".13" />
              <circle r="9" fill="#caa25a" opacity=".24" />
              <path d="M0 10 C-8 2 -10 -3 -10 -7 A10 10 0 1 1 10 -7 C10 -3 8 2 0 10Z" fill="#caa25a" />
              <circle cy="-6" r="3.6" fill="#241a05" />
            </g>
          ))}
        </svg>
        <div className="auth-visual__content">
          <div className="auth-brand">
            <span className="auth-brand__mark"><BrandMark size={22} /></span>
            <span>
              <strong>GeoCorp GIS</strong>
              <small>{t('app.tagline', 'Offline-first company registry')}</small>
            </span>
          </div>
          <h1>{t('auth.heroTitle', 'Every company. Every location. One clear map.')}</h1>
          <p>{t('auth.heroText', 'Register companies, attach photos and logos, and keep working offline — your data stays on this device and syncs when you are back.')}</p>
          <ul className="auth-points">
            <li><Icon name="pin" size={15} /> {t('auth.pointMap', 'Interactive map with galleries')}</li>
            <li><Icon name="image" size={15} /> {t('auth.pointMedia', 'Logos & multiple images per company')}</li>
            <li><Icon name="shield" size={15} /> {t('auth.pointRoles', 'Roles & permissions on every action')}</li>
          </ul>
          <div className="auth-stats">
            <span><strong>{t('auth.statSyncValue', 'Live')}</strong><small>{t('auth.statSync', 'Sync across devices')}</small></span>
            <span><strong>12</strong><small>{t('auth.statPhotos', 'Photos / record')}</small></span>
            <span><strong>100%</strong><small>{t('auth.statOffline', 'Offline ready')}</small></span>
          </div>
        </div>
      </aside>

      {/* Form panel */}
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
          <div className="auth-tabs" role="tablist" aria-label={t('auth.title', 'Account')}>
            <button type="button" role="tab" aria-selected={mode === 'signin'} data-active={mode === 'signin' || undefined}
              onClick={() => { setMode('signin'); setError(null) }}>
              <Icon name="user" size={14} /> {t('auth.signIn', 'Sign in')}
            </button>
            <button type="button" role="tab" aria-selected={mode === 'register'} data-active={mode === 'register' || undefined}
              onClick={() => { setMode('register'); setError(null) }}>
              <Icon name="plus" size={14} /> {t('auth.createAccount', 'Create account')}
            </button>
          </div>

          {pendingName ? (
            <div className="auth-pending" role="status">
              <span className="auth-pending__icon"><Icon name="clock" size={30} /></span>
              <h2>{t('auth.pendingTitle', 'Request received')}</h2>
              <p className="auth-sub">{t('auth.pendingBody', '{name}, your account was created but is not active yet. An administrator has been notified and will approve or reject your request.').replace('{name}', pendingName)}</p>
              <button type="button" className="btn btn--primary btn--lg auth-submit" onClick={() => { setPendingName(null); setMode('signin'); setPassword(''); setConfirm(''); setError(null) }}>
                {t('auth.backToSignIn', 'Back to sign in')}
                <Icon name="arrowRight" size={15} />
              </button>
            </div>
          ) : (
          <>
          <h2>{mode === 'signin' ? t('auth.welcomeTitle', 'Welcome back') : t('auth.joinTitle', 'Add your account')}</h2>
          <p className="auth-sub">
            {mode === 'signin'
              ? t('auth.signInSub', 'Sign in to continue to your workspace.')
              : t('auth.registerSubApproval', 'Request an account — an administrator approves it before your first sign-in.')}
          </p>

          <form onSubmit={submit} className="auth-form" noValidate>
            {mode === 'register' && (
              <label className="auth-field">
                <span>{t('auth.fullName', 'Full name')}</span>
                <span className="auth-input"><Icon name="user" size={15} />
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('auth.placeholderName')} autoComplete="name" autoFocus={mode === 'register'} />
                </span>
              </label>
            )}

            <label className="auth-field">
              <span>{t('field.email', 'Email address')}</span>
              <span className="auth-input"><Icon name="mail" size={15} />
                <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('ph.email')} autoComplete="email" autoFocus={mode === 'signin'} />
              </span>
            </label>

            <label className="auth-field">
              <span>{t('auth.password', 'Password')}</span>
              <span className="auth-input"><Icon name="shield" size={15} />
                <input type={show ? 'text' : 'password'} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
                <button type="button" className="auth-eye" onClick={() => setShow((v) => !v)}
                  aria-label={show ? t('action.hide', 'Hide') : t('action.show', 'Show')}>
                  <Icon name={show ? 'eyeOff' : 'eye'} size={15} />
                </button>
              </span>
              {mode === 'register' && password && (
                <span className="auth-meter" data-score={meter.score}>
                  <span className="auth-meter__bar"><span style={{ width: `${(meter.score / 5) * 100}%` }} /></span>
                  <small>{meter.label}</small>
                </span>
              )}
            </label>

            {mode === 'register' && (
              <>
                <label className="auth-field">
                  <span>{t('auth.confirmPassword', 'Confirm password')}</span>
                  <span className="auth-input"><Icon name="check" size={15} />
                    <input type={show ? 'text' : 'password'} dir="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                      placeholder="••••••••" autoComplete="new-password" />
                  </span>
                </label>
                <label className="auth-field">
                  <span>{t('users.role', 'Role')}</span>
                  <span className="auth-input"><Icon name="shield" size={15} />
                    <select value={roleId} onChange={(e) => setRoleId(e.target.value)} aria-label={t('users.role', 'Role')}>
                      {roles.map((r) => <option key={r.id} value={r.id}>{t(`role.${r.id}`, r.name)}</option>)}
                    </select>
                  </span>
                </label>
              </>
            )}

            {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
            {notice && !error && mode === 'signin' && (
              <p className="auth-error" role="status" style={{ color: 'var(--fg-muted)' }}>
                <Icon name="info" size={14} /> {t('auth.signedOutRemote', 'You were signed out on this device (signed out elsewhere, password changed, or account changed by an administrator). Please sign in again.')}
              </p>
            )}

            <button type="submit" className="btn btn--primary btn--lg auth-submit" disabled={busy}>
              {busy
                ? t('auth.pleaseWait', 'Please wait…')
                : mode === 'signin' ? t('auth.signIn', 'Sign in') : t('auth.createAccount', 'Create account')}
              <Icon name="arrowRight" size={15} />
            </button>
          </form>

          {mode === 'signin' && (
            <p className="auth-switch" style={{ marginTop: 'var(--sp-2)' }}>
              <button type="button" onClick={() => setForgotOpen(true)}>{t('pwd.forgotLink', 'Forgot password?')}</button>
            </p>
          )}
          <p className="auth-switch">
            {mode === 'signin' ? (
              <>{t('auth.noAccount', 'New to GeoCorp?')} <button type="button" onClick={() => setMode('register')}>{t('auth.createAccount', 'Create account')}</button></>
            ) : (
              <>{t('auth.haveAccount', 'Already have an account?')} <button type="button" onClick={() => setMode('signin')}>{t('auth.signIn', 'Sign in')}</button></>
            )}
          </p>
          <p className="auth-note"><Icon name="database" size={12} /> {t('auth.localNote', 'Accounts and data are saved on this device and synced with your GeoCorp server.')}</p>
          </>
          )}
        </div>
      </main>
      <ForgotPasswordDialog open={forgotOpen} onClose={() => setForgotOpen(false)} initialEmail={email} />
    </div>
  )
}
