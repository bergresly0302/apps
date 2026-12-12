/**
 * Persistence recovery check across an actual server-process restart.
 * The first process commits a company + attachment reference to project SQLite;
 * a fresh Node process then serves the profile and the referenced file again.
 * Run through `npm test`.
 */
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { AddressInfo } from 'node:net'
import { filePath } from './file-store'
import { openDb, profileMiddleware } from './profile-store'
import { fileStoreMiddleware } from './file-store'

const root = process.env.GEOCORP_RESTART_ROOT ?? fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-restart-'))
const makeServer = () => {
  const chain = [fileStoreMiddleware(root), profileMiddleware(root)]
  return http.createServer((req, res) => {
    let i = 0
    const next = () => {
      const middleware = chain[i++]
      if (middleware) middleware(req, res, next)
      else { res.statusCode = 404; res.end() }
    }
    next()
  })
}

const readReadyPort = (child: ReturnType<typeof spawn>): Promise<number> => new Promise((resolve, reject) => {
  let output = ''
  const timer = setTimeout(() => reject(new Error(`restart probe did not start: ${output}`)), 10_000)
  child.stdout?.on('data', (chunk: Buffer) => {
    output += chunk.toString()
    const match = /READY:(\d+)/.exec(output)
    if (match) { clearTimeout(timer); resolve(Number(match[1])) }
  })
  child.once('error', (error) => { clearTimeout(timer); reject(error) })
  child.once('exit', (code) => {
    if (code !== 0) { clearTimeout(timer); reject(new Error(`restart probe exited early (${code}): ${output}`)) }
  })
})

if (process.argv[2] === 'probe') {
  const server = makeServer()
  server.listen(0, '127.0.0.1', () => process.stdout.write(`READY:${(server.address() as AddressInfo).port}\n`))
  process.once('SIGTERM', () => server.close(() => process.exit(0)))
} else {
  const imageBytes = Buffer.from('persisted-image-bytes-after-restart')
  const sha = crypto.createHash('sha256').update(imageBytes).digest('hex')
  const imagePath = filePath(root, sha)
  fs.mkdirSync(path.dirname(imagePath), { recursive: true })
  fs.writeFileSync(imagePath, imageBytes)
  fs.writeFileSync(`${imagePath}.type`, 'image/png')

  const firstServer = makeServer()
  await new Promise<void>((resolve) => firstServer.listen(0, '127.0.0.1', resolve))
  const firstPort = (firstServer.address() as AddressInfo).port
  const base = `http://127.0.0.1:${firstPort}`
  const attachmentUrl = `/api/files/${sha}`
  const savedRecord = {
    id: 'restart-record',
    name: 'Restart Recovery Ltd',
    photos: [{ id: 'restart-photo', name: 'site.png', kind: 'photo', src: attachmentUrl, path: 'imports/legislator/sites/site.png' }],
  }
  const post = await fetch(`${base}/api/profile`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: { 'geocorp.records.v1': { companies: [savedRecord] } } }),
  })
  assert.equal(post.status, 200, 'the first server commits the record')
  const initial = await (await fetch(`${base}/api/profile`)).json() as { profile?: { data?: Record<string, unknown> } }
  assert.ok(initial.profile?.data?.['geocorp.records.v1'], 'profile is readable before restart')
  await new Promise<void>((resolve) => firstServer.close(() => resolve()))
  openDb(root).close()
  console.log('PASS first server committed profile and attachment reference')

  const child = spawn(process.execPath, ['--import', 'tsx', 'scripts/test-server-restart.ts', 'probe'], {
    cwd: process.cwd(),
    env: { ...process.env, GEOCORP_RESTART_ROOT: root },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  try {
    const port = await readReadyPort(child)
    const restartedBase = `http://127.0.0.1:${port}`
    const response = await fetch(`${restartedBase}/api/profile`)
    assert.equal(response.status, 200)
    const payload = await response.json() as { profile?: { data?: Record<string, unknown> } }
    const recordsEnvelope = payload.profile?.data?.['geocorp.records.v1'] as { companies?: Array<{ id?: string; photos?: Array<{ src?: string; path?: string }> }> } | undefined
    const record = recordsEnvelope?.companies?.find((company) => company.id === 'restart-record')
    assert.equal(record?.photos?.[0]?.path, 'imports/legislator/sites/site.png', 'full attachment path survives restart')
    assert.equal(record?.photos?.[0]?.src, attachmentUrl, 'attachment reference survives restart')
    const image = await fetch(`${restartedBase}${attachmentUrl}`)
    assert.equal(image.status, 200, 'server can resolve attachment after restart')
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), imageBytes, 'attachment bytes remain accessible after restart')
    console.log('PASS fresh server process reloads committed SQLite data and serves the referenced attachment')
  } finally {
    child.kill('SIGTERM')
    await new Promise<void>((resolve) => child.once('exit', () => resolve()))
    fs.rmSync(root, { recursive: true, force: true })
  }
}
