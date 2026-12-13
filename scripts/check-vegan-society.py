#!/usr/bin/env python3
"""Find toiletry, cosmetic and household brands carrying The Vegan Society's Vegan Trademark that aren't on a home kind yet.

Run on the laptop (it needs normal internet):
    cd ~/Documents/ahomekind && python3 scripts/check-vegan-society.py
The Vegan Society's own product search can't be read by tools, so this uses Open Beauty Facts and Open Products Facts:
open databases (free to reuse) where people photograph packs and record the logos on them. It finds every label there
that is The Vegan Society's trademark, lists the brands of those products, compares them with every brand on this site
and writes scripts/vegan-society-report.txt. Nothing on the site is changed. Send the report to Claude, who checks each
brand before anything is added.
"""
import json, os, re, time, unicodedata, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "scripts", "vegan-society-report.txt")
UA = "a home kind - Vegan Trademark brand check - hello@ahomekind.com"   # the databases ask callers to say who they are
HOSTS = [("Open Beauty Facts", "world.openbeautyfacts.org"), ("Open Products Facts", "world.openproductsfacts.org")]

def get(url):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode("utf-8", "replace"))
        except Exception as e:
            if i == 2: print("  could not read", url, "-", e); return None
            time.sleep(8)

def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower().replace("&", "and")
    s = re.sub(r"^the\s+", "", s.strip())
    return re.sub(r"[^a-z0-9]", "", s)

# every brand already on the site, and which already carry the Vegan Trademark
known, has_vs = {}, set()
for f in ("data/brands.json", "data/peta-import.json", "data/search-extra.json", "data/search-own.json"):
    p = os.path.join(ROOT, f)
    if not os.path.exists(p): continue
    def walk(x):
        if isinstance(x, dict):
            nm = x.get("name") if isinstance(x.get("name"), str) else x.get("n") if isinstance(x.get("n"), str) else None
            if nm:
                known.setdefault(norm(nm), nm)
                for a in x.get("aliases") or []:
                    if isinstance(a, str): known.setdefault(norm(a), nm)
                if isinstance(x.get("certs"), dict) and x["certs"].get("vs"): has_vs.add(norm(nm))
            for v in x.values(): walk(v)
        elif isinstance(x, list):
            for v in x: walk(v)
    walk(json.load(open(p)))
print("Brands already on the site:", len(set(known.values())))

brands = {}   # norm -> {"name", "products": [(name, url)], "where": set()}
for label_db, host in HOSTS:
    print("Reading", label_db, "...")
    facets = get("https://%s/facets/labels.json" % host) or get("https://%s/labels.json" % host) or {}
    tags = [t for t in facets.get("tags", []) if "vegan-society" in (t.get("id") or "") or "vegan-trademark" in (t.get("id") or "")]
    if not tags:   # the usual tag names, in case the list of labels couldn't be read
        tags = [{"id": "en:vegan-society-vegan"}, {"id": "en:the-vegan-society"}, {"id": "en:vegan-society"}]
    print("  Vegan Society labels found:", ", ".join(t["id"] for t in tags))
    for t in tags:
        page = 1
        while True:
            q = urllib.parse.urlencode({"labels_tags": t["id"], "fields": "code,product_name,brands", "page_size": 100, "page": page})
            d = get("https://%s/api/v2/search?%s" % (host, q))
            prods = (d or {}).get("products") or []
            for pr in prods:
                for b in (pr.get("brands") or "").split(","):
                    b = b.strip()
                    if not b or len(norm(b)) < 2: continue
                    e = brands.setdefault(norm(b), {"name": b, "products": [], "where": set()})
                    e["where"].add(label_db)
                    if len(e["products"]) < 3:
                        e["products"].append(((pr.get("product_name") or "").strip() or "(no name)", "https://%s/product/%s" % (host, pr.get("code"))))
            print("  %s page %d: %d products" % (t["id"], page, len(prods)))
            if len(prods) < 100 or page >= 100: break
            page += 1
            time.sleep(7)   # the databases ask for no more than about 10 searches a minute
        time.sleep(7)

new = sorted((e for k, e in brands.items() if k not in known), key=lambda e: e["name"].lower())
on_site_no_vs = sorted((e for k, e in brands.items() if k in known and k not in has_vs), key=lambda e: e["name"].lower())
lines = ["Vegan Trademark brand check, %s. Source: products recorded with The Vegan Society's trademark on Open Beauty Facts and Open Products Facts." % time.strftime("%d %b %Y"), ""]
def block(title, rows):
    lines.append("%s (%d)" % (title, len(rows))); lines.append("-" * len(lines[-1]))
    for e in rows:
        lines.append("%s  [%s]" % (e["name"], ", ".join(sorted(e["where"]))))
        for nm, url in e["products"]: lines.append("    %s  %s" % (nm, url))
    lines.append("")
block("NEW: brands with Vegan Trademark products, not on a home kind", new)
block("Already on a home kind, but not yet shown with the Vegan Trademark", on_site_no_vs)
lines.append("These come from a public database where anyone can add products, so each one is checked on the pack photo before it's added.")
open(OUT, "w").write("\n".join(lines) + "\n")
print("Done. %d new brands, %d already on the site without the Vegan Trademark. Report: scripts/vegan-society-report.txt" % (len(new), len(on_site_no_vs)))
