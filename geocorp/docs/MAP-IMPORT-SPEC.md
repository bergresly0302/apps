# GeoCorp GIS — Map Import Specification
**Audience:** the developer responsible for downloading / preparing the map data.
**Purpose:** define exactly what GeoCorp GIS consumes, so the artifacts you produce import without errors.
**Last updated:** 2026-11-28 · matches current build (Stage XI)

> **Critical:** the program does **not** accept arbitrary geospatial files. It has exactly **two** import paths — **(A) vector** and **(B) raster imagery** — and nothing else. Do not deliver anything outside this document. Maps rejected at import time are not imported silently; the user will see an error.

---

## 1. What the program accepts (complete list)

| # | Family | Extensions | Import location in UI |
|---|--------|-----------|------------------------|
| A | **Vector boundaries/features (basemap)** | `.geojson`, `.json` (GeoJSON); `.topojson` (also `.json`) | Offline maps → "Import your own map" |
| B | **Raster imagery (tiles)** | `.mbtiles` (SQLite, rowid **and** WITHOUT ROWID); `.gpkg` (GeoPackage tile layers); `.pmtiles` (PMTiles v3, raster imagery) | Offline maps → **Import from Device** (copies into browser storage) or **Open MBTiles without copying** (reads the file in place) |
| C | **Vector overlays (stackable, above any base map)** | `.geojson`, `.json`, `.topojson`; `.kml`; `.gpx`; `.shp`; `.zip` (Shapefile bundle) | Map → Layers panel → "Vector layers › Import…" **or** Offline maps → "Map overlays — vector" card |

Explicitly **NOT accepted**: GeoTIFF (`.tif`), ECW, KMZ (unzip the inner `.kml` first), GML, CSV of coordinates (the CSV/Excel import is for **company records only** and never becomes a map layer), `.osm.pbf`, vector tiles (PBF/MVT) in any container — including PMTiles archives whose tile type is MVT —, raw raster image files (`.png`/`.jpg` scenes), MBTiles whose tiles are **gzip-compressed**, and MBTiles whose tiles are **PBF**.

> Shapefile, KML and GPX became first-class as of Stage XI — but only as **Family C vector overlays** (see §7), drawn above the base map. They are still not accepted as the **basemap** (Family A).

**Use cases the two families cover — choose before downloading:**
- **Vector (A):** country/region boundaries and any vector features (countries, governorates, cities, roads). Drawn as the basemap backdrop under the markers.
- **Raster (B):** satellite or terrain **imagery** for a region, drawn under markers in Web Mercator.
- **Vector overlays (Family C)** draw above the base map and above raster imagery (markers stay on top). No search/geocoder, no routing, no two-way sync with an external GIS.

---

## 2. Family A — Vector map contract (GeoJSON / TopoJSON)

### 2.1 Formats
| Container | Requirement |
|-----------|-------------|
| GeoJSON `.geojson` / `.json` | Valid RFC 7946 JSON. One of: `FeatureCollection` (typical), a single `Feature`, or a bare geometry (`Point`, `MultiPoint`, `LineString`, `MultiLineString`, `Polygon`, `MultiPolygon`, `GeometryCollection`) |
| TopoJSON `.topojson` | `{ "type": "Topology", "objects": { … } }`. On import the app converts the **largest object by feature count** and discards the rest. Name objects accordingly (e.g. `countries` last/first irrelevant — size decides) |
| `.json` ambiguity | The parser sniffs `type`, so `.json` is accepted for either — but prefer distinct extensions |

### 2.2 CRS — mandatory
- **Everything must be WGS 84 / EPSG:4326** (longitude first, latitude second, decimal degrees).
- **No reprojection happens at import.** A file in EPSG:3857, a national grid, or a local datum renders in the wrong place or off-screen. Convert before delivery, e.g. `ogr2ogr -t_srs EPSG:4326`.
- Coordinates must lie within `longitude ∈ [-180, 180]`, `latitude ∈ [-90, 90]`.

### 2.3 Completeness requirements
- Every feature must have a non-null `geometry`; geometry-less features are dropped silently at import.
- At least one drawable feature is required, else import fails ("The file contains no drawable features").
- Any properties are allowed (`name`, `ISO_A3`, …) — they are carried but not required to render.

### 2.4 Size limits
- **No fixed size cap.** The only ceiling is the device's real storage quota — the import is refused only when the normalized map cannot fit on the device (and if IndexedDB is unavailable, < **3.5 MB** goes to localStorage instead). Very large files are still parsed in memory, so geometry simplification (mapshaper `-simplify 2%`) is encouraged and dramatically improves render quality.

### 2.5 Recommended sources for a developer
| Data | Source | Notes |
|------|--------|-------|
| Country boundaries | Natural Earth (public domain) | 110m/50m Admin-0 via geojson.xyz or world-atlas |
| Admin-1 / roads | GeoFabrik `.osm.pbf` extracts | **Must be converted** to GeoJSON (see §5) |
| Acceptance test | Files must import with **zero console errors** and render over the marker layer |

### 2.6 Minimal example file (`test-countries.json`)
```json
{ "type": "FeatureCollection",
  "features": [{ "type": "Feature",
    "geometry": { "type": "Polygon",
      "coordinates": [[[9.0, 35.8], [10.3, 36.8], [10.6, 35.4], [9.0, 35.8]]] },
    "properties": { "name": "Testland" } }] }
```

---

## 3. Family B — Raster imagery contract (MBTiles)

### 3.1 Container
- **SQLite 3** file, extension **`.mbtiles`** only (`.sqlite` MIME is also accepted at the picker level; always ship `.mbtiles`).
- Standard MBTiles 1.2 layout with exactly these two tables:
```sql
CREATE TABLE metadata (name TEXT, value TEXT);
CREATE TABLE tiles    (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER,
                       tile_data BLOB);
CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row);
```
- `tiles` must exist and be **non-empty** — the importer counts it and rejects the file otherwise.

### 3.2 Tiles
- **Projection:** Web Mercator (EPSG:3857) slippy map — the same grid as Google/OSM tiles.
- **Tile addressing:** `{z}/{x}/{y}` with **y stored in TMS order** (`y_tms = (2^z − 1) − y_xyz`). The app flips y on read. Do **not** pre-flip: the importer assumes TMS, always.
- **Tile size:** 256 × 256 px (the renderer draws 256 px; other sizes are not supported).
- **Tile encoding:** **raw, uncompressed image bytes** in `tile_data` — **PNG or JPEG** (sniffed at render by magic bytes; anything else is drawn as broken tiles).
  - PNG signature expected: `89 50 4E 47`. All other blobs are treated as JPEG.
  - **No gzip, ever** (no `.pbf.gz`, no `content-encoding` wrapping, no zstd). Gzipped bytes render as black tiles.
  - **No vector PBF tiles.**

### 3.3 `metadata` table — keys honored by the importer
| Key | Required | Semantics / example |
|-----|----------|---------------------|
| `minzoom` | optional | `0` (default 0) |
| `maxzoom` | optional | `14` (default 18). The app requests tiles only inside this range |
| `bounds`  | optional | `"west,south,east,north"` in EPSG:4326 — `"-12.1,35.6,33.4,71.2"` |
| `center`  | optional | `"lon,lat,zoom"` — `"10.5,53.5,6"` |
| `name`    | optional | Layer name shown in UI; defaults to the filename |
| `attribution` | optional | Shown on the map. Default: "Imported offline map". **Required for CC-BY-SA data (e.g. OpenTopoMap) — keep "© OpenTopoMap (CC-BY-SA)"** |
| `format`  | optional | Ignored by the renderer (PNG/JPEG sniffed per tile); set `png` or `jpg` for hygiene |
| `tile_type` / `version` | — | Everything else is ignored |

Example population:
```sql
INSERT INTO metadata (name, value) VALUES
  ('name',        'Tunisia — satellite 2024'),
  ('format',      'jpg'),
  ('minzoom',     '0'),   ('maxzoom', '12'),
  ('bounds',      '7.5,30.2,12.4,37.6'),
  ('center',      '9.9,34.0,9'),
  ('attribution', '<provider> · © <licence holder>');
```

### 3.4 Size limits
- **No fixed size cap.** The archive is read **in place** through random-access byte reads (`Blob.slice()` for picked files) and indexed **tile-by-tile** into browser storage (each 256² tile becomes its own record). The file is never buffered whole — a 200 GB pack (or larger) is limited by device storage and time, not by the tab's memory. The storage quota is checked up front (with a persistent-storage request first) and refused with a clear error when space is insufficient; the reference path sizes its headroom check from the **actual tile count** (≈160 bytes per indexed tile), not from the file size. Containers: MBTiles (rowid **and** WITHOUT ROWID tables), GeoPackage tile layers, and PMTiles v3 — whose internal directory doubles as the index, so a referenced PMTiles layer stores **nothing** in the browser.
- **Import by reference (no copy).** When the browser's origin quota cannot hold a copy of the archive, the quota dialog offers *Open MBTiles without copying*: one pass builds a compact tile-offset index (≈10² bytes per tile) and every later tile read streams from the file on disk. Browser-storage cost is ~1 % of the file; the archive itself is never touched. The file must stay where it is — after a browser restart the layer shows a **File needed · Reconnect file…** action that re-picks it (name + size are verified). Deleting the layer removes only the index; the file on disk is kept. **PMTiles** archives need no index at all — the Hilbert directory inside the file answers every lookup, so a referenced PMTiles layer occupies 0 bytes of browser storage.
- Interrupted imports are rolled back cleanly (partial tiles are discarded).
- Region downloads write directly into the same tile index, keep their progress, and can be **resumed** after an interruption — already-downloaded tiles are skipped.
- Bundled packs ship in the app; everything else lives in the device's IndexedDB. Nothing is uploaded anywhere. Deleting a bundled demo tombstones it on this device (`geocorp.raster.hidden.v1`) instead of erasing it from the app bundle.

### 3.5 What kind of data may ship in it
- **Satellite** (e.g., NASA GIBS VIIRS TrueColour — public domain) and **terrain** (OpenTopoMap — CC-BY-SA, attribution required) are the two content classes the app's UI is designed around (builtin packs, download sources, layer kind badges).
- **Road/street "standard" tiles are *not* bundled**; if a standard style is acceptable for your use case it still works as an MBTiles file (kind falls back to "custom"), but the UI labels will say "Imported offline map".

---

## 4. Converting from common source formats (for the developer)
| Source you have | Target | Toolchain |
|---|---|---|
| OSM `.osm.pbf` (Geofabrik) | GeoJSON | `osmium export extract.osm.pbf -o out.geojson`, or `ogr2ogr -f GeoJSON out.geojson extract.osm.pbf` |
| Natural Earth / shapefiles | GeoJSON | `ogr2ogr -f GeoJSON out.geojson in.shp` (reprojects with `-t_srs EPSG:4326`), or mapshaper.org |
| GeoPackage `.gpkg` | GeoJSON | `ogr2ogr -f GeoJSON out.geojson in.gpkg` |
| GeoTIFF (`.tif`, satellite/DEM) | MBTiles | `gdal2tiles.py -p mercator -z 0-12 in.tif tiles/` then `mb-util --image_format=jpg tiles/ out.mbtiles` |
| XYZ tile service | MBTiles / on-device pack | The app already downloads this for you — **NASA GIBS satellite** and **OpenTopoMap**, at Offline maps → Download a region. Use that first; it handles TMS ordering, resumable downloads and storage checks. |
| QGIS | either | Built-in MBTiles writer: right-click → Export → Save As → MBTiles (set `TILE_FORMAT=jpeg`, `ZOOM_LEVELS=0-12`) |

Licence-to-tile rules: only use sources whose terms permit bulk storage. **No Google/Bing/Mapbox tiles.** GIBS (public domain) and OpenTopoMap (CC-BY-SA, attribution on the map) are the sanctioned imagery; OSM-derived downloads follow ODbL.

---

## 5. Acceptance checklist (what the app does at import — expect these behaviors)

**Vector (A)**
- [ ] Rejected if extension ∉ {.geojson, .topojson, .json}
- [ ] Rejected if zero drawable features
- [ ] TopoJSON → only the largest object survives
- [ ] Renders immediately as the active basemap (markers stay aligned)
- [ ] No fixed size cap — only device storage is enforced (import is refused with a clear error only when space is insufficient)

**Raster (B)**
- [ ] Rejected if file is not a SQLite/MBTiles or `tiles` is missing/empty
- [ ] No fixed size cap — read in place (never buffered whole) and indexed tile-by-tile into IndexedDB (quota-checked up front); interruptions roll back cleanly
- [ ] Quota failures offer **Import without copying** — the archive stays on disk, only a tile-offset index is stored, tiles stream on demand (layer shows *Referenced · on disk*; after a restart: *File needed* + *Reconnect file…*)
- [ ] Renders imagery under the markers with correct zoom envelope (`minzoom`/`maxzoom`)
- [ ] `tms_row` flip handled automatically — do NOT pre-flip
- [ ] PNG/JPEG only, raw bytes — black/blank tiles mean the file violated §3.2

**Please validate any deliverable against this checklist on a real build before handing it over.** The two import buttons live at `/map-data` (Offline maps).

---

## 6. Out of scope (not changeable via data delivery)
Importing **vector features above the marker layer**, **geocoding/search**, **routing**, **elevation profiles**, **terrain-rgb analytics**, or **basemap vector styling** — none of these exist in this build; no file format will add them. If any of these are needed, they are product features (extend the importer), not data files — ask the engineering team, don't produce files for them.


---

## 7. Family C — Vector overlay contract (GeoJSON-family stackable layers)

**Purpose:** stack any number of vector layers (boundaries, roads, parcels, coverage zones, GPX tracks, KML placemarks) on top of **any** base map — bundled vector, imported GeoJSON basemap, satellite or terrain imagery. Each overlay is independently visible, opaque-tunable, colourable and re-orderable, and all visible overlays merge into one composite draw.

**How to add one (UI):**
1. Open **Offline maps** (`/map-data`) → **Layers** button (in the active base map strip at the top of the page). The full layer manager opens there — it is deliberately not part of the interactive map's chrome.
2. Scroll to **«Vector layers»** → **Import…**
3. Pick the file. It is stored on this device (IndexedDB, same `geocorp-raster` database), added to the draw stack as visible, and renders immediately — on the vector basemap and on satellite/terrain alike.
4. Per raster layer (rows in «Base map» and «Overlays»), a **«Display under» control** (SATELLITE / TERRAIN segmented buttons) chooses which map action displays the layer: it overrides the kind inferred at import and works for previously-added and bundled packs too. Overrides persist on this device (imported packs: the record itself is re-tagged; everything is also read through a device-local override map). A pack displayed under «TERRAIN» belongs to the terrain side and its TERRAIN row label/radio badge follow. **Clicking a segment also chooses the displayed side — one side at a time:** the enabled packs of that side draw; enabled packs of the other side stay enabled (badged) but stop rendering until their side is chosen again. **Strict:** if neither the row’s pack nor any other pack of that side is enabled, the click does nothing and shows a hint («No enabled SATELLITE/TERRAIN layer — turn one on with «Use this map»») — these buttons never display a pack the user did not enable. Configuring a kind never enables, disables or deletes anything by itself.
5. Per overlay: **toggle switch** = independent on/off · colour swatch = stroke/fill colour · slider = opacity · ↑↓ = draw order (top of list paints on top) · ✕ = remove from stack (keeps the layer) · 🗑 = delete entirely (always with a confirmation). The panel's base-map list and overlay list carry 🗑 for **every** raster pack — bundled demos are tombstoned on the device (hidden from lists, tiles reclaimed, restorable via **Restore bundled demos**); imported packs are deleted permanently (record + tiles). Every deletion requires confirmation. The Reference section (country boundaries / names) uses the same switches.
6. Or manage them in one place: **Offline maps → «Map overlays — vectors»** card (list, import, delete, storage meter).
7. On the interactive map itself (`/map`), **SATELLITE** and **TERRAIN** (top-right HUD) are **side selectors — exactly one imagery side displays at a time**: the lit button is the current side; tapping the other side switches to it (the previous side stays enabled but stops rendering until selected again), and tapping the lit side hides it and falls back to the vector basemap (enabled non-sided packs keep drawing). **Strict:** these buttons only ever display packs the user enabled («Use this map» / panel switch / base radio) — a side with no enabled pack is disabled with an explanatory hint, and there is **no first-run or bundled-demo auto-display**: a layer that was never activated never draws. Imported MBTiles are **kind-inferred on import** (name containing satellite/viirs/true-colour → satellite; terrain/topo/dem/relief → terrain), which decides the side the pack belongs to; anything unrecognisable stays `standard`/`custom`, draws whenever enabled, and is assigned a side via the row’s «Display under» control or the panel radio. **Enabling/making a layer visible can also be done with its switch** in the Manage Layers panel, or the eye on its row on Offline maps. Tapping the displayed (lit) kind hides it — the vector basemap shows (enabled non-sided packs keep drawing). Side switches only gate **display**: they never un-enable a pack, never touch vector overlays, and pack order/opacity survive every switch. On the Offline maps page there is **no separate «Manage Layers» button** — every row action lives **directly next to «Use this map»** (per layer, live on the map): the visibility eye, ✕ remove-from-stack, ↑↓ draw order in the unified stack, an inline opacity slider (5–100 %, shown while the layer is in the stack), the **«Display under» SATELLITE / TERRAIN** segmented control (§4 above), and 🗑 delete (always with confirmation — bundled demos tombstone on this device). The full layer panel (§1) remains available from the **«Layers»** button in the active-basemap strip and is still the place for one-place management (switches, colour swatches, «All on / All off», reference layers). Markers/Labels pills toggle reference overlays — there is no heavy management UI on the map.

**Accepted containers**

| Format | Extensions | Notes |
|--------|-----------|-------|
| GeoJSON | `.geojson`, `.json` | FeatureCollection / Feature / bare geometry. Largest single object? No — every feature is used (unlike Family A). |
| TopoJSON | `.topojson` | `{ "type": "Topology", "objects": { … } }` — **all** objects are converted and merged (unlike Family A, which keeps only the largest). |
| KML | `.kml` | Placemarks: Point / LineString / Polygon (incl. MultiGeometry). `<name>` is carried into properties. Zipped KMZ is **not** accepted — extract the inner `.kml`. |
| GPX | `.gpx` | Tracks → LineString, routes → LineString, waypoints → Point. |
| Shapefile | `.shp` | Geometry imports; **attributes need the side files** — ship `.shp + .shx + .dbf` in a `.zip` instead. |
| Shapefile bundle | `.zip` | The recommended way to deliver a shapefile. Must contain `.shp` (plus `.dbf` for attributes). Multiple shapefiles inside one zip are merged. |

**CRS:** same as Family A — WGS 84 / EPSG:4326 only. Reproject before delivery (`ogr2ogr -t_srs EPSG:4326 in.shp out.shp`). No reprojection at import.

**Limits:** no fixed cap; the only ceiling is the device's real storage quota (IndexedDB). Rendering cost grows with vertex count — simplify with mapshaper (`-simplify 10%`) for very dense layers.

**Merge semantics:** overlays of **both kinds draw interleaved in one stack** (bottom entry first) over the base map: base → overlays in stack order (raster packs and vector overlays mixed) → Natural Earth reference boundaries → country labels → markers. Raster and vector overlays share **one** ordered stack, so a GeoJSON boundary can sit between a satellite imagery pack and a terrain pack.
