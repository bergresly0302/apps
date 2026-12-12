# GeoCorp GIS — application build

Implementation of the consolidated master specification
(`../spec/GeoCorp_GIS_Consolidated_Master_Specification.md`): an offline-first,
cross-platform company mapping and management product for multi-organization groups.

Bilingual (English / Arabic, full RTL). React 18 · TypeScript · Vite 5 · react-router-dom 6 · d3-geo + topojson-client.
No CSS framework or CDN assets. The UI assets and bundled basemap are local; a running
GeoCorp server provides shared accounts, records, maps, files, backups and synchronization.

---

## Install and run (Windows, macOS, Linux)

The installers download the source from this repository branch, build the UI and the **same-program local API/sync server**, install it in your user profile, preserve persistent app data separately from replaceable program files, and launch GeoCorp in your browser. No separately operated server is needed on a single computer. Install Node.js 20+ first on macOS/Linux (Windows installer offers Node.js LTS through `winget` when available). The first install needs internet access and may take several minutes while npm dependencies are fetched.

- **Windows:** download [`install.ps1`](install.ps1), then run in PowerShell: `powershell -ExecutionPolicy Bypass -File .\\install.ps1`. A Start Menu shortcut is created for later launches.
- **macOS/Linux:** download [`install.sh`](install.sh), then run `chmod +x install.sh && ./install.sh`. On Linux a launcher is installed at `~/.local/bin/geocorp` (and a desktop shortcut is added when a Desktop directory exists); on macOS run `~/.local/share/geocorp/GeoCorp` to launch again.

By default the installer follows branch `arena/61fd2934-apps`; set `GEOCORP_REF` before running it to use a different branch, or `GEOCORP_HOME`, `GEOCORP_DATA_ROOT`, and `PORT` to change the installation/data locations and port. Persistent databases and files are in the separate `data/` directory under the data root. Keep that directory when upgrading or uninstalling. To make installer downloads available from a stable public URL, merge this branch and publish a release; these branch-targeted scripts are not a signed release package.

**Local-server security:** installer launchers bind to `127.0.0.1` by default so the app is private to that computer. Set `HOST=0.0.0.0` in the launcher only when intentionally sharing it on a trusted LAN, and restrict access with the OS firewall. Do not expose the service to the internet without TLS and an appropriately secured deployment. No tenant/organization isolation is implemented.

## Run from source

```bash
npm install
npm run dev        # complete app + API server at http://localhost:5173; no separate server command
npm run build      # typecheck + frontend bundle + production API server bundle
npm run preview    # Vite preview with API middleware (evaluation only)
npm run serve      # production static/API server on http://localhost:5173
npm start          # bundled production static/API server on http://localhost:5173
npm run typecheck  # tsc --noEmit
```

### Multi-user deployment (Docker)

For a persistent shared instance, run the production container rather than deploying `dist/`
as a static site. Docker Compose publishes port 5173 and persists the SQLite database, accounts,
backups, maps and shared files under `./data/`:

```bash
mkdir -p data
# On Linux, make the bind-mounted data directory writable by the container's `node` user (UID 1000):
sudo chown -R 1000:1000 data
docker compose up --build -d
```

Open `http://SERVER:5173` and use the first-run administrator setup screen. Put a TLS reverse
proxy in front of the service for internet-facing use; forward the original `Host` and
`X-Forwarded-Proto` headers, and restrict network access to the app server. The session cookie
is `HttpOnly`, `SameSite=Strict`, and marked `Secure` when HTTPS is detected. Same-origin
mutations are enforced; cross-origin `Origin` values are rejected. Do not mount `data/` as a
public web directory or share it with untrusted processes.

**Persistence and recovery:** stop writes before taking a filesystem-level copy of `data/` so
SQLite and its associated files are consistent; alternatively use the in-app verified backup
and restore workflow. Keep encrypted, off-host backup copies and test restores periodically.
Set directory ownership/permissions so only the service account and backup operator can read
`data/`. The compose file uses a local bind mount; production operators must provide monitored
storage, TLS, firewalling, backup retention, and patching. `npm run preview` is for evaluation,
not a hardened public deployment. A static-only host has no shared server and cannot support
shared multi-user records.

## Screens (spec Part E)

| Route | Screen | Spec | Notable behaviour |
|---|---|---|---|
| `/` | Operations dashboard | E-1 | KPIs, live map, status donut, activity feed, quick settings |
| `/map` | Interactive map | E-3 | Offline vector basemap, clustered markers, anchored popup with photo gallery, floating details panel, synced company list, coordinate read-out, Category / Importance / Type / Status filters; zoom & HUD controls pinned to the right in both languages |
| `/companies` | Registry list | E-4 | Debounced search, Category / Importance / Type / Status filters, 5 sort keys, table ⇄ card views, bulk select, row menu |
| `/companies/:id` | Company detail | E-5 | 5 tabs, inline edit, archive confirm, health checklist, metadata sidebar |
| `/categories` | Taxonomy | E-6 | Create/edit/delete with colour + icon pickers, delete guard |
| `/forms` | Form library | E-7 | Field catalogue, version history with rollback |
| `/form-builder` | Form builder | E-8 | 30 field types in 8 groups, sections, reordering, inspector, device preview, publish + revert; library scrolls independently |
| `/map-data` | Offline maps | E-9 | Install/remove map packages with live progress |
| `/import-export` | Import & export | E-10 | 4-stage import pipeline, column mapping, row-level validation, CSV/XLSX/JSON/GeoJSON/KML/KMZ/ZIP plus editable DOCX/PPTX reports |
| `/sync` | Sync centre | E-11 | Queue, conflict resolution, history, simulated connectivity |
| `/users` | Users & roles | E-12 | Invites, role changes, suspend/remove, 5-role permission matrix |
| `/backup` | Backup & restore | E-13 | Manual and scheduled backups with verification |
| `/audit` | Audit history | E-14 | Filterable immutable event log |
| `/archive` | Archive | E-15 | Restore archived records |
| `/notifications` | Notifications | E-16 | All/unread, mark all read |
| `/settings` | Settings | E-17 | Appearance (theme, density, accent, corners, UI scale, motion, elevation, contrast, touch), form layout for Add / edit company (columns, field size, spacing, label position, field order, required markers, helper text), organization, offline & storage, notifications, security, about |
| `/help` | Help | E-18 | Guides, FAQ accordion, shortcut reference |
| `*` | Not found | — | Empty-state recovery |

## Language

The header carries an **EN / ع** switch. It sets `<html lang dir>`, mirrors the whole layout for
Arabic (`src/styles/rtl.css`), and persists the choice in `localStorage['geocorp.lang.v1']`
(defaulting to Arabic on an Arabic device). All copy — navigation, tables, forms, the map, the
form builder, toasts, validation messages, dates and relative times — comes from the two
dictionaries in `src/lib/i18n.tsx`. Any string can fall back to English at runtime:

```tsx
const t = useT()
t('map.markers', { n: 28 })          // "28 markers" / "28 علامة"
t('field.description', 'Description') // key first, English fallback second
```

Screens in Arabic: `screenshots/40-arabic-dashboard.png` … `46-arabic-mobile.png`.

## The company panel (Stage C)

Seven numbered sections, each with an icon and a supporting line: **01 Company details**
(name, website, description, short summary, registration code, number, serial number) →
**02 Contact information** → **03 Location** (coordinates come as a pair) →
**04 Technical & access details** (port 1–65535, password with a Show/Hide toggle) →
**05 Classification & notes** (Importance, Type, Status, internal description, note) →
**06 Images & attachments** (logo plus the multi-upload gallery) → **07 Custom fields**.
Every selection field carries a **Manage options** button that opens a dialog to add, rename
or remove its options workspace-wide; removing an option that records already use asks for
confirmation and keeps the value on those records. **Add field** asks for a name, a type from
a menu of all available types, optional helper text and a required flag, with an options
editor for selection types; editing locks the type, and removing a field keeps the values
already saved. The whole interface is English and Arabic with full RTL layout.

## Architecture

The proposed technology decisions, persistence/import requirements, SSE behavior, operational requirements, acceptance tests, and phased migration gates are documented in [`docs/ARCHITECTURE_SPEC_AND_MIGRATION_PLAN.md`](docs/ARCHITECTURE_SPEC_AND_MIGRATION_PLAN.md). This plan retains the current stack while prioritizing durable saves and recovery; PostgreSQL and framework changes remain conditional on measured needs.

```
src/
  main.tsx                 providers: Router → Toasts → Store
  App.tsx                  route table + global g-then-* shortcuts
  lib/
    types.ts               domain model (Company, FormDef, FieldType, …)
    seed.ts                40 companies with real coordinates, categories, queue, form definition
    store.tsx              context store: prefs, connectivity, records, forms, notifications
    offlineRecords.ts      IndexedDB recovery snapshot for records during offline/fallback use
                           (server SQLite remains authoritative when available)
    format.ts              number / currency / relative-time / initials helpers
    fieldTypes.ts          field-type registry that drives the builder
    customFields.ts        field definitions + create-form engine (add / remove / reorder /
                           hide, choice options, read/format/validate) — one source of truth
    normalize.ts           record normaliser (see Resilience)
  components/
    ui/Icon.tsx            90-glyph single-family icon set, 24×24 stroke
    ui/primitives.tsx      Button, IconButton, Badge, Card, Stat, PageHeader, Field, Toggle,
                           ToggleRow, Segmented, Tabs, EmptyState, Skeleton, Modal, Menu,
                           Toasts, ConfirmDialog, useDebounced
    ui/charts.tsx          Sparkline, BarRow, Donut, HealthRing (dependency-free SVG)
    layout/AppShell.tsx    shell + mobile drawer wiring
    layout/Sidebar.tsx     grouped navigation, collapse, drawer variant
    layout/Header.tsx      global search, connectivity pill, sync, theme, notifications, account
    layout/nav.ts          information architecture in one place
    map/WorldMap.tsx       map engine: basemap, markers, clustering, popup anchoring, controls
    map/geo.ts             projection, screen-space clustering, fit-view, scale bar, marker colours
    map/MapPopup.tsx       marker-anchored popup (self-measuring placement)
    map/PhotoGallery.tsx   photo browser: prev/next, arrow keys, swipe, filmstrip, lightbox
    map/DetailsPanel.tsx   right-hand panel: overview, dynamic custom fields, media, record metadata
    map/CoordinatePicker.tsx  mini-map used by "Choose location on map"
    CompanyForm.tsx        create/edit modal with validation
  pages/                   one file per screen, all built from the primitives
  styles/
    tokens.css             colour, type, spacing, radius, motion, elevation tokens (dark + light)
    base.css               reset, typography/layout utilities, density modes
    components.css         sidebar, header, buttons, cards, stats, map, detail, misc
    forms.css              fields, selection controls, tabs, tables, builder, settings
    overlays.css           modal, drawer, toasts, menus
    responsive.css         breakpoints 1100 / 860 / 700 / 520 px, reduced motion
```

**Rules the build follows**

- One component library. Every control on every screen comes from
  `components/ui`; no page defines its own button, badge or input.
- Tokens only. Components never hard-code colour — light/dark themes are a
  `data-theme` swap on `<html>`.
- No decorative controls. Every button, toggle, menu item and field either changes
  state, navigates, or confirms an action (spec E-22.1 / R-07).
- Real data. 40 seeded companies with true WGS84 coordinates; creating, editing,
  archiving, importing and publishing all mutate the store and persist.
- Offline by construction. Geography is bundled, the service worker caches the
  shell, and the connectivity pill actually flips the app into offline mode.
- Descriptive custom fields. The details panel walks the active form definition and
  renders whatever fields hold a value — add a field in the builder and it appears
  on the map panel with no code change.

## Map behaviour (spec §2–§6)

| Spec requirement | Implementation |
|---|---|
| Markers bound to `company.id`, no invented coordinates | `placed` derives from `lat`/`lng`; unlocated records are listed separately and never plotted |
| Category colour + initial | `MARKER_COLORS` (`#2563eb`, `#0d9488`, `#d97706`, `#7c3aed`, `#dc2626`, `#475569`), initial letter inside the dot |
| Selected state 34 px, gold border, blue ring | `.marker[data-selected]` |
| Clustering `maxClusterRadius: 45`, spiderfy at max zoom | `clusterPoints()` in `geo.ts` — screen-space grid, 45 px, fanned spiderfy at `MAX_K` |
| Hover tooltip (name, category, city) | `.map-tooltip`, keyboard-focus equivalent included |
| Persistent click popup with name, category, 80-char description, address, phone, email, WGS84, two actions | `MapPopup.tsx`; closes on background click, another marker, or `Esc` |
| Popup photo browsing (this request) | `PhotoGallery`: Previous/Next buttons, `←`/`→` keys, `Home`/`End`, swipe, counter, filmstrip, click-to-zoom lightbox |
| Details panel: header, Edit/Center/Archive, overview, location + Copy, dynamic custom fields, photos + documents + Upload, metadata | `DetailsPanel.tsx` (Overview / Media / Record tabs) |
| Toolbar: search, category, markers toggle, labels toggle, company list, add company | `.map-toolbar` — one row on desktop, wrapping on mobile |
| Nav controls: zoom ±, reset (42.6977, 23.3219 @ zoom 11), fit all, fullscreen | `.map-controls`; `defaultView()` encodes the specified centre |
| Bottom indicators: scale bar, live zoom + cursor WGS84 | `scaleBar()` picks a round metric step; read-out shows `Lat | Lng` |
| Coordinate picker in the add/edit modal | `CoordinatePicker` — click or drag pans, pin writes 6-decimal WGS84 |

## Images (sample library, uploads, galleries)

Every company carries at least four photographs in the demo data, so the popup gallery is
immediately demonstrable:

- **Bundled sample library** — 16 photographs (one exterior and one interior per category,
  plus four shared shots) imported through Vite, so they are part of the build and resolve
  from any host, preview sandbox, static export or Tauri bundle. No absolute `/photos` path
  to go missing.
- **Uploads from the device** — files are read into the record as data URLs (max 2.5 MB,
  12 per company), so they survive a reload, work offline and travel with an export.
- **Photo manager** (`components/PhotoManager.tsx`) — one component reused by the create/edit
  modal and the details panel: add from either source, retitle, reorder (list order is gallery
  order, first image is the cover) and remove.
- **Fallback** — if an image genuinely cannot be loaded, an inline SVG placeholder with the
  caption is rendered instead of a broken image, and the popup says why.

## Import & export (spec F-11, F-12)

Implemented without any third-party dependency: a ZIP writer/reader (`lib/zip.ts`), CSV and
OOXML codecs (`lib/spreadsheet.ts`), and one field table that drives every format
(`lib/dataExchange.ts`).

| Requirement | Implementation |
|---|---|
| CSV · XLSX · JSON · GeoJSON · KML · KMZ · DOCX · PPTX · ZIP | all formats share the same export field table; Word and PowerPoint reports are editable OOXML documents with embedded primary company images |
| Export all / selected / filtered | Scope control, date-added windows (today / last 7 / last 30 days / custom range), Category / Importance / Type / Status, and additional configured choice-field filters |
| Consistent filtering | One filtered record set feeds every output format, including each format inside ZIP archives; document and spreadsheet reports use the same selected fields and primary-image selection |
| Choose destination | Browser download, filename stamped with the date |
| Include/exclude fields | Per-field and per-group checkboxes |
| Export images and attachments | ZIP archives carry the full set under `All_images/<name>/` (naming on) or `images/library/` (naming off) with `manifest.json`, each primary under `images/`, plus a documents manifest and README; XLSX cells hyperlink to each record's primary image |
| Import from the same formats | File picker and drag-and-drop, `.zip`/`.kmz` unpacked, images re-attached from the manifest |
| Import: map, validate, review, commit | Auto-mapping by header with manual override; duplicate detection against name + city; WGS84 validation; per-row skip reasons; downloadable report |

Exports are verified with standard tools: `zipfile.testzip()` passes, the sheet inside the
XLSX opens as valid OOXML, and the CSV/JSON/GeoJSON/KML re-import into the app.

### Very large map imports (200 GB-safe)

Raster layer imports no longer buffer the archive into memory. `lib/sqliteFile.ts`
streams the SQLite file format in place through random-access reads (`Blob.slice()`
for picked files), and `lib/pmtiles.ts` reads PMTiles archives the same way — so a
pack is limited by device storage and time, never by the tab's RAM. Containers:
**MBTiles** (rowid and WITHOUT ROWID tables), **GeoPackage** tile layers, and
**PMTiles v3** (raster). Two entry points on Offline maps: **Import from Device**
(copies into browser storage) and **Open MBTiles without copying** (reads the
selected file directly for the current session — the path that handles 200 GB+):

- **Copy import** (default when quota allows): tiles are indexed tile-by-tile into
  IndexedDB with live byte/tile progress, exact tile totals, and clean rollback.
- **Import by reference** (quota dialog → *Open MBTiles without copying*): the archive
  stays on disk; one pass stores only a compact tile-offset index (~1 % of the
  file) and every tile read streams from the file. PMTiles needs no index at all —
  0 bytes of browser storage. The row shows *Referenced · on disk*; after a browser
  restart it shows *File needed* with **Reconnect file…** (the re-pick is verified
  against the stored name + size).
- The quota error now reports the real numbers (needs / free / quota / in use).
- Vector overlays and GeoJSON basemaps keep a hard parse ceiling (512 MB) with
  split/simplify guidance — browsers cannot hold multi-GB JSON text.

`npm test` verifies the reader byte-for-byte against sql.js (bundled packs + a
synthetic overflow/btree corpus) and runs the import pipeline end-to-end against
fake-indexeddb.

## Custom fields inside the Add Company panel

Field authoring is not confined to the Form Builder. The create/edit panel generates
itself from an ordered definition list (`lib/customFields.ts`, persisted as
`geocorp.fields.v1`) and exposes an inline **Fields in this form** manager:

- **+ Add field** — name it, pick one of 20 types, mark it required, add help text and,
  for choice types, type the first options. It appears in the form immediately.
- **Rename / reorder / hide** any field, including built-ins — a rename keeps every
  stored value because values are addressed by the immutable field key.
- **Remove** a user-defined field: the definition and its values are deleted together.
  Built-ins can be hidden but not removed, so a record can never lose its core data.
- **Add option** on `select` / `radio` / `multiselect` fields, in the create panel *and*
  on a saved record — the option is written back to the definition and offered next time.

The same definitions drive the details panel, validation, export columns (one column
per user field, labelled the user's way) and import auto-mapping. The `password` field is
private: masked in the UI, never exported. Authoring is permission-enforced —
`fields.create` / `fields.edit` / `fields.remove` — so a Company Editor can add records
but not reshape the form.

## Resilience

Records arrive from the seed, the form, file imports and previous versions of the app, so
nothing is trusted:

- `lib/normalize.ts` normalises every record on read/create/update — coordinates become
  validated numbers (out-of-range or `NaN` → `null`, never invented), arrays stay arrays,
  captions and names stay strings.
- `components/ui/ErrorBoundary.tsx` contains failures at four levels: app root, route content,
  the map stage, and the popup. A bad record degrades one surface with a clear message; the
  rest of the app — and the navigation — keeps working, and **Try again** recovers in place.

## Access control (spec §F-P06, Appendix G-2)

| Spec requirement | Implementation |
|---|---|
| 34 canonical permission codes | `lib/permissions.ts` — the list is the type union, so a typo cannot compile |
| Four seeded roles + three templates | Organization Administrator (34), Form Manager (9), Company Editor (7), Viewer (2); Data Import/Export, Map/Data Manager, Auditor |
| Role editor renders all 34 codes, grouped by domain | Users & roles → **Roles & permissions** → per-role modal, with the enforcement point printed under every code |
| An unenforced code is a defect | Every code is checked on a route, a nav item, or an action; an automated audit confirms 34/34 consumers |
| Viewer cannot create by any path | `companies.create` is checked on the toolbar button, the map toolbar, the empty state and the create form |
| Server-side API authentication | Active account session required for shared data APIs; API writes also validate `Origin`; session cookies are HttpOnly and SameSite=Strict |
| Server-side API authorization | Role permissions are checked for record read/write, map and shared-layer operations, file access, backups, and audit reads; metadata writes are filtered by their matching permission. UI checks are not the only boundary. |
| Private values across sync / backup | Built-in passwords and fields marked private are stripped before shared storage and redacted from profile/sync/backup reads. This is local-only privacy, not per-user visibility for ordinary fields. |

The UI role table is backed by server checks for protected API operations, and individual
metadata bundles are filtered by their corresponding permission. All active accounts still share
one organization-wide dataset; there are no organization/tenant boundaries or per-user visibility
rules for ordinary fields. Do not treat the current single-workspace model as tenant isolation or
as sufficient for regulated workloads without a separate security review.

## Accessibility & responsiveness

- Keyboard: `/` focuses search, `n` creates a company, `g` then `d|m|c|b|s|y`
  navigates, `Esc` closes dialogs and popups, focus is trapped inside modals.
- Map keyboard support: markers are real buttons (Tab + Enter), the map surface is
  focusable and pans with arrow keys, zooms with `+`/`-`; the gallery takes
  `←`/`→`/`Home`/`End` and the lightbox traps focus.
- Semantics: `role="dialog"`, `role="switch"`, `role="tab"`, `aria-current`,
  `aria-selected`, `aria-pressed`, live regions for toasts.
- 44 px touch targets on interactive rows; sidebar becomes a drawer below 860 px;
  the registry table collapses into stacked cards below 700 px so no column is
  lost on a phone; reduced-motion preference honoured.

## Performance notes

- Map geometry is projected once per mount and memoised; pan/zoom is a single
  `transform` on one `<g>`, so interaction stays at 60 FPS.
- Search is debounced (180 ms) and filtering is memoised.
- Production bundle: 492 kB JS / 55 kB CSS raw — 156 kB / 10 kB gzipped.

## Known scope boundaries

A real server/API is included: SQLite-backed accounts and sessions, record and metadata sync,
conflict tracking, map packages, shared layers, files, journals and backups. `npm run dev` and
`npm run preview` attach those APIs as Vite middleware; `npm run serve` / Docker provide the
production static+API server. Browser-local storage remains the immediate/offline working copy.

Remaining product boundaries: this is one shared workspace, not a multi-tenant service; there
are no per-organization data boundaries or row-level ownership rules. Private fields are omitted
from shared storage and remain local to the browser that entered them; ordinary fields are shared
with every member who has `companies.view`. Role checks cover the documented server API groups,
but role-specific field visibility and external security review are still needed before handling
regulated data. The Docker deployment recipe is documented, while a real host, TLS proxy, durable
volume, monitoring and restore drill still need deployment-owner validation.
