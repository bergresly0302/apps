/**
 * End-to-end test of the MBTiles import pipeline against fake-indexeddb:
 * copy import + reference import + reconnect + removal, each verified
 * byte-for-byte against the sql.js reference (Y-flip included).
 *
 * Run:  npx tsx scripts/test-import-pipeline.ts
 */
import 'fake-indexeddb/auto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import initSqlJs from 'sql.js'

const shim: Record<string, unknown> = { dispatchEvent() {}, addEventListener() {}, removeEventListener() {} }
;(globalThis as Record<string, unknown>).window = shim

const {
  importMbtiles, importMbtilesByReference, getTileBytes, listLayers, removeLayer, reconnectLayerFile,
  getHiddenStreaming, getHiddenBundled, restoreBundledLayers,
} = await import('../src/lib/rasterLayers.ts')
const { zxyToTileId } = await import('../src/lib/pmtiles.ts')

const here = dirname(fileURLToPath(import.meta.url))
const demoDir = join(here, '..', 'public', 'offline-demo')

let failures = 0
const ok = (cond: boolean, label: string) => {
  if (cond) console.log('  OK ' + label)
  else { failures++; console.error('  FAIL ' + label) }
}

const SQL = await initSqlJs({ locateFile: (f: string) => join(here, '..', 'node_modules', 'sql.js', 'dist', f) })

/** Reference tiles keyed the way the app keys them (XYZ y). */
const reference = (bytes: Uint8Array) => {
  const db = new SQL.Database(bytes)
  const res = db.exec('SELECT zoom_level, tile_column, tile_row, tile_data FROM tiles')
  const map = new Map<string, Uint8Array>()
  if (res[0]) {
    for (const row of res[0].values) {
      const z = Number(row[0]); const x = Number(row[1]); const tmsY = Number(row[2])
      map.set(`${z}|${x}|${(1 << z) - 1 - tmsY}`, row[3] as Uint8Array)
    }
  }
  db.close()
  return map
}

const eq = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

const toFile = (path: string, name: string): File =>
  new File([readFileSync(path) as unknown as BlobPart], name, { type: 'application/x-sqlite3' })

console.log('1. copy import (satellite-israel.mbtiles)')
{
  const path = join(demoDir, 'satellite-israel.mbtiles')
  const ref = reference(new Uint8Array(readFileSync(path)))
  const progress: { done: number; total: number }[] = []
  const layer = await importMbtiles(toFile(path, 'satellite-israel.mbtiles'), (done, total) => progress.push({ done, total }))

  ok(layer.source === 'file' && layer.durable === true, `source = ${layer.source}, durable = ${layer.durable} (single-write import)`)
  ok(layer.tileCount == null, `no tile walk — validation-only single write (tileCount ${layer.tileCount})`)
  ok(layer.kind === 'satellite', `kind inferred: ${layer.kind}`)
  ok(layer.stored === layer.size && layer.size > 0, `stored ${layer.stored} === size ${layer.size} (the file itself)`)
  ok(progress.length > 0 && progress.every((p, i, a) => i === 0 || p.done >= a[i - 1].done), `progress monotonic (${progress.length} reports)`)
  ok(progress.at(-1)?.done === 1, `validation-only progress: done=${progress.at(-1)?.done}`)

  const keys = [...ref.keys()]
  const sample = keys.filter((_, i) => i % Math.ceil(keys.length / 12) === 0).slice(0, 12)
  let matched = 0
  for (const key of sample) {
    const [z, x, y] = key.split('|').map(Number)
    const got = await getTileBytes(layer, z, x, y)
    if (got && eq(got, ref.get(key)!)) matched++
  }
  ok(matched === sample.length, `spot-checked ${matched}/${sample.length} tiles byte-identical via IndexedDB`)
  ok((await getTileBytes(layer, 9, 999, 999)) === null, 'unknown tile -> null')
}

console.log('2. reference import (terrain-europe.mbtiles - streamed from the File)')
{
  const path = join(demoDir, 'terrain-europe.mbtiles')
  const fileBytes = new Uint8Array(readFileSync(path))
  const ref = reference(fileBytes)
  const layer = await importMbtilesByReference(toFile(path, 'terrain-europe.mbtiles'))

  ok(layer.source === 'file', `source = ${layer.source}`)
  ok(layer.fileName === 'terrain-europe.mbtiles', `fileName = ${layer.fileName}`)
  ok(layer.tileCount == null && (layer.stored ?? -1) === 0, `validation-only: no walk, stored=${layer.stored} (metadata row only)`)
  ok(layer.durable !== true, 'direct-open stays non-durable — Save map promotes it later')
  ok(layer.size === fileBytes.byteLength, `size reports the archive: ${layer.size}`)
  ok((layer.pageSize ?? 0) >= 512 && (layer.usable ?? 0) >= 480, `page geometry recorded: ${layer.pageSize}/${layer.usable}`)

  const listed = (await listLayers()).find((l) => l.id === layer.id)
  ok(listed != null && listed.needsFile === false, `listLayers resolves the session file (needsFile=${listed?.needsFile})`)

  const keys = [...ref.keys()]
  const sample = keys.filter((_, i) => i % Math.ceil(keys.length / 10) === 0).slice(0, 10)
  let matched = 0
  for (const key of sample) {
    const [z, x, y] = key.split('|').map(Number)
    const got = await getTileBytes(layer, z, x, y)
    if (got && eq(got, ref.get(key)!)) matched++
  }
  ok(matched === sample.length, `spot-checked ${matched}/${sample.length} tiles byte-identical streamed from the file`)
  ok((await getTileBytes(layer, 10, 999, 999)) === null, 'unknown tile -> null')

  let rejected = ''
  try { await reconnectLayerFile(layer.id, new File([new Uint8Array([1, 2, 3])], 'terrain-europe.mbtiles')) }
  catch (e) { rejected = e instanceof Error ? e.message : String(e) }
  ok(/not the same file/i.test(rejected), `wrong content rejected: ${rejected.slice(0, 55)}...`)
  rejected = ''
  try { await reconnectLayerFile(layer.id, new File([fileBytes as unknown as BlobPart], 'other.mbtiles')) }
  catch (e) { rejected = e instanceof Error ? e.message : String(e) }
  ok(/not the same file/i.test(rejected), `wrong name rejected: ${rejected.slice(0, 55)}...`)
  await reconnectLayerFile(layer.id, toFile(path, 'terrain-europe.mbtiles'))
  ok(true, 'same file reconnects cleanly')
}

console.log('3. removal reclaims record, tiles and offset index')
{
  const layer = (await listLayers()).find((l) => l.source === 'file' && l.fileName === 'terrain-europe.mbtiles')
  if (!layer) {
    ok(false, 'reference layer still present before removal')
  } else {
    await removeLayer(layer.id)
    ok(!(await listLayers()).some((l) => l.id === layer.id), 'layer removed from the list')
    ok((await getTileBytes(layer, 0, 0, 0)) === null, 'tiles gone after removal')
    const prefix = layer.id + '|'
    const upper = prefix + String.fromCharCode(0xffff)
    const leftover = await new Promise<number>((resolve) => {
      const req = indexedDB.open('geocorp-raster', 4)
      req.onsuccess = () => {
        const db = req.result
        const range = IDBKeyRange.bound(prefix, upper)
        const count = db.transaction('tileOffsets', 'readonly').objectStore('tileOffsets').count(range)
        count.onsuccess = () => { db.close(); resolve(Number(count.result)) }
        count.onerror = () => { db.close(); resolve(-1) }
      }
      req.onerror = () => resolve(-1)
    })
    ok(leftover === 0, 'offset index reclaimed (' + leftover + ' leftover keys)')
  }
}

console.log('4. copy and reference imports of the same archive agree')
{
  const path = join(demoDir, 'terrain-israel.mbtiles')
  const ref = reference(new Uint8Array(readFileSync(path)))
  const copied = await importMbtiles(toFile(path, 'terrain-israel.mbtiles'))
  const referenced = await importMbtilesByReference(toFile(path, 'terrain-israel.mbtiles'))
  const keys = [...ref.keys()].slice(0, 20)
  let same = 0
  for (const key of keys) {
    const [z, x, y] = key.split('|').map(Number)
    const a = await getTileBytes(copied, z, x, y)
    const b = await getTileBytes(referenced, z, x, y)
    if (a && b && eq(a, b)) same++
  }
  ok(same === keys.length, 'copy and reference agree on ' + same + '/' + keys.length + ' sampled tiles')
  await removeLayer(copied.id)
  await removeLayer(referenced.id)
}

console.log('5. WITHOUT ROWID MBTiles (tilemaker-style) — copy + reference')
{
  const db = new SQL.Database()
  db.run('CREATE TABLE metadata (name text, value text)')
  db.run("INSERT INTO metadata VALUES ('name', 'WOR demo'), ('scheme', 'tms')")
  db.run('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB, PRIMARY KEY (zoom_level, tile_column, tile_row)) WITHOUT ROWID')
  const xyz = new Map<string, Uint8Array>()
  for (const [z, x, tmsY] of [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]] as [number, number, number][]) {
    const data = new Uint8Array([0x89, 0x50, 0x4e, 0x47, z + 10, x, tmsY, 77]) /* PNG magic — validation sniff */
    db.run('INSERT INTO tiles VALUES (?, ?, ?, ?)', [z, x, tmsY, data])
    xyz.set(`${z}|${x}|${(1 << z) - 1 - tmsY}`, data)
  }
  const bytes = db.export()
  db.close()

  const copied = await importMbtiles(new File([bytes as unknown as BlobPart], 'wor-demo.mbtiles', { type: 'application/x-sqlite3' }))
  ok(copied.durable === true && copied.name === 'WOR demo', `copy import: durable=${copied.durable}, name=${copied.name}`)
  const referenced = await importMbtilesByReference(new File([bytes as unknown as BlobPart], 'wor-demo.mbtiles', { type: 'application/x-sqlite3' }))
  ok(referenced.source === 'file' && (referenced.stored ?? -1) === 0, `reference import: source=${referenced.source}, stored=${referenced.stored}`)

  let copyOk = 0
  let refOk = 0
  for (const [key, blob] of xyz) {
    const [z, x, y] = key.split('|').map(Number)
    const a = await getTileBytes(copied, z, x, y)
    const b = await getTileBytes(referenced, z, x, y)
    if (a && eq(a, blob)) copyOk++
    if (b && eq(b, blob)) refOk++
  }
  ok(copyOk === xyz.size, `copy tiles byte-identical (${copyOk}/${xyz.size})`)
  ok(refOk === xyz.size, `reference tiles byte-identical (${refOk}/${xyz.size})`)
  await removeLayer(copied.id)
  await removeLayer(referenced.id)
}

console.log('6. GeoPackage (.gpkg) — copy + reference, XYZ orientation')
{
  const db = new SQL.Database()
  db.run('CREATE TABLE gpkg_contents (table_name TEXT NOT NULL, data_type TEXT NOT NULL, identifier TEXT, description TEXT, last_change DATETIME, min_x DOUBLE, min_y DOUBLE, max_x DOUBLE, max_y DOUBLE, srs_id INTEGER)')
  db.run("INSERT INTO gpkg_contents VALUES ('imagery', 'tiles', 'Israel demo', 'gpkg fixture', '2026-01-01', 34, 29, 36, 33, 4326)")
  db.run('CREATE TABLE gpkg_tile_matrix (table_name TEXT NOT NULL, zoom_level INTEGER NOT NULL, matrix_width INTEGER NOT NULL, matrix_height INTEGER NOT NULL, tile_width INTEGER NOT NULL, tile_height INTEGER NOT NULL, pixel_x_size DOUBLE NOT NULL, pixel_y_size DOUBLE NOT NULL)')
  db.run("INSERT INTO gpkg_tile_matrix VALUES ('imagery', 0, 1, 1, 256, 256, 0.7, 0.7), ('imagery', 1, 2, 2, 256, 256, 0.35, 0.35)")
  /* gpkg tile_row 0 = top row — the XYZ scheme, no flip on read. */
  db.run('CREATE TABLE imagery (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB, PRIMARY KEY (zoom_level, tile_column, tile_row)) WITHOUT ROWID')
  const xyz = new Map<string, Uint8Array>()
  for (const [z, x, y] of [[0, 0, 0], [1, 0, 0], [1, 1, 1]] as [number, number, number][]) {
    const data = new Uint8Array([0x89, 0x50, 0x4e, 0x47, z + 40, x, y, 88]) /* PNG magic — validation sniff */
    db.run('INSERT INTO imagery VALUES (?, ?, ?, ?)', [z, x, y, data])
    xyz.set(`${z}|${x}|${y}`, data)
  }
  const bytes = db.export()
  db.close()

  const copied = await importMbtiles(new File([bytes as unknown as BlobPart], 'demo.gpkg', { type: 'application/geopackage+sqlite3' }))
  ok(copied.name === 'Israel demo', `name from gpkg_contents: ${copied.name}`)
  ok(copied.minZoom === 0 && copied.maxZoom === 1, `zoom range from tile matrix: z${copied.minZoom}-${copied.maxZoom}`)
  ok(JSON.stringify(copied.bounds) === JSON.stringify([34, 29, 36, 33]), `bounds: ${JSON.stringify(copied.bounds)}`)
  ok(copied.container === 'gpkg', `container = ${copied.container}`)

  const referenced = await importMbtilesByReference(new File([bytes as unknown as BlobPart], 'demo.gpkg', { type: 'application/geopackage+sqlite3' }))
  ok(referenced.source === 'file' && referenced.container === 'gpkg', `reference: source=${referenced.source}, container=${referenced.container}`)

  let copyOk = 0
  let refOk = 0
  for (const [key, blob] of xyz) {
    const [z, x, y] = key.split('|').map(Number)
    const a = await getTileBytes(copied, z, x, y)
    const b = await getTileBytes(referenced, z, x, y)
    if (a && eq(a, blob)) copyOk++
    if (b && eq(b, blob)) refOk++
  }
  ok(copyOk === xyz.size && refOk === xyz.size, `tiles byte-identical (copy ${copyOk}/${xyz.size}, reference ${refOk}/${xyz.size})`)
  await removeLayer(copied.id)
  await removeLayer(referenced.id)
}

console.log('7. PMTiles — opened without copying (leaf directory + dedup run)')
{
  const gzip = async (data: Uint8Array): Promise<Uint8Array> => {
    const exact = data.slice()
    const stream = new Blob([exact.buffer as ArrayBuffer]).stream().pipeThrough(new CompressionStream('gzip'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
  }
  const varint = (n: number): number[] => {
    const out: number[] = []
    do {
      let b = n % 128
      n = Math.floor(n / 128)
      if (n > 0) b |= 0x80
      out.push(b)
    } while (n > 0)
    return out
  }
  /* Columnar directory per PMTiles spec §4.2 (ids delta / runs / lengths / offsets). */
  const encodeDir = (entries: { id: number; run: number; len: number; off: number }[]): Uint8Array => {
    const ids: number[] = []
    const runs: number[] = []
    const lens: number[] = []
    const offs: number[] = []
    let last = 0
    for (const e of entries) {
      ids.push(...varint(e.id - last))
      last = e.id
      runs.push(...varint(e.run))
      lens.push(...varint(e.len))
    }
    let nextByte = 0
    entries.forEach((e, i) => {
      if (i > 0 && e.off === nextByte) offs.push(0)
      else offs.push(...varint(e.off + 1))
      nextByte = e.off + e.len
    })
    return new Uint8Array([...varint(entries.length), ...ids, ...runs, ...lens, ...offs])
  }
  const concat = (parts: Uint8Array[]): Uint8Array => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
    let at = 0
    for (const p of parts) {
      out.set(p, at)
      at += p.length
    }
    return out
  }

  /* Spec §3.2 tile-id table (Hilbert, cumulative from zoom 0). */
  ok(
    zxyToTileId(0, 0, 0) === 0 && zxyToTileId(1, 0, 0) === 1 && zxyToTileId(1, 0, 1) === 2 &&
    zxyToTileId(1, 1, 1) === 3 && zxyToTileId(1, 1, 0) === 4 && zxyToTileId(2, 0, 0) === 5,
    'zxyToTileId matches the spec table',
  )

  const A = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0]) /* z0/0/0 → id 0 */
  const B = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1]) /* ids 1–4 share this blob (dedup run) */
  const z2 = new Map<number, Uint8Array>()
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      const id = zxyToTileId(2, x, y)
      z2.set(id, new Uint8Array([0x89, 0x50, 0x4e, 0x47, id & 0xff]))
    }
  }
  const dataParts: Uint8Array[] = [A, B]
  let dataOff = A.length + B.length
  const leafEntries = [...z2.keys()].sort((a, b) => a - b).map((id) => {
    const blob = z2.get(id)!
    const entry = { id, run: 1, len: blob.length, off: dataOff }
    dataParts.push(blob)
    dataOff += blob.length
    return entry
  })
  const leafBytes = await gzip(encodeDir(leafEntries))
  const rootBytes = await gzip(encodeDir([
    { id: 0, run: 1, len: A.length, off: 0 },
    { id: 1, run: 4, len: B.length, off: A.length },
    { id: 5, run: 0, len: leafBytes.length, off: 0 }, /* leaf pointer (leaf-section offsets) */
  ]))
  const metaBytes = await gzip(new TextEncoder().encode(JSON.stringify({ name: 'Synthetic PMTiles', attribution: 'fixture' })))

  const header = new Uint8Array(127)
  header.set(new TextEncoder().encode('PMTiles'), 0)
  header[7] = 3
  const rootOff = 127
  const metaOff = rootOff + rootBytes.length
  const leafOff = metaOff + metaBytes.length
  const tileOff = leafOff + leafBytes.length
  const dv = new DataView(header.buffer)
  dv.setBigUint64(8, BigInt(rootOff), true)
  dv.setBigUint64(16, BigInt(rootBytes.length), true)
  dv.setBigUint64(24, BigInt(metaOff), true)
  dv.setBigUint64(32, BigInt(metaBytes.length), true)
  dv.setBigUint64(40, BigInt(leafOff), true)
  dv.setBigUint64(48, BigInt(leafBytes.length), true)
  dv.setBigUint64(56, BigInt(tileOff), true)
  dv.setBigUint64(64, BigInt(dataOff), true)
  dv.setBigUint64(72, BigInt(21), true) /* 1 + 4 + 16 addressed tiles */
  header[96] = 1 /* clustered */
  header[97] = 2 /* directories: gzip */
  header[98] = 1 /* tiles: none */
  header[99] = 2 /* PNG */
  header[100] = 0
  header[101] = 2 /* z0–z2 */
  dv.setInt32(102, 340_000_000, true)
  dv.setInt32(106, 290_000_000, true)
  dv.setInt32(110, 360_000_000, true)
  dv.setInt32(114, 330_000_000, true)
  header[118] = 1
  dv.setInt32(119, 350_000_000, true)
  dv.setInt32(123, 310_000_000, true)
  const bytes = concat([header, rootBytes, metaBytes, leafBytes, ...dataParts])

  /* The copy-flow entry point auto-detects PMTiles and opens by reference. */
  const layer = await importMbtiles(new File([bytes as unknown as BlobPart], 'synthetic.pmtiles', { type: 'application/octet-stream' }))
  ok(layer.source === 'file' && layer.container === 'pmtiles', `source=${layer.source}, container=${layer.container}`)
  ok((layer.stored ?? -1) === 0, `stored = ${layer.stored} (nothing in browser storage)`)
  ok(layer.name === 'Synthetic PMTiles', `name from metadata: ${layer.name}`)
  ok(layer.tileCount === 21, `tileCount from header: ${layer.tileCount}`)
  ok(layer.minZoom === 0 && layer.maxZoom === 2, `zoom range z${layer.minZoom}-${layer.maxZoom}`)
  ok(JSON.stringify(layer.bounds) === JSON.stringify([34, 29, 36, 33]), `bounds: ${JSON.stringify(layer.bounds)}`)

  const got = async (z: number, x: number, y: number) => getTileBytes(layer, z, x, y)
  const rootTile = await got(0, 0, 0)
  ok(!!rootTile && eq(rootTile, A), 'z0 tile from root directory')
  let runHits = 0
  for (const [x, y] of [[0, 0], [0, 1], [1, 1], [1, 0]] as [number, number][]) {
    const t = await got(1, x, y)
    if (t && eq(t, B)) runHits++
  }
  ok(runHits === 4, `dedup run shares one blob (${runHits}/4)`)
  let leafHits = 0
  for (let x = 0; x < 4; x++) {
    for (let y = 0; y < 4; y++) {
      const t = await got(2, x, y)
      if (t && eq(t, z2.get(zxyToTileId(2, x, y))!)) leafHits++
    }
  }
  ok(leafHits === 16, `leaf directory lookups (${leafHits}/16)`)
  ok((await got(3, 0, 0)) === null, 'above maxZoom -> null')
  ok((await got(1, 9, 9)) === null, 'out-of-bounds tile -> null')
  await removeLayer(layer.id)
}

console.log('8. streaming manifest layers can be deleted (tombstoned)')
{
  /* localStorage shim so the tombstone round-trips in Node. */
  const store = new Map<string, string>()
  ;(globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v) },
    removeItem: (k: string) => { store.delete(k) },
  }
  const manifests: Record<string, unknown> = {
    '/layers/index.json': [{ file: 'gibs.json' }],
    '/layers/gibs.json': { id: 'stream-gibs', name: 'GIBS Satellite (online)', template: 'https://example.com/{z}/{x}/{y}', kind: 'satellite' },
  }
  const realFetch = globalThis.fetch
  ;(globalThis as unknown as { fetch: unknown }).fetch = (async (url: string) => {
    const body = manifests[url]
    return { ok: body !== undefined, json: async () => body } as Response
  })
  try {
    let layers = await listLayers()
    ok(layers.some((l) => l.id === 'stream-gibs'), 'manifest streaming layer listed')
    await removeLayer('stream-gibs')
    layers = await listLayers()
    ok(!layers.some((l) => l.id === 'stream-gibs'), 'streaming layer deleted (gone from the list)')
    ok(getHiddenStreaming().includes('stream-gibs'), 'tombstone recorded in the hidden-streaming set')
    ok(!getHiddenBundled().includes('stream-gibs'), 'bundled tombstones untouched')
    restoreBundledLayers()
    ok(getHiddenStreaming().includes('stream-gibs'), 'Restore bundled demos does not resurrect streaming deletions')
  } finally {
    ;(globalThis as unknown as { fetch: unknown }).fetch = realFetch
  }
}

console.log('9. display side: one side at a time, enabled-only, vector fallback')
{
  const ds = await import('../src/components/map/displaySide.ts')
  const { getActiveRasterId, setActiveRasterId } = await import('../src/lib/rasterLayers.ts')
  const mk = (id: string, kind: string) =>
    ({ id, name: id, kind, builtin: false, minZoom: 0, maxZoom: 6, size: 1, source: 'file', tileCount: 1, partial: false, attribution: '' })
  const layers = [mk('sat-a', 'satellite'), mk('ter-a', 'terrain'), mk('cus-a', 'custom')]
  const stackOf = (): Array<{ kind: string; id: string; visible: boolean }> => {
    try {
      const raw = localStorage.getItem('geocorp.raster.stack.v1')
      return raw ? (JSON.parse(raw) as { overlays: Array<{ kind: string; id: string; visible: boolean }> }).overlays : []
    } catch { return [] }
  }
  const vis = (id: string) => Boolean(stackOf().find((e) => e.kind === 'raster' && e.id === id)?.visible)

  /* Both enabled, satellite displayed: terrain gated off but STILL enabled. */
  ds.setEnabledRasterIds(['sat-a', 'ter-a'])
  setActiveRasterId('sat-a')
  ds.showSide('satellite', layers)
  ok(getActiveRasterId() === 'sat-a', 'satellite side: satellite is the base')
  ok(vis('sat-a') && !vis('ter-a'), 'satellite side: terrain gated off while satellite draws')

  /* Flip via the TERRAIN segment: only terrain draws, satellite stays enabled. */
  ds.showSide('terrain', layers, { preferredBase: 'ter-a' })
  ok(getActiveRasterId() === 'ter-a', 'terrain side: terrain promoted to base')
  ok(!vis('sat-a') && vis('ter-a'), 'terrain side: satellite gated off while terrain draws')
  ok(ds.isRasterEnabled('sat-a') && ds.isRasterEnabled('ter-a'), 'gating never un-enables the other side')

  /* Strict: with nothing enabled, no side has anything to display. */
  ds.setEnabledRasterIds([])
  ok(!ds.hasEnabledOfSide('satellite', layers) && !ds.hasEnabledOfSide('terrain', layers), 'strict: empty enabled set → no displayable side')
  ds.showSide('satellite', layers)
  ok(getActiveRasterId() === null && !vis('sat-a'), 'strict: nothing enabled → vector base, nothing draws')

  /* Non-sided packs draw even in vector mode; disabling removes display only. */
  ds.setEnabledRasterIds(['cus-a'])
  ds.showSide('none', layers)
  ok(getActiveRasterId() === 'cus-a' && vis('cus-a'), 'non-sided enabled pack draws on the vector side')
  ds.setEnabledRasterIds([])
  ds.showSide('none', layers)
  ok(getActiveRasterId() === null && !vis('cus-a'), 'disabling falls back to the vector basemap')
}

console.log('10. Open without copying — mbutil view schema, concurrent first paint, deep zoom')
{
  /* Deduplicated MBTiles (tiles = VIEW over map + images) — mbutil/MapTiler/gdal
     write this; it used to fail with "The archive has no tiles table". */
  const db = new SQL.Database()
  db.run('CREATE TABLE metadata (name text, value text)')
  db.run("INSERT INTO metadata VALUES ('name', 'Dedup satellite'), ('format', 'jpg'), ('bounds', '34.2,29.4,35.9,33.4'), ('minzoom', '0'), ('maxzoom', '3')")
  db.run('CREATE TABLE map (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_id TEXT)')
  db.run('CREATE TABLE images (tile_data blob, tile_id text)')
  db.run('CREATE UNIQUE INDEX map_index ON map (zoom_level, tile_column, tile_row)')
  db.run('CREATE UNIQUE INDEX images_id ON images (tile_id)')
  db.run('CREATE VIEW tiles AS SELECT map.zoom_level AS zoom_level, map.tile_column AS tile_column, map.tile_row AS tile_row, images.tile_data AS tile_data FROM map JOIN images ON images.tile_id = map.tile_id')
  const xyz = new Map<string, Uint8Array>()
  const seen = new Set<string>()
  for (let z = 0; z <= 3; z++) {
    for (let x = 0; x < 2 ** z; x++) {
      for (let tmsY = 0; tmsY < 2 ** z; tmsY++) {
        const water = (x + tmsY) % 3 === 0 /* shared "ocean" image */
        const id = water ? 'ocean' : `t${z}-${x}-${tmsY}`
        const data = new Uint8Array(water ? 5000 : 20000 + z * 1000 + x * 37 + tmsY)
        data[0] = 0xff; data[1] = 0xd8; data[2] = 0xff
        if (!water) { data[3] = z; data[4] = x; data[5] = tmsY }
        for (let i = 6; i < data.length; i++) data[i] = (i * 31 + (water ? 0 : x * 7 + tmsY)) & 0xff
        if (!seen.has(id)) { seen.add(id); db.run('INSERT INTO images VALUES (?, ?)', [data, id]) }
        db.run('INSERT INTO map VALUES (?, ?, ?, ?)', [z, x, tmsY, id])
        xyz.set(`${z}|${x}|${2 ** z - 1 - tmsY}`, data)
      }
    }
  }
  const bytes = db.export()
  db.close()
  const file = new File([bytes as unknown as BlobPart], 'dedup-satellite.mbtiles', { type: 'application/x-sqlite3' })
  const layer = await importMbtilesByReference(file)
  ok(layer.source === 'file' && (layer.stored ?? -1) === 0 && layer.kind === 'satellite', `view schema opens without copying (stored=${layer.stored}, kind=${layer.kind})`)
  ok(Array.isArray(layer.bounds) && layer.bounds[0] === 34.2, 'bounds metadata kept for fit-to-layer')
  /* The first paint asks for every visible tile at once. */
  const keys = [...xyz.keys()]
  const t0 = performance.now()
  const results = await Promise.all(keys.map(async (key) => {
    const [z, x, y] = key.split('|').map(Number)
    const got = await getTileBytes(layer, z, x, y)
    return Boolean(got && eq(got, xyz.get(key)!))
  }))
  const ms = performance.now() - t0
  ok(results.every(Boolean), `${keys.length} concurrent tile reads byte-identical (${ms.toFixed(0)} ms)`)
  ok((await getTileBytes(layer, 3, 99, 99)) === null, 'hole → null')
  /* z31+ must not overflow 32-bit math (TMS flip used 1 << z). */
  ok((await getTileBytes(layer, 33, 5, 2 ** 33 - 1)) === null, 'z33 request resolves cleanly (no 32-bit overflow)')
  const copied = await importMbtiles(new File([bytes as unknown as BlobPart], 'dedup-satellite.mbtiles', { type: 'application/x-sqlite3' }))
  let copyOk = 0
  for (const key of keys) {
    const [z, x, y] = key.split('|').map(Number)
    const got = await getTileBytes(copied, z, x, y)
    if (got && eq(got, xyz.get(key)!)) copyOk++
  }
  ok(copyOk === keys.length, `copy import of the view schema reads ${copyOk}/${keys.length} tiles`)
  await removeLayer(layer.id)
  await removeLayer(copied.id)
}

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURE(S)')
process.exit(failures === 0 ? 0 : 1)
