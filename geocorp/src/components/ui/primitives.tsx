import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import clsx from 'clsx'
import { createPortal } from 'react-dom'
import { Icon, type IconName } from './Icon'
import { useI18n, useT } from '../../lib/i18n'
import { localizeMessage } from '../../lib/messages'

/* --------------------------------- Button --------------------------------- */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  icon?: IconName
  iconRight?: IconName
  loading?: boolean
  block?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(
        'btn',
        `btn--${variant}`,
        size !== 'md' && `btn--${size}`,
        block && 'btn--block',
        !children && icon && 'btn--icon',
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <span className="btn__spinner" /> : icon ? <Icon name={icon} size={15} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} size={15} /> : null}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  name: IconName
  label: string
  active?: boolean
  size?: number
}

export function IconButton({ name, label, active, size = 16, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      className={clsx('icon-btn', className)}
      aria-label={label}
      title={label}
      data-active={active || undefined}
      {...rest}
    >
      <Icon name={name} size={size} />
    </button>
  )
}

/* ---------------------------------- Badge --------------------------------- */
type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'violet'

export function Badge({
  tone = 'neutral',
  dot = false,
  children,
  className,
}: {
  tone?: BadgeTone
  dot?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <span className={clsx('badge', `badge--${tone}`, className)}>
      {dot && <span className="badge__dot" />}
      {children}
    </span>
  )
}

/* ---------------------------------- Card ---------------------------------- */
export function Card({
  title,
  actions,
  children,
  className,
  bodyClassName,
  flush = false,
  interactive = false,
  footer,
}: {
  title?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  flush?: boolean
  interactive?: boolean
  footer?: ReactNode
}) {
  return (
    <section className={clsx('card', interactive && 'card--interactive', className)}>
      {(title || actions) && (
        <header className="card__head">
          {title && <h2 className="card__title">{title}</h2>}
          {actions && <div className="row">{actions}</div>}
        </header>
      )}
      <div className={clsx('card__body', flush && 'card__body--flush', bodyClassName)}>{children}</div>
      {footer && <footer className="card__foot">{footer}</footer>}
    </section>
  )
}

/* ---------------------------------- Stat ---------------------------------- */
export function Stat({
  label,
  value,
  meta,
  icon,
  accent,
}: {
  label: string
  value: ReactNode
  meta?: ReactNode
  icon?: IconName
  accent?: string
}) {
  return (
    <div className="stat" style={accent ? ({ '--stat-accent': accent } as React.CSSProperties) : undefined}>
      <div className="stat__label">
        {icon && (
          <span className="stat__icon">
            <Icon name={icon} size={14} />
          </span>
        )}
        {label}
      </div>
      <div className="stat__value">{value}</div>
      {meta && <div className="stat__meta">{meta}</div>}
    </div>
  )
}

/* ---------------------------------- Page ---------------------------------- */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow" style={{ marginBottom: 8 }}>{eyebrow}</div>}
        <div className="page-head__title">
          <h1 className="t-h1">{title}</h1>
        </div>
        {description && <p className="page-head__desc">{description}</p>}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </div>
  )
}

/* ---------------------------------- Field --------------------------------- */
export function Field({
  label,
  hint,
  error,
  required,
  children,
  htmlFor,
  style,
}: {
  label?: ReactNode
  hint?: ReactNode
  error?: string
  required?: boolean
  children: ReactNode
  htmlFor?: string
  style?: React.CSSProperties
}) {
  return (
    <div className="field" style={style}>
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
          {required && <span className="field__req" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="field__error" role="alert">
          <Icon name="warning" size={11} />
          {error}
        </span>
      ) : hint ? (
        <span className="field__hint">{hint}</span>
      ) : null}
    </div>
  )
}

/* --------------------------------- Toggle --------------------------------- */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="toggle"
      disabled={disabled}
      style={disabled ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
      onClick={() => { if (!disabled) onChange(!checked) }}
    />
  )
}

export function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled,
}: {
  title: string
  description?: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="toggle-row">
      <div className="toggle-row__text">
        <div className="t-sm" style={{ fontWeight: 550, color: 'var(--fg)' }}>{title}</div>
        {description && <div className="field__hint mt-1">{description}</div>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} disabled={disabled} />
    </div>
  )
}

/* -------------------------------- Segmented ------------------------------- */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; icon?: IconName }[]
  ariaLabel: string
}) {
  return (
    <div className="segmented" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="segmented__item"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.icon ? <Icon name={o.icon} size={13} /> : null}
          {o.icon ? ' ' : ''}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------- Tabs ---------------------------------- */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T
  onChange: (v: T) => void
  items: { value: T; label: string; count?: number }[]
}) {
  return (
    <div className="tabs" role="tablist">
      {items.map((it) => (
        <button
          key={it.value}
          role="tab"
          type="button"
          className="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
        >
          {it.label}
          {typeof it.count === 'number' && (
            <span className="t-num" style={{ marginLeft: 6, color: 'var(--fg-subtle)' }}>
              {it.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/* ---------------------------------- Empty --------------------------------- */
export function EmptyState({
  icon = 'search',
  title,
  text,
  action,
}: {
  icon?: IconName
  title: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <span className="empty__icon">
        <Icon name={icon} size={20} />
      </span>
      <div className="empty__title">{title}</div>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  )
}

/* -------------------------------- Skeleton -------------------------------- */
export function Skeleton({ w = '100%', h = 12, style }: { w?: number | string; h?: number | string; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ width: w, height: h, ...style }} />
}

/* ---------------------------------- Modal --------------------------------- */
/* Open modals in the order they appeared, so Escape closes only the topmost
   one instead of every nested dialog at once. */
const modalStack: object[] = []

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg' | 'xl'
}) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const stackToken = useRef({})

  useEffect(() => {
    if (!open) return
    modalStack.push(stackToken.current)
    /* Only the topmost dialog reacts — a background modal must never steal
       Escape/Tab while a stacked dialog (discard confirm, field editor…) is up. */
    const topmost = () => modalStack[modalStack.length - 1] === stackToken.current
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && topmost()) onCloseRef.current()
      if (e.key === 'Tab' && topmost() && ref.current) {
        const nodes = ref.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        if (!nodes.length) return
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    /* Move focus into the dialog. Without this, focus stays on the control
       behind the overlay (e.g. the Create button that opened Add Company) —
       Enter then re-activates it and submits the form beneath a stacked
       dialog ("Please correct 2 highlighted fields" out of nowhere). */
    const active = document.activeElement as HTMLElement | null
    if (active && ref.current && !ref.current.contains(active)) {
      ref.current.focus({ preventScroll: true })
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      const i = modalStack.indexOf(stackToken.current)
      if (i >= 0) modalStack.splice(i, 1)
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open) return null
  return (
    /* Backdrop is inert: clicking the dimmed background never closes a
       dialog (data-loss hazard reported for Add Company). Closing happens
       only through explicit actions — Cancel, ✕, or Esc. */
    <div className="overlay">
      <div
        ref={ref}
        tabIndex={-1}
        className={clsx('modal', size === 'lg' && 'modal--lg', size === 'xl' && 'modal--xl')}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="modal__head">
          <div>
            <h2 className="t-h3">{title}</h2>
            {description && (
              <p className="t-sm t-muted" style={{ marginTop: 4 }}>{description}</p>
            )}
          </div>
          <IconButton name="x" label={t('modal.close')} onClick={onClose} />
        </header>
        {children && <div className="modal__body">{children}</div>}
        {footer && <footer className="modal__foot">{footer}</footer>}
      </div>
    </div>
  )
}

/* ---------------------------------- Menu ---------------------------------- */
export function Menu({
  trigger,
  children,
  align = 'end',
}: {
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu' }) => ReactNode
  children: (close: () => void) => ReactNode
  align?: 'start' | 'end'
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<React.CSSProperties>({})
  const hostRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (hostRef.current?.contains(t) || menuRef.current?.contains(t)) return
      setOpen(false)
    }
    /* Keyboard support for role="menu": Escape closes, arrows/Home/End move focus. */
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); return }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
      const menuEl = menuRef.current
      const items = menuEl
        ? Array.from(menuEl.querySelectorAll<HTMLElement>('button.menu__item:not(:disabled), a.menu__item[href], [tabindex].menu__item:not([tabindex="-1"])'))
        : []
      if (!items.length) return
      e.preventDefault()
      const idx = items.indexOf(document.activeElement as HTMLElement)
      let next = 0
      if (e.key === 'ArrowDown') next = idx === -1 ? 0 : (idx + 1) % items.length
      else if (e.key === 'ArrowUp') next = idx === -1 ? items.length - 1 : (idx - 1 + items.length) % items.length
      else if (e.key === 'Home') next = 0
      else next = items.length - 1
      items[next].focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  /* The popover renders in a body portal with fixed coordinates so no ancestor
     (overflow:hidden card, stacking context, transform) can clip or cover it.
     It flips above the trigger when the space below is too small, caps its
     height with internal scroll, and tracks the trigger on scroll/resize. */
  useEffect(() => {
    if (!open) return
    const place = () => {
      const host = hostRef.current
      const menu = menuRef.current
      if (!host) return
      const margin = 8
      if (menu) menu.style.maxHeight = ''
      const hostRect = host.getBoundingClientRect()
      const below = window.innerHeight - hostRect.bottom - margin
      const above = hostRect.top - margin
      const menuH = menu ? menu.getBoundingClientRect().height : 0
      const dropUp = menuH > 0 && !(menuH <= below || below >= above)
      const maxH = Math.max(140, Math.floor(dropUp ? above : below))
      const rtl = getComputedStyle(host).direction === 'rtl'
      const end = align === 'end'
      const css: React.CSSProperties = { position: 'fixed', maxHeight: `${maxH}px` }
      if (dropUp) css.bottom = window.innerHeight - hostRect.top + 6
      else css.top = hostRect.bottom + 6
      if ((end && !rtl) || (!end && rtl)) css.right = Math.max(margin, window.innerWidth - hostRect.right)
      else css.left = Math.max(margin, hostRect.left)
      setPos(css)
    }
    const frame = requestAnimationFrame(place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [open, align])

  return (
    <div className="pos-rel" ref={hostRef}>
      {trigger({
        onClick: () => setOpen((v) => !v),
        'aria-expanded': open,
        'aria-haspopup': 'menu',
      })}
      {open &&
        createPortal(
          <div ref={menuRef} className="menu" role="menu"
            style={{ overflowY: 'auto', overscrollBehavior: 'contain', ...pos } as React.CSSProperties}>
            {children(() => setOpen(false))}
          </div>,
          document.body,
        )}
    </div>
  )
}

/* --------------------------------- Toasts --------------------------------- */
type ToastTone = 'success' | 'error' | 'warning' | 'info'
interface ToastItem {
  id: number
  message: string
  tone: ToastTone
  action?: ToastAction
}
/** Optional button inside a toast — e.g. Undo after a delete (shown for 10 s). */
export interface ToastAction { label: string; onClick: () => void }
export interface ToastOptions { action?: ToastAction; duration?: number }

const ToastCtx = createContext<(message: string, tone?: ToastTone, options?: ToastOptions) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

const toneIcon: Record<ToastTone, IconName> = {
  success: 'check',
  error: 'warning',
  warning: 'warning',
  info: 'info',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useT()
  const { lang } = useI18n()
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const push = useCallback((message: string, tone: ToastTone = 'success', options?: ToastOptions) => {
    const id = ++seq.current
    setItems((prev) => [...prev, { id, message, tone, action: options?.action }])
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), options?.duration ?? (options?.action ? 10_000 : 4200))
  }, [])

  const value = useMemo(() => push, [push])

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="toast-host" aria-live="polite" role="status">
        {items.map((item) => (
          <div key={item.id} className={clsx('toast', `toast--${item.tone}`)}>
            <span className="toast__icon">
              <Icon name={toneIcon[item.tone]} size={12} strokeWidth={2.4} />
            </span>
            <div className="toast__body">{localizeMessage(item.message, lang)}</div>
            {item.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => { setItems((prev) => prev.filter((x) => x.id !== item.id)); item.action?.onClick() }}
              >
                {item.action.label}
              </button>
            )}
            <IconButton
              name="x"
              label={t('toast.dismiss')}
              size={13}
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
            />
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/**
 * Toggle switch — on/off control for anything that shows or hides on the map.
 * Consistent across the layer manager (overlays, reference) and pages.
 * role="switch" + aria-checked for assistive technology.
 */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  /** Accessible name — the visible row label may sit next to it. */
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      data-on={checked || undefined}
      className="switch"
      onClick={() => onChange(!checked)}
    >
      <span className="switch__knob" aria-hidden="true" />
    </button>
  )
}

/* --------------------------------- Helpers -------------------------------- */
export function useDebounced<T>(value: T, delay = 220) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), delay)
    return () => window.clearTimeout(t)
  }, [value, delay])
  return v
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  tone = 'danger',
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  body: ReactNode
  confirmLabel?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}) {
  const t = useT()
  const id = useId()
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>{t('common.cancel')}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} aria-describedby={id}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div id={id} className="t-sm t-muted">{body}</div>
    </Modal>
  )
}
