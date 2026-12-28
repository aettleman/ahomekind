/* The product finder. Type anything ("greasy hair", "Fairy Liquid", "mascera") and it works out what kind of thing you're after,
   then shows real products from brands certified cruelty-free, vegan ones first.
   Data: data/finder.json (built by scripts/build-finder.js), data/find-words.json (what everyday words mean), data/find/<kind>.json
   (products by name) and data/brands-lite.json, so the answers are always the brand list's own. Vegan words come from js/verdict.js,
   the same as every brand page. No chatbot: it can only answer from those lists. Used by find.html and by Ask (js/ask.js). */
(function () {
  var V = window.AHKVerdict, DATA = null, BR = null, P = null, W = null, WP = null, T = {}, IDS = [], PH = {}, VOC = {}, VL = [], NAMES = {}, FILES = {};
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nz(s) { return String(s || "").replace(/\bmake[- ]up\b/gi, "makeup").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\u2019'`]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(); }
  function stem(t) {   // "lipsticks" and "lipstick", "brushes" and "brush" are the same word
    if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + "y";
    if (t.length > 4 && /(sh|ch|x|ss)es$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && /s$/.test(t) && !/(ss|us|is)$/.test(t)) return t.slice(0, -1);
    return t;
  }
  // the words that matter, without "something for my..."; if that leaves nothing, all of them
  var STOP = {}; "a an the my me i im for of and to in on is it its are with that this some any what whats which best good nice great cheap cheapest need want wanted looking look find get buy use using something anything stuff thing product brand brands please can you your do does dont be have has got help who how where when really very so too bit little new like alternative alternatives instead dupe dupes swap swaps replacement option options vegan crueltyfree cruelty tested uk there keep keeps gets getting going am was".split(" ").forEach(function (w) { STOP[w] = 1; });
  function core(tk) { var o = tk.filter(function (w) { return !STOP[w]; }); return o.length ? o : tk; }
  function st(s) { return core(nz(s).split(" ")).map(stem).join(" "); }
  function j(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }

  function load() {
    if (P) return P;
    P = Promise.all([j("/data/finder.json"), j("/data/brands-lite.json")]).then(function (a) {
      DATA = a[0]; BR = {}; (a[1].brands || a[1]).forEach(function (b) { if (b.slug) BR[b.slug] = b; });
      DATA.types.forEach(function (t) { T[t.id] = t; IDS.push(t.id); });
      DATA.types.forEach(function (t) {
        [t.label, t.plural].forEach(function (w) { put(w, [t.id], 4); });
        (t.words || []).forEach(function (w) { put(w, [t.id], 3); });
      });
      ["elf|e-l-f-cosmetics", "e l f|e-l-f-cosmetics", "mac|mac", "bodyshop|the-body-shop", "loreal|loreal", "m and s|marks-and-spencer", "sainsburys|sainsbury-s", "bpx|bperfect-cosmetics", "superdrug own|superdrug"].forEach(function (x) { x = x.split("|"); if (BR[x[1]]) NAMES[x[0]] = x[1]; });
      Object.keys(BR).forEach(function (s) {
        var b = BR[s], l = [b.name].concat(b.aliases || []); if (V && V.shortName) l = l.concat(V.shortName(b.name) || []);
        l.forEach(function (n) { n = nz(n); var q = n.replace(/ /g, ""); if (n.length > 1 && !NAMES[n]) NAMES[n] = s; var c = core(n.split(" ")).join(" "); if (q !== n && q.length > 2 && !NAMES[q]) NAMES[q] = s; if (c !== n && c.length > 3 && !NAMES[c]) NAMES[c] = s; });
      });
    });
    P.catch(function () { P = null; });
    return P;
  }
  function put(w, kinds, p) {
    var k = st(w); if (!k) return;
    if (!PH[k]) PH[k] = { k: kinds.slice(), p: p }; else if (p > PH[k].p) PH[k] = { k: kinds.slice(), p: p }; else if (p === PH[k].p) kinds.forEach(function (x) { if (PH[k].k.indexOf(x) < 0) PH[k].k.push(x); });
    k.split(" ").forEach(function (t) { if (t.length > 2 && !VOC[t]) { VOC[t] = 1; VL.push(t); } });
  }
  function kindsOf(l) { return l.map(function (x) { return typeof x === "number" ? IDS[x] : x; }); }
  // what everyday words mean: only needed once somebody types
  function words() {
    if (WP) return WP;
    WP = load().then(function () { return j("/data/find-words.json"); }).then(function (d) {
      W = { s: {}, f: {}, m: d.m, t: d.t };
      Object.keys(d.s).forEach(function (w) { W.s[st(w)] = kindsOf(d.s[w]); st(w).split(" ").forEach(function (t) { if (t.length > 2 && !VOC[t]) { VOC[t] = 1; VL.push(t); } }); });
      Object.keys(d.f).forEach(function (w) { W.f[nz(w)] = { k: kindsOf(d.f[w]), n: w }; nz(w).split(" ").forEach(function (t) { if (t.length > 3 && !VOC[t]) { VOC[t] = 1; VL.push(t); } }); });
      Object.keys(NAMES).forEach(function (n) { if (n.indexOf(" ") < 0 && n.length > 4 && !VOC[n]) { VOC[n] = 1; VL.push(n); } });
    });
    WP.catch(function () { WP = null; });
    return WP;
  }

  /* ---------- Ask: is a kind of product named in these words? (whole words only) ---------- */
  function match(q, strict) {
    q = " " + st(q) + " "; if (!DATA) return [];
    var hits = [];
    DATA.types.forEach(function (t) {
      var best = 0;
      [t.label, t.plural].concat(strict ? [] : t.words || []).forEach(function (w) { w = st(w); if (w && q.indexOf(" " + w + " ") > -1) best = Math.max(best, w.length); });
      if (!best && strict) (t.words || []).forEach(function (w) { w = st(w); if (w.length > 6 && q.indexOf(" " + w + " ") > -1) best = Math.max(best, w.length - 2); });
      if (best) hits.push({ t: t, s: best });
    });
    return hits.sort(function (a, b) { return b.s - a.s; }).map(function (h) { return h.t; });
  }
  var ORDER = { cert: 0, says: 1, varies: 2 };
  function band(p) { return /^\u00a3{1,4}$/.test(p || "") ? p.length : 9; }
  function cf(b) { return b && (b.tier === "good" || b.tier === "check" || b.tier === "warn"); }
  // certified cruelty-free (an owner that isn't is still listed, marked) and vegan, or some of the range vegan
  function brandsFor(tid, maxBand) {
    var s = (DATA && DATA.sells[tid]) || {};
    return Object.keys(s).map(function (k) { return BR[k]; }).filter(function (b) {
      return cf(b) && ORDER.hasOwnProperty(V.vegan(b)) && (!maxBand || band(b.price) <= maxBand);
    }).sort(function (a, b) {
      return ORDER[V.vegan(a)] - ORDER[V.vegan(b)] || (a.tier === "warn") - (b.tier === "warn") || band(a.price) - band(b.price) || a.name.localeCompare(b.name);
    });
  }
  function veg(b) { var l = V.veganLine(b); return V.vegan(b) === "varies" ? "Vegan " + l : l.charAt(0).toUpperCase() + l.slice(1); }
  function certOf(b) { var c = b.certs || {}, o = []; if (c.lb) o.push("Leaping Bunny"); if (c.peta) o.push("PETA"); if (c.vs) o.push("The Vegan Society"); return o.join(", "); }
  function ownerLine(b) { return b.ownerNotCertified || b.tier === "warn" ? "Its owner" + (b.parentCompany ? " (" + esc(b.parentCompany) + ")" : "") + " isn&rsquo;t" + (b.ownerNotCertified ? " certified" : "") : ""; }
  function rowHTML(b) {   // one line for Ask
    return '<li class="fd-row"><div class="fd-b"><a class="fd-n" href="/brands/' + encodeURIComponent(b.slug) + '/">' + esc(b.name) + '</a><p class="fd-l">' + veg(b) + " &middot; Cruelty-free" + (certOf(b) ? " (" + esc(certOf(b)) + ")" : "") +
      (b.ownerNotCertified ? ", but its owner" + (b.parentCompany ? " (" + esc(b.parentCompany) + ")" : "") + " isn&rsquo;t certified" : b.tier === "warn" ? ", but <b>its owner" + (b.parentCompany ? " (" + esc(b.parentCompany) + ")" : "") + " isn&rsquo;t</b>" : "") +
      "</p></div>" + (b.price ? '<span class="fd-pr">' + esc(b.price) + "</span>" : "") + "</li>";
  }

  /* ---------- working out what somebody means ---------- */
  // words for what it comes as, or where it goes: no use for searching names, and no hint of their own beside another word
  var FORM = {}; "cream gel oil spray lotion balm treatment remover cleaner bar stick liquid powder foam kit pack bottle tube pump set product serum free care stuff item natural one without back dye colour color".split(" ").forEach(function (w) { FORM[w] = 1; });
  var WHERE = {}; "skin hair face body hand hands lip lips eye eyes leg legs nail nails home house bathroom kitchen tooth teeth routine".split(" ").forEach(function (w) { WHERE[w] = 1; });
  var ATT = { unscented: "fragrance free", unperfumed: "fragrance free", unfragranced: "fragrance free", scentless: "fragrance free", hypoallergenic: "sensitive", gentle: "sensitive", refillable: "refill", refil: "refill", mens: "men", man: "men", male: "men", boyfriend: "men", husband: "men", kid: "kids", child: "kids", children: "kids", baby: "kids", toddler: "kids", travel: "mini", small: "mini", curl: "curly", coily: "curly", wavy: "curly", afro: "curly", smudgeproof: "waterproof", mat: "matte", sparkly: "glitter", sparkle: "glitter", shimmer: "glitter", gray: "grey", beige: "nude", wine: "burgundy", berry: "burgundy" };
  function near(w) {   // the closest word it knows, for spelling mistakes
    var best = null, bd = w.length > 7 ? 2.1 : w.length > 3 ? 1.1 : 0; if (!bd) return null;
    for (var i = 0; i < VL.length; i++) {
      var v = VL[i]; if (Math.abs(v.length - w.length) > 2 || v.length < 4) continue;
      var d = dist(w, v, bd) + (v.charAt(0) === w.charAt(0) ? 0 : .6) + (v.length === w.length ? 0 : .05);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  function dist(a, b, max) {   // letters wrong, missing, extra or swapped
    var p2, p = [], c, i, k, m;
    for (k = 0; k <= b.length; k++) p[k] = k;
    for (i = 1; i <= a.length; i++) {
      c = [i]; m = i;
      for (k = 1; k <= b.length; k++) {
        c[k] = Math.min(p[k] + 1, c[k - 1] + 1, p[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1));
        if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) c[k] = Math.min(c[k], p2[k - 2] + 1);
        if (c[k] < m) m = c[k];
      }
      if (m > max) return 9;
      p2 = p; p = c;
    }
    return p[b.length];
  }
  function attOf(w) { var a = ATT[w] || ATT[stem(w)] || w; return DATA.atts.indexOf(a) > -1 ? a : ""; }

  /* Returns { kinds: [ids, best first], brand: a brand they named, fam: a famous product they named, att, text: a word to look for in
     product names, fixed: the spelling I used, how: "named" | "means" | "brand" | "close" | "word" | "none", out: "food"... } */
  function understand(q, again) {
    var raw = nz(q), tk = core(raw.split(" ").filter(Boolean)), r = { q: q, kinds: [], brand: null, fam: "", att: "", text: "", fixed: again || "", how: "none", out: "" };
    if (!tk.length || !again && tk.every(function (w) { return STOP[w]; })) return r;
    var used = tk.map(function () { return 0; }), sc = {}, first = {}, nk = 0, means = 0;
    function give(k, n, src) { if (!T[k]) { r.out = r.out || k; return; } sc[k] = (sc[k] || 0) + n; if (!first[k]) first[k] = src; }
    function long(i, n) {   // is this word part of a longer phrase I know? ("secret santa" isn't the brand Secret)
      for (var m = Math.min(5, tk.length); m > n; m--) for (var a = Math.max(0, i + n - m); a <= i && a + m <= tk.length; a++) { var x = tk.slice(a, a + m).map(stem).join(" "); if (PH[x] || (W && W.s[x])) return true; }
      return false;
    }
    // 1. a brand or a famous product: "dove body wash", "fairy liquid"
    var bn = null;
    for (var n = Math.min(5, tk.length); n > 0 && !bn; n--) for (var i = 0; i + n <= tk.length && !bn; i++) {
      var ph = tk.slice(i, i + n).join(" "), f = W && W.f[ph], s = NAMES[ph], whole = n === tk.length;
      if (!f && !s) continue;
      if (!whole && (STOP[ph] || WHERE[ph] || FORM[ph] || SCENT[ph] || long(i, n) || !f && n === 1 && ph.length < 3)) continue;
      var pk = PH[st(ph)], known = pk || (W && W.s[st(ph)]);
      if (known && !f && !(whole && !pk && !SCENT[ph])) { if (pk && pk.p === 3 && n === 1 && ph.length > 4 && BR[s] && !(W && W.s[st(ph)])) r.brand = BR[s]; continue; }   // "lip balm" is a thing before it's a brand
      if (known && f && !whole && n === 1 && !BR[s]) continue;
      bn = { f: f, s: s, i: i, n: n };
    }
    if (bn) { for (i = bn.i; i < bn.i + bn.n; i++) used[i] = 1; r.brand = BR[bn.s] || (bn.f && BR[NAMES[bn.f.n.split(" ")[0]]] && bn.n > 1 ? BR[NAMES[bn.f.n.split(" ")[0]]] : null); r.fam = bn.f ? bn.f.n : r.brand ? r.brand.name : ""; }
    // 2. kinds of thing, then what a problem or an occasion calls for: longest words first
    for (n = Math.min(6, tk.length); n > 0; n--) for (i = 0; i + n <= tk.length; i++) {
      var free = 1; for (var k = i; k < i + n; k++) if (used[k]) free = 0; if (!free) continue;
      var w = tk.slice(i, i + n), sp = w.map(stem).join(" "), hit = PH[sp], sit = W && W.s[sp];
      if (!hit && n > 1) { var sq = w.join(""); hit = PH[stem(sq)] && sq.length > 6 ? PH[stem(sq)] : null; }
      if (n === 1 && tk.length > 1 && (SCENT[w[0]] || WHERE[w[0]])) continue;       // "coconut shampoo" is a shampoo, with coconut in its name
      if (!hit && !sit) continue;
      if (hit && (hit.p === 4 || !sit)) { hit.k.forEach(function (x, z) { give(x, (hit.p === 4 ? 6 : 5) + n - z * .3, "named"); }); nk++; }
      else if (sit) { sit.forEach(function (x, z) { give(x, 2 + n - z * .35, "means"); }); if (hit) hit.k.forEach(function (x) { give(x, .3, "means"); }); means++; }
      for (k = i; k < i + n; k++) used[k] = 1;
    }
    if (!nk && !means && !bn) tk.forEach(function (w, i) { var x = stem(w); if (used[i] || means || !(WHERE[w] || SCENT[w])) return; var l = W && W.s[x] || PH[x] && PH[x].k; if (l) { l.forEach(function (y, z) { give(y, 2 - z * .3, "means"); }); used[i] = 1; means++; } });
    // 3. words left over: a colour or "for men", or something to look for in the name
    var left = [];
    tk.forEach(function (w, i) {
      var a = attOf(w); if (a && !r.att && (tk.length > 1)) r.att = a;
      if (!used[i] && !STOP[w] && !FORM[w] && !WHERE[w] && w.length > 1 && !(a && r.att === a)) left.push(w);
    });
    if (/fragrance free|perfume free|scent free|no (fragrance|perfume|scent)/.test(raw)) { r.att = "fragrance free"; left = left.filter(function (w) { return !/^(fragrance|perfume|scent|no|free)$/.test(w); }); }
    if (left.length && !again && !(bn && bn.f && !nk && !means)) {   // spelling
      var fx = tk.map(function (w, i) { if (used[i] || STOP[w] || left.indexOf(w) < 0 || (W && (W.m[w] || W.t[w]))) return w; var c = VOC[stem(w)] ? null : near(stem(w)); return c || w; });
      if (fx.join(" ") !== tk.join(" ")) { var r2 = understand(fx.join(" "), fx.join(" ")); if (r2.kinds.length || r2.brand) { r2.q = q; return r2; } }
    }
    if (r.out && !nk && !bn) return r;                                              // "oat milk": food, not a body wash
    r.out = "";
    var ks = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
    if (ks.length) { r.kinds = ks.slice(0, 6); r.how = nk ? "named" : "means"; r.text = nk ? left[0] || "" : tk.length === 1 && SCENT[tk[0]] ? tk[0] : ""; return r; }
    if (bn) {
      if (bn.f) r.kinds = bn.f.k.slice();
      else if (r.brand) {
        var own = IDS.filter(function (k) { return DATA.sells[k][r.brand.slug] && k !== "gift-set"; }).sort(function (a, b) { return DATA.sells[b][r.brand.slug] - DATA.sells[a][r.brand.slug]; });
        r.kinds = own.length ? own.slice(0, 8) : CAT(r.brand);
      }
      r.how = "brand"; r.text = bn.f ? "" : left[0] || ""; return r;
    }
    // 4. a word I don't have, but know what it sits close to; or a word in product names
    for (i = 0; i < left.length; i++) {
      var lw = left[i], m = W && (W.m[lw] || W.m[stem(lw)]), t = W && (W.t[lw] || W.t[stem(lw)]);
      if (m && typeof m[0] === "string") { r.out = r.out || m[0]; if (!t) continue; m = null; }
      if (t) { r.kinds = kindsOf(t); r.text = lw; r.how = "word"; r.out = ""; return r; }
      if (m) { r.kinds = kindsOf(m); r.how = "close"; r.out = ""; return r; }
    }
    if (r.out) return r;
    // 5. half a word
    var last = tk[tk.length - 1]; if (last.length > 2) { var pre = suggest(last, 4).filter(function (x) { return x.kind; }); if (pre.length) { r.kinds = pre.map(function (x) { return x.kind; }); r.how = "close"; } }
    return r;
  }
  var SCENT = {}; "coconut vanilla lavender rose lemon mint peppermint eucalyptus strawberry cherry watermelon peach mango citrus orange jasmine sandalwood almond oat aloe charcoal argan shea cocoa ginger cinnamon gingerbread bergamot patchouli geranium grapefruit lime apple pear banana pineapple chocolate".split(" ").forEach(function (w) { SCENT[w] = 1; });
  function CAT(b) {
    var M = { haircare: ["shampoo", "conditioner", "hair-mask"], skincare: ["moisturiser", "cleanser", "serum"], "makeup-beauty": ["mascara", "foundation", "lipstick"], hygiene: ["deodorant", "shower"], "body-shower": ["shower", "body-lotion", "soap"], dental: ["toothpaste", "toothbrush", "mouthwash"], laundry: ["laundry", "fabric-conditioner"], "household-cleaning": ["cleaning", "washing-up", "bathroom-cleaner"], "period-menstrual": ["period"], "paper-hygiene": ["loo-roll"] }, o = [];
    (Array.isArray(b.category) ? b.category : [b.category]).forEach(function (c) { (M[c] || []).forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); }); });
    return o;
  }
  // what to offer while somebody's still typing
  function suggest(q, max) {
    q = nz(q); if (!q) return []; var sq = st(q), o = [], seen = {};
    function add(id, s, as) { if (!seen[id] || seen[id].s < s) { if (!seen[id]) o.push(seen[id] = { kind: id }); seen[id].s = s; seen[id].as = as; } }
    DATA.types.forEach(function (t) {
      [t.label].concat(t.words || []).forEach(function (w, i) {
        var n = nz(w), s = n === q ? 9 : n.indexOf(q) === 0 ? (i ? 5 : 7) : (" " + n).indexOf(" " + q) > -1 ? (i ? 3 : 5) : 0;
        if (s) add(t.id, s + Math.min(1, count(t.id) / 400), i && s > 2 && n.indexOf(nz(t.label)) < 0 ? w : "");
      });
    });
    if (W) { Object.keys(W.s).forEach(function (w) { if (w === sq || w.indexOf(sq) === 0 && sq.length > 2) W.s[w].slice(0, 2).forEach(function (k, i) { add(k, (w === sq ? 6 : 2.5) - i, w === sq ? "" : ""); }); }); }
    o.sort(function (a, b) { return b.s - a.s; });
    return o.slice(0, max || 6);
  }
  function count(id) { var n = DATA.named[id] || {}, c = 0; Object.keys(n).forEach(function (s) { c += n[s]; }); return c; }
  function file(id) { return FILES[id] || (FILES[id] = j("/data/find/" + id + ".json").catch(function () { FILES[id] = null; return {}; })); }

  /* everyone who makes it, in one list: { b, v: cert|says|these|varies|unsure, items: [[name, handle, codes]], uk } */
  function listFor(id, f) {
    var sells = DATA.sells[id] || {}, code = f.att ? DATA.atts.indexOf(f.att) : -1, ch = code < 0 ? "" : code < 26 ? String.fromCharCode(97 + code) : String.fromCharCode(65 + code - 26), tx = f.text ? stem(nz(f.text)) : "";
    return file(id).then(function (d) {
      return Object.keys(sells).map(function (s) {
        var b = BR[s]; if (!cf(b)) return null;
        var v = V.vegan(b), all = d[s] || [], it = all.filter(function (x) { return (!ch || x[2].indexOf(ch) > -1) && (!tx || (" " + nz(x[0])).indexOf(" " + tx) > -1); });
        if ((ch || tx) && !it.length) return null;
        if (f.band && band(b.price) > f.band) return null;
        var sh = DATA.shops[s] || [], uk = sh[1] === "GB" || !!UK[s];
        if (f.uk && !uk) return null;
        return { b: b, v: v === "cert" || v === "says" ? v : all.length ? "these" : v === "varies" ? "varies" : "unsure", items: it, host: sh[0] || "", uk: uk };
      }).filter(Boolean).sort(function (x, y) {
        return G[x.v] - G[y.v] || y.uk - x.uk || !!y.items.length - !!x.items.length || (x.b.tier === "warn") - (y.b.tier === "warn") || band(x.b.price) - band(y.b.price) || x.b.name.localeCompare(y.b.name);
      });
    });
  }
  var G = { cert: 0, says: 1, these: 2, varies: 3, unsure: 4 }, UK = {};
  "superdrug superdrug-own-brand-wider-range superdrug-own-brand-dental superdrug-pro-care b-by-superdrug solait-by-superdrug co-op sainsbury-s marks-and-spencer morrisons waitrose lush the-body-shop baylis-and-harding original-source imperial-leather soap-glory 17 john-lewis-and-partners beauty-kitchen charles-worthington trevor-sorbie hownd phb-ethical-beauty the-natural-deodorant-co wild dr-pawpaw lily-lolo obvs-skincare fussy eyeko bleach-london julie-clarke-candles mother-nailture nail-hq delphis-eco".split(" ").forEach(function (s) { UK[s] = 1; });

  window.AHKFinder = { load: load, words: words, match: match, brandsFor: brandsFor, rowHTML: rowHTML, veg: veg, understand: understand, suggest: suggest, listFor: listFor, count: count, kind: function (id) { return T[id]; }, data: function () { return DATA; }, brand: function (s) { return BR[s]; }, esc: esc, ownerLine: ownerLine };
})();
