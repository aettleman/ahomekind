#!/usr/bin/env python3
"""a home kind: whole-site consistency check. Runs every day on GitHub (health-check.yml) and can be run on the laptop:
    cd ~/Documents/ahomekind && python3 scripts/site-check.py
It looks for the kinds of mistakes that have happened before, so they're caught before anyone sees them:
  - a brand whose note says it's certified while its verdict says "not verified" (Willow & Watch, Rosie Hill, Dec 2026)
  - a brand shown as certified with no certification behind it, or shown as testing while certified
  - a brand with no page, or a scanner brand file that's out of step with the main list
  - any page reading text with its own copy of the old reader instead of js/front-read.js (the Superdrug and
    ingredients-label misses, Dec 2026)
  - one script or stylesheet referenced at different versions on different pages
  - links and files on the site that point to something that doesn't exist
Problems make the check fail (GitHub then emails the owner). Warnings are listed but don't fail it.
"""
import glob, json, os, re, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
problems, warnings = [], []

# ---------- brand data ----------
raw = json.load(open("data/brands.json", encoding="utf-8"))
B = raw["brands"] if isinstance(raw, dict) else raw
lite = json.load(open("data/brands-lite.json", encoding="utf-8"))
CLAIMS_CERT = re.compile(r"^(Certified cruelty-free|Leaping Bunny certified|Newly certified|PETA lists \S.* as cruelty-free)")
NEGATED = re.compile(r"isn.t certified|not certified|isn.t on|couldn.t find|no longer|isn.t listed", re.I)
slugs = {}
for b in B:
    nm, sl, tier = b.get("name", "?"), b.get("slug"), b.get("tier")
    certs = b.get("certs") or {}
    certified = any(certs.get(k) for k in ("lb", "peta", "vs"))
    note = (b.get("note") or "").strip()
    if not sl: problems.append("%s has no slug" % nm); continue
    if sl in slugs: problems.append("two brands share the slug %s (%s, %s)" % (sl, slugs[sl], nm))
    slugs[sl] = nm
    if tier not in ("good", "check", "warn", "bad", "unverified"): problems.append("%s has an unknown verdict %r" % (nm, tier))
    if tier in ("good", "check", "warn") and not certified:
        problems.append("%s is shown as certified (%s) but has no certification recorded" % (nm, tier))
    if tier == "unverified" and CLAIMS_CERT.search(note) and not NEGATED.search(note):
        problems.append("%s: its note says it's certified, but its verdict is 'not verified'" % nm)
    if tier == "bad" and certified:
        problems.append("%s is shown as testing on animals but also as certified" % nm)
    if not note: problems.append("%s has no note" % nm)
    if not b.get("sources"):
        (problems if tier != "unverified" else warnings).append("%s has no source" % nm)
    if not os.path.exists(os.path.join("brands", sl, "index.html")):
        warnings.append("%s has no brand page yet (brands/%s/)" % (nm, sl))
lite_slugs = {x.get("slug") for x in lite}
missing = [s for s in slugs if s not in lite_slugs]
if missing: problems.append("the scanners' brand file (data/brands-lite.json) is missing %d brands, e.g. %s" % (len(missing), ", ".join(missing[:5])))
for x in lite:
    full = next((b for b in B if b.get("slug") == x.get("slug")), None)
    if full and full.get("tier") != x.get("tier"):
        problems.append("%s: the scanners say %s but the brand list says %s" % (x.get("name"), x.get("tier"), full.get("tier"))); break

# ---------- pages ----------
pages = [f for f in glob.glob("**/*.html", recursive=True) if not f.startswith(("node_modules", ".git"))]
READER_OK = {"js/front-read.js"}
FALLBACK_OK = {"ingredient-check.html", "shelf.html"}   # keep the old reader only as a fallback behind js/front-read.js
versions = {}
for f in pages:
    t = open(f, encoding="utf-8", errors="replace").read()
    if "Tesseract.recognize" in t or "Tesseract.createWorker" in t:
        if f not in FALLBACK_OK: problems.append("%s reads text with its own copy of the old reader; use js/front-read.js like the other scanners" % f)
        elif "front-read.js" not in t: problems.append("%s uses the old text reader without the strong one (js/front-read.js)" % f)
    for m in re.finditer(r'(?:src|href)="(?:\.?/)?((?:js|css)/[\w.-]+\.(?:js|css))\?v=([\w.-]+)"', t):
        versions.setdefault(m.group(1), {}).setdefault(m.group(2), []).append(f)
    base = os.path.dirname(f)
    for m in re.finditer(r'(?:href|src)="([^"]+)"', t):
        u = m.group(1)
        if re.match(r"^(https?:|mailto:|tel:|data:|javascript:|#|\{|\$|sms:|//)", u) or "'" in u or "+" in u: continue
        p = urllib.parse.unquote(u.split("#")[0].split("?")[0])
        if not p: continue
        tgt = p[1:] if p.startswith("/") else os.path.normpath(os.path.join(base, p))
        if not (os.path.exists(tgt) or os.path.exists(tgt + ".html") or os.path.exists(os.path.join(tgt, "index.html"))):
            problems.append("%s links to %s, which doesn't exist" % (f, u))
NO_CACHE = {"css/app.css", "js/site.js"}   # always re-checked by the browser (_headers), so their version numbers don't matter
for fn, vs in versions.items():
    if len(vs) > 1 and fn not in NO_CACHE:
        detail = "; ".join("v=%s on %d page(s), e.g. %s" % (v, len(fs), fs[0]) for v, fs in sorted(vs.items()))
        problems.append("%s is loaded at different versions: %s" % (fn, detail))
for fn in versions:
    if not os.path.exists(fn): problems.append("%s is referenced but doesn't exist" % fn)

# ---------- report ----------
print("Site check: %d brands, %d pages." % (len(B), len(pages)))
for w in warnings[:40]: print("  warning:", w)
if len(warnings) > 40: print("  ... and %d more warnings" % (len(warnings) - 40))
if problems:
    print("PROBLEMS (%d):" % len(problems))
    for p in problems[:80]: print("  -", p)
    sys.exit(1)
print("No problems found.")
