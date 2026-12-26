/* Run: node scripts/audit-consistency.js   (after scripts/site_update.py)
   Checks that every place on the site says the same thing about each brand: the brand list itself,
   each brand page (headline, vegan line, questions and answers, search snippet, structured data),
   the Brand check cards, the search and Ask data, and the scanner. Also checks every brand can be
   found by its name, its other names and its short name (BPerfect for BPerfect Cosmetics).
   Prints each problem; exits 1 if there are any. */
var fs = require("fs"), path = require("path"), vm = require("vm");
var ROOT = path.join(__dirname, "..");
function rd(p) { return fs.readFileSync(path.join(ROOT, p), "utf8"); }
function J(p) { var d = JSON.parse(rd(p)); return d.brands || d; }
var B = J("data/brands.json").filter(function (b) { return b.slug; });
var LITE = {}; J("data/brands-lite.json").forEach(function (b) { LITE[b.slug] = b; });
var OWN = {}; J("data/search-own.json").forEach(function (x) { OWN[x[1]] = x; });
var V = require("../js/verdict.js");
var probs = [], byKind = {};
var BY = {}; B.forEach(function (b) { BY[b.slug] = b; });
function bad(kind, b, msg) { probs.push([kind, b ? b.name : "", msg]); byKind[kind] = (byKind[kind] || 0) + 1; }
function text(h) { return String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&middot;/g, "·").replace(/\s+/g, " ").replace(/ ([.,;:!?])/g, "$1").trim(); }
var lc = function (s) { return String(s || "").toLowerCase(); };

/* ---------- 1. the brand list itself ---------- */
var CF = { good: 1, check: 1, warn: 1 };
var OWNERS_TEST = {}; B.forEach(function (b) { if (b.tier === "bad") OWNERS_TEST[lc(b.name)] = 1; });   // companies with their own page that test
B.forEach(function (b) {
  var c = b.certs || {}, v = V.vegan(b), n = lc(b.note);
  if (!b.tier || !V.TIERS[b.tier]) bad("data", b, "unknown tier " + b.tier);
  if (CF[b.tier] && !(c.lb || c.peta || c.vs)) bad("data", b, b.tier + " (certified cruelty-free) but no certifier on file");
  if (b.tier === "good" && v !== "cert") bad("data", b, "shown as cruelty-free AND vegan, but vegan is '" + v + "'");
  if (b.tier === "warn" && !b.parentCompany) bad("data", b, "owner-isn't answer with no owner named");
  if (b.ownerNotCertified && (!b.parentCompany || (b.tier !== "good" && b.tier !== "check") || b.parentTestsOnAnimals)) bad("data", b, "marked as an owner that isn't certified, but the owner or the answer says something else");
  if ((b.tier === "good" || b.tier === "check") && b.parentCompany && OWNERS_TEST[lc(b.parentCompany)]) bad("data", b, "its owner, " + b.parentCompany + ", is on file as testing on animals, so it needs the owner warning");
  if (c.vs && (v === "unknown")) bad("data", b, "has Vegan Society products but vegan is unknown");
  if (v === "unknown" || v === "no") n.split(/[.;]\s/).forEach(function (s) {   // a whole-range claim, not about one product or with an exception
    if (/\b(100% vegan|fully vegan|entirely vegan|whole range is (?:vegan|free of animal)|all (?:of )?its products are vegan|always vegan)\b/.test(s) && !/\b(not|isn'?t|doesn'?t|except|one|only|no longer)\b/.test(s)) bad("note", b, "note says fully vegan, but vegan is '" + v + "'");
  });
  if ((v === "cert" || v === "says") && /\b(vegan varies|varies by product|not all (?:of )?its products|some of its products are vegan|not 100% vegan|isn'?t (?:fully )?vegan)\b/.test(n)) bad("note", b, "note says vegan varies, but vegan is '" + v + "'");
  if (v === "says" && !c.vs && /\bcertified vegan\b/.test(n) && !/\b(no|not|without|isn'?t|hasn'?t) [^.]{0,40}certif/.test(n)) bad("note", b, "note says certified vegan, but it's on file as the brand's own word");
  if (v === "cert" && /\b(no vegan certification|isn'?t certified vegan|not certified vegan)\b/.test(n)) bad("note", b, "note says no vegan certification, but it's on file as certified");
  if (CF[b.tier] && /\b(tests on animals|not cruelty[- ]free)\b/.test(n) && !/\b(owner|parent|company that owns|owned by|doesn'?t test|never tests?|isn'?t tested|not tested)\b/.test(n)) bad("note", b, "note talks of testing but the answer is cruelty-free");
  var l = LITE[b.slug];
  if (!l) bad("scanner data", b, "missing from the scanner's brand file");
  else ["tier", "vegan", "veganBasis", "veganCert", "parentCompany", "name"].forEach(function (k) { if ((l[k] || null) !== (b[k] || null)) bad("scanner data", b, k + " differs: " + l[k] + " vs " + b[k]); });
  var o = OWN[b.slug];
  if (!o) bad("search data", b, "missing from search");
  else { if (o[0] !== b.name) bad("search data", b, "name differs: " + o[0]); if (o[2] !== b.tier) bad("search data", b, "tier differs: " + o[2]); if ((o[3] || "unknown") !== v) bad("search data", b, "vegan differs: " + o[3] + " vs " + v); }
});

/* ---------- 2. brand pages ---------- */
B.forEach(function (b) {
  var f = path.join(ROOT, "brands", b.slug, "index.html");
  if (!fs.existsSync(f)) { bad("brand page", b, "no brand page"); return; }
  var h = fs.readFileSync(f, "utf8"), v = V.vegan(b);
  var h2 = (h.match(/<div class="vcard[^"]*">[\s\S]*?<h2>([\s\S]*?)<\/h2>/) || [])[1];
  var want = V.headline(b);
  if (text(h2) !== text(want)) bad("brand page", b, "headline '" + text(h2) + "' should be '" + text(want) + "'");
  var pill = (h.match(/<dt>Vegan<\/dt><dd>([\s\S]*?)<\/dd>/) || [])[1], wp = text(V.veganLine(b));
  if (pill === undefined) bad("brand page", b, "no vegan line");
  else if (text(pill) !== wp) bad("brand page", b, "vegan line '" + text(pill) + "' should be '" + wp + "'");
  var qa = {}; ((h.match(/<section class="k-qa">([\s\S]*?)<\/section>/) || [])[1] || "").replace(/<h2[^>]*>([\s\S]*?)<\/h2><p[^>]*>([\s\S]*?)<\/p>/g, function (_, q, a) { qa[text(q)] = text(a); });
  var vq = "Is " + b.name + " vegan?", cq = "Is " + b.name + " cruelty-free?";
  if (qa[vq] === undefined) bad("brand page", b, "no vegan question");
  else if (qa[vq].indexOf(text(V.veganAnswer(b))) !== 0) bad("brand page", b, "vegan answer '" + qa[vq] + "' should be '" + text(V.veganAnswer(b)) + "'");
  if (qa[cq] === undefined) bad("brand page", b, "no cruelty-free question");
  var ld = (h.match(/<script type="application\/ld\+json" id="ahkFaqLd">([\s\S]*?)<\/script>/) || [])[1];
  if (!ld) bad("brand page", b, "no question-and-answer structured data");
  else {
    var d; try { d = JSON.parse(ld); } catch (e) { bad("brand page", b, "structured data doesn't parse"); d = null; }
    if (d) [].concat(d["@graph"] || d).forEach(function (x) {
      if (x["@type"] !== "FAQPage") return;
      (x.mainEntity || []).forEach(function (q) { var vis = qa[text(q.name)]; if (vis === undefined) bad("brand page", b, "structured data asks '" + q.name + "', not on the page"); else if (vis.indexOf(text(q.acceptedAnswer.text)) !== 0) bad("brand page", b, "structured data answer for '" + q.name + "' differs from the page"); });
    });
  }
  var desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  if (desc && qa[cq] && text(desc).indexOf(qa[cq].slice(0, 50)) !== 0) bad("brand page", b, "search snippet doesn't start with the cruelty-free answer");
  var sw = (h.match(/<div class="swp">([\s\S]*?<\/a>)<\/div>/) || [])[1] || "";
  sw.replace(/<a href="\.\.\/([^/]+)\/">/g, function (_, s) {
    var o = BY[s];
    if (!o) bad("brand page", b, "swap links to a brand that isn't on the list (" + s + ")");
    else if (o.tier !== "good" && o.tier !== "check") bad("brand page", b, "swap " + o.name + " isn't certified cruelty-free");
    else if (!V.swapFits(b, o)) bad("brand page", b, "swap " + o.name + " (" + (o.price || "no price") + ") doesn't match its price (" + (b.price || "no price") + ")");
  });
  var ttl = (h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  if (ttl && text(ttl) !== b.name) bad("brand page", b, "page name '" + text(ttl) + "'");
});

/* ---------- 3. Brand check cards ---------- */
var bc = rd("brand-check.html"), cards = {};
bc.replace(/<div class="card([^"]*)"([^>]*)>\s*<p class="rating[^"]*">([\s\S]*?)<\/p>\s*<h3>(?:<a href="brands\/([^/]+)\/">)?([\s\S]*?)(?:<\/a>)?<\/h3>/g, function (_, cls, attrs, rating, slug, name) {
  if (slug) cards[slug] = { cls: cls.trim(), attrs: attrs, rating: text(rating).replace(/^\S+\s/, ""), name: text(name) };
});
B.forEach(function (b) {
  var c = cards[b.slug];
  if (!c) { bad("brand check", b, "no card"); return; }
  if (c.name !== b.name) bad("brand check", b, "card name '" + c.name + "'");
  var want = text(V.cardLabel(b));
  if (c.rating !== want) bad("brand check", b, "card says '" + c.rating + "' should be '" + want + "'");
  var dv = (c.attrs.match(/data-veg="([^"]*)"/) || [])[1];
  if (dv !== V.vegan(b)) bad("brand check", b, "card vegan '" + dv + "' should be '" + V.vegan(b) + "'");
});
if (!/card\.dataset\.veg\]/.test(bc)) bad("brand check", null, "the card script doesn't read data-vegan (it guesses vegan from the note text)");

/* ---------- 4. scanner lookups (the code from scan.html) ---------- */
var scan = rd("scan.html");
function grab(src, start) {
  var i = src.indexOf(start); if (i < 0) throw new Error("not found: " + start);
  var j = src.indexOf("{", i), d = 0;
  for (var k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (!d) return src.slice(i, k + 1); } }
}
function grabVar(src, start) { var i = src.indexOf(start), j = src.indexOf("];", i); if (src.slice(i, i + 60).indexOf("{") > 0 && src.indexOf("};", i) < j && start.indexOf("[") < 0) j = src.indexOf("};", i); return src.slice(i, j + 2); }
var code = [grabVar(scan, "var NUMBER_WORDS = {").replace(/\][;]$/, "};"), grab(scan, "function normalizeSearch("), grab(scan, "function wordsOf("),
  grabVar(scan, "var COMMON_WORD_BRANDS = ["), grabVar(scan, "var BRANDS = ["), grab(scan, "function findBrand("), grab(scan, "function findExactFull("), grab(scan, "function findExactHand("), grab(scan, "function findListed("), grab(scan, "function bKey("),
  grab(scan, "function kNorm("), grab(scan, "function syncBrands("), grab(scan, "function findInFullList("), grab(scan, "function fullRecord(")].join("\n");
require("../js/listed.js"); globalThis.AHKListed.take(J("data/search-extra.json"));   // the brands on PETA's and Leaping Bunny's lists, as the scanner has them
var ctx = { AHK_ALL: J("data/brands-lite.json"), console: console }; ctx.window = { AHKListed: globalThis.AHKListed }; ctx.AHKListed = globalThis.AHKListed;
vm.createContext(ctx); vm.runInContext(code + "\nsyncBrands();", ctx);
function scanFind(t) { var r = vm.runInContext("(function(t){ var b = findBrand(t); var f = b ? fullRecord(b) : null; return f ? f.slug : (b ? '?' + b.name : null); })", ctx)(t); return r; }
vm.runInContext("BRANDS", ctx).forEach(function (e) { var f = vm.runInContext("fullRecord", ctx)(e); if (!f) bad("scanner", { name: e.name }, "hand-written scanner entry isn't on the brand list"); });
var shortCount = {};
B.forEach(function (b) { var s = V.shortName(b.name); if (s) shortCount[s] = (shortCount[s] || 0) + 1; });
B.forEach(function (b) {
  var got = scanFind(b.name);
  if (got !== b.slug) bad("find", b, "typing '" + b.name + "' in the scanner finds " + (got || "nothing"));
  (b.aliases || []).forEach(function (a) { var g = scanFind(a); if (g !== b.slug) { var other = B.filter(function (x) { return x.slug === g; })[0]; if (!other || [other.name].concat(other.aliases || []).map(lc).indexOf(lc(a)) < 0) bad("find", b, "typing its other name '" + a + "' finds " + (g || "nothing")); } });
  var s = V.shortName(b.name);
  if (s && shortCount[s] === 1 && !B.some(function (x) { return x !== b && [x.name].concat(x.aliases || []).some(function (n) { return lc(n).replace(/[^a-z0-9]/g, "") === s.replace(/ /g, ""); }); })) {
    var g2 = scanFind(s); if (g2 !== b.slug) bad("find", b, "typing '" + s + "' finds " + (g2 || "nothing"));
  }
});

if (!(J("data/stats.json").all > 9000)) bad("count", { name: "stats.json" }, "the app says over 9,000 brands, but the count is " + J("data/stats.json").all);

/* ---------- 4b. reading the brand name off a pack (js/front-read.js) ---------- */
function bk(n) { return String(n || "").replace(/\(.*?\)/g, "").replace(/^the\s+/i, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
var F = require("../js/front-read.js");
var common = {}; JSON.parse(rd("data/front-words.json")).common.forEach(function (w) { common[w] = 1; });
var KINDW = { skincare: "face cream", "makeup-beauty": "lipstick", haircare: "shampoo", "body-shower": "shower gel", "household-cleaning": "surface cleaner", laundry: "washing liquid",
  dental: "toothpaste", hygiene: "deodorant", "paper-hygiene": "toilet tissue", "period-menstrual": "sanitary pads", "pet-food": "dog food" };
function pack(lines) { var words = [], y = 0; lines.forEach(function (l) { var h = l[1], x = 20; String(l[0]).split(" ").forEach(function (t) { var w = t.length * h * 0.62; words.push({ text: t, h: h, w: w, conf: 95, x: x, y: y }); x += w + h * 0.35; }); y += h * 1.35; }); return { words: words, engine: "paddle" }; }
var LITEA = J("data/brands-lite.json");
B.forEach(function (b) {
  var kw = KINDW[(b.category || [])[0]] || "";
  /* a name another brand also goes by (Avon in and outside North America; Gillette and Gillette Co.) can't be told apart on a pack */
  function shared(nm) { var k = bk(nm); return B.some(function (x) { return x !== b && [x.name].concat(x.aliases || []).some(function (y) { return bk(y) === k; }); }); }
  [b.name].concat(V.shortName(b.name) && shortCount[V.shortName(b.name)] === 1 ? [V.shortName(b.name)] : []).forEach(function (nm) {
    if (shared(nm)) return;
    var m = F.match(pack([[nm.replace(/\(.*?\)/g, "").trim(), 100]].concat(kw ? [[kw, 30]] : [])), LITEA, { common: common });
    if (!m.top || m.top.slug === b.slug) return;
    var o = BY[m.top.slug] || {};
    if (o.tier !== b.tier || V.vegan(o) !== V.vegan(b)) bad("pack reading", b, "a pack saying '" + nm + "' is read as " + m.top.name + " (" + m.state + ")");
  });
});

/* ---------- 4c. the scanner's swaps (js/swap.js) ---------- */
var swSrc = rd("js/swap.js"), swCtx = { window: {}, document: { addEventListener: function () {}, querySelectorAll: function () { return []; }, getElementById: function () { return null; } }, localStorage: { getItem: function () { return null; } }, console: console };
try { vm.createContext(swCtx); vm.runInContext(swSrc, swCtx); } catch (e) {}
var FA = swCtx.window.AHKSwap && swCtx.window.AHKSwap.findAlternatives;
if (!FA) bad("swaps", null, "couldn't load js/swap.js to check its swaps");
else B.forEach(function (b) {
  if (b.tier === "good" || b.tier === "check") return;
  FA(LITEA, LITE[b.slug] || b, 3).forEach(function (o) {
    if (!V.swapFits(b, o)) bad("swaps", b, "scanner swap " + o.name + " (" + (o.price || "no price") + ") doesn't match its price (" + (b.price || "no price") + ")");
  });
});

/* ---------- 5. swaps, saved barcodes, the vegan list ---------- */
function certOf(b) { var c = b.certs || {}; return c.lb && c.peta ? "both" : c.lb ? "leaping-bunny" : c.peta ? "peta" : c.vs ? "vegan-society" : ""; }
var SW = JSON.parse(rd("data/swaps.json"));
(SW.types || []).forEach(function (ty) {
  (ty.picks || []).forEach(function (p) {
    var b = BY[p.slug];
    if (!b) { bad("swaps", { name: p.brand }, "swap for '" + (ty.label || ty.key || ty.id) + "' links to a brand that isn't on the list"); return; }
    if (b.name !== p.brand) bad("swaps", b, "swap shows the name '" + p.brand + "'");
    if (b.tier !== "good" && b.tier !== "check") bad("swaps", b, "offered as a cruelty-free swap but the answer is '" + b.tier + "'");
    if (p.cert && certOf(b) && p.cert !== certOf(b) && !(p.cert === "both" && certOf(b) === "both")) bad("swaps", b, "swap says certified by '" + p.cert + "', the list says '" + certOf(b) + "'");
  });
});
var BC = JSON.parse(rd("data/barcodes.json"));
Object.keys(BC).forEach(function (code) {
  var e = BC[code], hit = B.filter(function (b) { return bk(b.name) === bk(e.brand) || (b.aliases || []).some(function (x) { return bk(x) === bk(e.brand); }); })[0];
  if (!hit) bad("barcodes", { name: e.brand }, "saved barcode " + code + " names a brand that isn't on the list, so its own old answer ('" + e.tier + "') would show");
});
var VB = rd("vegan-cruelty-free-brands.html");
B.forEach(function (b) {
  var on = VB.indexOf('href="/brands/' + b.slug + '"') !== -1 || VB.indexOf('href="/brands/' + b.slug + '/"') !== -1, v = V.vegan(b), should = (b.tier === "good" || b.tier === "check") && (v === "cert" || v === "says");
  if (on && !should) bad("vegan list", b, "on the vegan cruelty-free list but it's '" + b.tier + "' / vegan '" + v + "'");
  if (!on && should) bad("vegan list", b, "cruelty-free and vegan ('" + v + "') but not on the vegan cruelty-free list");
});

/* ---------- 6. paid links: only certified cruelty-free brands, always marked ---------- */
function certified(b) { return b && (b.tier === "good" || b.tier === "check"); }
B.forEach(function (b) {
  (b.links || []).forEach(function (l) {
    if (!l.affiliate || l.active === false) return;
    if (!certified(b)) bad("paid links", b, "has a paid link but its answer is '" + b.tier + "'");
    var f = path.join(ROOT, "brands", b.slug, "index.html");
    if (fs.existsSync(f) && fs.readFileSync(f, "utf8").indexOf("paid link") < 0) bad("paid links", b, "its brand page doesn't mark the paid link");
  });
});
(SW.types || []).forEach(function (ty) { (ty.picks || []).forEach(function (p) {
  if ((p.buy || []).some(function (x) { return x.paid; }) && !certified(BY[p.slug])) bad("paid links", { name: p.brand }, "paid swap link for a brand that isn't certified");
}); });
var shop = rd("shop.html");
shop.replace(/<a class="k-pc"([^>]*)>([\s\S]*?)<\/a>/g, function (_, at, inner) {
  if (!/awin1\.com|amzn\.|amazon\./.test(at)) return;
  var s = (at.match(/data-slug="([^"]+)"/) || [])[1];
  if (!s || !certified(BY[s])) bad("paid links", { name: s || "shop card" }, "shop pick with a paid link isn't a certified brand");
  if (inner.indexOf("paid link") < 0) bad("paid links", { name: s || "shop card" }, "shop pick doesn't say paid link");
});

var fundp = rd("how-this-site-is-funded.html");
if (/amazon/i.test(fundp)) bad("paid links", null, "the funding page mentions Amazon (no Amazon links since 16 Oct; Amazon is on the boycott list)");
var anyPaid = B.some(function (b) { return (b.links || []).some(function (l) { return l.affiliate && l.active !== false; }); });
if (anyPaid && !/affiliate links/i.test(fundp)) bad("paid links", null, "the funding page doesn't say there are affiliate links");

/* ---------- 7. the extra search list never repeats one of the site's own brands ---------- */
function sk(n) { return bk(String(n || "").replace(/&/g, " and ")); }   // strict: "Lu&Me" is not "Lume"
var OWNK = {}; B.forEach(function (b) { [b.name].concat(b.aliases || []).forEach(function (n) { OWNK[sk(n)] = b; }); });
J("data/search-extra.json").forEach(function (x) { var o = OWNK[sk(x[0])]; if (o && !x[1]) bad("search data", o, "the extra search list also has '" + x[0] + "' (answer '" + x[2] + "') as a separate brand"); });

/* ---------- 8. the product finder (find.html, Ask) ---------- */
var FJ = fs.existsSync(path.join(ROOT, "data/finder.json")) ? JSON.parse(rd("data/finder.json")) : null;
if (!FJ) bad("finder", null, "data/finder.json is missing (scripts/build-finder.js)");
else {
  var fpage = rd("find.html");
  if (fpage.indexOf("js/verdict.js") < 0 || fpage.indexOf("js/verdict.js") > fpage.indexOf("js/finder.js")) bad("finder", null, "find.html must load js/verdict.js before js/finder.js (one set of vegan words)");
  Object.keys(FJ.sells).forEach(function (tid) { Object.keys(FJ.sells[tid]).forEach(function (s) { if (!BY[s]) bad("finder", { name: s }, "listed as making '" + tid + "' but isn't on the brand list"); }); });
  var fctx = { window: { AHKVerdict: V }, document: { getElementById: function () { return null; } }, console: console,
    fetch: function (u) { var f = path.join(ROOT, u.replace(/^\//, "")); return Promise.resolve({ ok: true, json: function () { return Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))); } }); } };
  fctx.window.fetch = fctx.fetch; vm.createContext(fctx);
  vm.runInContext(rd("js/finder.js"), fctx);
}
async function finderCheck() {
  if (!FJ || !vm.runInContext("typeof window !== 'undefined' && window.AHKFinder", fctx)) return;
  var F = vm.runInContext("window.AHKFinder", fctx);
  await F.load();
  FJ.types.forEach(function (t) {
    F.brandsFor(t.id, 0).forEach(function (b0) {
      var b = BY[b0.slug];
      if (!b || ["good", "check", "warn"].indexOf(b.tier) < 0) bad("finder", b || b0, "shown for '" + t.label + "' but isn't certified cruelty-free");
      else if (["cert", "says", "varies"].indexOf(V.vegan(b)) < 0) bad("finder", b, "shown for '" + t.label + "' but vegan is '" + V.vegan(b) + "'");
    });
  });
}

/* ---------- 9. Kind Five, the daily puzzle (daily.html) ---------- */
(function () {
  var f = path.join(ROOT, "data/daily.json");
  if (!fs.existsSync(f)) { bad("daily", null, "data/daily.json is missing (scripts/build-daily.js)"); return; }
  var D = JSON.parse(fs.readFileSync(f, "utf8")), page = fs.existsSync(path.join(ROOT, "daily.html")) ? rd("daily.html") : "";
  if (!page) bad("daily", null, "daily.html is missing");
  else if (page.indexOf("js/verdict.js") < 0 || page.indexOf("js/verdict.js") > page.indexOf("js/daily.js")) bad("daily", null, "daily.html must load js/verdict.js before js/daily.js (one set of words)");
  var p0 = D.start.split("-"), s0 = Date.UTC(+p0[0], +p0[1] - 1, +p0[2]), now = new Date(), t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  var today = Math.max(1, Math.round((t0 - s0) / 864e5) + 1);
  if (D.days.length < today + 60) bad("daily", null, "fewer than 60 days scheduled ahead (run scripts/build-daily.js)");
  for (var d = today + 1; d < today + 60 && d <= D.days.length; d++) {
    var day = D.days[d - 1] || [];
    if (day.length !== 5) bad("daily", null, "day " + d + " has " + day.length + " brands, not 5");
    day.forEach(function (s) {
      var b = BY[s];
      if (!b) bad("daily", { name: s }, "in day " + d + " but isn't on the brand list");
      else if (!b.tier || b.tier === "unverified") bad("daily", b, "in day " + d + " but isn't certified either way, so it has no answer (run scripts/build-daily.js, which swaps it out)");
    });
  }
})();

/* ---------- report ---------- */
finderCheck().catch(function (e) { bad("finder", null, "couldn't run the finder: " + e.message); }).then(report);
function report() {
var order = ["data", "note", "scanner data", "search data", "brand page", "brand check", "scanner", "find", "pack reading", "swaps", "barcodes", "vegan list", "paid links", "finder", "daily"];
order.concat(Object.keys(byKind).filter(function (k) { return order.indexOf(k) < 0; })).forEach(function (k) {
  var list = probs.filter(function (p) { return p[0] === k; }); if (!list.length) return;
  console.log("\n" + k.toUpperCase() + " (" + list.length + ")");
  list.forEach(function (p) { console.log("  " + (p[1] ? p[1] + ": " : "") + p[2]); });
});
console.log("\n" + (probs.length ? probs.length + " problems" : "No mismatches found") + " across " + B.length + " brands.");
process.exit(probs.length ? 1 : 0);
}
