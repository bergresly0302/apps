# GeoCorp GIS — Specification package

This folder holds the organized, reconciled specification built from the four uploaded files in `../uploads/`.

| File | What it is |
| :--- | :--- |
| **`GeoCorp_GIS_Consolidated_Master_Specification.md`** | The deliverable. One consolidated master specification, organized by section and interface. |

## What was consolidated

Four uploads → **33 document instances** → **12 distinct normative/planning sources** after removing byte-identical duplicates, strict subsets and superseded versions.

| Upload | Contents | Disposition |
| :--- | :--- | :--- |
| `Offline_Company_Mapping_Specifications(2).md` | SRS v4.0, 1,378 lines | Primary requirements source (T1) |
| `Offline_Company_Mapping_Specifications.md` | SRS v3.5, 1,272 lines | Superseded (T5) |
| `All_Specifications_Complete_Compilation.md` | 27 documents, 44,709 lines | Source of 12 normative + planning documents; the rest are duplicates/subsets |
| `All_Specifications_Complete_Compilation(1).md` | 8 documents, 18,186 lines | Strict subset of the above — adds nothing |

## Structure of the deliverable

| Part | Content |
| :--- | :--- |
| Front matter | Reading guide, **authority tiers T1–T5**, 33-document inventory and disposition |
| **A** | Product, scope, exclusions, operating modes, success criteria |
| **B** | Architecture, tech baseline, the 15 non-negotiable technical rules, performance/security targets |
| **C** | Data model (tables), hybrid field storage, migrations, API conventions, 96+ endpoint catalogue, error contract, validation rules |
| **D** | **60 functional requirements F-01…F-60** in 9 groups, each with rules + acceptance + source citation |
| **E** | **Interface specification**: shell + 22 screens, each with control inventory, permissions, offline behaviour and states; then cross-screen standards, permission matrix, selection/deletion rules, shortcuts, responsive rules, state requirements, acceptance checklist |
| **F** | Definition of Done, 12 test groups, AT-01…09 scenarios, 27-point checklist, evidence standard, **reported status/known gaps**, modules M01–M12, backlog EPIC A–J, roadmap, **DEC-01…24**, risk register, deliverables, change control |
| **G** | Field catalogue (60 + 5), 34 permission codes + seeded roles, error codes, glossary, provenance map, **reconciliation register R-01…R-20**, open items |

## Key reconciliation decisions

Recorded in full in **Appendix G-6**. The five that change how the project should be read:

1. **Authority tiers.** The two "master" documents govern scope; the interface inventories govern controls; the developer's "implemented & tested" claims are treated as a **work list, not acceptance**.
2. **Map engine (R-01).** The sources contradict each other (MapLibre vs. Leaflet). Resolved as capability-defined: Leaflet is the certified Release-1 engine, MapLibre allowed with written sign-off, and a WebGL probe with visible fallback is mandatory.
3. **Field types (R-02).** Sources claim 20, 25, 61 and "60+5". The specification's **60 core + 5 extended = 65 library entries** governs; the 20 in the reported build is a build fact, not a scope fact. Release phasing → `DEC-01`.
4. **Settings must work (R-07).** The as-built report states that no screen reads a settings key except the taxonomy tabs. A rendered setting that changes nothing is classified as a **defect**.
5. **Restore completeness (R-09).** Manifest validation is explicitly rejected as evidence of restore; every backup component and relationship must be restored and verified.

## Unresolved items

24 decisions (`DEC-01`…`DEC-24`) remain open and are listed in §G-7.1. They must be signed off before scope, price and schedule are locked.

## Provenance

Per-document citations use the abbreviations declared in the front matter (`SRS`, `MS`, `IC`, `SCR`, `ASB`, `PB`, `FC`, `EP`, `AP`, `DECREG`, `OD`, `ARC`, `CSRS`). The mapping from every consolidated topic back to its sources is in **Appendix G-5**.
