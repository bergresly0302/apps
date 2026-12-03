# GeoCorp GIS — Consolidated Master Specification

**Offline-First Company Mapping & Management System**

| Field | Value |
| :--- | :--- |
| **Document title** | GeoCorp GIS — Consolidated Master Specification (organized by section and interface) |
| **Document version** | 1.0 — Consolidated & Reconciled |
| **Consolidation date** | 2026-11-23 |
| **Prepared for** | Project owner, delivery/development team, QA and acceptance reviewers |
| **Project type** | Cross-platform GIS + company management system (`GeoCorp GIS`) |
| **Platforms** | Desktop (Windows, macOS, Linux) and Web (installable PWA) |
| **Operating modes** | Online and fully offline (after map data is installed/downloaded) |
| **User model** | Multi-user, multi-organization, configurable role + field-level permissions |
| **Coordinate reference** | WGS84 / EPSG:4326 (storage); DD / DMS / DDM / UTM (display, configurable) |
| **Status** | Requirements baseline — **not** a statement that the product is complete or independently tested |
| **Change control** | Any change to this document requires the workflow in §F-P13 |

---

## How to read this document

This document replaces the need to read the 33 overlapping source documents. It is organized in **seven parts**, and every screen in Part E is specified as an **interface** — purpose, layout, control inventory, permission, offline behaviour and states.

| Part | Title | Answers the question |
| :--- | :--- | :--- |
| **Part A** | Product, scope and success criteria | *What are we building, for whom, and what is explicitly excluded?* |
| **Part B** | Architecture and technical baseline | *What is the technical shape of the system?* |
| **Part C** | Data model, API and validation contracts | *What are the data structures, endpoints and error contracts?* |
| **Part D** | Functional requirements (features F-01 … F-60) | *What must the system do?* |
| **Part E** | Interface specification (screens E-0 … E-28) | *What does each screen contain and what does every control do?* |
| **Part F** | Quality, acceptance and delivery | *How is "done" proven, and in what order is it built?* |
| **Part G** | Appendices (catalogues, provenance, reconciliation) | *What are the exact catalogues, and how were conflicts resolved?* |

### Interpretation rules

1. **Requirements ≠ status.** Nothing in this document asserts that a capability is built. Reported implementation status is quarantined in §F-P05 and is labelled as *reported*, never as accepted.
2. **No silent scope reduction.** A requirement is not removed because it is unimplemented. Any scope change requires written approval and an entry in the Decision Register (§F-P09).
3. **Reconciled, not averaged.** Where the sources disagreed, this document selects one normative statement and records the conflict and its resolution in **Appendix G-6 (Reconciliation Register)**. Unresolved items are left explicitly open with a `DEC-xx` reference.
4. **Interface rules are normative.** A control listed in Part E for a screen is required on that screen. Controls are permission-aware and functional — there are no decorative or dead controls (§D-51.6, §E-22).
5. **"Where supported" is a defect risk, not an escape hatch.** Phrases such as "where supported" or "where licensing permits" are used only where the constraint is genuinely external (map licensing, platform capability). In every such case the fallback behaviour is specified and must be user-visible rather than silent.

### Abbreviations used in source references

| Code | Source document (as uploaded) |
| :--- | :--- |
| **SRS** | `Offline_Company_Mapping_Specifications(2).md` — v4.0 Unabridged Single Consolidated Master Specification |
| **SRS3.5** | `Offline_Company_Mapping_Specifications.md` — v3.5 (superseded by SRS) |
| **MS** | `GEOCORP_GIS_COMPLETE_MASTER_SPECIFICATION_UPDATED.md` — Parts I–VI (the fullest consolidated master) |
| **IC** | `INTERFACE_BUTTONS_AND_INPUT_CONTROLS.md` — global button & input inventory |
| **SCR** | Screen-by-screen interface annex (`PART 4`/`PART 5` of MS; identical to `111111(1).md`, `111111 - Copy(1).md`) |
| **ASB** | As-built reported baseline: `15_FULL_SPECIFICATION.md`, `DEVELOPER_REPORTED_BASELINE.md`, `BASELINE_AND_VERIFICATION_STATUS.md` |
| **PB** | `PROJECT_BRIEF.md` |
| **FC** | `FEATURE_CATALOGUE.md` (modules M01–M12) |
| **EP** | `EPICS_AND_TICKETS.md` (EPIC A–J, 129 tickets) |
| **AP** | `ACCEPTANCE_AND_TEST_PLAN.md` |
| **DECREG** | `DECISION_REGISTER_SUMMARY.md` (DEC-01 … DEC-24) |
| **OD** | `OPEN_DECISIONS.md` |
| **ARC** | `ARCHITECTURE_BASELINE.md` |
| **CSRS** | `CONSOLIDATED_SRS.md` |

---

## Source corpus: what was consolidated

Four uploaded files contained **33 documents** (the 27-document compilation, an 8-document subset of it, and the two versions of the consolidated SRS). The corpus is heavily redundant: the same requirements appear in up to six documents, and two documents are byte-identical copies of others.

### Authority tiers

The sources did not agree, and several of them disagree with themselves across versions. This document applies the following **normative hierarchy**, which is the single most important organizational decision in this consolidation:

| Tier | Treatment | Documents |
| :--- | :--- | :--- |
| **T1 — Normative requirements** | Governs scope and behaviour. Where T1 conflicts with anything lower, T1 wins unless Appendix G-6 records a reasoned override. | SRS (v4.0), MS Parts I–VI |
| **T2 — Normative interface** | Governs control inventory and screen composition. | IC, SCR |
| **T3 — Informative status** | Records what a developer *claims* was built. Never used to define scope or to prove completion. | ASB |
| **T4 — Planning artefacts** | Governs process (backlog, modules, decisions, acceptance). Adopted as-is. | PB, FC, EP, AP, DECREG, OD, ARC, CSRS |
| **T5 — Superseded / historical** | Retained for provenance only. Every requirement unique to T5 was checked and, where still valid, folded into Part D with a T5 citation. | `11.md`, `README 1(1).md`, `README2.md`, `11(1).md`, `11-2.md`, `111111(1).md`, `111111 - Copy(1).md`, `d.md`, `GEOCORP - Copy.md`, `GEOCORP_GIS_COMPLETE_MASTER_SPECIFICATION.md`, SRS3.5 |

### Document inventory and disposition

| # | Document | Lines | Role | Disposition in this consolidation |
| :-: | :--- | --: | :--- | :--- |
| 1 | `Offline_Company_Mapping_Specifications(2).md` | 1,378 | SRS v4.0 — latest consolidated requirements | **T1 primary.** Parts D, C, F, G. |
| 2 | `Offline_Company_Mapping_Specifications.md` | 1,272 | SRS v3.5 | T5. Superseded; unique content (fewer permissions, thinner DB tables) not carried forward. |
| 3 | `GEOCORP_GIS_COMPLETE_MASTER_SPECIFICATION_UPDATED.md` | 11,899 | MS — master + 6 source annexes | **T1.** Parts A, B, C, D, E, F. |
| 4 | `GEOCORP_GIS_COMPLETE_MASTER_SPECIFICATION.md` | 6,052 | Earlier MS (Parts I + 2) | T5 — strict subset of #3. |
| 5 | `GEOCORP - Copy.md` | 4,695 | Earlier MS, flattened formatting | T5 — subset of #3, tab-mangled. |
| 6 | `MASTER_SPECIFICATION.md` | 1,018 | Product requirements (§0–§24) | T1 content, absorbed as sections 1–24 of #3. |
| 7 | `INTERFACE_BUTTONS_AND_INPUT_CONTROLS.md` | 3,618 | Global control inventory (§1–§17) | **T2.** Part E control tables. |
| 8 | `11(1).md` | 3,466 | Long control inventory + field catalogue | T5/T2 — mostly duplicates #7; field catalogue folded into G-01. |
| 9 | `11-2.md` | 672 | Short control inventory | T5 — subset of #7. |
| 10 | `111111(1).md` | 677 | Interface + functional overview (§1–§16) | T2 — screen list folded into Part E. |
| 11 | `111111 - Copy(1).md` | 474 | Screen inventory + app-wide requirements | T5 — subset of #10/#12. |
| 12 | `15_FULL_SPECIFICATION.md` | 2,472 | As-built spec with IMPLEMENTED/PARTIAL/PLANNED labels | **T3.** §F-P05 defect list; Part E "as-built" notes. |
| 13 | `DEVELOPER_REPORTED_BASELINE.md` (= `GEOCORP_GIS_COMPLETE_SPECIFICATION(2).md`, `…SPECIFICATION.md`, byte-identical) | 209 | Developer claim set, dated 2026-11-20 | **T3.** §F-P05. |
| 14 | `BASELINE_AND_VERIFICATION_STATUS.md` | 34 | Scope vs status summary | T3 — consistent with #12/#13. |
| 15 | `ARCHITECTURE_BASELINE.md` | 94 | Proposed stack + architecture gates | T4 — Part B. |
| 16 | `FEATURE_CATALOGUE.md` | 74 | Modules M01–M12 | T4 — §F-P06. |
| 17 | `EPICS_AND_TICKETS.md` | 190 | EPIC A–J, 129 tickets | T4 — §F-P07 (SRS §15.1 wording governs IDs). |
| 18 | `ACCEPTANCE_AND_TEST_PLAN.md` | 127 | DoD, AT-01…09, performance conditions | T4 — Part F. |
| 19 | `DECISION_REGISTER_SUMMARY.md` | 38 | DEC-01…24 summary | T4 — §F-P09 (expanded from SRS §15.2). |
| 20 | `OPEN_DECISIONS.md` | 72 | Decisions + risks, thematic groups A–E | T4 — merged into §F-P09/§F-P10. |
| 21 | `CONSOLIDATED_SRS.md` | 243 | Condensed SRS | T4 — cross-checked; no unique requirement. |
| 22 | `PROJECT_BRIEF.md` | 63 | Vision, scope, exclusions | T4 — Part A. |
| 23 | `README 1(1).md` | 3,849 | Large earlier requirements + technical SRS | T5 — richest early source; its unique content (e.g. 42.6977/23.3219 default centre) verified into Part E. |
| 24 | `README2.md` | 886 | Earlier SRS (§1–§20) | T5 — superseded. |
| 25 | `README.md` | 42 | Handoff navigation | T5 — process only. |
| 26 | `README-2.md` | 60 | Package index + reconciliation rules | **T4** — its reconciliation rules are adopted verbatim in Appendix G-6. |
| 27 | `SOURCE_REGISTER.md` | 34 | Provenance of each original file | T4 — Appendix G-5. |
| 28 | `d.md` | 217 | Condensed build spec (schema, RBAC, API, screens) | T5 — used to sanity-check Part C. |
| 29 | `11.md` (in both compilations) | 3,431 | Early feature SRS (Features 1–12) | T5 — its 12 features are the origin of F-21…F-29, F-47 and F-48; all retained and reconciled. |
| 30 | `CONSOLIDATED_SRS.md` (8-doc subset) | — | duplicate of #21 | — |
| 31 | `README-2.md` (8-doc subset) | — | duplicate of #26 | — |
| 32 | `d.md` (8-doc subset) | — | duplicate of #28 | — |
| 33 | `GEOCORP…_UPDATED.md` (8-doc subset) | — | duplicate of #3 | — |

**Net effect:** 33 documents → **one** specification, with 12 genuinely distinct normative/planning sources and 21 superseded or duplicated ones.

---

## Contents

- **Part A — Product, scope and success criteria**
  - A-1 Vision and purpose · A-2 Users and roles served · A-3 Objectives · A-4 Scope boundaries · A-5 Operating modes · A-6 Definition of a successful application · A-7 Release boundary
- **Part B — Architecture and technical baseline**
  - B-1 Technology baseline · B-2 System architecture (5 layers) · B-3 Client architecture · B-4 Architectural principles · B-5 The 15 non-negotiable technical rules · B-6 Environments & configuration · B-7 Performance & reliability targets · B-8 Security & data protection · B-9 Accessibility & responsiveness · B-10 Deployment & packaging · B-11 Architecture gates
- **Part C — Data model, API and validation contracts**
  - C-1 Entity overview · C-2 Core tables · C-3 Hybrid dynamic-field storage · C-4 Form version compatibility · C-5 Migration plan · C-6 API conventions · C-7 Endpoint catalogue · C-8 Error contract · C-9 Validation & transaction rules
- **Part D — Functional requirements** (60 requirements, F-01 … F-60)
  - D-I Identity, tenancy & access (F-01…F-04) · D-II Dynamic form builder (F-05…F-13) · D-III Company management (F-14…F-20) · D-IV Interactive map (F-21…F-36) · D-V Offline map data (F-37…F-40) · D-VI Offline & synchronization (F-41…F-46) · D-VII Import/export & geocoding (F-47…F-50) · D-VIII Settings, dashboard & operations (F-51…F-57) · D-IX Cross-cutting requirements (F-58…F-60)
- **Part E — Interface specification** (22 screens, each with controls, permissions, offline behaviour and states)
  - E-0 Application shell and navigation (sidebar, header, drawer, overlays, shortcuts)
  - E-1 Sign in · E-2 Dashboard · E-3 Interactive Map · E-4 Company details · E-5 Companies list · E-6 Company form
  - E-7 Categories & statuses · E-8 Forms · E-9 Form Builder · E-10 Map data / offline maps · E-11 Import / export
  - E-12 Synchronization centre · E-13 Users & permissions · E-14 Organizations · E-15 Backup & restore
  - E-16 Audit history · E-17 Archive / recycle bin · E-18 Notifications · E-19 Help · E-20 Profile · E-21 Settings · E-22 Control standards
  - E-23 Permission matrix · E-24 Selection/deletion rules · E-25 Keyboard shortcuts · E-26 Responsive rules · E-27 States · E-28 Interface acceptance checklist
- **Part F — Quality, acceptance and delivery** (sections F-P01 … F-P13)
  - F-P01 Definition of Done · F-P02 Test groups · F-P03 Acceptance scenarios AT-01…09 · F-P04 27-point checklist · F-P05 Evidence standard
  - F-P06 Reported status and known gaps · F-P07 Modules M01–M12 · F-P08 Backlog EPIC A–J · F-P09 Roadmap · F-P10 Decision register DEC-01…24
  - F-P11 Risk register · F-P12 Deliverables · F-P13 Change control
- **Part G — Appendices**
  - G-0 Catalogue summary · G-1 Field type catalogue (60 + 5) · G-2 Permission codes & roles · G-3 Error codes · G-4 Glossary
  - G-5 Provenance map · G-6 Reconciliation register (R-01…R-20) · G-7 Open items and integrity notes

---
---

# PART A — PRODUCT, SCOPE AND SUCCESS CRITERIA

## A-1 Vision and purpose

GeoCorp GIS is a multi-organization, offline-first geographic information and company management system. It combines an interactive world map, company and location records, organization-designed registration forms, photographs and documents, organizational administration, granular permissions, data import/export, offline map datasets, and controlled synchronization between devices and a central server.

The application must deliver the map *navigation* experience users expect from a consumer mapping product (wheel zoom, drag pan, rotation, scale, north arrow, coordinates, full-screen, measurement), applied to *managed business records* whose fields the organization defines itself.

## A-2 Users the system serves

| User | Primary need | Typical surface |
| :--- | :--- | :--- |
| Field / data-entry staff | Register and update companies on site, often with no connectivity | Company form, map picker, attachments |
| Analyst / manager | See coverage, distribution and gaps; filter and export | Dashboard, Companies list, Map |
| Form manager (non-admin) | Design and publish the registration form without IT involvement | Form Builder |
| Organization administrator | Users, roles, taxonomy, settings, backups | Users, Settings, Backup |
| Auditor | Read-only evidence of who changed what | Audit History |
| Map/data manager | Install and govern offline map datasets and licensing | Map Data / Offline Maps |

## A-3 Objectives

1. Display geographical maps with **no internet connection**, for installed coverage.
2. Add, edit, duplicate, archive, restore, delete and manage company records — offline.
3. Define **completely customizable** company forms through a dynamic form builder requiring no code, SQL or redeployment.
4. Display companies as interactive, category-styled, clustered map markers with rich popups and full detail panels.
5. Store detailed information, photographs, signatures and documents per company and per location.
6. Provide a complete set of map navigation and visualization tools.
7. Import and export geographical and tabular datasets in multiple formats.
8. Preserve all data locally and synchronize reliably across users and devices when connectivity returns.
9. Isolate organizations and enforce permissions **on the server**, not merely in the interface.

## A-4 Scope boundaries

### In scope
Multi-organization tenancy; configurable dynamic forms; company records with multiple locations; attachments; interactive map with full control set; offline map dataset management; offline-first operation with conflict-aware sync; six import/export formats plus ZIP backup/restore; archive/recycle bin; audit history; notifications; granular permissions; desktop + PWA clients; full administration.

### Out of scope unless separately approved
Per SRS §1.2.1, these are **excluded** absent an approved change request:

| Excluded | Rationale |
| :--- | :--- |
| Full CRM sales pipelines | Adjacent product domain |
| Invoicing / accounting | Adjacent product domain |
| Route optimization / turn-by-turn navigation | Different engine class |
| Marketing automation | Adjacent product domain |
| Third-party ERP integrations | Unbounded integration surface |

Adjacent capabilities that are **in scope** by contrast: spatial queries (radius/bbox/polygon/administrative area), distance and area **measurement** (not routing), "Get Directions" as an **outbound link** to an external provider where available, and audit/export of data (not BI analytics).

## A-5 Operating modes

| Mode | Client | Local store | Capabilities |
| :--- | :--- | :--- | :--- |
| Online | Desktop or PWA | SQLite / IndexedDB + server | Everything |
| Offline (desktop) | Tauri shell | SQLite + local attachments + local map packs | All company, form-*use*, map, import/export, backup operations; queued sync |
| Offline (PWA) | Browser / installed PWA | IndexedDB + Cache Storage + local map packs | As above, subject to browser quota; storage warnings mandatory |
| First run, never synced | Either | Empty | Onboarding/empty states only; must not imply data exists |

**Honesty rule (normative):** offline availability never means worldwide. The product must display which regions and zoom levels are actually installed, must never imply that all worldwide basemaps are stored locally, and must never claim "saved to server" for an operation that is only queued locally.

## A-6 Definition of a successful application

The application is functionally complete when a user can, **with the network disconnected**:

1. Open the application.
2. View an available offline geographical map.
3. Add a company using a form whose fields the organization defines.
4. Assign coordinates by clicking the map or entering them manually.
5. Attach photographs and documents.
6. See the company appear as a marker immediately.
7. Click the marker and read the complete record.
8. Navigate using every documented map control.
9. Rotate the map and still identify north.
10. Import an existing dataset and export data in the supported formats.
11. Restart the application without losing anything.
12. Reconnect and synchronize without silent data loss — and resolve a genuine conflict deliberately.

Items 1–12 are elaborated into executable scenarios in §F-P03.

## A-7 Release boundary

Three releases are planned (§F-P08). **Release 1 does not need to ship all 60+5 field types or all five offline map formats**, but the phasing decision (`DEC-01`, `DEC-21`) must be recorded *before* development is priced, and nothing may be dropped from the target catalogue. The target product is the whole of Parts D and E.

---
---

# PART B — ARCHITECTURE AND TECHNICAL BASELINE

## B-1 Technology baseline

This is the **finalized baseline** (SRS §1.3), with the map-engine caveat from Appendix G-6 R-01.

| Component / area | Baseline decision | Note |
| :--- | :--- | :--- |
| Frontend UI | React + TypeScript (Vite), Tailwind CSS | Shared component library mandatory (§E-22.2) |
| Desktop framework | Tauri (Windows, macOS, Linux) | Shell only; shares the web UI |
| Web application | Progressive Web App (installable, Service Worker) | Persistent storage + quota handling required |
| Map engine | **Capability-defined**; Leaflet 1.9 + markercluster is the certified Release-1 engine; MapLibre GL JS permitted with sign-off | See R-01. Runtime WebGL probe + graceful fallback is mandatory (F-39.2) |
| Local desktop DB | SQLite with spatial indexing (R-Tree) | `DEC-07` |
| Local web DB | IndexedDB with persistent-storage request | `DEC-06` |
| Central DB | PostgreSQL + PostGIS | Production only; SQLite is a dev substitute, never the target |
| Backend API | Python + FastAPI, versioned under `/api/v1` | OpenAPI published |
| Offline map storage | MBTiles, PMTiles, GeoPackage, GeoJSON, KML/KMZ (overlay), GeoTIFF | Release-1 must start with MBTiles + PMTiles |
| Data exchange | CSV, XLSX, JSON, GeoJSON, KML, KMZ, ZIP | |
| Image & file storage | Local files (client) + object storage (central) | Never base64 inside record JSON |
| Synchronization | REST + cursor-based engine, automatic and manual | Idempotent; conflict-aware |
| Authentication | Token/session auth with offline device sessions | `DEC-10` |
| Data validation | JSON Schema + shared validation engine (client + server) | Identical rules both sides |
| Coordinate reference | WGS84 / EPSG:4326 storage; DD/DMS/DDM/UTM display | Never store display projections |
| Form configuration | Organization-specific, permission-assigned, dynamic | Non-admin delegation required (F-13) |
| Map coverage | Worldwide coordinates; coverage = installed datasets | Coverage UI mandatory |
| Backup | Local and central, encrypted/protected | Restore-to-new-org default |

## B-2 System architecture — five layers

1. **User Interface** — Company forms · Interactive Map · Search · Settings · Import/Export · Synchronization · Dashboard · Admin.
2. **Application Services** — Company management · Dynamic forms · Validation · Permissions · GIS operations · Import/export engine · Sync engine.
3. **Data Synchronization Layer** — Offline queue · Conflict detection/resolution · Upload · Download · Version tracking · Attachment transfer queue.
4. **Storage Layers**
   - **4A Local:** SQLite (desktop) / IndexedDB (web) · offline map files · local attachments · durable operation queue.
   - **4B Central:** PostgreSQL + PostGIS · object storage · users & organizations · shared data · audit logs.
5. **External Data Sources** — Downloaded map regions · imported GeoPackages · MBTiles · PMTiles · CSV · Excel · GeoJSON · KML/KMZ.

**Trust boundary (normative):** the backend is the authoritative source of truth for central data and permissions. Client-side permission checks exist for usability only and must never be the security control (§B-4 item 6).

## B-3 Client architecture

### B-3.1 Desktop (Tauri)
Installs natively; works fully offline after setup; stores data in SQLite and map data/attachments on disk; supports automatic and manual sync; has controlled native file/directory access (needed for large dataset import).

### B-3.2 Web (PWA)
Runs in modern browsers; installable with cached app shell; stores records and pending operations in IndexedDB using cached/local map datasets; requests persistent storage and **warns before** quota exhaustion threatens data (`DEC-06`).

### B-3.3 Shared business logic
Desktop and web clients must share **identical** field definitions, validation rules, company data model, permissions, import/export specification and sync protocol. A behaviour that differs between clients is a defect unless it is a documented platform limitation.

### B-3.4 Multi-user reality
Users on separate offline copies do not see each other's changes until synchronized through the server. The UI must make this explicit (pending state on every affected record, F-46).

## B-4 Architectural principles

1. **Offline-first writes** — save locally first, then enqueue.
2. **Stable identifiers** — UUIDs for organizations, companies, forms, fields, attachments, operations and devices.
3. **Configuration over schema** — a new field never requires a physical column, SQL change or redeploy.
4. **Immutable published versions** — a published form version is never edited in place.
5. **Tenant isolation** — every organization-owned row and every query carries `organization_id`.
6. **Server-side authorization** — every endpoint independently authorizes; hiding a button is not security.
7. **Idempotent synchronization** — retries never duplicate records or attachments.
8. **Data integrity** — transactions, validation, checksums, recoverable imports/restores/migrations.
9. **Auditability** — every consequential action is attributable to user + device + time.
10. **Maintainability** — documented env vars, migrations, builds, deployment, backup, restore, upgrade.

## B-5 The fifteen non-negotiable technical rules

These are hard constraints (SRS §13.3). A design that violates one is rejected regardless of convenience.

| # | Rule |
| :-: | :--- |
| 1 | Company fields must be dynamically configurable. |
| 2 | The company form must never be hardcoded. |
| 3 | Form definitions must be stored separately from company records. |
| 4 | Fields must have stable unique identifiers (UUIDs). |
| 5 | Removing a field must not silently destroy existing company information. |
| 6 | All company records must have stable UUIDs. |
| 7 | Coordinates must be stored in WGS84, independent of display projection. |
| 8 | The local database must work without an internet connection. |
| 9 | Offline changes must be queued atomically for synchronization. |
| 10 | Synchronization must be idempotent and must prevent duplicate operations. |
| 11 | Concurrent changes must be detected and resolved safely. |
| 12 | Desktop and web clients must share the same business rules. |
| 13 | All import and export operations must support dynamic company fields. |
| 14 | Map datasets must be independent of company records. |
| 15 | All essential company information and attachments must survive application restart. |

**Three additional safeguards (non-negotiable, SRS §28.3):** never depend on physical SQL columns for user-defined fields; never permanently delete historical data merely because a field was removed from an active form; never treat offline sync as a blind database upload or silent last-write-wins overwrite.

## B-6 Environments and configuration

- Separate, documented **development**, **test/staging** and **production** configurations.
- Secrets never committed; a sample environment file with placeholders only.
- Configurable: API URL, database, object storage, auth secrets, allowed origins, logging level, upload limits, sync behaviour, backup location, map-data storage path, tile proxy cache limits.
- Production must not expose demo credentials; any demo accounts are disabled or replaced before release.

## B-7 Performance and reliability targets

Targets are acceptance-relevant and must be measured on **documented reference hardware with realistic datasets** (§F-P03).

| Requirement | Target |
| :--- | :--- |
| Application startup | < 5 s on supported hardware |
| Initial map render | < 3 s for a normal installed dataset |
| Local company search | < 500 ms for the agreed test dataset |
| Record save | < 1 s for an ordinary record (excluding large file transfer) |
| Map interaction | ~60 FPS on supported hardware, where feasible |
| Markers | 10,000+ companies with clustering |
| Local database | 100,000+ company records, documented performance |
| Offline operation | Zero server dependency for core local functions |
| Data integrity | Zero silent data loss; automatic sync retry on reconnect |
| Large operations | Imports, exports, syncs and backups must not block the UI; progress + cancel where safe |

Additional conditions: images load asynchronously; the app must not hold all records and full-resolution photographs in memory at once; pagination or virtualization on lists.

## B-8 Security and data protection

- Secure password hashing (bcrypt-class), session/token renewal, brute-force/rate limiting, optional MFA, HTTPS everywhere.
- Optional local DB, attachment and backup encryption.
- **Organization isolation enforced server-side**; cross-tenant reads/writes denied and audited.
- Complete audit logging of privileged actions and record changes; never log secrets or unnecessary personal data.
- Attachment access is permission-checked and not reachable by guessing a URL (§D-III, F-18).
- Upload safety: extension + MIME sniffing + size + checksum + malware strategy; filenames sanitized (basename + UUID prefix); no path traversal on archive extraction.
- Restore safety: reject traversal, unsafe names, unexpected executables; verify checksums; preview before execution (F-50).
- Offline session policy (`DEC-10`): cached data must never bypass authorization policy.

## B-9 Accessibility and responsiveness

Keyboard navigation for forms, menus, dialogs and key map/list actions; visible focus indicators; accessible names and labels on every control; validation messages that are announced and specific; never use colour alone to convey state; reasonable contrast; scalable text; resizable panels. Responsive breakpoints and mobile behaviours are specified per screen in Part E and summarized in §E-27.

## B-10 Deployment and packaging

- **Web:** HTTPS-hosted static build + Service Worker caching; documented cache versioning and obsolete-cache removal.
- **Desktop:** code-signed installers — Windows (`.msi`/`.exe`), macOS (`.dmg`), Linux (`.AppImage`/`.deb`); the installed app must launch and work without a dev server or internet.
- **Backend:** automated migrations, automated DB backups *with tested restoration*, structured logging with correlation IDs, error monitoring, health checks, storage and sync monitoring.
- Staging must be able to restore a production backup before release sign-off.

## B-11 Architecture gates (must be signed off before implementation)

Before implementation is locked, the developer presents and obtains sign-off on (SRS §1.2.2):

1. Context and component diagrams + ERD + migration strategy.
2. Form versioning, field migration, conditional/formula engine design.
3. Synchronization protocol, attachment queue and conflict state machine.
4. Offline map licensing/provider matrix and local storage/quota policy.
5. Authentication, threat model, organization isolation and offline session policy.
6. Complete OpenAPI contract, deployment topology, monitoring and backup/restore plan.

---

# PART C — DATA MODEL, API AND VALIDATION CONTRACTS

## C-1 Entity relationships

- **Organizations** contain **Organization Members** (→ **Users**), **Roles** (→ **Role Permissions**), **User Roles**, **Forms**, **Companies**, **Company Categories**, **Company Statuses** and **Map Datasets**.
- **Forms** have immutable **Form Versions**, which define **Form Sections**, **Form Fields** (→ **Field Options**, **Field Rules**, **Field Dependencies**).
- **Companies** reference a `form_version_id` and store **Company Field Values**, **Company Repeating Values**, **Company Locations** and **Attachments**.
- **Devices** record **Sync Operations**, **Sync Checkpoints**, **Record Versions**, **Conflict Records** and **Audit Logs**.
- **Saved Filters**, **Notifications**, **Import/Export Jobs**, **Backup/Restore Jobs** hang off the organization.

All business entities carry stable UUID (String(36)) primary keys, tenant isolation via `organization_id`, and UTC timestamps.

## C-2 Core tables

### C-2.1 Organization and user tables

| Table | Columns and key constraints |
| :--- | :--- |
| `organizations` | `id (PK)`, `name`, `slug (UNIQUE)`, `description`, `settings_json (JSON)`, `created_at` |
| `users` | `id (PK)`, `email (UNIQUE, indexed)`, `name`, `password_hash (bcrypt)`, `is_active (bool)`, `status`, `created_at` |
| `organization_members` | `id (PK)`, `organization_id (FK, idx)`, `user_id (FK, idx)`, `role_id (FK, nullable)`, `status`, `created_at` |
| `roles` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `permissions_json (JSON array)` |
| `permissions` | `id (PK)`, `code (UNIQUE)`, `description` |
| `role_permissions` | `role_id (FK)`, `permission_id (FK)` |
| `user_roles` | `user_id (FK)`, `role_id (FK)`, `organization_id (FK)` |
| `user_permission_overrides` | `user_id (FK)`, `permission_id (FK)`, `organization_id (FK)`, `allowed (bool)` |
| `devices` | `id (PK)`, `user_id (FK, nullable)`, `organization_id (FK, idx)`, `device_name`, `platform`, `last_seen_at` |

### C-2.2 Form tables

| Table | Columns and key constraints |
| :--- | :--- |
| `forms` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `status (draft\|published\|archived)`, `active_version (int)`, `draft_schema_json (JSON)`, `created_at`, `updated_at` |
| `form_versions` | `id (PK)`, `form_id (FK, idx)`, `organization_id (FK, idx)`, `version (int)`, `schema_json (JSON, immutable)`, `published_by`, `published_at` · **UNIQUE `(form_id, version)`** |
| `form_sections` | `id (PK)`, `form_version_id (FK, idx)`, `name`, `position (int)` |
| `form_fields` | `id (PK)`, `form_version_id (FK, idx)`, `section_id (FK, nullable)`, `field_key`, `label`, `field_type`, `config_json (JSON)`, `position (int)`, `is_required`, `is_archived` · UNIQUE `(form_version_id, field_key)` |
| `field_options` | `id (PK)`, `field_id (FK)`, `value`, `label`, `position (int)` |
| `field_rules` | `id (PK)`, `form_version_id (FK)`, `rule_type`, `expression_json (JSON)` |
| `field_dependencies` | `id (PK)`, `source_field_id (FK)`, `dependent_field_id (FK)`, `dependency_type` |

### C-2.3 Company tables

| Table | Columns and key constraints |
| :--- | :--- |
| `companies` | `id (PK)`, `organization_id (FK, idx)`, `form_id (FK, nullable)`, `form_version (int, nullable)`, `name`, `category`, `status`, `registration_number`, `establishment_date`, `contact_person`, `telephone`, `email`, `website`, `address`, `city`, `region`, `postal_code`, `country`, `description`, `latitude (float)`, `longitude (float)`, `location (PostGIS Point)`, `area_geometry (PostGIS Polygon)`, `custom_fields_json (JSON)`, `version (int)`, `is_archived (bool)`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` |
| `company_locations` | `id (PK)`, `company_id (FK, idx)`, `label`, `latitude`, `longitude`, `location (PostGIS)`, `address`, `is_primary`, `accuracy`, `source` |
| `company_field_values` | `id (PK)`, `company_id (FK, idx)`, `field_id (FK, idx)`, `value_json (JSON)`, `updated_at` · UNIQUE `(company_id, field_id)` |
| `company_repeating_values` | `id (PK)`, `company_id (FK, idx)`, `section_id (FK)`, `row_id`, `values_json (JSON)` |
| `attachments` | `id (PK)`, `organization_id (FK, idx)`, `company_id (FK, nullable, idx)`, `filename`, `content_type`, `size_bytes`, `storage_path`, `checksum (SHA-256)`, `created_at` |
| `company_categories` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `color`, `icon`, `position (int)`, `is_archived (bool)`, `style_config (JSON)` |
| `company_statuses` | `id (PK)`, `organization_id (FK, idx)`, `name`, `description`, `color`, `position (int)`, `is_archived (bool)` |

**Projection note:** `companies.name` is an indexed convenience projection derived from the configured primary name field. Category/status renames propagate transactionally across matching tenant rows.

### C-2.4 Map tables

| Table | Columns and key constraints |
| :--- | :--- |
| `map_datasets` | `id (PK)`, `organization_id (FK, idx)`, `name`, `format (geojson\|mbtiles\|pmtiles\|gpkg\|geotiff)`, `size_bytes`, `is_active`, `storage_path`, `geojson_data (JSON)`, `coverage (bounds/zoom)`, `license_meta (JSON)` |
| `map_layers` | `id (PK)`, `dataset_id (FK)`, `name`, `layer_type`, `z_order`, `opacity`, `style_json` |
| `user_map_preferences` | `id (PK)`, `user_id (FK)`, `organization_id (FK)`, `settings_json` |

### C-2.5 Synchronization, productivity and audit tables

| Table | Columns and key constraints |
| :--- | :--- |
| `sync_operations` | `operation_id (PK, idempotency key)`, `organization_id (FK, idx)`, `device_id`, `entity_type`, `entity_id`, `op_type (create\|update\|delete)`, `payload_json`, `base_version`, `status (pending\|applied\|conflict\|failed)`, `created_at` |
| `sync_checkpoints` | `id (PK)`, `device_id`, `organization_id (FK)`, `cursor`, `updated_at` |
| `record_versions` | `id (PK)`, `organization_id (FK, idx)`, `entity_type`, `entity_id`, `version`, `device_id`, `snapshot_json`, `created_at` |
| `conflict_records` | `id (PK)`, `organization_id (FK, idx)`, `company_id (loose ref)`, `field_key`, `local_value (JSON)`, `server_value (JSON)`, `local_version`, `server_version`, `status (open\|resolved)`, `resolved_by`, `resolved_at` |
| `saved_filters` | `id (PK)`, `organization_id (FK, idx)`, `name`, `screen (companies\|map)`, `filters_json (JSON)`, `scope (personal\|organization)`, `created_by`, `created_at` |
| `notifications` | `id (PK)`, `organization_id (FK, idx)`, `user_id (FK, idx, nullable)`, `kind`, `title`, `body`, `is_read`, `created_at` |
| `audit_logs` | `id (PK, append-only)`, `organization_id (FK, idx)`, `user_id (nullable)`, `user_email`, `action`, `entity_type`, `entity_id`, `details_json`, `created_at` |
| `import_export_jobs` | `id (PK)`, `organization_id`, `direction (import\|export)`, `format`, `status`, `counts_json`, `report_path`, `created_by`, `created_at` |
| `backup_jobs` / `restore_jobs` | `id (PK)`, `organization_id`, `status`, `manifest_json`, `size_bytes`, `report_path`, `created_by`, `created_at` |

**Local client stores:** Desktop SQLite mirrors the above with R-Tree spatial indexes. Web IndexedDB (`geocorp`, v1) stores at minimum `companies`, `forms`, `sync_queue`, `tiles`, `meta` (device id, checkpoints).

## C-3 Hybrid dynamic-field storage

Stable system attributes (UUIDs, org ownership, coordinates, PostGIS geometry, timestamps, version, archive state) use **dedicated columns**. User-defined values are stored as typed JSON keyed by the **stable field UUID**.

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
    "field-006": { "latitude": 42.6977, "longitude": 23.3219 }
  }
}
```

**Storage rules**
1. Keys are field **UUIDs**, never display labels.
2. Values are validated against the declared field type before write.
3. Dates and timestamps normalized to UTC; display formatting is a client concern.
4. Currency and decimals stored decimal-safely (never binary float for money).
5. Passwords are hashed/encrypted and excluded from export by policy.
6. Binary media, signatures and documents are stored externally by attachment ID — never inline.
7. Spatial points and polygons stored in WGS84 with PostGIS/R-Tree indexes.
8. `field_key` and `label` are separate from the immutable field UUID; renaming either never breaks stored data.

## C-4 Form version compatibility

- Existing records stay bound to their creation `form_version_id`; new records use the latest published version.
- Archived fields remain **readable** in historical records.
- Newly added **required** fields must never invalidate existing records.
- Bulk migration is explicit, previewed, validated, rollback-protected and reported (F-12.2).

## C-5 Migration plan

Version-controlled via **Alembic** (PostgreSQL) plus an equivalent SQLite migration runner.

| Migration | Description |
| :-: | :--- |
| 001 | Create organizations and users |
| 002 | Create roles and permissions |
| 003 | Create organization membership |
| 004 | Create forms and form versions |
| 005 | Create form sections and fields |
| 006 | Create field options and conditional rules |
| 007 | Create companies and dynamic values |
| 008 | Create repeating-section storage |
| 009 | Create attachments and file metadata |
| 010 | Enable PostGIS and create spatial indexes |
| 011 | Create map datasets and layers |
| 012 | Create devices and synchronization tables |
| 013 | Create record versions and conflict management |
| 014 | Create audit history |
| 015 | Create full-text and custom-field search indexes |

**Example (migration 005 — dynamic field storage):**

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

**Migration requirements:** unique version; reversible where practical; validates existing data first; no destructive change without migration; transactional; tested on **both** PostgreSQL and SQLite; documented rollback; **expand-and-contract** so older offline clients stay compatible during rollout.

## C-6 API conventions

- Base path `/api/v1` (+ untagged `/` and `/health` probes). OpenAPI at `/docs` and `/openapi.json`.
- **Authentication** accepted via `Authorization: Bearer <token>`, `X-Auth-Token`, `?token=` (for `<img>`/download links) or `geocorp_sid` HttpOnly cookie.
- **Tenant resolution** via `X-Organization-Id`, `?org=`, `?organization_id=` or the token's `org` claim.
- Every endpoint documents method, auth, required permission, request/response schema, pagination, filtering, sorting, validation errors, status codes, idempotency and rate limits.
- **Pagination is mandatory** on list endpoints: `limit`, `offset`, `q` (`ASB` gap §F-P05 item 2).
- **Idempotency:** `POST /sync/push` deduplicates on `operation_id`; export/import/backup jobs are addressable by job id.

## C-7 Endpoint catalogue

**96+ operations** across seven groups. *(Target)* marks endpoints specified but not in the reported build.

### C-7.1 Platform, auth, organizations, members, roles — 20
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `GET` | `/`, `/health` | Public service banner and liveness probe |
| `POST` | `/auth/login`, `/auth/logout` | Public credential exchange `{token, user, organizations}` + HttpOnly cookie; cookie clear |
| `GET` | `/auth/me` | Session descriptor `{id, email, name, organizations, permissions}` |
| `POST` | `/auth/refresh` *(Target)* | Token refresh / offline device session renewal |
| `GET` | `/organizations/mine`, `/organizations/{id}` | Caller memberships; single tenant profile |
| `GET/POST/PATCH/DELETE` | `/organizations`, `/organizations/{id}` | `settings.organization.manage` — list, create (auto-seeds 4 roles, 14 categories, 5 statuses), update `settings_json`, delete (blocked `409` if non-empty) |
| `GET/POST` | `/organizations/users` | `settings.users.manage` — list members; create/assign |
| `PATCH/DELETE` | `/organizations/users/{user_id}` | `settings.users.manage` — update name/role/active; remove membership |
| `GET/POST` | `/organizations/roles` | `settings.roles.manage` — list roles; create custom role |
| `PATCH/DELETE` | `/organizations/roles/{role_id}` | Modify permissions; delete unassigned role (`409` if assigned) |
| `POST` | `/organizations/roles/{role_id}/duplicate` | Duplicate role as `<name> (copy)` |
| `GET/PUT` | `/permissions`, `/users/{id}/permissions` *(Target)* | List 34 permission definitions; manage per-user overrides |

### C-7.2 Forms and fields — 10+
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `GET/POST` | `/forms` | `forms.view` / `forms.create` — list (with draft schema); create draft (`active_version: 0`) |
| `GET/PATCH` | `/forms/{form_id}` | `forms.view` / `forms.edit` — get with `active_schema_json`; replace `draft_schema_json` |
| `GET` | `/forms/{form_id}/fields`, `/forms/{form_id}/versions` | `forms.view` — flattened draft fields; immutable publish history |
| `POST` | `/forms/{form_id}/publish`, `/duplicate`, `/archive` | `forms.publish` / `forms.create` / `forms.delete` |
| `POST` | `/forms/{form_id}/fields/{field_key}/archive` | `fields.archive` — deep-copy draft schema, mark `archived: true`, preserve values |
| `POST/GET/DELETE` | `/forms/{id}/validate`, `/forms/{id}/preview`, `/fields/{id}` *(Target)* | Server schema validation; preview; dependency-checked permanent field deletion |
| `POST` | `/forms/{id}/migrations` *(Target)* | Controlled record migration to a newer version (preview → execute → report) |

**Create a field — request:**
```json
{ "field_key": "annual_revenue", "label": "Annual Revenue", "type": "currency",
  "section_id": "section-uuid", "required": false, "position": 5,
  "config": { "currency": "EUR", "precision": 2, "minimum": 0 } }
```
**Response:** `{ "id": "field-uuid", "field_key": "annual_revenue", "label": "Annual Revenue", "type": "currency", "status": "draft" }`

**Archive a field — request:** `{ "field_key": "annual_revenue", "reason": "No longer required", "preserve_historical_values": true }`
**Response:** `{ "form_id": "form-uuid", "field_key": "annual_revenue", "archived": true, "historical_values_preserved": true }`

### C-7.3 Companies, locations, attachments — 13+
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `GET/POST` | `/companies` | `companies.view` / `companies.create` — list (`include_archived`, `limit`, `offset`, `q`); create (auto-geocodes missing coords from the city gazetteer) |
| `GET/PATCH/DELETE` | `/companies/{company_id}` | Detail (+ `sync_status`, `attachments`) / patch (`version++`) / soft-archive |
| `POST` | `/companies/{id}/restore`, `/permanent-delete` | `companies.archive` / `companies.delete` |
| `POST` | `/companies/bulk-archive`, `/bulk-restore`, `/bulk-delete` | Batch operations on a JSON array of company IDs |
| `GET/POST` | `/companies/{id}/attachments`, `/attachments` | List files; multipart upload (≤ 25 MB, SHA-256, PNG/JPEG/WEBP/PDF/CSV/XLSX/JSON) |
| `GET` | `/attachments/{attachment_id}` | Stream bytes with original filename (permission-checked) |
| `GET/POST/PATCH/DELETE` | `/companies/{id}/locations` *(Target)* | Multi-location management |
| `GET` | `/companies/search`, `/nearby` *(Target)* | Server-side search; spatial proximity |
| `POST` | `/companies/{id}/duplicate` *(Target)* | Duplicate a record |
| `GET` | `/companies/{id}/history` *(Target)* | Record version history |

### C-7.4 Categories, statuses, settings, productivity, archive, diagnostics — 26
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `GET/POST/PATCH/DELETE` | `/categories`, `/categories/{id}` | `companies.view` / `settings.categories.manage` — CRUD with cascading renames; delete `409` if in use |
| `POST` | `/categories/reorder`, `/categories/{id}/archive`, `/restore` | Reorder; soft-archive; restore |
| `GET/POST/PATCH/DELETE` | `/statuses`, `/statuses/{id}` | `companies.view` / `settings.statuses.manage` — as above |
| `POST` | `/statuses/reorder`, `/statuses/{id}/archive`, `/restore` | Reorder; soft-archive; restore |
| `GET/PUT` | `/settings` | `settings.view` / `settings.organization.manage` — read; merge `settings_json` |
| `GET/POST/DELETE` | `/saved-filters`, `/saved-filters/{id}` | `companies.view` / `companies.edit` — reusable company/map filter presets |
| `GET/POST` | `/notifications`, `/notifications/read-all` | Fetch per-user feed; mark read |
| `GET` | `/archive/companies`, `/archive/forms`, `/archive/categories`, `/archive/statuses` | `companies.view` / `forms.view` — recycle bin views |
| `POST` | `/diagnostics` | **Public pre-auth** boot/troubleshooting logger |
| `GET` | `/audit-logs` (alias `/audit`) | `audit.view` — immutable trail; filter by user, date range, action, entity; CSV/JSON export |

### C-7.5 Import, export, gazetteer — 4+
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `POST` | `/import/upload` (or `/analyze`) | `data.import` — multipart parse (≤ 25 MB) of CSV/XLSX/JSON/GeoJSON/KML/KMZ with header analysis, preview, `suggested_mapping` |
| `POST` | `/import/execute` | `data.import` — insert mapped rows with gazetteer coordinate fallback → `{created, skipped, geocoded}` |
| `GET` | `/export` (+ async `/export/jobs`) | `data.export` — filtered/bbox/ID-selected records as `csv`, `xlsx`, `json`, `geojson`, `kml`, `kmz` |
| `GET` | `/geo/cities` | `companies.view` — offline city gazetteer prefix autocomplete `{city, country, latitude, longitude}` |

### C-7.6 Synchronization — 6+
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `POST` | `/sync/push` | `sync.manage` — idempotent batch push (`operation_id` dedup); terminal status `applied`/`conflict`/`failed`; creates `ConflictRecord` on stale `base_version` |
| `GET` | `/sync/pull` | Incremental pull ordered by timestamp/cursor |
| `GET/POST` | `/sync/conflicts`, `/sync/conflicts/{id}/resolve` | List tenant conflicts; resolve (`resolution: "local" \| "server"` or field merge) |
| `POST` | `/sync/retry-failed` | Replay stored `SyncOperation` payloads through the concurrency engine |
| `GET` | `/sync/history`, `/sync/status`, `/sync/ack` | Version history; status counters; checkpoint acknowledgement |
| `POST` | `/sync/attachments/*` *(Target)* | Chunked resumable binary upload with checksum verification |

### C-7.7 Map datasets, tiles, backup — 17
| Method | Endpoint | Permission / purpose |
| :--- | :--- | :--- |
| `GET/POST/PATCH/DELETE` | `/map-datasets`, `/map-datasets/{id}` | `maps.manage` / `maps.import` — list; create; rename/toggle active; delete dataset and disk file |
| `POST/GET` | `/map-datasets/{id}/geojson` | Attach/fetch GeoJSON overlay and bounds (read path must be org-scoped) |
| `POST/GET` | `/mbtiles/upload`, `/mbtiles/{id}/meta` | Upload `.mbtiles` pack; inspect zoom bounds / tile count |
| `GET` | `/mbtiles/{id}/tiles/{z}/{x}/{y}` | Tile endpoint, XYZ→TMS (`2^z − 1 − y`); **must require org-scoped token auth** |
| `GET` | `/tiles/osm/{z}/{x}/{y}.png`, `/tiles/osm/cache` | Disk-caching basemap tile proxy (`Cache-Control: max-age=86400`) and cache stats |
| `GET/POST` | `/backup`, `/backup/download`, `/backup/verify` | `settings.backup.manage` / `backup.create` — list; generate org ZIP; stream; verify manifest + SHA-256 |
| `POST` | `/backup/restore`, `/backup/preview`, `/backup/restorations` | `backup.restore` — preview contents, verify integrity, execute restore worker (**default: Restore to New Organization**) |

## C-8 Error contract

### Standard error body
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

### HTTP statuses
`400` malformed request · `401` missing/invalid auth · `403` permission or tenant failure · `404` not found in tenant · `409` duplicate/in-use/version conflict · `413` payload > limit · `415` unsupported media type · `422` validation failure · `500` server error · `502` upstream tile proxy unavailable.

### Application error codes
| Code | Trigger | Required handling |
| :--- | :--- | :--- |
| `AUTH_REQUIRED` | Missing/malformed/expired session | Prompt re-auth **without discarding unsaved local state** |
| `PERMISSION_DENIED` | Missing permission or tenant membership | Block on server (`403`), hide restricted UI, audit the denial |
| `FIELD_VALIDATION_FAILED` | Required/regex/bounds/formula/type failure | Return `details[]`; **preserve all inputs** |
| `FIELD_NOT_FOUND` | Unknown `field_id`/`field_key` in target form | `404` + refresh cached schema |
| `FIELD_IN_USE` | Permanent deletion while referenced by records/rules/formulas | Block (`409`); offer Archive or dependency resolution |
| `FORM_VERSION_CONFLICT` | Incompatible form version or concurrent publish | Surface conflict; enforce unique `(form_id, version)`; retry safely |
| `DUPLICATE_RECORD` | Duplicate company, slug, email, category, status | `409`; apply import duplicate rule (`skip`/`update`/`separate`) |
| `INVALID_COORDINATES` | Outside `[-90,90]` / `[-180,180]` | Reject (`422`); highlight coordinate inputs |
| `FILE_TOO_LARGE` | Upload exceeds configured limit | Reject (`413`) **before** disk write; state the limit |
| `UNSUPPORTED_FORMAT` | Disallowed MIME/extension or corrupt archive/MBTiles | Reject after content sniff (`400`/`415`/`422`) |
| `SYNC_CONFLICT` | Stale `base_version` on concurrent same-field edit | Create `ConflictRecord`; preserve **both** values for manual resolution |
| `NETWORK_UNAVAILABLE` | Server unreachable / client offline | Persist atomically locally + durable sync queue; tell the user plainly |
| `STORAGE_FULL` | Device/browser quota exhausted | Prevent partial writes; surface Storage Management cleanup actions |
| `DATABASE_ERROR` | Transaction failure or local DB corruption | Roll back atomically; preserve the draft; surface a diagnostic alert |
| `IMPORT_PARTIAL_FAILURE` | Valid rows alongside invalid/skipped rows | Apply the valid policy cleanly; generate a row-by-row error report |
| `RESTORE_VALIDATION_FAILED` | Archive structure/manifest/checksum failure | Abort before touching live data; report exactly what failed |
| `ORGANIZATION_MISMATCH` | Record belongs to another tenant | `403`; no existence disclosure |

For every error the UI must state: **what happened**, **what was and was not saved**, and **what to do next**. Never report success for a partial operation.

## C-9 Validation and transaction rules

### C-9.1 Field validation
Required fields; integer/decimal bounds; port range `1–65535` (or `0–65535` if configured); IPv4/IPv6 syntax; valid dates; valid IANA timezones; email and URL formats; configured dropdown options only; restricted formulas only; repeating row min/max; polygons closed and non-self-intersecting; unique-field enforcement.

### C-9.2 Coordinate validation
`-90 ≤ latitude ≤ 90` and `-180 ≤ longitude ≤ 180`; coordinate order always explicit as **(latitude, longitude)**; never silently swapped.

### C-9.3 File validation
Verify extension **and** MIME (sniffed) **and** size **and** integrity **and** SHA-256 checksum, plus a security scan where available. Never trust the extension alone.

### C-9.4 Atomicity
Saving a company with dynamic values, repeating rows and attachments is **atomic**: failures roll back cleanly, preserve unsaved UI input where possible, prevent duplicate files/records, and report the exact failure.

### C-9.5 Server-side vs client-side
The same rule set runs on both. Server validation is authoritative; client validation is for feedback speed. A rule that exists in only one place is a defect.

---
---

# PART D — FUNCTIONAL REQUIREMENTS

Sixty requirements in nine groups. Each has a **statement**, **rules** that are testable, **acceptance** criteria, and a **source** citation for traceability. Requirement IDs (`F-xx`) are stable and are the units the backlog (§F-P07) and tests (§F-P03) trace to.

> **Completeness rule:** a requirement is satisfied only when it works **online, offline, after restart, on both clients, and under permission denial**. Anything less is PARTIAL (§F-P01).

## D-I — Identity, tenancy and access

### F-01 Multi-organization model and switching
**Statement.** A user may belong to one or more organizations and can switch between those they are authorized to access. Data, forms, categories, statuses, settings, map datasets, users and audit logs are isolated per organization.

**Rules**
1. Every organization-owned table carries `organization_id`; every query is scoped to the authenticated organization.
2. The header provides an organization switcher **only** when the user belongs to more than one organization (§E-0.3).
3. Switching organization performs an intentional full reload and re-resolves all data; no stale cross-tenant data may remain in memory or in local caches.
4. Cross-tenant access attempts return `ORGANIZATION_MISMATCH`/`403` and are audited; existence is not disclosed.
5. Local offline caches are partitioned by organization; an offline switch may be refused with a clear message rather than showing another tenant's data.

**Acceptance.** Two organizations with distinct roles are exercised against the API; every cross-tenant read and write is denied and audited (`AT-07`). *(SRS §1.4.3, §13.2; MS §3.1)*

### F-02 Users, authentication and sessions
**Statement.** Provide sign-in, sign-out, password lifecycle, session renewal, activation/deactivation, invitation acceptance, a user profile, and a documented offline-session policy.

**Rules**
1. Secure password handling (bcrypt-class hashing, never reversible storage); password policy configurable (§E-21 tab 17).
2. Session/token renewal and expiry; expired sessions must not discard unsaved local edits.
3. Account activation, deactivation, suspension and reactivation; invitations accepted by a controlled flow.
4. Offline sign-in is permitted only for previously authenticated, previously authorized devices, per `DEC-10`; cached data must never bypass authorization policy.
5. Multi-factor authentication is optional but must be proposable as a production enhancement; if enabled it must not break offline sessions.
6. Login rate limiting and brute-force protection are mandatory; auth and denial events are audited.
7. Demo credentials must not exist in production.
8. Sign-out clears sensitive local caches (IndexedDB/SQLite session material) and **offers "Export pending changes"** if unsynchronized edits exist.

**Acceptance.** Wrong password and deactivated account produce clear, distinct errors; expired session preserves the open form; sign-out with pending changes warns and offers export. *(SRS §13.1; MS §3.2; F-27.2)*

### F-03 Roles, permissions and field-level access
**Statement.** Provide organization-scoped, configurable roles with **34 canonical permission codes**, optional per-user overrides, and field-level visibility/edit restrictions — all enforced by the backend.

**Rules**
1. The 34 permission codes are the complete authority list (Appendix G-2). Any code present in the role editor must be wired on the server; **an unenforced code is a defect**, not a feature.
2. Deny by default when a permission is absent. Server enforcement is mandatory on every route; client checks are usability only.
3. Precedence is defined and documented: organization role permissions, then user-level overrides (allow/deny), with explicit precedence order. `DEC`-level sign-off is required where override precedence could weaken a deny.
4. **Field-level permissions** control view and edit per field (for example: all users see company name; only administrators edit registration numbers; only designated users see or edit financial/password fields). Field-level restrictions must also apply to export, import mapping, search results and audit details.
5. Four roles are seeded per organization (Appendix G-2.3): **Organization Administrator** (34), **Form Manager** (9), **Company Editor** (7), **Viewer** (2). Additional templates — **Data Import/Export Manager**, **Map/Data Manager**, **Auditor** — plus arbitrary custom roles are supported.
6. `Suspension`/`reactivation` of a user's access and **active-session revocation** are supported (§E-13).
7. Permission changes take effect for subsequent requests; an affected client must re-evaluate navigation and controls without requiring a hard reload where technically possible.

**Acceptance.** A viewer cannot create a company by calling the endpoint directly; a form manager can publish a form but not delete a company; a field-restricted user cannot see the restricted value in the UI, the export, or the API response. *(SRS §3.2, §13; MS §3.3; G-2)*

### F-04 Organization profile and administration
**Statement.** Authorized administrators create and maintain the organization profile, members, roles and activity view.

**Rules.** Profile fields: name, display name, logo/branding, registration/reference number, address/country/region/city, telephone, email, website, description, default language, time zone, date format, currency, default map view, coordinate display preference, status (active/suspended/archived). Creating an organization seeds 4 roles, 14 categories and 5 statuses. Deleting an organization is blocked while non-empty (`409`) and always requires explicit confirmation, export and retention handling.

**Acceptance.** Profile persists across restart; deletion of a populated organization is refused with an explanation and a path forward. *(SRS §3.1, C-7.1; IC §7)*

---

## D-II — Dynamic form builder

> This is the most critical module in the product. It is what makes every other requirement possible without code.

### F-05 Form management and lifecycle
**Statement.** Each organization can maintain one or more company forms, each supporting create, name, edit, duplicate, preview, publish, version, archive, restore, remove and permission assignment. Every form has a unique UUID.

**Rules**
1. Form changes begin as **Drafts**; a draft never affects published behaviour or existing records.
2. **Preview** renders the form exactly as a user will see it, including conditional behaviour and validation.
3. **Publish** freezes an immutable `form_version`, queues synchronization, preserves all historical versions, and records the publisher and time in the audit log.
4. Published versions are never edited in place; editing a published form creates a new draft/version.
5. **Compare Versions** highlights added, renamed and archived fields between any two versions.
6. **Unpublish** exists only if the versioning policy permits it, and must be visible as unavailable otherwise — never a dead button.
7. Archiving a form preserves its versions and historical record values; it must not invalidate records.
8. Form multiplicity (`DEC-03`) is a pending decision: the model supports multiple forms per organization, and each record stores its explicit form and version binding.

**Acceptance.** Create → configure → reorder → preview → publish v1; register a company; publish v2 adding a field and renaming a label; the v1 record remains intact and readable, with explicit migration offered (`AT-02`). *(SRS §4.1, §4.8; MS §7.9)*

### F-06 Field creation and properties
**Statement.** Selecting **Add Field** opens a field configuration dialog exposing every property in Appendix G-1.3.

**Rules**
1. Properties: `field_key` (internal, unique within form), label, category and type, description/help, placeholder, default value, required, visible, editable, searchable, filterable, unique, display order, section, validation, conditional logic, plus type-specific settings.
2. The internal `field_key`, the display label and the immutable field UUID are three distinct things. Renaming either the key or the label must never break stored data. The key is generated once from the label (`slugify` + collision suffix) and is never rewritten on rename; values are always addressed by key, so a rename is cosmetic.
3. Adding a field never requires a database column, SQL statement or redeploy (B-5.1–B-5.4).
4. Type-specific configuration is enforced (currency code and precision; date/time format and timezone; option lists with stable option values; file types/size/count; formula definition; relationship target and cardinality; repeating child fields and min/max).
5. Searchability, filterability, list/popup visibility and export participation are explicit per-field settings, and are honoured by search, filters, popups and exports.

**Acceptance.** Every property is editable, persists, and is honoured at runtime; renaming a label preserves all historical values and all exports. *(SRS §4.2; MS §7.3)*

> **As built (v1.3 — seven-section panel, Manage options dialog, custom-field lifecycle).** The Add Company panel is rebuilt to the seven-section specification — Company details, Contact information, Location, Technical & access details, Classification & notes, Images & attachments, Custom fields — each with an icon, supporting text and a `01 / 07` … `07 / 07` number, with the spec's field order, labels, placeholders, types and required flags. A **Manage options** button beside every selection field (Importance, Type, Status and custom select/radio/multiselect) opens a dialog to add, rename or remove options workspace-wide, validating that none is empty or duplicated; removing an option already used by a company asks for confirmation and keeps the value on existing records while hiding it from new selections. **Add field** starts with an unselected type and shows an options editor for selection types; editing a custom field locks its type, and removing one hides it from forms while preserving saved values (re-adding the same name revives them). Validation matches the spec — "Enter a company name." with focus moved to the field, coordinates as a both-or-neither pair, port 1–65535, and a password Show/Hide toggle — and nested dialogs now close one at a time on Escape. English and Arabic both cover the new strings (1146 / 1147 keys) with RTL layout. Verified: 0 TypeScript errors, clean build, 18 routes × 2 languages with 0 page errors and 0 px overflow, plus a 21-check spec suite and an Arabic pass. Evidence: `screenshots/50`–`55`.

> **As built (v1.2 — simplified panel, options everywhere, English/Arabic).** The Add Company panel is one flat list in the user's own field order, in seven plain sections with no nested collapsibles: Identity (category, name, description, website, email, phone, short summary, logo), Location, Access, Classification, Images and attachments, Custom fields, Reference numbers. The duplicated description fields and "Explanation about the company" are resolved into a single long-text `description` plus a one-line `summary` used by lists and the map popup. The media group is the previous gallery control verbatim — multi-upload, 16-image sample library, delete/replace/reorder and promote-to-logo, stored on the device and included in exports. User-defined options are accepted on **every** selection field (`select`, `radio`, `multiselect`, `suggest`), inline in the create panel, in place on the saved record and in the field manager, written back to the shared definition. **Add field** is Field Name + a Field Type selection menu listing all available types. The interface ships in **English and Arabic**: a header switch flips every string, direction and locale (`src/lib/i18n.tsx`, 634 English keys / 655 Arabic entries, `src/styles/rtl.css`), persists in `geocorp.lang.v1`, and mirrors the layout for RTL while machine-readable inputs stay LTR. Verified: 0 TypeScript errors, clean Vite build, 0 page errors and 0 px horizontal overflow at 1440 and 390 px in both languages; company creation, field authoring, logo promotion, photo management, map, import/export and permissions suites all pass. Evidence: `screenshots/40`–`46`, refreshed `01`, `02`, `04`, `05`, `io-01`.

> **As built (v1.1 — in-panel field authoring).** `Add Field` is available from **two** places: the Form Builder and — per the project owner's direction — the **Add Company panel itself**. The panel renders an inline field manager ("Fields in this form") listing every field in the user's order with reorder, rename, hide/show and remove controls, plus a **+ Add field** action that opens the same configuration dialog. Choice types (`select`, `radio`, `multiselect`) additionally accept **user-entered options at data-entry time**, both in the create panel and on the saved record, which is written back to the definition so the option is reusable. Definitions live in `geocorp.fields.v1` (they are data, not build artefacts), so a field survives a reload and travels with the record set. Built-in fields are rename/reorder/hide-only — deleting them would orphan data on every record — while user-defined fields are removed together with their values (verified: field removed → `contract_tier` pruned from the affected record, 0 errors). Authoring is permission-enforced: `fields.create` gates Add, `fields.edit` gates rename/reorder/hide, `fields.remove` gates delete; a Company Editor sees `Your role does not include fields.create` and the dialog does not open. Evidence: `screenshots/35`–`39`.

### F-07 Field type catalogue — 60 core + 5 extended
**Statement.** All **60 field types across 9 categories** plus **5 extended variants/layout elements** must be fully implemented as reusable components in an extensible registry — not merely listed in the library.

**Rules**
1. Catalogue and per-type behaviour: **Appendix G-1**.
2. "Fully implemented" means: configurable, renderable in create and edit, validated, filterable/sortable where applicable, searchable where declared, exportable/importable, persisted offline, synchronized, and supported in restart — verified per type (§F-P02 group 1).
3. New field types must be addable later **without altering existing records** (registry-based architecture).
4. Layout elements (Section Divider, Heading/Instructional Text) carry no data and never export as columns.
5. System-managed read-only types (created/modified date and by) are never user-editable and are always populated.

**Acceptance.** A form can be built containing every type; each is exercised through create → preview → validate → save → edit → display → import/export → offline → sync → restart (`F-05` form acceptance test). *(SRS §4.4, §4.4.1; MS §7.2; G-1)*

### F-08 Field removal — archive versus permanent delete
**Statement.** Any field of any type — including repeating sections and their child fields — is removable from both the Form Builder and **Settings → Form Fields**, with a mandatory dependency check.

**Rules (normative sequence)**
1. User selects **Remove Field**.
2. The system checks whether the field holds data and whether any other field (formula, conditional rule, lookup, relationship) depends on it.
3. The system displays the consequences and requires dependencies to be resolved first.
4. The user chooses **Archive** (default — removes it from the active registration form while preserving historical values) or **Permanent Delete** (separately authorized).
5. The system confirms, updates the form definition, handles historical records per policy, and writes an audit entry.
6. Permanent deletion with live dependencies returns `FIELD_IN_USE` (`409`) and offers Archive or dependency resolution.

**Acceptance.** Archive a populated field → historical values remain visible in existing records; attempt permanent delete with dependencies → blocked until explicitly resolved and authorized (`AT-03`). *(SRS §4.3; MS §7.9; B-5.5)*

### F-09 Form sections and ordering
**Statement.** Fields are grouped into sections that authorized users can create, rename, reorder, collapse/expand, duplicate, archive and delete; fields can be moved between sections.

**Rules.** Default starter sections: *General Information, Contact Information, Location, Financial Information, Business Activities, Photographs and Documents*. Reordering is available by drag-and-drop **and** by keyboard-accessible move-up/move-down controls. Deleting a section that still contains fields requires an explicit decision (move fields or archive them) — it never silently destroys fields.

**Acceptance.** Order and section membership persist across restart, publish, and sync to a second device; keyboard-only reordering works. *(SRS §4.5; MS §7.4)*

### F-10 Conditional logic
**Statement.** Rules can show, hide, require, disable or enable fields and sections based on other field values, evaluated locally and offline.

**Rules**
1. Operators: `Equals`, `Does not equal`, `Greater than`, `Less than`, `Contains`, `Is empty`, `Is not empty`, plus `AND`, `OR`, `NOT`.
2. Both **visibility** and **required** can be conditional.
3. Circular dependencies and invalid expressions are detected and blocked at design time.
4. Identical evaluation on web, desktop and offline (B-3.3).
5. An example of the expected expression form:
```text
IF Company Type = Manufacturer THEN Show Production Capacity
IF Has Multiple Locations = Yes  THEN Show Branches Section
IF Number of Employees > 100     THEN Show Large Company Classification
```
6. Hidden required fields must not block submission; hidden fields with values must not silently export as if visible (state is recorded).

**Acceptance.** **Preview Conditional Logic** demonstrates each rule in the builder; the same rule behaves identically offline and after restart. *(SRS §4.5; MS §7.5)*

### F-11 Repeating sections
**Statement.** Structured groups of child fields can repeat (contacts, branches, departments, facilities, products, certifications), with configurable minimum and maximum rows.

**Rules.** Add, edit, remove and reorder rows; each row has a **stable identity** so sync never replaces unrelated rows; per-row validation; child fields support their own types, validation and conditions; minimum rows cannot be removed below the floor; maximum rows block further additions with an explanation.

**Acceptance.** Two users editing different rows of the same repeating section offline both survive sync without clobbering each other. *(SRS §4.6; MS §7.7)*

### F-12 Formula fields; version diff and controlled migration
**Statement.** Formula fields compute values using a **restricted, safe expression engine**; the builder provides version comparison and a controlled record-migration tool.

**Rules**
1. Never execute arbitrary JavaScript, Python or SQL supplied through a form. The engine has static type checking, dependency tracking, no side effects, and deterministic offline evaluation.
2. Supported operators, functions, data types, null behaviour, rounding and error handling are documented publicly in the App Help.
3. Formulas are validated on both client and server; results recalculate predictably; computed values **persist** on save (a reported gap, §F-P05).
4. Circular dependencies are detected and reported clearly. **Test Formula** performs a sandbox dry run before publish.
5. Examples: `Annual Revenue = Monthly Revenue * 12` · `Total Employees = Full-Time + Part-Time` · `Company Age = Current Year - Establishment Year`.
6. **Controlled Migration Tool** moves records from an older `form_version_id` to a newer published version with pre-migration preview, validation, rollback/backup safeguard and a summary migration report.

**Acceptance.** A circular formula is rejected with a clear message; a formula result matches between client and server; migrating 100 records produces a report and can be rolled back. *(SRS §4.7, §23.2; MS §7.6)*

### F-13 Relationship fields, lookups and form-management delegation
**Statement.** Fields can reference other permitted records (single and multiple) with lookups mirroring target attributes; form and field configuration can be delegated to non-administrators.

**Rules**
1. Relationship UI provides search/select, defines cardinality, and defines behaviour when the linked record is archived or deleted.
2. Cross-organization references are prevented by authorization, not by convention.
3. Lookup fields are read-only mirrors of a target attribute; a broken link displays explicitly rather than as blank.
4. **Non-admin delegation (normative):** organizations must be able to grant `forms.*` and `fields.*` to any designated role or user; form-builder access must never be restricted solely to system administrators.
5. Designated Form Managers can create, edit, remove and publish fields without being system administrators.

**Acceptance.** A user with only the Form Manager role can design and publish a form; a relationship to another organization's record is impossible; archiving a linked record produces the documented, non-destructive outcome. *(SRS §28.3; MS §7.8)*

---

## D-III — Company management

### F-14 Company record structure
**Statement.** A company record supports a defined standard shape **plus** arbitrary configured fields.

**Rules.** Standard attributes: unique ID; company/business name (required unless the organization designates a different primary label); category and optional subcategory; configurable status; address components (country, region, city, street, building, postal code); telephone, email, website; latitude/longitude in WGS84; optional accuracy/source/geocoding metadata; description/notes; dynamic custom fields bound to a form version; contacts and repeating data; photos, logo and documents; created/updated by and at, device/source, record version; archived state and metadata.
Typical default registration set (superset of the standard shape, all configurable): identification/registration number, industry, number of employees, opening hours, internal notes, tags.

**Acceptance.** Every listed attribute is storable, viewable, editable (per permission), exportable and synchronized. *(SRS §5.2; MS §6.1)*

### F-15 Registration and editing workflow
**Statement.** Registering or editing a company renders the correct published form version and saves atomically, offline-first.

**Normative workflow**
1. User selects **Add Company**.
2. Application loads the organization's current published form definition (offering migration preview if the record predates a newer version).
3. Fields and sections are generated dynamically, including repeating sections.
4. User enters data; conditional logic and validation run locally.
5. User sets a location manually or by selecting on the map.
6. User uploads photographs and attachments.
7. Application validates required fields, field rules and coordinates.
8. User saves — or cancels, or continues via another save mode.
9. Application atomically saves to the local database, updates the map marker immediately, and queues the record for synchronization if offline.

**Save modes (all required).** `Save` · `Save and Close` · `Save and Add Another` · `Save as Draft` (where permitted) · `Cancel` · `Reset`.
**Guard rules.** Navigation away from a dirty form raises an explicit unsaved-changes confirmation. Validation failure **always** preserves entered values. The record's state — local-only, synchronized, or in conflict — is always visible.

**Acceptance.** Create and edit a record offline; it appears on the map instantly, survives restart, and clearly reads "Saved locally · Pending sync" rather than "Saved". *(`AT-01`; SRS §5.2, §23.1; MS §6.2)*

### F-16 Location assignment and coordinate safeguards
**Statement.** Location is assignable three ways — click on the map, manual entry, address lookup — with strict safeguards.

**Rules**
1. Coordinates display in WGS84 decimal degrees; `DD`, `DMS`, `DDM` and `UTM` are display formats, never storage formats.
2. Latitude `-90…+90`, longitude `-180…+180`, enforced on client and server.
3. **Coordinate order is always explicit in the UI** as (latitude, longitude); the system never silently swaps them.
4. A **Clear/Reset location** action exists.
5. The map picker allows zoom/pan while selecting, and shows the selected marker with a live coordinate readout.
6. Address/gazetteer lookup shows **candidate results for user confirmation** and must never overwrite manually confirmed coordinates without consent.
7. If a city is entered with no coordinates, the gazetteer may populate them (F-50) — explicit user coordinates always win.

**Acceptance.** Entering `91` for latitude is rejected with a field-level message; picking a point on the map fills both fields in the correct order; an address candidate never silently replaces a hand-placed pin. *(SRS §5.3, §26.3; MS §6.3)*

### F-17 Multiple locations per company
**Statement.** Beyond a primary headquarters point, a company can carry **multiple named locations** (`company_locations`), each independently mappable.

**Rules**
1. Each location carries a `label` (Headquarters, Branch, Warehouse, Retail Store…), latitude, longitude, `is_primary` flag, address, and source/accuracy metadata.
2. Exactly one primary location per company; changing the primary is an explicit action.
3. All active locations render on the map and are distinguishable from other companies' locations.
4. Locations are managed from the company detail view and the map picker.
5. Location records participate in sync and in conflict detection like any other entity.
6. Whether this model is the release-1 model is `DEC-02`; the target is multi-location.

**Acceptance.** A company with three labelled locations shows three distinct mappable points, one flagged primary; deleting a non-primary location does not alter the primary. *(SRS Feature 18; MS §6.1)*

### F-18 Attachments and media
**Statement.** Companies support logos, photographs, signatures and general documents with full lifecycle control.

**Rules.** Multiple photos per company/location; upload, preview, download, replace and remove (permission-gated); image descriptions; thumbnail generation and a full-size lightbox with previous/next navigation; **reorder photographs**; "download all attachments"; file name, MIME type, size, SHA-256, upload date and uploader recorded; configurable file size/count/type limits (`DEC-09`); server-side file-safety strategy; permission-checked, non-guessable access; offline viewing of already-downloaded files; offline additions queued; missing/corrupt attachment detection during restore and sync; defined retention/cleanup so deleting a company does not orphan files unexpectedly.

**Acceptance.** A photo uploaded offline appears immediately, syncs later, survives restart, and is not retrievable when unauthenticated or by a guessed URL. *(SRS §4.6; MS §11)*

### F-19 Company list, search and saved filters
**Statement.** A dedicated companies screen provides a configurable table plus complete search and filtering, consistent with the map.

**Rules.** Configurable columns (including Company, Category, Registration number, Status, Country, Region, City, Telephone, Email, Last modified, Sync status); sorting; pagination or virtual scrolling with configurable page size; **Column Chooser**; single/multi/all/deselect-all/**invert** selection; text search across company names and custom fields (server-side with `q`/`limit`/`offset`); filters by category, status, country, region, city and any filterable custom field, combinable; **Saved Filters** storing query + category/status + field criteria as named presets, surfaced as one-click pills above the table and in the map filter panel, with **Personal vs Organization-Shared** scope; clear indicators for archived, unsynchronized and conflicted rows; and list ↔ map continuity (same active filters, matched selection).

**Acceptance.** Search returns in < 500 ms on the reference dataset; a saved filter restores exactly and can be shared or kept personal; archived and conflicted rows are visually unmistakable. *(SRS Feature 20.1, §9.2; MS §6.4, §8.5)*

### F-20 Record lifecycle — duplicate, archive, restore, delete, history
**Statement.** Every company record supports Create, View, Edit, Duplicate, Archive (soft delete), Restore, Permanently Delete and History, under a consistent non-destructive policy.

**Rules**
1. **Duplicate** copies values into a new record with its own UUID; attachments copy only when explicitly chosen.
2. **Archive** is the default removal action: it hides the record from active views while preserving values, attachments, relationships, who archived it and when.
3. **Restore** returns the record to active use, revalidates dependencies and permissions, and never overwrites newer data without a warning.
4. **Permanent Delete** is a separate, dedicated permission (`companies.delete`); it checks references, relationships, form versions, attachments, retention obligations and sync state; it shows affected data; it requires explicit confirmation; it blocks when dependencies exist; it refuses to destroy unsynchronized local changes without warning and a recovery path; it is audited.
5. **History** shows record versions and meaningful changes, distinct from the audit trail.
6. Bulk variants exist for archive, restore, delete, categorize, change status and export — each permission-gated and each confirmed.

**Acceptance.** Archived → restored keeps attachments and history; permanent delete of a referenced record is blocked with a reason; a deleted record's tombstone propagates so other clients do not resurrect it (`AT-03`, `F-46`). *(SRS §5.3, §21.2; MS §16)*

## D-IV — Interactive map

> The map is the product's centre of gravity. Every control below is required **and** must behave identically on both engines or be explicitly documented as engine-specific.

### F-21 Map display and markers
**Statement.** Display an interactive geographical map plotting every located company as a marker, correctly positioned from stored WGS84 coordinates, with category- and status-based styling.

**Rules**
1. Multiple simultaneous markers; automatic positioning from coordinates; no marker may be drawn from a text address that was never geocoded.
2. Marker visuals: category colour and icon; status styling; optional marker labels; company initials or configured icon; a clear **selected** state (highlight/ring/size change, raised z-order); configurable appearance by authorized administrators.
3. Markers must remain distinguishable **without relying on colour alone** (shape/icon/label redundancy) — accessibility requirement.
4. Clustering at appropriate zoom levels, with a visible cluster count and a **spiderfy** (or equivalent) interaction for overlapping/identical coordinates. Where several companies share coordinates, a selectable company list is an acceptable alternative but must be reachable.
5. Marker rendering must degrade gracefully with large datasets (clustering, viewport loading and/or virtualization).
6. Locations without coordinates are **never silently hidden** — they surface in the unlocated records drawer (F-35.2).

**Acceptance.** Every saved company with valid coordinates appears; marker position matches the stored coordinate to the pixel at tested zooms; a cluster of 3 companies at identical coordinates is resolvable. *(`AT-04`; SRS §2.1–2.3; MS §8.2)*

### F-22 Marker interaction — popup and details
**Statement.** Clicking a marker selects it, shows a **compact popup**, and offers access to the **complete record**.

**Compact popup** displays: company name; logo/primary image; category; status; short description; address; coordinates; telephone; email; website; other configured summary fields; and associated images where configured. Actions: **View Full Details**, **Edit** (permission), **Center on Marker**, **Copy Coordinates**, **Open in Map**, **Delete** (permission), **Close**.

**Full details panel** (F-23) is the canonical record view — a popup is never the only way to read a record.

**Rules.** Popup content is limited to fields marked popup-visible. Values are escaped (no HTML injection from record data). Popup actions obey permissions — an action the user cannot perform is not shown. Close-on-map-click behaviour is defined and consistent.

**Acceptance.** Marker → popup → full details reaches every field permitted to the user in at most two clicks. *(SRS §2.3, §5.2; MS §6.5)*

### F-23 Company details view
**Statement.** Opening a marker or a list row shows the **complete record**, grouped and organized.

**Contents.** Header (logo, name, category, status, registration number); general information; contact details; address and coordinates; all standard and custom fields grouped by section; contacts/branches/repeating sections; internal notes (permission-gated); photo gallery with thumbnails and lightbox (previous/next, reorder); document list with name, type, size, upload date, open/download; record metadata and synchronization state; and available actions: Edit, Center on Map, Copy Coordinates, Copy Address, Open Website, Call (`tel:`), Email (`mailto:`), Get Directions (where available), View History, Archive/Restore, Delete (authorized), View/Download all documents.

**Rules.** Field-level permissions hide restricted fields entirely (not blanked with a placeholder that implies existence). Attachments are permission-checked. On mobile, the panel becomes a full-screen sheet or bottom sheet.

**Acceptance.** A viewer sees every field they may see and none they may not; a field-restricted value is absent from the DOM and from the API response. *(SRS §5.3; MS §6.5; SCR §7)*

### F-24 Mouse-wheel zoom
**Statement and rules.** Scroll up zooms in, scroll down zooms out; zoom is smooth; the geographical position **beneath the cursor is preserved** wherever possible; minimum and maximum zoom are enforced; wheel zooming must not conflict with panning, popups or page scrolling. Configurable sensitivity/behaviour per `S-21.8`.

**Acceptance.** Continuous wheel zoom over a known point keeps that point under the cursor within tolerance. *(SRS Feature 3; MS §8.1)*

### F-25 Click-and-drag panning
**Statement and rules.** Left-button drag pans; movement is smooth and responsive; release stops movement; panning must **not** accidentally select or move markers; touch gestures are supported on touch devices (one-finger pan, two-finger pinch zoom); inertial panning where the engine supports it.

**Acceptance.** A drag that starts on a marker and ends on empty map produces no unintended selection or record edit. *(SRS Feature 4)*

### F-26 Zoom controls
**Statement and rules.** Dedicated **Zoom In (+)** and **Zoom Out (−)** buttons, independent of wheel zoom; display of the current zoom level; **Reset zoom/view**; **Fit all companies / fit filtered**; and **Zoom to selected company**. Controls remain accessible in full-screen and on mobile.

**Acceptance.** Buttons change zoom by a consistent step and honour min/max; "fit all" frames every visible marker. *(SRS Feature 5)*

### F-27 Full-screen mode
**Statement and rules.** A full-screen toggle enters and exits application/browser full-screen; `Escape` exits where supported; map controls remain accessible; **map position, zoom and rotation are preserved** across enter/exit; exiting returns to the pre-fullscreen layout without loss of selection.

**Acceptance.** Entering and leaving full-screen does not change centre, zoom, rotation, filters or selection. *(SRS Feature 6)*

### F-28 Coordinate display and formats
**Statement and rules.** Display the live cursor coordinates and the selected company's coordinates; update dynamically without jank; allow **Copy Coordinates**; support `DD` as the default and `DMS`/`DDM`/`UTM` as configured display formats; allow manual entry when creating/editing; display enough precision (at least 5 decimal places ≈ 1 m) and never round away stored precision.

**Acceptance.** Cursor readout tracks the pointer; copying yields a value that re-enters the form to the same stored coordinate. *(SRS Feature 7; §28.1)*

### F-29 Map rotation and north-up reset
**Statement and rules.** Rotate clockwise and counter-clockwise via dedicated buttons; optionally by gesture/shortcut; display the current rotation angle; a **Reset North** action returns to north-up; **marker geographic positions do not change** under rotation and marker alignment is preserved; the compass updates continuously. If the chosen engine cannot rotate, that must be stated and the control must not be shown as functional (R-01).

**Acceptance.** Rotating 90° leaves every marker on its true coordinate and the compass reading accurate. *(`AT-04`; SRS Feature 8)*

### F-30 Scale indicator
**Statement and rules.** A dynamic graphical scale bar showing real-world distance in metres and kilometres; updates with zoom; computed from the projection and **latitude** (not a fixed pixel ratio); accurate at all zoom levels and latitudes; unit system configurable (metric/imperial for display).

**Acceptance.** The bar's stated distance matches a geodesic measurement of its screen length within tolerance at several latitudes. *(SRS Feature 9)*

### F-31 North arrow / compass
**Statement and rules.** A compass/north arrow always indicates true geographical north; rotates dynamically with map rotation; stays accurate during pan and zoom; clicking it resets to north-up; it remains visible in normal and full-screen modes; its placement is configurable and independent of the scale bar.

**Acceptance.** After arbitrary rotation the arrow points at true north within tolerance. *(SRS Feature 10)*

### F-32 Map measurement tool
**Statement and rules.** An interactive measurement toolbar measures **point-to-point and multi-segment distance** (m/km) and **polygon area** (m², ha, km²). Calculations run **fully offline** using geodesic WGS84 math and continue to work during pan, zoom and rotation. A **Clear Measurement** action exists; results can be copied; the active measuring mode is unmistakable.

**Acceptance.** A measured distance between two known points matches the geodesic distance within tolerance, offline, at multiple zooms. *(SRS Feature 19; MS §8.1)*

### F-33 Layers, basemaps and layer management
**Statement.** Users manage map layers and choose basemaps.

**Rules.** Add/import layer; enable/disable; change order; rename; change opacity/style **where the format permits**; **Zoom to Layer Extent**; view layer metadata (name, format, size, coverage/bounds, zoom range, date/version, attribution, licence); remove a layer from the active view **without deleting its dataset**; delete a dataset only with permission and confirmation. Basemap selection is offered where licensing and connectivity permit, with **attribution and licence displayed** and no caching/redistribution in breach of provider terms. Layer panel indicates **offline availability** per layer.

**Acceptance.** Removing a layer from the view leaves the dataset intact and re-addable; opacity changes are visible and persist; attribution is present for every basemap. *(SRS §24.2; MS §8.4)*

### F-34 Map selection and bulk actions
**Statement.** Users can select one marker, multiple markers, all visible/filtered, by **rectangle**, by **polygon/area**, or by geographical area boundary, with a visible selection count.

**Rules.** Selection supports `Select All Visible`, `Clear Selection`, `Invert Selection`; the active count is always displayed; **Open Selected Companies** and bulk **Edit, Categorize, Change Status, Archive, Export** are available subject to permissions; the same filters govern the list and the map; list ↔ map selection is bidirectional (selecting in the list highlights the marker and vice versa).

**Acceptance.** Rectangle-selecting five markers reports exactly five; a bulk archive on a mixed-permission selection is refused as a whole or applied only to the permitted subset with an explicit statement of which. *(SRS §24.1; MS §8.3)*

### F-35 Saved map views, deep linking and the unlocated drawer
**Statement.** Three capabilities that keep the map's context shareable and honest.

**Rules**
1. **Saved Map Views.** Extend Saved Filters to store category/status/field criteria **plus** active layer visibility **plus** an optional bounding extent, with **Personal vs Organization-Shared** visibility, editable and deletable.
2. **Deep Linking.** Shareable URLs (e.g. `/map?companies=id1,id2` or with `bbox`/`z`) load the map, center/fit the bounds, highlight the specified markers and open the details panel. Invalid or unauthorized IDs are reported, not silently ignored.
3. **Unlocated Records Drawer.** A collapsible drawer below the map lists every company with **no coordinates**, with links to edit or place them on the map, so unlocated records are never silently hidden. The count is always visible.
4. **Return to Previous View.** A map history action returns to the prior centre/zoom.

**Acceptance.** A shared deep link reproduces the same view and selection for a second authorized user; the unlocated count equals the difference between total and located records. *(SRS Feature 20, §24.3; MS §8.5)*

### F-36 Map-adjacent creation and history controls
**Statement.** The map supports creation and navigation actions in context.

**Rules.** **Add Company at Location** (a map click/context action that prefills exact coordinates); **Return to Previous View**; **Zoom to Selected Company**; **Open Selected Companies**; **Coverage Preview Map** showing which regions have offline tiles installed versus unavailable; a persistent **online/offline indicator** with the active offline datasets and uncovered regions; and the map must remain fully usable with downloaded data when the network is down.

**Acceptance.** "Add company at location" opens the form with the clicked coordinates in the correct order; with the network disabled, the coverage map distinguishes installed from uninstalled regions. *(SRS §27.1, §4.7; MS §8.6)*

---

## D-V — Offline map data management

### F-37 Dataset registry and management
**Statement.** A dedicated map-data manager governs every geographical dataset.

**Rules.** Dataset table shows name, format, type (basemap vs overlay), geographical coverage, zoom levels, file size, storage location, offline availability and last updated. Capabilities: import dataset from file; download an area/zoom range where an authorized source and licence allow; install; rename; enable/disable; prioritize layer order; view coverage/zoom/storage; select the active basemap; update/replace; remove; clear unused storage; view storage usage; **cancel download**; **retry import**; **Coverage Map**. Invalid or corrupt files are detected and explained. Duplicate downloads are avoided where possible.

**Acceptance.** Imported datasets survive restart and render offline with zero external requests. *(`AT-05`; SRS Feature 15; MS §8.6)*

### F-38 Pre-download storage estimator and licensing registry
**Statement.** Before downloading a regional/country package, the system computes and displays the **estimated storage footprint (MB/GB)** by zoom tier against available device storage, and maintains licensing metadata for every dataset.

**Rules.** The estimate is shown before the user commits; if the estimate exceeds available space the download is blocked with a clear explanation and options; every installed or downloadable dataset carries **source attribution, licence metadata, usage restrictions and download policy**; the licence is visible in the map data manager and on the map where required.

**Acceptance.** An oversized download attempt is refused pre-flight with the numbers shown; each dataset's licence is retrievable from the UI. *(SRS §28.2; MS §8.6)*

### F-39 Offline rendering formats and graceful engine fallback
**Statement.** Support the agreed offline formats and never crash on missing capability.

**Rules**
1. Formats: **MBTiles**, **PMTiles**, **GeoPackage**, **GeoJSON**, **KML/KMZ** (overlay), **GeoTIFF**; the manager distinguishes **basemaps** from **geographical overlays**. Release 1 must deliver **MBTiles and PMTiles first**, then the remainder (`DEC-13`).
2. **WebGL probe at startup.** If hardware/browser WebGL is unavailable, fall back to a 2D canvas/DOM renderer with a clear user notification rather than crashing or silently degrading. If an engine change is unavoidable it must be announced, not silent.
3. GeoJSON overlays alone do **not** count as offline basemap/tile support.
4. Supported raster/vector profiles and GeoTIFF rendering must be published as a compatibility matrix with sample datasets.

**Acceptance.** On a WebGL-disabled browser the app loads with a visible fallback message and a working map; a GeoTIFF dataset either renders per the published matrix or is refused with a documented reason. *(SRS Feature 17.2; MS §8.6; R-01)*

### F-40 Caching tile proxy and disk cache
**Statement.** Provide a server-side basemap tile proxy that caches tiles on disk, and browser-side tile caching.

**Rules.** Endpoint `/api/v1/tiles/...` fetches upstream on cache miss, stores on local disk with configurable limits/eviction, serves cached tiles offline with cache headers (`Cache-Control: max-age=86400`), and exposes cache statistics. Browser clients cache tiles in IndexedDB / Service Worker Cache Storage so previously viewed areas remain available offline **without** requiring a full manual MBTiles download. Provider terms are respected (`DEC-12`).

**Acceptance.** After browsing an area online, disconnecting and reloading renders previously viewed tiles from cache; cache stats reflect the stored tiles. *(SRS Feature 17.1)*

---

## D-VI — Offline persistence and synchronization

### F-41 Offline capability
**Statement.** With no connection, users can open the app (previously loaded), resume an authorized offline session, view locally stored companies and details, search and filter locally, view downloaded map data and layers, create and edit records against locally available published forms, save photos/documents locally, view pending sync operations, and keep working across app close and device restart.

**Rules.** The UI must distinguish offline-capable from online-only functions and must **never imply** that server-side administration, remote geocoding or remote data is available offline. A clear message appears when a function genuinely needs the internet.

**Acceptance.** The full offline demonstration in `AT-01`: register, edit, search and open previously stored attachments with the network disconnected and the app restarted. *(SRS §3.1; MS §9.1)*

### F-42 Local persistence
**Statement.** Web uses IndexedDB; desktop uses SQLite. Both persist records, form definitions/versions, lookup data, local attachments, the sync queue, device metadata and sync checkpoints.

**Rules.** Atomic transactions couple a local data change with its queue entry. Storage quota errors are handled with a warning **before** data loss is possible. A documented local cache policy exists, and storage usage is inspectable and clearable — with safeguards that distinguish disposable cache from unsynchronized user data. PWA requests persistent storage.

**Acceptance.** Killing the app mid-save never yields a record without its queue entry or a queue entry without its record. *(SRS §1.4.1–1.4.2; MS §9.2; `DEC-06`)*

### F-43 Synchronization protocol and durability
**Statement.** A durable, idempotent, cursor-based synchronization engine with automatic and manual modes.

**Queued operation payload (required fields)**
```json
{
  "operation_id": "operation-uuid",
  "entity_type": "company",
  "entity_id": "company-uuid",
  "operation": "update",
  "device_id": "device-uuid",
  "organization_id": "org-uuid",
  "base_version": 4,
  "local_version": 5,
  "changed_fields": { "field-003": 150 },
  "created_at": "2026-11-20T13:00:00Z"
}
```

**Workflow**
```text
User changes data
  -> Save to local DB + add operation to sync queue (atomic)
  -> Internet available?
       |-- No  --> operation stays Pending
       |-- Yes --> upload pending operations
                    -> server accepts?
                         |-- No  --> create Conflict/Error -> present resolution options
                         |-- Yes --> record server acknowledgement
                                       -> download server changes (cursor)
                                       -> update local DB + sync checkpoint
                                       -> display Synced
```

**Rules.** Idempotent push **and** pull; incremental sync with checkpoints; retry with exponential backoff for transient failures; **no silent data loss**; **no naive last-write-wins**; preserve record and attachment relationships; record outcome and server version; user-initiated **Sync Now** always available; configurable automatic sync (on reconnect, on startup, at a configurable interval, and batched after significant local edits); background sync where platform permits; display last successful sync, pending count, failed count and conflict count; retry failed operations individually with detailed error inspection; interrupted sync must recover (`SYN-014`).

**Record sync states.** `Synced` · `Pending` · `Syncing` · `Conflict` (plus `Local only` for never-synced records).

**Acceptance.** `AT-06`: two disconnected clients merge non-overlapping edits, same-field edits produce a side-by-side conflict, and an interrupted transfer retries idempotently without creating duplicates. *(SRS §8, Feature 14; MS §9.3)*

### F-44 Conflict detection and resolution
**Statement.** Conflicting changes are detected and resolved deliberately, never silently.

| Situation | Required behaviour |
| :--- | :--- |
| Different fields modified | Merge automatically where safe |
| Same field modified | Create a conflict for **manual, side-by-side** resolution |
| Record deleted remotely | Warn before retaining or discarding local edits |
| Record archived remotely | Same warning discipline as delete |
| Field removed remotely | Preserve historical values; flag local edits |
| Form version changed | Validate against compatible form versions |
| Attachment uploaded twice | Deduplicate automatically by checksum |
| Relationship changed | Conflict or documented merge rule; never silent loss |
| Repeating-section row edited in both | Row-level merge by stable row identity |
| Delete vs. edit (tombstone) | Deterministic, documented, retention-window based (`DEC-18`) |

**Conflict presentation.** Record identity and affected fields; **local value and server value side by side**; last modified user/device/time where available; base version and current versions; actions **Keep Local**, **Keep Server**, **Review Both**, and **Manual field merge** where supported; confirmation before applying; audit entry of the resolution.

**Rules.** The system must never silently discard either version. Roles permitted to resolve a conflict are defined (`DEC-16`).

**Acceptance.** A genuine same-field conflict shows both values with attribution; resolution is recorded in audit history; the losing version remains recoverable from history. *(`AT-06`; SRS §8.4, Feature 14.2; MS §9.4)*

### F-45 Attachment synchronization
**Statement.** A dedicated, durable **binary attachment queue** handles photographs and documents.

**Rules.** Chunked/**resumable** upload/download; exponential backoff; **SHA-256 checksum verification**; linked to the correct record; a company record must **not** be reported as fully `Synced` while required attachments are still pending; attachment sync progress displays independently; automatic deduplication by checksum; a configurable **Wi-Fi-only sync** option on compatible platforms; missing/corrupt attachments are detected and surfaced (not silently skipped).

**Acceptance.** Interrupting a 100 MB upload resumes without restarting from zero; the parent record stays `Pending` until its attachments are verified. *(SRS Feature 25.1; MS §9.5)*

### F-46 Synchronization UX and honest feedback
**Statement.** The UI must never misrepresent the state of a write.

**Rules.** Never show "Saved to server" for a local-only save — show **"Saved locally · Pending sync"** explicitly. **Pause/Resume Synchronization** controls exist. Clearing the pending queue is blocked without an explicit data-loss warning and authorization. The sync centre shows online/offline, pending operations, successfully synced records, failed operations, conflicts, last successful sync time, current sync state, operation history and detailed error messages. Notifications fire on sync completion, conflict detection and failures. Tombstone propagation prevents deleted records from resurrecting on other devices.

**Acceptance.** Every offline save reads as pending until the server acknowledges it; pausing sync stops uploads and the UI says so; attempting to clear the queue without authorization is refused and audited. *(SRS Feature 27.2, §14.1; MS §9)*

---

## D-VII — Import, export and geocoding

### F-47 Data import
**Statement.** Companies can be imported from CSV, XLSX, JSON, GeoJSON, KML, KMZ (and ZIP packages containing supported datasets) through a guided wizard.

**Normative wizard**
1. Choose file and destination organization.
2. Analyze file: detect format, structure, fields, records; report parsing problems.
3. **Map fields**: match incoming columns to standard fields or existing custom fields, or create new fields where permitted; ignore columns explicitly; save reusable **mapping templates**; safe type-conversion preview.
4. Choose coordinate columns and their order, and the source coordinate reference system where applicable.
5. Select default category/status and the target form version.
6. Validate required fields, data types, coordinates, relationships and uniqueness.
7. **Detect duplicates** using configurable rules (internal ID, external ID, exact name + address, email, telephone, other selected fields, optional proximity matching) — never auto-merge on similar names alone.
8. Choose duplicate handling: **Skip**, **Update existing**, **Import as separate record**, or **Review individually**.
9. Preview final changes and counts.
10. Confirm and execute transactionally (or by a documented batch strategy).
11. Report imported, skipped, duplicate, failed and warning counts.
12. Provide a **downloadable row-level error report** (row number, field, invalid value, reason, suggested correction) and a rollback/recovery path for partial failure.

**Job statuses.** `Uploaded` → `Analyzing` → `Awaiting field mapping` → `Validating` → `Ready` → `Processing` → `Completed` / `Completed with errors` / `Failed` / `Cancelled`.

**Rules.** Unsupported columns are never silently discarded — they are mapped to custom fields or listed in the import report. Import supports dynamic company fields (B-5.13). Import is permission-gated by `data.import`. Large imports run as jobs with progress and cancellation.

**Acceptance.** `AT-08`: each format imports with mapping and duplicate checks and produces a correct report; a deliberately corrupt row yields a precise error while valid rows commit per the chosen policy. *(SRS Feature 12, §11; MS §10.2)*

### F-48 Data export
**Statement.** Records export to CSV, XLSX, JSON, GeoJSON, KML and KMZ, with scope, field and attachment control.

**Rules.** Scopes: all authorized companies; selected; filtered; by category; within a selected geographical area (bbox). Formats: **CSV** (tabular, coordinates plus dynamic fields); **XLSX** (preserving field names, data types, and **multiple worksheets for repeating sections**); **JSON** (complete structured records, nested fields, custom attributes, attachment references); **GeoJSON** (`Point` and `Polygon` features with attributes as properties); **KML/KMZ** (locations, names, descriptions, marker styles where supported); **ZIP** (complete dataset bundle with attachments and images). Options: choose destination, include/exclude fields, include attachments, coordinate format, file naming. Exports read the current/selected form definition so **human-readable labels** appear in tabular exports while **stable field IDs** are preserved in structured exports. Permission-gated by `data.export`; sensitive fields excluded; large exports run as jobs with progress and a downloadable result.

**Acceptance.** An export re-imports cleanly (round trip) with custom fields intact; repeating sections appear as separate worksheets rather than dropped rows. *(`AT-08`; SRS Feature 11, §11.3; MS §10.3)*

### F-49 Offline city gazetteer and auto-geocoding
**Statement.** A built-in offline city gazetteer (city name → country + WGS84 coordinates) is embedded in both the backend and the client bundle.

**Rules.** **Offline city autocomplete** in the company form gives instant coordinate suggestions with no network; **auto-geocoding on write and import** populates latitude/longitude when a city is supplied without explicit coordinates, on create, on edit when the city changes, and on import; **explicit user coordinates always take precedence** and are never overwritten. An **extensible provider hook** allows optional online geocoding providers while the local gazetteer remains the zero-network default. Candidate results require confirmation (F-16.6).

**Acceptance.** Typing a city offline yields correct suggestions; saving with only a city yields populated coordinates; a hand-placed pin is never replaced by a gazetteer result. *(SRS Feature 16; `DEC-14`)*

### F-50 Full backup and safe restore
**Statement.** A complete organization backup can be created, verified, previewed, downloaded and restored — safely.

**Backup contents.** Manifest (schema/version, timestamp, organization identity, counts); organization profile and settings; companies with all standard and custom values; forms, sections, fields, rules and all published versions; categories, statuses and marker styles; attachment metadata **and binaries**; map dataset/layer metadata (actual map files only where size/licence permit and the user selects them); users/membership/role configuration **as security policy allows — never password hashes or secrets**; relevant audit history; relationships and repeating-section data; coordinate and source metadata; sync recovery metadata.

**Restore requirements.** Validate archive structure, manifest and supported schema version; reject **path traversal, unsafe filenames and unexpected executable payloads**; verify sizes and **SHA-256 checksums**; detect missing, duplicate or corrupt attachments; **preview** organization identity, record counts, form versions and conflicts before execution; offer **Restore to New Organization** as the **default non-destructive** option and a separately permissioned, explicitly confirmed replace/merge mode; run transactionally or staged with rollback/recovery; produce a **restoration report**; preserve relationships and attachment links; **never silently overwrite a live organization**; record the restore in the audit log; support **Cancel Restoration**, **View Restoration History** and **Download Restoration Report**.

**Acceptance.** `AT-09`: a ZIP backup restores into a clean/new organization with verified record counts, checksums and form associations; a tampered archive is rejected with the specific failure. *(SRS Feature 25.2, §21.2; MS §14)*

---

## D-VIII — Dashboard, settings, taxonomy and operations

### F-51 Executive dashboard
**Statement.** A landing overview of the selected organization, permission-filtered.

**Rules.** Total companies; located vs. unlocated count; active/inactive/archived counts; category distribution; status distribution; active forms and published versions; pending sync operations; unresolved conflicts; recent activity and recently updated companies; offline dataset and coverage summary; storage usage where available. **Quick actions:** Add Company, Open Map, View Companies, Create Form, Import Data, Export Data, Manage Offline Maps, Sync Now. Figures respect the selected organization and permissions, and **clearly distinguish local unsynchronized data from server-confirmed totals** when offline. Widget customization where practical.

**Acceptance.** Dashboard counts equal the corresponding list counts under the same permissions; offline, pending items are labelled as local. *(MS §5; SCR §3)*

### F-52 Settings hub, scoping and persistence
**Statement.** A centralized Settings area with **17 sections**, each persisting at an **explicit scope**.

**Scoping rule (normative).** Every setting must indicate and persist at its exact scope: **User-scoped** (theme, language, shortcuts, density), **Device-scoped** (local cache limits, Wi-Fi-only sync, offline map storage), **Organization-scoped** (forms, taxonomy, sync policy, retention). Document which settings are local-only versus organization-wide. **Unsaved settings must never be presented as saved.** Settings persist across restart and synchronize at the correct scope.

**The 17 sections** (contents in §E-21): (1) Organization Information · (2) User Preferences · (3) Users and Roles · (4) Company Categories · (5) Company Statuses · (6) Marker Colors and Icons · (7) Forms and Custom Fields · (8) Map Preferences · (9) Map Layers and Datasets · (10) Offline Map Storage · (11) Synchronization Settings · (12) Import/Export Settings · (13) Backup Settings · (14) Storage Management · (15) Appearance · (16) Language and Regional · (17) Security and Application Information.

**Rules.** Only settings the user may change are editable, with a visible explanation when read-only. Destructive settings changes (clear cache, change sync policy) require confirmation and must distinguish disposable cache from unsynchronized data.

**Acceptance.** Every tab persists across restart; a device-scoped setting does not leak to another device; an organization-scoped change is visible to a second user after sync. *(SRS §3.1–3.3, §26.2; MS §13)*

### F-53 Categories, statuses and marker styles
**Statement.** Administrators manage the taxonomy that drives classification and map styling.

**Rules.** Create, rename, edit, reorder, deactivate/archive, restore and delete categories and statuses; set colour, marker icon, optional description, style config (opacity/shape where supported) and sort position; define defaults for new records; **preview the marker**; prevent deletion of a category/status still in use (`409`) unless records are reassigned or an authorized migration runs; archiving a category **preserves historical associations**; configure which categories appear in legends and map filters; renames propagate transactionally to matching records; count of associated companies is visible.

**Acceptance.** Deleting an in-use category is refused with the count of affected records and an offered reassignment path; a rename is reflected everywhere including exports. *(MS §12; SCR §8)*

### F-54 Audit history and record history
**Statement.** An immutable, filterable, exportable activity trail, complemented by per-record history.

**Rules.** Events: login/security; organization/user/role changes; company create/edit/archive/restore/permanent-delete; form and field create/edit/publish/archive/restore; category/status changes; import/export jobs; backup and restore; sync operations and conflict resolutions; map dataset changes; settings changes. Each entry records actor, organization, action, entity type/ID, timestamp, device/source and a change summary — **never secrets or unnecessary personal data**. Audit history is read-only to ordinary users; export (CSV/JSON) only with `audit.view`. Filters: user, date range, action type, record type, company, organization. Also supports **Compare Record Versions**, **View Record History**, pagination.

**Acceptance.** An administrative action appears in the audit trail with the correct actor and timestamp; an ordinary user cannot edit or delete an audit row; a filter and export produce the exact matching subset. *(SRS Feature 27.2; MS §15)*

### F-55 Notifications centre
**Statement.** Per-user, organization-scoped in-app notifications.

**Rules.** Triggers: sync completion, sync failure, conflict detection, import/export job completion, backup completion, storage warnings and administrative/security events. Controls: individual mark-read, **Mark All Read**, unread count, navigation to the related screen. Notifications respect permissions (a user is never notified about data they cannot open) and persist across restart. Optional email digests are a setting, not a replacement for in-app records.

**Acceptance.** A conflict raised on another device produces a visible notification on sign-in; marking all read clears the badge and persists. *(SRS Feature 21.3; SCR §18)*

### F-56 Archive / recycle bin
**Statement.** A dedicated recovery centre for soft-deleted items.

**Rules.** Lists soft-deleted companies, archived forms, archived fields, and archived categories/statuses with who/when; **Restore** returns the item (revalidating dependencies and permissions); **Permanent Delete** is permission-gated, dependency-checked, explicitly confirmed and audited; bulk restore is supported. The recycle bin never exposes items across organizations or beyond the user's permission.

**Acceptance.** A soft-deleted company with attachments is restored intact from the bin; permanent delete of a record referenced by a repeating section is blocked with a reason. *(SRS Feature 21.2; MS §16)*

### F-57 Spatial queries and search modes
**Statement.** A complete spatial and textual search suite.

**Rules.** Text search across company names **and custom fields**; **current viewport / bounding-box (`bbox`)** queries; **radius/proximity** queries; **user-drawn polygon** queries; **administrative-area** queries when boundary datasets are loaded. Backed by **PostGIS spatial indexes** on the server and **R-Tree/SQLite spatial indexing** locally. Results are consistent between list and map, honour permissions and field-level restrictions, and work offline for locally available data. Query modes are exposed in the UI (§E-3.1) rather than being API-only.

**Acceptance.** A radius query and a polygon query return the same set online and offline for the same local data; a bbox query matches the current viewport. *(SRS §28.1; MS §8)*

---

## D-IX — Cross-cutting requirements

### F-58 Responsive behaviour and mobile usability
**Statement.** All screens work on desktop, laptop, tablet and mobile.

**Rules.** Collapsible navigation on small screens; tables adapt to card layouts without hiding primary actions; company details render as a full-screen panel or bottom sheet; essential map controls stay reachable; forms remain completable; **touch targets ≥ 44 px** on mobile; primary buttons are never hidden; the offline state is visible throughout. Breakpoint behaviour is specified in §E-26; state handling in §E-27.

**Acceptance.** At a 390 px viewport every primary action of every screen is reachable and operable. *(SRS Feature 22.2, §27.2; MS §19)*

### F-59 Keyboard shortcuts, help and diagnostics
**Statement.** Documented keyboard shortcuts, an offline-accessible help hub, and pre-auth diagnostics.

**Rules.** Shortcuts: `/` focuses global search; `n` adds a company (where permitted); `Escape` closes modals/drawers and exits full-screen. Shortcuts must **not** fire while typing in an input, textarea, select or content-editable element, and must be documented in-app. A **Help & Documentation** view (`/help`) is available **offline** and covers: overview, getting started, company registration, map usage, form builder, import/export, offline operation, synchronization, backup/restore, FAQ, keyboard shortcuts, and version/support information. A **public pre-auth diagnostics endpoint** (`POST /api/v1/diagnostics`) accepts boot environment reports (app version, storage availability flags, client errors, header presence) to aid troubleshooting when authentication or connectivity is broken.

**Acceptance.** Shortcuts work and are documented; `/help` loads with the network disabled; a failed boot can be diagnosed from a submitted report. *(SRS Feature 22; MS §4.2)*

### F-60 Form save modes, unsaved-changes guard and error-free input preservation
*(Consolidated here because it applies to every form in the product, not only companies.)*

**Statement.** Every form in the application provides save-mode parity, dirty-state protection, and value preservation on failure.

**Rules**
1. Save modes: `Save`, `Save and Close`, `Save and Add Another`, `Save as Draft` (where permitted), `Cancel`, `Reset`.
2. Navigating away from a dirty form raises an explicit **unsaved-changes confirmation** offering to stay, discard or save where possible.
3. Validation failure **always** preserves entered values, highlights offending fields and focuses the first error.
4. A failed save never leaves the form in a half-applied state (C-9.4).
5. `Cancel` discards against explicit confirmation; `Reset` restores defaults/last-saved state against explicit confirmation.
6. Every form reports its true persistence state: local-only, saved-to-server, or pending sync (F-46).

**Acceptance.** Filling a long form, failing validation and then fixing one field never requires re-entering the rest; navigating away with unsaved changes always prompts. *(SRS Feature 23.1; MS §6.2)*

---
---

# PART E — INTERFACE SPECIFICATION

Every screen is specified with the same structure so nothing is lost between documents:

| Element | Meaning |
| :--- | :--- |
| **Route(s)** | URL path(s) served by the screen |
| **Purpose** | Why the screen exists |
| **Layout** | Structural regions |
| **Controls** | Every control, in groups, with behaviour and permission |
| **States** | Loading / empty / error / success / offline behaviour |
| **Permission** | Required permission codes to enter and to act |
| **Offline** | What works without connectivity |
| **Acceptance** | What must be demonstrable |

**Universal rules that apply to every screen** (stated once, here, and not repeated):

1. **No dead controls.** Every visible control performs its advertised action (§E-22.1).
2. **Permission-aware visibility.** A control the user cannot use is not rendered (not merely disabled), except where disabling communicates a meaningful prerequisite — in which case a tooltip explains the prerequisite.
3. **Server enforcement.** Hiding a control never substitutes for API authorization (B-4.6).
4. **State completeness.** Every screen provides loading, empty, error, success and offline states (§E-27).
5. **Persistence honesty.** Nothing reports "saved" unless it reached its authoritative store; local-only writes say so (F-46).
6. **Unsaved-change protection.** Any screen holding unsaved input guards navigation (F-60.2).
7. **Destructive protection.** Archive is the default; permanent deletion is separate, confirmed and audited (§E-24).
8. **Keyboard and screen-reader access.** Every action is reachable and labelled (§B-9).
9. **Mobile parity.** Primary actions are never hidden at 390 px (§E-26).
10. **Consistency.** Shared components are reused from one library (§E-22.2).

---

## E-0 Application shell and global navigation

**Purpose.** The persistent frame that holds navigation, global search, connectivity, sync status, notifications, theme, settings and the profile menu.

### E-0.1 Layout

- **Left sidebar** (desktop, visible from `md`/768 px): collapsible between expanded (≈15 rem) and collapsed (≈4 rem) with a 150 ms transition; grouped sections; a footer with the signed-in user, organization and **Sign out**.
- **Header bar** (sticky, all breakpoints): brand and organization, organization switcher, global search, online/offline pill, last-sync text, **Sync now**, theme switch, notifications, settings shortcut, profile menu.
- **Mobile drawer** (below `md`): floating round **Quick navigation** button opening a scrim + slide-in drawer with the same grouped navigation.
- **Global overlays:** toast host (success/error/warning/info, 4 s auto-dismiss, `role="status"`), confirmation dialog host, and an error boundary that preserves unsaved work where possible.

### E-0.2 Sidebar navigation (grouped)

| Group | Item | Route | Permission gate |
| :--- | :--- | :--- | :--- |
| **Overview** | Dashboard | `/` | authenticated |
| | Interactive Map | `/map` | `companies.view` |
| | Companies | `/companies` | `companies.view` |
| | Company Categories | `/categories` | `companies.view` |
| **Build & Data** | Forms | `/forms` | `forms.view` |
| | Form Builder | `/form-builder` | `forms.edit` |
| | Map Data / Offline Maps | `/map-data` | `maps.manage` |
| | Import / Export | `/import-export` | `data.import` or `data.export` |
| **Operations** | Synchronization Centre | `/sync` | `settings.sync.manage` |
| | Users and Permissions | `/users` | `settings.users.manage` |
| | Organizations | `/organizations` | `settings.organization.manage` |
| | Backup and Restore | `/backup` | `settings.backup.manage` |
| | Audit History | `/audit` | `audit.view` |
| | Archive / Recycle Bin | `/archive` | `companies.view` |
| **System** | Notifications | `/notifications` | authenticated |
| | Settings | `/settings` | `settings.view` |
| | Help and Documentation | `/help` | authenticated |

Rules: sections render only when they contain at least one permitted item; the section containing the current route is force-opened; the Synchronization Centre item carries an amber badge with the queued-operation count when greater than zero; the active item is visually distinct; collapsed mode shows icons with tooltips.

### E-0.3 Header controls

| Control | Behaviour | Permission |
| :--- | :--- | :--- |
| Organization switcher | Rendered only when the user belongs to >1 organization; switch performs a full reload | authenticated |
| Global search | Placeholder `Search companies… ( / )`; Enter navigates to `/companies?search=<q>`; `/` focuses it | `companies.view` |
| Online/offline pill | Green "Online" / amber "Offline" from connectivity events | — |
| Last sync | "Last sync <time>" or "Not synced yet" | — |
| **Sync now** | Flushes the local queue; spinner while running; badge with queued count | `settings.sync.manage` |
| Theme switch | Toggles light/dark; icon swaps; persists at user scope | — |
| Notifications bell | Popover: pending-changes row, "All changes are synchronized" or "You are offline. Changes are saved locally.", link to `/notifications` | — |
| Settings | Link to `/settings` | `settings.view` |
| Profile menu | Name/email header; Notifications, My profile, Sign out (danger) | — |
| Sign out | Clears token/org + server cookie; clears sensitive local caches; offers **Export pending changes** if unsynced edits exist | — |

### E-0.4 Keyboard shortcuts
`/` focus global search · `n` new company (permission-gated) · `Esc` close modal/drawer, exit full-screen. Never fire inside text entry. See §E-25.

### E-0.5 States
Offline pill amber; pending badge persists; a banner states "You are offline. Changes are saved locally." — never "Saved to server". Sidebar items whose data is unavailable offline remain reachable but display an explanatory empty state rather than failing silently.

---

## E-1 Sign in and organization access (`/login`)

**Purpose.** Authenticate, resolve organization membership, and resume a previously authorized offline session.

**Layout.** Two-column on large screens (brand panel left, sign-in card ≈26 rem right); single column below `lg`.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Identity | Email / username | `type=email`, required, inline validation | public |
| | Password | Masked, required, `autocomplete="current-password"` | public |
| | **Show / hide password** toggle | Reveals/hides characters; state resets on blur | public |
| | Remember session | Where policy permits; does not weaken offline policy | public |
| Actions | **Sign in** | Submits; label becomes "Signing in…" with spinner; Enter submits | public |
| | **Forgot password** | Password-recovery flow **required** (reported gap §F-P05) | public |
| | Organization selection | Shown when the account belongs to multiple organizations | public |
| Recovery | Clear authentication error messages | Distinguishes wrong credentials from deactivated account | public |
| | **Offline sign in** | Permitted only for pre-authorized devices per `DEC-10`; explains the policy | public |

**States.** Loading (button spinner); error (inline banner, never a native alert); success (navigate to the default landing page for the user, §E-21 tab 2); offline (a visible badge plus the offline-session explanation); session expired (return here **without** discarding a preserved draft).

**Acceptance.** A wrong password and a deactivated account produce distinct messages; an authorized device can sign in with the network disabled; the recovery flow works end-to-end.

---

## E-2 Dashboard (`/`)

**Purpose.** Organization health at a glance plus fast navigation, permission-filtered.

**Layout.** Page header + quick-action grid; KPI row; two-column area (distribution and recent activity); conditional conflicts card; sync and coverage summary.

| Group | Control / element | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Header | Title, description | Static | authenticated |
| | **All companies** | Navigates to `/companies` | `companies.view` |
| | **Form builder** | Navigates to `/form-builder` | `forms.edit` |
| | **Add Company** | Navigates to the company form | `companies.create` |
| KPI cards | Total / active / inactive / archived companies | Counts scoped to the organization; click-through to filtered list | `companies.view` |
| | Located vs. unlocated | Unlocated count links to the unlocated drawer | `companies.view` |
| | Active forms / published versions | Click-through to `/forms` | `forms.view` |
| | Pending sync / unresolved conflicts | Labels **local-pending** distinctly from server totals; "needs attention" | authenticated |
| | Storage usage / offline coverage | Where available | authenticated |
| Content | Recently added / recently modified companies | Each row links to the record | `companies.view` |
| | Distribution by category | Proportional bars using taxonomy colours; "Uncategorized" fallback; empty state | `companies.view` |
| | Distribution by status | As above | `companies.view` |
| | Geographic distribution summary | Counts by country/region | `companies.view` |
| | Recent activity | Actor, action, time; links to audit where permitted | `audit.view` or summary only |
| | **Unresolved conflicts** card | Appears only when open conflicts exist; **Review** links to `/sync` | `settings.sync.manage` |
| Quick actions | Open Map · Companies · Categories · Import/Export · Sync Centre · Backup · Create Form · Manage Offline Maps | Each navigates, each permission-gated | per action |
| Customization | Widget show/hide and order | Persists at **user** scope (F-52) | authenticated |

**States.** Loading (skeleton cards with a screen-specific caption); empty (organization with no data shows onboarding guidance, not zeros alone); error (per-card fallback so one failure cannot blank the page); offline (all cards render from local data, with pending counts explicitly local).

**Acceptance.** Counts equal the corresponding filtered list counts; with the network off, pending figures are labelled local and never presented as server truth.

---

## E-3 Interactive Map (`/map`)

**Purpose.** The primary spatial workspace: visualize, select, create and act on companies geographically.

**Layout.** Header (title, located/unlocated counts, engine selector, style selector, **Add company**) · optional left company list · map canvas with overlay toolbars · optional right details panel · below-map unlocated drawer · coverage indicator.

### E-3.1 Header and toolbar controls

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Header | Located / unlocated counts | "`<n>` located · `<n>` without coordinates" | `companies.view` |
| | Map engine selector | Leaflet / MapLibre; WebGL probe with visible fallback message | authenticated |
| | Map style selector | Basemap choices where licensed; attribution shown | authenticated |
| | **Add company** | Opens the form; shortens to "Add" below `sm` | `companies.create` |
| Navigation | **Zoom in (+) / Zoom out (−)** | Step zoom within min/max | authenticated |
| | **Zoom to selected company** | Frames the selected marker | `companies.view` |
| | **Fit all companies / Fit filtered** | Frames all markers passing current filters | `companies.view` |
| | **Reset map view** | Returns to the default centre/zoom (`DEC`-defined, e.g. 42.6977, 23.3219 · z11) | authenticated |
| | **Return to previous view** | Map history back | authenticated |
| | **Fullscreen** | Enters/exits; preserves centre, zoom, rotation, filters, selection | authenticated |
| | **Rotate left / Rotate right** | Continuous rotation; angle displayed | authenticated |
| | **Reset north / orientation** | Returns to north-up | authenticated |
| Display | **Show / hide markers** | Toggles the marker layer only (never the data) | authenticated |
| | **Show / hide labels** | Permanent marker labels | authenticated |
| | **Show clusters** | Cluster display on/off | authenticated |
| | **Change map style** | Basemap switch | authenticated |
| | **Show / hide company list** | Left column | `companies.view` |
| | **Open / close layers panel** | Layer manager (opacity, order, enable, zoom-to-extent, remove from view) | authenticated |
| Selection | **Select company** | Click or list row | `companies.view` |
| | **Select multiple** | Modifier-click or selection mode | `companies.view` |
| | **Select all visible** | All filtered markers in view | `companies.view` |
| | **Clear selection** / **Invert selection** | As named | `companies.view` |
| | **Select by rectangle** | Drag a box | `companies.view` |
| | **Select by polygon** | Draw a freeform area | `companies.view` |
| | **Select by geographical area** | When boundary datasets are loaded | `companies.view` |
| | **Open selected companies** | Opens the list filtered to the selection | `companies.view` |
| Marker actions | **Add company at location** | Context action prefilling coordinates in (lat, lng) order | `companies.create` |
| | **View / Edit company**, **Center on marker**, **Copy coordinates**, **Open details** | Per-action | `companies.view` / `companies.edit` |
| Measurement | **Measure distance** · **Measure area** · **Clear measurement** | Geodesic; m/km, m²/ha/km²; works offline and during rotate | authenticated |
| Filters | **Apply / Clear / Save / Load / Edit / Delete filter** | Same filter model as the list; pills for saved filters | `companies.view` / `companies.edit` to save |
| Readouts | Live **Lat / Lng** (≥5 dp), **Zoom level**, **Scale bar**, **North arrow** | Continuous updates | authenticated |
| Coverage | **Coverage preview map** · offline dataset indicator · uncovered-region warning | Distinguishes installed vs unavailable regions | authenticated |
| Bulk | **Bulk edit / categorize / change status / archive / export** | Applied to the selection, permission-gated and confirmed | per action |

### E-3.2 Marker and popup behaviour

- Marker shows category colour + icon/initials, optional label, clear selected state, raised z-order, and must remain distinguishable without colour.
- **Hover** shows a compact tooltip (name · category · city). **Click** selects, opens the compact popup, highlights the row in the list, and (desktop) opens the details panel.
- **Popup contents:** name; category and status chips; short description; address; telephone; email; website; coordinates; primary image; configured summary fields. Footer actions: **View full details**, **Edit** (permission), **Center**, **Copy coordinates**, **Delete** (permission), **Close**.
- **Clusters** show a count and the dominant category colour; clicking zooms to expansion; overlapping identical coordinates support **spiderfy** or a selectable company list.
- **List ↔ map sync:** the same filters govern both; selecting in one highlights the other.

### E-3.3 States
Loading (map placeholder + progress); empty (no companies → prompt to add; no tiles → explicit "no offline coverage for this area"); error (tile failure leaves a clean canvas, not broken images; engine failure falls back visibly); offline (basemap from installed packs; a persistent offline indicator; unavailable operations clearly marked); unsynced (markers for local-only records are visibly distinct or flagged in the panel).

**Acceptance.** `AT-04` plus: every control performs its action; every marker sits on its stored coordinate; rotation preserves geometry; mobile keeps every primary map action reachable.

---

## E-4 Company details panel (right sidebar / mobile sheet)

**Purpose.** The canonical full view of one company record. Opened from a marker, a list row, a deep link, or "View full details".

**Layout.** On desktop ≥ `lg`: a 20 rem right sidebar within the map screen, or a full page at `/companies/:id`. On tablet/mobile: a **full-screen panel or bottom sheet** with a drag handle and a close action.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Header | Logo, name, category chip, status chip, registration number | Static; chips use taxonomy colours | `companies.view` |
| | Sync state badge | `Synced` / `Pending` / `Syncing` / `Conflict` / `Local only` | `companies.view` |
| Sections | General information | Standard fields | field-level |
| | Contact details | Telephone, email, website as actionable links | field-level |
| | Address and coordinates | Address block; coordinates to ≥5 dp with format selector | field-level |
| | Custom form fields | Grouped by form section, in configured order | field-level |
| | Repeating information | Contacts/branches as read-only tables with per-row detail | field-level |
| | Internal notes | Hidden entirely when restricted | field-level |
| Actions | **Edit** | Opens the form in edit mode | `companies.edit` |
| | **Center on map** | Pans/zooms to the marker | `companies.view` |
| | **Copy coordinates** · **Copy address** · **Copy link** | Clipboard with a toast confirmation | `companies.view` |
| | **Open website** · **Call** (`tel:`) · **Send email** (`mailto:`) · **Get directions** (external link where supported) | Safe launch | `companies.view` |
| | **View history** · **Compare versions** | Record history (F-54) | `audit.view` or record-level |
| | **Archive** / **Restore** / **Delete** | Confirmed; archive default; delete permission-gated | `companies.archive` / `companies.delete` |
| Photographs | Thumbnail gallery | Click opens the lightbox | field-level |
| | Lightbox: **Previous / Next**, **Close**, zoom | Keyboard arrows supported | field-level |
| | **Upload / Replace / Reorder / Remove** | Permission-gated; reorder persists | `companies.edit` |
| | **Download all attachments** | ZIP of permitted files | `companies.view` |
| Documents | List: name, type, size, upload date | **Open** / **Download** / **Replace** / **Remove** | per action |
| Metadata | Created by/at, modified by/at, device/source, version | Read-only | `companies.view` |
| Navigation | **Close**, **Back to list / map** | Preserves prior filters and selection | authenticated |

**States.** Loading (skeleton, not a blank panel); not found / deleted (`404` state with a path back); archived (visible banner + Restore); conflict (banner with a link to resolution); attachment missing (explicit "file unavailable — needs re-sync" rather than a broken thumbnail); restricted (restricted fields absent, not greyed).

**Acceptance.** Every permitted field is reachable in ≤2 clicks from the map; no restricted value appears in the DOM or the API payload; mobile renders the sheet with all primary actions.

---

## E-5 Companies list (`/companies`)

**Purpose.** Tabular management of records with search, filtering, sorting, selection and bulk actions.

**Layout.** Header (title, count, **Add company**, **Import**, **Export**) · saved-filter pill row · toolbar (search, filters, column chooser, sort, refresh, page size) · table (or mobile cards) · pagination · bulk action bar when a selection exists.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Toolbar | **Add company** | Opens the create form | `companies.create` |
| | Search | `q` across names and custom fields; debounced; URL-synced | `companies.view` |
| | Filters | Category, status, country, region, city, custom fields; combinable; multi-select | `companies.view` |
| | **Clear filters** | Resets all filters and the search | `companies.view` |
| | **Sort** | Any sortable column, asc/desc | `companies.view` |
| | **Column chooser** | Show/hide columns; persists at user scope | `companies.view` |
| | **Page size** | Configurable; persists | `companies.view` |
| | **Refresh** | Reloads from the API and merges local pending records | `companies.view` |
| | **Import** / **Export** | Navigate to / trigger import-export | `data.import` / `data.export` |
| Saved filters | Pills | One-click apply of a named filter; **Save / Load / Edit / Delete filter** | `companies.view` (+ `companies.edit` to save) |
| Selection | Row checkbox · **Select all** · **Deselect all** · **Invert selection** · **Select by filter** · **Select by area** | Selection count always visible | `companies.view` |
| Bulk bar | **Bulk edit** · **Bulk categorize** · **Bulk change status** · **Bulk archive** · **Bulk export** · **Bulk delete** | Confirmed; permission-gated; partial-permission selections report exactly which rows were skipped | `companies.edit` / `companies.archive` / `companies.delete` / `data.export` |
| Row | **Open details** · **Edit** · **Duplicate** · **Archive** · **Restore** (if archived) · **Open on map** · **Copy link** | Per row, permission-gated | per action |
| Row state | Archived / unsynced / conflicted indicators | Visually distinct, with a legend | `companies.view` |
| Navigation | **Open on map** (row or bulk) | Carries the current filter to `/map` | `companies.view` |

**Columns (default set, all configurable):** Company · Category · Registration number · Status · Country · Region · City · Telephone · Email · Last modified · Sync status.

**States.** Loading (skeleton rows); empty (distinguishes "no records yet" from "no records match these filters" — the latter always offers **Clear filters**); error (banner with retry); offline (local records only, with a "showing local data" indicator); large dataset (pagination or virtualization; never load all rows into memory).

**Acceptance.** A filtered, sorted, column-customized view restores exactly after reload; search returns in < 500 ms on the reference dataset; archived/conflicted rows are unmistakable; mobile shows cards with primary actions intact.

---

## E-6 Company create / edit form (`/companies/new`, `/companies/:id/edit`, modal or full page)

**Purpose.** Register or edit a company against the organization's published form version.

**Layout.** Full-page (preferred for long forms) or modal; sectioned form with a sticky action bar; collapsible sections; a map picker panel; an attachments panel; a validation summary at the top on failure.

### E-6.1 Sections

| Section | Contents |
| :--- | :--- |
| **A — General Information** | Company name (required), category, status, registration number, description, establishment date, tags |
| **B — Contact Information** | Telephone, email, website, contact person, additional contacts (repeating) |
| **C — Address and Location** | Country, region, city, street, building, postal code, latitude, longitude, **Choose location on map**, **Clear coordinates**, accuracy/source metadata |
| **D — Photographs and Documents** | Company logo, main photograph, additional photographs, documents; upload/replace/remove; previews |
| **E — Custom Fields** | All fields of the record's published form version, by section, including conditional fields, repeating sections, calculated fields and validation |
| **F — Internal Information** | Internal notes, tags, administrative information — permission-gated |

### E-6.2 Controls

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Save | **Save** | Validates then writes atomically; reports true persistence state | `companies.create` / `companies.edit` |
| | **Save and close** | Save, then return to the previous screen | as above |
| | **Save and add another** | Save, then open a fresh form with defaults | `companies.create` |
| | **Save as draft** | Where permitted; drafts are clearly marked and excluded from "complete" counts | per policy |
| | **Cancel** | Confirms if dirty, then discards | as above |
| | **Reset** | Confirms, then restores defaults/last-saved state | as above |
| Location | **Choose location on map** | Opens the picker; click sets a pin; coordinates fill in (lat, lng) order | `companies.create`/`edit` |
| | Latitude / Longitude inputs | Numeric, bounded, order explicit, error on out-of-range | as above |
| | **Clear coordinates** | Empties both fields and removes the pin | as above |
| | City autocomplete | Offline gazetteer suggestions; selecting one may populate coordinates (F-49) | as above |
| | Address lookup | Online candidates requiring **explicit confirmation**; never overwrites a confirmed pin | as above |
| Attachments | **Upload logo / photograph / document** · **Add** · **Replace** · **Remove** · **Preview** · **Download** | Queued locally when offline | `companies.edit` |
| Repeating | **Add contact** · **Remove contact** · **Add repeating entry** · **Remove repeating entry** | Honours min/max rows | `companies.edit` |
| Field-level | Per-field visibility and editability | Restricted fields absent or read-only with an explanation | field permissions |
| Feedback | Validation summary | Lists every error with links to each field; **all entered values preserved** | — |
| | Autosave draft (where enabled) | Local only; labelled as local | — |

### E-6.3 Rules
1. The form renders the record's published version; if a newer version exists, an explicit **migration preview** is offered, never applied silently.
2. Conditional logic runs live and identically offline.
3. Coordinate validation `-90…90` / `-180…180` on blur and on save.
4. Leaving a dirty form always prompts (F-60.2).
5. A validation failure **never** clears input and **never** loses attachments already queued.
6. On success, the map marker and list row update immediately without a full page reload.
7. The record's sync state is shown in the header ("Saved locally · Pending sync" when offline).

**Acceptance.** `AT-01`: create a record with custom fields, coordinates and images offline; it appears on the map immediately, survives restart with zero server calls, and reads as pending. Editing an existing record of an older form version is offered, not forced, into migration.

---

## E-7 Company categories and statuses (`/categories`)

**Purpose.** Manage the taxonomy that drives classification, filters and marker styling.

**Layout.** Two tabs (Categories | Statuses); table with reorder handles; right-side editor drawer for create/edit; marker preview.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| List | Columns: name, description, marker colour, marker icon, number of associated companies, status, last modified | Sortable; searchable | `companies.view` |
| | **Add category / status** | Opens the editor | `settings.categories.manage` / `settings.statuses.manage` |
| | Edit · Rename · **Change colour** · **Select icon** · **Preview marker** | Live preview using the real marker renderer | as above |
| | **Reorder** | Drag or move up/down; position persists | as above |
| | **Archive** · **Restore** | Preserves historical record associations | as above |
| | **Delete (when safe)** | Blocked `409` when in use, with the count of affected records and a reassignment/migration path | as above |
| | Filter / search | By name and state | `companies.view` |
| Statuses | Same set plus status colour and workflow ordering | Default status for new records | `settings.statuses.manage` |
| Legend | Configure which categories appear in legends and map filters | Persists at organization scope | `settings.categories.manage` |

**States.** Empty (prompt to create the first category); in-use delete (explicit refusal with counts); archived (visible under a "show archived" toggle).

**Acceptance.** A rename propagates to records, filters, legends and exports; deleting an in-use category is refused with the affected count; archiving preserves associations.

---

## E-8 Forms management (`/forms`)

**Purpose.** Lifecycle management of every organization form.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| List | Columns: form name, description, version, number of fields, publication status, created date, last modified | Draft vs. published visually distinct (badge + row treatment) | `forms.view` |
| Actions | **Create form** | Creates a draft and opens the builder | `forms.create` |
| | **Open form builder** | Navigates to `/form-builder` with the form loaded | `forms.edit` |
| | **Edit draft** · **Preview** · **Publish** · **Duplicate** · **Archive** · **Restore** | Each confirmed where consequential | `forms.edit` / `forms.publish` / `forms.create` / `forms.delete` |
| | **View version history** · **Compare versions** | Version list with publisher and timestamp; diff of added/renamed/archived fields | `forms.view` |
| | **Set as default form** for new records | Organization-scoped setting | `forms.publish` |
| States | Draft-only, published, archived, no forms | Clear empty state linking to create | — |

**Acceptance.** Publishing creates an immutable version and the record keeps working; a published form cannot be edited in place; version history and comparison are readable.

---

## E-9 Dynamic form builder (`/form-builder`)

**Purpose.** The most critical administrative surface: design, validate, version and publish the company form without code.

**Layout.** Three panels plus a top toolbar.

### E-9.1 Builder toolbar

| Control | Behaviour | Permission |
| :--- | :--- | :--- |
| Form name (editable) | Rename the form | `forms.edit` |
| **Save draft** | Persists the draft; does not affect published records | `forms.edit` |
| **Preview** | Renders the form as a user will see it, including conditions and validation | `forms.view` |
| **Publish** | Freezes an immutable version; confirms with a summary of changes; records publisher | `forms.publish` |
| **Unpublish** | Only if the versioning policy allows; otherwise not rendered | `forms.publish` |
| **Version history** · **Compare versions** | History list; field-level diff | `forms.view` |
| **Controlled migration** | Preview → validate → execute → report, with rollback | `forms.publish` + migration permission |
| **Archive** · **Restore** | Confirmed; historical record values are retained | `forms.delete` |

### E-9.2 Left panel — Field Library

Grouped, searchable palette. Selection from the library inserts into the canvas.

| Library group | Field types |
| :--- | :--- |
| **Basic** | Short text · Long text · Integer · Decimal · Currency · Percentage · Date · Time · Date and time · Yes/No |
| **Selection** | Single-choice dropdown · Multiple-choice dropdown · Radio group · Checkbox group · Rating · Matrix/Grid |
| **Contact and location** | Email · Telephone · URL/website · Address · Geographic coordinates · Latitude · Longitude · Map location (picker) · Location · Geofence (centre + radius) · Geographical area/polygon |
| **Media** | Image upload · Photo · File attachment · Document attachment · Signature |
| **Advanced** | Formula/calculated · Relationship/linked record · Multiple relationship · Lookup/reference · Repeating section · Auto-increment · UUID · Barcode · QR code · Colour picker · Duration · Time zone · Tags · Rich text · User/person reference · Created/Modified date · Created by/Modified by |
| **Classification** | Status · Priority/Importance · Type · Area |
| **Layout (non-data)** | Section divider · Heading/instructional text |

Full per-type definitions: **Appendix G-1**.

### E-9.3 Centre panel — Form Canvas

| Control | Behaviour |
| :--- | :--- |
| **Add section** | Creates a collapsible section |
| **Rename section** · **Reorder section** · **Collapse/expand** · **Duplicate section** · **Archive section** | Section lifecycle; archiving a section requires handling its fields explicitly |
| **Add field** | Inserts the chosen type with sensible defaults |
| **Drag to reorder** · **Move up / Move down** | Reordering is keyboard-accessible as well as pointer-based |
| **Move field between sections** | Explicit control, not drag-only |
| **Edit / rename / duplicate field** | Inline or via the properties panel |
| **Delete field from draft** | Non-destructive to published forms and stored values |
| **Archive field** | Preserves historical values; requires dependency resolution |
| **Add repeating section** | Inserts the group with min/max row configuration |
| **Preview conditional logic** | Highlights which fields appear for a given set of answers |
| Field-state indicators | Required, hidden-by-condition, archived, formula, restricted — visually distinct and never colour-only |

### E-9.4 Right panel — Field Properties

| Property group | Properties |
| :--- | :--- |
| Identity | Field label · internal `field_key` · immutable field UUID (read-only, copyable) · field type (read-only after creation, or with an explicit conversion path) · section · display order |
| Presentation | Description/help text · placeholder · default value · prefix/suffix · width/columns · visibility |
| Behaviour | Required (static or conditional) · editable/locked · disabled · searchable · filterable · sortable · groupable · unique · popup/list visibility |
| Validation | Min/max length · min/max value · decimal precision/rounding · regex pattern with message · allowed file types, max size, max count · date bounds · option-set restriction · custom message |
| Type-specific | Currency code · date/time format and timezone · dropdown options (label + **stable value**) · min/max selections · rating scale/style · formula expression + dependencies · relationship target + cardinality + delete behaviour · repeating child fields + min/max rows · matrix rows/columns · geofence radius default |
| Logic | Conditional visibility rules · conditional required rules · dependency list and dependants |
| Advanced | **Configure validation** · **Configure conditions** · **Configure default** · **Test formula** (sandboxed dry run) · **Add / edit / remove dropdown option** · **Configure relationship** |

### E-9.5 Rules
1. Removing a field from a draft never deletes historical values (B-5.5; F-08).
2. Publishing requires: no unresolved dependency errors, no circular formulas, all option sets valid, and at least one required identifier field.
3. Version comparison lists added, renamed, reordered, archived and removed fields with a summary count of affected records for each removal.
4. The builder must be usable **offline** only if offline form administration is explicitly supported; otherwise it must clearly state that publishing requires connectivity (`DEC-17`).

**Acceptance.** A designer with only Form Manager permissions can build, preview, test and publish a form containing every required field type; publishing v2 with a renamed label leaves v1 records intact (`AT-02`); archiving a populated field preserves values (`AT-03`).

---

## E-10 Map data / offline maps (`/map-data`)

**Purpose.** Install, govern and audit every geographical dataset and its licensing.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Dataset table | Columns: name, format, type (basemap/overlay), coverage, zoom levels, file size, storage location, offline availability, last updated | Sortable/filterable | `maps.manage` |
| Import | **Import dataset** | File selection → validation → progress → completion/error; supports MBTiles, PMTiles, GeoPackage, GeoTIFF, GeoJSON, KML/KMZ | `maps.import` |
| Download | **Download dataset** | Area + zoom selection → **storage estimate** → confirm → progress → pause/resume → cancel → retry; licence shown before download | `maps.download` |
| Manage | **Enable / disable** · **Prioritize / reorder** · **Rename** · **Set active basemap** · **Update / replace** · **View coverage** · **View details** · **Remove layer from view** | Removing from the view never deletes the dataset | `maps.manage` |
| Delete | **Delete dataset** | Confirmed; deletes the stored file; separate from removing from view | `maps.delete` |
| Storage | **View storage usage** · **Clear unused map storage** · available space | Shown with the estimator | `maps.manage` |
| Coverage | **Coverage map** | Regions installed vs. unavailable | `maps.manage` |
| Licensing | Source attribution, licence metadata, usage restrictions, download policy per dataset | Read-only but always visible | `maps.manage` |
| States | Importing, downloaded, disabled, corrupt/invalid, insufficient space | Each with a specific explanation and next action | — |

**Acceptance.** An imported pack renders offline after restart with zero external requests (`AT-05`); an oversized download is refused pre-flight with figures; a corrupt file is explained, not silently rejected.

---

## E-11 Import / export (`/import-export`)

**Purpose.** Move data in and out safely, with mapping, validation, duplicate handling and reporting.

**Layout.** Two clearly separated sections (Import | Export), plus a job history list.

### E-11.1 Import section

| Step | Controls |
| :--- | :--- |
| 1. Select | **Select file** · **Upload file** · destination organization · format detection (CSV, XLSX, JSON, GeoJSON, KML, KMZ, ZIP) |
| 2. Analyze | Parsing progress · detected structure and record count · parsing warnings |
| 3. Map | Column-to-field mapping (standard fields and custom fields) · **create new field** where permitted · **ignore column** (explicit) · coordinate column/order and source CRS · default category/status · target form version · **save mapping template** · **load template** |
| 4. Validate | Per-row validation results · error count · warning count |
| 5. Duplicates | Matching rules (ID, external ID, name + address, email, telephone, custom fields, optional proximity) · per-row decision or a bulk rule (**Skip** / **Update existing** / **Import as separate** / **Review individually**) |
| 6. Preview | Final change counts: create / update / skip / fail |
| 7. Execute | **Confirm import** · progress · **Cancel import** · **Retry failed import** |
| 8. Report | Imported / skipped / duplicate / failed / warning counts · **Download error report** (row, field, value, reason, suggested correction) · **View import history** |

### E-11.2 Export section

| Control | Behaviour |
| :--- | :--- |
| Scope | All · Selected · Filtered · By category · Within a selected area (bbox) |
| Format | CSV · XLSX · JSON · GeoJSON · KML · KMZ · ZIP (with attachments) |
| Fields | Include/exclude specific fields; sensitive fields excluded by policy |
| Options | Coordinate format · attachment inclusion · file name · destination |
| Run | Progress · completion · **Download export** · large exports run as jobs |
| History | **View export history** with status, counts and re-download |

### E-11.3 States
Uploading · analyzing · awaiting mapping · validating · ready · processing · completed · completed with errors · failed · cancelled. Every terminal state names exactly what happened and links to the report.

**Acceptance.** `AT-08`: each format imports with mapping and duplicate checks and produces a correct report; a round-trip export re-imports with custom fields and coordinates intact; unsupported columns are reported, never dropped silently.

---

## E-12 Synchronization centre (`/sync`)

**Purpose.** Make the state of every queued change visible and resolvable.

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Summary | Online/offline · pending operations · successfully synced records · failed operations · conflicts · last successful sync · current state | Live counters | `settings.sync.manage` |
| Actions | **Sync now** | Flushes the queue | `settings.sync.manage` |
| | **Pause synchronization** / **Resume synchronization** | Suspends/resumes uploads; state is unmistakable | `settings.sync.manage` |
| | **Retry failed operations** | Individual or bulk replay | `settings.sync.manage` |
| | **View pending items** · **View failed operations** · **View sync history** | Filterable lists with error detail | `settings.sync.manage` |
| | **Clear pending queue** | Blocked without an explicit data-loss warning and authorization; audited | `sync.manage` + confirmation |
| Conflicts | **View conflicts** · **Compare versions** · **Resolve conflict** | Side-by-side local vs. server, with attribution and version numbers | `settings.sync.manage` |
| Resolution | **Keep local** · **Keep server** · **Review both** · **Manual field merge** | Per field where a merge is supported; confirmation before applying; audited | `settings.sync.manage` |
| Attachments | Separate attachment queue view with progress, per-file status, retry, checksum state | Independent of record status | `settings.sync.manage` |
| Diagnostics | Detailed error messages · operation history · device identity · cursor/checkpoint | Read-only | `settings.sync.manage` |

**States.** Idle · syncing (progress with counts) · paused · offline · conflict open (blocking indicator in the header too) · failed (per-item error with a retry path).

**Acceptance.** `AT-06`: two disconnected clients merge non-overlapping edits; same-field edits produce a deliberate side-by-side resolution that is audited; a record with a pending attachment never shows `Synced`.

---

## E-13 Users and permissions (`/users`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Member list | Columns: name, email, organization, role, account status, last login | Sortable/searchable | `settings.users.manage` |
| Member actions | **Add user** · **Invite user** · **Edit user** · **View user** · **Change role** · **Assign/override permissions** · **Remove role** · **Activate** · **Deactivate** · **Suspend access** · **Reactivate access** · **Reset password** · **Revoke sessions** · **Remove from organization** | Each consequential action confirmed; session revocation immediate | `settings.users.manage` |
| Sessions | **Active sessions viewer** per user (device, platform, last seen) with **Revoke** | Supports remote revocation (`DEC-10`) | `settings.users.manage` |
| Roles | List roles with user counts and permission counts | — | `settings.roles.manage` |
| Role actions | **Create role** · **Rename** · **Duplicate role** · **Edit permissions** · **Assign users** · **Remove users** · **Archive** · **Restore** | Role editor renders all 34 codes grouped by domain (Appendix G-2) | `settings.roles.manage` |
| Overrides | Per-user allow/deny overrides with a visible explanation of precedence | Precedence must be documented in the UI | `settings.roles.manage` |
| Field-level | Per-field view/edit restriction editor | Applies to UI, export, search and API | `settings.roles.manage` |
| User fields | First name, last name, email, telephone, photo, organization, role, status, preferred language | Validation: unique email | `settings.users.manage` |
| States | No members beyond the owner; deactivated user; locked account | Clear explanations | — |

**Acceptance.** A user cannot escalate their own permissions; a revoked session is rejected on the next request; a role with an unenforced permission code is treated as a defect and surfaces in QA (§F-P05).

---

## E-14 Organizations (`/organizations`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| List | Organization name, slug, status, member count, created | For users with multi-org rights | `settings.organization.manage` |
| Actions | **Create organization** · **Edit** · **View** · **Change logo** · **Change name** · **Edit details** · **Manage members** · **Invite members** · **Remove members** · **Deactivate** · **Reactivate** · **Archive** | Deletion blocked while non-empty; export and retention required first | `settings.organization.manage` |
| Profile fields | Name, logo, registration number, type, country, region, city, address, telephone, email, website, description, default language, time zone, date format, currency | Mirrors §E-21 tab 1 | as above |
| Administration | Manage users · roles · permissions · categories · forms · map settings · storage · backups · view organization activity | Each links to its screen | per target |
| Danger zone | **Delete organization** | Explicit confirmation, typed confirmation, export requirement, audit entry | `settings.organization.manage` |

**Acceptance.** Creating an organization seeds 4 roles, 14 categories and 5 statuses; deleting a populated organization is refused with a reason; profile changes persist and propagate to scope-correct consumers.

---

## E-15 Backup and restore (`/backup`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Backup list | Columns: created, organization, size, included data categories, status, actions | Filterable | `settings.backup.manage` |
| Create | **Create backup** | Runs as a job with progress; produces a manifest and checksums | `backup.create` |
| | **Download backup** · **View backup contents** · **Verify backup** | Contents viewer shows entity counts and versions; verify recomputes checksums | `backup.create` |
| | Retention setting | Keeps N archives (§E-21 tab 13) | `settings.backup.manage` |
| Restore | **Select backup file** · **Validate backup** · **Preview contents** | Validation rejects traversal, unsafe names, executables; preview shows organization identity, record counts, form versions, conflicts | `backup.restore` |
| | **Restore destination** | **Restore to new organization** (default, non-destructive) or **Replace/merge existing** (separately permissioned, explicitly confirmed) | `backup.restore` |
| | **Confirm restore** · **Restoration progress** · **Cancel restoration** | Staged with rollback | `backup.restore` |
| | **Completion report** · **Download restoration report** · **View restoration history** | Per-restore audit trail | `backup.restore` |
| States | Idle · creating · verifying · invalid archive (specific reason) · restoring · completed · failed with rollback confirmed | — | — |

**Acceptance.** `AT-09`: a full ZIP backup restores into a clean/new organization with verified counts, checksums and form associations; a tampered archive is rejected with the precise failure and no data is touched; a live organization is never silently overwritten.

---

## E-16 Audit history (`/audit`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Table | Columns: date and time, user, action, record type, record identifier, organization, result | Sortable; paginated | `audit.view` |
| Filters | User · date range · action type · record type · company · organization | Combinable; applied to the table and to exports | `audit.view` |
| Inspect | **View activity** · **Search activity** · **View record history** · **Compare versions** | Read-only detail drawer per event | `audit.view` |
| Export | **Export audit report** (CSV/JSON) | Exports exactly the filtered set | `audit.view` |
| Protection | Immutability | Ordinary users cannot edit or delete entries; attempts are audited | — |

**Acceptance.** Every consequential action in Parts D and E produces an attributable audit row; a filtered export matches the on-screen set; no secrets appear in any entry.

---

## E-17 Archive / recycle bin (`/archive`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Tabs | Companies · Forms · Fields · Categories · Statuses | Each lists soft-deleted items with who/when | `companies.view` / `forms.view` |
| Actions | **Restore** (single and bulk) | Revalidates dependencies and permissions; never overwrites newer data silently | `companies.archive` / `forms.edit` |
| | **Permanent delete** (single and bulk) | Dependency check, affected-record disclosure, explicit confirmation, audit entry | `companies.delete` / `forms.delete` |
| Detail | **View** archived record detail | Read-only view of the archived record including values and attachments | `companies.view` |
| States | Empty bin; item with blocking dependencies (explained) | — | — |

**Acceptance.** A soft-deleted company with attachments restores intact; permanent deletion with live dependencies is refused with a specific reason.

---

## E-18 Notifications (`/notifications`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| List | Notification rows: kind, title, body, time, read state, deep link to the related screen | Grouped by date; unread first | authenticated |
| Actions | **Mark as read** · **Mark all read** · **Open related item** | Badge in the header updates immediately and persists | authenticated |
| Filter | All / unread / by kind (sync, conflict, import, export, backup, storage, admin) | — | authenticated |
| Scope | Per user, per organization | Never shows notifications for records the user cannot open | — |
| Preferences | Per-kind enable/disable and optional email digest | Stored at user scope (§E-21 tab 2) | authenticated |

**Acceptance.** A conflict raised on another device appears on sign-in; mark-all-read clears the badge and persists across restart.

---

## E-19 Help and documentation (`/help`)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Topics | Getting started · Adding a company · Categories and statuses · Building a form · Working offline · Import and export · Backups · Permissions · Map controls · Measurement · Synchronization and conflicts · Backup and restore · FAQ | Offline-accessible content, packaged with the app | authenticated |
| Shortcuts | Keyboard shortcut reference (`/`, `n`, `Esc`) rendered as keycaps | Consistent with the implementation | authenticated |
| About | Application version, build, environment, support contact, coordinate reference | Read-only | authenticated |
| Diagnostics | **Report a problem** submitting environment details to `/api/v1/diagnostics` | Works pre-auth and offline (queued) | public |

**Acceptance.** `/help` loads with the network disabled; the documented shortcuts match actual behaviour; a diagnostics report can be submitted when login is broken.

---

## E-20 User profile and preferences (`/users` profile, `/settings` tab 2)

| Group | Control | Behaviour | Permission |
| :--- | :--- | :--- | :--- |
| Profile | Name · email · profile photograph · organization memberships · assigned roles | Read/limited edit | authenticated |
| Security | **Change password** · session list · **Sign out other sessions** · optional MFA enrolment | Password policy enforced | authenticated |
| Preferences | Default landing page · preferred language · appearance · notifications · keyboard shortcut reference | Stored at user scope | authenticated |
| Actions | **Save** · **Cancel** · **Sign out** | Confirmation on unsaved changes | authenticated |

**Acceptance.** Profile and preference changes persist across devices at user scope and never leak into organization settings.

---

## E-21 Settings (`/settings`)

**Purpose.** The centralized configuration hub — 17 tabs, each with an explicit scope. Only settings the user may change are editable, with a visible explanation when read-only.

| # | Tab | Contents | Scope |
| :-: | :--- | :--- | :--- |
| 1 | **Organization Information** | Organization name, registration number, type, country, region, city, address, telephone, email, website, description, default language, time zone (IANA), date format, currency (ISO 4217), logo/branding, default map view, coordinate display preference | Organization |
| 2 | **User Preferences** | Default landing page · preferred language · notification preferences (sync finished, unresolved conflicts, import/export, backup, storage) · email digest toggles | User |
| 3 | **Users and Roles** | Summary of members and roles with a link to `/users` | Organization (link) |
| 4 | **Company Categories** | Taxonomy manager restricted to categories | Organization |
| 5 | **Company Statuses** | Taxonomy manager restricted to statuses | Organization |
| 6 | **Marker Colors and Icons** | Colour and icon editing for categories and statuses, with live **Preview marker** | Organization |
| 7 | **Forms and Custom Fields** | Default form for new records · publishing permissions · field naming and validation policy · historical version display · migration permissions · field/version counts with a link to `/forms` | Organization |
| 8 | **Map Preferences** | Default map style · default zoom (1–19) · default position (`lat,lng`) · default marker size · default coordinate format (decimal/DMS/DDM/UTM) · default measurement units (metric/imperial) · toggles: marker labels, clustering, metric scale bar, live cursor coordinates · default visible layers · saved-view sharing policy · rotation behaviour | Organization (device-overridable subset) |
| 9 | **Map Layers and Datasets** | Dataset count and active count with a link to `/map-data` | Organization (link) |
| 10 | **Offline Map Storage** | Enable offline mode · automatic cache management · store attachments for offline use · offline map storage · **offline storage limit (MB)** · clear cached assets · view storage usage | **Device** |
| 11 | **Synchronization Settings** | Automatic synchronization on/off · sync interval (minutes) · synchronize attachments · retry failed operations · conflict notifications · **Wi-Fi-only sync** · manual sync | Organization + Device |
| 12 | **Import / Export Settings** | Maximum import file size (MB) · default export format · detect duplicates on import · validate coordinates on import · mapping templates | Organization |
| 13 | **Backup Settings** | Backup retention (number of archives) · automatic backups · verify backups after creation · backup notifications · create/restore/download/history/verify shortcuts | Organization |
| 14 | **Storage Management** | Storage quota (MB) · warn at 80% usage · compress attachments · clear cache (**distinguishes disposable cache from unsynchronized data**) · usage breakdown | **Device** |
| 15 | **Appearance** | Light/dark/system · accent colour · sidebar collapsed by default · map panel layout · table density · font size | User |
| 16 | **Language and Regional** | Language · region · number format · date format · currency · first day of week · time zone display | User + Organization |
| 17 | **Security and Application Information** | Password policy · session management and timeout · login security · active sessions · audit settings · optional MFA; **read-only** application version, organization name/ID, storage engine, coordinate reference, support contact | Organization (info tab read-only) |

**Behaviour rules**
1. A single **Save settings** action persists the tab (or the whole document) transactionally; a spinner shows during save; success and failure are explicit.
2. Read-only users see an amber explanation of the missing permission rather than a disabled form with no reason.
3. Device-scoped settings never travel through organization sync; user-scoped settings follow the user across devices.
4. **Settings must actually control behaviour.** A setting rendered in the UI that no component reads is a defect (§F-P05, item 3), not a placeholder.
5. Unsaved settings are never presented as saved; leaving with unsaved changes prompts.

**Acceptance.** Every tab persists across restart; a device-scoped change does not appear on another device; an organization-scoped change reaches a second user after sync; every rendered setting demonstrably affects behaviour.

---

## E-22 Cross-screen control standards

These standards apply to every screen in Part E and are the acceptance test for "no dead controls".

### E-22.1 Global action inventory (must exist wherever applicable)

`Home / Dashboard` · `Back` · `Forward` · `Refresh` · `Save` · `Save and close` · `Save and add another` · `Cancel` · `Reset` · `Edit` · `View` · `Add new` · `Duplicate` · `Archive` · `Restore` · `Delete` · `Permanently delete` · `Search` · `Filter` · `Clear filters` · `Sort` · `Group` · `Select all` · `Deselect all` · `Select visible` · `Invert selection` · `Select by area` · `Bulk edit` · `Bulk categorize` · `Bulk change status` · `Bulk archive` · `Bulk export` · `Export` · `Import` · `Print` · `Download` · `Upload` · `Copy` · `Copy coordinates` · `Copy address` · `Copy link` · `Paste` · `Undo` / `Redo` (only where safely reversible) · `Help` · `Close` · `Expand` / `Collapse` · `Fullscreen` · `Settings` · `Sign out`

**Rule.** An action is rendered only where it is meaningful and permitted; when rendered, it must work.

### E-22.2 Reusable input components

| Group | Components |
| :--- | :--- |
| **Text** | Single-line · multiline · password (with **show/hide**) · search · email · telephone · URL · rich text · masked/serial |
| **Numeric** | Integer · decimal · currency · percentage · duration · port · rating; min/max and increment/decrement steppers |
| **Date and time** | Date · time · date-time · date range · time zone selector |
| **Selection** | Dropdown · searchable dropdown · multi-select dropdown · checkbox · checkbox group · radio group · toggle switch · multi-select list with **select all / deselect all** · matrix/grid |
| **Geographical** | Country selector · region selector · city selector (offline autocomplete) · address input · latitude · longitude · coordinate picker · **choose on map** · geofence radius · polygon draw |
| **Files** | Upload photo · upload document · upload multiple · replace · remove · preview · download · drag-and-drop zone with progress |
| **Classification** | Status selector · priority selector · type selector · area selector · tags/chips |
| **Common properties (every input)** | Label · placeholder · description/help · required/optional indicator · validation rule · error message · default value · disabled state · read-only state · **clear (×)** · character limits · min/max · unit suffix · tooltip |

### E-22.3 Control design requirements

1. Every control states its permission requirement, its validation, whether it needs confirmation, its online/offline behaviour, its success and failure feedback, its audit event and whether it is reversible. *(This is a documentation obligation per control in the developer's UI specification — the source requires it explicitly.)*
2. Icon-only controls carry an `aria-label` and a tooltip.
3. Loading controls show a spinner and disable re-submission.
4. No control changes data without feedback; no control silently fails.

---

## E-23 Permission matrix (screen × permission)

| Screen | View requires | Mutating actions require |
| :--- | :--- | :--- |
| Dashboard | authenticated | none (navigation only) |
| Interactive Map | `companies.view` | `companies.create` (add at location), `companies.edit`, `companies.archive`, `companies.delete`, `data.export` |
| Company details | `companies.view` + field-level | `companies.edit`, `companies.archive`, `companies.delete` |
| Companies list | `companies.view` | `companies.create`, `companies.edit`, `companies.archive`, `companies.delete`, `data.import`, `data.export` |
| Company form | `companies.view` | `companies.create` / `companies.edit` |
| Categories & statuses | `companies.view` | `settings.categories.manage`, `settings.statuses.manage` |
| Forms | `forms.view` | `forms.create`, `forms.edit`, `forms.publish`, `forms.delete` |
| Form builder | `forms.view` | `forms.edit`, `forms.publish`, `fields.create`, `fields.edit`, `fields.archive`, `fields.remove` |
| Map data | `maps.manage` | `maps.import`, `maps.download`, `maps.delete`, `settings.map.manage` |
| Import / export | `data.import` / `data.export` | `data.import`, `data.export` |
| Sync centre | `settings.sync.manage` | `sync.manage` |
| Users & permissions | `settings.users.manage` | `settings.users.manage`, `settings.roles.manage` |
| Organizations | `settings.organization.manage` | `settings.organization.manage` |
| Backup & restore | `settings.backup.manage` | `backup.create`, `backup.restore` |
| Audit history | `audit.view` (`settings.audit.view` for admin view) | `audit.view` |
| Archive | `companies.view` | `companies.archive`, `companies.delete`, `forms.delete` |
| Notifications | authenticated | authenticated (own records only) |
| Settings | `settings.view` | per-tab (`settings.organization.manage`, `settings.categories.manage`, `settings.statuses.manage`, `settings.map.manage`, `settings.sync.manage`, `settings.backup.manage`, `settings.audit.view`, plus user-scoped self-service) |
| Help | authenticated | `POST /diagnostics` public |

---

## E-24 Selection, removal and deletion rules

| Concept | Rule |
| :--- | :--- |
| **Selection** | Single · multiple · select all · deselect all · **invert** · select by filter · select by geographical area. The active count is always visible. |
| **Remove from view** | Distinct from delete: removing a layer from the map, a column from a table, or a filter pill never destroys data. |
| **Remove from draft** | Deleting a field from a draft never touches published forms or stored values. |
| **Remove an attachment** | Permission-gated, confirmed, audited; the record is not otherwise affected. |
| **Remove a user from an organization** | Confirmed; revokes access immediately; historical attribution is preserved. |
| **Archive (default)** | Non-destructive for companies, categories, statuses, forms and fields; preserves history and relationships; records actor and time; reversible. |
| **Permanent deletion** | Separate action and separate permission. Requires: dependency check → affected-record disclosure → explicit confirmation (typed confirmation for organizations and bulk deletes) → audit entry. Blocked when dependencies exist unless an approved reassignment/retention path is chosen. Never deletes unsynchronized local changes without warning and a recovery path. |
| **Bulk operations** | Apply the same safeguards; report exactly which items were affected and which were skipped and why. |

---

## E-25 Keyboard shortcuts

| Key | Action | Constraint |
| :--- | :--- | :--- |
| `/` | Focus global company search | Never inside input/textarea/select/contenteditable |
| `n` | New company | Requires `companies.create`; not while typing |
| `Esc` | Close the topmost modal/drawer; exit full-screen | Always available |
| `←` / `→` | Previous/next image in the lightbox | Only within the lightbox |
| `Tab` / `Shift+Tab` | Standard focus traversal; modals and drawers trap focus | Must work in every dialog |
| `Enter` | Submit the focused form | Never in a multiline textarea |
| Arrows on reorder controls | Move a field/section up/down | Keyboard alternative to drag-and-drop |

Shortcuts must be documented in `/help` and must never conflict with assistive technology or browser defaults.

---

## E-26 Responsive rules

| Breakpoint | Behaviour |
| :--- | :--- |
| **≥ 1280 px (desktop)** | Expanded sidebar; map + left list + right details panel simultaneously; full data tables |
| **1024–1279 px (`lg`)** | Sidebar available; details panel overlays the map; tables retain most columns |
| **768–1023 px (`md`)** | Collapsed icon sidebar; map list becomes a toggle; tables drop low-priority columns via the column chooser |
| **< 768 px (mobile)** | Hamburger/quick-nav drawer; tables become **cards**; details become a **full-screen sheet or bottom sheet**; map controls stack and remain reachable (≥44 px targets); filters collapse behind a "Filters & list" toggle; **primary actions are never hidden**; forms become single-column with a sticky save bar |

The offline/online state must remain visible at every breakpoint.

---

## E-27 Screen state requirements (loading, empty, error, success, offline)

| State | Required behaviour on every screen |
| :--- | :--- |
| **Loading** | Skeleton or progress with a screen-specific caption; never a blank white area; no layout jump |
| **Empty** | Title, one-line explanation, and a primary action where relevant. Distinguish "nothing exists yet" from "nothing matches the current filters" (the latter always offers **Clear filters**) |
| **Error** | Inline banner with the server's message, a retry action, and a stable screen (never a browser alert) |
| **Partial failure** | Degrade per-card/per-section; one failing panel must not blank the screen |
| **Success** | Immediate feedback via toast and/or inline state change; the affected data updates without a full reload |
| **Offline** | Persistent, unmistakable offline indication; local data still shown; online-only actions explained; no misleading success messages |
| **Permission denied** | The action is absent; if the user reaches a screen without permission, a clear explanation with a path back — never a silent redirect |
| **Storage full** | Blocked writes explained with cleanup actions offered |
| **Conflict** | Non-blocking banner plus a path to resolution; never silently overwritten |

---

## E-28 Interface acceptance checklist

Before any screen is accepted, all fifteen must be demonstrable:

1. Every navigation item opens the correct screen.
2. Every button performs its intended, documented action.
3. Every input saves and validates its value.
4. Every dropdown and selection control works, including search and multi-select.
5. Tables support search, filtering, sorting and pagination where appropriate.
6. Loading, empty, error and success states exist and are correct.
7. Permissions control both screen access and every action within it.
8. Offline and online states are clearly distinguished everywhere.
9. All settings persist after a restart.
10. Destructive actions are protected by dependency checks and confirmation.
11. Visual design is consistent (components, spacing, typography, iconography).
12. All screens work on desktop and mobile at the specified breakpoints.
13. Existing data is never lost or silently altered by a UI action.
14. Keyboard-only navigation completes every primary task.
15. **Screenshots or a recorded demonstration exist for every major screen.**

---
---

# PART F — QUALITY, ACCEPTANCE AND DELIVERY

## F-P01 Definition of Done (per ticket)

A ticket is done only when **all twelve** are true:

1. Implemented as specified.
2. Permissions enforced **on the backend** (not merely hidden in the UI).
3. Validation implemented on client **and** server.
4. Errors handled with unsaved input preserved and a next step offered.
5. Unit tests pass.
6. Integration/end-to-end tests pass.
7. Offline behaviour verified.
8. Migrations included.
9. API documentation updated.
10. UI tested (including mobile breakpoint).
11. No regressions in previously accepted behaviour.
12. Evidence recorded per §F-P04.

**Status vocabulary** (the only accepted states for a requirement):

| Status | Meaning |
| :--- | :--- |
| **Implemented and evidenced** | Built, reachable, tested, evidence attached |
| **Partially implemented** | Built with a named, documented gap |
| **Not implemented** | Not built |
| **Not applicable** | Excluded with **written justification and owner approval** |

A claim of "implemented" without evidence is reported status, not acceptance.

## F-P02 Functional test groups

Twelve groups must be covered by automated or recorded tests:

1. **Form Builder** — all 60+5 field types; add/remove/archive/reorder; sections; conditional logic; formulas; repeating; versioning; migration.
2. **Company Management** — create/edit/duplicate/archive/restore/delete; multi-location; attachments; search; filters.
3. **Map and Markers** — rendering, positioning, clustering, popups, details, styling.
4. **Map Navigation** — wheel zoom, drag pan, buttons, rotation, full-screen, scale, north arrow, measurement.
5. **Coordinates and Projections** — validation, formats (DD/DMS/DDM/UTM), picker, gazetteer, no silent swapping.
6. **Import** — every format, mapping, validation, duplicates, rollback, error reports.
7. **Export** — every format, scopes, field selection, round trip, large jobs.
8. **Offline Persistence** — restart survival, quota handling, local attachments, tile cache.
9. **Synchronization and Conflict Resolution** — push/pull, idempotency, conflicts, attachments, retry, tombstones.
10. **Multi-User Permissions** — role matrix, overrides, field-level, denial auditing.
11. **Security and Isolation** — auth, session, cross-tenant, upload safety, restore safety, rate limiting.
12. **Large-Dataset Performance** — 10,000 markers, 100,000 records, search and save targets.

## F-P03 Critical end-to-end acceptance scenarios (AT-01 … AT-09)

| ID | Scenario | Pass criteria |
| :--- | :--- | :--- |
| **AT-01** | **Offline company lifecycle** | Offline client creates a company with custom fields, coordinates and images; the marker appears immediately; everything survives an offline restart with **zero server calls**. |
| **AT-02** | **Dynamic form lifecycle** | Create/configure/reorder/preview/publish a form; register a company; publish v2 with a new field and a renamed label; the v1 record remains intact with explicit migration behaviour. |
| **AT-03** | **Safe field removal** | Archive a populated field → historical values remain; attempt permanent delete with dependencies → blocked unless explicitly resolved and authorized. |
| **AT-04** | **Map interaction and accuracy** | Wheel zoom, buttons, drag, touch, full-screen, rotation, north arrow, scale, coordinates, reset, popup and details all work with exact coordinate alignment. |
| **AT-05** | **Offline map persistence** | Import a dataset with bounds and zoom range → disconnect → restart → the map renders offline with zero external requests and flags uncovered regions. |
| **AT-06** | **Two-client sync and conflict** | Non-overlapping offline edits merge safely; same-field edits trigger side-by-side comparison without silent overwrite; interrupted transfers retry idempotently. |
| **AT-07** | **Organization and permission isolation** | Two organizations with distinct roles tested against the API; unauthorized cross-tenant and restricted actions are denied **and audited**. |
| **AT-08** | **Import/export round trip** | Import CSV, XLSX, JSON, GeoJSON, KML/KMZ with mapping, duplicate checks and error reports; export filtered/selected records with custom fields and re-import cleanly. |
| **AT-09** | **Backup and restore** | A full ZIP backup (companies, forms/versions, attachments) restores cleanly into a test/new organization with verified record counts, checksums and form associations. |

## F-P04 Mandatory 27-point end-to-end verification checklist

1. Create an organization and configure its profile.
2. Create users, assign roles and verify permission blocks.
3. Create a form containing every required field type.
4. Configure validation, conditional visibility, a formula, a relationship and a repeating section.
5. Publish the form and verify immutable version behaviour.
6. Register a company using the dynamic form.
7. Select coordinates on the map and enter them manually (verify WGS84 and field order).
8. Add, view, replace and remove photos/documents per permissions.
9. Open the company from both marker and list and verify all details.
10. Search, filter, sort, save a filter and reload it.
11. Multi-select companies and run bulk actions.
12. Archive and restore a company, keeping history and attachments.
13. Import every format, map fields, detect duplicates and review errors.
14. Export all, filtered and selected records in every format.
15. Disconnect the network, restart, and verify records, forms, attachments and maps.
16. Create and edit offline and verify the durable queue.
17. Reconnect and sync idempotently including attachments.
18. Trigger a genuine conflict and test Keep Local / Keep Server / merge.
19. Install and test every offline map format and zoom tier.
20. Create a ZIP backup and inspect contents and checksums.
21. Restore to a new organization and verify data and attachments.
22. Test replace/merge restore safeguards and rollback.
23. Verify audit rows for administrative and data actions.
24. Attempt unauthorized API calls and verify `403` denial.
25. Verify Organization A cannot read or modify Organization B data.
26. Test the desktop installer: install, launch, offline use, update, uninstall/reinstall.
27. Test storage-full, network drop, malformed files, corrupt attachments and interrupted operations.

**17-point production release acceptance checklist:** desktop client works · web/PWA client works · multi-user access works · multi-org isolation passes · configurable permissions enforced · dynamic field creation and naming works · all field types work · edit/rename/reorder/archive/remove fields work · historical values preserved · form versioning works · companies and attachments work · map markers and popups match coordinates · zoom/pan/rotate/fullscreen/scale/north-arrow work · map layers and online/offline datasets work · offline CRUD + auto/manual sync + conflict resolution work · settings and audit history work · DB migrations and backup/restore verified.

## F-P05 Minimum acceptance evidence (9 fields per item)

Every accepted item requires an evidence record containing:

1. Requirement / ticket ID
2. Build / environment (commit, OS, browser, DB)
3. Test steps and expected result
4. Actual pass/fail result
5. Automated output or demonstration artefact (log, video, screenshot)
6. Permission and organization context used
7. Online / offline conditions
8. Known limitations or defects
9. Reviewer and sign-off date

## F-P06 Reported implementation status and known gaps (to be verified and closed)

> **Read this section as a work list, not as acceptance.** It consolidates the developer-reported baseline (dated 2026-11-20/21) and the as-built specification's own defect register. Every item requires independent evidence; none of it reduces scope.

### F-P06.1 Reported as implemented (unverified)
Web client (React/TS PWA), FastAPI backend, JWT + RBAC with organization isolation, Leaflet map with clustering, coordinate picker, company details panel with photo gallery and documents, form builder with a **20-type** library plus versioning and field archival, IndexedDB offline queue and sync centre with Keep Local / Keep Server, six-format import/export, JSON and ZIP backup with attachments, audit trail, **7 passing backend tests**, 13 Playwright suites, zero-error production build.

### F-P06.2 Reported as partial or pending
Tauri desktop installers; PostgreSQL + PostGIS (SQLite used in the build); MBTiles/PMTiles/GeoPackage/GeoTIFF tile serving (only GeoJSON overlays working); drag-and-drop form reordering; formula evaluation engine; repeating-section sub-table UI; interactive import column-mapping wizard; duplicate-detection UI; category/marker style admin UI; background attachment sync queue; configurable auto-sync interval; map rotation; saved filter presets.

### F-P06.3 Concrete defects to remediate before production

**A. Data-safety (critical)**
1. Implement a real ZIP **database/storage restore worker** (the reported build validates the manifest only).
2. Add automatic online/timer sync-queue flush so behaviour matches the UI copy.
3. Add per-organization token auth to `/mbtiles/{id}/tiles` and `/map-datasets/{id}/geojson`.
4. Strip demo credentials and enforce a strong `JWT_SECRET` in production.
5. Clear IndexedDB `companies`/`forms` stores on sign-out and warn before site-data loss.

**B. Scale, security and migration**
6. Add server pagination/search (`limit`, `offset`, `q`) on `GET /companies`.
7. Adopt Alembic migrations instead of additive columns.
8. Enforce unique `(form_id, version)`.
9. Sanitize uploaded attachment filenames (basename + UUID prefix).
10. Add login rate limiting, token revocation, and auth/denial audit events.
11. Wire or remove the **8 unenforced permission codes** (`fields.create/edit/remove`, `maps.download/delete`, `settings.audit.view`, `settings.map.manage`, `settings.sync.manage`).

**C. Functional completeness**
12. Wire all **17 Settings tabs** to live behaviour (map defaults, sync interval, offline quota, appearance). *As-built reports no screen reads a settings key except taxonomy.*
13. Implement full upload/canvas/lookup logic for media, auto-number, UUID, signature, relationship and organizational-lookup fields.
14. Persist computed formula values on save.
15. Add Audit History filters, pagination and export.
16. Activate Tauri desktop installers and verify against live PostgreSQL/PostGIS.
17. Activate the `company_locations` and `devices` tables.
18. Implement password reset (no reset endpoint exists in the reported build).
19. Reconcile the field-type catalogue: reported **20** implemented vs. **61** in the build's own test count vs. **60 + 5** in the specification. The specification governs; the phasing is `DEC-01`.

**D. Documentation and evidence**
20. Provide screenshots or a recorded demonstration of every major screen (§E-27 item 15).
21. Produce the 17 required handover deliverables and the live Requirements Traceability Matrix (§F-P11).

## F-P07 Module catalogue (M01–M12)

| Module | Scope and dependencies | Completion gate |
| :--- | :--- | :--- |
| **M01 — Platform Foundation** | React/TS shared UI, Tauri shell, PWA, CI, test harness, migrations | Both clients build; local adapters and backend pass tests |
| **M02 — Identity, Organizations and Permissions** | Auth, membership, users, roles, overrides, field-level permissions, audit *(deps: M01)* | Unauthorized calls rejected; cross-tenant isolation verified |
| **M03 — Settings and Configuration** | Scoped organization, user, device, form, map, storage, sync and app settings *(deps: M02)* | Authorized-only edits persist and synchronize correctly |
| **M04 — Dynamic Form Builder** | Forms, sections, 60+5 fields, validation, logic, formulas, repeating, versions, archive/delete *(deps: M02, M03)* | Publish v1/v2; old records remain readable and safely migratable |
| **M05 — Company Management** | Dynamic forms, CRUD, multi-location, categories/statuses, attachments, search/filters *(deps: M04)* | Offline CRUD works and renders immediately on map and list |
| **M06 — Interactive Map** | Engine (with fallback), layers, markers, clustering, popups, controls, selection *(deps: M05, M07)* | All markers align to stored WGS84; all controls tested |
| **M07 — Map Data Management** | Dataset registry, MBTiles/PMTiles/GeoPackage/GeoTIFF/GeoJSON, storage estimator, licensing | Installed datasets work offline after restart; coverage clear |
| **M08 — Search and Spatial Analysis** | Text/custom-field search, filters, radius, bbox, polygon and administrative-area queries *(deps: M05, M06)* | Queries pass online and offline with spatial indexes |
| **M09 — Import/Export** | CSV/XLSX/JSON/GeoJSON/KML/KMZ/ZIP, mapping, duplicates, preview, async jobs *(deps: M04, M05, M07)* | Round trips preserve attributes and coordinates; errors recoverable |
| **M10 — Offline Persistence and Sync** | Durable queue, devices, push/pull, cursors, idempotency, conflict UI, attachments/forms *(deps: M02, M04, M05)* | Two disconnected clients merge safe edits and surface true conflicts |
| **M11 — Backup, Restore and Audit** | Encrypted ZIP backups, content preview, checksum verify, restore-to-new-organization, audit log | Clean-environment restore preserves all records, forms and attachments |
| **M12 — Release Engineering and QA** | Security, performance, accessibility, cross-platform tests, signed installers, PWA, documentation *(deps: all)* | All 27 E2E checks and evidence gates approved |

## F-P08 Backlog — EPIC A–J (129 tickets)

| EPIC | Scope | Ticket range |
| :--- | :--- | :--- |
| **A — Project Infrastructure** | React+TS monorepo, Tauri shell, PWA, shared UI components, FastAPI backend, PostgreSQL+PostGIS, SQLite persistence, IndexedDB persistence, automated tests and CI, migration framework | `ARC-001`–`ARC-010` |
| **B — Authentication and Permissions** | Auth, organizations, memberships, roles, overrides, field-level permissions, session policy, audit of denials | `AUTH-001`–`AUTH-…` |
| **C — Settings** | Organization, users, roles, categories, statuses, forms, map, offline, sync, import/export, backup, storage, appearance, language, security, application info | `SET-001`–`SET-009`+ |
| **D — Dynamic Form Builder** | Models, creation, field creation (UUIDs), renaming, type selector (60+5), configuration, reordering, sections, removal, archiving, permanent deletion, validation, conditional logic, repeating sections, formulas, relationships, preview, versioning, publishing, permissions | `FRM-001`–`FRM-020` |
| **E — Company Management** | Company DB, dynamic registration form, offline creation, editing, soft deletion, duplication, archiving/recovery, dynamic search, custom-field filters, attachments, categories/statuses, company history | `CMP-001`–`CMP-012` |
| **F — Interactive Map** | Engine integration, offline rendering, markers, marker popup, detail panel, wheel zoom, panning, zoom controls, full-screen, coordinates, rotation, north arrow, scale, clustering, layers, geographic search, location picker, map styles | `MAP-001`–`MAP-018` |
| **G — Map Data Management** | Dataset registry, MBTiles, GeoPackage, PMTiles, GeoTIFF, online downloads, area selection, dataset removal, coverage/zoom metadata, worldwide multi-region management | `GIO-001`–`GIO-010` |
| **H — Import and Export** | CSV/XLSX/JSON/GeoJSON/KML-KMZ import and export, field-mapping UI, duplicate detection, import report, ZIP backup, safe restore | `IO-001`–`IO-015` |
| **I — Offline Synchronization** | Local operation queue, device registration, change tracking, push, pull, auto sync, manual Sync Now, idempotency, conflict detection, conflict UI, form sync, attachment sync, monitoring, interrupted-sync recovery, tombstone propagation | `SYN-001`–`SYN-015` |
| **J — QA and Deployment** | Unit, API integration, migration, offline, sync, security and performance tests; signed desktop packaging; PWA deployment; backup recovery tests; cross-platform tests; UAT | `QA-001`–`QA-012` |

**Dependency sequence:** A → B → C/Data Model → D → E → F/H; G feeds offline F; I begins early and finalizes after D/E/attachments; J runs continuously.

## F-P09 Phased implementation roadmap

### Release 1 — Foundation, dynamic forms and companies
1. Desktop (Tauri) and Web (PWA) infrastructure, FastAPI backend, PostgreSQL+PostGIS, Alembic migrations, local SQLite/IndexedDB.
2. Authentication, organizations, roles, granular and field-level permissions, scoped Settings hub.
3. Dynamic Form Builder (60 core + 5 extended, sections, validation, conditional logic, formulas, repeating, versioning, migration tool).
4. Company registration (all save modes, unsaved-changes guard), **multi-location**, search, attachments, offline persistence.

### Release 2 — Interactive mapping and offline maps
5. Map engine integration (with WebGL fallback), markers, category/status styling, popups, details panel.
6. Map navigation controls (wheel zoom, drag pan, zoom buttons, full-screen, coordinates, rotation, scale bar, north arrow, measurement).
7. Offline dataset download/import, **storage estimator**, layer opacity/ordering/zoom-to-extent, saved views, area multi-selection, clustering, spatial search, coverage map.

### Release 3 — Data exchange, synchronization and hardening
8. Multi-format import wizard with dynamic field mapping and duplicate rules; export engine; encrypted full backup with safe restore-to-new-organization.
9. Durable offline operation and resumable attachment queues; automatic/manual cursor sync; conflict detection and resolution UI; audit and notification centres.
10. Multi-user security testing, large-dataset performance verification, code-signed installers, production deployment.

**Parallel priority rule (from the reported-baseline review):** the offline map system, the Tauri desktop build and complete two-device synchronization are **Priority 2** and must not be deferred to the very end of the programme, because each has architectural consequences that cannot be retrofitted cheaply.

## F-P10 Decision register (DEC-01 … DEC-24)

Twenty-four decisions must be signed off **before** the developer locks scope, price and schedule. Each record needs: decision, options considered, selected option, rationale, owner, date and affected documents.

| ID | Category | Decision needed | Required output / direction |
| :--- | :--- | :--- | :--- |
| **DEC-01** | Product | Release-1 vs. later **field-type phasing** | Reconcile phasing across the full 60+5 catalogue without dropping scope |
| **DEC-02** | Product | Single vs. **multi-location** company model | Confirm parent company + independent mappable `company_locations` |
| **DEC-03** | Product | Single vs. **multiple forms** per organization | Confirm multiplicity and explicit record-to-form binding |
| **DEC-04** | Product | Supported browsers and **minimum OS versions** | Certified desktop OS + PWA browser matrix + test devices |
| **DEC-05** | Product | Launch **languages** and regional formats | Confirm UI languages and date/number/coordinate formats |
| **DEC-06** | Architecture | Web IndexedDB persistence, **quota and eviction** | Storage strategy, quota warnings, local export safeguards |
| **DEC-07** | Architecture | Desktop **SQLite spatial indexing** strategy | Choose spatial extension / R-Tree index; verify packaging constraints |
| **DEC-08** | Architecture | **Dynamic field storage and search indexing** | Confirm hybrid JSON + indexed search policy |
| **DEC-09** | Architecture | Attachment **size limits, MIME and scan** policy | Per-file/record limits, MIME verification, SHA-256, AV/quota UX |
| **DEC-10** | Architecture | **Offline authentication** and session expiry/revocation | Offline device token TTL, PIN/re-auth, remote revocation threat model |
| **DEC-11** | Architecture | Data **retention, deletion and compliance** | Archive retention, export, erasure, backup expiry |
| **DEC-12** | GIS and maps | Map providers, **attribution and offline licensing** | Approved providers, attribution display, offline caching/download rights |
| **DEC-13** | GIS and maps | Raster/vector profiles and **GeoTIFF rendering** | Compatibility matrix and sample datasets (MBTiles/PMTiles/GeoPackage/GeoTIFF) |
| **DEC-14** | GIS and maps | Address **geocoding** and offline address dataset | Provider, rate limits, offline gazetteer scope |
| **DEC-15** | GIS and maps | Current-location **GPS** and consent | OS/browser permission UX and offline behaviour |
| **DEC-16** | Sync | **Conflict resolution authority** and escalation UX | Roles allowed to merge/resolve; side-by-side comparison UX |
| **DEC-17** | Sync | **Offline form version changes** and migration | Compatible version rules and offline publish restrictions |
| **DEC-18** | Sync | **Delete-vs-edit** and tombstone retention window | Deterministic remote-delete handling and tombstone retention |
| **DEC-19** | Sync | **Unsynchronized data visibility** UX | Explicit "Pending sync" messaging across all views |
| **DEC-20** | Sync | **Target scale** and concurrent workload assumptions | Concurrent users, sync batch sizes, attachment throughput |
| **DEC-21** | Delivery | **Map engine sign-off** and MVP release boundary | Approve the engine decision (R-01) and the Release-1 boundary |
| **DEC-22** | Delivery | Estimates, team, budget and **milestone schedule** | Epic-level effort estimates, assumptions, contingency |
| **DEC-23** | Delivery | **Hosting, data residency** and operational ownership | Cloud provider/region, uptime targets, monitoring, backup ownership |
| **DEC-24** | Delivery | Named **acceptance and UAT approvers** | Project owner, QA approver, evidence repository |

Additional open questions carried from `OPEN_DECISIONS.md` (thematic groups A–E) are mapped into these 24; no source decision has been dropped. Where a source named an item differently, Appendix G-6 records the mapping.

## F-P11 Risk register

**Top seven technical risks requiring pre-development sign-off**

| # | Risk | Why it is existential | Primary mitigation | Linked decisions |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Offline synchronization and idempotency** | Silent data loss or duplication destroys trust irrecoverably | Durable queue, operation IDs, optimistic concurrency, two-device test gate (`AT-06`) | DEC-16, DEC-18, DEC-19 |
| 2 | **Dynamic form schema evolution, formulas and migration** | Historical data becomes unreadable when a form changes | Immutable versions, archive-not-delete, restricted formula engine, controlled migration | DEC-01, DEC-17 |
| 3 | **Offline map licensing and storage size** | Legal exposure and devices that cannot hold the data | Licensing registry, storage estimator, honest coverage UI | DEC-12, DEC-13 |
| 4 | **Browser IndexedDB quota and eviction** | The PWA can silently lose unsynced work | Persistent storage request, quota warnings, export of pending changes | DEC-06 |
| 5 | **Search indexing across arbitrary custom fields** | Core search/filter/sort quality degrades as forms grow | Hybrid JSON + indexed search policy; measured against 100k-record target | DEC-08 |
| 6 | **Cross-platform native SQLite/GIS packaging** | The desktop promise fails at the installer | Early Tauri spike; signed installers tested on all three OSes (Priority 2, not last) | DEC-04, DEC-07 |
| 7 | **Offline credential and session revocation security** | A stolen device keeps access | Offline token TTL, PIN/re-auth, remote revocation, session viewer | DEC-10, DEC-15 |

**Additional programme risks:** scope over-claim from reported "implemented" status (§F-P06); settings that are rendered but not wired; unenforced permission codes creating a false sense of security; and UI controls that exist but do nothing.

## F-P12 Required deliverables (17 handover artefacts)

1. Source code (all clients and backend).
2. Desktop applications (Windows, macOS, Linux) — signed installers.
3. Web application (PWA) deployment.
4. Backend service and deployment configuration.
5. Database schema (PostgreSQL + PostGIS) and SQLite equivalents.
6. Migration scripts (Alembic + SQLite runner) with rollback steps.
7. Complete OpenAPI contract and interactive documentation.
8. Offline map installation and licensing manual.
9. Backup, restore and disaster-recovery manual.
10. Installation and upgrade manual.
11. User manual.
12. Administrator manual.
13. Troubleshooting guide.
14. Test results and coverage reports.
15. Evidence package per §F-P05.
16. **Live Requirements Traceability Matrix (RTM)** mapping requirement → ticket → test → evidence.
17. **Reconciled Field-Type Matrix** covering all 60+5 types, plus the standard 8-folder documentation layout (`01-project-overview/`, `02-requirements/`, `03-architecture/`, `04-database/`, `05-api/`, `06-features/`, `07-development/`, `08-testing/`).

## F-P13 Change control

For every proposed change:

1. Identify the affected section and requirement ID in this document.
2. Describe the change and its reason.
3. Assess impact on scope, security, offline behaviour, data integrity, cost, schedule and acceptance.
4. Record the decision owner and approval, and add an entry to §F-P10 if it is a strategic decision.
5. Update this document and all affected deliverables **together**.
6. Add or update backlog tickets and acceptance tests.

**Scope-protection rule.** No requirement may be removed or deferred merely because it is not yet implemented. Any reduction requires written approval and a corresponding recorded decision.

---
---

# PART G — APPENDICES

## Appendix G-0 Field catalogue summary

The form builder exposes **60 core field types in 9 categories** plus **5 extended variants and layout elements** (65 library entries, 63 of which carry data).

| # | Category | Types | Data-bearing |
| :-: | :--- | :-: | :-: |
| 1 | Text | 11 | yes |
| 2 | Numeric | 6 | yes |
| 3 | Date and time | 3 | yes |
| 4 | Selection | 5 | yes |
| 5 | Classification | 4 | yes |
| 6 | Location and geographic | 6 | yes |
| 7 | Media and attachments | 4 | yes |
| 8 | Advanced | 3 | yes |
| 9 | Additional | 18 | yes |
| | **Core total** | **60** | |
| + | Extended variants (Date Range, Geofence, Matrix) | 3 | yes |
| + | Layout elements (Section Divider, Heading) | 2 | no |
| | **Grand total** | **65** | **63** |

## Appendix G-1 Complete field type catalogue (60 + 5)

### G-1.1 Text fields (11)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 1 | **Short Text** | Single-line text for names, codes, short identifiers (min/max length, regex pattern, default) |
| 2 | **Long Text** | Multi-line plain text area for descriptions and notes (max length) |
| 3 | **Email** | Email address with syntax validation and a clickable `mailto:` action |
| 4 | **Phone Number** | Telephone with format mask, country-code support and validation |
| 5 | **URL** | Website link with URL validation and a clickable browser launch |
| 6 | **Name** | Proper-name input (company, branch, contact) with search indexing |
| 7 | **Username** | Handle/login identifier (character pattern, no spaces, optional uniqueness) |
| 8 | **Password** | Masked credential input with hashed storage and restricted export/visibility |
| 9 | **Description** | Structured summary/profile text (configurable excerpt length for popups) |
| 10 | **Serial Number** | Asset/registration serial with prefix/mask pattern and uniqueness support |
| 11 | **IP Address** | IPv4 or IPv6 with strict syntax validation |

### G-1.2 Numeric fields (6)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 12 | **Integer** | Whole numbers (min/max bounds, step) |
| 13 | **Decimal Number** | Precision numbers for measurements (precision, min/max, unit label) |
| 14 | **Currency** | Decimal-safe money (currency code, precision, min/max) |
| 15 | **Percentage** | Percentage displayed with `%` (default range 0–100, precision) |
| 16 | **Port Number** | TCP/UDP port validated in `1–65535` (or `0–65535` if configured) |
| 17 | **Rating** | Numerical or star rating (scale, increments, visual style) |

### G-1.3 Date and time fields (3)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 18 | **Date** | Calendar date normalized to ISO `YYYY-MM-DD` (bounds, display format) |
| 19 | **Time** | Time normalized to `HH:MM:SS` (12h/24h) |
| 20 | **Date and Time** | Full timestamp stored in UTC with timezone display behaviour |

### G-1.4 Selection fields (5)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 21 | **Yes/No (Boolean)** | Toggle or checkbox (default state, custom labels) |
| 22 | **Single-Choice Dropdown** | One selection from configurable options |
| 23 | **Multiple-Choice Dropdown** | Multi-select (min/max selections) |
| 24 | **Radio Group** | Inline or stacked radio buttons for a visible single choice |
| 25 | **Checkbox Group** | Visible group of checkboxes for multiple selection |

### G-1.5 Classification fields (4)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 26 | **Status** | Lifecycle/workflow state badge (states, colours, default) |
| 27 | **Importance / Priority** | Priority level (Low/Medium/High/Critical) with colour and sort weight |
| 28 | **Type** | Entity/company classification (can drive marker icon and colour) |
| 29 | **Area** | Business sector, operational zone or territory (filterable on map and lists) |

### G-1.6 Location and geographic fields (6)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 30 | **Address** | Structured postal components (country, region, city, street, postal code) |
| 31 | **Location** | Named place label with optional address/coordinate data |
| 32 | **Geographic Coordinates** | WGS84 latitude + longitude pair (`-90..90`, `-180..180`; DD/DMS/DDM) |
| 33 | **Latitude** | Standalone WGS84 latitude validated within `[-90, 90]` |
| 34 | **Longitude** | Standalone WGS84 longitude validated within `[-180, 180]` |
| 35 | **Map Location** | Interactive picker: place or drag a pin directly on the map |

### G-1.7 Media and attachment fields (4)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 36 | **Image Upload** | Single or multiple images (JPG/JPEG/PNG/WebP) with thumbnails and descriptions |
| 37 | **Photo** | Photograph capture/upload with camera capture on compatible devices and a primary-image flag |
| 38 | **File Attachment** | General file stored outside JSON with MIME, size and checksum validation |
| 39 | **Document Attachment** | Document (PDF, contracts, certificates) with inline preview where supported |

### G-1.8 Advanced fields (3)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 40 | **Formula / Calculated** | Read-only value evaluated by the restricted expression engine |
| 41 | **Relationship / Linked Record** | Single reference to another company/entity record |
| 42 | **Repeating Section / Group** | Repeatable multi-row group of child fields (contacts, branches, facilities) |

### G-1.9 Additional useful field types (18)
| # | Type | Description and configuration |
| :-: | :--- | :--- |
| 43 | **Auto-increment Number** | Sequential numbering (prefix, padding, offline-safe sequence strategy) |
| 44 | **Unique Identifier (UUID)** | Immutable RFC-4122 UUID (auto-generated or validated on import) |
| 45 | **Barcode** | 1D/2D barcode value with optional scanner input and format validation |
| 46 | **QR Code** | QR payload input/scanner with optional rendered QR preview |
| 47 | **Colour Picker** | Hex/RGB selection with preset palette (usable for category/marker styling) |
| 48 | **Signature** | Mouse/touch signature pad saved as a verifiable image attachment |
| 49 | **Duration** | Time span stored in normalized seconds/milliseconds with display units |
| 50 | **Time Zone** | Valid IANA time zone selector (e.g. `Europe/Sofia`, `America/New_York`) |
| 51 | **Tags** | Keyword chips (preset suggestions or free-form creation) |
| 52 | **Multi-line Rich Text** | Formatted text (bold, lists, links) with XSS-safe sanitized storage |
| 53 | **User / Person Reference** | Reference to one or more active organization users |
| 54 | **Multiple Relationship** | Multi-record link associating several related companies/entities |
| 55 | **Lookup / Reference** | Read-only mirror of a target attribute from a linked record |
| 56 | **Created Date** | System-managed read-only creation timestamp |
| 57 | **Modified Date** | System-managed read-only last-modification timestamp |
| 58 | **Created By** | System-managed read-only reference to the creating user |
| 59 | **Modified By** | System-managed read-only reference to the last modifying user |
| 60 | **Geographical Area / Polygon** | Multi-vertex boundary (GeoJSON Polygon/MultiPolygon in WGS84), drawable on the map, stored in PostGIS and rendered as an overlay |

### G-1.10 Extended variants and layout elements (5)
| # | Type | Category | Description and configuration |
| :-: | :--- | :--- | :--- |
| 61 | **Date Range** | Date and time | Paired start/end dates (`{start, end}`) validating `start ≤ end` |
| 62 | **Geofence (Centre + Radius)** | Geographic | Circular zone (`{latitude, longitude, radius_meters}`) rendered as a map circle |
| 63 | **Matrix / Grid** | Selection | Two-dimensional single/multi-choice grid (rows × columns) stored as structured JSON |
| 64 | **Section Divider** | Layout (no data) | Visual separator between field groups |
| 65 | **Heading / Instructional Text** | Layout (no data) | Section title or help callout inside the form |

### G-1.11 Universal field properties
Every field, regardless of type, supports: label · internal `field_key` · immutable UUID · description/help text · placeholder · default value · required (static or conditional) · visible · editable/locked · disabled · searchable · filterable · sortable/groupable · unique · display order · section · validation rules and messages · conditional logic · list/popup visibility · export participation.

---

## Appendix G-2 Permission codes and seeded roles

### G-2.1 The 34 canonical permission codes

| Domain | Codes | Count |
| :--- | :--- | :-: |
| **Companies** | `companies.view` · `companies.create` · `companies.edit` · `companies.archive` · `companies.delete` | 5 |
| **Forms and fields** | `forms.view` · `forms.create` · `forms.edit` · `forms.publish` · `forms.delete` · `fields.archive` · `fields.create`* · `fields.edit`* · `fields.remove`* | 9 |
| **Maps** | `maps.manage` · `maps.import` · `maps.download`* · `maps.delete`* | 4 |
| **Data exchange** | `data.import` · `data.export` | 2 |
| **Synchronization** | `sync.manage` | 1 |
| **Settings and administration** | `settings.view` · `settings.organization.manage` · `settings.users.manage` · `settings.roles.manage` · `settings.categories.manage` · `settings.statuses.manage` · `settings.backup.manage` · `backup.create` · `backup.restore` · `audit.view` · `settings.audit.view`* · `settings.map.manage`* · `settings.sync.manage`* | 13 |
| | **Total** | **34** |

\* The eight asterisked codes exist in the role editor but were **not enforced on the server** in the reported build. They must be wired or removed before acceptance (§F-P06.3 item 11).

### G-2.2 Enforcement scope per domain
- **Companies** — list/detail/map/archive views, create, edit, soft-archive/restore/bulk-archive, permanent delete/bulk-delete.
- **Forms and fields** — form CRUD, publish, archive, field archive, and field-level edit/removal endpoints.
- **Maps** — dataset registry, MBTiles/GeoJSON upload, layer toggles, offline dataset download/delete.
- **Data exchange** — file upload/parse, import execution, multi-format export.
- **Synchronization** — push/pull, conflict resolution, retry of failed operations.
- **Settings and administration** — scoped settings read/write, tenant CRUD, user and role CRUD, taxonomy, notifications, backup create/download/verify/restore, audit trail.

### G-2.3 Seeded default roles (per organization)
| Role | Codes | Permission count |
| :--- | :--- | :-: |
| **Organization Administrator** | all 34 | 34 |
| **Form Manager** | `forms.view`, `forms.create`, `forms.edit`, `forms.publish`, `fields.create`, `fields.edit`, `fields.archive`, `companies.view`, `audit.view` | 9 |
| **Company Editor** | `forms.view`, `companies.view`, `companies.create`, `companies.edit`, `companies.archive`, `data.import`, `data.export` | 7 |
| **Viewer** | `forms.view`, `companies.view` | 2 |
| **Data Import/Export Manager** *(template)* | `companies.view`, `data.import`, `data.export`, `forms.view` | 4 |
| **Map/Data Manager** *(template)* | `companies.view`, `maps.manage`, `maps.import`, `maps.download`, `maps.delete`, `settings.map.manage` | 6 |
| **Auditor** *(template)* | `audit.view`, `settings.audit.view`, `companies.view`, `forms.view` | 4 |

Custom roles are created freely from the 34 codes; per-user allow/deny overrides are supported with documented precedence.

---

## Appendix G-3 Error code reference

| Code | HTTP | User-facing meaning |
| :--- | :-: | :--- |
| `AUTH_REQUIRED` | 401 | Session missing or expired — sign in again; your draft is kept |
| `PERMISSION_DENIED` | 403 | You do not have permission for this action |
| `FIELD_VALIDATION_FAILED` | 422 | Some values need correction — nothing was saved |
| `FIELD_NOT_FOUND` | 404 | This form has changed — reload and try again |
| `FIELD_IN_USE` | 409 | This field is used by records or rules and cannot be deleted |
| `FORM_VERSION_CONFLICT` | 409 | The form was changed by someone else — review and retry |
| `DUPLICATE_RECORD` | 409 | A matching record already exists |
| `INVALID_COORDINATES` | 422 | Latitude must be −90…90 and longitude −180…180 |
| `FILE_TOO_LARGE` | 413 | The file exceeds the maximum size |
| `UNSUPPORTED_FORMAT` | 400/415 | The file type is not supported or is corrupt |
| `SYNC_CONFLICT` | 409 | Someone else changed this while you were offline |
| `NETWORK_UNAVAILABLE` | — | You are offline — your change is saved locally and queued |
| `STORAGE_FULL` | 507/409 | Device storage is full — free space or export pending changes |
| `DATABASE_ERROR` | 500 | Could not save — your input has been preserved |
| `IMPORT_PARTIAL_FAILURE` | 202/207 | Some rows imported; see the error report |
| `RESTORE_VALIDATION_FAILED` | 422 | The backup file failed validation — nothing was changed |
| `ORGANIZATION_MISMATCH` | 403 | This record belongs to another organization |

---

## Appendix G-4 Glossary

| Term | Meaning |
| :--- | :--- |
| **Abort/no-op** | An operation that fails without changing state |
| **Archive** | Non-destructive removal; preserves history, reversible |
| **Conflict** | Two offline edits to the same field/record that cannot be auto-merged |
| **Coverage** | The geographic area and zoom range for which offline map data is installed |
| **Cursor sync** | Incremental synchronization from a stored checkpoint |
| **DMS / DDM** | Degrees-minutes-seconds / degrees-decimal-minutes coordinate display |
| **Field key** | Internal stable identifier of a field within a form |
| **Field UUID** | Immutable identifier of a field; the key for stored values |
| **Form version** | Immutable published snapshot of a form definition |
| **Gazetteer** | Offline city-name → coordinates dataset used for autocomplete/geocoding |
| **Idempotent** | Repeating the operation has no additional effect |
| **MBTiles / PMTiles** | Packaged tile formats for offline basemaps |
| **Operation** | A queued local write awaiting synchronization |
| **PWA** | Installable progressive web application |
| **Repeating section** | A group of child fields that can appear multiple times |
| **RBAC** | Role-based access control |
| **R-Tree** | Spatial index used in SQLite |
| **Spiderfy** | Interaction that fans out overlapping markers |
| **Tombstone** | A deletion record propagated so other devices do not resurrect data |
| **WGS84 / EPSG:4326** | The coordinate reference system used for storage |

---

## Appendix G-5 Provenance map

| Consolidated topic | Primary source(s) | Contributing source(s) |
| :--- | :--- | :--- |
| Vision, objectives, exclusions | SRS §1.1–1.2.2, PB | CSRS, `README2.md` |
| Technology baseline | SRS §1.3 | ARC, MS §2.1, ASB §1.2 |
| Five-layer architecture | SRS §1.4 | ARC, MS §2 |
| Desktop / PWA behaviour | SRS §1.4.1–1.4.2 | ASB, MS §9.1 |
| 15 technical rules | SRS §13.3 | MS §2.2, `d.md` |
| Data model and tables | SRS §5 | MS §17.2, `d.md` §3, ASB §7 |
| Migration plan | SRS §6 | ARC |
| API catalogue | SRS §7 | ASB §12, `d.md` §5 |
| Error contract | SRS §10 | MS §18 |
| Form builder | SRS §4, MS §7 | IC §5, SCR §10, `11(1).md` |
| Field catalogue (60+5) | SRS §4.4–4.4.1 | IC "complete field types list", SCR, MS Part 4 |
| Company management | SRS Feature 1, MS §6 | SCR §6–7, `11.md` Feature 1 |
| Map features | SRS Features 2–10, MS §8 | `11.md` Features 2–10, ASB §5 |
| Map controls inventory | IC §4 | SCR §4, `11(1).md` §4 |
| Offline maps | SRS Features 15, 17, 28.2; MS §8.6 | ASB §2 (partial) |
| Synchronization | SRS §8, Feature 14 | ASB §6, MS §9, DECREG |
| Import/export | SRS Features 11–12, §11 | MS §10, SCR §12, ASB §8 |
| Backup/restore | SRS Features 25, 21; MS §14 | ASB §9 |
| Permissions (34 codes) | SRS §3.2 | ASB §10, `d.md` §4 |
| Settings (17 tabs) | SRS §3.1–3.3, MS §13 | SCR §17, IC §9, ASB §11 |
| Screen inventory | SCR §1–20 | ASB §3, `111111(1).md` |
| Control inventory | IC §1–17 | `11(1).md`, `11-2.md` |
| Dashboard | MS §5, SCR §3 | SRS Feature 21.1 |
| Archive/deletion policy | SRS §21.2, MS §16 | IC §15 |
| Audit history | MS §15, SRS Feature 27.2 | SCR §16 |
| Acceptance and DoD | AP, SRS §14 | MS §20, CSRS §3 |
| Modules and backlog | FC, EP, SRS §15.1 | — |
| Decisions and risks | DECREG, OD, SRS §15.2 | ARC, PB |
| Reported status/defects | ASB (`15_FULL_SPECIFICATION`, `DEVELOPER_REPORTED_BASELINE`) | SRS §14.4 |
| Governance and reconciliation rules | `README-2.md` | MS "Document governance", SOURCE_REGISTER |

---

## Appendix G-6 Reconciliation register

Each conflict between sources is resolved here. Where the resolution is a **deferral**, the linked `DEC` record remains open. The governing principles are those adopted from `README-2.md`: *do not reduce scope by implementation status; do not silently choose between conflicting proposals; keep field-type scope visible; keep offline coverage honest; leave unresolved product decisions unresolved until approved.*

| ID | Conflict | Sources in tension | Resolution in this document | Status |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | **Map engine** — MapLibre GL JS, or Leaflet? | SRS §1.3 says MapLibre; MS §2.1 says "current Leaflet, MapLibre may be proposed"; ASB reports Leaflet + markercluster as the built engine; MS also requires WebGL fallback | **Resolved as capability-defined.** Leaflet 1.9 + markercluster is treated as the certified Release-1 engine (it matches the built and tested implementation and has no WebGL dependency); MapLibre is an approved alternative if a written benefit case is signed off. Whichever is chosen, the WebGL probe with a visible fallback (F-P39.2) is mandatory, and **no rotation/north-arrow control may be rendered non-functional** (F-P29). | Settled as a rule; final engine choice → `DEC-21` |
| **R-02** | **Field-type count** — 20, 25, 61, or 60+5? | ASB reports a 20-type builder; ASB §4 test counts 61; MS §7.2 lists 25 "required" types; SRS §4.4 defines 60 + 5 | **SRS governs: 60 core + 5 extended/layout = 65 library entries, 63 data-bearing.** The 25-type list in MS §7.2 is a *minimum required subset*, not the full catalogue. The 20 types in the reported build are a build fact, not a scope fact. Phasing of which types ship in Release 1 → `DEC-01`. | Catalogue settled; phasing → `DEC-01` |
| **R-03** | **Permission count** — 20-ish ad-hoc identifiers, 30, or 34? | SRS3.5 lists ~30 codes in a flat block; SRS v4.0 defines exactly 34 with 8 marked UI/Target; ASB reports 4 roles and some unenforced codes | **34 codes govern** (Appendix G-2). The eight UI-only codes are a defect to fix, not a separate model. `settings.*` codes added in v4.0 are retained. | Settled; enforcement gap is a defect (`F-P06.3`) |
| **R-04** | **Single vs. multiple company locations** | MS §6.1 asks the developer to document one-vs-many; SRS Feature 18 requires multiple `company_locations`; ASB does not activate the table | **Target is multi-location** (F-P17). The primary location remains a first-class field for compatibility. Release-1 inclusion → `DEC-02`. | Target settled; release → `DEC-02` |
| **R-05** | **Single vs. multiple forms per organization** | MS §7 and SRS §4.1 allow one or more; the reported build has multiple forms but the relationship is loose | **Multiple forms supported**, with an explicit record → `form_id` + `form_version` binding; one form is marked default for new records. | Settled; multiplicity confirmation → `DEC-03` |
| **R-06** | **Settings count** — 15, 16, or 17 sections? | MS §13 lists 10 groupings; SCR §17 and IC §9 list 17; SRS §3.1 lists 16 | **17 tabs govern** (§E-21), because they are the superset and the two control inventories agree. The 10 MS groupings map onto the 17 tabs one-to-many. | Settled |
| **R-07** | **Do the settings actually work?** | ASB honestly reports that no screen reads a settings key except taxonomy tabs | **Settings must be wired** (F-P52 rule 4, `F-P06.3` item 12). A rendered setting that changes nothing is classified as a **defect**, not a placeholder. | Settled as a requirement; gap recorded |
| **R-08** | **Map rotation support** | `11.md`/MS require rotation; ASB reports rotation not implemented and the engine lacks a rotation plugin | **Rotation is required** (F-P29) *if the chosen engine supports it*; the compass and north-up reset are unconditional. A non-functional rotation control is forbidden; if rotation is deferred, the UI must say so and `AT-04` records the exception with approval. | Requirement retained; engine caveat → R-01 |
| **R-09** | **ZIP restore completeness** | ASB claims "ZIP restoration implemented & tested"; the as-built spec states the restore worker validates the manifest only; MS §14.2 says this is insufficient | **Restore is only accepted when every backup component and relationship is restored and verified** (F-P50). Manifest validation alone is explicitly rejected as evidence. | Settled as a requirement; gap is a critical defect |
| **R-10** | **PostgreSQL vs. SQLite as the database** | SRS/MS require PostgreSQL + PostGIS; ASB ran SQLite with PostGIS unverified | **PostgreSQL + PostGIS is the production target**; SQLite and IndexedDB are client/offline stores. SQLite as a *central* database is development-only and must be labelled as such. | Settled; live verification is a deliverable |
| **R-11** | **Offline map formats** — all five, or GeoJSON only? | SRS/MS require MBTiles, PMTiles, GeoPackage, GeoTIFF, GeoJSON; ASB implements GeoJSON overlays only and states GeoJSON alone does not count | **All five are in scope**, delivered **MBTiles + PMTiles first** (F-P39.1). GeoJSON overlays never satisfy "offline basemap". | Settled; compatibility matrix → `DEC-13` |
| **R-12** | **Default map centre/zoom** | `README 1(1).md` and ASB use 42.6977, 23.3219 · z11; SRS is silent | **Adopted as the documented default** (E-3.1), configurable per organization in Settings tab 8. | Settled |
| **R-13** | **Import/job status vocabulary** | SRS §11 defines 9 statuses; ASB uses a shorter set; `README2.md` uses none | **SRS's 9 statuses govern** (F-P47), including `Awaiting field mapping` and `Cancelled`. | Settled |
| **R-14** | **File upload limit** | SRS uses `≤ 25 MB`; MS says "configurable"; ASB enforces 25 MB | **Default 25 MB, configurable** in Settings tab 12 and per-type limits per `DEC-09`. | Settled; limits → `DEC-09` |
| **R-15** | **Coordinate display formats** | `11.md`/MS require DD and optionally DMS; SRS §28.1 requires DD/DMS/UTM; ASB uses 5–6 dp DD | **DD default; DMS, DDM and UTM supported** (F-P28). Storage is always WGS84. | Settled |
| **R-16** | **Error-code catalogue** | SRS §10.2 defines 15 codes; MS §18 lists 16 situations; ASB returns plain `detail` strings | **SRS codes govern, extended** with `RESTORE_VALIDATION_FAILED` and `ORGANIZATION_MISMATCH` (Appendix G-3) to cover MS §18 situations SRS omitted. The standardized error envelope is mandatory; plain strings are non-conforming. | Settled |
| **R-17** | **Where do form-permission codes live?** | IC/MS describe form permissions as roles only; SRS defines `fields.*` codes and marks three unenforced | **Both**: role templates *and* the `forms.*`/`fields.*` codes, with non-admin delegation mandatory (F-P13.4). | Settled |
| **R-18** | **Number of documents in the source package** | `README-2.md` refers to "15 uploaded files"; the compilation contains 27 document slots | **33 document instances across 4 uploaded files, representing 12 distinct normative/planning sources** after deduplication (Source corpus table). The "15 original uploads" statement reflects an earlier packaging round and is not used. | Settled |
| **R-19** | **Which document is authoritative?** | Multiple sources claim authority (`README-2.md` names the Master Specification; `SOURCE_REGISTER.md` says not all sources are equal; SRS v4.0 claims "zero duplication") | **Authority tiers T1–T5** are defined in the front matter. T1 (SRS v4.0 + MS) governs scope; T2 (IC/SCR) governs interface; T3 is informative only; T4 governs process; T5 is historical. SRS v4.0's "zero duplication" claim is **not** accurate across the whole corpus and is not relied on. | Settled |
| **R-20** | **Is the product complete?** | ASB documents label many items "IMPLEMENTED & TESTED"; MS governance says reported status is not acceptance | **No status in this document implies acceptance.** Part F requires independent evidence per item; the reported baseline is treated as a work list. | Settled as a rule |

---

## Appendix G-7 Open items and integrity notes

### G-7.1 Open decisions blocking development (must be closed first)
`DEC-01` field-type phasing · `DEC-02` multi-location · `DEC-03` form multiplicity · `DEC-04` browser/OS matrix · `DEC-05` languages and regional formats · `DEC-06` IndexedDB quota policy · `DEC-07` SQLite spatial indexing · `DEC-08` dynamic-field indexing · `DEC-09` attachment limits and scanning · `DEC-10` offline auth policy · `DEC-11` retention and compliance · `DEC-12` map providers and licensing · `DEC-13` format compatibility matrix · `DEC-14` geocoding provider · `DEC-15` GPS consent · `DEC-16` conflict authority · `DEC-17` offline form publishing · `DEC-18` tombstones · `DEC-19` pending-state messaging · `DEC-20` scale assumptions · `DEC-21` engine and release boundary · `DEC-22` estimates and schedule · `DEC-23` hosting and residency · `DEC-24` acceptance approvers.

### G-7.2 Items that could not be resolved from the sources
1. **Exact release-by-release field matrix** — the sources never agree which types ship in Release 1 (see `DEC-01`).
2. **Whether offline form administration is supported** — SRS is silent; MS §9.1 explicitly leaves it to product (`DEC-17`). This document lists it as a limitation to state, not to guess.
3. **Conflict-resolution authority** — which role may resolve a conflict is undefined (`DEC-16`).
4. **Tombstone retention window** — undefined (`DEC-18`).
5. **Whether a company may exist without any location** — permitted by the unlocated-drawer requirement (F-P35.3) but never stated as a policy; this document treats it as permitted and visible.
6. **Language/translation scope** — no source lists target languages (`DEC-05`).

### G-7.3 Source-corpus integrity notes
These are observations about the uploaded material, recorded so that reviewers know the consolidation's limits:

1. **Byte-identical duplicates.** `DEVELOPER_REPORTED_BASELINE.md` states it consolidates `GEOCORP_GIS_COMPLETE_SPECIFICATION(2).md` and `GEOCORP_GIS_COMPLETE_SPECIFICATION.md`, which are not separately present. `CONSOLIDATED_SRS.md`, `README-2.md`, `d.md` and the updated master appear in both compilations.
2. **Subset documents.** The 8-document compilation is a strict subset of the 27-document compilation with identical text; it adds nothing.
3. **Formatting damage.** `GEOCORP - Copy.md` uses tab-and-bullet flattening that destroys heading structure; its content duplicates the updated master.
4. **Self-inconsistency within a single document.** The updated master's Part I requires 25 field types while its own Part 2 annex catalogues 60+5; the as-built specification counts 61 field types in one section and 20 in another. Both are handled by R-02.
5. **Version drift.** SRS v3.5 → v4.0 changed the permission model materially (flat list → 34 codes with seeded roles). Only v4.0 is used; v3.5 content is not merged.
6. **Unverifiable claims.** Counts such as "73 pytest tests", "13 Playwright suites" and specific UI behaviours in the as-built specification cannot be verified from the uploaded text and are reproduced only as *reported* facts in `F-P06`.

---

## Document control

| Field | Value |
| :--- | :--- |
| **Version** | 1.0 — Consolidated & Reconciled |
| **Owner** | Project owner (to be recorded on approval) |
| **Consolidated by** | Arena.ai agent, 2026-11-23 |
| **Approvers required** | Project owner · delivery lead · QA approver (`DEC-24`) |
| **Sources consolidated** | 4 uploaded files, 33 document instances, 12 distinct normative/planning sources |
| **Governing requirement IDs** | `F-P01`–`F-P60` (functional) · `E-0`–`E-28` screens in Part E · `AT-01`–`AT-09` (acceptance) · `DEC-01`–`DEC-24` (decisions) · `R-01`–`R-20` (reconciliations) |
| **Next action** | Close `DEC-01` … `DEC-24`, then baseline this document as the contract of record |

*End of specification.*
