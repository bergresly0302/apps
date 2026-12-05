import { useEffect, useState } from 'react'
import { Button, Field, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { useT, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'
import { adminSetPassword, issueResetCode, passwordPolicyError, passwordStrength, requestPasswordReset, resetPassword } from '../lib/auth'
import { recordAudit } from '../lib/audit'

/**
 * Change-password form — available to every signed-in member for their own
 * account. Requires the current password, validates the new one, and reports
 * each failure clearly. Passwords are hashed with PBKDF2 (see lib/auth).
 */
export function PasswordChangeForm() {
  const { changePassword, actor } = useStore()
  const toast = useToast()
  const t = useT()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const meter = passwordStrength(next)

  const clear = () => {
    setCurrent('')
    setNext('')
    setConfirm('')
    setError(null)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!current) {
      setError(t('pwd.currentRequired', 'Enter your current password.'))
      return
    }
    if (next !== confirm) {
      setError(t('pwd.mismatch', 'The new password and its confirmation do not match.'))
      return
    }
    const policy = passwordPolicyError(next)
    if (policy) {
      setError(localizeMessage(policy, currentLang()))
      return
    }
    setBusy(true)
    const result = await changePassword(current, next)
    setBusy(false)
    if (!result.ok) {
      setError(
        result.error === 'current'
          ? t('pwd.wrongCurrent', 'Your current password is incorrect. Please try again.')
          : result.error === 'same'
            ? t('pwd.same', 'The new password must be different from the current one.')
            : result.error === 'offline'
              ? t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.')
              : result.error === 'locked'
                ? t('pwd.locked', 'Too many attempts — wait 30 seconds and try again.')
                : localizeMessage(passwordPolicyError(next) ?? 'The new password is too weak.', currentLang()),
      )
      return
    }
    toast(t('pwd.changedOthers', 'Your password was changed. Your other devices were signed out; this one stays signed in.'), 'success')
    clear()
  }

  return (
    <form onSubmit={submit} className="stack-4" noValidate>
      <Field label={t('pwd.current', 'Current password')} required htmlFor="pwd-current"
        error={error && !next && !confirm ? error : undefined}>
        <div className="control-with-add">
          <input
            id="pwd-current"
            className="input"
            dir="ltr"
            type={show ? 'text' : 'password'}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
          <button type="button" className="btn btn--ghost btn--sm option-add-btn" aria-pressed={show}
            onClick={() => setShow((v) => !v)} aria-label={show ? t('action.hide', 'Hide') : t('action.show', 'Show')}>
            <Icon name={show ? 'eyeOff' : 'eye'} size={13} /> {show ? t('action.hide', 'Hide') : t('action.show', 'Show')}
          </button>
        </div>
      </Field>

      <Field label={t('pwd.new', 'New password')} required htmlFor="pwd-new"
        hint={t('pwd.hint', 'At least 8 characters, with upper- and lower-case letters, a digit and a symbol.')}>
        <div className="control-with-add">
          <input
            id="pwd-new"
            className="input"
            dir="ltr"
            type={show ? 'text' : 'password'}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
          <button type="button" className="btn btn--ghost btn--sm option-add-btn" aria-pressed={show}
            onClick={() => setShow((v) => !v)} aria-label={show ? t('action.hide', 'Hide') : t('action.show', 'Show')}>
            <Icon name={show ? 'eyeOff' : 'eye'} size={13} /> {show ? t('action.hide', 'Hide') : t('action.show', 'Show')}
          </button>
        </div>
        {next && (
          <span className="auth-meter" data-score={meter.score}>
            <span className="auth-meter__bar"><span style={{ width: `${(meter.score / 5) * 100}%` }} /></span>
            <small>{meter.label}</small>
          </span>
        )}
      </Field>

      <Field label={t('pwd.confirm', 'Confirm new password')} required htmlFor="pwd-confirm"
        error={error && next === confirm ? undefined : error && Boolean(confirm) ? error : undefined}>
        <input
          id="pwd-confirm"
          className="input"
          dir="ltr"
          type={show ? 'text' : 'password'}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
        />
      </Field>

      {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}

      <div className="row gap-3">
        <Button type="submit" variant="primary" icon="shield" loading={busy}>
          {t('pwd.saveNew', 'Save New Password')}
        </Button>
        <Button type="button" variant="ghost" onClick={clear}>{t('action.cancel', 'Cancel')}</Button>
      </div>
      <p className="t-2xs t-subtle">{t('pwd.signedInAs', 'Changing the password for {email}.').replace('{email}', actor.email)}</p>
    </form>
  )
}

/**
 * Forgot-password recovery.
 *
 * With a GeoCorp server the request goes to the administrators (bell
 * notification + a flag on Users & roles). An administrator then gives the
 * member a one-time 6-digit code (or sets a new password directly); the code
 * is never displayed to whoever typed the email address. A browser-only
 * installation (no server) keeps the on-screen code.
 */
export function ForgotPasswordDialog({ open, onClose, initialEmail = '' }: { open: boolean; onClose: () => void; initialEmail?: string }) {
  const toast = useToast()
  const t = useT()
  const [email, setEmail] = useState(initialEmail)
  const [token, setToken] = useState('')
  const [localCode, setLocalCode] = useState<string | null>(null)
  const [step, setStep] = useState<'request' | 'sent' | 'set'>('request')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open && initialEmail) {
      setEmail(initialEmail)
      setStep('request')
      setError(null)
    }
  }, [open, initialEmail])

  const reset = () => {
    setEmail('')
    setToken('')
    setLocalCode(null)
    setNext('')
    setConfirm('')
    setError(null)
    setStep('request')
  }

  const validEmail = () => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim().toLowerCase())

  const request = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!validEmail()) {
      setError(t('valid.email', 'Enter a valid email address.'))
      return
    }
    setBusy(true)
    const result = await requestPasswordReset(email)
    setBusy(false)
    if (!result.ok) {
      setError(t('pwd.resetUnknown', 'No active account was found for that email address.'))
      return
    }
    if (result.mode === 'local') {
      setLocalCode(result.token)
      setToken(result.token)
      setStep('set')
      return
    }
    setStep('sent')
  }

  const complete = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!validEmail()) {
      setError(t('valid.email', 'Enter a valid email address.'))
      return
    }
    if (!/^\d{6}$/.test(token.trim())) {
      setError(t('pwd.codeFormat', 'Enter the 6-digit code you received from your administrator.'))
      return
    }
    if (next !== confirm) {
      setError(t('pwd.mismatch', 'The new password and its confirmation do not match.'))
      return
    }
    const policy = passwordPolicyError(next)
    if (policy) {
      setError(localizeMessage(policy, currentLang()))
      return
    }
    setBusy(true)
    const result = await resetPassword(email, token, next)
    setBusy(false)
    if (!result.ok) {
      setError(
        result.error === 'expired'
          ? t('pwd.resetExpired', 'That reset code has expired. Request a new one.')
          : result.error === 'offline'
            ? t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.')
            : t('pwd.resetInvalid', 'The reset code is not valid. Check it and try again.'),
      )
      return
    }
    if (localCode) recordAudit({ actor: 'Self-service', action: 'Reset password via recovery', target: email.trim().toLowerCase(), kind: 'access', tone: 'success' })
    toast(t('pwd.resetDone', 'Your password has been reset. You can sign in with the new password.'), 'success')
    onClose()
    setTimeout(reset, 400)
  }

  const close = () => { onClose(); setTimeout(reset, 200) }

  return (
    <Modal
      open={open}
      onClose={close}
      title={t('pwd.forgotTitle', 'Forgot password?')}
      description={t('pwd.forgotDescAdmin', 'Your administrator can give you a one-time code to set a new password.')}
      footer={
        <>
          <Button variant="ghost" onClick={close}>{step === 'sent' ? t('action.close', 'Close') : t('action.cancel', 'Cancel')}</Button>
          {step === 'request' && <Button type="submit" form="forgot-form" variant="primary" icon="mail" loading={busy}>{t('pwd.askAdmin', 'Ask my administrator')}</Button>}
          {step === 'sent' && <Button variant="primary" icon="key" onClick={() => { setStep('set'); setError(null) }}>{t('pwd.haveCode', 'I have a code')}</Button>}
          {step === 'set' && <Button type="submit" form="forgot-set-form" variant="primary" icon="check" loading={busy}>{t('pwd.resetPassword', 'Reset password')}</Button>}
        </>
      }
    >
      {step === 'request' && (
        <form id="forgot-form" onSubmit={request} className="stack-4" noValidate>
          <Field label={t('field.email', 'Email address')} required htmlFor="forgot-email">
            <input id="forgot-email" className="input" dir="ltr" type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder={t('ph.email')} autoComplete="email" />
          </Field>
          {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
          <p className="t-2xs t-subtle">{t('pwd.forgotNoteAdmin', 'Your administrators are notified right away. They give you a 6-digit code (valid for 30 minutes) or a new temporary password.')}</p>
          <button type="button" className="t-xs" style={{ color: 'var(--accent)', background: 'none', alignSelf: 'flex-start' }} onClick={() => { setStep('set'); setError(null) }}>{t('pwd.haveCodeLink', 'I already have a code')}</button>
        </form>
      )}
      {step === 'sent' && (
        <div className="auth-pending" role="status" style={{ padding: 'var(--sp-3)' }}>
          <span className="auth-pending__icon" style={{ width: 34, height: 34 }}><Icon name="check" size={18} /></span>
          <p className="auth-sub" style={{ margin: 0 }}>{t('pwd.requestSent', 'Request sent. Your administrator has been notified and will give you a code.')}</p>
          <p className="t-2xs t-subtle">{t('pwd.requestSentHint', 'When you have the code, choose “I have a code” and set your new password.')}</p>
        </div>
      )}
      {step === 'set' && (
        <form id="forgot-set-form" onSubmit={complete} className="stack-4" noValidate>
          {localCode && (
            <div className="auth-pending" role="status" style={{ padding: 'var(--sp-3)' }}>
              <span className="auth-pending__icon" style={{ width: 34, height: 34 }}><Icon name="key" size={18} /></span>
              <p className="auth-sub" style={{ margin: 0 }}>{t('pwd.codeSent', 'A reset code was generated for {email}.').replace('{email}', email)}</p>
              <div className="auth-code" dir="ltr"><strong>{localCode}</strong></div>
              <p className="t-2xs t-subtle">{t('pwd.localNote', 'This copy runs without a server, so the code is shown here.')}</p>
            </div>
          )}
          <Field label={t('field.email', 'Email address')} required htmlFor="forgot-email2">
            <input id="forgot-email2" className="input" dir="ltr" type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder={t('ph.email')} autoComplete="email" />
          </Field>
          <Field label={t('pwd.resetCode', 'Reset code')} required htmlFor="forgot-token">
            <input id="forgot-token" className="input" dir="ltr" inputMode="numeric" maxLength={6} value={token}
              onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))} placeholder="123456" readOnly={Boolean(localCode)} />
          </Field>
          <Field label={t('pwd.new', 'New password')} required htmlFor="forgot-next"
            hint={t('pwd.hint', 'At least 8 characters, with upper- and lower-case letters, a digit and a symbol.')}>
            <input id="forgot-next" className="input" dir="ltr" type="password" value={next}
              onChange={(e) => setNext(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
          </Field>
          <Field label={t('pwd.confirm', 'Confirm new password')} required htmlFor="forgot-confirm">
            <input id="forgot-confirm" className="input" dir="ltr" type="password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" autoComplete="new-password" />
          </Field>
          {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
        </form>
      )}
    </Modal>
  )
}

/**
 * Administrator: reset a member's password — either set a new (temporary)
 * password directly, or create a one-time code the member enters on the
 * sign-in page. Both sign the member out on every device.
 */
export function AdminPasswordDialog({ account, onClose }: { account: { id: string; name: string; email: string } | null; onClose: () => void }) {
  const t = useT()
  const toast = useToast()
  const [mode, setMode] = useState<'set' | 'code'>('set')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (account) { setMode('set'); setPassword(''); setCode(null); setError(null); setShow(false) }
  }, [account])

  const errorText = (code: string) =>
    code === 'offline' ? t('pwd.offline', 'The GeoCorp server is not reachable. Check the connection and try again.')
      : code === 'forbidden' ? t('gate.forbidden', 'Only administrators can do this.')
        : code === 'policy' ? localizeMessage(passwordPolicyError(password) ?? 'The new password is too weak.', currentLang())
          : t('common.failed', 'That did not work — please try again.')

  const generate = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
    const pick = (set: string) => set[Math.floor(Math.random() * set.length)]
    let out = pick('ABCDEFGHJKLMNPQRSTUVWXYZ') + pick('abcdefghijkmnpqrstuvwxyz') + pick('23456789') + pick('#$%&*!?')
    for (let i = 0; i < 8; i++) out += pick(chars)
    setPassword(out.split('').sort(() => Math.random() - 0.5).join(''))
    setShow(true)
  }

  const submit = async () => {
    if (!account) return
    setError(null)
    setBusy(true)
    if (mode === 'set') {
      const policy = passwordPolicyError(password)
      if (policy) { setBusy(false); setError(localizeMessage(policy, currentLang())); return }
      const r = await adminSetPassword(account.id, password)
      setBusy(false)
      if (!r.ok) { setError(errorText(r.error)); return }
      toast(t('pwd.adminSetDone', 'New password set for {name}. They were signed out on every device.').replace('{name}', account.name), 'success')
      onClose()
      return
    }
    const r = await issueResetCode(account.id)
    setBusy(false)
    if (!r.ok) { setError(errorText(r.error)); return }
    setCode(r.code)
  }

  return (
    <Modal
      open={Boolean(account)}
      onClose={onClose}
      title={t('pwd.adminTitle', 'Reset password')}
      description={account ? `${account.name} · ${account.email}` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{code ? t('action.done', 'Done') : t('action.cancel', 'Cancel')}</Button>
          {!code && <Button variant="primary" icon={mode === 'set' ? 'shield' : 'key'} loading={busy} onClick={() => void submit()}>
            {mode === 'set' ? t('pwd.adminSet', 'Set password') : t('pwd.adminCode', 'Create code')}
          </Button>}
        </>
      }
    >
      <div className="stack-4">
        {!code && (
          <div className="segmented" role="group" aria-label={t('pwd.adminTitle', 'Reset password')}>
            <button type="button" className="segmented__item" aria-pressed={mode === 'set'} onClick={() => setMode('set')}>{t('pwd.adminModeSet', 'Set a new password')}</button>
            <button type="button" className="segmented__item" aria-pressed={mode === 'code'} onClick={() => setMode('code')}>{t('pwd.adminModeCode', 'Give a one-time code')}</button>
          </div>
        )}
        {mode === 'set' && !code && (
          <Field label={t('pwd.new', 'New password')} required htmlFor="admin-pwd"
            hint={t('pwd.adminSetHint', 'Tell the member this password; they can change it on their Profile page. They are signed out everywhere.')}>
            <div className="control-with-add">
              <input id="admin-pwd" className="input" dir="ltr" type={show ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              <button type="button" className="btn btn--ghost btn--sm option-add-btn" onClick={generate}>
                <Icon name="refresh" size={13} /> {t('pwd.generate', 'Generate')}
              </button>
            </div>
          </Field>
        )}
        {mode === 'code' && !code && (
          <p className="t-sm t-muted">{t('pwd.adminCodeHint', 'A 6-digit code valid for 30 minutes. The member enters it on the sign-in page under “Forgot password?” → “I already have a code”.')}</p>
        )}
        {code && (
          <div className="auth-pending" role="status" style={{ padding: 'var(--sp-3)' }}>
            <span className="auth-pending__icon" style={{ width: 34, height: 34 }}><Icon name="key" size={18} /></span>
            <p className="auth-sub" style={{ margin: 0 }}>{t('pwd.adminCodeReady', 'Give this code to {name}. It works once, for 30 minutes.').replace('{name}', account?.name ?? '')}</p>
            <div className="auth-code" dir="ltr">
              <strong>{code}</strong>
              <button type="button" className="t-2xs" style={{ color: 'var(--accent)', background: 'none' }}
                onClick={() => { void navigator.clipboard?.writeText(code); toast(t('pwd.copied', 'Code copied')) }}>
                {t('action.copy', 'Copy')}
              </button>
            </div>
          </div>
        )}
        {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
      </div>
    </Modal>
  )
}
