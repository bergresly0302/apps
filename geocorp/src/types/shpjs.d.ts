declare module 'shpjs' {
  import type { FeatureCollection, Geometry } from 'geojson'
  type ShpResult = FeatureCollection<Geometry> | Array<FeatureCollection<Geometry>>
  /** Parse a .zip bundle (.shp + .dbf [+ .shx …]) or an object of individual buffers. */
  export default function shp(input: ArrayBuffer | Uint8Array | { shp?: ArrayBuffer | Uint8Array; dbf?: ArrayBuffer | Uint8Array; shx?: ArrayBuffer | Uint8Array }): Promise<ShpResult>
}
