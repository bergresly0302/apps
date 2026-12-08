# GeoCorp GIS — Round 4 specification
**Goal: a complete, fast, fully connected application that saves and syncs by itself, never loses or duplicates data, and has no button that only pretends to work.**

Status: **proposal, waiting for your approval. No code has been changed for this round.**
Base: branch `arena/5731f55c-apps`, commit `a0085fb` (rounds 1–3).

---

## 0. How this list was built
I went through the code looking for:
- buttons whose only action is a "done" message;
- data that is hard-coded instead of real;
- data that stays on one device when it should be shared;
- storage that can be lost or that hits browser limits;
- slow or oversized parts of the app.

Every finding below points to the file where it is, so it can be checked.

**Already working after rounds 1–3:**
- companies, fields, categories and preferences save automatically to the server (SQLite in `data/`) and sync live to every device on the network;
- deletions sync, and an offline device catches up when it reconnects;
- map packs, overlays and basemaps are shared on the network and kept after a reload;
- Excel / CSV / JSON / ZIP import and export work, including attachments;
- Arabic translation is complete and checked automatically;
- backups are real snapshots checked with a SHA-256 checksum;
- the MBTiles viewer has smooth zoom.

---

## 1. Findings

Priority: **P0** = data loss or a feature that is wrong, **P1** = a button or feature that pretends to work, **P2** = quality and performance.

### A. Data protection and storage

| ID | Problem found | Where | Proposed fix |
|---|---|---|---|
| A1 **P0** | **Backups are stored only in the browser** (`localStorage`, about 5 MB). They hit that limit quickly with photos, are invisible from other devices, and are wiped by "Clear this browser's data" (added in round 3). | `src/lib/backup.ts` (`geocorp.backups.v1`) | Store backups as files on the server (`data/backups/*.json`, SHA-256 kept). List, restore, download and delete work from every device. Older browser backups move to the server automatically on first run. Automatic daily backup runs on the server, with a retention setting (keep last N). |
| A2 **P0** | **User accounts exist only on the device where they were created.** A user added on the desktop cannot sign in on the phone. Approvals, password resets and role changes also stay on one device. | `src/lib/auth.ts` ("Accounts live on this device") | Accounts go to the server (`data/geocorp.sqlite`, table `accounts`). Passwords stay hashed (PBKDF2, never plain text). Sign-in, approval, suspension, roles and password reset work from any device. Existing local accounts are merged in on first run, and duplicates are prevented by email. |
| A3 **P0** | **The member list on Users & roles is hard-coded** (7 demo people kept only in page memory). A user added there disappears from the list after a reload, even though the account exists. | `src/pages/Users.tsx:20–36` | The list comes from the real accounts (A2). Status, last seen and devices are real values. The demo people are removed. |
| A4 **P0** | **The conflict counter is faked**: there is always "+1 conflict". | `src/lib/store.tsx:1175` (`… .length + 1`) | Count real conflicts only. |
| A5 **P1** | **The Synchronization page shows a demo queue and a demo conflict** (MediCore Labs, €7.6M vs €8.1M), not the real state. | `src/pages/Sync.tsx:6,21,145–185` | Show the real pending changes, recent sync history and real conflicts (see C2). "Merge" opens a field-by-field chooser. |
| A6 **P1** | **The audit trail and notifications are per device.** An action on the phone is not visible in the desktop audit log. | `src/lib/audit.ts`, `store.tsx` (`geocorp.notifications.v1`) | Both sync through the server and stay capped (audit: last 5,000 entries). The audit log can be exported (see B). |
| A7 **P2** | Photos and documents are stored inside each company record as base64 text. The data file grows quickly, every sync re-sends whole records, and the browser cache fills up. | `src/lib/photoStore.ts` | Move files to a server file store (`data/files/<sha256>`, de-duplicated by checksum). Records keep only a reference. Existing photos move over automatically. The browser keeps a cache for offline use. |
| A8 **P2** | Recovery check | — | A "Verify data" action in Settings checks database integrity and missing files, repairs what it can, and reports the rest. A safety snapshot is taken automatically before every restore, import and reset. |

### B. Buttons that only show a message (fake actions)
Each will either be **implemented for real** or **removed** if it makes no sense. My recommendation is in the last column.

| ID | Button / control | Where | Recommendation |
|---|---|---|---|
| B1 | Company page → **Export** ("exported as PDF" message only) | `CompanyDetail.tsx:103` | Implement: a real printable record (PDF through the print dialog). Arabic and English text supported. |
| B2 | Company page → **+ tag** | `:157` | Implement: inline tag editor, saved automatically. |
| B3 | Company page → **Pick on map** (coordinates) | `:193` | Implement: open the map picker, click a point, save it. |
| B4 | Company page → **Add contact**, **Call** contact | `:251, :264` | Implement: contact form (add, edit, delete). Call = `tel:` link, which works on phones. |
| B5 | Company page → **Upload photo**, **Upload document**, **Download** / **Delete** document | `:276, :289, :300, :301` | Implement: real upload, download and delete (with confirmation), saved to the server file store (A7). |
| B6 | Company page → **Email**, **Call**, **Open website** | `:382–384` | Implement: `mailto:`, `tel:` and open the URL in a new tab. Disabled when the value is empty. |
| B7 | Map details panel → document **download** | `DetailsPanel.tsx:267` | Implement (same as B5). |
| B8 | Dashboard → **Export summary** | `Dashboard.tsx:110` | Implement: export the summary as XLSX/CSV. |
| B9 | Dashboard → **Auto-sync** and **Map clustering** switches (they don't save anything) | `Dashboard.tsx:378, 384` | Implement: save the setting and apply it. Auto-sync on/off really pauses or resumes sync. Clustering really changes the map. |
| B10 | Dashboard → "+18.4% YoY" badge (a made-up number) | `Dashboard.tsx:255` | Calculate it from real company creation dates, or hide it when there isn't enough data. |
| B11 | Forms → **Preview**, **Roll back** version; the "Contact person" and "Site inspection" templates (fake rows) | `Forms.tsx:131–171` | Implement preview (read-only form) and rollback (restores the selected version, with confirmation). Remove the fake template rows, or make them real forms (**your choice, D3**). |
| B12 | Form builder → 5 switches (read-only, include in export, anonymous, approval, attach photos) that don't save anything | `FormBuilder.tsx:318–363` | Implement: save per field / form and apply them. "Read-only" locks the field and "include in export" controls export columns. Remove "anonymous" and "approval" unless you want an approval workflow (**D4**). |
| B13 | Settings → Organization **Save** / **Reset** (message only) | `Settings.tsx:526–527` | Implement: save the organization name, logo and default country/currency, synced to all devices. |
| B14 | Settings → **Storage audit**, **Download diagnostics**, **Test connection** | `Settings.tsx:632, 710, 711` | Implement: storage report (server disk + browser), a diagnostics file (versions, sync state, errors, no passwords), and a real server/live-connection test with timing. |
| B15 | Settings → active sessions → **Sign out** another device (message only); the notification and storage-warning switches | `Settings.tsx:644–681` | Implement with server sessions (A2): list your real signed-in devices and sign one out remotely. Notification switches save and apply. |
| B16 | Users → **Members holding this role** (message only) | `Users.tsx:233` | Implement: filter the member list to that role. |
| B17 | Audit → **Export log**; Archive → **Export manifest** (message only) | `Users.tsx:470, 543` | Implement: real CSV/XLSX downloads. |
| B18 | Permission screen → **Request access** (message only) | `PermissionGate.tsx:56` | Implement: send an in-app notification to administrators (synced, A6), who can grant the role from there. |
| B19 | Sync → **Merge** (message only) | `Sync.tsx:183` | Implement (A5 / C2). |

**Missing buttons I recommend adding:**
- **Undo** after a delete or archive (10-second toast);
- **Duplicate check** when creating a company ("a company with this name and city already exists — open it?");
- **Retry now** in the save/sync error banner;
- **Restore** for a single company from history;
- on mobile, **Locate me** on the map and **Add company here**.

### C. Automatic saving, sync and conflicts

| ID | Item | Proposed behaviour / acceptance |
|---|---|---|
| C1 | Save status everywhere | A small indicator in the header: "Saved", "Saving…", "Offline — n changes waiting" or "Couldn't save — Retry". Forms save drafts automatically every few seconds, so an unfinished form survives a reload or a closed tab, and a draft is offered back when the form reopens. |
| C2 | Real conflict handling | Today two devices editing the same company offline means the last writer wins silently. **Proposed:** save each field separately (field-level merge). If the same field is changed differently on two devices, keep both values, mark the record "Conflict", and let the user choose per field on the Sync page. Nothing is overwritten silently. |
| C3 | Duplicate protection | IDs are unique (already true). New: warn on the same name + city or the same registration number, and match by ID during import (already done). Sending the same save twice is detected and doesn't create a second record (already true; to be tested). |
| C4 | Error handling and retry | Every failed save or sync shows a clear message in the user's language. Retries happen automatically with growing gaps (2 s → 5 min), plus a Retry button. Nothing is dropped while retrying, and changes made offline are queued and survive a reload. |
| C5 | Sync scope | Records, fields, categories, preferences, layers and the map view (already done) **plus** accounts, sessions, backups, audit, notifications, organization settings and files (A1–A7). |

### D. Performance

| ID | Problem | Fix / target |
|---|---|---|
| D1 | Two very large scripts: map rendering 794 KB and the main bundle 689 KB, loaded up front | Split them so pages load their own code (the map only when opened). Target: first screen under 300 KB of script and visible in under 2 s on a mid-range phone. |
| D2 | Records with embedded photos make each save and sync heavy (A7) | After A7, saves send only the changed records and fields, without files. Target: save in under 200 ms for 1,000 companies. |
| D3 | Long lists render every row | Show only the visible rows in Companies / Archive / Audit. Target: smooth scrolling with 5,000 companies. |
| D4 | Map with many markers | Group nearby markers at low zoom (also needed for B9). Target: 60 fps panning with 5,000 markers. |
| D5 | Memory / stability | Close unused map files, limit the tile cache, and check memory after a 30-minute session. Add error screens that recover each page on its own (partly there today). |

### E. Integrations to complete and test

| Integration | Status | Work |
|---|---|---|
| GeoCorp server (SQLite, files, live events) | Working | Add accounts, sessions, backups, audit, notifications and files (A1–A7); health check (B14) |
| Live updates between devices (live events) | Working | Reconnect indicator; test with 3 devices |
| Excel / CSV / JSON / GeoJSON / KML / KMZ / ZIP | Working | Add the tests listed in §2 for large files (50 MB, 10,000 rows) |
| MBTiles / PMTiles / GeoPackage, online satellite/terrain | Working | Test on a phone; clear message when the online source is unreachable |
| Offline app (service worker) | Fixed in round 3 | Test a full offline session: edit → reconnect → synced |
| Phone features (`tel:`, `mailto:`, camera upload, location) | Missing | B4–B6, the "Locate me" button, and photo capture from the camera |

---

## 2. Final testing plan

**Automated (run by `npm test` and repeatable at any time):**
- a server API test for every new endpoint;
- two-device sync scenarios: offline edits on both, then the conflict chooser; delete versus edit;
- backup, then restore, then verify;
- a page-level test for **every button in the B list**: it must change the data or open the right screen, not only show a message;
- a check that no button is left with only a message handler, so a fake button can't come back;
- the rendered Arabic check (already there);
- performance measurements with 5,000 companies.

**Desktop and mobile, honestly stated:** this sandbox has no real browser or phone; the browser download sites are blocked. I will:
1. run every page at phone, tablet and desktop widths in the test browser environment, checking layout, that buttons aren't covered, and the touch-target size;
2. give you a **short checklist** (about 25 steps, about 15 minutes) to run on your phone and computer on the same network. You report anything that fails and I fix it.

---

## 3. Decisions I need from you

| # | Question | My recommendation |
|---|---|---|
| D1 | Move **user accounts and sign-in to the server** so they work on every device (A2)? | **Yes** |
| D2 | The map view (layers on/off, Satellite/Terrain) is now the **same on all devices**. Keep it shared, or make it per device? | Shared layers, **per-device view**. A phone switching to Satellite then won't change the desktop. |
| D3 | Remove **all demo content** (fake members, fake sync queue and conflict, the "Contact person" / "Site inspection" templates, made-up dashboard numbers) and show real data or empty screens? | **Yes, remove**. Keep the sample companies only until you import your own, with a "Remove sample data" button. |
| D4 | Form builder "anonymous submissions" and "approval required": build an approval workflow, or remove these switches? | **Remove** unless you need approvals |
| D5 | Move photos and documents out of records into a server file store (A7)? | **Yes** (big speed and storage gain) |
| D6 | Conflict policy: field-level merge with a chooser for real clashes (C2), or keep "last edit wins"? | **Field-level merge + chooser** |
| D7 | Automatic server backup: how often and how many to keep? | **Daily, keep 14** + before every restore/import |

---

## 4. Proposed order of work

| Phase | Content | Why first |
|---|---|---|
| 1 | A1, A2, A3, A4, C4 (backups and accounts on the server, real member list, honest counters, error/retry banner) | Prevents data loss and fixes sign-in across devices |
| 2 | A5–A7, C1–C3, C5 (real sync page, conflicts, duplicates, file store, autosaved drafts) | Reliable sync and saving |
| 3 | All of B (every fake button made real or removed) + the missing buttons | Every button works |
| 4 | D1–D5 (speed and stability) | Fast on phones |
| 5 | §2 testing, BUILD-NOTES update, then your device checklist | Proof that it all works |

Each phase ends with its own commit, passing tests and a short report, so you can check progress and change direction between phases.
