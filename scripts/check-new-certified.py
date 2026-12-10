#!/usr/bin/env python3
"""Find brands PETA or Cruelty Free International have listed that aren't on a home kind yet.

Run on the laptop (it needs normal internet):
    cd ~/Documents/ahomekind && python3 scripts/check-new-certified.py
It reads PETA's and Cruelty Free International's own sitemaps (the lists of every page on their
sites, with the date each page last changed), compares them with every brand on this site, and
writes scripts/new-certified-report.txt. Nothing on the site is changed. Send the report to Claude,
who checks each brand properly before anything is added.
"""
import json, os, re, sys, time, unicodedata, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "scripts", "new-certified-report.txt")
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Safari/605.1.15"
SINCE = sys.argv[1] if len(sys.argv) > 1 else "2026-10-15"   # only report pages changed on or after this date

def get(url):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:
            if i == 2: print("  could not read", url, "-", e); return ""
            time.sleep(3)

def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower().replace("&", "and")
    s = re.sub(r"^the\s+", "", s.strip())
    return re.sub(r"[^a-z0-9]", "", s)

def urls(xml):
    """(url, lastmod) pairs from a sitemap"""
    out = []
    for block in re.findall(r"<url>(.*?)</url>", xml, re.S):
        loc = re.search(r"<loc>\s*(.*?)\s*</loc>", block)
        mod = re.search(r"<lastmod>\s*(.*?)\s*</lastmod>", block)
        if loc: out.append((loc.group(1), (mod.group(1)[:10] if mod else "")))
    return out

def sub_sitemaps(xml):
    return re.findall(r"<sitemap>.*?<loc>\s*(.*?)\s*</loc>", xml, re.S)

# every brand name already on the site
known = set()
for f in ("data/brands.json", "data/peta-import.json", "data/search-extra.json", "data/search-own.json"):
    p = os.path.join(ROOT, f)
    if not os.path.exists(p): continue
    def walk(x):
        if isinstance(x, dict):
            for k in ("name", "n", "slug", "s"):
                if isinstance(x.get(k), str): known.add(norm(x[k]))
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(json.load(open(p)))
print("Brands already on the site:", len(known))

# brands Ash has taken off the site on purpose: never report them again
SKIP = {"the-good-one"}

# A looser match, only used to sort the report: names that differ by a word like "skincare", "LLC" or a "-2"
# at the end are listed separately as "probably already on the site", to be checked by hand (never merged).
LOOSE_WORDS = r"\b(llc|inc|ltd|limited|co|company|pvt|private|group|uk|the|and|skincare|cosmetics|products|beauty|london)\b"
def loose(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower().replace("&", " and ").replace("-", " ")
    s = re.sub(r"\s\d$", "", s.strip())
    return re.sub(r"[^a-z0-9]", "", re.sub(LOOSE_WORDS, " ", s))
site_names = {}
for f in ("data/brands.json",):
    p = os.path.join(ROOT, f)
    if os.path.exists(p):
        raw = json.load(open(p)); rows = raw["brands"] if isinstance(raw, dict) else raw
        for b in rows:
            for nm in [b.get("name", "")] + (b.get("aliases") or []):
                if loose(nm): site_names.setdefault(loose(nm), b.get("name", ""))

def peta_heading(u):
    """PETA's own verdict line, e.g. "Yves Rocher is Cruelty-Free" or "Tide (Procter & Gamble) may not be cruelty-free"."""
    h = get(u); time.sleep(0.4)
    m = re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S)
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(1))).strip() if m else "(couldn't read the page)"

report = []

# PETA: company pages
print("Reading PETA's sitemap...")
idx = get("https://crueltyfree.peta.org/sitemap_index.xml")
peta = []
for sm in sub_sitemaps(idx):
    if "company-sitemap" not in sm: continue
    for u, mod in urls(get(sm)):
        m = re.search(r"/company/([^/]+)/?$", u)
        if m: peta.append((m.group(1), u, mod))
print("  PETA company pages:", len(peta))
new_peta = [(s, u, m) for s, u, m in peta if s not in SKIP and norm(s) not in known and (not m or m >= SINCE)]
changed_peta = [(s, u, m) for s, u, m in peta if s not in SKIP and norm(s) in known and m and m >= SINCE]
print("Reading %d PETA pages for their verdicts..." % (len(new_peta) + len(changed_peta)))
HEAD = {u: peta_heading(u) for s, u, m in new_peta + changed_peta}
def cf(u): return HEAD.get(u, "").lower().endswith("is cruelty-free") or "is cruelty-free" in HEAD.get(u, "").lower()

# Cruelty Free International (Leaping Bunny): approved brand listings
print("Reading Cruelty Free International's sitemap...")
cfi = []
top = get("https://crueltyfreeinternational.org/sitemap.xml")
maps = sub_sitemaps(top) or ["https://crueltyfreeinternational.org/sitemap.xml"]
for sm in maps:
    xml = top if sm.endswith("/sitemap.xml") and not sub_sitemaps(top) else get(sm)
    for u, mod in urls(xml):
        m = re.search(r"/approved-brands/listing/([^/?#]+)/?$", u)
        if m: cfi.append((m.group(1), u, mod))
    for sm2 in sub_sitemaps(xml):   # sitemaps can be nested one more level
        for u, mod in urls(get(sm2)):
            m = re.search(r"/approved-brands/listing/([^/?#]+)/?$", u)
            if m: cfi.append((m.group(1), u, mod))
print("  Cruelty Free International listings:", len(cfi))
new_cfi = [(s, u, m) for s, u, m in cfi if s not in SKIP and norm(s) not in known]

def block(title, rows, extra=None):
    report.append("\n%s (%d)\n%s" % (title, len(rows), "-" * len(title)))
    for s, u, m in sorted(rows, key=lambda r: r[2] or "", reverse=True):
        report.append("%s  %s  %s%s" % (m or "no date", s.replace("-", " "), u, ("  -> " + extra(s, u)) if extra else ""))

def maybe(rows): return [r for r in rows if loose(r[0]) in site_names]
def fresh(rows): return [r for r in rows if loose(r[0]) not in site_names]
peta_cf = [r for r in new_peta if cf(r[1])]
peta_not = [r for r in new_peta if not cf(r[1])]
report.append("New-brand check, %s. PETA pages changed on or after %s." % (time.strftime("%d %b %Y"), SINCE))
block("NEW on PETA's cruelty-free list, not on a home kind", fresh(peta_cf), lambda s, u: HEAD[u])
block("On PETA's cruelty-free list, probably already on the site under a slightly different name (check it's the same company)", maybe(peta_cf), lambda s, u: "site has: " + site_names[loose(s)])
block("PETA pages changed for brands already on a home kind (check the verdict still matches)", changed_peta, lambda s, u: HEAD[u])
block("PETA pages that are NOT cruelty-free listings (no action needed)", peta_not, lambda s, u: HEAD[u])
block("NEW on Cruelty Free International (Leaping Bunny), not on a home kind", fresh(new_cfi))
block("On Cruelty Free International, probably already on the site under a slightly different name (check it's the same company)", maybe(new_cfi), lambda s, u: "site has: " + site_names[loose(s)])
report.append("\nNames come from web addresses, so spelling can be rough. Nothing is added until it's checked.")
open(OUT, "w").write("\n".join(report) + "\n")
print("\nDone. Report:", OUT)
print("  %d new on PETA's cruelty-free list, %d PETA pages changed, %d new on Cruelty Free International" % (len(fresh(peta_cf)), len(changed_peta), len(fresh(new_cfi))))
