# GeoCorp — UI/UX Modernization Roadmap

> Purpose: a shared, prioritized plan for turning the current interface into a
> polished, modern, cohesive product. Each phase is independently shippable
> and has explicit acceptance criteria. Update the checkboxes as work lands.

## 1. Where we stand (audit snapshot)

**Strengths to build on**

| Area | State |
|---|---|
| Design tokens | `styles/tokens.css` — full scale: type (`--fs-*`), space (`--sp-1..14`), radii, motion (`--dur-*`, `--ease*`), z-index, shell metrics |
| Visual identity | Dark theme with gold accent (`#caa25a`), brand gradients (`modern.css`), ambient background — a distinctive signature already exists |
| Typography | IBM Plex Sans + IBM Plex Sans Arabic — coherent bilingual family |
| Bilingual + RTL | EN/AR dictionaries, dedicated `rtl.css`, physical-property layout rules |
| Component primitives | `ui/primitives.tsx`: Button, Modal (focus trap, Esc, scroll lock, modal stack), ConfirmDialog, Menu, Switch, Segmented, Field patterns |
| Themes | `data-theme="light"` support exists alongside dark |
| Dialog safety | *(new)* Modal backdrop is inert — closing only via Cancel / ✕ / Esc |

**Gaps to close**

| Gap | Evidence | Risk |
|---|---|---|
| Inline styles | **546** `style={{…}}` occurrences; **188** className-adjacent ones extracted to `utilities.css` this round | remaining ~360 are multi-prop/dynamic combos — tracked per PR |
| Fragmented CSS | **12 files / ~4,540 lines**; `modern.css` and `customize.css` re-define tokens (e.g. radii) after `tokens.css` | overrides silently fight each other |
| Thin, scattered responsiveness | ~~33 media queries in 6 files~~ → canonical scale **560 / 640 / 768 / 1024 / 1280 / 1440** applied to every layout query; sub-560 (190–460) kept as component micro-breakpoints | uneven tablet/mobile experience |
| No shared page scaffold | 15 pages each compose headers/actions/sections ad hoc | inconsistent navigation rhythm |
| Table/list variety | Companies, Users, Forms, ImportExport… each style density, hover, empty states differently | inconsistent data UX |
| State coverage | loading / empty / error patterns not standardized | unfinished-feeling screens |

## 2. Principles (how we work)

1. **Tokens first** — no raw hex/px in components; only `var(--…)`. New values go into `tokens.css`.
2. **One home per concern** — component look lives in `components.css`/`forms.css`; later layers (`modern.css`, `customize.css`) only *add*, never re-define tokens.
3. **One pattern per job** — one page header, one table, one form field, one modal, one empty state.
4. **Bilingual by default** — every new string EN+AR, layout must survive RTL flip.
5. **Responsive from the start** — design at 360 / 768 / 1280, not desktop-only.
6. **Data-safe dialogs** — explicit close actions only; confirm before discarding user input (decision pending).
7. **Accessible motion** — `prefers-reduced-motion`, visible `:focus-visible`, AA contrast.

## 3. Phases

### Phase 1 — Design-system consolidation *(foundation)*
- [x] Audit & unify token re-definitions; make `tokens.css` the single source (fold radius/gradient overrides from `modern.css`/`customize.css`) — *done (Stage XII.6): effective radii + brand gradients now defined only in `tokens.css`; `modern.css` override block removed.*
- [x] Define the canonical **breakpoint scale** in one place; migrate all 33 media queries to it. — *done (Stage XII.7): scale **560 / 640 / 768 / 1024 / 1280 / 1440** documented in `tokens.css` (media queries can't read custom properties); all layout queries across 6 CSS files migrated; component micro-breakpoints (190–460) intentionally left scoped.*
- [x] Inventory the 546 inline styles: extract repeated patterns into utility classes. — *done (Stage XII.7): `styles/utilities.css` (flex-1, grow, gaps, fw-550/600, colors…) imported last in `index.css`; **188** static className-adjacent styles converted. Remaining ~360 are multi-prop/dynamic combos — migrate opportunistically.*
- [ ] Component API sheet: Button (variants × sizes), Field, Modal, Badge, Card, Table, EmptyState — documented + enforced. *(not started — doc task)*
- **Accept:** no token re-definitions outside `tokens.css`; new PRs contain zero raw hex/px.

### Phase 2 — Layout & navigation shell
- [x] Shared `PageHeader` (title, subtitle, primary/secondary actions, optional filters) used by all 15 pages. — *13/15 through `PageHeader`; Login (auth hero) and CompanyDetail (detail-head: logo+badges+meta+actions) are deliberate bespoke patterns.*
- [ ] Consistent content width (`--shell-max`), section rhythm (`--sp-*` scale), card/section elevation rules. *(scale exists — full-page audit pending)*
- [ ] Sidebar/header states: active item, collapse, keyboard navigation, breadcrumbs for nested routes. *(mobile drawer + header wrap exist; breadcrumbs not built)*
- [x] Standard **empty states** (icon + explanation + CTA) and page-level loading skeletons. — *`.empty` shared class + `Skeleton`/`SkeletonRow` primitives in use across pages.*
- **Accept:** every page renders through the same scaffold; screenshots at 1280px show identical header/spacing rhythm.

### Phase 3 — Forms & dialogs
- [ ] One field pattern: label, help, error, required marker, disabled — `Field` used everywhere (Settings, Users, FormBuilder, CompanyForm).
- [ ] Validation UX: inline errors on blur, summary on submit, preserved input on failure.
- [x] Dialog rules: inert backdrop ✓, focus returns to trigger, Esc/✕ consistent, **dirty-form confirmation** ✓ — *CompanyForm (XII.6) **and FieldEditor** (XII.7: snapshot-guard Cancel/✕/Esc → «Discard changes?»; untouched closes instantly; save/delete bypass the guard); consistent footer order (Cancel → Primary); destructive confirms use `variant="danger"` (SectionManager, FieldManager, ManageOptionsDialog).*
- [ ] Touch targets ≥ 40px on all controls (incl. Arabic large-target rule already defined for map controls).
- **Accept:** CompanyForm / Settings / Users pass the form checklist with no visual exceptions.

### Phase 4 — Data display (most-used screens)
- [x] Single `Table`/`List` treatment: density scale, hover/selected rows, sticky header, column alignment. — *shared `.table-wrap` / `.table` / `.table--cards` system in `forms.css` + `.table--sticky`; rows/hover/selected uniform across pages.*
- [x] Status chips (badges) vocabulary: consistent colors for active/archived/draft/error. — *badge tone system in `components.css`: neutral/accent/success/warning/danger/info/violet (+ `--sm`).*
- [ ] Loading, empty, error, and pagination patterns shared across Companies, Users, Forms, Reports, ImportExport. *(empty/skeleton exist — pagination + error-pattern sweep pending)*
- **Accept:** two screens side by side share identical row height, hover, badge, and empty-state styles.

### Phase 5 — Responsiveness & touch
- [x] Mobile nav pattern (sidebar → drawer), header collapse. — *`.mobile-nav-trigger` + sidebar hidden ≤768 + header wrap in `responsive.css`.*
- [ ] Tables → stacked cards below 768px; filters collapse into a sheet. — *partial: `.table--cards` collapse ✓ at 768; filter sheet not built.*
- [x] Map page: controls re-flow (existing Arabic control geometry respected), modal bottom-sheet (exists) polished. — *control geometry per spec (32×32, tops 8/44/80, right 8, never mirrored); bottom-sheet modal ≤520px exists.*
- [ ] Verify 360 / 768 / 1280 on the top 6 pages; no horizontal scroll anywhere. *(visual pass blocked — no browser tooling in sandbox; breakpoint normalization is the structural substitute)*
- **Accept:** checklist pass on Phone (360), Tablet (768), Desktop (1280) for Dashboard, Companies, MapView, Forms, Settings, Misc.

### Phase 6 — Visual identity & motion
- [ ] Elevate the existing gold/dark signature: consistent elevation & border language, refined gradients, chart palette.
- [ ] Light theme parity pass (same components, same rhythm).
- [x] Micro-interactions: hover/press transitions from `--dur-*`/`--ease*`, toast/enter motion, `prefers-reduced-motion`. — *duration/ease tokens in use; **global** reduced-motion `*` catch-all + `data-motion="reduced"` override in `responsive.css`/`tokens.css`. (Skeleton shimmer not built — fold into Phase 6.)*
- [ ] Icon audit: one stroke style, one size scale.
- **Accept:** dark & light both pass the visual checklist; all motion uses tokens; focus rings visible on every interactive element.

## 4. Suggested execution order

**1 → 2 → 3** for a foundation-first pass (invisible consistency, then structure, then forms),
or **1 → 4 → 2** if daily data screens matter most. Phase 5 runs continuously alongside
whenever a screen is touched; Phase 6 is the final coat.

## 5. Working agreement

- One phase (or sub-task) per PR, with before/after screenshots described in the PR body.
- `npm run build`, `npm test`, `tsc --noEmit` stay green — UI work never breaks the 9-section pipeline.
- Arabic strings land in the same change as English ones.
