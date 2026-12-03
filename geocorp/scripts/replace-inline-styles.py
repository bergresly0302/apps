#!/usr/bin/env python3
"""Replace className-adjacent static inline styles with utility classes (Phase 1).

Only exact, safe patterns:
  A) className="literal" style={{ STATIC }}
  B) style={{ STATIC }} className="literal"   (rare ordering)
  C) <tag style={{ STATIC }}                 (no className attribute at all)
Skips when the className already contains every replacement class.
"""
import re, glob, sys

MAPPINGS = [
    # exact style object -> utility classes (order in class list is cosmetic)
    ("{ flex: 1 }", "flex-1"),
    ("{ flex: 1, minWidth: 0 }", "grow"),
    ("{ fontWeight: 600 }", "fw-600"),
    ("{ fontWeight: 550 }", "fw-550"),
    ("{ color: 'var(--accent)' }", "c-accent"),
    ("{ color: 'var(--success)' }", "c-success"),
    ("{ color: 'var(--fg-subtle)' }", "t-subtle"),
    ("{ fontWeight: 600, color: 'var(--fg-muted)' }", "fw-600 t-muted"),
    ("{ fontWeight: 550, color: 'var(--fg-muted)' }", "fw-550 t-muted"),
    ("{ gap: 'var(--sp-2)' }", "gap-2"),
    ("{ gap: 'var(--sp-3)' }", "gap-3"),
    ("{ gap: 'var(--sp-3)', flexWrap: 'wrap' }", "gap-3 flex-wrap"),
    ("{ gap: 'var(--sp-4)' }", "gap-4"),
    ("{ gap: 8 }", "gap-4"),          # sp-4 = 8px
    ("{ gap: 5 }", "gap-3"),          # snap raw 5px onto the token gap
    ("{ gap: 6 }", "gap-3"),          # sp-3 = 6px
    ("{ marginTop: 2 }", "mt-1"),     # sp-1 = 2px
    ("{ marginTop: 'var(--sp-3)' }", "mt-3"),
    ("{ padding: 'var(--sp-5)' }", "p-5"),
    ("{ width: 'auto' }", "w-auto"),
    ("{ whiteSpace: 'nowrap' }", "nowrap"),
]

total = 0
per_file = {}
for path in glob.glob("src/**/*.tsx", recursive=True):
    with open(path, encoding="utf-8") as f:
        src = f.read()
    orig = src
    file_hits = 0
    for style_lit, classes in MAPPINGS:
        lit2 = '{' + style_lit + '}'
        esc = re.escape(lit2)
        cls_words = classes.split()

        # A) className="..." style={{...}}
        def repl_a(m):
            existing = m.group(1).split()
            add = [c for c in cls_words if c not in existing]
            if not add:
                return m.group(0)
            return f'className="{" ".join(existing + add)}"'
        pat_a = re.compile(
            r'className="([^"]*)"\s+style=\s*' + esc, re.S
        )
        src, n = pat_a.subn(repl_a, src)
        # note: repl returns original when no add — count real changes below

        # B) style={{...}} className="..."
        def repl_b(m):
            existing = m.group(1).split()
            add = [c for c in cls_words if c not in existing]
            if not add:
                return m.group(0)
            return f'className="{" ".join(add + existing)}"'
        pat_b = re.compile(
            r'style=\s*' + esc + r'\s+className="([^"]*)"', re.S
        )
        src, n2 = pat_b.subn(repl_b, src)

        # C) <tag style={{...}}  (first attribute, no className anywhere on tag)
        pat_c = re.compile(
            r'<([a-zA-Z][\w.]*)\s+style=\s*' + esc + r'(?=[\s/>])', re.S
        )
        def repl_c(m):
            return f'<{m.group(1)} className="{classes}"'
        src, n3 = pat_c.subn(repl_c, src)

    if src != orig:
        # count how many style literals disappeared
        for style_lit, _ in MAPPINGS:
            _lit2 = '{' + style_lit + '}'
            before = orig.count("style=" + _lit2)
            after = src.count("style=" + _lit2)
            file_hits += max(0, before - after)
        with open(path, "w", encoding="utf-8") as f:
            f.write(src)
        per_file[path] = file_hits
        total += file_hits

for p, n in sorted(per_file.items(), key=lambda kv: -kv[1]):
    print(f"{n:4d}  {p}")
print(f"TOTAL replacements: {total}")
