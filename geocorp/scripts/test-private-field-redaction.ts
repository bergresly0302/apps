import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { Readable } from 'node:stream'
import { handleChangesPush, openDb, profileMiddleware, readProfile, writeProfile } from './profile-store'

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'geocorp-private-fields-'))
const fieldDefs = [
  { id: 'f-secret', key: 'vault_code', target: 'custom', private: true },
  { id: 'f-public', key: 'department', target: 'custom' },
]
const row = (name: string) => ({
  id: 'co-private', name, updatedAt: new Date().toISOString(),
  password: 'core-secret', customFields: { vault_code: 'private-secret', department: 'Operations' },
})

const getSync = async () => new Promise<Record<string, any>>((resolve) => {
  const req = Readable.from([]) as any
  req.url = '/api/sync?since=0'
  req.method = 'GET'
  req.headers = {}
  const res = new EventEmitter() as any
  res.statusCode = 200
  res.setHeader = () => {}
  res.write = () => true
  res.end = (text?: string) => resolve(JSON.parse(String(text ?? '{}')))
  profileMiddleware(root)(req, res, () => resolve({}))
})

async function main() {
  try {
    const initiallyPublic = fieldDefs.map((def) => ({ ...def, private: false }))
    writeProfile(root, {
      'geocorp.fields.v1': initiallyPublic,
      'geocorp.records.v1': { companies: [row('Original')] },
    })
    const wasStored = openDb(root).prepare('SELECT data FROM companies WHERE id = ?').get('co-private') as { data: string }
    assert.equal(wasStored.data.includes('private-secret'), true, 'control: custom value existed before it was marked private')
    writeProfile(root, { 'geocorp.fields.v1': fieldDefs })
    const profile = readProfile(root)
    assert.equal(profile.exists, true)
    if (!profile.exists) throw new Error('expected persisted profile')
    const company = (profile.data['geocorp.records.v1'] as any).companies[0]
    assert.equal(company.password, undefined)
    assert.equal(company.customFields.vault_code, undefined)
    assert.equal(company.customFields.department, 'Operations')

    const raw = openDb(root).prepare('SELECT data FROM companies WHERE id = ?').get('co-private') as { data: string }
    assert.equal(raw.data.includes('core-secret'), false, 'built-in password must not persist in SQLite')
    assert.equal(raw.data.includes('private-secret'), false, 'private custom values must not persist in SQLite')

    const pushed = handleChangesPush(openDb(root), {
      device: 'device-B', actor: 'member',
      changes: [{ id: 'co-private', base: 0, data: row('Changed'), changed: ['name', 'password', 'customFields'] }],
    })
    assert.equal(pushed.ok, true)
    const sync = await getSync()
    const synced = sync.companies.find((entry: any) => entry.id === 'co-private').data
    assert.equal(synced.password, undefined)
    assert.equal(synced.customFields.vault_code, undefined)
    assert.equal(synced.customFields.department, 'Operations')

    console.log('PASS private-field redaction: private values are excluded from SQLite, profile reads, sync writes and sync reads')
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1 })
