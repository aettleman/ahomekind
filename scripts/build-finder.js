/* Run: node scripts/build-finder.js   (patches.py runs it on every update)
   Builds data/finder.json for the product finder (find.html, and Ask): which brands on the list make which kind of thing.
   Kinds of thing, and the words people use for them, are in data/find-kinds.json (edit by hand).
   Evidence:
     - data/find/<kind>.json: real products by name, read from the brands' own online shops on 28 Dec 2026. Only products from
       brands certified cruelty-free whose whole range is vegan, or whose own shop page says that product is vegan;
     - data/find-also.json: how many more of its products are that kind, where the shop page doesn't say vegan;
     - data/finder-evidence.json: products on Open Beauty Facts / Open Products Facts (19 Dec 2026), for brands without a shop I could read;
     - the swaps in data/swaps.json, and data/finder-extra.json (added by hand).
   Which brands are shown, and in what order, is decided on the page from the brand list itself, so it's never stale. */
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, "..");
function J(p, d) { try { var x = JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); return x.brands || x; } catch (e) { return d; } }
var KJ = JSON.parse(fs.readFileSync(path.join(ROOT, "data/find-kinds.json"), "utf8")), SW = JSON.parse(fs.readFileSync(path.join(ROOT, "data/swaps.json"), "utf8"));
var B = J("data/brands.json", []), EV = J("data/finder-evidence.json", {}), EX = J("data/finder-extra.json", {}), AL = J("data/find-also.json", {}), PX = J("data/search-extra.json", []);
var BY = {}; B.forEach(function (b) { if (b.slug) BY[b.slug] = b; });
var sells = {}, named = {}, read = {}, total = 0, makers = {};
KJ.kinds.forEach(function (t) { sells[t.id] = {}; named[t.id] = {}; });
function add(tid, slug, n) { if (sells[tid] && BY[slug]) sells[tid][slug] = (sells[tid][slug] || 0) + n; }
function ok(b) { return b && (b.tier === "good" || b.tier === "check" || b.tier === "warn"); }
KJ.kinds.forEach(function (t) {
  var d = J("data/find/" + t.id + ".json", {});
  Object.keys(d).forEach(function (s) { if (!ok(BY[s])) return; named[t.id][s] = d[s].length; read[s] = 1; add(t.id, s, d[s].length); total += d[s].length; makers[s] = 1; });
});
Object.keys(AL).forEach(function (tid) { Object.keys(AL[tid]).forEach(function (s) { read[s] = 1; add(tid, s, AL[tid][s]); }); });
/* These older kinds were wider than they are now (soap used to include hand wash), so for them the old counts only say a brand
   makes one or the other. They're only used where nothing better is known, and never for a brand whose own shop I've read. */
Object.keys(EV).forEach(function (slug) { if (read[slug]) return; var k = EV[slug] || {}; Object.keys(k).forEach(function (tid) { add(tid, slug, k[tid]); }); });
SW.types.forEach(function (t) { (t.picks || []).forEach(function (p) { if (p.slug) add(t.id, p.slug, 1); }); });
Object.keys(EX).forEach(function (tid) { if (tid.charAt(0) === "_") return; (EX[tid] || []).forEach(function (slug) { add(tid, slug, 1); }); });
/* names on PETA's cruelty-free and vegan list that say what they make ("Blue Moon Candles"): somewhere else to look */
var SAY = { candle: /\bcandles?\b|\bwicks?\b/i, soap: /\bsoaps?\b|\bsuds\b/i, nail: /\bnails?\b|lacquer|nail ?polish/i, shampoo: /\bhair ?care\b|\bhair\b/i, curl: /\bcurls?\b/i, "false-lashes": /\blash(es)?\b/i, brow: /\bbrows?\b/i,
  fragrance: /perfumes?|parfums?|\bfragrances?\b/i, "baby-skin": /\bbaby\b|\bbabies\b/i, "dog-shampoo": /\bdogs?\b|\bpets?\b|\bpaws?\b|\bpup/i, cleaning: /\bclean(er|ing)\b|laundry/i, toothpaste: /\bteeth\b|\btooth|dental|\boral\b/i,
  beard: /\bbeard|\bshav(e|ing)\b/i, "fake-tan": /\btan(ning)?\b|\bbronze/i, "bubble-bath": /\bbath\b|\bbubble/i, balm: /tattoo/i, "essential-oil": /\boils\b|aroma/i, deodorant: /deodorants?\b|\bpits?\b/i, moisturiser: /skin ?care/i };
var peta = {};
Object.keys(SAY).forEach(function (k) { var l = PX.filter(function (x) { return x[2] === "good" && SAY[k].test(x[0]); }).map(function (x) { return x[0]; }).sort(function (a, b) { return a.localeCompare(b); }); if (l.length) peta[k] = l; });
var out = { _note: "Built by scripts/build-finder.js. sells[kind][brand slug] = how many products back it up; named = how many of them are listed by name in data/find/.", updated: new Date().toISOString().slice(0, 10),
  total: total, makers: Object.keys(makers).length, groups: KJ.groups, atts: KJ.atts, out: KJ.out, shops: KJ.shops,
  types: KJ.kinds.map(function (t) { return { id: t.id, label: t.label, plural: t.plural, g: t.g, words: t.words || [] }; }), sells: sells, named: named, peta: peta };
fs.writeFileSync(path.join(ROOT, "data/finder.json"), JSON.stringify(out));
var n = Object.keys(sells).reduce(function (a, k) { return a + Object.keys(sells[k]).length; }, 0);
console.log("Product finder: " + total + " products by name from " + out.makers + " brands; " + n + " brand-and-product pairs across " + KJ.kinds.length + " kinds of thing");
