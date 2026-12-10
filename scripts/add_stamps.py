import json, os, re, glob, subprocess
GOY = {"ted-baker": (2, "https://directory.goodonyou.eco/brand/ted-baker")}
MARK = "<!--ahk-stamps-->"
JS = r'''/* A Home Kind: certification + ethical rating stamps. Plain JS, no dependencies.
   Usage: AHKStamps.row({lb:true, peta:true, vegan:true, goy:{score:3, url:"..."}}) -> HTML string.
   Real logos: set img paths in S below (e.g. img:"/images/stamps/leaping-bunny.png") once permission is given. */
(function () {
  var S = {
    vegan: { short: "V",     img: null, title: "Vegan", who: null,
             means: "The brand says all of its products are vegan, but no vegan certification (such as the Vegan Society) has been found. Check the label if you need to be sure.", url: null },
    vegsays: { short: "V", img: null, title: "Says it's vegan", who: null,
             means: "The brand says all of its products are vegan, but no vegan certification (such as the Vegan Society) has been found. Check the label if you need to be sure.", url: null },
    unk:   { short: "?",    img: null, title: "Not certified", who: null,
             means: "No Leaping Bunny, PETA or Vegan Society certification found for this brand. That does not mean it tests on animals, as some brands simply have not applied.", url: null },
    ncf:   { short: "X",     img: null, title: "Tests on animals", who: null,
             means: "This brand, or the company behind it, tests on animals or sells where animal testing is required by law. The source is on the brand page.", url: null },
    vegcert: { short: "V", img: null, title: "Certified vegan", who: null,
             means: "A vegan certifier, such as the Vegan Society or V-Label, has certified this brand's products. The certifier is named on the brand page and the proof is linked in Sources.", url: null },
    vs:    { short: "VS",    img: null, title: "The Vegan Society", who: "The Vegan Society (Vegan Trademark)",
             means: "Certified by The Vegan Society: vegan, and not tested on animals by the company, on its behalf or by any company it controls, including tests required by law anywhere. It certifies products rather than whole companies, and it doesn't look at the parent company.", url: "https://www.vegansociety.com/trademark/what-vegan-trademark" },
    lb:    { short: "LB",    img: null, title: "Leaping Bunny", who: "Cruelty Free International (CCIC in the US and Canada)",
             means: "Certified by Leaping Bunny: no animal testing of ingredients or finished products, anywhere in the world, backed by supplier checks and regular audits.", url: "https://www.leapingbunny.org" },
    peta:  { short: "PETA",  img: null, title: "PETA cruelty-free", who: "PETA (Beauty Without Bunnies)",
             means: "Listed by PETA as cruelty-free: the brand has signed a statement that it does not test on animals. PETA does not audit as strictly as Leaping Bunny.", url: "https://crueltyfree.peta.org" }
  };
  var LABELS = { 1: "We Avoid", 2: "Not Good Enough", 3: "It's a Start", 4: "Good", 5: "Great" };
  var MEANS = {
    1: "Little or no concrete information, sometimes vague claims that look like greenwashing.",
    2: "Some information shared, but not enough to know what happens in the supply chain.",
    3: "Good progress on at least one of the main issues.",
    4: "Many positive steps, often leading on a key issue, and usually very transparent.",
    5: "Strong in at least two areas, with certifications, and very transparent."
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function stamp(key) {
    var s = S[key]; if (!s) return "";
    var inner = s.img ? '<img src="' + s.img + '" alt="" width="28" height="28">' : '<span class="ahk-stamp-txt">' + s.short + "</span>";
    return '<button type="button" class="ahk-stamp ahk-stamp-' + key + '" data-stamp="' + key + '" aria-label="' + esc(s.title) + ', tap for details">' + inner + "</button>";
  }
  function rating(g) {
    if (!g || !LABELS[g.score]) return "";  // not rated by Good On You: show nothing
    return '<button type="button" class="ahk-rating ahk-r' + g.score + '" data-stamp="goy" data-score="' + g.score + '" data-url="' + esc(g.url || "https://directory.goodonyou.eco") + '" aria-label="Ethical rating: ' + LABELS[g.score] + ', tap for details">' +
      '<span class="ahk-rating-n">' + g.score + '</span><span class="ahk-rating-t"><b>Ethical rating &middot; Good On You</b>' + LABELS[g.score] + "</span></button>";
  }
  function gsg(g) {
    if (!g || g.score == null) return "";
    var c = g.score >= 80 ? "ahk-g" : g.score >= 60 ? "ahk-g ahk-g-mid" : "ahk-g ahk-g-lo";
    return '<button type="button" class="ahk-rating ' + c + '" data-stamp="gsg" data-score="' + g.score + '" data-url="' + esc(g.url || "https://thegoodshoppingguide.com") + '" aria-label="Ethical score: ' + g.score + ' out of 100, tap for details">' +
      '<span class="ahk-rating-n">' + g.score + '</span><span class="ahk-rating-t"><b>Ethical score &middot; Good Shopping Guide</b>' + g.score + " out of 100</span></button>";
  }
  function ratingC(g) {
    if (!g || !LABELS[g.score]) return "";
    return '<button type="button" class="ahk-eth ahk-r' + g.score + '" data-stamp="goy" data-score="' + g.score + '" data-url="' + esc(g.url || "https://directory.goodonyou.eco") + '" aria-label="Ethical rating: ' + LABELS[g.score] + ', tap for details">' +
      '<span class="ahk-eth-c"><b>' + g.score + '</b><i>/5</i></span><span class="ahk-eth-l">ethical</span></button>';
  }
  function gsgC(g) {
    if (!g || g.score == null) return "";
    var c = g.score >= 80 ? "ahk-g" : g.score >= 60 ? "ahk-g ahk-g-mid" : "ahk-g ahk-g-lo";
    return '<button type="button" class="ahk-eth ' + c + '" data-stamp="gsg" data-score="' + g.score + '" data-url="' + esc(g.url || "https://thegoodshoppingguide.com") + '" aria-label="Ethical score: ' + g.score + ' out of 100, tap for details">' +
      '<span class="ahk-eth-c"><b>' + g.score + '</b><i>/100</i></span><span class="ahk-eth-l">ethical</span></button>';
  }
  function row(o, compact) {
    var h = ["unk", "ncf", "vegan", "vegcert", "vegsays", "lb", "peta", "vs"].filter(function (k) { return o[k]; }).map(stamp).join("");
    if (compact) return '<div class="ahk-stamps ahk-stamps-c">' + h + ratingC(o.goy) + gsgC(o.gsg) + "</div>";
    return '<div class="ahk-stamps">' + h + rating(o.goy) + gsg(o.gsg) + "</div>";
  }
  var dlg;
  function open(btn) {
    var k = btn.getAttribute("data-stamp"), t, who, m, u, ex = "";
    if (k === "goy") {
      var n = +btn.getAttribute("data-score");
      t = "Ethical rating: " + LABELS[n] + " (" + n + " out of 5)"; who = "Good On You"; m = MEANS[n]; u = btn.getAttribute("data-url");
      ex = "<p>This looks at how a brand treats people, the planet and animals overall. It is <b>not</b> about animal testing, so it is separate from the cruelty-free stamp.</p><p class=\"ahk-key\">" + [5,4,3,2,1].map(function (k) { return (k === n ? "<b>" : "") + k + " " + LABELS[k] + (k === n ? "</b>" : ""); }).join(" &middot; ") + "</p><p><b>The rating, the 1 to 5 scale and its labels all belong to Good On You, an independent brand rating organisation. They are not my own rating.</b></p>";
    } else if (k === "gsg") {
      var gn = +btn.getAttribute("data-score");
      t = "Ethical score: " + gn + " out of 100"; who = "The Good Shopping Guide"; u = btn.getAttribute("data-url");
      m = "The Good Shopping Guide scores brands out of 100 on how they treat the environment, animals and people, and compares them with other brands in the same category.";
      ex = "<p>It is <b>not</b> about animal testing, so it is separate from the cruelty-free stamp. The score and the scale belong to the Good Shopping Guide, an independent ethical rating organisation. They are not my own rating.</p>";
    } else { var s = S[k]; t = s.title; who = s.who; m = s.means; u = s.url; }
    if (!dlg) {
      dlg = document.createElement("div"); dlg.className = "ahk-dlg"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.hidden = true;
      dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.hasAttribute("data-close")) close(); });
      document.body.appendChild(dlg);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    }
    dlg.innerHTML = '<div class="ahk-card"><h3>' + esc(t) + '</h3>' + (who ? '<p class="ahk-who">By ' + esc(who) + "</p>" : "") + "<p>" + esc(m) + "</p>" + ex +
      (u ? '<p><a href="' + esc(u) + '" target="_blank" rel="noopener">' + (k === "goy" ? "See the rating on Good On You" : k === "gsg" ? "See the score on the Good Shopping Guide" : "Visit " + esc(who.split(" (")[0])) + "</a></p>" : "") +
      '<button type="button" data-close class="ahk-close">Close</button></div>';
    dlg.hidden = false; dlg.querySelector(".ahk-close").focus();
  }
  function close() { if (dlg) dlg.hidden = true; }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-stamp]"); if (b) open(b); });
  window.AHKStamps = { row: row, stamp: stamp, rating: rating, config: S };
})();
'''
open("js/stamps.js", "w", encoding="utf-8").write(JS)
def run(c):
    print(">", c); subprocess.run(c, shell=True, check=False)
run("node scripts/generate-brand-pages.js"); run("node scripts/generate-brand-check.js")
raw = json.load(open("data/brands.json")); brands = raw["brands"] if isinstance(raw, dict) else raw
MOUNT = ("<script>document.querySelectorAll('.ahk-stamps-mount').forEach(function(e){var o={};"
 "(e.dataset.s||'').split(',').forEach(function(x){if(x)o[x]=1});"
 "if(e.dataset.g)o.goy={score:+e.dataset.g,url:e.dataset.u};if(e.dataset.gs)o.gsg={score:+e.dataset.gs,url:e.dataset.gu};e.innerHTML=AHKStamps.row(o)});</script>")
done = skipped = 0
for b in brands:
    files = glob.glob("*/%s/index.html" % b["slug"]) or glob.glob("%s/index.html" % b["slug"])
    if not files: skipped += 1; continue
    f = files[0]; h = open(f, encoding="utf-8").read()
    if MARK in h or "</h1>" not in h: skipped += 1; continue
    t = b.get("tier", ""); n = (b.get("note") or "") + " " + (b.get("claim") or "")
    s = []
    if t == "unverified": s.append("unk")
    if t == "bad": s.append("ncf")
    if b.get("vegan") == "full" and b.get("veganBasis") in ("certified", "brand"): s.append("vegcert" if b.get("veganBasis") == "certified" else "vegsays")
    if t in ("good","check","warn") and (b.get("certs") or {}).get("lb"): s.append("lb")
    if t in ("good","check","warn") and (b.get("certs") or {}).get("peta"): s.append("peta")
    if t in ("good","check","warn") and (b.get("certs") or {}).get("vs"):
        s.append("vs")
        if "vegcert" in s: s.remove("vegcert")
    g = GOY.get(b["slug"]); ga = (' data-g="%d" data-u="%s"' % g) if g else ""
    div = '%s<div class="ahk-stamps-mount" data-s="%s"%s></div>' % (MARK, ",".join(s), ga)
    h = h.replace("</h1>", "</h1>" + div, 1)
    d = os.path.relpath(".", os.path.dirname(f))
    h = h.replace("</head>", '<link rel="stylesheet" href="%s/css/stamps.css"></head>' % d, 1)
    h = h.replace("</body>", '<script src="%s/js/stamps.js"></script>%s</body>' % (d, MOUNT), 1)
    open(f, "w", encoding="utf-8").write(h); done += 1
print("Stamps added to", done, "pages; skipped", skipped)
_sw = open("sw.js").read(); _m = re.search(r"ahk-shell-v(\d+)", _sw)
if _m: open("sw.js", "w").write(_sw.replace(_m.group(0), "ahk-shell-v%d" % (int(_m.group(1)) + 1), 1))
run('git add -A . && git commit -m "Add certification stamps, ethical rating and not-certified stamps to brand pages"')
