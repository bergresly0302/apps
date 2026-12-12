/**
 * Streaming, read-only SQLite reader for very large MBTiles archives.
 *
 * Why this exists: the importer used to do `await file.arrayBuffer()` and hand
 * the whole archive to sql.js — which means a pack is limited by RAM (a tab
 * holds a few GB at most) long before it is limited by storage. A 100 GB
 * MBTiles therefore could never be imported, even on a machine with plenty of
 * free disk.
 *
 * This module reads the SQLite file format **in place**, through a
 * random-access `ByteSource` (a picked `File`/`Blob` via `slice()`, or an HTTP
 * URL via `Range` requests), page by page:
 *
 *   - O(page-size) memory at any time — never the whole archive,
 *   - tiles are yielded in rowid order so the caller can index them in pages,
 *   - `locate` mode decodes only record headers and skips overflow pages, so
 *     building a tile-offset index reads a small fraction of the file,
 *   - `readBlob` assembles a single tile (local bytes + overflow chain) for
 *     the copy path.
 *
 * Only what MBTiles actually needs is implemented: rowid table btrees
 * (pages type 5/10), record serial types, overflow chains, and the schema
 * walk to find `tiles`. The format is stable and documented in SQLite's
 * file format note; correctness is verified against sql.js in
 * `scripts/test-sqlite-reader.ts`.
 */

/* --------------------------- Byte sources ------------------------------ */

/** Random-access, sized byte source. Reads may return fewer bytes at EOF. */
export interface ByteSource {
  readonly size: number
  read(offset: number, length: number): Promise<Uint8Array>
}

/** Wrap a Blob/File for random access — O(1) per read, no buffering. */
export const blobSource = (blob: Blob): ByteSource => ({
  size: blob.size,
  async read(offset: number, length: number): Promise<Uint8Array> {
    if (length <= 0 || offset < 0 || offset >= blob.size) return new Uint8Array(0)
    const end = Math.min(blob.size, offset + length)
    const buf = await blob.slice(offset, end).arrayBuffer()
    return new Uint8Array(buf)
  },
})

/** The server ignored the Range request (HTTP 200 with the full body). */
export class RangeUnsupportedError extends Error {
  /** The already-issued full-body response, when there is one — the caller may consume it as a fallback. */
  response?: Response
  /** Total size when known (Content-Length), else 0. */
  totalSize: number

  constructor(message: string, response?: Response, totalSize = 0) {
    super(message)
    this.name = 'RangeUnsupportedError'
    this.response = response
    this.totalSize = totalSize
  }
}

/**
 * Open an HTTP(S) URL as a random-access source using `Range` requests
 * (the same access pattern `slice()` gives a local file). Probes with a
 * one-byte ranged GET; servers that ignore Range raise
 * {@link RangeUnsupportedError} so the caller can fall back.
 */
export const openHttpRangeSource = async (url: string, headers: Record<string, string> = {}): Promise<ByteSource> => {
  let probe: Response
  try {
    probe = await fetch(url, { headers: { ...headers, Range: 'bytes=0-0' }, credentials: 'omit' })
  } catch {
    throw new Error(`Could not read ${url} (network error)`)
  }
  if (probe.status === 206) {
    const contentRange = probe.headers.get('Content-Range') ?? ''
    const total = Number(contentRange.split('/')[1])
    await probe.arrayBuffer().catch(() => undefined)
    if (!Number.isFinite(total) || total <= 0) {
      throw new Error(`Could not determine the size of ${url}`)
    }
    return {
      size: total,
      async read(offset: number, length: number): Promise<Uint8Array> {
        if (length <= 0 || offset < 0 || offset >= total) return new Uint8Array(0)
        const end = Math.min(total, offset + length) - 1
        let res: Response
        try {
          res = await fetch(url, { headers: { ...headers, Range: `bytes=${offset}-${end}` }, credentials: 'omit' })
        } catch {
          throw new Error(`Could not read ${url} (network error)`)
        }
        if (res.status !== 206 && res.status !== 200) {
          throw new Error(`Could not read ${url} (HTTP ${res.status})`)
        }
        /* A 200 here means Range stopped being honoured mid-session —
           the body would be the whole file, so refuse rather than buffer. */
        if (res.status === 200) {
          const size = Number(res.headers.get('content-length') ?? 0)
          await res.body?.cancel().catch(() => undefined)
          throw new RangeUnsupportedError(`The server for ${url} does not support byte-range requests`, undefined, size)
        }
        return new Uint8Array(await res.arrayBuffer())
      },
    }
  }
  if (probe.status === 200) {
    const total = Number(probe.headers.get('content-length') ?? 0)
    /* Keep the body: for small files the caller may buffer it as a fallback. */
    throw new RangeUnsupportedError(
      `The server for ${url} does not support byte-range requests`,
      probe,
      Number.isFinite(total) ? total : 0,
    )
  }
  await probe.body?.cancel().catch(() => undefined)
  throw new Error(`Could not read ${url} (HTTP ${probe.status})`)
}

/** Largest archive we are willing to buffer when a server has no Range support. */
export const RANGE_FALLBACK_MAX = 256 * 1024 * 1024

/**
 * Open a URL as a {@link ByteSource}: ranged reads when the server supports
 * them, otherwise a full buffer — but only for small files, so a big archive
 * on a Range-less server fails with a clear message instead of an OOM.
 */
export const openUrlSource = async (url: string, headers: Record<string, string> = {}): Promise<ByteSource> => {
  try {
    return await openHttpRangeSource(url, headers)
  } catch (error) {
    if (!(error instanceof RangeUnsupportedError)) throw error
    let blob: Blob
    if (error.response) {
      blob = await error.response.blob()
    } else {
      const res = await fetch(url, { headers, credentials: 'omit' })
      if (!res.ok) throw new Error(`Could not read ${url} (HTTP ${res.status})`)
      blob = await res.blob()
    }
    if (blob.size > RANGE_FALLBACK_MAX) {
      throw new Error(
        `The file at ${url} is ${formatGb(blob.size)} and the server does not support byte-range requests, so it cannot be read piecewise. Serve it with Range support (any static file server does) or import the .mbtiles file directly.`,
      )
    }
    return blobSource(blob)
  }
}

const formatGb = (bytes: number) =>
  bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : `${Math.round(bytes / 1024 ** 2)} MB`

/* --------------------------- Low-level --------------------------------- */

const u16 = (b: Uint8Array, off: number) => (b[off] << 8) | b[off + 1]
const u32 = (b: Uint8Array, off: number) =>
  ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0

/** SQLite varint: 1–9 big-endian bytes, low 7 bits each, high bit = continue
 *  (the 9th byte contributes all 8 bits). Values beyond 2^53 do not occur in
 *  MBTiles rowids/headers; decode with multiplicative accumulation so no
 *  32-bit shift truncation can bite. */
const varint = (b: Uint8Array, off: number): { value: number; next: number } => {
  let value = 0
  let i = 0
  for (; i < 8; i++) {
    const at = off + i
    if (at >= b.length) throw new Error('Corrupt archive (varint past end of page)')
    const byte = b[at]
    value = value * 128 + (byte & 0x7f)
    if ((byte & 0x80) === 0) return { value, next: off + i + 1 }
  }
  const at = off + 8
  if (at >= b.length) throw new Error('Corrupt archive (varint past end of page)')
  value = value * 256 + b[at]
  return { value, next: off + 9 }
}

/** Payload bytes stored inline on the btree page vs. spilled to overflow pages.
 *  SQLite file format §2.6.1 — table btree X = usable−35; all integer math. */
export const localPayloadLength = (payload: number, usable: number, isTable: boolean): number => {
  const x = isTable ? usable - 35 : Math.floor(((usable - 12) * 64) / 255) - 23
  if (payload <= x) return payload
  const m = Math.floor(((usable - 12) * 32) / 255) - 23
  const k = m + ((payload - m) % (usable - 4))
  return k <= x ? k : m
}

/** Byte length of one record value given its serial type code. */
const serialSize = (s: number): number => {
  if (s === 0) return 0
  if (s >= 1 && s <= 6) return [0, 1, 2, 3, 4, 6, 8][s]
  if (s === 7) return 8
  if (s === 8 || s === 9) return 0
  if (s === 10 || s === 11) return 0
  return s % 2 === 0 ? (s - 12) / 2 : (s - 13) / 2
}

/** Signed big-endian integer per serial type (1→i8 … 6→i64). */
const serialInt = (b: Uint8Array, off: number, s: number): number => {
  const size = serialSize(s)
  if (size === 0) return s === 8 ? 0 : s === 9 ? 1 : 0
  let value = b[off]
  const negative = (value & 0x80) !== 0
  if (negative) value -= 0x100
  for (let i = 1; i < size; i++) value = value * 256 + b[off + i]
  return value
}

const TEXT_ENCODINGS = ['utf-8', 'utf-16le', 'utf-16be'] as const

const decodeText = (b: Uint8Array, off: number, size: number, encoding: number): string => {
  const label = TEXT_ENCODINGS[encoding - 1] ?? 'utf-8'
  try {
    return new TextDecoder(label).decode(b.subarray(off, off + size))
  } catch {
    return new TextDecoder('utf-8').decode(b.subarray(off, off + size))
  }
}

/* --------------------------- Record decode ----------------------------- */

interface RecordHeader {
  serials: number[]
  headerSize: number
}

/** Parse the record header (size varint + serial types) from a payload prefix.
 *  Returns null when the header itself spills past `available` bytes — the
 *  caller then assembles the full payload (vanishingly rare; the header is a
 *  handful of bytes and the local part of any cell is hundreds). */
const recordHeader = (payload: Uint8Array, available: number): RecordHeader | null => {
  const first = varint(payload, 0)
  const headerSize = first.value
  if (headerSize > available || headerSize > payload.length) return null
  const serials: number[] = []
  let off = first.next
  while (off < headerSize) {
    const v = varint(payload, off)
    serials.push(v.value)
    off = v.next
    if (off > headerSize) return null
  }
  return { serials, headerSize }
}

/** Decode a complete record into JS values (used for small tables like
 *  `metadata` and the schema; tile payloads use `recordHeader` + locations). */
const decodeRecord = (payload: Uint8Array, textEncoding: number): (string | number | null | Uint8Array)[] => {
  const header = recordHeader(payload, payload.length)
  if (!header) throw new Error('Corrupt archive (bad record header)')
  const out: (string | number | null | Uint8Array)[] = []
  let off = header.headerSize
  for (const s of header.serials) {
    const size = serialSize(s)
    if (s === 0 || s === 10 || s === 11) out.push(null)
    else if (s === 8 || s === 9) out.push(s - 8) /* integer constants 0 / 1 */
    else if (s === 7) {
      if (off + 8 > payload.length) throw new Error('Corrupt archive (truncated float)')
      out.push(new DataView(payload.buffer, payload.byteOffset + off, 8).getFloat64(0))
      off += 8
    } else if (s >= 1 && s <= 6) {
      out.push(serialInt(payload, off, s))
      off += size
    } else if (s >= 12 && s % 2 === 0) {
      out.push(payload.subarray(off, off + size))
      off += size
    } else {
      out.push(decodeText(payload, off, size, textEncoding))
      off += size
    }
  }
  return out
}

/**
 * Assemble one BLOB from its location against any {@link ByteSource} —
 * the on-demand read used by referenced ('file') layers, where the archive
 * is never copied into browser storage. Shared core: local bytes from the
 * leaf page, then the overflow chain.
 */
export const readLocatedBlob = async (
  src: ByteSource,
  loc: BlobLocation,
  pageSize: number,
  usable: number,
): Promise<Uint8Array> => {
  const total = loc.local + loc.rest
  const out = new Uint8Array(total)
  if (loc.local > 0) {
    const start = (loc.page - 1) * pageSize + loc.offset
    const bytes = await src.read(start, loc.local)
    if (bytes.length < loc.local) throw new Error('The archive is truncated')
    out.set(bytes, 0)
  }
  let written = loc.local
  let next = loc.overflow
  while (written < total) {
    if (!next) throw new Error('Corrupt archive (broken overflow chain)')
    const page = await src.read((next - 1) * pageSize, pageSize)
    if (page.length < pageSize) throw new Error('The archive is truncated')
    const take = Math.min(usable - 4, total - written)
    out.set(page.subarray(4, 4 + take), written)
    written += take
    next = u32(page, 0)
  }
  return out
}

/* --------------------------- Reader ------------------------------------ */

/** Where one BLOB column's bytes live: `local` bytes inside the leaf page at
 *  `page`/`offset`, then `rest` bytes across the overflow chain starting at
 *  `overflow` (0 when everything is local). */
export interface BlobLocation {
  page: number
  offset: number
  local: number
  overflow: number
  rest: number
}

export interface TableInfo {
  root: number
  columns: string[]
  withoutRowid: boolean
  /** Column order of record payloads: identical to `columns` for rowid
   *  tables; PK columns first (in KEY order) then the rest for WITHOUT
   *  ROWID tables — SQLite stores the b-tree key as the record prefix. */
  recordOrder: string[]
  /** Column declared `INTEGER PRIMARY KEY` (rowid alias — stored as NULL in
   *  the record, its value is the rowid), lowercased. */
  rowidAlias?: string
  /** Set when `tiles` is a VIEW over the deduplicated mbutil/MapTiler schema
   *  (`map` holds coordinates + tile_id, `images` holds tile_id + tile_data).
   *  `root` then points at `map`, so row counts and walks follow the map. */
  split?: { map: TableInfo; images: TableInfo }
}

/** One `tiles` row, decoded: coordinates plus the location of `tile_data`. */
export interface TileRow {
  rowid: number
  z: number
  x: number
  y: number
  loc: BlobLocation
}

interface RawCell {
  rowid: number
  page: number
  payloadOffset: number
  local: number
  overflow: number
  payloadSize: number
}

const MAGIC = 'SQLite format 3\0'
const PAGE_CACHE_BUDGET = 8 * 1024 * 1024
/** Largest speculative contiguous read of an overflow chain. A 60 KB tile on
 *  4 KB pages is ~15 pages — one slice instead of fifteen async reads. */
const OVERFLOW_RUN_MAX = 1024 * 1024
const MAX_BTREE_DEPTH = 32

export class SqliteReader {
  readonly pageSize: number
  readonly usable: number
  readonly textEncoding: number
  /** Bytes fetched from the source so far (cache misses only) — drives import progress. */
  bytesRead = 0
  private src: ByteSource
  private cache = new Map<number, Uint8Array>()
  private cacheBytes = 0
  /** Page reads already on their way — concurrent tile lookups that descend
   *  through the same b-tree pages share one read instead of racing. */
  private inflight = new Map<number, Promise<Uint8Array>>()
  /** Pages read from the source since open (cache misses) — diagnostics/tests. */
  pageReads = 0

  private constructor(src: ByteSource, pageSize: number, usable: number, textEncoding: number) {
    this.src = src
    this.pageSize = pageSize
    this.usable = usable
    this.textEncoding = textEncoding
  }

  /** Validate the header of a SQLite file and prepare to read its pages. */
  static async open(src: ByteSource): Promise<SqliteReader> {
    const head = await src.read(0, 100)
    if (head.length < 100) throw new Error('Not an MBTiles (SQLite) file')
    for (let i = 0; i < MAGIC.length; i++) {
      if (head[i] !== MAGIC.charCodeAt(i)) throw new Error('Not an MBTiles (SQLite) file')
    }
    const rawPage = u16(head, 16)
    const pageSize = rawPage === 1 ? 65536 : rawPage
    if (pageSize < 512 || pageSize > 65536 || (pageSize & (pageSize - 1)) !== 0) {
      throw new Error('Not an MBTiles (SQLite) file')
    }
    const reserved = head[20]
    const usable = pageSize - reserved
    if (usable < 480) throw new Error('Not an MBTiles (SQLite) file')
    /* Bytes 56–59: text encoding 1=utf8 2=utf16le 3=utf16be (schema/metadata text). */
    const encoding = u32(head, 56) || 1
    const reader = new SqliteReader(src, pageSize, usable, encoding)
    reader.bytesRead += head.length
    return reader
  }

  private async readPage(pageNo: number): Promise<Uint8Array> {
    const cached = this.cache.get(pageNo)
    if (cached) {
      /* LRU touch */
      this.cache.delete(pageNo)
      this.cache.set(pageNo, cached)
      return cached
    }
    const pending = this.inflight.get(pageNo)
    if (pending) return pending
    const load = (async () => {
      const offset = (pageNo - 1) * this.pageSize
      if (offset < 0 || offset >= this.src.size) {
        throw new Error('Corrupt archive (page past end of file)')
      }
      const bytes = await this.src.read(offset, this.pageSize)
      if (bytes.length < this.pageSize) throw new Error('The archive is truncated')
      this.bytesRead += bytes.length
      this.pageReads++
      this.cachePut(pageNo, bytes)
      return bytes
    })()
    this.inflight.set(pageNo, load)
    try {
      return await load
    } finally {
      this.inflight.delete(pageNo)
    }
  }

  private cachePut(pageNo: number, bytes: Uint8Array): void {
    if (this.cache.has(pageNo)) return
    this.cache.set(pageNo, bytes)
    this.cacheBytes += bytes.length
    while (this.cacheBytes > PAGE_CACHE_BUDGET && this.cache.size > 1) {
      const oldest = this.cache.keys().next().value as number | undefined
      if (oldest == null) break
      const evicted = this.cache.get(oldest)
      this.cache.delete(oldest)
      if (evicted) this.cacheBytes -= evicted.length
    }
  }

  private pageHeader(page: Uint8Array, pageNo: number): { type: number; ncells: number; ptr: number } {
    const hdr = pageNo === 1 ? 100 : 0
    if (hdr + 8 > page.length) throw new Error('Corrupt archive (short page)')
    const type = page[hdr]
    const ncells = u16(page, hdr + 3)
    const ptr = hdr + (type === 2 || type === 5 ? 12 : 8)
    return { type, ncells, ptr }
  }

  /** Depth-first, in-order walk of a table btree — yields cells with their
   *  rowid (rowid tables) or a synthetic sequence number (index btree of a
   *  WITHOUT ROWID table). Page types (SQLite file format): 0x0d = table
   *  leaf, 0x05 = table interior, 0x0a = index leaf, 0x02 = index interior. */
  private async *walkTable(pageNo: number, depth: number, seq = { n: 0 }): AsyncGenerator<RawCell> {
    if (depth > MAX_BTREE_DEPTH) throw new Error('Corrupt archive (btree too deep)')
    const page = await this.readPage(pageNo)
    const { type, ncells, ptr } = this.pageHeader(page, pageNo)
    if (type === 13 || type === 10) {
      /* leaf: [varint payloadSize]( [varint rowid] )[payload…][u32 overflow?] —
         table leaves carry a rowid; index leaves (WITHOUT ROWID tables) don't. */
      const isTableLeaf = type === 13
      for (let i = 0; i < ncells; i++) {
        const at = ptr + 2 * i
        if (at + 2 > page.length) throw new Error('Corrupt archive (cell pointer past end of page)')
        const cellOff = u16(page, at)
        const size = varint(page, cellOff)
        const afterSize = size.next
        const rowid = isTableLeaf ? varint(page, afterSize) : null
        const payloadStart = rowid ? rowid.next : afterSize
        const local = Math.min(localPayloadLength(size.value, this.usable, isTableLeaf), this.pageSize - payloadStart)
        let overflow = 0
        if (local < size.value) {
          if (payloadStart + local + 4 > page.length) throw new Error('Corrupt archive (overflow pointer past end of page)')
          overflow = u32(page, payloadStart + local)
        }
        yield { rowid: rowid ? rowid.value : seq.n++, page: pageNo, payloadOffset: payloadStart, local, overflow, payloadSize: size.value }
      }
    } else if (type === 5 || type === 2) {
      /* interior: [u32 left child]( [varint rowid] | [varint payloadSize][payload…] )… + rightmost child.
         Index-interior cells (WITHOUT ROWID tables) carry the full record as
         their payload — yield it after walking the child, keeping in-order. */
      for (let i = 0; i < ncells; i++) {
        const at = ptr + 2 * i
        if (at + 2 > page.length) throw new Error('Corrupt archive (cell pointer past end of page)')
        const cellOff = u16(page, at)
        if (cellOff + 4 > page.length) throw new Error('Corrupt archive (interior cell past end of page)')
        yield* this.walkTable(u32(page, cellOff), depth + 1, seq)
        if (type === 2) {
          const size = varint(page, cellOff + 4)
          const payloadStart = size.next
          const local = Math.min(localPayloadLength(size.value, this.usable, false), this.pageSize - payloadStart)
          let overflow = 0
          if (local < size.value) {
            if (payloadStart + local + 4 > page.length) throw new Error('Corrupt archive (overflow pointer past end of page)')
            overflow = u32(page, payloadStart + local)
          }
          yield { rowid: seq.n++, page: pageNo, payloadOffset: payloadStart, local, overflow, payloadSize: size.value }
        }
      }
      yield* this.walkTable(u32(page, (pageNo === 1 ? 100 : 0) + 8), depth + 1, seq)
    } else {
      throw new Error(`Unsupported page type ${type} — this is not a supported archive btree`)
    }
  }

  /** Find a table's root page + declared column order in the schema. */
  async findTable(name: string): Promise<TableInfo | null> {
    let found: TableInfo | null = null
    for await (const cell of this.walkTable(1, 0)) {
      const payload = await this.cellPayload(cell)
      const [type, tbl, , root, sql] = decodeRecord(payload, this.textEncoding)
      /* SQLite identifiers are case-insensitive: "Tiles" IS tiles. */
      if (type !== 'table' || typeof tbl !== 'string' || tbl.toLowerCase() !== name.toLowerCase()) continue
      const rootPage = Number(root)
      if (!Number.isInteger(rootPage) || rootPage < 1) throw new Error('Corrupt archive (bad root page)')
      const sqlText = typeof sql === 'string' ? sql : ''
      const withoutRowid = /without\s+rowid/i.test(sqlText)
      const columns = parseColumnNames(sqlText)
      const pk = withoutRowid ? parsePrimaryKey(sqlText) : []
      const recordOrder = withoutRowid
        ? [...pk.map((p) => columns.find((c) => c.toLowerCase() === p) ?? p), ...columns.filter((c) => !pk.includes(c.toLowerCase()))]
        : columns
      const aliasMatch = withoutRowid ? null : /(?:^|[,(]\s*)["`\[]?([A-Za-z_][\w$]*)["`\]]?\s+INTEGER\s+PRIMARY\s+KEY\b/i.exec(sqlText)
      found = { root: rootPage, columns, withoutRowid, recordOrder, rowidAlias: aliasMatch?.[1]?.toLowerCase() }
      break
    }
    return found
  }

  /** Schema object (table or view) by name: its type and DDL. */
  private async findSchemaEntry(name: string): Promise<{ type: string; sql: string } | null> {
    for await (const cell of this.walkTable(1, 0)) {
      const [type, tbl, , , sql] = decodeRecord(await this.cellPayload(cell), this.textEncoding)
      if (typeof tbl === 'string' && tbl.toLowerCase() === name.toLowerCase() && (type === 'table' || type === 'view')) return { type: String(type), sql: typeof sql === 'string' ? sql : '' }
    }
    return null
  }

  /**
   * The MBTiles tile source: a real `tiles` table, or — when `tiles` is a
   * VIEW — the deduplicated schema written by mbutil / MapTiler / gdal
   * (`map(zoom_level, tile_column, tile_row, tile_id)` joined to
   * `images(tile_data, tile_id)`). Both are read with point queries; the
   * view's SQL is never executed. Null when neither shape is present.
   */
  async findTilesTable(): Promise<TableInfo | null> {
    const direct = await this.findTable('tiles')
    if (direct) return direct
    const entry = await this.findSchemaEntry('tiles')
    if (!entry || entry.type !== 'view') return null
    const map = await this.findTable('map')
    const images = await this.findTable('images')
    if (!map || !images) return null
    const lower = (cols: string[]) => cols.map((c) => c.toLowerCase())
    const mc = lower(map.recordOrder)
    const ic = lower(images.recordOrder)
    if (!['zoom_level', 'tile_column', 'tile_row', 'tile_id'].every((c) => mc.includes(c))) return null
    if (!['tile_id', 'tile_data'].every((c) => ic.includes(c))) return null
    const columns = ['zoom_level', 'tile_column', 'tile_row', 'tile_data']
    return { root: map.root, columns, withoutRowid: false, recordOrder: columns, split: { map, images } }
  }

  /** Location of column `di` (a BLOB) inside a row cell, without reading it. */
  private async columnLocation(cell: RawCell, di: number): Promise<BlobLocation | null> {
    const page = await this.readPage(cell.page)
    const available = Math.min(cell.local, page.length - cell.payloadOffset)
    let header = recordHeader(page.subarray(cell.payloadOffset, cell.payloadOffset + available), available)
    if (!header) {
      const full = await this.cellPayload(cell)
      header = recordHeader(full, full.length)
      if (!header) return null
    }
    let off = header.headerSize
    for (let i = 0; i < header.serials.length && i <= di; i++) {
      const size = serialSize(header.serials[i])
      if (i === di) {
        const localAvail = Math.max(0, Math.min(size, cell.local - off))
        return {
          page: cell.page,
          offset: cell.payloadOffset + off,
          local: localAvail,
          overflow: localAvail < size ? cell.overflow : 0,
          rest: size - localAvail,
        }
      }
      off += size
    }
    return null
  }

  /** Decoded values of a row by column name (rowid alias filled in). */
  private async rowValues(cell: RawCell, info: TableInfo): Promise<Map<string, string | number | null | Uint8Array>> {
    const values = decodeRecord(await this.cellPayload(cell), this.textEncoding)
    const out = new Map<string, string | number | null | Uint8Array>()
    info.recordOrder.forEach((c, i) => out.set(c.toLowerCase(), values[i] ?? null))
    if (info.rowidAlias && out.get(info.rowidAlias) == null) out.set(info.rowidAlias, cell.rowid)
    return out
  }

  /** Split schema: `map` row → its `images.tile_data` location. */
  private async splitRow(info: TableInfo, mapCell: RawCell): Promise<TileRow | null> {
    const split = info.split!
    const row = await this.rowValues(mapCell, split.map)
    const z = Number(row.get('zoom_level'))
    const x = Number(row.get('tile_column'))
    const y = Number(row.get('tile_row'))
    const tileId = row.get('tile_id') ?? null
    if (!Number.isFinite(z) || !Number.isFinite(x) || !Number.isFinite(y) || tileId === null) return null
    const images = split.images
    let imageCell: RawCell | null = null
    if (images.rowidAlias === 'tile_id' && typeof tileId === 'number') {
      imageCell = await this.findRowByRowid(images.root, tileId)
    } else {
      const idx = await this.findTileIndex('images', ['tile_id'])
      if (idx) {
        const entry = await this.searchIndex(idx.root, [tileId], 'return')
        if (entry) {
          const values = decodeRecord(await this.cellPayload(entry), this.textEncoding)
          const rowid = Number(values[values.length - 1])
          if (Number.isInteger(rowid)) imageCell = await this.findRowByRowid(images.root, rowid)
        }
      } else {
        /* No index on images.tile_id (hand-made archive) — scan once per key. */
        const ti = images.recordOrder.findIndex((c) => c.toLowerCase() === 'tile_id')
        for await (const cell of this.walkTable(images.root, 0)) {
          const values = decodeRecord(await this.cellPayload(cell), this.textEncoding)
          if (compareKey(tileId as KeyValue, (values[ti] ?? null) as KeyValue) === 0) { imageCell = cell; break }
        }
      }
    }
    if (!imageCell) return null
    const di = images.recordOrder.findIndex((c) => c.toLowerCase() === 'tile_data')
    const loc = await this.columnLocation(imageCell, di)
    return loc ? { rowid: mapCell.rowid, z, x, y, loc } : null
  }

  /** Full payload of a cell (local bytes + overflow chain). */
  private async cellPayload(cell: RawCell): Promise<Uint8Array> {
    const page = await this.readPage(cell.page)
    const out = new Uint8Array(cell.payloadSize)
    const local = Math.min(cell.local, cell.payloadSize)
    out.set(page.subarray(cell.payloadOffset, cell.payloadOffset + local), 0)
    if (local < cell.payloadSize) await this.fillOverflow(out, local, cell.overflow)
    return out
  }

  /**
   * Follow an overflow chain into `out`. SQLite writes a blob's overflow
   * pages back-to-back in the common case, so the chain is fetched with ONE
   * speculative contiguous read covering every page still needed; each page
   * is then taken from that run only if the chain pointer really names it —
   * correctness never depends on the guess. A fragmented chain falls back to
   * single-page reads for the pages outside the run. Overflow pages bypass
   * the b-tree page LRU so tile payloads never evict the interior pages that
   * make point queries cheap.
   */
  private async fillOverflow(out: Uint8Array, written0: number, firstPage: number): Promise<void> {
    let written = written0
    let next = firstPage
    const per = this.usable - 4
    const lastPage = Math.floor(this.src.size / this.pageSize)
    let run: Uint8Array | null = null
    let runStart = 0
    let runPages = 0
    let speculated = false
    while (written < out.length) {
      if (!next || next > lastPage) throw new Error('Corrupt archive (broken overflow chain)')
      let page: Uint8Array | undefined
      if (run && next >= runStart && next < runStart + runPages) {
        const at = (next - runStart) * this.pageSize
        page = run.subarray(at, at + this.pageSize)
      } else {
        page = this.cache.get(next)
      }
      if (!page) {
        const remaining = Math.ceil((out.length - written) / per)
        if (!speculated && remaining > 1) {
          speculated = true
          const want = Math.max(1, Math.min(remaining, Math.floor(OVERFLOW_RUN_MAX / this.pageSize), lastPage - next + 1))
          const bytes = await this.src.read((next - 1) * this.pageSize, want * this.pageSize)
          this.bytesRead += bytes.length
          this.pageReads++
          run = bytes
          runStart = next
          runPages = Math.floor(bytes.length / this.pageSize)
          if (runPages < 1) throw new Error('The archive is truncated')
          page = run.subarray(0, this.pageSize)
        } else {
          page = await this.readRaw((next - 1) * this.pageSize, this.pageSize)
          this.pageReads++
        }
      }
      const take = Math.min(per, out.length - written)
      if (4 + take > page.length) throw new Error('Corrupt archive (short overflow page)')
      out.set(page.subarray(4, 4 + take), written)
      written += take
      next = u32(page, 0)
    }
  }

  /** Assemble one BLOB from its location — the shared core of the copy path
   *  and the on-demand reference read. */
  async readBlob(loc: BlobLocation): Promise<Uint8Array> {
    const total = loc.local + loc.rest
    const out = new Uint8Array(total)
    if (loc.local > 0) {
      const page = await this.readPage(loc.page)
      if (loc.offset + loc.local > page.length) throw new Error('Corrupt archive (blob past end of page)')
      out.set(page.subarray(loc.offset, loc.offset + loc.local), 0)
    }
    if (loc.rest > 0) await this.fillOverflow(out, loc.local, loc.overflow)
    return out
  }

  /** Read bytes straight from the source (no cache) — used for tiny probes
   *  like page headers, where caching a whole page would be wasteful. */
  private async readRaw(offset: number, length: number): Promise<Uint8Array> {
    const bytes = await this.src.read(offset, length)
    if (bytes.length < length) throw new Error('The archive is truncated')
    this.bytesRead += bytes.length
    return bytes
  }

  /** Row count without decoding payloads — interior pages are read fully,
   *  leaves contribute only their 6-byte header, so counting is cheap even
   *  on archives where the leaves hold most of the file. `onStep` fires per
   *  visited page so importers can report byte progress during the count;
   *  `bytesRead` accounts a full page per visit so that progress reflects
   *  the file span covered, not the few header bytes fetched. */
  async countRows(info: TableInfo, onStep?: () => void): Promise<number> {
    const count = async (pageNo: number, depth: number): Promise<number> => {
      if (depth > MAX_BTREE_DEPTH) throw new Error('Corrupt archive (btree too deep)')
      const hdr = pageNo === 1 ? 100 : 0
      const head = await this.readRaw((pageNo - 1) * this.pageSize + hdr, 6)
      this.bytesRead += this.pageSize - 6 /* count the whole page span */
      onStep?.()
      const type = head[0]
      if (type === 13 || type === 10) return u16(head, 3)
      if (type !== 5 && type !== 2) throw new Error(`Unsupported page type ${type}`)
      const page = await this.readPage(pageNo)
      const { ncells, ptr } = this.pageHeader(page, pageNo)
      let total = 0
      for (let i = 0; i < ncells; i++) {
        const cellOff = u16(page, ptr + 2 * i)
        total += await count(u32(page, cellOff), depth + 1)
      }
      return total + (await count(u32(page, hdr + 8), depth + 1))
    }
    return count(info.root, 0)
  }

  /**
   * Walk `tiles` in rowid order. Each row carries the coordinates and the
   * **location** of `tile_data` — overflow pages are not read here, so the
   * locate/index pass touches only a few percent of the file.
   */
  async *locateTiles(info: TableInfo): AsyncGenerator<TileRow> {
    if (info.split) {
      for await (const cell of this.walkTable(info.split.map.root, 0)) {
        const row = await this.splitRow(info, cell)
        if (row) yield row
      }
      return
    }
    /* WITHOUT ROWID records carry the PK columns first — index into the
       payload's actual column order, not the declared one. */
    const { recordOrder } = info
    const zi = recordOrder.indexOf('zoom_level')
    const xi = recordOrder.indexOf('tile_column')
    const yi = recordOrder.indexOf('tile_row')
    const di = recordOrder.indexOf('tile_data')
    if (zi < 0 || xi < 0 || yi < 0 || di < 0) {
      throw new Error('The tiles table has an unexpected layout')
    }
    for await (const cell of this.walkTable(info.root, 0)) {
      const page = await this.readPage(cell.page)
      const available = Math.min(cell.local, page.length - cell.payloadOffset)
      const prefix = page.subarray(cell.payloadOffset, cell.payloadOffset + available)
      let header = recordHeader(prefix, available)
      let payloadPrefix: Uint8Array = prefix
      if (!header) {
        /* Header spills into overflow (essentially never) — decode the full payload. */
        payloadPrefix = await this.cellPayload(cell)
        header = recordHeader(payloadPrefix, payloadPrefix.length)
        if (!header) throw new Error('Corrupt archive (bad record header)')
      }
      let off = header.headerSize
      let z = NaN
      let x = NaN
      let y = NaN
      let loc: BlobLocation | null = null
      for (let i = 0; i < header.serials.length; i++) {
        const s = header.serials[i]
        const size = serialSize(s)
        if (i === di) {
          const localAvail = Math.max(0, Math.min(size, cell.local - off))
          loc = {
            page: cell.page,
            offset: cell.payloadOffset + off,
            local: localAvail,
            overflow: localAvail < size ? cell.overflow : 0,
            rest: size - localAvail,
          }
        } else if (off + size <= payloadPrefix.length) {
          if (i === zi) z = numberOf(payloadPrefix, off, s)
          else if (i === xi) x = numberOf(payloadPrefix, off, s)
          else if (i === yi) y = numberOf(payloadPrefix, off, s)
        } else if (i === zi || i === xi || i === yi) {
          /* Coordinate column beyond the local part — decode from full payload. */
          const full = payloadPrefix === prefix ? await this.cellPayload(cell) : payloadPrefix
          const h2 = recordHeader(full, full.length)
          if (!h2) throw new Error('Corrupt archive (bad record header)')
          let o2 = h2.headerSize
          for (let j = 0; j < h2.serials.length; j++) {
            const s2 = h2.serials[j]
            const size2 = serialSize(s2)
            if (j === zi) z = numberOf(full, o2, s2)
            else if (j === xi) x = numberOf(full, o2, s2)
            else if (j === yi) y = numberOf(full, o2, s2)
            o2 += size2
          }
          break
        }
        off += size
      }
      if (!loc || !Number.isFinite(z) || !Number.isFinite(x) || !Number.isFinite(y)) continue
      yield { rowid: cell.rowid, z, x, y, loc }
    }
  }

  /* ----------------------- point query (locateTile) -------------------- */

  /** Decode one tiles-table cell into coordinates + the `tile_data` location
   *  without materialising the blob — the shared core of the walk and the
   *  point query. Returns null for a header that cannot be parsed. */
  private async parseTileCell(
    cell: RawCell,
    info: TableInfo,
  ): Promise<{ z: number; x: number; y: number; loc: BlobLocation } | null> {
    const { recordOrder } = info
    const zi = recordOrder.indexOf('zoom_level')
    const xi = recordOrder.indexOf('tile_column')
    const yi = recordOrder.indexOf('tile_row')
    const di = recordOrder.indexOf('tile_data')
    if (zi < 0 || xi < 0 || yi < 0 || di < 0) {
      throw new Error('The tiles table has an unexpected layout')
    }
    const page = await this.readPage(cell.page)
    const available = Math.min(cell.local, page.length - cell.payloadOffset)
    const prefix = page.subarray(cell.payloadOffset, cell.payloadOffset + available)
    let header = recordHeader(prefix, available)
    let payloadPrefix: Uint8Array = prefix
    if (!header) {
      payloadPrefix = await this.cellPayload(cell)
      header = recordHeader(payloadPrefix, payloadPrefix.length)
      if (!header) return null
    }
    let off = header.headerSize
    let z = NaN
    let x = NaN
    let y = NaN
    let loc: BlobLocation | null = null
    for (let i = 0; i < header.serials.length; i++) {
      const s = header.serials[i]
      const size = serialSize(s)
      if (i === di) {
        const localAvail = Math.max(0, Math.min(size, cell.local - off))
        loc = {
          page: cell.page,
          offset: cell.payloadOffset + off,
          local: localAvail,
          overflow: localAvail < size ? cell.overflow : 0,
          rest: size - localAvail,
        }
      } else if (off + size <= payloadPrefix.length) {
        if (i === zi) z = numberOf(payloadPrefix, off, s)
        else if (i === xi) x = numberOf(payloadPrefix, off, s)
        else if (i === yi) y = numberOf(payloadPrefix, off, s)
      } else if (i === zi || i === xi || i === yi) {
        const full = payloadPrefix === prefix ? await this.cellPayload(cell) : payloadPrefix
        const h2 = recordHeader(full, full.length)
        if (!h2) return null
        let o2 = h2.headerSize
        for (let j = 0; j < h2.serials.length; j++) {
          const s2 = h2.serials[j]
          const size2 = serialSize(s2)
          if (j === zi) z = numberOf(full, o2, s2)
          else if (j === xi) x = numberOf(full, o2, s2)
          else if (j === yi) y = numberOf(full, o2, s2)
          o2 += size2
        }
        break
      }
      off += size
    }
    if (!loc || !Number.isFinite(z) || !Number.isFinite(x) || !Number.isFinite(y)) return null
    return { z, x, y, loc }
  }

  /** Memo for findTileIndex per `table|cols`. The PROMISE is memoised so a
   *  burst of concurrent first lookups (a whole viewport of tiles) shares ONE
   *  schema walk instead of each walking the schema itself. */
  private indexCache = new Map<string, Promise<{ root: number; order: string[] } | null>>()

  /** Find an index b-tree on `table` whose leading columns are exactly
   *  `cols` (any order) — an explicit `CREATE INDEX`, or the PK auto-index
   *  whose column order comes from the table DDL. Null → walk fallback. */
  private findTileIndex(table: string, cols: string[]): Promise<{ root: number; order: string[] } | null> {
    const memoKey = `${table}|${cols.join(',')}`
    let memo = this.indexCache.get(memoKey)
    if (!memo) {
      memo = this.scanForIndex(table, cols)
      this.indexCache.set(memoKey, memo)
      memo.catch(() => this.indexCache.delete(memoKey))
    }
    return memo
  }

  private async scanForIndex(table: string, cols: string[]): Promise<{ root: number; order: string[] } | null> {
    let tableSql = ''
    const explicit: { root: number; order: string[] }[] = []
    const autoRoots: number[] = []
    for await (const cell of this.walkTable(1, 0)) {
      const payload = await this.cellPayload(cell)
      /* sqlite_schema row = (type, name, tbl_name, rootpage, sql). An index's
         NAME is its own (`tile_index`, `sqlite_autoindex_tiles_1`); the table
         it belongs to is tbl_name. Matching on name meant no index was ever
         found and every tile lookup fell back to a full table walk. */
      const [type, , owner, root, sql] = decodeRecord(payload, this.textEncoding)
      const tbl = typeof owner === 'string' ? owner.toLowerCase() : ''
      const rootPage = Number(root)
      if (type === 'table' && tbl === table.toLowerCase()) {
        tableSql = typeof sql === 'string' ? sql : ''
      } else if (type === 'index' && tbl === table.toLowerCase() && Number.isInteger(rootPage) && rootPage > 1) {
        const sqlText = typeof sql === 'string' ? sql : ''
        if (sqlText) {
          const order = parseIndexColumns(sqlText, 1)
          if (order) explicit.push({ root: rootPage, order })
        } else {
          autoRoots.push(rootPage)
        }
      }
    }
    const wanted = new Set(cols)
    const matches = (order: string[]): boolean =>
      order.length >= cols.length && cols.every((c) => order.includes(c))
    let found: { root: number; order: string[] } | null =
      explicit.find((c) => matches(c.order.slice(0, cols.length)) && c.order.slice(0, cols.length).length === cols.length) ?? null
    if (!found && autoRoots.length && tableSql) {
      const pk = parsePrimaryKey(tableSql)
      if (pk.length === cols.length && pk.every((c) => wanted.has(c))) {
        found = { root: autoRoots[0], order: pk }
      }
    }
    return found
  }

  /** Guided descent through an index b-tree (page types 10/2) for `target`
   *  (already in the index's key order). On an INTERIOR page a key equal to
   *  the target means: `return` — the entry carries a usable rowid right
   *  there (rowid-table index); `continue` — only the key prefix lives at
   *  interior levels, so keep descending to the leaf that holds the record
   *  (WITHOUT ROWID tables). */
  private async searchIndex(
    pageNo: number,
    target: KeyValue[],
    interiorEqual: 'return' | 'continue',
    depth = 0,
  ): Promise<RawCell | null> {
    if (depth > MAX_BTREE_DEPTH) throw new Error('Corrupt archive (btree too deep)')
    const page = await this.readPage(pageNo)
    const { type, ncells, ptr } = this.pageHeader(page, pageNo)
    if (type !== 10 && type !== 2) throw new Error(`Unsupported page type ${type} — expected an index btree`)
    const isLeaf = type === 10
    const cellAt = (i: number): { cell: RawCell; child: number } => {
      const at = ptr + 2 * i
      if (at + 2 > page.length) throw new Error('Corrupt archive (cell pointer past end of page)')
      let cellOff = u16(page, at)
      let child = 0
      if (!isLeaf) {
        if (cellOff + 4 > page.length) throw new Error('Corrupt archive (interior cell past end of page)')
        child = u32(page, cellOff)
        cellOff += 4
      }
      const size = varint(page, cellOff)
      const payloadStart = size.next
      const local = Math.min(localPayloadLength(size.value, this.usable, false), this.pageSize - payloadStart)
      let overflow = 0
      if (local < size.value) {
        if (payloadStart + local + 4 > page.length) throw new Error('Corrupt archive (interior cell past end of page)')
        overflow = u32(page, payloadStart + local)
      }
      return { cell: { rowid: 0, page: pageNo, payloadOffset: payloadStart, local, overflow, payloadSize: size.value }, child }
    }
    const compare = async (cell: RawCell): Promise<number> => {
      const values = decodeRecord(await this.cellPayload(cell), this.textEncoding)
      for (let i = 0; i < target.length; i++) {
        const c = compareKey(target[i], values[i] ?? null)
        if (c !== 0) return c
      }
      return 0
    }
    /* Keys ascend within a page — binary search: ~log2(n) record decodes
       per page instead of a linear scan of every cell. Invariant: every
       cell left of `lo` sorts strictly below the target. */
    let lo = 0
    let hi = ncells
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      const { cell } = cellAt(mid)
      const c = await compare(cell)
      if (c === 0 && (isLeaf || interiorEqual === 'return')) return cell
      if (c < 0) hi = mid
      else lo = mid + 1 /* greater — or equal-but-must-reach-the-leaf */
    }
    if (isLeaf) return null
    const child = lo < ncells ? cellAt(lo).child : u32(page, (pageNo === 1 ? 100 : 0) + 8)
    return this.searchIndex(child, target, interiorEqual, depth + 1)
  }

  /** Rowid descent in a table b-tree → the leaf cell that holds the row. */
  private async findRowByRowid(pageNo: number, rowid: number, depth = 0): Promise<RawCell | null> {
    if (depth > MAX_BTREE_DEPTH) throw new Error('Corrupt archive (btree too deep)')
    const page = await this.readPage(pageNo)
    const { type, ncells, ptr } = this.pageHeader(page, pageNo)
    if (type === 13) {
      for (let i = 0; i < ncells; i++) {
        const at = ptr + 2 * i
        if (at + 2 > page.length) throw new Error('Corrupt archive (cell pointer past end of page)')
        const cellOff = u16(page, at)
        const size = varint(page, cellOff)
        const rid = varint(page, size.next)
        if (rid.value === rowid) {
          const payloadStart = rid.next
          const local = Math.min(localPayloadLength(size.value, this.usable, true), this.pageSize - payloadStart)
          let overflow = 0
          if (local < size.value) {
            if (payloadStart + local + 4 > page.length) throw new Error('Corrupt archive (cell past end of page)')
            overflow = u32(page, payloadStart + local)
          }
          return { rowid: rid.value, page: pageNo, payloadOffset: payloadStart, local, overflow, payloadSize: size.value }
        }
        if (rid.value > rowid) return null /* rowids ascend */
      }
      return null
    }
    if (type === 5) {
      for (let i = 0; i < ncells; i++) {
        const at = ptr + 2 * i
        if (at + 2 > page.length) throw new Error('Corrupt archive (cell pointer past end of page)')
        const cellOff = u16(page, at)
        if (cellOff + 4 > page.length) throw new Error('Corrupt archive (interior cell past end of page)')
        const sep = varint(page, cellOff + 4)
        /* SQLite file format §1.6: every key in the left subtree is ≤ the
           interior cell's key — a rowid EQUAL to the separator lives on the
           left (descending right made those rows unreachable). */
        if (rowid <= sep.value) return this.findRowByRowid(u32(page, cellOff), rowid, depth + 1)
      }
      return this.findRowByRowid(u32(page, (pageNo === 1 ? 100 : 0) + 8), rowid, depth + 1)
    }
    throw new Error(`Unsupported page type ${type} — expected a table btree`)
  }

  /**
   * Point query — the (z, x, y) tile row **without walking the table**.
   * Cost is O(btree depth) page reads: an index descent (+ rowid lookup),
   * or an early-exit walk when the schema has no usable index. Null = hole.
   * This is what makes "open without copying" instant: validation and tile
   * reads only ever touch the pages they need.
   */
  async locateTile(info: TableInfo, z: number, x: number, y: number): Promise<TileRow | null> {
    const { recordOrder } = info
    const zi = recordOrder.indexOf('zoom_level')
    const xi = recordOrder.indexOf('tile_column')
    const yi = recordOrder.indexOf('tile_row')
    const di = recordOrder.indexOf('tile_data')
    if (zi < 0 || xi < 0 || yi < 0 || di < 0) {
      throw new Error('The tiles table has an unexpected layout')
    }
    if (info.split) {
      const idx = await this.findTileIndex('map', ['zoom_level', 'tile_column', 'tile_row'])
      if (idx) {
        const target = idx.order.map((c) => (c === 'zoom_level' ? z : c === 'tile_column' ? x : c === 'tile_row' ? y : NaN))
        if (target.every(Number.isFinite)) {
          const entry = await this.searchIndex(idx.root, target, 'return')
          if (!entry) return null
          const values = decodeRecord(await this.cellPayload(entry), this.textEncoding)
          const rowid = Number(values[values.length - 1])
          const mapCell = Number.isInteger(rowid) ? await this.findRowByRowid(info.split.map.root, rowid) : null
          return mapCell ? this.splitRow(info, mapCell) : null
        }
      }
      for await (const cell of this.walkTable(info.split.map.root, 0)) {
        const row = await this.splitRow(info, cell)
        if (row && row.z === z && row.x === x && row.y === y) return row
      }
      return null
    }
    if (!info.withoutRowid) {
      const idx = await this.findTileIndex('tiles', ['zoom_level', 'tile_column', 'tile_row'])
      if (idx) {
        const target = idx.order.map((c) =>
          c === 'zoom_level' ? z : c === 'tile_column' ? x : c === 'tile_row' ? y : NaN,
        )
        if (target.every(Number.isFinite)) {
          const cell = await this.searchIndex(idx.root, target, 'return')
          if (!cell) return null
          const values = decodeRecord(await this.cellPayload(cell), this.textEncoding)
          const rowid = Number(values[values.length - 1])
          const rowCell = Number.isInteger(rowid) ? await this.findRowByRowid(info.root, rowid) : null
          if (!rowCell) return null
          const parsed = await this.parseTileCell(rowCell, info)
          return parsed ? { rowid, ...parsed } : null
        }
      }
    } else {
      /* WITHOUT ROWID: the table b-tree IS the index — PK columns lead. */
      const target = recordOrder.slice(0, 3).map((c) =>
        c === 'zoom_level' ? z : c === 'tile_column' ? x : c === 'tile_row' ? y : NaN,
      )
      if (target.every(Number.isFinite)) {
        const cell = await this.searchIndex(info.root, target, 'continue')
        if (!cell) return null
        const parsed = await this.parseTileCell(cell, info)
        return parsed ? { rowid: 0, ...parsed } : null
      }
    }
    /* Fallback: early-exit walk (no usable index — rare; holes cost a full
       scan, which the app's missing-tile memo bounds to once per key). */
    for await (const cell of this.walkTable(info.root, 0)) {
      const parsed = await this.parseTileCell(cell, info)
      if (parsed && parsed.z === z && parsed.x === x && parsed.y === y) {
        return { rowid: cell.rowid, ...parsed }
      }
    }
    return null
  }

  /** Read every row of a small table (e.g. `metadata`) as decoded values. */
  async readRows(info: TableInfo): Promise<(string | number | null | Uint8Array)[][]> {
    const rows: (string | number | null | Uint8Array)[][] = []
    for await (const cell of this.walkTable(info.root, 0)) {
      rows.push(decodeRecord(await this.cellPayload(cell), this.textEncoding))
    }
    return rows
  }

  /** `metadata` table as a plain map; `{}` when the table is absent. */
  async readMetadata(): Promise<Record<string, string>> {
    const info = await this.findTable('metadata')
    if (!info) return {}
    const meta: Record<string, string> = {}
    try {
      for (const row of await this.readRows(info)) {
        const [k, v] = row
        if (k != null && v != null) meta[String(k)] = String(v)
      }
    } catch { /* absent/odd metadata table — defaults apply */ }
    return meta
  }
}

/** One index-key component: SQLite stores INTEGER/REAL/TEXT/BLOB keys. */
export type KeyValue = number | string | Uint8Array | null

const keyRank = (v: KeyValue): number =>
  v === null ? 0 : typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : 3

/**
 * SQLite key ordering (BINARY collation): NULL < numbers < TEXT < BLOB;
 * numbers compare numerically, TEXT/BLOB byte-wise. Returns <0 when `a`
 * sorts before `b`. Text compares by UTF-8 bytes like memcmp — not by
 * UTF-16 code units — so non-ASCII keys order exactly as SQLite does.
 */
export const compareKey = (a: KeyValue, b: KeyValue): number => {
  const ra = keyRank(a)
  const rb = keyRank(b)
  if (ra !== rb) return ra - rb
  if (ra === 0) return 0
  if (ra === 1) {
    const x = a as number
    const y = b as number
    if (Number.isNaN(y)) return 1
    return x < y ? -1 : x > y ? 1 : 0
  }
  const ab = ra === 2 ? utf8.encode(a as string) : (a as Uint8Array)
  const bb = ra === 2 ? utf8.encode(b as string) : (b as Uint8Array)
  const n = Math.min(ab.length, bb.length)
  for (let i = 0; i < n; i++) if (ab[i] !== bb[i]) return ab[i] - bb[i]
  return ab.length - bb.length
}
const utf8 = new TextEncoder()

const numberOf = (b: Uint8Array, off: number, s: number): number => {
  if (s === 7) return new DataView(b.buffer, b.byteOffset + off, 8).getFloat64(0)
  if (s >= 1 && s <= 6) return serialInt(b, off, s)
  if (s === 8) return 0
  if (s === 9) return 1
  if (s >= 13 && s % 2 === 1) {
    /* Numeric stored as text — coerce the way SQLite would. */
    const size = serialSize(s)
    const text = new TextDecoder().decode(b.subarray(off, off + size))
    return Number(text)
  }
  return NaN
}

/** Column names from a CREATE TABLE statement (first identifier of each
 *  top-level comma-separated item inside the column list). */
/**
 * Ordered PRIMARY KEY column names (lowercase) of a WITHOUT ROWID table —
 * those columns lead every record payload, in KEY order, before the rest.
 */
const parsePrimaryKey = (sql: string): string[] => {
  const tableLevel = /primary\s+key\s*\(([^)]+)\)/i.exec(sql)
  if (tableLevel) {
    return tableLevel[1].split(',').map((part) => {
      const m = /^"([^"]+)"|^`([^`]+)`|^\[([^\]]+)\]|^([A-Za-z_][A-Za-z0-9_$]*)/.exec(part.trim())
      return (m?.[1] ?? m?.[2] ?? m?.[3] ?? m?.[4] ?? '').toLowerCase()
    }).filter(Boolean)
  }
  /* Column-level PRIMARY KEY (allowed in WITHOUT ROWID tables too). */
  const columns = parseColumnNames(sql)
  for (const c of columns) {
    const esc = c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`(^|[,\\s(])"?${esc}"?\\s+[A-Za-z0-9]*[^,()]*\\bPRIMARY\\b`, 'i').test(sql)) return [c.toLowerCase()]
  }
  return []
}

/** Column identifiers of `CREATE [UNIQUE] INDEX … ON tbl (a, b, c)` — the
 *  index key order, lowercased. Null when the statement doesn't parse. */
export const parseIndexColumns = (sql: string, minColumns = 2): string[] | null => {
  const m = /\bon\s+["`\[]?[\w$]+["`\]]?\s*\(([^)]*)\)/i.exec(sql)
  if (!m) return null
  const cols = m[1]
    .split(',')
    .map((part) => {
      const q = /^"([^"]+)"|^`([^`]+)`|^\[([^\]]+)\]|^([A-Za-z_][A-Za-z0-9_$]*)/.exec(part.trim())
      return (q?.[1] ?? q?.[2] ?? q?.[3] ?? q?.[4] ?? '').toLowerCase() || null
    })
    .filter((c): c is string => c !== null)
  return cols.length >= minColumns ? cols : null
}

export const parseColumnNames = (sql: string): string[] => {
  const open = sql.indexOf('(')
  if (open < 0) return []
  let depth = 0
  let end = -1
  for (let i = open; i < sql.length; i++) {
    const ch = sql[i]
    if (ch === '(') depth++
    else if (ch === ')') {
      depth--
      if (depth === 0) {
        end = i
        break
      }
    }
  }
  if (end < 0) return []
  const body = sql.slice(open + 1, end)
  const parts: string[] = []
  let current = ''
  let inStr: string | null = null
  depth = 0
  for (let i = 0; i < body.length; i++) {
    const ch = body[i]
    if (inStr) {
      current += ch
      if (ch === inStr) inStr = null
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      inStr = ch
      current += ch
      continue
    }
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      parts.push(current)
      current = ''
      continue
    }
    current += ch
  }
  parts.push(current)
  return parts
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => {
      /* Table constraints (PRIMARY KEY / UNIQUE / …) are not columns. */
      if (/^(primary|unique|check|foreign|constraint)\b/i.test(p)) return null
      const m = /^"([^"]+)"|^`([^`]+)`|^\[([^\]]+)\]|^([A-Za-z_][A-Za-z0-9_$]*)/.exec(p)
      if (!m) return null
      return m[1] ?? m[2] ?? m[3] ?? m[4] ?? null
    })
    .filter((p): p is string => p != null)
}
