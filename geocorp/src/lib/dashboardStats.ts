import type { Company } from './types'

export type GrowthRange = '30d' | '90d' | '12m'
const DAY = 86_400_000

/**
 * Real growth figures for the Dashboard: records added / changed per bucket
 * over the chosen range, and the change against the previous equal period
 * (null when the previous period had no records — no made-up percentages).
 */
export function growthSeries(companies: Pick<Company, 'createdAt' | 'updatedAt'>[], range: GrowthRange, now = Date.now()) {
  const days = range === '30d' ? 30 : range === '90d' ? 90 : 365
  const buckets = range === '30d' ? 15 : 12
  const span = days * DAY
  const start = now - span
  const size = span / buckets
  const addedSeries = new Array(buckets).fill(0)
  const updatedSeries = new Array(buckets).fill(0)
  let added = 0
  let updated = 0
  let previous = 0
  for (const c of companies) {
    const created = Date.parse(c.createdAt)
    const changed = Date.parse(c.updatedAt)
    if (Number.isFinite(created)) {
      if (created >= start && created <= now) { added += 1; addedSeries[Math.min(buckets - 1, Math.floor((created - start) / size))] += 1 }
      else if (created >= start - span && created < start) previous += 1
    }
    if (Number.isFinite(changed) && changed >= start && changed <= now) { updated += 1; updatedSeries[Math.min(buckets - 1, Math.floor((changed - start) / size))] += 1 }
  }
  const change = previous > 0 ? ((added - previous) / previous) * 100 : null
  return { added, updated, previous, change, addedSeries, updatedSeries }
}
