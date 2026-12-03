/**
 * §1/§2 of the map-pack spec: importing a >1 GiB MBTiles must never read
 * the whole file. The fixture is a valid raster archive with ~1 GiB of
 * trailing slack, so `file.size > 1 GiB` while the real SQLite content
 * stays at the front. Both entry points are exercised:
 *
 *   - direct-open (validation only)  → bytesRead bounded to metadata + 1 tile
 *   - single-write import            → same bounded validation, then ONE
 *     storage write of the file (no tile walk, no index pass)
 *
 * Run:  npm run test:large-map-import   (or: npx tsx scripts/test-large-map-import.ts)
 */
import 'fake-indexeddb/auto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'

const shim: Record<string, unknown> = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} }
;(globalThis as Record<string, unknown>).window = shim

const { importMbtiles, importMbtilesByReference, removeLayer } = await import('../src/lib/rasterLayers.ts')

const here = dirname(fileURLToPath(import.meta.url))
const GIB = 1024 * 1024 * 1024

let failures = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log('  OK ' + label)
  else { failures++; console.error('  FAIL ' + label) }
}

const SQL = await initSqlJs({ locateFile: (f: string) => join(here, '..', 'node_modules', 'sql.js', 'dist', f) })

/** A valid raster MBTiles (PNG-magic tiles) — the honest SQLite content. */
const buildArchive = (): Uint8Array => {
  const db = new SQL.Database()
  db.run('CREATE TABLE metadata (name text, value text)')
  db.run("INSERT INTO metadata VALUES ('name', 'Giant demo'), ('scheme', 'tms'), ('minzoom', '0'), ('maxzoom', '3')")
  db.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
  db.run('CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row)')
  const insert = db.prepare('INSERT INTO tiles VALUES (?, ?, ?, ?)')
  for (let z = 0; z <= 3; z++) {
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        /* 4 KiB tiles → real content ≈ 260 KiB; PNG magic up front. */
        const data = new Uint8Array(4096)
        data.set([0x89, 0x50, 0x4e, 0x47, z, x, y, 1], 0)
        insert.run([z, x, y, data])
      }
    }
  }
  insert.free()
  const out = new Uint8Array(db.export())
  db.close()
  return out
}

const archive = buildArchive()
/* >1 GiB: valid SQLite at the front, trailing slack the reader must never
   touch (Blob.slice reads only the pages validation needs). */
const big = new File(
  [archive as unknown as BlobPart, new ArrayBuffer(GIB)],
  'giant-demo.mbtiles',
  { type: 'application/x-sqlite3' },
)
console.log(`fixture: ${(big.size / GIB).toFixed(2)} GiB file, ${archive.byteLength} B of real SQLite content`)
ok(big.size > GIB, `file.size ${(big.size / GIB).toFixed(2)} GiB > 1 GiB`)

const readBudget = 2 * 1024 * 1024 /* 2 MiB — a full read would be ≥ 1 GiB */

console.log('1. direct-open (validation only) on the >1 GiB file')
{
  let lastRead = 0
  const layer = await importMbtilesByReference(big, (_done, _total, bytesRead) => {
    if (typeof bytesRead === 'number') lastRead = bytesRead
  })
  ok(layer.source === 'file' && (layer.stored ?? -1) === 0, `source=${layer.source}, stored=${layer.stored} (metadata row only)`)
  ok(layer.name === 'Giant demo', `name from metadata: ${layer.name}`)
  ok(lastRead > 0 && lastRead < readBudget, `validation read ${(lastRead / 1024) | 0} KiB ≪ 1 GiB (budget ${(readBudget / 1024) | 0} KiB)`)
  await removeLayer(layer.id)
}

console.log('2. single-write import of the >1 GiB file')
{
  let lastRead = 0
  const layer = await importMbtiles(big, (_done, _total, bytesRead) => {
    if (typeof bytesRead === 'number') lastRead = bytesRead
  })
  ok(layer.durable === true && layer.stored === big.size, `durable=${layer.durable}, stored===size (${layer.stored})`)
  ok(lastRead > 0 && lastRead < readBudget, `validation read ${(lastRead / 1024) | 0} KiB ≪ 1 GiB — no tile walk`)
  await removeLayer(layer.id)
}

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURE(S)')
process.exit(failures === 0 ? 0 : 1)
