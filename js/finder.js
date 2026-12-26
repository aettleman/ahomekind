/* Product finder: "I need micellar water" -> every brand on the list that makes it and is certified cruelty-free,
   certified vegan first. Data: data/finder.json (who makes what, built by scripts/build-finder.js) and the brand list
   (data/brands-lite.json), so the answers are always the brand list's own. Vegan words come from js/verdict.js, the
   same as every brand page. Used by find.html and by Ask (js/ask.js). */
(function () {
  var V = window.AHKVerdict;
  var DATA = null, BR = null, P = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nz(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function load() {
    if (P) return P;
    function j(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
    P = Promise.all([j("/data/finder.json"), j("/data/brands-lite.json")]).then(function (a) {
      DATA = a[0]; BR = {}; (a[1].brands || a[1]).forEach(function (b) { if (b.slug) BR[b.slug] = b; });
    });
    return P;
  }
  // which kind of product the words ask for: whole words beat part of a word
  function match(q, strict) {   // strict: the product's name must be there as whole words (for Ask)
    q = nz(q).replace(/\b(cruelty free|crueltyfree|vegan|best|good|cheap|buy|for|a|an|the|i|need|want|some|any|what|which|is|are|there|options?|brands?|uk)\b/g, " ").replace(/\s+/g, " ").trim();
    if (!q || !DATA) return [];
    var hits = [];
    DATA.types.forEach(function (t) {
      var best = 0;
      [t.label].concat(t.words || []).forEach(function (w) {
        w = nz(w); if (!w) return;
        var s = 0;
        if (w === q) s = 4;
        else if ((" " + q + " ").indexOf(" " + w + " ") !== -1) s = 3 + w.length / 100;
        else if (q.length >= 3 && (" " + w).indexOf(" " + q) !== -1) s = 2;
        else if (q.length >= 4 && w.indexOf(q) !== -1) s = 1;
        if (s > best) best = s;
      });
      if (best >= (strict ? 3 : 1)) hits.push({ t: t, s: best });
    });
    return hits.sort(function (a, b) { return b.s - a.s; }).map(function (h) { return h.t; });
  }
  var ORDER = { cert: 0, says: 1, varies: 2 };
  function band(p) { return /^\u00a3{1,4}$/.test(p || "") ? p.length : 9; }
  // certified cruelty-free (an owner that isn't is still listed, marked) and vegan, or some of the range vegan
  function brandsFor(tid, maxBand) {
    var s = (DATA && DATA.sells[tid]) || {};
    return Object.keys(s).map(function (k) { return BR[k]; }).filter(function (b) {
      return b && (b.tier === "good" || b.tier === "check" || b.tier === "warn") && ORDER.hasOwnProperty(V.vegan(b)) && (!maxBand || band(b.price) <= maxBand);
    }).sort(function (a, b) {
      return ORDER[V.vegan(a)] - ORDER[V.vegan(b)] || (a.tier === "warn") - (b.tier === "warn") || band(a.price) - band(b.price) || a.name.localeCompare(b.name);
    });
  }
  function veg(b) { var l = V.veganLine(b); return V.vegan(b) === "varies" ? "Vegan " + l : l.charAt(0).toUpperCase() + l.slice(1); }
  function certOf(b) { var c = b.certs || {}, o = []; if (c.lb) o.push("Leaping Bunny"); if (c.peta) o.push("PETA"); if (c.vs) o.push("The Vegan Society"); return o.join(", "); }
  function rowHTML(b) {
    var v = V.vegan(b), paid = (b.links || []).filter(function (l) { return l && l.affiliate && l.active !== false && /^https:\/\//.test(l.url || ""); });
    return '<li class="fd-row"><span class="fd-dot ' + v + (b.tier === "warn" ? " owner" : "") + '" aria-hidden="true"></span><div class="fd-b">' +
      '<a class="fd-n" href="/brands/' + encodeURIComponent(b.slug) + '/">' + esc(b.name) + '</a>' +
      '<p class="fd-l">' + veg(b) + ' &middot; Cruelty-free' + (certOf(b) ? " (" + esc(certOf(b)) + ")" : "") + (b.ownerNotCertified ? ', but its owner' + (b.parentCompany ? " (" + esc(b.parentCompany) + ")" : "") + ' isn&rsquo;t certified' : "") + (b.tier === "warn" ? ', but <b>its owner' + (b.parentCompany ? " (" + esc(b.parentCompany) + ")" : "") + ' isn&rsquo;t</b>' : "") + '</p>' +
      (paid.length ? '<p class="fd-buy"><a href="' + esc(paid[0].url) + '" target="_blank" rel="sponsored nofollow noopener">' + esc(paid[0].label || "Buy") + ' &rarr;</a><span class="fd-paid">paid link</span></p>' : "") +
      '</div>' + (b.price ? '<span class="fd-pr">' + esc(b.price) + '</span>' : "") + '</li>';
  }
  var HEAD = { cert: "Certified vegan", says: "Says it&rsquo;s vegan", varies: "Some products vegan" };
  window.AHKFinder = { load: load, match: match, brandsFor: brandsFor, rowHTML: rowHTML, veg: veg };

  /* ---------- the page (find.html) ---------- */
  var res = document.getElementById("fdRes");
  if (!res) return;
  var form = document.getElementById("fdForm"), inp = document.getElementById("fdQ"), chips = document.getElementById("fdChips");
  var POP = ["micellar", "laundry", "washing-up", "shampoo", "deodorant", "toothpaste", "moisturiser", "mascara", "shower", "cleaning"];
  var cur = null, maxBand = 0;
  function show(t, alts) {
    cur = t;
    [].forEach.call(chips.querySelectorAll(".fd-chip"), function (c) { c.classList.toggle("on", !!t && c.dataset.t === t.id); });
    if (!t) {
      res.innerHTML = '<div class="fd-none">I don&rsquo;t have that kind of product yet. Try one of the products above, or <a href="/brand-check.html">search a brand</a>.</div>';
      return;
    }
    var list = brandsFor(t.id, maxBand), all = brandsFor(t.id, 0);
    var h = '<h2>' + esc(t.label) + '</h2><p class="fd-count">' + all.length + " certified cruelty-free brand" + (all.length === 1 ? "" : "s") + " make it</p>";
    h += '<div class="fd-price" role="group" aria-label="Price">' + [[0, "Any price"], [1, "\u00a3"], [2, "\u00a3\u00a3 or less"], [3, "\u00a3\u00a3\u00a3 or less"]].map(function (p) {
      return '<button type="button" data-b="' + p[0] + '" class="' + (maxBand === p[0] ? "on" : "") + '">' + p[1] + "</button>"; }).join("") + "</div>";
    if (!list.length) h += '<div class="fd-none">' + (all.length ? "None at this price on my list yet." : "No certified cruelty-free brand on my list makes this yet. I&rsquo;m adding more all the time.") + "</div>";
    ["cert", "says", "varies"].forEach(function (g) {
      var part = list.filter(function (b) { return V.vegan(b) === g; });
      if (part.length) h += '<p class="fd-g">' + HEAD[g] + '</p><ul class="fd-list">' + part.map(rowHTML).join("") + "</ul>";
    });
    if (alts && alts.length) h += '<p class="fd-count" style="margin-top:18px">Did you mean: ' + alts.slice(0, 3).map(function (a) { return '<button type="button" class="fd-chip" data-t="' + a.id + '">' + esc(a.label) + "</button>"; }).join(" ") + "</p>";
    res.innerHTML = h;
  }
  function run(q, push) {
    var m = match(q);
    show(m[0] || null, m.slice(1));
    if (push) try { history.replaceState(null, "", m[0] ? "?q=" + encodeURIComponent(q) : location.pathname); } catch (e) {}
  }
  load().then(function () {
    chips.innerHTML = POP.map(function (id) { var t = DATA.types.filter(function (x) { return x.id === id; })[0]; return t ? '<button type="button" class="fd-chip" data-t="' + t.id + '">' + esc(t.label) + "</button>" : ""; }).join("");
    var q = new URLSearchParams(location.search).get("q");
    if (q) { inp.value = q; run(q, false); }
  }).catch(function () { res.innerHTML = '<div class="fd-none">The product list didn&rsquo;t load. Check your connection and try again.</div>'; });
  form.addEventListener("submit", function (e) { e.preventDefault(); load().then(function () { run(inp.value, true); }); inp.blur(); });
  document.addEventListener("click", function (e) {
    var c = e.target.closest(".fd-chip");
    if (c && c.dataset.t) { var t = DATA.types.filter(function (x) { return x.id === c.dataset.t; })[0]; inp.value = t.label; show(t); try { history.replaceState(null, "", "?q=" + encodeURIComponent(t.label)); } catch (x) {} return; }
    var p = e.target.closest(".fd-price button");
    if (p) { maxBand = +p.dataset.b; show(cur); }
  });
})();
