/**
 * Non-persistent in-memory metadata store.
 *
 * Holds per-company auxiliary data (categoryId, importance, type, note,
 * serialNumber, registerCode, documents, photos) derived from Company
 * records. Unlike the Map it replaces, this class makes the non-persistent
 * contract explicit: it never writes to localStorage, IndexedDB, or any
 * other backing store. When the app reloads the instance is recreated from
 * the current Company list.
 *
 * The class is designed for React state usage: the constructor accepts
 * another instance or a Map and produces an independent copy, so callers
 * can do `setMetadata(prev => new CompanyMetadata(prev).set(id, row))`
 * and rely on reference inequality to trigger re-renders.
 */

import type { Company } from './types'

export interface MetadataRow {
  categoryId: string
  importance: string
  type: string
  note: string
  serialNumber: string
  registerCode: string
  documents: Array<{ name: string; size?: string | undefined }>
  photos: Array<{ id: string; name: string; src: string; kind: string; caption?: string | undefined }>
}

function metadataRow(company: Company): MetadataRow {
  return {
    categoryId: company.categoryId,
    importance: company.importance,
    type: company.type,
    note: company.note,
    serialNumber: company.serialNumber,
    registerCode: company.registerCode,
    documents: company.documents ?? [],
    photos: company.photos ?? [],
  }
}

export class CompanyMetadata {
  private map: Map<string, MetadataRow>

  constructor(source?: CompanyMetadata | null | Map<string, MetadataRow>) {
    if (source instanceof CompanyMetadata) {
      this.map = new Map(source.map)
    } else if (source instanceof Map) {
      this.map = new Map(source)
    } else {
      this.map = new Map()
    }
  }

  /** Return the row for `id`, or undefined if none has been stored. */
  get(id: string): MetadataRow | undefined {
    return this.map.get(id)
  }

  /** Return true when a row for `id` exists. */
  has(id: string): boolean {
    return this.map.has(id)
  }

  /** Store a row for `id` and return `this` for chaining.
   *  Mutates the internal map in place — for React state updates, create a
   *  new instance first: `new CompanyMetadata(prev).set(id, row)`. */
  set(id: string, row: MetadataRow): this {
    this.map.set(id, row)
    return this
  }

  /** Remove the row for `id` and return `this` for chaining. */
  delete(id: string): this {
    this.map.delete(id)
    return this
  }

  /** Remove every row and return `this` for chaining. */
  clear(): this {
    this.map.clear()
    return this
  }

  /** The number of rows currently stored. */
  get size(): number {
    return this.map.size
  }

  /** Iterate over every stored row. */
  *entries(): IterableIterator<[string, MetadataRow]> {
    return this.map.entries()
  }

  *keys(): IterableIterator<string> {
    return this.map.keys()
  }

  *values(): IterableIterator<MetadataRow> {
    return this.map.values()
  }

  forEach(callback: (row: MetadataRow, id: string, map: Map<string, MetadataRow>) => void): void {
    this.map.forEach(callback)
  }

  /** Return a plain Map view of the internal storage (for debugging / serialisation). */
  toMap(): Map<string, MetadataRow> {
    return new Map(this.map)
  }

  /** Build a MetadataRow from a Company and store it under its id.
   *  Returns `this` for chaining. */
  fromCompany(company: Company): this {
    return this.set(company.id, metadataRow(company))
  }

  /** Rebuild every row from the current Company list, dropping rows whose
   *  company is no longer present. Returns `this` for chaining. */
  merge(companies: Company[]): this {
    const ids = new Set(companies.map((c) => c.id))
    for (const id of this.map.keys()) {
      if (!ids.has(id)) this.map.delete(id)
    }
    for (const company of companies) {
      this.map.set(company.id, metadataRow(company))
    }
    return this
  }
}
