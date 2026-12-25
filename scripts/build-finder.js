/* Run: node scripts/build-finder.js   (patches.py runs it on every update)
   Builds data/finder.json for the product finder (find.html, and Ask): which brands on the list make which kind of
   product (micellar water, laundry liquid, mascara...). The kinds are the ones the scanner already knows
   (data/swaps.json "types"). Evidence:
     - data/finder-evidence.json: {brand slug: {kind: how many of its products}}, sorted from each brand's products on
       Open Beauty Facts / Open Products Facts and the brand's own online shop (names and types, 19 Dec 2026) with the scanner's own words;
     - the swaps in data/swaps.json (a swap for micellar water means that brand makes micellar water);
     - data/finder-extra.json, added by hand: {"micellar": ["sukin"], ...}, e.g. from a brand's own website.
   Which brands are shown, and in what order, is decided on the page from the brand list itself, so it's never stale. */
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, "..");
function J(p, d) { try { var x = JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); return x.brands || x; } catch (e) { return d; } }
var SW = JSON.parse(fs.readFileSync(path.join(ROOT, "data/swaps.json"), "utf8"));
var B = J("data/brands.json", []), EV = J("data/finder-evidence.json", {}), EX = J("data/finder-extra.json", {});
var BY = {}; B.forEach(function (b) { if (b.slug) BY[b.slug] = b; });
var sells = {}; SW.types.forEach(function (t) { sells[t.id] = {}; });
function add(tid, slug, n) { if (sells[tid] && BY[slug]) sells[tid][slug] = (sells[tid][slug] || 0) + n; }
Object.keys(EV).forEach(function (slug) { var k = EV[slug] || {}; Object.keys(k).forEach(function (tid) { add(tid, slug, k[tid]); }); });
SW.types.forEach(function (t) { (t.picks || []).forEach(function (p) { if (p.slug) add(t.id, p.slug, 1); }); });
Object.keys(EX).forEach(function (tid) { if (tid.charAt(0) === "_") return; (EX[tid] || []).forEach(function (slug) { add(tid, slug, 1); }); });
var out = { _note: "Built by scripts/build-finder.js. sells[kind][brand slug] = how many products back it up.", updated: new Date().toISOString().slice(0, 10),
  types: SW.types.map(function (t) { return { id: t.id, label: t.label, words: t.match || [] }; }), sells: sells };
fs.writeFileSync(path.join(ROOT, "data/finder.json"), JSON.stringify(out));
var n = Object.keys(sells).reduce(function (a, k) { return a + Object.keys(sells[k]).length; }, 0);
console.log("Product finder: " + n + " brand-and-product pairs across " + SW.types.length + " kinds of product");
