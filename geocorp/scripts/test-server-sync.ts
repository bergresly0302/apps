/**
 * End-to-end sync tests: legacy-profile migration, the /api/sync
 * pull↔push round-trip through a mocked fetch, per-record LWW on the
 * server, the meta `since` guard on /api/profile, revision monotonicity
 * and the pure client merge. Run: npx tsx scripts/test-server-sync.ts
 */
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { profileMiddleware, readProfile, type ProfileData } from './profile-store'
import { mergeServerCompanies, pullServerChanges, pushServerChanges } from '../src/lib/serverSync'
import type { Company } from '../src/lib/types'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-sync-test-'))
const realFetch = globalThis.fetch
let passed = 0
let failed = 0

/* The sync cursor lives in localStorage (absent in Node) — give the module
   a Map-backed stand-in so getSyncRev/setSyncRev behave like a browser. */
const cursorStore = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => cursorStore.get(key) ?? null,
  setItem: (key: string, value: string) => void cursorStore.set(key, String(value)),
  removeItem: (key: string) => void cursorStore.delete(key),
}

const ok = async (label: string, fn: () => void | Promise<void>) => {
  await fn()
  passed += 1
  console.log(`  OK ${label}`)
}

const company = (id: string, name: string, updatedAt: string): Company =>
  ({ id, name, updatedAt, companyType: 'partner', importance: 'high', status: 'Active', createdAt: updatedAt, files: [] }) as unknown as Company

async function main() {
  try {
    /* ── 1. one-time migration of the legacy fs profile ───────────────── */
    await ok('legacy profile.json migrates into SQLite once', async () => {
      const legacy: ProfileData = {
        'geocorp.records.v1': { companies: [{ id: 'c-old', name: 'Legacy Co' }], form: { id: 'form-company' } },
        'geocorp.fields.v1': [{ id: 'f1', key: 'region' }],
        'geocorp.categories.v1': [{ id: 'cat1', name: 'West' }],
      }
      fs.mkdirSync(path.join(root, 'data'), { recursive: true })
      /* legacy on-disk shape: `{ savedAt, data }` envelope (see git history) */
      fs.writeFileSync(
        path.join(root, 'data', 'profile.json'),
        JSON.stringify({ savedAt: '2026-11-01T00:00:00.000Z', data: legacy }),
      )
      const got = readProfile(root)
      assert.equal(got.exists, true)
      const data = (got.data ?? {}) as ProfileData
      const records = data['geocorp.records.v1'] as { companies: { id: string }[]; form?: { id: string } }
      assert.deepEqual(records.companies.map((c) => c.id), ['c-old'])
      assert.equal(records.form?.id, 'form-company')
      assert.equal((data['geocorp.fields.v1'] as unknown[]).length, 1)
      /* second read is stable — marker written, no re-import */
      const again = readProfile(root)
      assert.deepEqual((again.data as ProfileData)['geocorp.categories.v1'], [{ id: 'cat1', name: 'West' }])
      /* legacy file kept as backup */
      assert.ok(fs.existsSync(path.join(root, 'data', 'profile.json')))
    })

    /* ── 2. route fetch to the middleware (the "server") ──────────────── */
    const mw = profileMiddleware(root)
    const call = (method: string, url: string, body?: string): Promise<{ status: number; body: string }> =>
      new Promise((resolve) => {
        const req = Readable.from(body !== undefined ? [Buffer.from(body, 'utf8')] : []) as any
        req.url = url
        req.method = method
        const res = new EventEmitter() as any
        res.statusCode = 200
        res.setHeader = () => {}
        res.write = () => true
        res.end = (chunk?: string) => resolve({ status: res.statusCode, body: String(chunk ?? '') })
        mw(req, res, () => resolve({ status: -1, body: 'next' }))
      })
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      const method = (init?.method ?? 'GET').toUpperCase()
      const body = typeof init?.body === 'string' ? init.body : undefined
      const res = await call(method, url, body)
      return {
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        json: async () => JSON.parse(res.body || '{}'),
      } as Response
    }) as typeof fetch

    const revs: number[] = []

    /* ── 3. pull: migrated companies + meta arrive at the client ─────── */
    await ok('pull returns migrated companies and meta with a revision', async () => {
      const pull = await pullServerChanges()
      assert.ok(pull, 'pull should see the server')
      if (!pull) return
      assert.deepEqual(pull.companies.map((c) => c.id), ['c-old'])
      const keys = pull.meta.map((m) => m.key)
      assert.ok(keys.includes('geocorp.fields.v1'))
      assert.ok(keys.includes('geocorp.categories.v1'))
      assert.ok(pull.rev > 0)
      revs.push(pull.rev)
    })

    /* ── 4. push: a new record lands server-side, revision advances ──── */
    await ok('push upserts a new record and bumps the revision', async () => {
      const rev = await pushServerChanges([company('c-old', 'Legacy Co', '2026-11-30T10:00:00.000Z'), company('c-new', 'New Co', '2026-11-30T11:00:00.000Z')])
      assert.ok(rev !== null && rev > revs[0], 'revision must advance')
      if (rev !== null) revs.push(rev)
      const got = readProfile(root)
      const records = (got.data as ProfileData)['geocorp.records.v1'] as { companies: { id: string; name: string }[] }
      assert.deepEqual(records.companies.map((c) => c.id).sort(), ['c-new', 'c-old'])
      /* with the cursor advanced past our push, a pull brings nothing back */
      const again = await pullServerChanges()
      assert.ok(again)
      if (again) assert.deepEqual(again.companies, [])
    })

    /* ── 5. server-side LWW: an older write never clobbers ────────────── */
    await ok('server keeps the newer record when a stale push arrives', async () => {
      const rev = await pushServerChanges([company('c-new', 'STALE NAME', '2026-11-30T09:00:00.000Z')])
      assert.ok(rev !== null)
      if (rev !== null) revs.push(rev)
      const got = readProfile(root)
      const records = (got.data as ProfileData)['geocorp.records.v1'] as { companies: { id: string; name: string }[] }
      assert.equal(records.companies.find((c) => c.id === 'c-new')?.name, 'New Co')
      /* …and a newer write does apply */
      const rev2 = await pushServerChanges([company('c-new', 'Newer Co', '2026-11-30T12:00:00.000Z')])
      assert.ok(rev2 !== null)
      if (rev2 !== null) revs.push(rev2)
      const after = readProfile(root)
      const recs2 = (after.data as ProfileData)['geocorp.records.v1'] as { companies: { id: string; name: string }[] }
      assert.equal(recs2.companies.find((c) => c.id === 'c-new')?.name, 'Newer Co')
    })

    /* ── 6. meta `since` guard: stale boot flush cannot clobber ───────── */
    await ok('profile POST with a stale since() skips envelope meta', async () => {
      const before = readProfile(root)
      const fieldsBefore = JSON.stringify((before.data as ProfileData)['geocorp.fields.v1'])
      const res = await call('POST', '/api/profile', JSON.stringify({
        data: { 'geocorp.fields.v1': [{ id: 'stale', key: 'stale' }] },
        since: 0,
      }))
      assert.equal(res.status, 200)
      /* metaApplied=false tells the client to keep its cursor put so the
         next pull still delivers the server's meta. */
      assert.equal((JSON.parse(res.body) as { metaApplied?: boolean }).metaApplied, false)
      const after = readProfile(root)
      assert.equal(JSON.stringify((after.data as ProfileData)['geocorp.fields.v1']), fieldsBefore, 'fields must be untouched')
      /* a flush that has seen the current revision applies normally */
      const current = await call('GET', '/api/sync?since=999999')
      const revNow = (JSON.parse(current.body) as { rev: number }).rev
      const res2 = await call('POST', '/api/profile', JSON.stringify({
        data: { 'geocorp.fields.v1': [{ id: 'fresh', key: 'fresh' }] },
        since: revNow,
      }))
      assert.equal(res2.status, 200)
      assert.equal((JSON.parse(res2.body) as { metaApplied?: boolean }).metaApplied, true)
      const after2 = readProfile(root)
      assert.deepEqual((after2.data as ProfileData)['geocorp.fields.v1'], [{ id: 'fresh', key: 'fresh' }])
    })

    /* ── 7. revision cursor is monotonic across the whole session ─────── */
    await ok('revisions only ever increase', async () => {
      for (let i = 1; i < revs.length; i += 1) assert.ok(revs[i] > revs[i - 1], `revs[${i}] must exceed revs[${i - 1}]`)
      const res = await call('GET', '/api/sync?since=0')
      const body = JSON.parse(res.body) as { rev: number }
      assert.ok(body.rev >= revs[revs.length - 1])
    })

    /* ── 8. pure client merge ─────────────────────────────────────────── */
    await ok('mergeServerCompanies: newer server wins, older never does', () => {
      const local = [company('a', 'Local A', '2026-11-30T12:00:00.000Z'), company('b', 'Local B', '2026-11-30T10:00:00.000Z')]
      const incoming = [company('a', 'Server A', '2026-11-30T09:00:00.000Z'), company('b', 'Server B', '2026-11-30T11:00:00.000Z'), company('c', 'Server C', '2026-11-30T11:30:00.000Z')]
      const { merged, adopted, changed } = mergeServerCompanies(local, incoming)
      assert.equal(changed, true)
      assert.equal(adopted, 2) /* b (newer) + c (new) */
      assert.equal(merged.find((c) => c.id === 'a')?.name, 'Local A', 'stale server copy must lose')
      assert.equal(merged.find((c) => c.id === 'b')?.name, 'Server B', 'newer server copy must win')
      assert.equal(merged.find((c) => c.id === 'c')?.name, 'Server C')
      const noop = mergeServerCompanies(local, [])
      assert.equal(noop.changed, false)
      assert.equal(noop.merged, local, 'empty pull returns the same reference')
    })
  } finally {
    globalThis.fetch = realFetch
    fs.rmSync(root, { recursive: true, force: true })
  }

  console.log(`\nPASS server sync: ${passed} checks (${failed} failed)`)
  process.exit(failed > 0 ? 1 : 0)
}

void main().catch((err) => {
  console.error('FAIL server sync:', err)
  process.exit(1)
})
