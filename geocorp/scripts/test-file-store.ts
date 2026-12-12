/**
 * Server file store through the real client code (src/lib/fileStore.ts +
 * photoStore intake) against the real server middlewares:
 *   1. an inline picture is uploaded once; the record keeps /api/files/<sha256>
 *   2. the same picture twice → one stored file (content-addressed)
 *   3. not signed in / offline → the picture stays inline (nothing lost)
 *   4. the old-record migration replaces inline data everywhere it appears
 *      (photos, logo, documents, custom image fields) and leaves the rest alone
 *   5. verification: referenced files are found; a fresh unreferenced upload
 *      is NOT removed by "repair" (it may belong to a queued offline edit)
 * Run: npx esbuild … (see package.json "test")
 */
import './test-node-env'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { AddressInfo } from 'node:net'
import { liveEventsMiddleware } from './live-events'
import { profileMiddleware } from './profile-store'
import { accountMiddleware } from './account-store'
import { fileStoreMiddleware, listFileIds } from './file-store'
import { backupMiddleware } from './backup-store'
import { collectInline, offloadInline, replaceInline, uploadInline, isServerFile, dataUrlToBlob } from '../src/lib/fileStore'

let failed = 0
let passed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) { passed++; console.log(`  OK ${label}`) } else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-files-'))
type MW = (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => void
const chain: MW[] = [liveEventsMiddleware(), accountMiddleware(root), fileStoreMiddleware(root), backupMiddleware(root, 'test'), profileMiddleware(root)]
const server = http.createServer((req, res) => {
  let i = 0
  const next = () => { const mw = chain[i++]; if (mw) mw(req, res, next); else { res.statusCode = 404; res.end() } }
  next()
})
const realFetch = globalThis.fetch
let base = ''
let serverUp = true
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  if (!serverUp) throw new TypeError('Failed to fetch')
  return realFetch(url.startsWith('/') ? base + url : url, init)
}) as typeof fetch

/* A 3 KB fake PNG as a data URL (unique per seed). */
const picture = (seed: string) => `data:image/png;base64,${Buffer.from(`PNG-${seed}-`.repeat(300)).toString('base64')}`

async function main() {
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

  console.log('3a. not signed in')
  const a = picture('a')
  ok('upload refused without a session → stays inline', (await uploadInline(a)) === null)

  const setup = await (await realFetch(base + '/api/accounts/setup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Admin', email: 'admin@x.org', password: 'Admin#2026x' }) })).json() as any
  localStorage.setItem('geocorp.session.v1', JSON.stringify({ accountId: setup.account.id, email: 'admin@x.org', name: 'Admin', roleId: 'admin', at: new Date().toISOString(), token: setup.session.id }))

  console.log('1. upload')
  const url = await uploadInline(a)
  ok('uploaded → short server URL', isServerFile(url), String(url))
  const got = await realFetch(base + url!)
  const bytes = new Uint8Array(await got.arrayBuffer())
  const original = new Uint8Array(await dataUrlToBlob(a)!.arrayBuffer())
  ok('server returns the exact bytes', bytes.length === original.length && bytes.every((b, i) => b === original[i]))
  ok('…with the picture type', got.headers.get('content-type') === 'image/png')

  console.log('2. de-duplicated')
  const again = await uploadInline(a)
  ok('same picture → same URL', again === url)
  ok('one file on disk', listFileIds(root).length === 1)

  console.log('3b. offline')
  serverUp = false
  ok('offline → stays inline', (await uploadInline(picture('offline'))) === null)
  serverUp = true

  console.log('4. migration of old records')
  const logo = picture('logo')
  const doc = `data:application/pdf;base64,${Buffer.from('%PDF-1.4 '.repeat(200)).toString('base64')}`
  const field = picture('field')
  const placeholder = 'data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C/svg%3E'
  const company = {
    id: 'c1', name: 'Nile Trading', city: 'Cairo',
    photos: [{ id: 'p1', name: 'a.png', src: a, kind: 'photo' }, { id: 'p2', name: 'ph.svg', src: placeholder, kind: 'photo' }],
    logo: { id: 'l1', name: 'logo.png', src: logo, kind: 'photo' },
    documents: [{ id: 'd1', name: 'contract.pdf', src: doc, kind: 'document' }],
    customFields: { site_photo: field, note: 'keep me' },
  }
  const inline = collectInline(company)
  ok('finds every inline file (not the tiny SVG placeholder)', inline.size === 4, String(inline.size))
  const map = await offloadInline([company])
  ok('all four uploaded', map.size === 4)
  const migrated = replaceInline(company, map)
  ok('photos point to the server', isServerFile(migrated.photos[0].src))
  ok('logo points to the server', isServerFile(migrated.logo.src))
  ok('documents point to the server', isServerFile(migrated.documents[0].src))
  ok('custom image field points to the server', isServerFile(migrated.customFields.site_photo))
  ok('other values untouched', migrated.customFields.note === 'keep me' && migrated.photos[1].src === placeholder && migrated.name === 'Nile Trading')
  ok('nothing inline is left', collectInline(migrated).size === 0)
  ok('record shrinks', JSON.stringify(migrated).length < JSON.stringify(company).length / 5, `${JSON.stringify(migrated).length} vs ${JSON.stringify(company).length}`)
  ok('unchanged values keep their identity (no spurious sync)', replaceInline(migrated, map) === migrated)
  const docRes = await realFetch(base + migrated.documents[0].src)
  ok('document served with its type', docRes.headers.get('content-type') === 'application/pdf')

  console.log('5. verification')
  /* Store the migrated record on the server, plus one fresh unreferenced upload. */
  await realFetch(base + '/api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ device: 'A', actor: 'A', changes: [{ id: 'c1', base: 0, data: migrated, changed: Object.keys(migrated), deleted: false }] }) })
  const orphan = await uploadInline(picture('queued-offline-edit'))
  const v = await (await realFetch(base + '/api/verify?repair=1', { method: 'POST', headers: { 'x-geocorp-session': setup.session.id } })).json() as any
  ok('database ok, every referenced file present', v.database === 'ok' && v.files.missing.length === 0 && v.files.referenced === 4, JSON.stringify(v.files))
  ok('database repair made a verified server-side safety copy', v.databaseRepair === 'completed' && typeof v.maintenanceBackup === 'string' && fs.existsSync(path.join(root, 'data', 'maintenance', v.maintenanceBackup)))
  ok('a fresh unreferenced upload survives "repair"', listFileIds(root).includes(orphan!.split('/').pop()!))

  server.close()
  fs.rmSync(root, { recursive: true, force: true })
  console.log(failed ? `${failed} FAILED, ${passed} passed` : `ALL PASS (${passed} checks)`)
  process.exit(failed ? 1 : 0)
}
main().catch((e) => { console.error(e); process.exit(1) })
