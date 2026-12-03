import { useEffect, useState } from 'react'
import { Button, Field, Modal, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useStore } from '../lib/store'
import { useT, currentLang } from '../lib/i18n'
import { localizeMessage } from '../lib/messages'
import { passwordPolicyError, passwordStrength, requestPasswordReset, resetPassword } from '../lib/auth'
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
            : localizeMessage(passwordPolicyError(next) ?? 'The new password is too weak.', currentLang()),
      )
      return
    }
    toast(t('pwd.changed', 'Your password was changed successfully.'), 'success')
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
 * Forgot-password recovery. In this offline demo build there is no mail server,
 * so the one-time reset code is shown in the dialog. The flow still exercises
 * the full token-based recovery path and audits the reset.
 */
export function ForgotPasswordDialog({ open, onClose, initialEmail = '' }: { open: boolean; onClose: () => void; initialEmail?: string }) {
  const toast = useToast()
  const t = useT()
  const [email, setEmail] = useState(initialEmail)
  const [token, setToken] = useState('')
  const [step, setStep] = useState<'request' | 'set'>('request')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  /* Prefill the address when the dialog is opened for a specific account. */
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
    setNext('')
    setConfirm('')
    setError(null)
    setStep('request')
  }

  const request = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim().toLowerCase())) {
      setError(t('valid.email', 'Enter a valid email address.'))
      return
    }
    const result = requestPasswordReset(email)
    if (!result.ok) {
      setError(t('pwd.resetUnknown', 'No active account was found for that email address.'))
      return
    }
    setToken(result.token)
    setStep('set')
  }

  const complete = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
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
          : t('pwd.resetInvalid', 'The reset code is not valid. Check it and try again.'),
      )
      return
    }
    recordAudit({ actor: 'Self-service', action: 'Reset password via recovery', target: email.trim().toLowerCase(), kind: 'access', tone: 'success' })
    toast(t('pwd.resetDone', 'Your password has been reset. You can sign in with the new password.'), 'success')
    onClose()
    setTimeout(reset, 400)
  }

  return (
    <Modal
      open={open}
      onClose={() => { onClose(); setTimeout(reset, 200) }}
      title={t('pwd.forgotTitle', 'Forgot password?')}
      description={t('pwd.forgotDesc', 'Recover access to your account with a one-time reset code.')}
      footer={
        <>
          <Button variant="ghost" onClick={() => { onClose(); setTimeout(reset, 200) }}>{t('action.cancel', 'Cancel')}</Button>
          {step === 'request'
            ? <Button type="submit" form="forgot-form" variant="primary" icon="mail">{t('pwd.sendCode', 'Send reset code')}</Button>
            : <Button type="submit" form="forgot-set-form" variant="primary" icon="check" loading={busy}>{t('pwd.resetPassword', 'Reset password')}</Button>}
        </>
      }
    >
      {step === 'request' ? (
        <form id="forgot-form" onSubmit={request} className="stack-4" noValidate>
          <Field label={t('field.email', 'Email address')} required htmlFor="forgot-email">
            <input id="forgot-email" className="input" dir="ltr" type="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder={t('ph.email')} autoComplete="email" />
          </Field>
          {error && <p className="auth-error" role="alert"><Icon name="warning" size={14} /> {error}</p>}
          <p className="t-2xs t-subtle">{t('pwd.forgotNote', 'We will send a one-time code to the address on file.')}</p>
        </form>
      ) : (
        <form id="forgot-set-form" onSubmit={complete} className="stack-4" noValidate>
          <div className="auth-pending" role="status" style={{ padding: 'var(--sp-3)' }}>
            <span className="auth-pending__icon" style={{ width: 34, height: 34 }}><Icon name="key" size={18} /></span>
            <p className="auth-sub" style={{ margin: 0 }}>{t('pwd.codeSent', 'A reset code was generated for {email}.').replace('{email}', email)}</p>
            <div className="auth-code" dir="ltr">
              <strong>{token}</strong>
              <button type="button" className="t-2xs" style={{ color: 'var(--accent)', background: 'none' }}
                onClick={() => { void navigator.clipboard?.writeText(token); toast(t('pwd.copied', 'Code copied')) }}>
                {t('action.copy', 'Copy')}
              </button>
            </div>
            <p className="t-2xs t-subtle">{t('pwd.demoNote', 'Demo build — no mail server, so the code is shown here.')}</p>
          </div>
          <Field label={t('pwd.resetCode', 'Reset code')} required htmlFor="forgot-token">
            <input id="forgot-token" className="input" dir="ltr" value={token} readOnly />
          </Field>
          <Field label={t('pwd.new', 'New password')} required htmlFor="forgot-next">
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
