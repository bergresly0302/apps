/**
 * Verifies src/lib/sqliteFile.ts against sql.js (the reference SQLite
 * implementation) — every tile must come back byte-identical, in the same
 * rowid order, for:
 *
 *   1. the four bundled demo .mbtiles packs (real-world files: overflow
 *      chains, multi-level btrees, metadata tables),
 *   2. a synthetic database built at runtime with edge cases: tiny tiles
 *      (fully local), medium tiles (overflow), huge 1 MB tiles (long
 *      overflow chains), many rows (interior pages), and a `metadata` table.
 *
 * Run:  node scripts/test-sqlite-reader.ts        (Node ≥ 22, runs TS directly)
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'
import { SqliteReader, blobSource, localPayloadLength, parseColumnNames } from '../src/lib/sqliteFile.ts'

const here = dirname(fileURLToPath(import.meta.url))
const demoDir = join(here, '..', 'public', 'offline-demo')

let failures = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log(`  ✓ ${label}`)
  else {
    failures++
    console.error(`  ✗ ${label}`)
  }
}

const SQL = await initSqlJs({
  locateFile: (f: string) => join(here, '..', 'node_modules', 'sql.js', 'dist', f),
})

interface ReferenceTile {
  z: number
  x: number
  y: number
  data: Uint8Array
}

/** All tiles of an archive as sql.js sees them (TMS rows, unflipped). */
const referenceTiles = (bytes: Uint8Array): ReferenceTile[] => {
  const db = new SQL.Database(bytes)
  const res = db.exec('SELECT zoom_level, tile_column, tile_row, tile_data FROM tiles ORDER BY rowid')
  const out: ReferenceTile[] = []
  if (res[0]) {
    for (const row of res[0].values) {
      out.push({
        z: Number(row[0]),
        x: Number(row[1]),
        y: Number(row[2]),
        data: row[3] as Uint8Array,
      })
    }
  }
  db.close()
  return out
}

const eq = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

/** Stream every tile through the reader and compare with the reference. */
const compareReader = async (label: string, bytes: Uint8Array): Promise<number> => {
  const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
  const info = await reader.findTable('tiles')
  if (!info) {
    ok(false, `${label}: tiles table found`)
    return 0
  }
  const reference = referenceTiles(bytes)
  const counted = await reader.countRows(info)
  ok(counted === reference.length, `${label}: countRows ${counted} === sql.js ${reference.length}`)

  let seen = 0
  let mismatch = -1
  for await (const row of reader.locateTiles(info)) {
    const ref = reference[seen]
    if (!ref || row.z !== ref.z || row.x !== ref.x || row.y !== ref.y) {
      mismatch = seen
      break
    }
    const data = await reader.readBlob(row.loc)
    if (!eq(data, ref.data)) {
      mismatch = seen
      break
    }
    seen++
  }
  ok(seen === reference.length && mismatch < 0, `${label}: all ${reference.length} tiles byte-identical (read ${seen}${mismatch >= 0 ? `, first mismatch at #${mismatch}` : ''})`)
  return seen
}

const equalBytes = (a: Uint8Array, b: Uint8Array) => {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
void equalBytes

/* ------------------------------------------------------------------ */

console.log('1. unit: localPayloadLength / parseColumnNames')
ok(localPayloadLength(100, 4096, true) === 100, 'small payload fully local')
ok(localPayloadLength(5000, 4096, true) < 4096, 'large payload spills to overflow')
ok(localPayloadLength(4061, 4096, true) === 4061, 'payload == X stays local')
{
  const cols = parseColumnNames('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
  ok(cols.length === 4 && cols[3] === 'tile_data', `parseColumnNames → ${JSON.stringify(cols)}`)
  const cols2 = parseColumnNames('CREATE TABLE tiles ("id" INTEGER PRIMARY KEY, zoom_level INT, tile_data BLOB, UNIQUE (zoom_level))')
  ok(cols2.join(',') === 'id,zoom_level,tile_data', `constraints skipped → ${JSON.stringify(cols2)}`)
}

console.log('2. bundled demo packs')
for (const name of ['satellite-israel.mbtiles', 'terrain-israel.mbtiles', 'satellite-europe.mbtiles', 'terrain-europe.mbtiles']) {
  const bytes = new Uint8Array(readFileSync(join(demoDir, name)))
  const n = await compareReader(name, bytes)
  const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
  const meta = await reader.readMetadata()
  ok(Object.keys(meta).length > 0, `${name}: metadata (${Object.keys(meta).length} keys: ${Object.keys(meta).slice(0, 4).join(', ')})`)
  void n
}

console.log('3. synthetic edge cases (built with sql.js)')
{
  const db = new SQL.Database()
  db.run('CREATE TABLE metadata (name TEXT, value TEXT)')
  db.run("INSERT INTO metadata VALUES ('name','Synthetic'), ('minzoom','0'), ('maxzoom','6')")
  db.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
  db.run('CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row)')
  const sizes = [10, 400, 3000, 4096, 20_000, 1_048_576] /* local → long overflow chains */
  const insert = db.prepare('INSERT INTO tiles VALUES (?, ?, ?, ?)')
  let rows = 0
  for (let z = 0; z <= 4; z++) {
    for (let x = 0; x < 20; x++) {
      for (let y = 0; y < 20; y++) {
        const size = sizes[(z * 400 + x * 20 + y) % sizes.length]
        const payload = new Uint8Array(size)
        for (let i = 0; i < size; i++) payload[i] = (i * 31 + x * 7 + y * 13 + z) & 0xff
        insert.run([z, x, y, payload])
        rows++
      }
    }
  }
  insert.free()
  const bytes = new Uint8Array(db.export())
  db.close()

  const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
  const info = await reader.findTable('tiles')
  ok(info != null, 'tiles table found')
  ok(info!.columns.join(',') === 'zoom_level,tile_column,tile_row,tile_data', `columns → ${info!.columns.join(',')}`)
  const meta = await reader.readMetadata()
  ok(meta.name === 'Synthetic' && meta.minzoom === '0', `metadata round-trip → ${JSON.stringify(meta)}`)
  await compareReader(`synthetic (${rows} rows, page1..n)`, bytes)

  /* A single-tile page-1 schema + one row (smallest possible archive). */
  const tiny = new SQL.Database()
  tiny.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
  tiny.run('INSERT INTO tiles VALUES (1, 2, 3, X\'89504E470D0A1A0A\')')
  const tinyBytes = new Uint8Array(tiny.export())
  tiny.close()
  await compareReader('tiny single-row archive', tinyBytes)
}

console.log('4. rejection paths')
{
  const notSqlite = await SqliteReader.open(blobSource(new Blob(['hello world, definitely not sqlite' as unknown as BlobPart])))
    .then(() => null)
    .catch((e: Error) => e)
  ok(notSqlite instanceof Error && /Not an MBTiles/.test(notSqlite.message), `rejects non-sqlite: ${notSqlite?.message}`)

  const noTiles = new SQL.Database()
  noTiles.run('CREATE TABLE other (a INTEGER)')
  const noTilesBytes = new Uint8Array(noTiles.export())
  noTiles.close()
  const reader = await SqliteReader.open(blobSource(new Blob([noTilesBytes as BlobPart])))
  const info = await reader.findTable('tiles')
  ok(info === null, 'missing tiles table → findTable null')
}

console.log('5. point queries (locateTile — no full scan)')
{
  /* Bundled demos: sampled lookups must be byte-identical to the reference,
     a hole must return null, and reads must stay far below the file size. */
  for (const name of ['satellite-israel.mbtiles', 'terrain-israel.mbtiles', 'satellite-europe.mbtiles', 'terrain-europe.mbtiles']) {
    const bytes = new Uint8Array(readFileSync(join(demoDir, name)))
    const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
    const info = await reader.findTable('tiles')
    const reference = referenceTiles(bytes)
    if (!info || reference.length === 0) {
      ok(false, `${name}: point-query setup`)
      continue
    }
    const step = Math.max(1, Math.floor(reference.length / 40))
    let checked = 0
    let bad = -1
    for (let i = 0; i < reference.length && bad < 0; i += step) {
      const ref = reference[i]
      const row = await reader.locateTile(info, ref.z, ref.x, ref.y)
      if (!row) { bad = i; break }
      const data = await reader.readBlob(row.loc)
      if (!eq(data, ref.data)) { bad = i; break }
      checked++
    }
    const hole = await reader.locateTile(info, 30, 1, 1)
    ok(bad < 0 && hole === null, `${name}: ${checked} point lookups byte-identical, hole → null (read ${reader.bytesRead} B of ${bytes.length} B)`)
    ok(reader.bytesRead < bytes.length, `${name}: point queries never read the whole file (${reader.bytesRead} < ${bytes.length})`)
  }

  /* Synthetic with an explicit UNIQUE INDEX — the indexed fast path. */
  {
    const db = new SQL.Database()
    db.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
    db.run('CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row)')
    const insert = db.prepare('INSERT INTO tiles VALUES (?, ?, ?, ?)')
    for (let z = 0; z <= 5; z++) {
      for (let x = 0; x < 8; x++) {
        for (let y = 0; y < 8; y++) {
          const payload = new Uint8Array(200 + ((x * 7 + y * 13 + z) % 500))
          payload[0] = 0x89; payload[1] = 0x50; payload[2] = 0x4e; payload[3] = 0x47
          insert.run([z, x, y, payload])
        }
      }
    }
    insert.free()
    const bytes = new Uint8Array(db.export())
    db.close()
    const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
    const info = await reader.findTable('tiles')
    ok(info != null, 'indexed synthetic: tiles table')
    const startReads = reader.bytesRead
    let all = true
    for (let z = 0; z <= 5 && all; z++) {
      for (let x = 0; x < 8 && all; x++) {
        for (let y = 0; y < 8 && all; y++) {
          const row = await reader.locateTile(info!, z, x, y)
          if (!row || row.z !== z || row.x !== x || row.y !== y) { all = false; break }
          const data = await reader.readBlob(row.loc)
          if (data[0] !== 0x89 || data[1] !== 0x50) { all = false; break }
        }
      }
    }
    const hole = await reader.locateTile(info!, 9, 0, 0)
    const readCost = reader.bytesRead - startReads
    ok(all && hole === null, `indexed synthetic: 304/304 point hits + hole → null`)
    ok(readCost < 600_000, `indexed synthetic: 304 lookups read ${(readCost / 1024) | 0} KiB (≪ ${(bytes.length / 1024) | 0} KiB file)`)
  }

  /* No index at all — the early-exit walk fallback must still be correct. */
  {
    const db = new SQL.Database()
    db.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
    const insert = db.prepare('INSERT INTO tiles VALUES (?, ?, ?, ?)')
    for (let i = 0; i < 50; i++) insert.run([1, i % 10, Math.floor(i / 10), new Uint8Array([i & 0xff])])
    insert.free()
    const bytes = new Uint8Array(db.export())
    db.close()
    const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
    const info = await reader.findTable('tiles')
    const hit = await reader.locateTile(info!, 1, 3, 2) /* row 23 */
    const hitData = hit ? await reader.readBlob(hit.loc) : null
    const hole = await reader.locateTile(info!, 1, 9, 9)
    ok(hitData != null && hitData.length === 1 && hitData[0] === 23 && hole === null,
      `no-index fallback: walk finds (1,3,2) → byte 23, hole → null`)
  }

  /* WITHOUT ROWID — the table b-tree doubles as the index. */
  {
    const db = new SQL.Database()
    db.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB, PRIMARY KEY (zoom_level, tile_column, tile_row)) WITHOUT ROWID')
    const insert = db.prepare('INSERT INTO tiles VALUES (?, ?, ?, ?)')
    for (let z = 0; z <= 3; z++) {
      for (let x = 0; x < 6; x++) {
        for (let y = 0; y < 6; y++) insert.run([z, x, y, new Uint8Array([0xff, z, x, y])])
      }
    }
    insert.free()
    const bytes = new Uint8Array(db.export())
    db.close()
    const reader = await SqliteReader.open(blobSource(new Blob([bytes as BlobPart])))
    const info = await reader.findTable('tiles')
    ok(info?.withoutRowid === true, 'WITHOUT ROWID detected')
    const row = await reader.locateTile(info!, 2, 4, 5)
    const data = row ? await reader.readBlob(row.loc) : null
    const hole = await reader.locateTile(info!, 8, 0, 0)
    ok(data != null && data[0] === 0xff && data[1] === 2 && data[2] === 4 && data[3] === 5 && hole === null,
      'WITHOUT ROWID: point hit byte-identical, hole → null')
  }
}

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURE(S)`)
process.exit(failures === 0 ? 0 : 1)
