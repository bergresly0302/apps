import { useEffect, useMemo, useState } from 'react'
import { Icon } from '../ui/Icon'
import {
  CRS_CATALOG, fitTransform, lngLatToWebMercator, type FitOrder, type TransformFit, type ControlPoint,
} from '../../lib/georef'
import { useT } from '../../lib/i18n'

/**
 * Control-points panel — the georeferencing workbench.
 *
 * Capture mode drops numbered pins from map clicks; each point carries typed
 * source-system E/N (prefilled from the click position) and its WGS 84 map
 * position. A polynomial least-squares transform into the map grid
 * (EPSG:3857) is fitted live: order 1 (6-parameter affine) or order 2
 * (12-parameter quadratic, absorbs LAEA/Lambert curvature). Per-point residuals
 * and RMS are reported on the spot.
 */

const MODEL_KEY = 'geocorp.gcp.model.v1'
const loadModel = (): FitOrder => {
  try { return localStorage.getItem(MODEL_KEY) === '2' ? 2 : 1 } catch { return 1 }
}

const BASIS_LABELS: Record<FitOrder, string[]> = {
  1: ['E', 'N', '1'],
  2: ['E²', 'E·N', 'N²', 'E', 'N', '1'],
}

interface Props {
  points: ControlPoint[]
  crs: string
  captureMode: boolean
  onToggleCapture: () => void
  onCrsChange: (crs: string) => void
  onRecomputeAll: () => void
  onUpdatePoint: (id: string, patch: Partial<Pick<ControlPoint, 'srcE' | 'srcN'>>) => void
  onRemovePoint: (id: string) => void
  onClearAll: () => void
  onClose: () => void
}

const fmtM = (v: number) => (Math.abs(v) >= 10 ? v.toFixed(2) : v.toFixed(3))
const fmtCoef = (v: number) => (Math.abs(v) >= 1000 ? v.toPrecision(8) : v.toPrecision(6))

const polyString = (coeffs: number[], order: FitOrder) =>
  BASIS_LABELS[order]
    .map((label, i) => ({ label, v: coeffs[i] }))
    .filter(({ label, v }) => label === '1' || v !== 0)
    .map(({ label, v }, idx) => {
      const sign = v < 0 ? ' − ' : idx === 0 ? '' : ' + '
      const mag = Math.abs(v)
      return label === '1' ? `${sign}${fmtCoef(mag)}` : `${sign}${fmtCoef(mag)}·${label}`
    })
    .join('')

export function GcpPanel({
  points, crs, captureMode, onToggleCapture, onCrsChange, onRecomputeAll,
  onUpdatePoint, onRemovePoint, onClearAll, onClose,
}: Props) {
  const t = useT()
  const [confirmClear, setConfirmClear] = useState(false)
  const [model, setModel] = useState<FitOrder>(loadModel)
  useEffect(() => { try { localStorage.setItem(MODEL_KEY, String(model)) } catch { /* ignore */ } }, [model])

  /* Live least-squares fit over every complete point. */
  const { fit, completeCount, degenerate } = useMemo(() => {
    const complete = points
      .filter((p): p is ControlPoint & { srcE: number; srcN: number } =>
        Number.isFinite(p.srcE) && Number.isFinite(p.srcN))
      .map((p) => {
        const [wx, wy] = lngLatToWebMercator(p.lng, p.lat)
        return { srcE: p.srcE, srcN: p.srcN, wx, wy, id: p.id }
      })
    const min = model === 2 ? 6 : 3
    if (complete.length < min) return { fit: null as TransformFit | null, completeCount: complete.length, degenerate: false }
    const result = fitTransform(complete, model)
    if (!result) return { fit: null as TransformFit | null, completeCount: complete.length, degenerate: true }
    /* Map residuals back onto the original point ids for per-row display. */
    const byId = new Map(complete.map((c, i) => [c.id, result.residuals[i]]))
    return { fit: { ...result, residuals: points.map((p) => byId.get(p.id) ?? NaN) }, completeCount: complete.length, degenerate: false }
  }, [points, model])

  const verdict = fit ? (fit.rms < 1 ? 'excellent' : fit.rms < 10 ? 'good' : 'poor') : null
  const modelHint = model === 2 ? t('gcp.needSix') : t('gcp.needThree')

  return (
    <aside className="gcp-panel" aria-label={t('gcp.title')}>
      <div className="gcp-panel__head">
        <div className="row" style={{ gap: 'var(--sp-2)', minWidth: 0 }}>
          <Icon name="target" size={14} />
          <span className="t-sm fw-600">{t('gcp.title')}</span>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label={t('gcp.close')} title={t('gcp.close')}>
          <Icon name="x" size={13} />
        </button>
      </div>

      <div className="gcp-panel__body">
        <p className="t-xs t-subtle gcp-panel__desc">{t('gcp.description')}</p>

        <button
          type="button"
          className="map-toggle gcp-capture"
          data-on={captureMode}
          aria-pressed={captureMode}
          onClick={onToggleCapture}
        >
          <Icon name="pin" size={13} />
          <span className="t-xs fw-550">{captureMode ? t('gcp.capturing') : t('gcp.capture')}</span>
        </button>

        <div className="gcp-row__grid">
          <label className="gcp-field">
            <span className="t-2xs t-subtle">{t('gcp.crs')}</span>
            <div className="row gap-2">
              <select className="select select--sm flex-1" value={crs} onChange={(e) => onCrsChange(e.target.value)}>
                {CRS_CATALOG.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </select>
              <button className="icon-btn" onClick={onRecomputeAll} title={t('gcp.recompute')} aria-label={t('gcp.recompute')}>
                <Icon name="refresh" size={13} />
              </button>
            </div>
          </label>
          <label className="gcp-field">
            <span className="t-2xs t-subtle">{t('gcp.model')}</span>
            <select className="select select--sm" value={model} onChange={(e) => setModel(Number(e.target.value) === 2 ? 2 : 1)}>
              <option value={1}>{t('gcp.modelAffine')}</option>
              <option value={2}>{t('gcp.modelPoly')}</option>
            </select>
          </label>
        </div>

        {points.length === 0 ? (
          <div className="gcp-empty">
            <Icon name="pin" size={18} />
            <p className="t-xs t-subtle">{t('gcp.empty')}</p>
          </div>
        ) : (
          <div className="gcp-list" role="list">
            {points.map((p, i) => {
              const [wx, wy] = lngLatToWebMercator(p.lng, p.lat)
              const residual = fit ? fit.residuals[i] : NaN
              return (
                <div key={p.id} className="gcp-row" role="listitem">
                  <div className="gcp-row__head">
                    <span className="gcp-pin__badge">{i + 1}</span>
                    <span className="t-2xs t-num t-subtle" dir="ltr">{p.lng.toFixed(5)}, {p.lat.toFixed(5)}</span>
                    <button className="icon-btn" onClick={() => onRemovePoint(p.id)}
                      aria-label={t('gcp.point', 'Control point {n}').replace('{n}', String(i + 1))}>
                      <Icon name="x" size={12} />
                    </button>
                  </div>
                  <div className="gcp-row__grid">
                    <label className="gcp-field">
                      <span className="t-2xs t-subtle">{t('gcp.srcE')}</span>
                      <input
                        className="input input--sm t-num" type="number" step="any" inputMode="decimal"
                        value={p.srcE ?? ''} dir="ltr"
                        onChange={(e) => onUpdatePoint(p.id, { srcE: e.target.value === '' ? null : Number(e.target.value) })}
                      />
                    </label>
                    <label className="gcp-field">
                      <span className="t-2xs t-subtle">{t('gcp.srcN')}</span>
                      <input
                        className="input input--sm t-num" type="number" step="any" inputMode="decimal"
                        value={p.srcN ?? ''} dir="ltr"
                        onChange={(e) => onUpdatePoint(p.id, { srcN: e.target.value === '' ? null : Number(e.target.value) })}
                      />
                    </label>
                  </div>
                  <div className="gcp-row__meta">
                    <span className="t-2xs t-subtle" dir="ltr">E {Math.round(wx).toLocaleString('en-US')} · N {Math.round(wy).toLocaleString('en-US')}</span>
                    {Number.isFinite(residual) && (
                      <span className="t-2xs t-num" style={{ color: residual < 1 ? 'var(--success)' : residual < 10 ? 'var(--warning)' : 'var(--danger)' }} dir="ltr">
                        {t('gcp.residual')} {fmtM(residual)} m
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* ------------------------------ Fit result ----------------------------- */}
        {fit ? (
          <div className="gcp-fit" data-verdict={verdict}>
            <div className="row-between">
              <span className="t-2xs t-subtle" style={{ textTransform: 'uppercase', letterSpacing: '0.07em' }}>{t('gcp.rms')}</span>
              <span className="gcp-verdict" data-verdict={verdict}>
                {verdict === 'excellent' ? t('gcp.verdictExcellent') : verdict === 'good' ? t('gcp.verdictGood') : t('gcp.verdictPoor')}
              </span>
            </div>
            <div className="gcp-fit__rms t-num" dir="ltr">{fmtM(fit.rms)} m</div>
            <div className="gcp-fit__row" dir="ltr">
              <span className="t-2xs t-subtle">{t('gcp.mean')} {fmtM(fit.mean)} m</span>
              <span className="t-2xs t-subtle">{t('gcp.maxRes')} {fmtM(fit.max)} m</span>
              <span className="t-2xs t-subtle">n = {completeCount}</span>
            </div>
            <details className="gcp-fit__params">
              <summary className="t-2xs t-subtle">{t('gcp.params')}</summary>
              <code className="t-2xs" dir="ltr">
                X′ = {polyString(fit.coeffsX, fit.order)}<br />
                Y′ = {polyString(fit.coeffsY, fit.order)}
              </code>
            </details>
          </div>
        ) : (
          <p className="t-2xs t-subtle" role="status">{degenerate ? t('gcp.degenerate') : modelHint}</p>
        )}

        {points.length > 0 && (
          <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--sp-2)' }}>
            {confirmClear ? (
              <>
                <span className="t-2xs t-subtle">{t('gcp.clear')}?</span>
                <button className="btn btn--danger btn--sm" onClick={() => { setConfirmClear(false); onClearAll() }}>{t('action.confirm', 'Confirm')}</button>
                <button className="btn btn--ghost btn--sm" onClick={() => setConfirmClear(false)}>{t('action.cancel')}</button>
              </>
            ) : (
              <button className="btn btn--ghost btn--sm" onClick={() => setConfirmClear(true)}>
                <Icon name="trash" size={12} /> {t('gcp.clear')}
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
