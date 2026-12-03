# Software Requirements Specification (SRS)
## Offline Company Mapping & Management System

**Version:** 4.0 (Unabridged Single Consolidated Master Specification — Zero Duplication)  
**Project Type:** Cross-Platform GIS and Company Management System (`GeoCorp GIS`)  
**Platforms:** Windows, macOS, Linux, Web (PWA)  
**Operating Mode:** Online and Offline  
**User Model:** Multiple users, organizations, configurable role & field-level permissions  
**Map Coverage:** Worldwide, with support for selected countries, regions, cities, and custom geographical areas  
**Form Architecture:** Advanced, fully dynamic form builder (60 core field types across 9 categories + 5 extended variants/layout elements)

---

# 1. Project Overview & Architectural Decisions

## 1.1 Project Description

Develop an offline-capable interactive mapping and company management application that allows multiple users to manage, visualize, search, and organize companies or other points of interest on a geographical map.

The application provides functionality similar to Google Maps in terms of map navigation and marker interaction, while focusing on managing custom company information. Users can create company records through completely customizable input forms, assign geographical coordinates or areas, attach photographs and documents, display all registered companies as interactive markers on the map, import/export datasets, and synchronize locally stored changes with a central server when internet connectivity becomes available.

The application must operate without an internet connection after the necessary map data has been downloaded or imported.

## 1.2 Main Objectives & Purpose

- Display geographical maps without requiring an internet connection.
- Add, edit, duplicate, archive, restore, delete, and manage company records.
- Define completely customizable company input forms using an extensible dynamic form builder.
- Display companies as interactive map markers with category styling and clustering.
- Store detailed information, photographs, signatures, and documents for each company.
- Provide intuitive map navigation and visualization tools (zoom, pan, rotation, scale, north arrow, coordinates, full-screen).
- Import and export geographical and tabular datasets in multiple formats.
- Preserve all data locally and support reliable multi-user synchronization when connectivity returns.

### 1.2.1 Explicit Scope Boundaries (Out of Scope Unless Separately Approved)
To protect schedule and architectural clarity, the following are **excluded** unless explicitly added by an approved change request: full CRM sales pipelines, invoicing/accounting, route optimization/turn-by-turn navigation, marketing automation, and third-party ERP integrations.

### 1.2.2 Architecture Gates Before Implementation
Before locking implementation, the developer must present and obtain sign-off on:
1. Context and component diagrams + ERD and migration strategy.
2. Form versioning, field migration, and conditional/formula engine design.
3. Synchronization protocol, attachment queue, and conflict state machine.
4. Offline map licensing/provider matrix and local storage/quota policy.
5. Authentication, threat model, organization isolation, and offline session policy.
6. Complete OpenAPI contract, deployment topology, monitoring, and backup/restore plan.

## 1.3 Finalized Architectural Decisions & Recommended Technology Stack

The following decisions serve as the baseline for development:

| Component / Area | Final Decision / Recommended Technology |
| :--- | :--- |
| **Frontend UI** | React + TypeScript |
| **Desktop Framework** | Tauri (Windows, macOS, Linux) |
| **Web Application** | Progressive Web App (PWA) |
| **Map Engine** | MapLibre GL JS |
| **Local Desktop Database** | SQLite (with spatial indexing) |
| **Local Web Database** | IndexedDB (with persistent storage) |
| **Central Database** | PostgreSQL + PostGIS |
| **Backend API** | Python + FastAPI (`/api/v1`) |
| **Offline Map Storage** | MBTiles, GeoPackage, PMTiles, GeoJSON, KML/KMZ, GeoTIFF |
| **Data Exchange** | CSV, XLSX, JSON, GeoJSON, KML, KMZ, ZIP |
| **Image & File Storage** | Local files + central server object storage |
| **Synchronization** | REST API + cursor-based synchronization engine (automatic & manual) |
| **Authentication** | Central secure session/token-based authentication with offline device sessions |
| **Data Validation** | JSON Schema + shared validation engine |
| **Coordinate Reference** | WGS84 / EPSG:4326 |
| **Form Configuration** | Organization-specific, permission-assigned, advanced dynamic form builder |
| **Field Removal** | Any field type can be archived or removed from the active form |
| **Map Coverage** | Worldwide and user-defined areas (determined by installed map datasets) |
| **Backup** | Local and central encrypted/protected backup |

### 1.3.1 Essential Design Principle
The application must be driven by configuration rather than hardcoded company fields:
- Users with appropriate permissions can create fields, assign any name, select any of the 60 field types, modify field properties, remove any field type, arrange fields into sections, create conditional fields, create repeating sections, configure formulas, and define relationships between company records.
- The company registration form must automatically reflect the current organization-specific form configuration.
- **No programming, SQL schema changes, or application redeployment should be necessary when an authorized user adds or removes a field.**

### 1.3.2 Who Can Modify the Forms?
Form management uses permission-based authorization. Designated users do not need to be system administrators if explicitly granted form permissions:

| User Role / Designation | Form Permissions |
| :--- | :--- |
| **System Administrator** | Full access |
| **Organization Administrator** | Full access within organization |
| **Designated Form Manager** | Create, edit, remove, and publish fields |
| **Company Editor** | Complete and edit company forms |
| **Viewer** | View company information only |

## 1.4 System Architecture

The application is divided into five principal layers connecting Desktop, Web, and Central Backend clients through shared business rules:

1. **User Interface:** Company forms · Interactive Map · Search · Settings · Import/Export · Synchronization.
2. **Application Services:** Company management · Dynamic forms · Validation · Permissions · GIS operations.
3. **Data Synchronization Layer:** Offline queue · Conflict resolution · Upload · Download · Version tracking.
4. **Storage Layers:**
   - **4A. Local Storage:** SQLite / IndexedDB · Offline map files · Local attachments · Durable offline queue.
   - **4B. Central Storage:** PostgreSQL + PostGIS · Object file storage · Users & Organizations · Shared data & Audit logs.
5. **External Data Sources:** Downloaded map regions · Imported GeoPackages · MBTiles · PMTiles · CSV · Excel · GeoJSON · KML/KMZ.

### 1.4.1 Desktop Application
- Installs as a native application on Windows, macOS, and Linux.
- Works completely offline after initial setup; stores company data in SQLite and map datasets/attachments locally.
- Supports automatic and manual synchronization and controlled native file/directory access.

### 1.4.2 Web Application (PWA)
- Runs in modern browsers and supports PWA installation with cached UI assets.
- Stores offline company records and pending operations in IndexedDB using cached/local map datasets.
- Uses persistent browser storage and checks storage quotas, warning users if space is insufficient for large map datasets.

### 1.4.3 Shared Business Logic & Multi-User Architecture
- Desktop and web clients must share the exact same field definitions, validation rules, company data models, permissions, import/export specifications, and sync protocols.
- The backend remains the authoritative source of truth for central data and permissions (client-side permission checks are for usability, never security enforcement).
- Multiple users working on separate offline copies do not automatically see one another's changes until synchronized through the central server.

---

# 2. Feature Specifications

## Feature 1: Company Management

### 1.1 Add a Company
The application must provide a dynamic input form allowing users to register new companies. While all fields are configurable via the Dynamic Form Builder, a typical default registration setup supports:

- **Basic Information:** Company name (required), company category/type, description, website, email address, phone number, contact person, company logo.
- **Location Information:** Country, region, city, street address, postal code, latitude, longitude, map location, or geographical area/polygon.
- **Additional Information:** Company identification number, industry, number of employees, opening hours, internal notes, and any custom user-defined fields across the 60 supported field types.
- **Images and Attachments:** Upload multiple photographs, company logos, signatures, and documents (`PDF`, etc.); add image descriptions; remove or replace uploaded files.

### 1.2 Form Behavior & Registration Workflow
1. User selects **Add Company**.
2. Application loads the organization's current published form definition.
3. Application dynamically generates the input fields and sections.
4. User enters company information and repeating section rows as needed.
5. User enters coordinates manually or selects a location directly on the map.
6. User uploads photographs or attachments.
7. Application validates required fields, field rules, and coordinates (`-90 ≤ lat ≤ 90`, `-180 ≤ lon ≤ 180`).
8. User saves (or cancels) the operation.
9. Application atomically saves the record to the local database, updates the map marker, and queues the record for synchronization if offline.

### 1.3 Company Record Management Operations
Every company record must support: **Create, View, Edit, Delete (soft-delete), Archive, Restore, Duplicate, Search, Filter, Sort, and Export**.

### 1.4 Company Photographs & Attachments
- Support common image formats (`JPG`, `JPEG`, `PNG`, `WebP`) and `PDF` documents (plus configurable attachment types).
- Display generated thumbnails for fast loading, open images in a larger viewer, support descriptions and deletion, preserve metadata, and store files locally when offline.

### 1.5 Company Record Structure
Each company record contains: `Company ID (UUID)`, `Form Version ID`, `Dynamic Field Values`, `Latitude`, `Longitude` (plus PostGIS spatial point/polygon), `Attachments`, `Created By`, `Created At`, `Modified By`, `Modified At`, `Version`, and `Sync Status`.

### 1.6 Acceptance Criteria
A company can be created, saved, edited, duplicated, and deleted without an internet connection. Its information, custom fields, and images remain available after restarting the application.

---

## Feature 2: Interactive Map and Company Markers

### 2.1 Map Display
The application must display an interactive geographical map supporting multiple zoom levels, smooth navigation, simultaneous rendering of company markers, marker clustering for dense datasets, multiple map layers, and automatic marker positioning from company coordinates.

### 2.2 Company Markers
Each registered company is represented by a marker supporting:
- Customizable icons and different marker colors.
- Category/type-based marker icons and style mappings.
- Marker clustering, filtering, visibility controls, selection, and highlighting when selected.

### 2.3 Marker Interaction (Compact Popup & Full Details)
Clicking a company marker displays a popup/information panel showing:
- Company name, company logo or primary photograph, and primary category/type.
- Short description, address, coordinates (`WGS84`), phone, email, website, key configured custom fields, and associated image thumbnails.
- Actions: **View Full Company Details**, **Edit Company**, **Delete Company**, **Navigate to Location**, and **Close Popup**.

### 2.4 Acceptance Criteria
Every saved company with valid geographical coordinates appears at its accurate location on the map. Selecting its marker displays the corresponding company information.

---

## Feature 3: Mouse-Wheel Zooming

### 3.1 Description & Functional Requirements
- Scrolling upward zooms in; scrolling downward zooms out.
- Zooming is smooth, uses the mouse cursor position as the zoom anchor, enforces minimum and maximum zoom levels, maintains marker alignment, and avoids interfering with page scrolling when the map has focus.
- Configurable settings: mouse-wheel zoom enabled/disabled, zoom sensitivity, minimum zoom, maximum zoom, and zoom animation duration.

### 3.2 Acceptance Criteria
Users can zoom continuously and smoothly using the mouse wheel without displacing geographical markers from their locations.

---

## Feature 4: Click-and-Drag Map Panning

### 4.1 Description & Functional Requirements
- Left-click and hold activates map dragging; moving the mouse pans smoothly; releasing stops panning.
- Support touch-based panning gestures on touch-enabled devices.
- Optional post-release inertia, configurable drag sensitivity, drag cursor feedback, preservation of zoom and rotation, and prevention of accidental marker selection or movement.

### 4.2 Acceptance Criteria
Users can navigate smoothly across the map using click-and-drag without accidentally altering marker positions.

---

## Feature 5: Zoom Controls

### 5.1 Functional Requirements
Dedicated map zoom controls:

| Control | Function |
| :--- | :--- |
| **`+`** | Zoom in |
| **`-`** | Zoom out |
| **Reset** | Restore default zoom |
| **Fit All** | Fit all (or currently filtered) company markers within the visible viewport, accounting for marker sizes and UI margins |
| **Current Zoom** | Display the current zoom level |

### 5.2 Acceptance Criteria
Users can change zoom levels and fit markers using dedicated UI controls independently of mouse-wheel zooming.

---

## Feature 6: Full-Screen Mode

### 6.1 Functional Requirements
- Provide a full-screen toggle button distinguishing between an expanded in-app map panel and browser/application full-screen mode.
- Support exiting via the same toggle button or the `Escape` key where permitted.
- Keep all map controls, overlays, and marker popups accessible in full-screen mode and adapt layout to screen size.
- Preserve current map position, zoom, and rotation when entering or exiting.

### 6.2 Acceptance Criteria
Users can switch between normal and full-screen map views without losing their map state or controls.

---

## Feature 7: Coordinate Display

### 7.1 Functional Requirements
Provide a dynamic coordinate display panel supporting:
1. Live geographical coordinates of the current mouse cursor position.
2. Coordinates of a selected company marker.
3. Manual coordinate entry when creating or editing a company.
4. One-click copy to clipboard.
- Supported formats: **Decimal Degrees (DD)** (default), **Degrees, Minutes, Seconds (DMS)**, and optionally **Degrees and Decimal Minutes (DDM)** in **WGS84 (`EPSG:4326`)**.

### 7.2 Display Format Example
```text
Latitude:  42.6977°
Longitude: 23.3219°
[Copy coordinates]
```

### 7.3 Acceptance Criteria
Coordinates are displayed accurately and update in real time as the cursor moves over the map.

---

## Feature 8: Map Rotation

### 8.1 Functional Requirements
- Rotate clockwise and counterclockwise via dedicated buttons, keyboard shortcuts, or mouse/touch gestures using the map engine's native camera rotation.
- Display the current rotation angle and provide a **Reset Rotation** button to return to north-up orientation.
- Preserve marker geographical positions, alignment, and accuracy during rotation (underlying coordinates must never change).
- Automatically update the compass/north arrow indicator.

### 8.2 Acceptance Criteria
The map rotates smoothly without changing company coordinates or losing marker alignment.

---

## Feature 9: Scale Indicator

### 9.1 Functional Requirements
- Display a dynamic graphical scale bar showing real-world distances in **meters and kilometers**.
- Automatically update when zoom level changes, accounting for map projection, latitude, and map rotation using the map engine's scale calculations rather than a fixed pixel ratio.

### 9.2 Acceptance Criteria
The scale indicator accurately represents real-world geographical distance across all zoom levels and latitudes.

---

## Feature 10: North Arrow / Compass

### 10.1 Functional Requirements
- Display a compass / north arrow pointing toward geographical north.
- Rotate dynamically in response to map rotation and remain accurate during panning and zooming.
- Support clicking the arrow to reset the map to north-up orientation.
- Remain visible in both normal and full-screen modes, with configurable placement independent of the scale bar.

### 10.2 Acceptance Criteria
The north arrow always indicates true geographical north regardless of map rotation.

---

## Feature 11: Data Export

### 11.1 Supported Formats
- **CSV:** Tabular company data including coordinates and dynamic fields.
- **XLSX (Excel):** Structured spreadsheets preserving field names, data types, and multiple worksheets for repeating sections.
- **JSON:** Complete structured records preserving nested fields, custom attributes, and attachment references.
- **GeoJSON:** Geographical `Point` (and `Polygon`) features with company attributes as properties.
- **KML / KMZ:** Geographical locations, names, descriptions, and supported marker styles.
- **ZIP:** Complete dataset bundle including attachments and images.

### 11.2 Export Options & Dynamic Support
- Export all authorized companies, selected companies, filtered companies, companies by category, or companies within a selected geographical area.
- Choose target format, destination, and included/excluded fields; export associated attachments.
- Read current/selected form definitions so human-readable labels appear in tabular exports while stable field IDs are preserved in structured exports.
- Include a separate **Full Backup** option containing records, form definitions/versions, archived fields, attachments, categories, user/org configs, and database metadata.

---

## Feature 12: Data Import

### 12.1 Supported Formats
`CSV`, `XLSX`, `JSON`, `GeoJSON`, `KML`, `KMZ`, and `ZIP` containing supported datasets.

### 12.2 Import Workflow
1. **Select file** → 2. **Analyze file** (detect format, structure, fields, records) → 3. **Map fields** (match incoming columns to existing fields or create new fields if permitted; save reusable templates) → 4. **Validate** (required fields, data types, coordinates, duplicates) → 5. **Preview** → 6. **Import** valid records & attachments → 7. **Report** imported, skipped, and failed records.

### 12.3 Validation & Duplicate Management
- Validate coordinates, missing required fields, and invalid data; generate row-level error reports (row number, field, invalid value, reason, suggested correction) with transactional rollback support.
- Detect duplicates via internal company ID, external ID, exact name + address, configurable matching rules, or optional proximity matching (never auto-merge solely by similar names).
- Duplicate actions: **Skip**, **Update existing**, or **Import as separate record**.

---

## Feature 13: User Accounts and Permissions

### 13.1 User Management
Support creating accounts, editing profiles, deactivating accounts, password management, login/logout, online password recovery, user activity history, and organization membership.

### 13.2 Roles & Field-Level Permissions
- **Initial Roles:** `Super Administrator`, `Administrator`, `Editor`, `Contributor`, `Viewer`.
- **Individual & Field-Level Permissions:** Support per-user overrides and field-level controls (e.g., all users can view company names, only admins can edit ID numbers, only designated users can view/edit financial or password fields).

### 13.3 Acceptance Criteria
Users can only perform actions and view/edit fields permitted by their roles and overrides, enforced by the backend.

---

## Feature 14: Offline Synchronization

### 14.1 Synchronization Behavior & Statuses
- Offline writes (creates, edits, soft-deletes, permitted form changes, attachments) are saved locally and queued persistently.
- Online checks connectivity, uploads pending changes, downloads server updates via cursor, detects conflicts, and records sync checkpoints.
- **Record Sync States:** `Synced` (synchronized), `Pending` (waiting for upload), `Syncing` (in progress), `Conflict` (conflict detected).

### 14.2 Conflict Resolution & Idempotency
- Every change tracks `Record ID`, `Operation ID`, `User ID`, `Device ID`, `Record Version`, `Modification Timestamp`, `Changed Fields`, `Operation Type`, and `Form Version`.
- Uploads must be idempotent. When two offline users edit the same record, the system must not silently overwrite data: independent field changes may auto-merge safely, while same-field conflicts require manual comparison/resolution (*Keep Server*, *Keep Local*, *Review Both*, or *Manual Field Merge*).
- Form definition updates must also synchronize cleanly across devices.

---

## Feature 15: Offline Map Management

### 15.1 Supported Map Formats
`MBTiles` (raster/vector tiles), `GeoPackage`, `PMTiles`, `GeoJSON`, `KML/KMZ`, and `GeoTIFF`, distinguishing between **basemaps** and **geographical overlays**.

### 15.2 Download & Management Workflow
- **Download Workflow:** Open Map Management → Select Download Map → Select geographical area & zoom levels → View estimated download size → Confirm → Download, validate, and store locally for offline use.
- **Management Capabilities:** Install, import, remove, rename, enable/disable, prioritize layers, view coverage areas/zoom levels/storage usage, and select the active basemap.

---

## Feature 16: Offline City Gazetteer & Auto-Geocoding

### 16.1 Description & Functional Requirements
- Embed a built-in, offline city gazetteer database (matching city names to countries and WGS84 coordinates) in both the backend API and frontend client bundle.
- **Offline City Autocomplete:** When typing a city in the company form, the UI provides instant offline coordinate suggestions without requiring network access.
- **Automatic Geocoding on Write & Import:** When a company is created, edited (city changed), or imported with a city name and no explicit coordinates, the backend automatically populates `latitude` and `longitude` from the gazetteer (explicit user coordinates always take precedence).
- **Extensible Provider Hook:** Support optional external geocoding providers when online while keeping local gazetteer lookup as the zero-network default.

---

## Feature 17: Disk-Caching Basemap Tile Proxy & Graceful Engine Fallback

### 17.1 Caching Tile Proxy
- Provide a server-side basemap tile proxy (`/api/v1/tiles/...`) that fetches upstream tiles on cache miss, stores them on local disk with configurable cache limits/eviction, and serves cached tiles offline with cache headers.
- Browser clients also cache tiles in IndexedDB / Service Worker Cache Storage so previously viewed areas remain available offline without requiring a full manual MBTiles download.

### 17.2 Graceful WebGL Fallback
- While **MapLibre GL JS** is the primary mapping engine, probe WebGL availability on startup; if hardware/browser WebGL is unavailable, gracefully fall back to a 2D canvas/DOM renderer (e.g., Leaflet) with clear user notification rather than crashing.

---

## Feature 18: Multiple Locations per Company

### 18.1 Functional Requirements
- Beyond a company's primary headquarters coordinates, allow associating **multiple named locations** (`company_locations`: e.g., *Headquarters, Branch, Warehouse, Retail Store*) with each company record.
- Each location carries a `label`, `latitude`, `longitude`, `is_primary` flag, `address`, and `source/accuracy` metadata.
- All active locations for a company can be rendered on the map and managed from the company detail view and map picker.

---

## Feature 19: Map Measurement Tool (Distance & Area)

### 19.1 Functional Requirements
- Provide an interactive measurement toolbar on the map to measure:
  - **Point-to-point & multi-segment distance** in meters and kilometers.
  - **Polygon surface area** in square meters (`m²`), hectares (`ha`), and square kilometers (`km²`).
- Calculations run completely offline using geodesic WGS84 math and work seamlessly alongside pan, zoom, and rotation.

---

## Feature 20: Saved Filters, Deep Map Linking & Unlocated Records Drawer

### 20.1 Saved Filters
- Allow users to save combinations of search queries, category/status filters, and dynamic field filters as **named Saved Filters** (`/saved-filters`), rendered as one-click filter pills above the Companies table and Map filter panel.

### 20.2 Deep Map Linking & Unlocated Records
- **Deep Linking:** Support shareable map URLs (e.g., `/map?companies=id1,id2`) that automatically load, center/fit bounds, highlight markers, and open the details panel for the specified records.
- **Unlocated Records Disclosure:** Display a collapsible drawer below the map listing companies that have no coordinates yet (with links to edit or place them on the map) so unlocated records are never silently hidden.

---

## Feature 21: Executive Dashboard, Archive / Recycle Bin & Notifications Centre

### 21.1 Executive Dashboard (`/`)
- Provide a landing overview showing key organization metrics: total companies, located vs. unlocated count, pending offline sync count, unresolved conflicts count, recently updated companies feed, and quick actions (*Add Company, Open Map, Sync Now, Import*).

### 21.2 Archive / Recycle Bin (`/archive`)
- Provide a dedicated recovery center displaying soft-deleted companies, archived forms, and archived fields with **Restore** and permission-gated **Permanent Delete** actions.

### 21.3 Notifications Centre (`/notifications`)
- Provide per-user, organization-scoped in-app notifications triggered by key events: synchronization completion, conflict detection, import/export job completion, backup completion, and low local storage warnings, with individual and *Mark All Read* controls.

---

## Feature 22: Client Boot Diagnostics, Keyboard Shortcuts & Responsive Accessibility

### 22.1 Pre-Auth Client Diagnostics
- Provide an unauthenticated diagnostics endpoint (`POST /api/v1/diagnostics`) allowing clients to log boot environment reports (app version, browser storage availability flags, client errors, header presence) to aid troubleshooting when offline/auth issues occur.

### 22.2 Keyboard Shortcuts, Help Hub & Offline Safety
- Support documented keyboard shortcuts (`/` to focus search, `n` to add company, `Escape` to close modals/exit full-screen) and an offline-accessible **Help & Documentation (`/help`)** view.
- Enforce responsive breakpoints (desktop sidebar, tablet/mobile drawer, ≥44 px touch targets on mobile) and clear sensitive local IndexedDB/SQLite session caches upon sign-out (offering an *"Export Pending Changes"* safeguard if unsynced edits exist).

---

## Feature 23: Enhanced Form Save Modes, Unsaved-Changes Guard & Form Version Migration

### 23.1 Form Save Actions & Unsaved-Changes Protection
- Company registration/edit forms support **Save**, **Save and Close**, **Save and Add Another**, **Save as Draft** (where permitted), **Cancel**, and **Reset**.
- Navigation away from dirty forms triggers an explicit **unsaved-changes confirmation warning**, and validation failures always preserve entered values.

### 23.2 Form Version Diff & Controlled Record Migration
- Form Builder supports **Compare Versions** to highlight added, renamed, or archived fields between immutable form versions.
- Provide a **Controlled Migration Tool** to migrate historical company records from an older `form_version_id` to a newer published version with pre-migration preview, validation, rollback/backup safeguard, and a summary migration report.

---

## Feature 24: Map Area Multi-Selection, Layer Styling & Saved Views with Extent

### 24.1 Map Multi-Selection & Bulk Actions
- Users can select **one marker**, **Select All Visible/Filtered**, **Rectangle Selection**, or **Polygon / Area Selection** directly on the map, displaying the active selection count and enabling bulk **Edit, Categorize, Change Status, Archive, or Export** (subject to permissions).

### 24.2 Layer Opacity, Styling & Zoom-to-Extent
- Users can adjust active layer **opacity and style** (where format permits), click **Zoom to Layer Extent**, and remove a layer from the active map view without deleting its underlying dataset.

### 24.3 Saved Views (Filters + Layers + Extent)
- Extend Saved Filters into **Saved Map Views** storing category/status/field criteria, active layer visibility, and optional map bounding extent, with configurable **Personal** vs. **Organization-Shared** visibility.

---

## Feature 25: Resumable Attachment Sync, Wi-Fi-Only Option & Safe Restore-to-New-Org

### 25.1 Resumable Binary Attachment Sync Queue
- Maintain a dedicated binary attachment transfer queue with **chunked/resumable retry**, exponential backoff, and SHA-256 checksum verification.
- A company record must not be marked fully `Synced` while its required attachments remain pending upload; attachment sync progress displays independently.
- Support a configurable **Wi-Fi-Only Sync** option on compatible platforms.

### 25.2 Safe Restore-to-New-Organization & Security Safeguards
- Full backup restoration rejects path traversal, unsafe filenames, and unexpected executable payloads, verifies checksums, and displays a pre-restore summary preview (organization, record counts, form versions, conflicts).
- Provide **"Restore to New Organization"** as the default non-destructive restore option alongside a separately permissioned, explicitly confirmed replace/merge mode.

---

## Feature 26: Extended Role Templates, Scoped Settings & Global Action Standards

### 26.1 Additional Organizational Role Templates
- Complement the baseline roles with specialized templates: **Data Import/Export Manager**, **Map/Data Manager**, and **Auditor** (read-only audit/history access).

### 26.2 Explicit Settings Scoping (User / Device / Organization)
- Every setting in the Settings hub must clearly indicate and persist at its exact scope: **User-scoped** (theme, language, shortcuts), **Device-scoped** (local cache limits, Wi-Fi-only sync, offline map storage), or **Organization-scoped** (forms, taxonomy, sync policy, retention).

### 26.3 Global UI Control Standards
- All visible controls must be functional and permission-aware (no decorative/dead buttons); support quick actions including **Copy Address**, **Copy Link**, **Click-to-Call (`tel:`)**, **Click-to-Email (`mailto:`)**, **Print View**, and **Undo/Redo** where safely reversible.
- Three-way location assignment safeguards: address/gazetteer lookup must show candidates for confirmation and never silently overwrite manually confirmed coordinates, and `Latitude, Longitude` order must always remain explicit.

---

## Feature 27: Complete Interactive Controls, Sync UX Safeguards & Screen Actions

Incorporating the complete control inventory across all screens:

### 27.1 Map, Details & List Controls
- **Map Navigation & Creation:** **Return to Previous View** (map history), **Zoom to Selected Company**, **Add Company at Location** (click/context action to prefill exact coordinates), **Open Selected Companies** (from area/multi-selection), **Bi-directional Map ↔ List Sync**, and a **Coverage Preview Map** showing which regions have offline tiles installed vs. unavailable.
- **Details & Lightbox:** **Previous / Next Image Navigation** in lightbox, **Reorder Photographs**, **Download All Attachments**, and **Get Directions** (where supported).
- **Company Table Customization:** **Column Chooser** (show/hide table columns), configurable **Page Size**, and **Invert Selection**.

### 27.2 Form Builder, Sync, Audit & Backup Controls
- **Form Builder Testing & Section Actions:** **Duplicate Section**, **Archive Section**, **Preview Conditional Logic**, **Test Formula** (sandbox dry-run before publish), and **Unpublish** (where permitted by versioning policy).
- **Offline Sync Controls & Honest Feedback:** **Pause / Resume Synchronization**; never display misleading "Saved to server" success messages when an operation was only saved locally—explicitly show *"Saved locally · Pending sync"*—and block clearing the pending queue without an explicit data-loss warning and authorization.
- **Security & Session Controls:** **Show/Hide Password** toggle, **Suspend / Reactivate User Access**, **Active Sessions Viewer** with **Revoke Sessions**, plus **Accent Color** and **Font Size** in Appearance Settings.
- **Audit & Restoration Controls:** Filter Audit History by **User, Date Range, Action Type, Record Type, Company, and Organization**, **Compare Record Versions**, **Export Audit Report**, **View Backup Contents**, **Cancel Restoration**, **View Restoration History**, and **Download Restoration Report**.
- **Mobile Responsive Details:** Render company details in a **full-screen panel or bottom sheet** on mobile viewports and adapt data tables into mobile card layouts without hiding primary actions.

---

## Feature 28: Spatial Query Modes, Pre-Download Storage Estimator, Form Delegation & Architectural Safeguards

### 28.1 Spatial Queries, Resizable Panels & Regional Display Formats
- **Complete Spatial Search Suite:** Support **text search across company names and custom fields**, **current viewport / bounding-box (`bbox`) queries**, **radius / proximity queries**, **user-drawn polygon queries**, and **administrative-area queries** (when boundary datasets are loaded), backed by PostGIS spatial indexes on the server and SQLite/R-Tree spatial indexing locally.
- **Resizable Panels & Display Formats:** Allow **resizable map/list side-panels** and user-configurable **date, number, and coordinate formats** (`DD`, `DMS`, `UTM`) independently of WGS84 storage.

### 28.2 Pre-Download Storage Estimator & Map Licensing Registry
- Before downloading regional/country offline map packages, compute and display the **estimated storage footprint (MB/GB)** by zoom tier against available device storage.
- Maintain **source attribution, license metadata, usage restrictions, and download policies** for every installed or downloadable map dataset.

### 28.3 Form-Management Delegation & Three Mandatory Architectural Safeguards
- **Non-Admin Delegation:** Organizations must be able to delegate form and field configuration (`forms.*`, `fields.*`) to any designated role or user; never restrict form builder access solely to system administrators.
- **Three Non-Negotiable Safeguards:** (1) Never depend on physical SQL columns for user-defined form fields; (2) Never permanently delete historical data merely because a field was removed from an active form (default to archive; dependency-checked permanent purge only); (3) Never treat offline sync as a blind database upload or silent last-write-wins overwrite.

---

# 3. Application Settings Menu

The Settings menu serves as a centralized management area where authorized users configure all modular elements.

## 3.1 Settings Menu Structure

| Section | Functions |
| :--- | :--- |
| **Organization** | Name, details, organization settings |
| **Users** | Add, edit, deactivate, remove users |
| **Roles & Permissions** | Assign and configure roles and individual permission overrides |
| **Company Forms** | Create, duplicate, preview, publish, archive, and manage registration forms |
| **Form Fields** | Add, rename, modify, archive, and remove fields |
| **Form Sections** | Add, rename, reorder, and remove sections |
| **Field Options** | Manage dropdown, radio, checkbox, status, priority, and tag values |
| **Categories & Statuses** | Manage company categories and custom status workflow badges |
| **Marker Styles** | Configure marker icons and colors |
| **Map Settings** | Map sources, projections, zoom/pan preferences, and default views |
| **Map Datasets** | Download, import, activate, prioritize, and remove offline maps |
| **Import/Export** | Configure supported formats, mapping templates, and defaults |
| **Synchronization** | Automatic sync, manual sync, and conflict resolution settings |
| **Storage** | Attachments, cache, database diagnostics, and backups |
| **Audit History** | Review changes and administrative actions |
| **Application Settings** | Language, display, date/number/coordinate formats, and preferences |

## 3.2 Settings Permissions & Complete 34-Code Matrix

Each section is scoped to an organization and governed by **34 canonical permission codes** (with backend enforcement required on every route; the 8 codes marked *UI/Target* exist in the role editor and must be wired on the server alongside the plural endpoint gates):

| Domain | Permission Codes (`34` Total) | Enforced On / Scope |
| :--- | :--- | :--- |
| **Companies (5)** | `companies.view`, `companies.create`, `companies.edit`, `companies.archive`, `companies.delete` | List/detail/map/archive views, create, edit, soft-archive/restore/bulk-archive, permanent delete/bulk-delete |
| **Forms & Fields (9)** | `forms.view`, `forms.create`, `forms.edit`, `forms.publish`, `forms.delete`, `fields.archive`, `fields.create` *(UI/Target)*, `fields.edit` *(UI/Target)*, `fields.remove` *(UI/Target)* | Form CRUD, publish, archive, field archive (`fields.archive`), and field-level editing/removal endpoints |
| **Maps (4)** | `maps.manage`, `maps.import`, `maps.download` *(UI/Target)*, `maps.delete` *(UI/Target)* | Map dataset registry, MBTiles/GeoJSON upload, layer toggles, and offline dataset downloads/deletes |
| **Data Exchange (2)** | `data.import`, `data.export` | File upload/parse, import execution, and multi-format export (`CSV`, `XLSX`, `JSON`, `GeoJSON`, `KML`, `KMZ`) |
| **Synchronization (1)** | `sync.manage` | Push/pull, conflict resolution, and retry failed sync operations |
| **Settings & Admin (13)** | `settings.view`, `settings.organization.manage`, `settings.users.manage`, `settings.roles.manage`, `settings.categories.manage`, `settings.statuses.manage`, `settings.backup.manage`, `backup.create`, `backup.restore`, `audit.view`, `settings.audit.view` *(UI/Target)*, `settings.map.manage` *(UI/Target)*, `settings.sync.manage` *(UI/Target)* | Scoped settings read/write, tenant CRUD, user & role CRUD, category/status taxonomies, notifications, backup create/download/verify/restore, and audit trail |

**Seeded Default Roles (Synced Per Organization):**
- **Organization Administrator (34 codes):** All 34 permissions.
- **Form Manager (9 codes):** `forms.view`, `forms.create`, `forms.edit`, `forms.publish`, `fields.create`, `fields.edit`, `fields.archive`, `companies.view`, `audit.view`.
- **Company Editor (7 codes):** `forms.view`, `companies.view`, `companies.create`, `companies.edit`, `companies.archive`, `data.import`, `data.export`.
- **Viewer (2 codes):** `forms.view`, `companies.view`.
- **Additional Recommended Templates (`Feature 26.1`):** Custom organization roles, **Data Import/Export Manager**, **Map/Data Manager**, **Auditor**, plus per-user permission overrides.

## 3.3 Settings Interface Behavior
- Every section supports Add, View, Edit, Save, Cancel, Remove, and Restore (where applicable).
- Destructive operations require explicit confirmation.
- Changes save transactionally and record entries in the audit history.
- Form edits use a **Draft** and **Published** workflow for review before rollout.

---

# 4. Advanced Dynamic Form Builder – Implementation Specification

This is the most critical module in the application.

## 4.1 Form Management
Each organization can maintain one or more company forms supporting: creating, naming, editing, duplicating, publishing, versioning, archiving, removing, and assigning form permissions. Each form has a unique UUID.

## 4.2 Field Creation & Properties
Selecting **Add Field** opens a field configuration dialog containing:

| Property | Description |
| :--- | :--- |
| **Field Name (`field_key`)** | Internal unique identifier within the form |
| **Field Label** | User-facing display name |
| **Field Category & Type** | Selected from the 60 supported field types across 9 categories |
| **Description** | Help text / explanation of field |
| **Placeholder** | Example input text |
| **Default Value** | Predefined initial value |
| **Required** | Mandatory or optional |
| **Visible** | Display or hide field |
| **Editable** | Allow or lock user modification |
| **Searchable** | Include in search indexing |
| **Filterable** | Include in filter controls |
| **Unique** | Enforce unique values across records where applicable |
| **Display Order** | Position within section/form |
| **Section** | Assigned form section |
| **Validation** | Type-specific and custom validation rules |
| **Conditional Logic** | Rules controlling visibility or behavior |

**Important Distinction:** The internal `field_key` and `label` must remain separate from the immutable **Field UUID** (e.g., `field_key: company_registration_number`, `label: Company Registration Number`). Renaming a display label or key never breaks existing stored data.

## 4.3 Field Removal
Any input field—regardless of its type, including repeating sections and child fields—must be removable from both the Form Builder and **Settings → Form Fields**:

1. User selects **Remove Field**.
2. Application checks whether the field contains existing data and whether other fields (formulas, conditional rules, lookups) depend on it.
3. Application displays consequences and requires resolving dependencies first.
4. User chooses **Archive** *(default: removes from active registration form while preserving historical values)* or **Permanently Delete** *(explicitly authorized action)*.
5. Application confirms, updates the form definition, handles historical records per policy, and writes to audit history.

## 4.4 Complete Field Types List & Recommended Field Type Architecture

For maximum flexibility across business, GIS, IT, and operational use cases, all **60 supported field types** are organized into **9 main categories** within an extensible component architecture (allowing future field types to be added without altering existing records):

### Recommended Field Type Architecture Summary

| # | Category | Number of Types |
| :-: | :--- | :-: |
| 1 | Text | 11 |
| 2 | Numeric | 6 |
| 3 | Date & Time | 3 |
| 4 | Selection | 5 |
| 5 | Classification | 4 |
| 6 | Geographic | 6 |
| 7 | Media & Attachments | 4 |
| 8 | Advanced | 3 |
| 9 | Additional | 18 |
| | **Total** | **60** |

---

### Complete 60 Field Types Catalog

#### 1. Text Fields (11)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 1 | **Short Text** | Single-line text for names, codes, and short identifiers (min/max length, regex pattern, default) |
| 2 | **Long Text** | Multi-line plain text area for detailed descriptions and notes (max length) |
| 3 | **Email** | Email address with syntax validation and clickable `mailto:` action |
| 4 | **Phone Number** | Telephone number with format mask, country code support, and validation |
| 5 | **URL** | Website link with URL validation and clickable browser launch |
| 6 | **Name** | Dedicated proper-name input (company, branch, or contact name) with search indexing |
| 7 | **Username** | Handle/login identifier (allowed character pattern, no spaces, optional uniqueness) |
| 8 | **Password** | Masked credential input (`••••`) with encrypted/hashed storage and restricted export/visibility policy |
| 9 | **Description** | Structured summary/profile text block (configurable excerpt length for map popups) |
| 10 | **Serial Number** | Asset/registration serial identifier with prefix/mask pattern and uniqueness support |
| 11 | **IP Address** | Network IPv4 or IPv6 address with strict IP syntax validation |

#### 2. Numeric Fields (6)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 12 | **Integer** | Whole numbers without decimals (min/max bounds, step) |
| 13 | **Decimal Number** | Precision numbers for measurements and metrics (precision, min/max, unit label) |
| 14 | **Currency** | Financial values stored in decimal-safe format (currency code e.g. EUR/USD, precision, min/max) |
| 15 | **Percentage** | Percentage values displayed with `%` (default range `0–100`, decimal precision) |
| 16 | **Port Number** | Network TCP/UDP port integer validated in range `1–65535` (or `0–65535` if configured) |
| 17 | **Rating** | Numerical or star rating (min/max scale, increments, visual star/number style) |

#### 3. Date and Time Fields (3)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 18 | **Date** | Calendar date normalized to ISO `YYYY-MM-DD` (min/max date bounds, display format) |
| 19 | **Time** | Time value normalized to `HH:MM:SS` (12h/24h format) |
| 20 | **Date and Time** | Full timestamp stored in normalized UTC with configurable timezone display behavior |

#### 4. Selection Fields (5)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 21 | **Yes/No (Boolean)** | True/false toggle or checkbox (default state, custom labels) |
| 22 | **Single-Choice Dropdown** | Dropdown menu permitting one selection from configurable options |
| 23 | **Multiple-Choice Dropdown** | Multi-select dropdown allowing multiple options (min/max selections) |
| 24 | **Radio Group** | Inline or stacked radio buttons for visible single choice |
| 25 | **Checkbox Group** | Visible group of checkboxes for selecting multiple options |

#### 5. Classification Fields (4)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 26 | **Status** | Lifecycle/workflow state badge (configurable states, colors, default status) |
| 27 | **Importance / Priority** | Priority level (e.g., Low, Medium, High, Critical) with color coding and sort weight |
| 28 | **Type** | Entity/company classification type (can drive map marker icon & color mapping) |
| 29 | **Area** | Business sector, operational zone, or territory classification (filterable on map & lists) |

#### 6. Location and Geographic Fields (6)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 30 | **Address** | Structured postal address components (country, region, city, street, postal code) |
| 31 | **Location** | Named location combining place label with optional address/coordinate data |
| 32 | **Geographic Coordinates** | Combined WGS84 Latitude + Longitude pair (`-90..90`, `-180..180`; DD/DMS/DDM support) |
| 33 | **Latitude** | Standalone WGS84 latitude field validated within `[-90, 90]` |
| 34 | **Longitude** | Standalone WGS84 longitude field validated within `[-180, 180]` |
| 35 | **Map Location** | Interactive map picker widget allowing users to place or drag a pin directly on the map |

#### 7. Media and Attachment Fields (4)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 36 | **Image Upload** | Single or multiple image uploads (`JPG`, `JPEG`, `PNG`, `WebP`) with thumbnails & descriptions |
| 37 | **Photo** | Photograph capture/upload field supporting camera capture on compatible devices & primary image flag |
| 38 | **File Attachment** | General file attachment stored outside JSON with MIME, size, and checksum validation |
| 39 | **Document Attachment** | Document attachment (e.g., `PDF`, contracts, certificates) with inline preview where supported |

#### 8. Advanced Fields (3)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 40 | **Formula / Calculated Field** | Read-only calculated value evaluated by restricted safe expression engine |
| 41 | **Relationship / Linked Record** | Single reference linking to another company/entity record |
| 42 | **Repeating Section / Repeating Group** | Repeatable multi-row group of child fields (e.g., contacts, branches, facilities) |

#### 9. Additional Useful Field Types (18)
| # | Field Type | Description & Configuration |
| :-: | :--- | :--- |
| 43 | **Auto-increment Number** | Sequential automatic numbering (configurable prefix, padding, offline-safe sequence strategy) |
| 44 | **Unique Identifier (UUID)** | Immutable RFC-4122 UUID (auto-generated or validated on import) |
| 45 | **Barcode** | 1D/2D barcode value with optional scanner input and format validation |
| 46 | **QR Code** | QR payload input/scanner with optional rendered QR graphic preview |
| 47 | **Color Picker** | Hex/RGB color selection with preset palette (usable for category/marker styling) |
| 48 | **Signature** | Handwritten mouse/touch signature pad saved as a verifiable image attachment |
| 49 | **Duration** | Time span stored in normalized seconds/milliseconds with configurable display units |
| 50 | **Time Zone** | Valid IANA Time Zone selector (e.g., `Europe/Sofia`, `America/New_York`) |
| 51 | **Tags** | Flexible keyword chips (configurable preset suggestions or free-form creation) |
| 52 | **Multi-line Rich Text** | Formatted text editor (bold, lists, links) with XSS-safe sanitized storage |
| 53 | **User / Person Reference** | Reference to one or more active organization user accounts |
| 54 | **Multiple Relationship** | Multi-record link associating several related companies or entities |
| 55 | **Lookup / Reference Field** | Read-only field mirroring a target attribute from a linked Relationship record |
| 56 | **Created Date** | System-managed read-only timestamp of record creation |
| 57 | **Modified Date** | System-managed read-only timestamp of last record modification |
| 58 | **Created By** | System-managed read-only reference to the creating user |
| 59 | **Modified By** | System-managed read-only reference to the last modifying user |
| 60 | **Geographical Area / Polygon** | Multi-vertex boundary (`GeoJSON Polygon/MultiPolygon` in WGS84), drawable on map, stored in PostGIS & rendered as map overlay |

### 4.4.1 Extended Field Variants & Form Layout Elements (5 Additions)
To support structured enterprise forms and geographic zones without altering the 60 core data types, the Form Builder also supports 5 extended variants and non-input layout elements:

| # | Type | Category | Description & Configuration |
| :-: | :--- | :--- | :--- |
| 61 | **Date Range** | Date & Time | Paired start and end calendar dates (`{ start, end }`) validating `start ≤ end` |
| 62 | **Geofence (Center + Radius)** | Geographic | Circular geographical zone (`{ latitude, longitude, radius_meters }`) rendered as a map circle overlay |
| 63 | **Matrix / Grid** | Selection | Two-dimensional single/multi-choice grid (rows × columns) stored as structured JSON map |
| 64 | **Section Divider** | Layout Element | Visual horizontal separator between field groups (non-data display element) |
| 65 | **Heading / Instructional Text** | Layout Element | Rich section title or help callout displayed inside forms (non-data display element) |

## 4.5 Form Sections & Conditional Logic
- **Form Sections:** Group fields into collapsible, reorderable sections (e.g., *General Information, Contact Information, Location, Financial Information, Business Activities, Photographs and Documents*). Users can create, rename, rearrange, collapse/expand, and delete sections.
- **Conditional Logic:** Rules evaluated locally offline using operators `Equals`, `Does not equal`, `Greater than`, `Less than`, `Contains`, `Is empty`, `Is not empty`, `AND`, `OR`, `NOT`:
  ```text
  IF Company Type = Manufacturer THEN Show Production Capacity
  IF Has Multiple Locations = Yes THEN Show Branches Section
  IF Number of Employees > 100 THEN Show Large Company Classification
  ```
  Circular dependencies and invalid expressions must be blocked.

## 4.6 Repeating Sections
Allows multiple structured instances of grouped fields (e.g., *Company Contacts, Branches, Departments, Facilities, Products, Certifications*), with configurable min/max rows and add/remove row controls.

| Contact Name | Phone | Email | Position |
| :--- | :--- | :--- | :--- |
| John | 123456 | john@example.com | Director |
| Maria | 456789 | maria@example.com | Manager |

## 4.7 Formula Fields
Calculates values dynamically using a **restricted expression engine** (never arbitrary JavaScript or Python execution), with static type checking, dependency tracking, and safe offline evaluation:
```text
Annual Revenue  = Monthly Revenue * 12
Total Employees = Full-Time + Part-Time
Company Age     = Current Year - Establishment Year
```

## 4.8 Form Publishing & Acceptance Criteria
- Form changes start as **Drafts**, support live **Preview**, and upon **Publish** create an immutable `form_version`, queue synchronization, preserve historical versions, and record the publisher in audit logs.
- **Acceptance Criteria:** Unlimited custom fields (within practical resource limits) across all 60 types can be added, reordered, grouped, conditionally shown, and archived/removed without breaking existing records or requiring internet connectivity.

---

# 5. Data Model and Database Specification

The system uses **PostgreSQL + PostGIS** centrally, **SQLite** on desktop, and **IndexedDB** in the web client with logically equivalent schemas.

## 5.1 Entity Relationships Overview
- **Organizations** contain **Organization Members** (linked to **Users**), **Roles** (with **Role Permissions**), **User Roles**, **Forms**, **Companies**, **Company Categories**, and **Map Datasets**.
- **Forms** have immutable **Form Versions**, which define **Form Sections**, **Form Fields** (and **Field Options**, **Field Rules**, **Field Dependencies**).
- **Companies** reference a `form_version_id`, store **Company Field Values**, **Company Repeating Values**, and **Attachments**.
- **Devices** record **Sync Operations**, **Sync Checkpoints**, **Record Versions**, **Conflict Records**, and **Audit Logs**.

## 5.2 Core Tables

All business entities carry stable UUID/String(36) primary keys, tenant isolation via `organization_id`, and UTC timestamps:

### A. Organization and User Tables
| Table | Columns & Key Constraints |
| :--- | :--- |
| `organizations` | `id (PK)`, `name`, `slug (UNIQUE)`, `description`, `settings_json (JSON)`, `created_at` |
| `users` | `id (PK)`, `email (UNIQUE, indexed)`, `name`, `password_hash (BCrypt)`, `is_active (Bool)`, `status`, `created_at` |
| `organization_members` | `id (PK)`, `organization_id (FK, idx)`, `user_id (FK, idx)`, `role_id (FK, nullable)`, `status`, `created_at` |
| `roles` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `permissions_json (JSON array)` |
| `permissions` | `id (PK)`, `code (UNIQUE)`, `description` |
| `role_permissions` | `role_id (FK)`, `permission_id (FK)` |
| `user_roles` | `user_id (FK)`, `role_id (FK)`, `organization_id (FK)` |
| `user_permission_overrides` | `user_id (FK)`, `permission_id (FK)`, `organization_id (FK)`, `allowed (Bool)` |

### B. Form Tables
| Table | Columns & Key Constraints |
| :--- | :--- |
| `forms` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `status (draft|published|archived)`, `active_version (Int)`, `draft_schema_json (JSON)`, `created_at`, `updated_at` |
| `form_versions` | `id (PK)`, `form_id (FK, idx)`, `organization_id (FK, idx)`, `version (Int)`, `schema_json (JSON immutable)`, `published_by`, `published_at` |
| `form_sections` | `id (PK)`, `form_version_id (FK, idx)`, `name`, `position (Int)` |
| `form_fields` | `id (PK)`, `form_version_id (FK, idx)`, `section_id (FK, nullable)`, `field_key`, `label`, `field_type`, `config_json (JSON)`, `position (Int)`, `is_required`, `is_archived` |
| `field_options` | `id (PK)`, `field_id (FK)`, `value`, `label`, `position (Int)` |
| `field_rules` | `id (PK)`, `form_version_id (FK)`, `rule_type`, `expression_json (JSON)` |
| `field_dependencies` | `id (PK)`, `source_field_id (FK)`, `dependent_field_id (FK)`, `dependency_type` |

### C. Company Tables
| Table | Columns & Key Constraints |
| :--- | :--- |
| `companies` | `id (PK)`, `organization_id (FK, idx)`, `form_id (FK, nullable)`, `form_version (Int, nullable)`, `name`, `category`, `status`, `registration_number`, `establishment_date`, `contact_person`, `telephone`, `email`, `website`, `address`, `city`, `region`, `postal_code`, `country`, `description`, `latitude (Float)`, `longitude (Float)`, `location (PostGIS Point)`, `area_geometry (PostGIS Polygon)`, `custom_fields_json (JSON)`, `version (Int)`, `is_archived (Bool)`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` |
| `company_locations` | `id (PK)`, `company_id (FK, idx)`, `label`, `latitude`, `longitude`, `location (PostGIS)`, `address`, `is_primary`, `accuracy`, `source` |
| `company_field_values` | `id (PK)`, `company_id (FK, idx)`, `field_id (FK, idx)`, `value_json (JSON)`, `updated_at` |
| `company_repeating_values` | `id (PK)`, `company_id (FK, idx)`, `section_id (FK)`, `row_id`, `values_json (JSON)` |
| `attachments` | `id (PK)`, `organization_id (FK, idx)`, `company_id (FK, nullable, idx)`, `filename`, `content_type (mime_type)`, `size_bytes`, `storage_path`, `checksum (SHA-256)`, `created_at` |
| `company_categories` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `color`, `icon`, `position (Int)`, `is_archived (Bool)`, `style_config (JSON)` |
| `company_statuses` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `color`, `position (Int)`, `is_archived (Bool)` |

*(Note: `companies.name` acts as an indexed convenience projection derived from the configured primary name field; category/status renames propagate transactionally across matching tenant company rows.)*

### D. Map Tables
| Table | Columns & Key Constraints |
| :--- | :--- |
| `map_datasets` | `id (PK)`, `organization_id (FK, idx)`, `name`, `format (geojson|mbtiles|pmtiles|gpkg|geotiff)`, `size_bytes`, `is_active`, `storage_path`, `geojson_data (JSON)`, `coverage (bounds/zoom)`, `license_meta (JSON)` |
| `map_layers` | `id (PK)`, `dataset_id (FK)`, `name`, `layer_type`, `z_order`, `opacity`, `style_json` |
| `user_map_preferences` | `id (PK)`, `user_id (FK)`, `organization_id (FK)`, `settings_json` |

### E. Synchronization, Productivity and Audit Tables
| Table | Columns & Key Constraints |
| :--- | :--- |
| `devices` | `id (PK)`, `user_id (FK, nullable)`, `organization_id (FK, idx)`, `device_name`, `platform`, `last_seen_at` |
| `sync_operations` | `operation_id (PK, idempotency key)`, `organization_id (FK, idx)`, `device_id`, `entity_type`, `entity_id`, `op_type (create|update|delete)`, `payload_json`, `base_version`, `status (pending|applied|conflict|failed)`, `created_at` |
| `sync_checkpoints` | `id (PK)`, `device_id`, `organization_id (FK)`, `cursor`, `updated_at` |
| `record_versions` | `id (PK)`, `organization_id (FK, idx)`, `entity_type`, `entity_id`, `version`, `device_id`, `snapshot_json`, `created_at` |
| `conflict_records` | `id (PK)`, `organization_id (FK, idx)`, `company_id (loose ref)`, `field_key`, `local_value (JSON)`, `server_value (JSON)`, `local_version`, `server_version`, `status (open|resolved)`, `resolved_by`, `resolved_at` |
| `saved_filters` | `id (PK)`, `organization_id (FK, idx)`, `name`, `screen (companies|map)`, `filters_json (JSON)`, `created_by`, `created_at` |
| `notifications` | `id (PK)`, `organization_id (FK, idx)`, `user_id (FK, idx, nullable)`, `kind`, `title`, `body`, `is_read`, `created_at` |
| `audit_logs` | `id (PK, append-only)`, `organization_id (FK, idx)`, `user_id (nullable)`, `user_email`, `action`, `entity_type`, `entity_id`, `details_json`, `created_at` |

*(Browser IndexedDB `geocorp` v1 stores: `companies`, `sync_queue`, `meta`, `forms`, `tiles`.)*

## 5.3 Dynamic Field Storage (Hybrid Model)
Stable system attributes (UUIDs, org ownership, coordinates, PostGIS spatial geometries, timestamps, version) use dedicated columns; dynamic fields store typed JSON values keyed by **stable field UUID**:

```json
{
  "company_id": "9e9d2e18-0000-4000-8000-000000000001",
  "form_version_id": "5a3e2d11-0000-4000-8000-000000000001",
  "values": {
    "field-001": "Example Ltd",
    "field-002": "Manufacturing",
    "field-003": 125,
    "field-004": true,
    "field-005": 450000.50,
    "field-006": {
      "latitude": 42.6977,
      "longitude": 23.3219
    }
  }
}
```

**Storage Rules:** Use UUIDs (never display labels) as keys; validate values against field type; normalize dates/timestamps in UTC; store currency/decimals safely; store passwords encrypted/hashed; store binary media/signatures externally by attachment ID; store spatial points and polygons in WGS84 indexed via PostGIS.

## 5.4 Form Version Compatibility
- Existing records stay bound to their creation `form_version_id`; new records use the latest published version.
- Archived fields remain readable in historical records; newly added required fields must never invalidate old records automatically.
- Explicit bulk migrations must provide a **version migration preview** showing affected records before execution.

---

# 6. Database Migration Plan

Migrations are version-controlled via **Alembic** (PostgreSQL) and a matching **SQLite** migration runner.

## 6.1 Migration Sequence

| Migration | Description |
| :---: | :--- |
| `001` | Create organizations and users |
| `002` | Create roles and permissions |
| `003` | Create organization membership |
| `004` | Create forms and form versions |
| `005` | Create form sections and fields |
| `006` | Create field options and conditional rules |
| `007` | Create companies and dynamic values |
| `008` | Create repeating section storage |
| `009` | Create attachments and file metadata |
| `010` | Enable PostGIS and create spatial indexes |
| `011` | Create map datasets and map layers |
| `012` | Create devices and synchronization tables |
| `013` | Create record versions and conflict management |
| `014` | Create audit history |
| `015` | Create full-text and custom-field search indexes |

## 6.2 Example Migration: Dynamic Fields

```sql
CREATE TABLE form_fields (
    id UUID PRIMARY KEY,
    form_version_id UUID NOT NULL REFERENCES form_versions(id),
    section_id UUID,
    field_key VARCHAR(150) NOT NULL,
    label VARCHAR(255) NOT NULL,
    field_type VARCHAR(50) NOT NULL,
    config_json JSONB NOT NULL DEFAULT '{}',
    position INTEGER NOT NULL DEFAULT 0,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (form_version_id, field_key)
);

CREATE INDEX idx_form_fields_version ON form_fields(form_version_id);

CREATE TABLE company_field_values (
    id UUID PRIMARY KEY,
    company_id UUID NOT NULL REFERENCES companies(id),
    field_id UUID NOT NULL REFERENCES form_fields(id),
    value_json JSONB,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (company_id, field_id)
);

CREATE INDEX idx_company_field_values_field ON company_field_values(field_id);
```

## 6.3 Migration Requirements
Every migration must have a unique version, be reversible where practical, validate existing data first, avoid unmigrated destructive changes, execute transactionally, be tested on both PostgreSQL and SQLite, have documented rollback steps, and use **expand-and-contract** patterns so older offline clients remain compatible during rollouts.

---

# 7. API Contracts (Complete 96+ Endpoint Catalog)

Base path: `/api/v1` (plus 2 untagged root probes). Authentication accepts `Authorization: Bearer <token>`, `X-Auth-Token`, `?token=`, or `geocorp_sid` cookie; tenant resolution accepts `X-Organization-Id`, `?org=`, `?organization_id=`, or token `org` claim. Interactive OpenAPI docs are served at `/docs` and `/openapi.json`.

## 7.1 Platform, Authentication, Organizations, Members & Roles (20 Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `GET` | `/`, `/health` | Public service banner (`geocorp-gis-api`) and liveness probe (`{"status":"ok"}`) |
| `POST` | `/auth/login`, `/auth/logout` | Public credential exchange (`{token, user, organizations}` + `HttpOnly` cookie) & cookie clear |
| `GET` | `/auth/me` | Authenticated session descriptor `{id, email, name, organizations, permissions}` |
| `POST` | `/auth/refresh` | *(Target)* Token refresh / offline device session renewal |
| `GET` | `/organizations/mine`, `/organizations/{id}` | Authenticated caller memberships and single-tenant profile |
| `GET/POST/PATCH/DELETE` | `/organizations`, `/organizations/{id}` | `settings.organization.manage` — List all, create (auto-seeding 4 roles, 14 categories, 5 statuses), update `settings_json`, delete (blocked `409` if non-empty) |
| `GET/POST` | `/organizations/users` | `settings.users.manage` — List members or create/assign user with role |
| `PATCH/DELETE` | `/organizations/users/{user_id}` | `settings.users.manage` — Update member name/role/active state or remove tenant membership |
| `GET/POST` | `/organizations/roles` | `settings.roles.manage` — List tenant roles or create custom role |
| `PATCH/DELETE` | `/organizations/roles/{role_id}` | `settings.roles.manage` — Modify role permissions or delete unassigned role (`409` if assigned) |
| `POST` | `/organizations/roles/{role_id}/duplicate` | `settings.roles.manage` — Duplicate role as `<name> (copy)` |
| `GET/PUT` | `/permissions`, `/users/{id}/permissions` | *(Target)* List 34 permission definitions and manage per-user permission overrides |

## 7.2 Form & Field APIs (10+ Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `GET/POST` | `/forms` | `forms.view` / `forms.create` — List forms (with draft schema) or create draft (`active_version: 0`) |
| `GET/PATCH` | `/forms/{form_id}` | `forms.view` / `forms.edit` — Get form with `active_schema_json` or replace `draft_schema_json` |
| `GET` | `/forms/{form_id}/fields`, `/forms/{form_id}/versions` | `forms.view` — Flattened draft fields and immutable publish history (`{version, published_by, published_at, field_count}`) |
| `POST` | `/forms/{form_id}/publish`, `/duplicate`, `/archive` | `forms.publish` / `forms.create` / `forms.delete` — Freeze immutable `FormVersion` + normalized sections/fields, duplicate, or archive |
| `POST` | `/forms/{form_id}/fields/{field_key}/archive` | `fields.archive` — Deep-copy draft schema, mark `archived: true` preserving historical values |
| `POST/GET/DELETE` | `/forms/{id}/validate`, `/forms/{id}/preview`, `/fields/{id}` | *(Target)* Server schema validation, preview, and dependency-checked permanent field deletion |

**Example – Create a Field (`POST /api/v1/forms/{form_id}/fields`):**
```json
{
  "field_key": "annual_revenue",
  "label": "Annual Revenue",
  "type": "currency",
  "section_id": "section-uuid",
  "required": false,
  "position": 5,
  "config": { "currency": "EUR", "precision": 2, "minimum": 0 }
}
```
Response:
```json
{ "id": "field-uuid", "field_key": "annual_revenue", "label": "Annual Revenue", "type": "currency", "status": "draft" }
```

**Example – Archive a Field (`POST /api/v1/forms/{form_id}/fields/{field_key}/archive`):**
```json
{ "field_key": "annual_revenue", "reason": "No longer required", "preserve_historical_values": true }
```
Response:
```json
{ "form_id": "form-uuid", "field_key": "annual_revenue", "archived": true, "historical_values_preserved": true }
```

## 7.3 Company, Location & Attachment APIs (13+ Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `GET/POST` | `/companies` | `companies.view` / `companies.create` — List (`include_archived`) or create company (auto-geocoding missing coords via city gazetteer) |
| `GET/PATCH/DELETE` | `/companies/{company_id}` | `companies.view` / `companies.edit` / `companies.archive` — Detail (+ `sync_status`, `attachments`), patch (`version++`), or soft-archive |
| `POST` | `/companies/{company_id}/restore`, `/permanent-delete` | `companies.archive` / `companies.delete` — Unarchive or permanently delete record |
| `POST` | `/companies/bulk-archive`, `/bulk-restore`, `/bulk-delete` | `companies.archive` / `companies.delete` — Batch operations accepting JSON array of company IDs |
| `GET/POST` | `/companies/{company_id}/attachments`, `/attachments` | `companies.view` / `companies.edit` — List company files or multipart upload (`≤ 25 MB`, SHA-256 checksummed; PNG/JPEG/WEBP/PDF/CSV/XLSX/JSON) |
| `GET` | `/attachments/{attachment_id}` | `companies.view` — Stream attachment bytes with original filename |
| `GET/POST/PATCH/DELETE` | `/companies/{id}/locations`, `/companies/search`, `/nearby`, `/companies/{id}/duplicate` | *(Target)* Multi-location management, server-side search/pagination, spatial proximity, and duplication |

## 7.4 Categories, Statuses, Settings, Productivity, Archive & Diagnostics (26 Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `GET/POST/PATCH/DELETE` | `/categories`, `/categories/{id}` | `companies.view` / `settings.categories.manage` — List, create, update (cascading renames), or delete (`409` if in use) |
| `POST` | `/categories/reorder`, `/categories/{id}/archive`, `/restore` | `settings.categories.manage` — Reorder positions, soft-archive, or restore |
| `GET/POST/PATCH/DELETE` | `/statuses`, `/statuses/{id}` | `companies.view` / `settings.statuses.manage` — List, create, update (cascading renames), or delete (`409` if in use) |
| `POST` | `/statuses/reorder`, `/statuses/{id}/archive`, `/restore` | `settings.statuses.manage` — Reorder positions, soft-archive, or restore |
| `GET/PUT` | `/settings` | `settings.view` / `settings.organization.manage` — Read or merge organization `settings_json` |
| `GET/POST/DELETE` | `/saved-filters`, `/saved-filters/{id}` | `companies.view` / `companies.edit` — Manage reusable company/map filter presets |
| `GET/POST` | `/notifications`, `/notifications/read-all` | `settings.view` — Fetch per-user notification feed and mark read |
| `GET` | `/archive/companies`, `/archive/forms`, `/archive/categories`, `/archive/statuses` | `companies.view` / `forms.view` — Recycle Bin recovery views |
| `POST` | `/diagnostics` | Public pre-auth troubleshooting logger (`geocorp.diagnostics`) |

## 7.5 Import, Export & Gazetteer APIs (4 Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `POST` | `/import/upload` *(or `/analyze`)* | `data.import` — Multipart parse (`≤ 25 MB`) of CSV/XLSX/JSON/GeoJSON/KML/KMZ with header analysis, preview & `suggested_mapping` |
| `POST` | `/import/execute` | `data.import` — Insert mapped rows with city-gazetteer coordinate fallback (`{"created","skipped","geocoded"}`) |
| `GET` | `/export` *(+ async `/export/jobs`)* | `data.export` — Export filtered/bbox/ID-selected records as `csv`, `xlsx`, `json`, `geojson`, `kml`, or `kmz` |
| `GET` | `/geo/cities` | `companies.view` — Offline-backed city gazetteer prefix autocomplete (`{city, country, latitude, longitude}`) |

## 7.6 Synchronization APIs (6+ Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `POST` | `/sync/push` | `sync.manage` — Idempotent batch push (`operation_id` dedup); sets terminal status (`applied`, `conflict`, `failed`) and creates `ConflictRecord` on stale `base_version` |
| `GET` | `/sync/pull` | `sync.manage` — Incremental server operation pull ordered by timestamp/cursor |
| `GET/POST` | `/sync/conflicts`, `/sync/conflicts/{id}/resolve` | `sync.manage` — List tenant conflicts and resolve (`resolution: "local" | "server"` or field merge) |
| `POST` | `/sync/retry-failed` | `sync.manage` — Replay stored `SyncOperation` payloads through optimistic concurrency engine |
| `GET` | `/sync/history` *(+ `/sync/status`, `/sync/ack`)* | `sync.manage` — Version history (`RecordVersion`), status counters, and checkpoint acknowledgements |

## 7.7 Map Datasets, MBTiles, OSM Cache, Audit & Backup APIs (17 Operations)
| Method | Endpoint | Permission / Purpose |
| :--- | :--- | :--- |
| `GET/POST/PATCH/DELETE` | `/map-datasets`, `/map-datasets/{id}` | `maps.manage` / `maps.import` — List, create, rename/toggle active, or delete dataset & disk file |
| `POST/GET` | `/map-datasets/{id}/geojson` | `maps.manage` (write) / tile-render read *(harden w/ auth)* — Attach/fetch GeoJSON overlay & bounds |
| `POST/GET` | `/mbtiles/upload`, `/mbtiles/{id}/meta` | `maps.import` / `maps.manage` — Upload offline `.mbtiles` pack and inspect zoom bounds/tile count |
| `GET` | `/mbtiles/{id}/tiles/{z}/{x}/{y}` | Tile endpoint converting XYZ→TMS (`2^z - 1 - y`) *(must add org-scoped token auth before multi-tenant production)* |
| `GET` | `/tiles/osm/{z}/{x}/{y}.png`, `/tiles/osm/cache` | Disk-caching OSM basemap tile proxy (`Cache-Control: max-age=86400`) and cache stats |
| `GET` | `/audit-logs` *(alias `/audit`)* | `audit.view` — Immutable activity trail (must support filter by user, date range, action, entity, and CSV/JSON export) |
| `GET/POST` | `/backup`, `/backup/download`, `/backup/verify` | `settings.backup.manage` / `backup.create` — List archives, generate org ZIP backup, stream ZIP, verify manifest & SHA-256 checksums |
| `POST` | `/backup/restore` *(+ `/preview`, `/restorations`)* | `backup.restore` — Preview backup contents, verify integrity, and execute full restore worker (defaulting to *Restore to New Organization*) |

---

# 8. Offline Synchronization Specification

## 8.1 Local Change Tracking
Every local edit writes to a durable operation queue surviving app/OS restarts, disconnects, and interrupted syncs:

```json
{
  "operation_id": "operation-uuid",
  "entity_type": "company",
  "entity_id": "company-uuid",
  "operation": "update",
  "device_id": "device-uuid",
  "base_version": 4,
  "local_version": 5,
  "changed_fields": { "field-003": 150 },
  "created_at": "2026-11-20T13:00:00Z"
}
```

## 8.2 Synchronization Workflow
```text
User changes data
  -> Save to local DB + Add operation to sync queue (atomic)
  -> Internet available?
       |-- No  --> Keep operation Pending
       |-- Yes --> Upload pending operations
                     -> Server accepts changes?
                          |-- No  --> Create Conflict / Error -> Present resolution options
                          |-- Yes --> Record server acknowledgement
                                        -> Download server changes (cursor)
                                        -> Update local DB & sync checkpoint
                                        -> Display Synced status
```

## 8.3 Automatic & Manual Synchronization
- **Automatic Sync** (configurable): runs on reconnect, on app startup, at configurable intervals, and batched after significant local edits.
- **Manual Sync (`Sync Now`):** Always available; displays pending uploads, pending downloads, conflict count, last successful sync time, and current sync state.

## 8.4 Conflict Resolution (Optimistic Concurrency Control)
Never use silent last-write-wins as the default strategy:

| Situation | Expected Behavior |
| :--- | :--- |
| Different fields modified | Automatically merge where safe |
| Same field modified | Create conflict for manual side-by-side resolution |
| Record deleted remotely | Warn before retaining or discarding local edits |
| Field removed remotely | Preserve historical values and flag local edits |
| Form version changed | Validate against compatible form versions |
| Attachment uploaded twice | Deduplicate automatically using checksum |

---

# 9. User Interface Screens & Workflows

## 9.1 Main Application Navigation
| Module | Purpose |
| :--- | :--- |
| **Dashboard (`/`)** | KPI metrics, pending sync/conflicts summary, recently updated companies, quick actions |
| **Interactive Map (`/map`)** | Interactive geographical view, measurement tool, deep linking, coverage map, unlocated drawer |
| **Companies (`/companies`)** | Company database, configurable columns, saved filter pills, bulk management |
| **Company Categories & Statuses (`/categories`)** | Category and status taxonomy with marker colors and icons |
| **Forms & Form Builder (`/forms`, `/form-builder`)** | Form lifecycle management and 3-panel builder for fields, sections, logic, and formulas |
| **Map Data / Offline Maps (`/map-data`)** | Import, download, storage estimator, cache, and manage offline map datasets |
| **Import / Export (`/import-export`)** | Multi-format data exchange, mapping templates, and duplicate detection |
| **Synchronization (`/sync`)** | Offline queue, Pause/Resume, Sync Now, and side-by-side conflict resolution |
| **Users & Permissions (`/users`)** | Accounts, roles, active sessions, and granular/field-level permissions |
| **Organizations (`/organizations`)** | Multi-organization switching and tenant administration (where permitted) |
| **Backup & Restore (`/backups`)** | Complete ZIP backup creation, verification, content preview, and safe restoration |
| **Audit History (`/audit`)** | Filterable, immutable activity log, version comparison, and report export |
| **Archive / Recycle Bin (`/archive`)** | Restore or purge soft-deleted companies, forms, and fields |
| **Notifications (`/notifications`)** | Per-user sync, conflict, import/export, backup, and storage alerts |
| **Settings (`/settings`)** | Centralized 17-section scoped preferences (User / Device / Organization) |
| **Help & Documentation (`/help`)** | Offline-accessible user guide, FAQ, and keyboard shortcuts reference |

## 9.2 Key Screens
- **Main Map Screen:** Navigation sidebar, map canvas, search field, company markers/polygons, zoom controls, compass, scale indicator, coordinate display, full-screen button, layer selector, collapsible selected-company info panel, synchronization indicator.
- **Company Management Screen:** Table/list of companies, Add Company button, search, filters, sorting, bulk selection/deletion/export, quick detail preview, and seamless List ↔ Map toggle.

## 9.3 Core UI Workflows
- **Adding a Field (Settings → Form Fields / Form Builder):** Select form → Add Field → Enter `field_key` & `label` → Select from 60 field types → Configure validation/logic → Save draft → Preview → Publish.
- **Removing a Field:** Select form & field → Remove → Review data/dependency check → Choose Archive or Permanent Delete → Confirm → Version updated & audited.
- **Registering / Editing a Company:** Open Add/Edit → Load applicable published form version (offering migration preview if newer version exists) → Complete fields, repeating sections, attachments, and map coordinates → Save transactionally → Marker updates immediately.

## 9.4 Complete Buttons, Input Controls, Settings Tabs & Selection/Deletion Rules Inventory
Every control below must be permission-aware (never dead or decorative), persist state reliably, and display clear loading/empty/error/success feedback:

| Control Area | Required Actions & Controls |
| :--- | :--- |
| **Global Application Actions** | `Home / Dashboard`, `Back`, `Forward`, `Refresh`, `Save`, `Save and Close`, `Cancel`, `Edit`, `View`, `Add New`, `Duplicate`, `Archive`, `Restore`, `Delete`, `Search`, `Filter`, `Clear Filters`, `Sort`, `Select All`, `Deselect All`, `Invert Selection`, `Export`, `Import`, `Print`, `Download`, `Upload`, `Copy`, `Paste`, `Undo`, `Redo`, `Help`, `Close`, `Expand`, `Collapse`, `Fullscreen`, `Settings`. |
| **Reusable Input Components** | **Text:** Single-line, Multiline, Password (+ Show/Hide), Search, Email, Telephone, URL. **Numeric:** Integer, Decimal, Currency, Percentage (min/max, steppers). **Date/Time:** Date, Time, Date-Time, Date Range. **Selection:** Dropdown, Searchable Dropdown, Multi-Select Dropdown, Checkbox, Radio, Toggle, Multi-Select List (Select/Deselect All). **Geo:** Country, Region, City, Address, Lat, Lon, Coordinate Picker, Choose on Map. **Files:** Upload Photo/Doc/Multi, Replace, Remove, Preview, Download. **Common Props:** Label, Placeholder, Description, Required/Optional, Validation, Error, Default, Disabled, Read-only, Clear (`×`), Char/Min-Max limits. |
| **Company List & Forms** | **List:** `Add Company`, `View Details`, `Edit`, `Duplicate`, `Archive`, `Restore`, `Delete`, `Select Multiple/All/Deselect All/Invert`, `Bulk Edit`, `Bulk Categorize`, `Bulk Change Status`, `Bulk Archive`, `Bulk Export`, `Open on Map`, Column Chooser, Configurable Page Size. **Reg/Edit Form (Sections A–F):** `Save`, `Save and Add Another`, `Save as Draft`, `Cancel`, `Reset Form`, `Choose Location on Map`, `Clear Coordinates`, `Upload/Add/Replace/Remove Logo & Photos & Documents`, `Add/Remove Contact`, `Add/Remove Repeating Entry`. **Details Panel:** `Edit`, `Center on Map`, `Copy Coordinates`, `Copy Address`, `Open Website`, `Call`, `Send Email`, `Get Directions`, `View/Reorder Photos` (Prev/Next lightbox), `View/Download All Documents`, `View History`, `Archive`, `Restore`, `Delete`. |
| **Map Toolbar, Layers & Markers** | **Navigation:** `Zoom In/Out`, `Zoom to Selected`, `Fit All Companies`, `Reset Map View`, `Fullscreen`, `Return to Previous View`, `Rotate Left/Right`, `Reset North`. **Display:** `Show/Hide Markers`, `Show/Hide Labels`, `Show Clusters`, `Change Map Style`, `Show/Hide Company List`, `Open/Close Layers Panel`. **Selection:** `Select Company/Multiple/All Visible/Clear`, `Select by Rectangle`, `Select by Polygon`, `Select by Geographical Area`, `Open Selected Companies`. **Marker Actions:** `Add Company at Location`, `View/Edit Company`, `Center on Marker`, `Copy Coordinates`, `Open Details`. **Measurement & Filters:** `Measure Distance`, `Measure Area`, `Clear Measurement`, `Apply/Clear/Save/Load/Edit/Delete Filter`. |
| **Form Builder Controls** | **Form:** `Create`, `Rename`, `Edit`, `Duplicate`, `Preview`, `Save Draft`, `Publish`, `Unpublish` *(if policy allows)*, `View Version History`, `Compare Versions`, `Archive`, `Restore`. **Field:** `Add`, `Edit`, `Rename`, `Duplicate`, `Move`, `Reorder`, `Delete from Draft`, `Archive`, `Restore`, `Configure Validation/Conditions/Default`. **Section:** `Add`, `Rename`, `Reorder`, `Move Fields`, `Duplicate`, `Collapse`, `Expand`, `Archive`. **Advanced:** `Add Repeating Section`, `Add Formula`, `Test Formula`, `Configure Relationship`, `Add/Edit/Remove Dropdown Option`, `Preview Conditional Logic`. |
| **Categories, Statuses, Orgs & Users** | **Categories/Statuses:** `Add`, `Edit`, `Rename`, `Change Color`, `Select Icon`, `Preview Marker`, `Reorder`, `Archive`, `Restore`, `Delete` *(blocked `409` if in use)*. **Organizations:** `Create`, `Edit`, `View`, `Logo/Details`, `Manage/Invite/Remove Members`, `Deactivate/Reactivate/Archive` (fields: Name, Logo, Reg #, Type, Country, Region, City, Address, Phone, Email, Website, Description, Default Lang, Time Zone, Date Format, Currency). **Users & Roles:** `Add`, `Invite`, `Edit`, `View`, `Change Role`, `Assign/Override Permissions`, `Remove Role`, `Activate/Deactivate/Suspend/Reactivate`, `Reset Password`, `Revoke Sessions`, `Remove from Org` (User fields: First/Last Name, Email, Phone, Photo, Org, Role, Status, Language; Role actions: `Create/Rename/Duplicate/Edit Permissions/Assign/Remove Users/Archive/Restore`). |
| **17 Settings Tabs** | (1) Organization Info, (2) User Preferences, (3) User & Role Mgmt, (4) Company Categories, (5) Company Statuses, (6) Marker Colors & Icons, (7) Forms & Custom Fields, (8) Map Preferences *(style, zoom, position, marker size, labels, clustering, coordinate format, layers, units)*, (9) Map Layers & Datasets, (10) Offline Map Storage, (11) Sync Settings *(auto on/off, interval, attachments, retry, conflict alert, manual)*, (12) Import/Export Settings *(defaults, mapping)*, (13) Backup Settings *(create/restore/download/history/verify/retention)*, (14) Storage Mgmt *(limits, clear cache, usage)*, (15) Appearance *(light/dark/system, accent color, sidebar, panel layout, density, font size)*, (16) Language & Regional *(lang, timezone, date/number format, currency)*, (17) Security & App Info *(password policy, sessions, active sessions, audit, version)*. |
| **Import/Export, Offline Maps, Sync, Backup & Audit** | **Import/Export:** `Select/Upload/Analyze File`, `Map Columns`, `Preview`, `Validate`, `Detect Duplicates`, `Confirm/Cancel/Retry Import`, `Download Error Report`, `Export All/Selected/Filtered`, `Select Format`, `Download Export`, `View Import/Export History`. **Offline Maps:** `Import/Download Dataset`, `Add/Remove/Enable/Disable Layer`, `View Coverage/Info`, `Update/Replace/Delete Dataset`, `Clear Unused Storage`, `View Storage Usage`, `Cancel Download`, `Retry Import`. **Sync:** `Sync Now`, `Pause/Resume Sync`, `Retry Failed`, `View Pending/Failed/Conflicts/History`, `Compare Versions`, `Resolve Conflict` *(clearing pending queue blocked without data-loss warning & auth)*. **Backup/Audit:** `Create/Download/View Contents/Verify/Restore Backup`, `Restore to New/Existing Org`, `Cancel Restoration`, `View Restoration History`, `Download Restoration Report`; `View/Search Activity`, `Filter by User/Date/Action/Record/Org`, `Compare Versions`, `Export Audit Report`. |
| **Selection, Removal & Responsive Rules** | **Selection:** Single, Multi, All, Deselect All, Invert, By Filter, By Area. **Removal/Deletion:** Archive is default; Permanent Delete checks dependencies, lists affected records, requires explicit confirmation, and writes audit log. **Mobile (`390px`):** Collapsible nav menu, card-adapted tables, full-screen/bottom-sheet company details, accessible map controls, and never hide primary buttons. |

---

# 10. Error Handling and Validation Specifications

## 10.1 Standard API Error Format
```json
{
  "error": {
    "code": "FIELD_VALIDATION_FAILED",
    "message": "The company record contains invalid values.",
    "details": [
      { "field_id": "field-001", "field_name": "company_name", "reason": "This field is required." }
    ],
    "request_id": "request-uuid"
  }
}
```

## 10.2 HTTP Statuses & Standardized Error Codes
HTTP Responses use standard REST codes (`400` malformed request, `401` missing/invalid auth, `403` permission/tenant failure, `404` not found in tenant, `409` duplicate/in-use/version conflict, `413` payload > 25 MB, `415` unsupported media type, `422` validation failure, `500` server error, `502` upstream tile proxy unavailable) alongside standardized application error codes:

| Error Code | Trigger Condition | Expected Handling / Recovery |
| :--- | :--- | :--- |
| `AUTH_REQUIRED` | Missing, malformed, or expired session/token | Prompt re-authentication without discarding unsaved local state |
| `PERMISSION_DENIED` | Caller lacks required permission or tenant membership | Block action on server (`403`), hide restricted UI action, audit denial |
| `FIELD_VALIDATION_FAILED` | Missing required fields, regex/bounds/formula/type failure | Return field-level `details[]` array and preserve all form inputs |
| `FIELD_NOT_FOUND` | Unknown `field_id` or `field_key` in target form | Return `404` and refresh cached schema |
| `FIELD_IN_USE` | Permanent deletion attempted while referenced by records/rules/formulas | Block deletion (`409`); offer Archive or dependency resolution |
| `FORM_VERSION_CONFLICT` | Incompatible form version or concurrent publish collision | Surface conflict, enforce unique `(form_id, version)`, retry safely |
| `DUPLICATE_RECORD` | Duplicate company, slug, email, category, or status | Return `409`; apply configured import duplicate rule (`skip`/`update`/`separate`) |
| `INVALID_COORDINATES` | Coordinates outside WGS84 bounds (`[-90,90]`, `[-180,180]`) | Reject invalid write (`422`) and highlight coordinate inputs |
| `FILE_TOO_LARGE` | Upload exceeds configured limit (e.g., `25 MB`) | Reject (`413`) before disk write; report max size |
| `UNSUPPORTED_FORMAT` | Disallowed MIME/extension or corrupt archive/MBTiles | Reject (`400`/`415`/`422`) after content-sniff check |
| `SYNC_CONFLICT` | Stale `base_version` on concurrent modification of same field/record | Create `ConflictRecord`; preserve both versions for manual resolution |
| `NETWORK_UNAVAILABLE` | Server unreachable or client offline | Persist atomically to local SQLite/IndexedDB + durable sync queue |
| `STORAGE_FULL` | Device/browser quota exhausted | Prevent partial writes; surface Storage Management cleanup actions |
| `DATABASE_ERROR` | Transaction failure or local DB corruption | Roll back atomically; preserve unsaved draft and surface diagnostic alert |
| `IMPORT_PARTIAL_FAILURE` | Valid rows alongside invalid/skipped rows in batch import | Apply valid policy cleanly and generate row-by-row error report |

## 10.3 Validation & Transaction Recovery Requirements
- **Field Validation:** Enforce required fields, numeric/integer/decimal bounds, port ranges (`1–65535`), IPv4/IPv6 syntax, valid dates/timezones, email/URL formats, configured dropdown options, valid restricted formulas, repeating row min/max, and closed non-self-intersecting polygons.
- **Coordinate Validation:** `-90 ≤ latitude ≤ 90` and `-180 ≤ longitude ≤ 180`.
- **File Validation:** Verify extension, MIME type, file size, file integrity, SHA-256 checksum, and security scan where available (never rely on extension alone).
- **Atomic Transactions:** Saving a company with dynamic values and attachments must be atomic; failures roll back cleanly, preserve unsaved UI input where possible, prevent duplicate files/records, and report the exact failure.

---

# 11. Import and Export Implementation Specifications

- **Import Mapping Engine:** Supports dynamic mapping of incoming columns to existing fields or creating new fields on import, ignoring columns, safe type conversion preview, and reusable mapping templates.
- **Import Job Statuses:** `Uploaded` → `Analyzing` → `Awaiting field mapping` → `Validating` → `Ready` → `Processing` → `Completed` / `Completed with errors` / `Failed` / `Cancelled` (with batch processing and row-by-row error reports).
- **Export Processing:** Uses current or selected form version; exports GeoJSON Points/Polygons, styled KML/KMZ, structured JSON, and flattens repeating sections into separate worksheets/related tables in CSV/XLSX rather than discarding rows.
- **Full Application Backup:** Encrypted/protected archive containing company records, all form definitions/versions, archived fields, attachments, map metadata, org/user configuration (subject to security policy), and sync recovery metadata, with validation before restoration.

---

# 12. Map Management and Geographical Functionality

- **Worldwide & Custom Coverage:** Supports entire-world maps, individual/multiple countries, administrative regions, cities, and custom boundaries—strictly governed by locally installed datasets.
- **Map Management Settings:** Add, import, download, remove, enable/disable, rename, and prioritize datasets; inspect coverage area, zoom-level range, and storage consumption.
- **Map Rendering & Spatial Search:** Full support for navigation controls, clustering, layer visibility, and spatial queries (**within radius, drawn polygon, administrative area, current viewport, or near a selected company**) via PostGIS online and SQLite spatial indexing offline.

---

# 13. General Requirements, Security, Performance & Technical Rules

## 13.1 Performance & Reliability Targets
| Requirement | Target |
| :--- | :--- |
| **Application startup** | Under 5 seconds on supported hardware |
| **Initial map render** | Under 3 seconds for a normal installed dataset |
| **Local company search** | Under 500 ms for typical queries |
| **Record saving** | Under 1 second for ordinary records |
| **Map interaction** | Target 60 FPS on supported hardware |
| **Marker support** | 10,000+ companies with clustering |
| **Local database** | 100,000+ company records |
| **Offline operation** | Zero server dependency for core local functions |
| **Data integrity** | Zero silent data loss; automatic sync retry on reconnect |

Images must load asynchronously, and the app must avoid loading all records and full-resolution photographs into memory simultaneously.

## 13.2 Security, Data Protection & Accessibility
- **Authentication & Protection:** Secure password hashing, session/token renewal, brute-force protection, optional MFA, HTTPS communication, optional local DB/attachment/backup encryption, strict backend organization isolation, and complete audit logging of privileged actions and record changes.
- **Accessibility & Usability:** Keyboard navigation, visible focus indicators, clear validation messages, accessible field labels, resizable panels, configurable UI language, and configurable date/number/coordinate formats.

## 13.3 Important Technical Rules (Architectural Constraints)
1. Company fields must be dynamically configurable.
2. The company form must never be hardcoded.
3. Form definitions must be stored separately from company records.
4. Fields must have stable unique identifiers (UUIDs).
5. Removing a field must not silently destroy existing company information.
6. All company records must have stable UUIDs.
7. Geographical coordinates must be stored in WGS84 independently of display projection.
8. The local database must work without an internet connection.
9. Offline changes must be queued atomically for synchronization.
10. Synchronization must be idempotent and prevent duplicate operations.
11. Concurrent changes must be detected and resolved safely.
12. Desktop and web clients must share the same business rules.
13. All import and export operations must support dynamic company fields.
14. Map datasets must be independent of company records.
15. All essential company information and attachments must survive application restart.

---

# 14. Testing, Acceptance Plan, Definition of Done & Deployment

## 14.1 Functional Test Groups
1. Form Builder (all 60 field types, add/remove/archive/reorder/logic/formulas) · 2. Company Management · 3. Map & Markers · 4. Navigation (zoom/pan/rotate/fullscreen) · 5. Coordinates & Projections · 6. Import · 7. Export · 8. Offline Persistence · 9. Synchronization & Conflict Resolution · 10. Multi-User Permissions · 11. Security & Isolation · 12. Large-Dataset Performance.

## 14.2 Critical End-to-End Acceptance Scenarios (`AT-01`–`AT-09`) & 27-Point Matrix
| ID | Scenario | Pass Criteria |
| :--- | :--- | :--- |
| **AT-01** | **Offline Company Lifecycle** | Offline desktop/web client creates company with custom fields, coordinates, and images; marker appears immediately; survives offline restart with zero server calls. |
| **AT-02** | **Dynamic Form Lifecycle** | Create/configure/reorder/preview/publish form; register company; publish v2 with new field & renamed label; v1 record remains intact with explicit migration behavior. |
| **AT-03** | **Safe Field Removal** | Archive populated field → historical values remain intact; attempt permanent delete with dependencies → blocked unless explicitly resolved & authorized. |
| **AT-04** | **Map Interaction & Accuracy** | Wheel zoom, buttons, drag, touch, full-screen, rotation, north arrow, scale, coordinates, reset, popup & detail panel work with exact coordinate alignment. |
| **AT-05** | **Offline Map Persistence** | Import dataset with bounds/zoom range → disconnect & restart → map renders offline with zero external requests and flags uncovered regions clearly. |
| **AT-06** | **Two-Client Sync & Conflict** | Non-overlapping offline edits merge safely; same-field edits trigger side-by-side comparison without silent overwrite; interrupted transfers retry idempotently. |
| **AT-07** | **Org & Permission Isolation** | Two orgs + distinct roles tested against backend APIs; unauthorized cross-tenant or restricted actions are denied and audited. |
| **AT-08** | **Import / Export Round Trip** | Import CSV, XLSX, JSON, GeoJSON, KML/KMZ with mapping, duplicate checks, and error reports; export filtered/selected records with custom fields & re-import cleanly. |
| **AT-09** | **Backup & Restore** | Full ZIP backup (companies, forms/versions, attachments) restores cleanly to test/new org with verified record counts, checksums, and form associations. |

**Mandatory 27-Point End-to-End Verification Checklist:**
1. Create org & configure profile · 2. Create users, assign roles & verify permission blocks · 3. Create form with every required field type · 4. Configure validation, conditional visibility, formula, relationship & repeating section · 5. Publish form & verify immutable version behavior · 6. Register company using dynamic form · 7. Select coords on map & enter manually (verify WGS84) · 8. Add, view, replace & remove photos/docs per permissions · 9. Open company from marker & list; verify all details · 10. Search, filter, sort, save filter & reload · 11. Multi-select companies & run bulk actions · 12. Archive & restore company keeping history/attachments · 13. Import all formats, map fields, detect duplicates & review errors · 14. Export all, filtered & selected records in all formats · 15. Disconnect network, restart & verify records/forms/attachments/maps · 16. Create/edit offline & verify durable queue · 17. Reconnect & sync idempotently with attachments · 18. Trigger genuine conflict & test Keep Local / Keep Server / merge · 19. Install & test all offline map formats/zooms · 20. Create ZIP backup & inspect contents/checksums · 21. Restore to new org & verify data/attachments · 22. Test replace/merge restore safeguards & rollback · 23. Verify audit rows for admin & data actions · 24. Attempt unauthorized API calls & verify `403` denial · 25. Verify Org A cannot read/modify Org B data · 26. Test desktop installer, launch, offline use, update & uninstall/reinstall · 27. Test storage-full, network drop, malformed files, corrupt attachments & interrupted ops.

**17-Point Production Release Acceptance Checklist:**
Desktop client works · Web/PWA client works · Multi-user access works · Multi-org isolation passes · Configurable permissions enforced · Dynamic field creation/naming works · All field types work · Edit/rename/reorder/archive/remove fields work · Historical values preserved · Form versioning works · Companies & attachments work · Map markers & popups match coords · Zoom/pan/rotate/fullscreen/scale/north arrow work · Map layers & online/offline datasets work · Offline CRUD + auto/manual sync + conflict resolution work · Settings & audit history work · DB migrations & backup/restore verified.

## 14.3 Definition of Done, Evidence Standard & Production Deployment
- **Definition of Done (Every Ticket):** (1) Implemented, (2) Permissions enforced on backend, (3) Validation implemented, (4) Errors handled with unsaved input preserved, (5) Unit tests pass, (6) Integration/E2E tests pass, (7) Offline behavior verified, (8) Migrations included, (9) API docs updated, (10) UI tested, (11) No regressions, (12) Evidence recorded.
- **Minimum Acceptance Evidence (9 Fields):** Requirement/Ticket ID, Build/Environment, Test Steps & Expected Result, Actual Pass/Fail Result, Automated Output/Demo, Permission & Org Context, Online/Offline Conditions, Known Limitations/Defects, and Reviewer + Sign-off Date.
- **Production Deployment & Packaging:** Code-signed desktop installers for Windows, macOS, and Linux; HTTPS PWA deployment with Service Worker caching; automated DB backups + restoration testing; automated migrations; structured logging with correlation IDs; error monitoring; health checks; file storage monitoring; and sync monitoring.

## 14.4 As-Built Verification Baseline & Known Defects to Remediate
The repository distinguishes **Target Required Scope** (this SRS) from **Developer-Reported / As-Built Snapshots** (`2026-11-20` 20-field/7-test baseline and `2026-11-21` 61-field/73-pytest/13-Playwright Leaflet+SQLite build). Reported statuses require independent test evidence, and the following concrete gaps/defects from the `2026-11-21` build must be resolved before production release:
1. **Critical Data-Safety Gaps:** Implement real ZIP database/storage restore worker (currently validates manifest only); add automatic online/timer sync queue flush to match UI copy; add per-org token auth to `/mbtiles/{id}/tiles` and `/map-datasets/{id}/geojson`; strip demo credentials and enforce strong `JWT_SECRET` in production; clear IndexedDB `companies`/`forms` stores on sign-out and warn before site-data loss.
2. **Scale, Security & Migration Gaps:** Add server pagination/search (`limit`/`offset`/`q`) on `GET /companies`; adopt Alembic migrations replacing additive columns; enforce unique `(form_id, version)`; sanitize uploaded attachment filenames (`os.path.basename` + UUID prefix); add login rate limiting, token revocation, and auth/denial audit events; wire or remove the 8 currently-unenforced UI permission codes (`fields.create/edit/remove`, `maps.download/delete`, `settings.audit.view`, `settings.map.manage`, `settings.sync.manage`).
3. **Functional Completeness Gaps:** Wire all 17 Settings tabs to live app behavior (map defaults, sync interval, offline quota, appearance); implement full upload/canvas/lookup logic for media, `autonumber`/`uuid`, `signature`, `relationship`, and organizational lookup fields; persist computed formula values on save; add Audit History filters/pagination/export; activate Tauri desktop installers and live PostgreSQL/PostGIS verification; activate `company_locations` and `devices` tables.

---

# 15. Recommended Development Priorities, Epics & Open Decisions

## 15.1 Module Catalogue (`M01`–`M12`) & Full Development Backlog (`EPIC A–J`, 129 Tickets)

### A. Module Boundaries (`M01`–`M12`)
| Module | Scope & Dependencies | Completion Gate |
| :--- | :--- | :--- |
| **M01 — Platform Foundation** | React/TS shared UI, Tauri shell, PWA, CI, test harness, Alembic migrations | Both clients build; local adapters & backend pass tests |
| **M02 — Identity, Orgs & Permissions** | Auth, org membership, users, roles, overrides, field permissions, audit *(Deps: M01)* | Unauthorized API calls rejected; cross-tenant isolation verified |
| **M03 — Settings & Configuration** | Scoped org, user, role, form, map, storage, sync & app settings *(Deps: M02)* | Authorized-only edits persist and synchronize |
| **M04 — Dynamic Form Builder** | Forms, sections, 60+5 fields, validation, logic, formulas, repeating, versions, archive/delete *(Deps: M02, M03)* | Publish v1/v2; old records remain readable & safely migratable |
| **M05 — Company Management** | Dynamic forms, CRUD, multi-location, categories/statuses, attachments, search/filters *(Deps: M04)* | Offline CRUD works and renders immediately on local map/list |
| **M06 — Interactive Map** | MapLibre (w/ fallback), layers, markers, clustering, popups, controls, selection *(Deps: M05, M07)* | All markers align to stored WGS84 coords; all controls tested |
| **M07 — Map Data Management** | Dataset registry, MBTiles/PMTiles/GeoPackage/GeoTIFF/GeoJSON, storage estimator, licensing | Installed datasets work offline after restart; coverage/zoom clear |
| **M08 — Search & Spatial Analysis** | Text/custom-field search, filters, radius, bbox, polygon & admin-area queries *(Deps: M05, M06)* | Queries pass online & offline with spatial indexes |
| **M09 — Import / Export** | CSV/XLSX/JSON/GeoJSON/KML/KMZ/ZIP, mapping, duplicates, preview, async jobs *(Deps: M04, M05, M07)* | Round trips preserve attributes/coords; errors recoverable |
| **M10 — Offline Persistence & Sync** | Durable queue, devices, push/pull, cursors, idempotency, conflict UI, attachments/forms *(Deps: M02, M04, M05)* | Two disconnected clients merge safe edits & surface true conflicts |
| **M11 — Backup, Restore & Audit** | Encrypted ZIP backups, content preview, checksum verify, restore-to-new-org, audit log | Clean-env restore preserves all records, forms & attachments |
| **M12 — Release Engineering & QA** | Security, performance, accessibility, cross-platform tests, signed installers, PWA, docs *(Deps: All)* | All 27 E2E scenarios & evidence gates approved |

### B. Complete Ticket Backlog (`EPIC A–J` — 129 Tickets)
- **EPIC A — Project Infrastructure (`ARC-001`–`ARC-010`):** `ARC-001` React+TS monorepo · `ARC-002` Tauri desktop shell · `ARC-003` PWA web client · `ARC-004` Shared UI components · `ARC-005` FastAPI backend · `ARC-006` PostgreSQL+PostGIS · `ARC-007` SQLite local persistence · `ARC-008` IndexedDB persistence · `ARC-009` Automated tests & CI · `ARC-010` Migration framework.
- **EPIC B — Authentication & Permissions (`IAM-001`–`IAM-008`):** `IAM-001` Authentication · `IAM-002` Organizations · `IAM-003` User management · `IAM-004` Role management · `IAM-005` Permission engine · `IAM-006` User permission overrides · `IAM-007` Audit logging · `IAM-008` Offline session handling.
- **EPIC C — Settings (`SET-001`–`SET-009`):** `SET-001` Settings navigation · `SET-002` Organization settings · `SET-003` User settings · `SET-004` Role settings · `SET-005` Form settings · `SET-006` Map settings · `SET-007` Storage settings · `SET-008` Sync settings · `SET-009` Application preferences.
- **EPIC D — Dynamic Form Builder (`FRM-001`–`FRM-020`):** `FRM-001` Form DB models · `FRM-002` Form creation · `FRM-003` Field creation (UUIDs) · `FRM-004` Field renaming · `FRM-005` Field type selector (60+5) · `FRM-006` Field configuration · `FRM-007` Field reordering · `FRM-008` Form sections · `FRM-009` Field removal · `FRM-010` Field archiving · `FRM-011` Permanent field deletion · `FRM-012` Field validation · `FRM-013` Conditional logic · `FRM-014` Repeating sections · `FRM-015` Formula fields · `FRM-016` Relationship fields · `FRM-017` Form preview · `FRM-018` Form versioning · `FRM-019` Form publishing · `FRM-020` Form permissions.
- **EPIC E — Company Management (`CMP-001`–`CMP-012`):** `CMP-001` Company DB · `CMP-002` Dynamic registration form · `CMP-003` Offline company creation · `CMP-004` Company editing · `CMP-005` Soft deletion · `CMP-006` Duplication · `CMP-007` Archiving/recovery · `CMP-008` Dynamic search · `CMP-009` Custom-field filters · `CMP-010` Attachments · `CMP-011` Categories/statuses · `CMP-012` Company history.
- **EPIC F — Interactive Map (`MAP-001`–`MAP-018`):** `MAP-001` MapLibre integration · `MAP-002` Offline map rendering · `MAP-003` Company markers · `MAP-004` Marker selection popup · `MAP-005` Detail panel · `MAP-006` Mouse-wheel zoom · `MAP-007` Panning · `MAP-008` Zoom controls · `MAP-009` Full-screen · `MAP-010` Coordinate display · `MAP-011` Map rotation · `MAP-012` North arrow · `MAP-013` Scale indicator · `MAP-014` Clustering · `MAP-015` Map layers · `MAP-016` Geographic search · `MAP-017` Map location picker · `MAP-018` Map styles.
- **EPIC G — Map Data Management (`GIO-001`–`GIO-010`):** `GIO-001` Dataset registry · `GIO-002` MBTiles import · `GIO-003` GeoPackage import · `GIO-004` PMTiles support · `GIO-005` GeoTIFF support · `GIO-006` Online map downloads · `GIO-007` Area selection · `GIO-008` Dataset removal · `GIO-009` Dataset coverage/zoom metadata · `GIO-010` Worldwide multi-region management.
- **EPIC H — Import & Export (`IO-001`–`IO-015`):** `IO-001` CSV import · `IO-002` XLSX import · `IO-003` JSON import · `IO-004` GeoJSON import · `IO-005` KML/KMZ import · `IO-006` CSV export · `IO-007` XLSX export · `IO-008` JSON export · `IO-009` GeoJSON export · `IO-010` KML/KMZ export · `IO-011` Field mapping UI · `IO-012` Duplicate detection · `IO-013` Import report · `IO-014` Complete ZIP backup · `IO-015` Safe restore.
- **EPIC I — Offline Synchronization (`SYN-001`–`SYN-015`):** `SYN-001` Local op queue · `SYN-002` Device registration · `SYN-003` Change tracking · `SYN-004` Sync push · `SYN-005` Sync pull · `SYN-006` Auto sync · `SYN-007` Manual Sync Now · `SYN-008` Idempotency · `SYN-009` Conflict detection · `SYN-010` Conflict resolution UI · `SYN-011` Form sync · `SYN-012` Attachment sync · `SYN-013` Sync monitoring · `SYN-014` Interrupted sync recovery · `SYN-015` Tombstone propagation.
- **EPIC J — QA & Deployment (`QA-001`–`QA-012`):** `QA-001` Unit tests · `QA-002` API integration tests · `QA-003` Migration tests · `QA-004` Offline tests · `QA-005` Sync tests · `QA-006` Security tests · `QA-007` Performance tests · `QA-008` Desktop packaging (signed installers) · `QA-009` PWA deployment · `QA-010` Backup recovery tests · `QA-011` Cross-platform tests · `QA-012` User acceptance testing.

*Dependency Sequence:* `A` → `B` → `C`/Data Model → `D` → `E` → `F`/`H`; `G` feeds offline `F`; `I` begins early and finalizes after `D`/`E`/attachments; `J` runs continuously.
*Mandatory Live Governance Artifacts:* Maintain a live **Requirements Traceability Matrix (RTM)** and **Reconciled Field-Type Matrix** (all 60+5 types), packaged in the standard 8-folder developer documentation layout (`01-project-overview/`, `02-requirements/`, `03-architecture/`, `04-database/`, `05-api/`, `06-features/`, `07-development/`, `08-testing/`) alongside all **17 required handover deliverables** (source code, desktop/web apps, backend, schema, migrations, OpenAPI, installers, offline map/backup/install/user/admin/troubleshooting manuals, test results, and RTM).

## 15.2 Pre-Development Decision Register (`DEC-01`–`DEC-24`) & Technical Risks
Before locking final schedule and cost, product owner and developer must sign off on the 24 decision records (recording selected option, rationale, owner, date, and impacts):

| ID | Category | Decision Needed | Resolution Direction / Required Workshop Output |
| :--- | :--- | :--- | :--- |
| **DEC-01** | Product | Release 1 vs. later field-type phasing | Reconcile release phasing across the complete 60+5 catalog without dropping scope |
| **DEC-02** | Product | Single vs. multi-location company model | Confirm parent company + independent mappable `company_locations` model |
| **DEC-03** | Product | Single vs. multiple forms per organization | Confirm form multiplicity and explicit record-to-form relationship |
| **DEC-04** | Product | Supported browsers & minimum OS versions | Define certified desktop OS and PWA browser matrix + test devices |
| **DEC-05** | Product | Launch languages & regional formats | Confirm UI languages and configurable date/number/coordinate formats |
| **DEC-06** | Architecture | Web IndexedDB persistence & quota/eviction | Define PWA storage strategy, quota warnings, and local export safeguards |
| **DEC-07** | Architecture | Desktop SQLite spatial indexing strategy | Choose spatial extension / R-Tree index and verify packaging constraints |
| **DEC-08** | Architecture | Dynamic field storage & search indexing | Confirm hybrid JSON + indexed search policy for custom fields |
| **DEC-09** | Architecture | Attachment size limits, MIME & scan policies | Set per-file/record limits, MIME verification, SHA-256, and AV/quota UX |
| **DEC-10** | Architecture | Offline authentication & session expiry/revocation | Define offline device token TTL, PIN/re-auth, and remote revocation threat model |
| **DEC-11** | Architecture | Data retention, deletion & compliance rules | Define archive retention, export, erasure, and backup expiry rules |
| **DEC-12** | GIS & Maps | Map providers, attribution & offline licensing | Approve providers, attribution display, and offline caching/download rights |
| **DEC-13** | GIS & Maps | Raster/vector profiles & GeoTIFF rendering | Publish compatibility matrix and sample datasets (`MBTiles`/`PMTiles`/`GeoPackage`/`GeoTIFF`) |
| **DEC-14** | GIS & Maps | Address geocoding & offline address dataset | Decide provider, rate limits, and offline gazetteer scope |
| **DEC-15** | GIS & Maps | Current-location GPS support & consent | Confirm OS/browser permission UX and offline behavior |
| **DEC-16** | Sync | Conflict resolution authority & escalation UX | Define roles allowed to merge/resolve and side-by-side comparison UX |
| **DEC-17** | Sync | Offline form version changes & migration | Define compatible version rules and offline publish restrictions |
| **DEC-18** | Sync | Delete-vs-edit & tombstone retention window | Define deterministic remote-delete handling and tombstone retention |
| **DEC-19** | Sync | Unsynchronized data visibility UX | Confirm explicit *"Pending sync"* messaging across views |
| **DEC-20** | Sync | Target scale & concurrent workload assumptions | Specify expected concurrent users, sync batch sizes, and attachment throughput |
| **DEC-21** | Delivery | Map engine sign-off & MVP release boundary | Approve MapLibre GL JS (with 2D fallback) vs. Leaflet and Release 1 boundary |
| **DEC-22** | Delivery | Estimates, team, budget & milestone schedule | Deliver epic-level effort estimates, assumptions, and contingency |
| **DEC-23** | Delivery | Hosting, data residency & operational ownership | Confirm cloud provider/region, uptime targets, monitoring, and backup ownership |
| **DEC-24** | Delivery | Named acceptance & UAT sign-off approvers | Designate project owner, QA approver, and evidence repository |

**Top 7 Technical Risks Requiring Pre-Development Sign-Off:** (1) Offline synchronization/idempotency, (2) Dynamic form schema evolution & formulas, (3) Offline map licensing & storage sizes, (4) Browser IndexedDB quota/eviction behavior, (5) Search indexing across arbitrary custom fields, (6) Cross-platform native SQLite/GIS desktop packaging, and (7) Offline credential/session revocation security.

## 15.3 Phased Implementation Roadmap

### First Development Release – Foundation, Dynamic Forms & Companies
1. Desktop (Tauri) and Web (PWA) infrastructure, FastAPI backend, PostgreSQL+PostGIS, Alembic migrations, and local SQLite/IndexedDB databases.
2. Authentication, organizations, roles, granular/field permissions, and scoped Settings hub.
3. Advanced Dynamic Form Builder (60 core field types + 5 extended elements, sections, validation, conditional logic, formulas, repeating sections, versioning, migration tool).
4. Company registration (Save & Add Another, unsaved guard), multi-location support, search, attachments, and offline persistence.

### Second Development Release – Interactive Mapping & Offline Maps
5. MapLibre GL JS integration (with 2D fallback), company markers, category/status styles, popups, and details sidebar.
6. Map navigation controls (wheel zoom, drag pan, zoom controls, full-screen, coordinates, rotation, scale bar, north arrow, measurement tool).
7. Offline map dataset downloads/imports, storage estimator, layer opacity/ordering/zoom-to-extent, saved views, area multi-selection, clustering, and spatial/geographical search.

### Third Development Release – Data Exchange, Synchronization & Hardening
8. Multi-format Import wizard (with dynamic field mapping) and Export engine + encrypted Full Backup & safe Restore-to-New-Org.
9. Durable offline operation & resumable attachment queues, automatic/manual cursor sync, conflict detection/resolution UI, and audit/notification centers.
10. Multi-user security testing, large-dataset performance verification, code-signed desktop installers, and production deployment.


