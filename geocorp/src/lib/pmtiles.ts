/**
 * PMTiles v3 reader — single-file tile archives read **in place**.
 *
 * Spec and algorithms follow protomaps/PMTiles (MIT): a fixed 127-byte
 * header, columnar varint directories, Hilbert-curve tile ids and optional
 * leaf directories. Every read goes through the shared {@link ByteSource}
 * (`Blob.slice()` for picked files, HTTP `Range` for URLs), so a 200 GB
 * archive opens without buffering it — the same no-copy contract as
 * referenced MBTiles layers: nothing but layer metadata reaches IndexedDB.
 */
import type { ByteSource } from './sqliteFile'

export interface PmtilesHeader {
  specVersion: number
  rootOffset: number
  rootLength: number
  metadataOffset: number
  metadataLength: number
  leafOffset: number
  leafLength: number
  tileDataOffset: number
  /** Total tiles before run-length encoding; 0 = unknown. */
  numAddressedTiles: number
  clustered: boolean
  /** 0 unknown · 1 none · 2 gzip · 3 brotli · 4 zstd (directories + metadata) */
  internalCompression: number
  /** Same enum as `internalCompression`, applied to the tile bytes. */
  tileCompression: number
  /** 0 unknown · 1 MVT · 2 PNG · 3 JPEG · 4 WebP · 5 AVIF · 6 MapLibre vector */
  tileType: number
  minZoom: number
  maxZoom: number
  /** west, south, east, north (degrees) */
  bounds: [number, number, number, number]
  /** lon, lat, zoom */
  center: [number, number, number]
}

interface Entry {
  tileId: number
  offset: number
  length: number
  runLength: number
}

export interface PmtilesArchive {
  header: PmtilesHeader
  /** JSON metadata section ({} when absent). */
  getMetadata(): Promise<Record<string, unknown>>
  /** Raw tile bytes for z/x/y (XYZ orientation), or null when absent. */
  getTile(z: number, x: number, y: number): Promise<Uint8Array | null>
}

/* ------------------------------ byte helpers ------------------------------ */

const readVarint = (buf: Uint8Array, pos: { i: number }): number => {
  let result = 0
  let shift = 1
  for (;;) {
    if (pos.i >= buf.length) throw new Error('Corrupt PMTiles directory (truncated varint)')
    const b = buf[pos.i++]
    result += (b & 0x7f) * shift
    if ((b & 0x80) === 0) break
    shift *= 128
    if (shift > Number.MAX_SAFE_INTEGER) throw new Error('Corrupt PMTiles directory (varint too long)')
  }
  return result
}

const u64le = (bytes: Uint8Array, offset: number): number => {
  if (offset + 8 > bytes.length) throw new Error('Not a PMTiles archive (short header)')
  const v = new DataView(bytes.buffer, bytes.byteOffset + offset, 8)
  return Number(v.getBigUint64(0, true))
}

const i32le = (bytes: Uint8Array, offset: number): number => {
  if (offset + 4 > bytes.length) throw new Error('Not a PMTiles archive (short header)')
  const v = new DataView(bytes.buffer, bytes.byteOffset + offset, 4)
  return v.getInt32(0, true) / 10_000_000
}

/* --------------------------- Hilbert tile ids ----------------------------- */
/* Ported from the official pmtiles implementation (MIT): the tile id is the
   cumulative position on a series of Hilbert curves starting at zoom 0. */

const rotate = (n: number, x: number, y: number, rx: number, ry: number): [number, number] => {
  if (ry === 0) {
    if (rx !== 0) return [n - 1 - y, n - 1 - x]
    return [y, x]
  }
  return [x, y]
}

export const zxyToTileId = (z: number, x: number, y: number): number => {
  if (z < 0 || z > 26) throw new Error('Tile zoom level exceeds max safe number limit (26)')
  if (x < 0 || y < 0 || x >= 1 << z || y >= 1 << z) throw new Error('tile x/y outside zoom level bounds')
  if (z === 0) return 0
  let acc = ((1 << z) * (1 << z) - 1) / 3
  let a = z - 1
  let tx = x
  let ty = y
  for (let s = 1 << a; s > 0; s >>= 1) {
    const rx = tx & s
    const ry = ty & s
    acc += ((3 * rx) ^ ry) * (1 << a)
    ;[tx, ty] = rotate(s, tx, ty, rx, ry)
    a--
  }
  return acc
}

/* --------------------------- directory decoding --------------------------- */

/** Columnar directory per spec §4.2/§A.2 (then decompressed by the caller). */
const decodeDirectory = (bytes: Uint8Array): Entry[] => {
  const pos = { i: 0 }
  const n = readVarint(bytes, pos)
  if (n <= 0) return []
  const entries: Entry[] = []
  let lastId = 0
  for (let i = 0; i < n; i++) {
    lastId += readVarint(bytes, pos)
    entries.push({ tileId: lastId, offset: 0, length: 0, runLength: 1 })
  }
  for (let i = 0; i < n; i++) entries[i].runLength = readVarint(bytes, pos)
  for (let i = 0; i < n; i++) entries[i].length = readVarint(bytes, pos)
  for (let i = 0; i < n; i++) {
    const v = readVarint(bytes, pos)
    if (v === 0 && i > 0) entries[i].offset = entries[i - 1].offset + entries[i - 1].length
    else entries[i].offset = v - 1
  }
  return entries
}

/** Largest entry with `tileId <= id` (exact hit, inside a run, or a leaf pointer). */
const findTile = (entries: Entry[], tileId: number): Entry | null => {
  let m = 0
  let n = entries.length - 1
  while (m <= n) {
    const k = (n + m) >> 1
    const cmp = tileId - entries[k].tileId
    if (cmp > 0) m = k + 1
    else if (cmp < 0) n = k - 1
    else return entries[k]
  }
  if (n >= 0) {
    const e = entries[n]
    if (e.runLength === 0) return e
    if (tileId - e.tileId < e.runLength) return e
  }
  return null
}

/* ------------------------------ decompression ----------------------------- */

const decompress = async (bytes: Uint8Array, compression: number): Promise<Uint8Array> => {
  if (compression === 0 || compression === 1) return bytes
  if (compression === 2) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This environment cannot decompress gzip PMTiles data')
    const exact = bytes.slice()
    const stream = new Blob([exact.buffer as ArrayBuffer]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(stream).arrayBuffer())
  }
  throw new Error(
    compression === 3 ? 'Brotli-compressed PMTiles archives are not supported' : 'Zstandard-compressed PMTiles archives are not supported',
  )
}

/* -------------------------------- archive --------------------------------- */

/** True when the leading bytes are the PMTiles magic ("PMTiles"). */
export const isPmtilesBytes = (head: Uint8Array): boolean =>
  head.length >= 7 &&
  head[0] === 0x50 && head[1] === 0x4d && head[2] === 0x54 && head[3] === 0x69 &&
  head[4] === 0x6c && head[5] === 0x65 && head[6] === 0x73

const parseHeader = (bytes: Uint8Array): PmtilesHeader => {
  if (bytes.length < 127) throw new Error('Not a PMTiles archive (short header)')
  if (!isPmtilesBytes(bytes)) throw new Error('Not a PMTiles archive')
  const version = bytes[7]
  if (version > 3) throw new Error(`Archive is spec version ${version} but this reader supports up to spec version 3`)
  return {
    specVersion: version,
    rootOffset: u64le(bytes, 8),
    rootLength: u64le(bytes, 16),
    metadataOffset: u64le(bytes, 24),
    metadataLength: u64le(bytes, 32),
    leafOffset: u64le(bytes, 40),
    leafLength: u64le(bytes, 48),
    tileDataOffset: u64le(bytes, 56),
    numAddressedTiles: u64le(bytes, 72),
    clustered: bytes[96] === 1,
    internalCompression: bytes[97],
    tileCompression: bytes[98],
    tileType: bytes[99],
    minZoom: bytes[100],
    maxZoom: bytes[101],
    bounds: [i32le(bytes, 102), i32le(bytes, 106), i32le(bytes, 110), i32le(bytes, 114)],
    center: [i32le(bytes, 119), i32le(bytes, 123), bytes[118]],
  }
}

/**
 * Open a PMTiles archive over any random-access byte source. Reads only the
 * 127-byte header up front; directories are fetched lazily per lookup and the
 * root directory is cached after the first tile.
 */
export const openPmtiles = async (source: ByteSource): Promise<PmtilesArchive> => {
  const header = parseHeader(await source.read(0, 127))
  let rootCache: Entry[] | null = null
  const readDirectory = async (offset: number, length: number): Promise<Entry[]> => {
    if (length <= 0) return []
    const raw = await source.read(offset, length)
    return decodeDirectory(await decompress(raw, header.internalCompression))
  }
  return {
    header,
    async getMetadata() {
      if (header.metadataLength <= 0) return {}
      const raw = await source.read(header.metadataOffset, header.metadataLength)
      const json = await decompress(raw, header.internalCompression)
      try {
        const parsed: unknown = JSON.parse(new TextDecoder().decode(json))
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
      } catch {
        return {}
      }
    },
    async getTile(z, x, y) {
      if (z < header.minZoom || z > header.maxZoom) return null
      let tileId: number
      try {
        tileId = zxyToTileId(z, x, y)
      } catch {
        return null
      }
      let dirOffset = header.rootOffset
      let dirLength = header.rootLength
      for (let depth = 0; depth <= 3; depth++) {
        const dir = depth === 0 && rootCache ? rootCache : await readDirectory(dirOffset, dirLength)
        if (depth === 0 && !rootCache) rootCache = dir
        const entry = findTile(dir, tileId)
        if (!entry) return null
        if (entry.runLength > 0) {
          const raw = await source.read(header.tileDataOffset + entry.offset, entry.length)
          return decompress(raw, header.tileCompression)
        }
        dirOffset = header.leafOffset + entry.offset
        dirLength = entry.length
      }
      throw new Error('Maximum directory depth exceeded')
    },
  }
}
