# GeoCorp GIS: Architecture Specification & Migration Plan

**Status:** Proposed — implementation should proceed only after the decisions and acceptance criteria below are reviewed.

**Scope:** clarify the current architecture, define the recommended target direction, and sequence reliability improvements without an unnecessary framework rewrite. This document covers data persistence, imports, APIs, live updates, deployment, and recovery. It does not authorize an immediate database or framework migration.

## 1. Executive decision

GeoCorp should continue on its existing **React + TypeScript + Node.js** architecture. Keep the current **SQLite** database as the authoritative system of record for the present single-instance deployment. Do not add MariaDB, NestJS, Next.js, or Prisma as a prerequisite for fixing persistence.

First make saves and imports reliably durable and observable; test backup and restore; then decide whether the product's deployment and concurrency requirements justify PostgreSQL. If that threshold is met, migrate the database deliberately and keep a single authoritative relational database throughout the migration.

| Component | Current baseline | Recommended direction |
|---|---|---|
| Frontend | React + TypeScript + Vite | Retain. Consider Next.js only if a concrete SSR, routing, or deployment need is identified. |
| Backend | Node.js API/server | Retain. Consider NestJS if module size and team conventions justify the migration; it is not a persistence fix by itself. |
| Database | SQLite in the server data directory | Keep authoritative for current single-instance use. Evaluate PostgreSQL for multiple app instances, managed operations, or demonstrated write/concurrency limits. |
| API | Same-origin HTTP API | REST-style APIs for reads/writes/import/export; specify validation, pagination, errors, and retry semantics. |
| Live updates | Server-Sent Events (SSE) | Retain for server-to-browser updates. Specify reconnect, missed-event recovery, and polling fallback. Use WebSockets only for a demonstrated bidirectional use case. |
| Data access | Existing database access layer | Keep one consistent layer with transactions and versioned migrations. Evaluate Prisma or an equivalent only against actual database/runtime compatibility and query needs. |
| Deployment | Node server; Docker Compose support | Retain and harden with health checks, durable volumes, configuration, and upgrade/rollback documentation. |
| Backups | App backup workflow and persistent data directory | Automate database **and file** backups, monitor outcomes, set retention, and regularly test restores. |

## 1.1 Fit against the supplied Option A plan

Option A is the target contract, but its mechanisms must fit the existing implementation rather than be copied literally:

- The current record API is field-level `POST /api/sync`, with conflict detection, server-assigned revisions, batching, and retry-safe upserts. Replacing it immediately with one `POST`/`PATCH` per record would discard working conflict/offline behavior. Add request-level idempotency keys where an operation is not already naturally idempotent; preserve the tested record-sync contract unless a migration proves equivalent.
- The importer currently parses/validates in the browser, applies accepted records through the shared store, then waits for sync confirmation. It does **not** yet persist import runs or resume a multi-batch import after a browser/server restart. This is a known gap; durable import-run endpoints are a separate server/API phase, not claimed as complete by the offline snapshot work.
- The browser's IndexedDB snapshot and pending queue are recovery/offline mechanisms. They do not turn an unconfirmed write into a server-confirmed save. Clearing browser storage must never remove data already confirmed by the server.
- The Docker Compose deployment already bind-mounts `./data` to `/app/data`; deployment checks must still verify production persistent storage and ensure restore/backup includes both SQLite and uploaded files.
- SSE now uses a bounded in-memory replay window and `Last-Event-ID`. If a cursor is stale or from a previous server process, the server emits `reset`; the client reconciles through the database-backed REST sync path. The event ring is an optimization, not durable history; database changes remain authoritative.

### Implementation status (updated 2026-12-12)

| Option A area | Status |
|---|---|
| Save confirmation and offline distinction | Existing server sync + queue semantics; offline state is explicitly distinguished. |
| Offline import/edit and unsynced UI-state writes survive refresh | Implemented with IndexedDB record snapshots plus durable device/profile outboxes and app-boot regression coverage. |
| Durable, resumable server-side import runs | **Open** — browser import is not yet a server job/run workflow. |
| SSE reconnect replay and reset/resync | Implemented with bounded process-local replay; reconnect/reset integration tested. |
| SQLite server persistence and Docker data volume | Existing implementation; verify production mount/backup configuration before release. |
| Automated DB + file backup and restore exercise | Existing backup features/tests; operational schedule, off-host copy, alerting, and quarterly restore evidence remain deployment work. |
| PostgreSQL migration | Deferred until operational requirements justify it. |

## 2. System-of-record and storage requirements

1. The server database is authoritative whenever the server is available. Browser storage is a recovery/offline aid, not a substitute for a confirmed server write.
2. A record, metadata change, or imported row must not be described as **saved** until its durable write is acknowledged. The UI must distinguish `Saving`, `Saved`, `Queued offline`, and `Save failed` states.
3. Unacknowledged writes must remain retryable after refresh. The retry queue must be durable, scoped to the correct server/account, and must not silently overwrite a newer server value.
4. Browser-local persistence may support offline work, but must be bounded and must make storage/quota failures visible. Sensitive credentials, password material, and session secrets must not be copied into a generic persistence queue.
5. Attachments and photos must be stored as durable server files (or an explicitly selected object store) and referenced by records. A successful record write must not imply an attachment is saved if its upload failed.
6. Cache data is disposable and reconstructible. Clearing a cache must not delete authoritative records or uploaded files.
7. All data-store and API migrations must preserve record identifiers, relationships, audit history, attachment references, and relevant timestamps.

## 3. API and data-write requirements

### 3.1 Common API behavior

- Use same-origin REST-style endpoints for normal reads and writes.
- Validate request bodies at the server boundary; reject malformed, oversized, unauthorized, or unsupported input with a stable error shape.
- Paginate list and sync endpoints with explicit limits. Large exports must use bounded/streamed processing or background jobs rather than unbounded response bodies.
- Use transactions for operations that change a parent record and dependent rows/files where the storage model permits it.
- Make retried writes safe. Import requests and batches should accept an idempotency key or deterministic import/batch identity so a retry cannot duplicate previously accepted rows.
- Return useful per-row import outcomes and a durable job/result identifier for long-running work. Do not report whole-import success when only some rows committed.
- Apply authentication and authorization on every server-side data path; never rely on client-side permission checks.

### 3.2 Import contract

1. Parse and validate before writing; present a preview with mapped fields and validation findings.
2. Bound upload size, row count, attachment size, and concurrent work. Stream or process large inputs in bounded batches.
3. Define whether each import is atomic or partially accepting. The default should be explicit partial acceptance with a row-level success/failure report, unless the user selects an all-or-nothing transaction and its size fits configured limits.
4. Commit accepted rows through the same validation and write path as ordinary edits. Preserve relationships and attachment references.
5. Persist import progress and results on the server so a browser refresh does not lose the outcome or cause duplicate writes.
6. Show `completed`, `completed with errors`, `failed`, or `in progress` based on server-confirmed state. Offer export/download of row-level errors.

### 3.3 Concurrency and background work

- Keep ordinary interactive writes short and transactional.
- Move demonstrably long imports, large exports, and expensive maintenance to a background-job mechanism only when measurements show they exceed request budgets. Do not add Redis/RQ merely by copying a different architecture's specification.
- Define request, upload, query, and job timeouts, plus maximum payload and result sizes.
- Measure API latency, database errors, import duration/failure rate, SSE reconnects, and backup/restore outcomes before scaling architecture.

## 4. SSE requirements

- Emit versioned events with stable event IDs/revisions and minimal payloads; events are notifications, not the sole copy of business data.
- On disconnect, reconnect automatically with bounded backoff. Support resuming from the last event ID where feasible.
- On reconnect, after a revision gap, or on a `reset`/`overflow` indication, fetch authoritative changes through the REST sync endpoint.
- Retain a periodic polling fallback for environments where SSE is blocked or unavailable.
- Ensure events are scoped to the authenticated user/authorized data set. Avoid placing secrets or full record payloads in event streams.
- Test duplicate, reordered, missed, and reconnecting events; processing the same event more than once must be harmless.

## 5. Deployment, backup, and recovery requirements

- Docker images must be repeatable and versioned. Runtime data must live on persistent volumes, not in the replaceable container filesystem.
- Include liveness/readiness health checks that verify the app and its database dependency. Keep secrets in deployment configuration, not in the image or repository.
- Document startup, upgrade, rollback, ownership/permissions, supported backup paths, and recovery steps.
- Back up the relational database and referenced uploaded files as a consistent recovery set. Encrypt off-host copies, use documented retention, alert on failures, and protect backup access.
- Exercise restore into an isolated environment at a documented cadence. Verify record counts, representative records, attachments, and application startup; record restore duration and results.
- Before an upgrade or database migration, take and verify a recoverable backup. Never treat a backup job's exit code alone as proof of recoverability.

## 6. Migration plan

### Phase 0 — Baseline and decisions

- Inventory every authoritative data store, persistence path, import flow, file path, API endpoint, and backup process in the current implementation.
- Confirm the actual SQLite schema, supported SQLite version, database file location, multi-user/deployment assumptions, and whether multiple server processes currently access the same file.
- Reconcile product documentation with the implementation; remove outdated claims (for example, distinguish server persistence from browser-local storage).
- Agree on measurable service objectives: acceptable save/import latency, maximum import size, recovery point objective (RPO), recovery time objective (RTO), and expected concurrent users.

**Exit criteria:** an approved data inventory, operational assumptions, and baseline test set. No database/framework migration starts before this gate.

### Phase 1 — Close the data-loss path (priority)

- Trace a create/edit/import from UI through API/database commit and back to the UI's save status.
- Ensure import completion is based on server-confirmed commits; make partial failures and attachment failures visible.
- Ensure pending/offline writes survive a refresh safely, are scoped to the right server/account, and can be retried idempotently.
- Add regression tests for refresh after import, server interruption during import, retry after partial completion, duplicate retry, quota/storage failure, and attachment upload failure.
- Confirm current backup/restore behavior and add a documented manual restore drill if automation is not yet available.

**Exit criteria:** the acceptance tests in §7 pass; no UI success state is emitted before durable acknowledgement; failures are recoverable and visible.

### Phase 2 — Operational hardening

- Add/verify Docker health checks, persistent-volume validation, environment-based configuration, graceful shutdown, and upgrade/rollback instructions.
- Automate database plus file backups with retention, off-host storage, alerting, and restore verification.
- Add bounded pagination, payload limits, import limits, and request timeouts where absent.
- Instrument latency, database contention/errors, import outcomes, storage usage, SSE health, and backup/restore status.

**Exit criteria:** production checklist is complete and at least one isolated restore drill meets the agreed RTO/RPO.

### Phase 3 — PostgreSQL go/no-go

Evaluate PostgreSQL only if one or more measured needs justify it: multiple app instances must write concurrently; SQLite locking/contention exceeds agreed thresholds; managed database operations are required; or availability/scaling objectives cannot be met by the current deployment.

If not justified, retain SQLite and document the decision. If justified, produce a separate migration runbook including schema mapping, migration tooling, cutover window, write freeze/dual-write policy (prefer avoiding dual-write), verification queries, rollback, and backup restore steps.

### Phase 4 — Database migration, if approved

1. Create versioned schema migrations and test them against a production-sized copy of representative data.
2. Map SQLite types, constraints, indexes, JSON fields, date/time semantics, and transaction behavior to PostgreSQL explicitly.
3. Migrate a consistent database snapshot and file references; verify row counts, keys, relationships, attachment accessibility, and sampled values.
4. Perform a rehearsed cutover with a defined write freeze or another explicitly tested consistency strategy. Do not allow two databases to become competing sources of truth.
5. Run smoke tests and monitor error/latency metrics. Keep the old database snapshot read-only and recoverable for the agreed rollback period.
6. Decommission the old store only after sign-off and retention requirements are met.

### Phase 5 — Optional framework/data-access evolution

Evaluate NestJS, Next.js, Prisma, or replacements independently, against team scale, maintainability, deployment constraints, and compatibility with the chosen database. Any accepted framework migration requires API-contract tests and a separate phased plan; it must not be bundled with the database cutover unless there is a compelling, reviewed reason.

## 7. Acceptance tests for the original refresh-loss issue

- Import a representative dataset; wait for the UI to show server-confirmed completion; reload the page and verify all accepted records and attachments are present.
- Interrupt connectivity during an import; reload; verify the import's state is recoverable and retry does not duplicate accepted rows.
- Force a server/database write failure; verify the UI says failed or queued—not saved—and offers a usable retry path.
- Restart the application server and verify committed records, metadata, and files remain available.
- Restore a backup in an isolated environment and verify representative records and attachments load.
- Verify SSE loss does not lose data: reconnect/poll and reconcile from the authoritative REST endpoint.

## 8. Open decisions

- Expected peak concurrent users and whether more than one application instance is required.
- Required import size, file-size limits, and whether very large imports should run as background jobs.
- Agreed RPO/RTO, backup retention, backup encryption, and restore-test cadence.
- Which data should be available offline, and how to resolve offline edits that conflict with server changes.
- Whether there are real operational reasons to select PostgreSQL now, rather than after SQLite limits are measured.
