/* Backup/restore round trip against fake-indexeddb + in-memory localStorage:
   snapshots are verified, restore takes a safety snapshot first and writes
   both browser stores, damaged files are refused, re-imports don't duplicate,
   and the daily automatic backup skips unchanged data. */
import 'fake-indexeddb/auto'
import './test-node-env'

const shim: Record<string, unknown> = { dispatchEvent() { return true }, addEventListener() {}, removeEventListener() {} }
;(globalThis as Record<string, unknown>).window = shim

const { PROFILE_KEYS } = await import('../src/lib/profileFile.ts')
const bk = await import('../src/lib/backup.ts')
const { browserStoreGet } = await import('../src/lib/browserStore.ts')

let failures = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log('  OK ' + label)
  else { failures++; console.error('  FAIL ' + label) }
}

const records = (names: string[]) => JSON.stringify(names.map((n, i) => ({ id: `c${i}`, name: n, updatedAt: '2026-01-01T00:00:00.000Z' })))
localStorage.setItem(PROFILE_KEYS.records, records(['Acme', 'Globex']))
localStorage.setItem(PROFILE_KEYS.categories, JSON.stringify([{ id: 'k1', name: 'Mining' }]))

console.log('1. create')
const first = await bk.createBackup('Manual', ['Israel satellite'])
ok(first.verified && first.checksum.startsWith('sha256:'), `verified snapshot (${first.checksum.slice(0, 18)}…)`)
ok(first.records === 2 && first.payload.mapPackages?.[0] === 'Israel satellite', 'record count + map package names captured')
ok((await bk.listBackups()).length === 1, 'listed')

console.log('2. restore')
localStorage.setItem(PROFILE_KEYS.records, records(['Acme', 'Globex', 'Initech']))
const before = Date.now()
const { safety } = await bk.restoreBackup(first.id)
const restored = JSON.parse(localStorage.getItem(PROFILE_KEYS.records)!) as { name: string; updatedAt: string }[]
ok(restored.map((r) => r.name).join() === 'Acme,Globex', 'records replaced by the snapshot')
ok(restored.every((r) => Date.parse(r.updatedAt) >= before - 5), 'restored records stamped as fresh edits (sync LWW keeps them)')
ok(safety.kind === 'Safety' && safety.records === 3, 'safety snapshot of the pre-restore state (3 records)')
ok((await browserStoreGet(PROFILE_KEYS.records)) === localStorage.getItem(PROFILE_KEYS.records), 'IndexedDB (boot source) holds the restored data too')
ok(localStorage.getItem(PROFILE_KEYS.categories)?.includes('Mining') === true, 'other keys restored')

console.log('3. file round trip')
const blob = await bk.backupFileBlob(first)
const file = new File([await blob.text()], 'export.gcb.json', { type: 'application/json' })
const again = await bk.importBackupFile(file)
ok(again.id === first.id, 'importing an archive that is already listed → no duplicate')
const tamperedText = (await blob.text()).replace('Globex', 'Hacked')
await bk.importBackupFile(new File([tamperedText], 't.json')).then(
  () => ok(false, 'damaged file refused'),
  (e: Error) => ok(/damaged|checksum/i.test(e.message), `damaged file refused: "${e.message}"`),
)
await bk.importBackupFile(new File(['{"hello":1}'], 'x.json')).then(
  () => ok(false, 'foreign JSON refused'),
  (e: Error) => ok(/not a GeoCorp backup/i.test(e.message), 'foreign JSON refused with a clear message'),
)

console.log('4. daily automatic backup')
const a1 = await bk.maybeAutoBackup()
ok(a1?.kind === 'Automatic', 'first automatic backup taken')
ok((await bk.maybeAutoBackup()) === null, 'second call within 24 h skipped')
ok((await bk.maybeAutoBackup(Date.now() + 25 * 3600e3)) === null, 'next day with unchanged data skipped (no duplicate archive)')
localStorage.setItem(PROFILE_KEYS.records, records(['Acme']))
ok((await bk.maybeAutoBackup(Date.now() + 25 * 3600e3))?.kind === 'Automatic', 'next day with changed data → new automatic backup')
bk.setBackupSettings({ auto: false })
localStorage.setItem(PROFILE_KEYS.records, records(['Zed']))
ok((await bk.maybeAutoBackup(Date.now() + 50 * 3600e3)) === null, 'disabled → no automatic backup')

console.log('5. retention')
for (let i = 0; i < 12; i++) await bk.createBackup('Manual')
ok((await bk.listBackups()).length === bk.BACKUP_RETENTION, `capped at ${bk.BACKUP_RETENTION} snapshots`)

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURE(S)')
process.exit(failures === 0 ? 0 : 1)
