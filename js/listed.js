/* a home kind: the brands on PETA's and Leaping Bunny's own lists that I haven't written up myself yet
   (data/search-extra.json, the same file Brand check searches). The scanner and the app use it too, so a brand
   Brand check knows never comes back as "not on my list" (Ash, 25 Dec: Nail HQ). Only ever used after my own list
   has been tried, and only when the whole name is the same: "Pure" is never taken for "Pure Something". */
(function (root) {
  var by = {}, rows = [], p = null, ready = false;
  function nz(s) { s = String(s || "").toLowerCase(); try { s = s.normalize("NFKD").replace(/[̀-ͯ]/g, ""); } catch (e) {} return s.replace(/&/g, "and").replace(/[^a-z0-9]/g, ""); }
  function words(s) { s = String(s || "").toLowerCase(); try { s = s.normalize("NFKD").replace(/[̀-ͯ]/g, ""); } catch (e) {} return s.replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  var WORST = { bad: 4, warn: 3, good: 2, check: 1 };
  function take(d) {
    by = {}; rows = [];
    (d || []).forEach(function (x) {
      var k = nz(x[0]), lb = !!x[5], url = lb ? x[5] : "https://crueltyfree.peta.org/company/" + x[3] + "/";
      if (k.length < 2) return;
      var b = by[k];
      if (!b) { b = by[k] = { key: "~" + k, slug: "", page: "", name: x[0], tier: x[2], listed: true, certs: { lb: false, peta: false }, sources: [], seen: 0, w: words(x[0]) }; rows.push(b); }
      if (WORST[x[2]] > WORST[b.tier]) b.tier = x[2];
      if (x[1]) b.page = b.slug = x[1];
      if (x[2] !== "bad") b.certs[lb ? "lb" : "peta"] = true;
      if (x[2] === "good" && !lb) { b.vegan = "full"; b.veganBasis = "certified"; b.veganCert = "PETA"; }
      b.seen = Math.max(b.seen, x[4] || 0);
      b.sources.push({ label: lb ? "Leaping Bunny: lists " + x[0] : "PETA: " + (x[2] === "bad" ? "lists " + x[0] + " as a company that tests on animals" : "lists " + x[0] + " as cruelty-free" + (x[2] === "good" ? " and vegan" : "")), url: url });
    });
    rows.forEach(function (b) {
      var who = b.certs.lb && b.certs.peta ? "Leaping Bunny and PETA both list " + b.name + " as cruelty-free" : b.certs.lb ? "Leaping Bunny lists " + b.name + " as cruelty-free" : "PETA lists " + b.name + " as cruelty-free";
      b.note = b.tier === "bad" ? "PETA lists " + b.name + " as a company that tests on animals. I haven't looked into it myself yet."
        : (b.vegan === "full" ? who + (b.certs.lb ? ", and PETA lists it as vegan too." : " and vegan.") : who + ".") + (b.tier === "warn" ? " Its owner isn't cruelty-free." : "") + (b.page ? "" : " I haven't looked into it any further myself yet.");
      b.href = b.page ? "/brands/" + b.page + "/" : b.sources[0].url;
    });
    ready = true;
    return rows;
  }
  function load(get) {
    if (!p) p = (get ? get("/data/search-extra.json") : fetch("/data/search-extra.json").then(function (r) { if (!r.ok) throw 0; return r.json(); })).then(take).catch(function () { p = null; return []; });
    return p;
  }
  /* the newest copy, swapped in only if it arrives whole (the app shows the copy inside it first) */
  function renew(get) { return get("/data/search-extra.json").then(function (d) { if (Array.isArray(d) && d.length > 1000) { take(d); p = Promise.resolve(rows); } }).catch(function () {}); }
  function find(name) { var k = nz(name); return k.length < 2 ? null : by[k] || by[nz(String(name).replace(/^\s*the\s+/i, ""))] || null; }
  /* As someone types: names that start with it, then names with a word that starts with it */
  function suggest(q, max) {
    var w = words(q), k = nz(q), out = [];
    if (k.length < 2) return out;
    rows.forEach(function (b) { var s = b.key === "~" + k ? 0 : b.w.indexOf(w) === 0 || b.key.indexOf("~" + k) === 0 ? 1 : (" " + b.w).indexOf(" " + w) > -1 ? 2 : 9; if (s < 9) out.push({ b: b, s: s }); });
    return out.sort(function (a, b) { return a.s - b.s || b.b.seen - a.b.seen || a.b.name.length - b.b.name.length; }).slice(0, max || 4).map(function (x) { return x.b; });
  }
  /* In a photo: one whole line of the pack (or two lines, one above the other) that is exactly a listed name.
     It is only ever a question ("Is it Nail HQ?"), never an answer. One everyday word on its own doesn't count. */
  function onPack(read, common) {
    var L = {}, ls = [], best = null;
    ((read && read.words) || []).forEach(function (w) { if ((w.conf || 0) < 40) return; var l = L[w.line]; if (!l) { l = L[w.line] = { t: [], h: 0, y: w.y || 0 }; ls.push(l); } l.t.push(w.text); l.h = Math.max(l.h, w.h || 0); });
    ls.sort(function (a, b) { return a.y - b.y; });
    var maxH = ls.reduce(function (m, l) { return Math.max(m, l.h); }, 0);
    function look(t, h) {
      var b = find(t); if (!b || nz(b.name).length < 5) return;
      // a name made only of everyday words ("Pure Natural") has to be the biggest writing there; one everyday word never counts
      var ws = b.w.split(" "), plain = !common || common["*"] || ws.every(function (w) { return w.length < 2 || common[w]; });
      if (plain ? ws.length < 2 || h < maxH * 0.9 : h < maxH * 0.25) return;
      if (!best || h > best.h) best = { b: b, h: h };
    }
    ls.forEach(function (l, i) { look(l.t.join(" "), l.h); if (ls[i + 1]) look(l.t.join(" ") + " " + ls[i + 1].t.join(" "), Math.min(l.h, ls[i + 1].h)); });
    return best && best.b;
  }
  root.AHKListed = { load: load, renew: renew, take: take, find: find, byKey: function (k) { return by[String(k || "").replace(/^~/, "")] || null; }, suggest: suggest, onPack: onPack, isReady: function () { return ready; } };
})(typeof window !== "undefined" ? window : globalThis);
