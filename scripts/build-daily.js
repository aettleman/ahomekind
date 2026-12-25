/* Run: node scripts/build-daily.js   (patches.py runs it on every update)
   Kind Five, the daily puzzle (daily.html): every day everyone gets the same five well-known brands and guesses
   which are certified cruelty-free. This writes the schedule, data/daily.json: {start, days: [[5 slugs], ...]}.
   Days already in the file are never changed, so everyone's puzzle stays the same; new days are added so there's
   always more than a year ahead. Brands come from data/daily-pool.json (chosen by hand). Each day has 1 to 4
   certified brands, so the answer is never "all yes" or "all no", and a brand isn't used again until most of the
   pool has had a turn. The answers aren't stored here: the page reads them from the brand list on the day. */
var fs = require("fs"), path = require("path");
var ROOT = path.join(__dirname, "..");
function J(p) { return JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); }
var START = "2026-12-25";
// The first three days are picked by hand: big names, with a surprise or two (Dove and Garnier are certified, even
// though their owners aren't). After that the schedule picks for itself.
var FIRST = [["dove", "nivea", "garnier", "colgate", "e-l-f-cosmetics"],
             ["herbal-essences", "pantene", "lush", "clinique", "simple"],
             ["the-ordinary", "cerave", "rimmel", "maybelline", "persil"]];
var B = J("data/brands.json"); B = B.brands || B;
var BY = {}; B.forEach(function (b) { if (b.slug) BY[b.slug] = b; });
var POOL = J("data/daily-pool.json").brands.filter(function (s) { return BY[s] && ["good", "check", "warn", "bad"].indexOf(BY[s].tier) >= 0; });
var YES = POOL.filter(function (s) { return BY[s].tier !== "bad"; }), NO = POOL.filter(function (s) { return BY[s].tier === "bad"; });
var OUT = path.join(ROOT, "data/daily.json");
var cur = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : null;
var days = cur && cur.start === START && Array.isArray(cur.days) ? cur.days : [];
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var last = {}; days.forEach(function (d, i) { d.forEach(function (s) { last[s] = i; }); });
var t0 = Date.parse(START + "T00:00:00Z"), today = Math.floor((Date.now() - t0) / 864e5), want = today + 400, added = 0, fixed = 0;
// A brand that has lost its answer (now "not certified either way") is swapped out of days that haven't come yet.
// Today and earlier are left alone, so nobody's puzzle changes under them.
var OK = {}; POOL.forEach(function (s) { OK[s] = 1; });
days.forEach(function (d, i) {
  if (i <= today) return;
  d.forEach(function (s, j) {
    if (OK[s]) return;
    var was = BY[s] && BY[s].tier === "bad", list = (was ? POOL.filter(function (x) { return BY[x].tier === "bad"; }) : POOL.filter(function (x) { return BY[x].tier !== "bad"; }))
      .filter(function (x) { return d.indexOf(x) < 0; }).sort(function (a, b) { return (last[a] == null ? -1 : last[a]) - (last[b] == null ? -1 : last[b]); });
    if (list[0]) { d[j] = list[0]; last[list[0]] = i; fixed++; }
  });
});
while (days.length < want) {
  var i = days.length, r = rng(9973 * (i + 1)), k = 1 + Math.floor(r() * 4);
  if (FIRST[i] && FIRST[i].every(function (s) { return POOL.indexOf(s) >= 0; })) { FIRST[i].forEach(function (s) { last[s] = i; }); days.push(FIRST[i].slice()); added++; continue; }
  function take(list, n) {   // least recently used first; ties in a random (but fixed) order
    return list.map(function (s) { return { s: s, u: last[s] == null ? -1 : last[s], x: r() }; })
      .sort(function (a, b) { return a.u - b.u || a.x - b.x; }).slice(0, n).map(function (o) { return o.s; });
  }
  var d = take(YES, k).concat(take(NO, 5 - k));
  for (var j = d.length - 1; j > 0; j--) { var m = Math.floor(r() * (j + 1)), tmp = d[j]; d[j] = d[m]; d[m] = tmp; }
  d.forEach(function (s) { last[s] = i; }); days.push(d); added++;
}
fs.writeFileSync(OUT, JSON.stringify({ _note: "Built by scripts/build-daily.js. Day 1 is " + START + ". Days already here never change.", start: START, days: days }));
console.log("Kind Five: " + days.length + " days scheduled (" + added + " added" + (fixed ? ", " + fixed + " brands swapped out of days to come" : "") + "), from " + POOL.length + " brands");
