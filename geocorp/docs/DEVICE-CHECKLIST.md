# GeoCorp — final device checklist (Round 4)

Run once on a **desktop** (Chrome or Edge, plus Safari or Firefox if used) and
once on a **phone** (iPhone Safari and/or Android Chrome), both on the same
network as the server. Use two devices where a step says **A / B**.
Mark each step ✓ or write what you saw. Sign in as `admin@geocorp.local`
unless a step says otherwise.

Before you start: Settings → About → note the **Build** stamp on each device.
They must match. If one doesn't, reload that device once.

| # | Step | Expected | Desktop | Phone |
|---|---|---|---|---|
| **Sign-in and accounts** |||||
| 1 | Open the app and sign in. | Dashboard appears within ~2 s (first visit) / ~1 s (after). No English flash if the language is Arabic. | | |
| 2 | Profile → change your password. | Device **B** is signed out within a minute; A stays signed in. Sign in on B with the new password. | | |
| 3 | Users & roles → add a member with the *Viewer* role; sign in as them on B. Open Companies → Add. | The permission screen appears; **Request access** sends a notification that the admin sees on A. | | |
| 4 | Users & roles → reset that member's password (admin). | The member can sign in only with the new password. | | |
| **Saving and syncing** |||||
| 5 | A: add a company with a photo and a document. | Header pill: *Saving…* → *All changes saved*. On **B** the company appears within a few seconds, photo and document open. | | |
| 6 | A edits the **phone**, B edits the **city** of the same company at the same time. | Both edits are kept on both devices. No conflict prompt. | | |
| 7 | A and B both change the **email** of the same company. | The second device shows *1 to choose*; Sync page shows both values; choose one → both devices show it. | | |
| 8 | B: turn on airplane mode / disconnect; edit two companies; reload the page. | Banner: *Offline — 2 waiting*; edits are still there after reload. Reconnect → banner clears, A shows the edits. | | |
| 9 | Open Add company, type a name and city, close the tab without saving. Reopen Add company. | *Restore draft?* offers the typed values. | | |
| 10 | Add a company with the same name and city as an existing one. | Duplicate warning with *Open it*. | | |
| **Buttons that do real work** |||||
| 11 | Company page: **Call**, **Email**, **Open website** (phone: Call). | Phone dialer / mail app / new tab open. Buttons are disabled when the value is empty. | | |
| 12 | Company page → **Export** (print/PDF), in English and in Arabic. | Print dialog with the full record; Arabic reads right-to-left. | | |
| 13 | Companies → archive 3 companies → **Undo** on the toast. | All 3 are back. | | |
| 14 | Settings → **Delete Sample Data** → Undo. | Sample companies disappear on A and B; Undo brings them back. (Skip on real data.) | | |
| 15 | Dashboard → **Export summary**; Audit → **Export log**; Archive → **Export manifest**. | Files download and open in Excel. | | |
| 16 | Settings → **Test connection**, **Download diagnostics**, **Storage audit**. | Real results; the diagnostics file contains no passwords. | | |
| **Data protection** |||||
| 17 | Backup & restore → **Back up now**; change a company; **Restore** that backup. | A safety copy is listed first; the change is undone on A and B. | | |
| 18 | Settings → Storage → **Verify data**. | *No problems found* (or a clear list of what to fix). | | |
| 19 | Import an Excel file with Arabic column headers while the app is in English. | Columns map automatically; imported records show their options correctly; a safety backup was taken. | | |
| **Speed and the map** |||||
| 20 | Companies with many records (import ~5,000 or use a large file): scroll fast to the bottom, switch to Cards, scroll again. | Scrolling stays smooth; no blank screen; the count shows every record. | | |
| 21 | Map: zoom from the world down to a street, pan around quickly. | Clusters split smoothly as you zoom; panning stays fluid; the world borders sharpen after a moment. | | |
| 22 | Map: switch Satellite ⇄ Terrain; open an offline map pack; leave the map idle for 5 minutes and come back. | Tiles reappear without errors (the pack reopens on demand). | | |
| 23 | Keep the app open for 30 minutes of normal use (map, lists, edits). Phone: switch apps and come back. | No slow-down, no reload by the browser, nothing lost. | | |
| **Offline and updates** |||||
| 24 | After using every page once online, go offline and open each page from the menu. | Every page opens. If one was never opened online, a clear *not available offline yet* screen with Reload appears — the rest of the app keeps working. | | |
| 25 | Deploy a new build while the app is open (or wait for the next update), then open a page you haven't visited. | The app reloads once to the new version, or shows *A newer version is available* → Reload. No data lost. | | |
| 26 | Switch language to Arabic and walk through Dashboard, Companies, Company page, Map, Settings. | Everything is in Arabic and laid out right-to-left; no English left. | | |

Problems: write the step number, device, what you saw, and attach
**Settings → Download diagnostics** from that device.
