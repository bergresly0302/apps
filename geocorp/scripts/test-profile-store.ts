/**
 * §10 — Profile-file storage: envelope round-trip, atomic write, middleware.
 * Run with: npx tsx scripts/test-profile-store.ts
 */
import assert from 'node:assert'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { Readable } from 'node:stream'
import { profileMiddleware, profilePath, readProfile, sendJson, writeProfile } from './profile-store'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-profile-'))
let passed = 0
const ok = async (label: string, fn: () => void | Promise<void>) => {
  await fn()
  passed += 1
  console.log(`  OK ${label}`)
}

type CallResult = { status: number; body: string }

const call = (mw: ReturnType<typeof profileMiddleware>, method: string, url: string, body?: string): Promise<CallResult> =>
  new Promise((resolve) => {
    const req = Readable.from(body !== undefined ? [Buffer.from(body, 'utf8')] : []) as Readable & { url?: string; method?: string }
    req.url = url
    req.method = method
    const res = new EventEmitter() as EventEmitter & {
      statusCode: number
      setHeader: (k: string, v: string | number) => void
      end: (chunk?: string) => void
      write: () => boolean
    }
    res.statusCode = 200
    res.setHeader = () => {}
    res.write = () => true
    res.end = (chunk?: string) => resolve({ status: res.statusCode, body: String(chunk ?? '') })
    mw(req, res, () => resolve({ status: -1, body: 'next' }))
  })

const main = async () => {
  await ok('missing profile reports exists:false', () => {
    assert.equal(readProfile(root).exists, false)
  })

  await ok('JSON serialization failures become a bounded API error instead of escaping middleware', () => {
    let statusCode = 200
    let responseBody = ''
    const headers: Record<string, string | number> = {}
    const response = {
      setHeader: (key: string, value: string | number) => { headers[key] = value },
      end: (chunk?: string) => { responseBody = String(chunk ?? '') },
      get statusCode() { return statusCode },
      set statusCode(value: number) { statusCode = value },
    } as unknown as import('node:http').ServerResponse
    sendJson(response, 200, { toJSON() { throw new RangeError('Invalid string length') } })
    assert.equal(statusCode, 500)
    assert.equal(headers['content-type'], 'application/json; charset=utf-8')
    assert.equal(Number(headers['content-length']), Buffer.byteLength(responseBody))
    const error = JSON.parse(responseBody) as { ok: boolean; error: string }
    assert.equal(error.ok, false)
    assert.match(error.error, /inline attachments/i)
  })

  await ok('write → read round-trip preserves keys', () => {
    const { savedAt, bytes } = writeProfile(root, {
      'geocorp.records.v1': { companies: [{ id: 'c-1', name: 'Acme' }], form: { id: 'f' } },
      'geocorp.fields.v1': [{ id: 'fld-1' }],
    })
    const got = readProfile(root)
    assert.equal(got.exists, true)
    if (!got.exists) return
    assert.equal(got.savedAt, savedAt)
    assert.ok(got.bytes > 0 && bytes > 0)
    const records = got.data['geocorp.records.v1'] as { companies: { id: string }[] }
    assert.equal(records.companies[0]?.id, 'c-1')
    assert.ok(Array.isArray(got.data['geocorp.fields.v1']))
  })

  await ok('writes are atomic (no temp files left behind)', () => {
    const leftovers = fs.readdirSync(path.dirname(profilePath(root))).filter((f) => f.endsWith('.tmp'))
    assert.deepEqual(leftovers, [])
  })

  const mw = profileMiddleware(root)

  await ok('middleware GET serves the envelope', async () => {
    const res = await call(mw, 'GET', '/api/profile')
    assert.equal(res.status, 200)
    const body = JSON.parse(res.body) as { ok: boolean; profile: { savedAt: string; data: Record<string, unknown> } }
    assert.equal(body.ok, true)
    assert.ok(body.profile.savedAt)
    assert.ok(body.profile.data['geocorp.records.v1'])
  })

  await ok('middleware POST merges the envelope (multi-device safe)', async () => {
    const res = await call(mw, 'POST', '/api/profile', JSON.stringify({ data: { 'geocorp.records.v1': { companies: [] } } }))
    assert.equal(res.status, 200)
    const body = JSON.parse(res.body) as { ok: boolean; savedAt: string; rev: number }
    assert.equal(body.ok, true)
    assert.ok(body.rev > 0)
    const got = readProfile(root)
    assert.equal(got.exists, true)
    if (!got.exists) return
    const records = got.data['geocorp.records.v1'] as { companies: { id: string }[]; form?: { id: string } }
    /* Merge, not replace: records the bundle doesn't mention survive — a
       stale device's snapshot must never delete another device's rows. */
    assert.deepEqual(records.companies.map((c) => c.id), ['c-1'])
    /* Envelope parts absent from the POST (the form) stay untouched. */
    assert.equal(records.form?.id, 'f')
  })

  await ok('middleware POST rejects a missing data object', async () => {
    const res = await call(mw, 'POST', '/api/profile', JSON.stringify({ hello: 'world' }))
    assert.equal(res.status, 400)
  })

  await ok('middleware POST rejects invalid JSON', async () => {
    const res = await call(mw, 'POST', '/api/profile', '{nope')
    assert.equal(res.status, 400)
  })

  await ok('other paths fall through to next()', async () => {
    const res = await call(mw, 'GET', '/api/other')
    assert.equal(res.status, -1)
    assert.equal(res.body, 'next')
  })

  await ok('non-GET/POST is rejected', async () => {
    const res = await call(mw, 'DELETE', '/api/profile')
    assert.equal(res.status, 405)
  })

  fs.rmSync(root, { recursive: true, force: true })
  console.log(`\nPASS profile store: ${passed} checks`)
}

main().catch((err) => {
  console.error('FAIL profile store:', err)
  process.exitCode = 1
})
