/* The page for the product finder (find.html). What things mean, and who makes them, is js/finder.js. */
(function () {
  var F = window.AHKFinder, V = window.AHKVerdict, root = document.getElementById("fd"); if (!root || !F) return;
  var form = document.getElementById("fdForm"), inp = document.getElementById("fdQ"), clr = document.getElementById("fdX"), sug = document.getElementById("fdSug"), out = document.getElementById("fdRes"), hi = document.getElementById("fdHi");
  var esc = F.esc, D = null, now = { id: "", f: {}, r: null }, SHOW = 8;
  /* one colour for each shelf: [background, ink, second colour, accent] */
  var C = { hair: ["#E8804C", "#2A1630", "#FBE3D3", "#3A1F3D"], face: ["#C9D3A2", "#2A1630", "#FBF4EF", "#4F7350"], makeup: ["#3A1F3D", "#FBF4EF", "#F0AE88", "#E8804C"], nails: ["#F0AE88", "#2A1630", "#8E2F43", "#FBF4EF"], body: ["#A9C4A3", "#2A1630", "#FBF4EF", "#4F7350"], smell: ["#F6D77A", "#2A1630", "#FBF4EF", "#E8804C"], teeth: ["#4F7350", "#FBF4EF", "#FBF4EF", "#C9D3A2"], shave: ["#A9C4A3", "#2A1630", "#3A1F3D", "#FBF4EF"], sun: ["#F6D77A", "#2A1630", "#E8804C", "#FBF4EF"], paper: ["#8E2F43", "#FBF4EF", "#F0AE88", "#FBF4EF"], baby: ["#FBE3D3", "#2A1630", "#F6D77A", "#E8804C"], laundry: ["#D9C3CF", "#2A1630", "#3A1F3D", "#FBF4EF"], clean: ["#4F7350", "#FBF4EF", "#F6D77A", "#E8804C"], scent: ["#3A1F3D", "#FBF4EF", "#F6D77A", "#E8804C"], pets: ["#E8804C", "#2A1630", "#3A1F3D", "#FBE3D3"], gifts: ["#C9D3A2", "#2A1630", "#8E2F43", "#F6D77A"] };
  /* small flat drawings, 100 x 100, standing on the bottom edge */
  var P = {
    hair: function (a, b) { return '<path d="M31 44c0-6 4-9 9-9h20c5 0 9 3 9 9v56H31Z" fill="' + a + '"/><rect x="43" y="25" width="14" height="11" fill="' + b + '"/><path d="M39 18h26c5 0 7 3 7 7H39Z" fill="' + b + '"/><path d="M50 82c-9-7-12-11-12-16 0-7 9-9 12-2 3-7 12-5 12 2 0 5-3 9-12 16Z" fill="' + b + '"/>'; },
    face: function (a, b) { return '<rect x="20" y="58" width="60" height="42" rx="9" fill="' + a + '"/><rect x="16" y="42" width="68" height="18" rx="6" fill="' + b + '"/><circle cx="50" cy="80" r="10" fill="' + b + '"/>'; },
    makeup: function (a, b) { return '<path d="M39 46V26c0-5 14-14 22-14v34Z" fill="' + b + '"/><rect x="35" y="45" width="30" height="20" fill="' + a + '"/><rect x="30" y="63" width="40" height="37" rx="4" fill="' + a + '"/><rect x="30" y="72" width="40" height="5" fill="' + b + '"/>'; },
    nails: function (a, b) { return '<path d="M41 12h18l3 38H38Z" fill="' + a + '"/><path d="M24 62c0-7 5-12 12-12h28c7 0 12 5 12 12v29c0 6-4 9-9 9H33c-5 0-9-3-9-9Z" fill="' + b + '"/><path d="M31 70h38v18c0 4-2 6-6 6H37c-4 0-6-2-6-6Z" fill="' + a + '"/>'; },
    body: function (a, b) { return '<rect x="14" y="66" width="72" height="34" rx="15" fill="' + a + '"/><rect x="28" y="76" width="44" height="14" rx="7" fill="' + b + '"/><circle cx="36" cy="48" r="13" fill="' + a + '"/><circle cx="60" cy="38" r="18" fill="' + a + '"/><circle cx="78" cy="56" r="8" fill="' + a + '"/><circle cx="54" cy="32" r="4" fill="' + b + '"/>'; },
    smell: function (a, b) { return '<rect x="40" y="16" width="20" height="18" rx="4" fill="' + b + '"/><rect x="44" y="33" width="12" height="9" fill="' + a + '"/><path d="M50 40c21 0 31 13 31 31 0 14-7 29-17 29H36c-10 0-17-15-17-29 0-18 10-31 31-31Z" fill="' + a + '"/><path d="M50 58c12 0 18 7 18 16 0 8-4 15-9 15H41c-5 0-9-7-9-15 0-9 6-16 18-16Z" fill="' + b + '"/>'; },
    teeth: function (a, b) { return '<rect x="24" y="30" width="9" height="70" rx="4.500" fill="' + b + '"/><rect x="22" y="14" width="13" height="24" rx="4" fill="' + b + '"/><path d="M35 17h9v18h-9Z" fill="' + a + '"/><path d="M50 34h34l-4 54H54Z" fill="' + a + '"/><rect x="57" y="87" width="20" height="13" rx="2" fill="' + b + '"/><rect x="58" y="50" width="18" height="6" rx="3" fill="' + b + '"/><rect x="59" y="62" width="16" height="6" rx="3" fill="' + b + '"/>'; },
    shave: function (a, b) { return '<rect x="17" y="17" width="52" height="19" rx="6" fill="' + a + '"/><rect x="22" y="24" width="42" height="4" rx="2" fill="' + b + '"/><rect x="38" y="35" width="10" height="65" rx="5" fill="' + a + '"/><circle cx="76" cy="85" r="15" fill="' + b + '"/><circle cx="60" cy="90" r="11" fill="' + b + '"/><circle cx="86" cy="94" r="9" fill="' + b + '"/>'; },
    sun: function (a, b) { return '<circle cx="66" cy="32" r="20" fill="' + a + '"/><path d="M22 46c0-5 3-8 8-8h22c5 0 8 3 8 8v54H22Z" fill="' + b + '"/><rect x="30" y="25" width="22" height="14" rx="3" fill="' + a + '"/><path d="M41 58v26M28 71h26M32 62l18 18M50 62L32 80" stroke="' + a + '" stroke-width="5" stroke-linecap="round"/>'; },
    paper: function (a, b) { return '<path d="M72 40h14v60H60Z" fill="' + b + '"/><ellipse cx="46" cy="42" rx="32" ry="19" fill="' + b + '"/><path d="M14 42v39c0 11 14 19 32 19s32-8 32-19V42Z" fill="' + b + '"/><ellipse cx="46" cy="42" rx="32" ry="19" fill="' + a + '"/><ellipse cx="46" cy="42" rx="11" ry="6.500" fill="' + b + '"/>'; },
    baby: function (a, b) { return '<path d="M14 66c11 4 20 2 26-6h38c8 0 13 7 13 15 0 15-13 25-34 25-26 0-43-12-43-34Z" fill="' + a + '"/><circle cx="60" cy="42" r="22" fill="' + a + '"/><path d="M80 38c9 0 14 3 14 7s-6 7-15 6Z" fill="' + b + '"/><circle cx="66" cy="37" r="3.500" fill="#2A1630"/><path d="M38 74c6 8 18 9 26 3" stroke="' + b + '" stroke-width="5" fill="none" stroke-linecap="round"/>'; },
    laundry: function (a, b) { return '<rect x="17" y="20" width="66" height="80" rx="8" fill="' + a + '"/><circle cx="50" cy="67" r="25" fill="' + b + '"/><path d="M29 70c8-7 14 5 21 0s13-6 21 1c-1 11-10 17-21 17s-20-7-21-18Z" fill="' + a + '"/><circle cx="29" cy="31" r="4" fill="' + b + '"/><rect x="54" y="28" width="20" height="6" rx="3" fill="' + b + '"/>'; },
    clean: function (a, b) { return '<path d="M35 14h30c8 0 13 4 13 10H60v13H42V28h-9l-7 9-6-3 8-14c2-4 4-6 7-6Z" fill="' + b + '"/><path d="M42 36h18c0 11 13 14 13 29v28c0 5-3 7-7 7H36c-4 0-7-2-7-7V65c0-15 13-18 13-29Z" fill="' + a + '"/><circle cx="51" cy="76" r="10" fill="' + b + '"/><circle cx="14" cy="16" r="4" fill="' + a + '"/><circle cx="7" cy="28" r="3" fill="' + a + '"/>'; },
    scent: function (a, b) { return '<path d="M50 10c9 11 12 16 12 22a12 12 0 0 1-24 0c0-6 3-11 12-22Z" fill="' + b + '"/><rect x="48" y="38" width="4" height="13" fill="' + a + '"/><rect x="22" y="50" width="56" height="50" rx="8" fill="' + a + '"/><rect x="33" y="65" width="34" height="21" rx="4" fill="' + b + '"/>'; },
    pets: function (a) { return '<path d="M50 54c15 0 28 14 28 28 0 11-8 18-16 16-5-1-8-3-12-3s-7 2-12 3c-8 2-16-5-16-16 0-14 13-28 28-28Z" fill="' + a + '"/><ellipse cx="19" cy="52" rx="10" ry="13" transform="rotate(-24 19 52)" fill="' + a + '"/><ellipse cx="38" cy="32" rx="10" ry="14" transform="rotate(-7 38 32)" fill="' + a + '"/><ellipse cx="62" cy="32" rx="10" ry="14" transform="rotate(7 62 32)" fill="' + a + '"/><ellipse cx="81" cy="52" rx="10" ry="13" transform="rotate(24 81 52)" fill="' + a + '"/>'; },
    gifts: function (a, b) { return '<rect x="17" y="54" width="66" height="46" rx="5" fill="' + a + '"/><rect x="12" y="38" width="76" height="18" rx="5" fill="' + a + '"/><rect x="43" y="38" width="14" height="62" fill="' + b + '"/><path d="M50 38C34 38 25 31 28 22c4-10 19-2 22 16Zm0 0c16 0 25-7 22-16-4-10-19-2-22 16Z" fill="none" stroke="' + b + '" stroke-width="7" stroke-linejoin="round"/>'; }
  };
  function pic(g, cls) { var c = C[g]; return '<svg class="' + cls + '" viewBox="0 0 100 100" aria-hidden="true">' + P[g](c[2], c[3]) + "</svg>"; }
  function col(g) { return "background:" + C[g][0] + ";color:" + C[g][1]; }
  var IC = { search: '<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500L21 21"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', go: '<path d="M9 5l7 7-7 7"/>', out: '<path d="M7 17L17 7M9 7h8v8"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M6 9l6 6 6-6"/>' };
  function ic(n, z, w) { return '<svg width="' + (z || 20) + '" height="' + (z || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2.4) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + "</svg>"; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }
  function low(s) { return /^(BB|SPF|[A-Z][A-Z])/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1); }
  function group(id) { return D.groups.filter(function (g) { return g[0] === id; })[0]; }
  function kindsIn(g) { return D.types.filter(function (t) { return t.g === g && has(t.id); }).sort(function (a, b) { return has(b.id) - has(a.id); }); }
  function has(id) { return F.count(id) || F.brandsFor(id, 0).length; }
  function top() { try { window.scrollTo({ top: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); } }
  function url(p, push) { try { history[push ? "pushState" : "replaceState"]({ fd: 1 }, "", p || location.pathname); } catch (e) {} }

  /* ---------- the shelves ---------- */
  function shelves() {
    root.className = "fd at-home"; hi.hidden = false; now.id = ""; sug.hidden = true;
    out.innerHTML = '<p class="fd-tot"><b>' + num(Math.floor(D.total / 100) * 100) + "+</b> things to pick from. All vegan, all from certified cruelty-free brands.</p>" +
      '<div class="fd-shelves">' + D.groups.map(function (g) { return '<a class="fd-sh" href="?in=' + g[0] + '" data-in="' + g[0] + '" style="' + col(g[0]) + '"><b>' + esc(g[1]) + "</b>" + pic(g[0], "fd-pic") + "</a>"; }).join("") + "</div>" + foot();
  }
  function shelf(id) {
    var g = group(id); if (!g) return shelves();
    root.className = "fd at-shelf"; hi.hidden = true; now.id = ""; sug.hidden = true;
    out.innerHTML = '<div class="fd-top" style="' + col(id) + '"><h1 tabindex="-1">' + esc(g[1]) + "</h1>" + pic(id, "fd-top-p") + "</div>" +
      '<div class="fd-kinds">' + kindsIn(id).map(function (t) { return '<a class="fd-k" href="?q=' + encodeURIComponent(t.label) + '" data-k="' + t.id + '"><b>' + esc(t.label) + "</b><span>" + n(t.id) + "</span>" + ic("go", 20) + "</a>"; }).join("") + "</div>" + foot();
  }
  function n(id) { var c = F.count(id), b = F.brandsFor(id, 0).length; return c ? num(c) : b + (b === 1 ? " brand" : " brands"); }
  function foot() { return '<p class="fd-foot">Every brand here is certified cruelty-free by Leaping Bunny / Cruelty Free International, PETA or The Vegan Society. The products come from the brands&rsquo; own online shops, read on 28 December 2026, so some may have sold out or changed. &ldquo;Vegan&rdquo; is what the brand or its certificate says. <a href="/how-i-decide.html">How I decide</a> &middot; <a href="/how-this-site-is-funded.html">How this site is funded</a></p>'; }

  /* ---------- one kind of thing ---------- */
  var TAG = { cert: ["Certified vegan", "g"], says: ["Says it&rsquo;s vegan", "l"], these: ["Says these are vegan", "l"], varies: ["Some are vegan", "y"], unsure: ["Vegan? Not sure yet", "n"] };
  var HEAD = { cert: "Certified vegan", says: "Says everything it makes is vegan", these: "Says these ones are vegan", varies: "Some are vegan, so check the label" };
  function card(x, id) {
    var b = x.b, paid = (b.links || []).filter(function (l) { return l && l.affiliate && l.active !== false && /^https:\/\//.test(l.url || ""); }), ow = F.ownerLine(b), t = TAG[x.v];
    function line(i) { var h = x.host && i[1] ? "https://" + x.host + "/products/" + encodeURIComponent(i[1]) : ""; return "<li>" + (h ? '<a href="' + esc(h) + '" target="_blank" rel="noopener nofollow"><span>' + esc(i[0]) + "</span>" + ic("out", 17) + "</a>" : "<span>" + esc(i[0]) + "</span>") + "</li>"; }
    return '<article class="fd-card"><a class="fd-br" href="/brands/' + encodeURIComponent(b.slug) + '/"><b>' + esc(b.name) + "</b>" + (b.price ? '<i>' + esc(b.price) + "</i>" : "") + "</a>" +
      '<p class="fd-tags"><span class="fd-t ' + t[1] + '">' + t[0] + "</span>" + (x.uk ? '<span class="fd-t p">UK</span>' : "") + "</p>" + (ow ? '<p class="fd-ow">' + ow + ".</p>" : "") +
      (x.items.length ? '<ul class="fd-items">' + x.items.slice(0, 3).map(line).join("") + "</ul>" + (x.items.length > 3 ? '<button type="button" class="fd-more" data-more>' + num(x.items.length - 3) + " more" + ic("down", 18) + '</button><ul class="fd-items" hidden data-rest="' + esc(b.slug) + '"></ul>' : "") : "") +
      (paid.length ? '<p class="fd-buy"><a href="' + esc(paid[0].url) + '" target="_blank" rel="sponsored nofollow noopener">' + esc(paid[0].label || "Buy") + '</a><span>paid link</span></p>' : "") + "</article>";
    }
  var LIST = [];
  function show(id, o) {   // o: { f: filters, r: what was understood, keep: stay where you are }
    o = o || {}; var t = F.kind(id); if (!t) return none(o.r || { q: inp.value });
    var f = o.f || {}, r = o.r || null, g = t.g; now = { id: id, f: f, r: r }; root.className = "fd at-kind"; hi.hidden = true; sug.hidden = true;
    return Promise.all([F.listFor(id, f), (f.att || f.text) ? F.listFor(id, { band: f.band, uk: f.uk }) : null]).then(function (a) {
      if (now.id !== id || now.f !== f) return;
      var L = a[0], sure = L.filter(function (x) { return x.v !== "unsure"; }), lost = "";
      if ((f.att || f.text) && !sure.length) { lost = f.text || f.att; f.att = ""; f.text = ""; L = a[1]; sure = L.filter(function (x) { return x.v !== "unsure"; }); }
      if (kind(r)) { var me = L.filter(function (x) { return x.b.slug === r.brand.slug; }); if (me.length) L = me.concat(L.filter(function (x) { return x.b.slug !== r.brand.slug; })); }
      LIST = L; sure = L.filter(function (x) { return x.v !== "unsure"; });
      var items = sure.reduce(function (c, x) { return c + x.items.length; }, 0), bn = sure.length, what = f.text ? "&ldquo;" + esc(f.text) + "&rdquo; " : f.att ? esc(f.att) + " " : "";
      var h = (r ? strip(r, sure) : "") + '<div class="fd-top" style="' + col(g) + '"><div><h1 tabindex="-1">' + esc(t.label) + "</h1><p>" +
        (items ? "<b>" + num(items) + "</b> " + what + esc(low(items === 1 ? t.label : t.plural)) + ", " : "") + bn + ' <span class="fd-nb">cruelty-free</span> brand' + (bn === 1 ? "" : "s") + "</p></div>" + pic(g, "fd-top-p") + "</div>";
      if (lost) h += '<p class="fd-note">Nothing with &ldquo;' + esc(lost) + "&rdquo; in its name, so here&rsquo;s everything.</p>";
      var also = (r ? r.kinds : []).filter(function (k) { return k !== id && has(k); }).slice(0, 5); if (!also.length) also = kindsIn(g).map(function (x) { return x.id; }).filter(function (k) { return k !== id; }).slice(0, 0);
      if (also.length) h += '<div class="fd-row" role="group" aria-label="Also try">' + '<span>Or</span>' + also.map(function (k) { return '<button type="button" class="fd-c" data-also="' + k + '">' + esc(F.kind(k).label) + "</button>"; }).join("") + "</div>";
      h += filters(id, f, a[1] || L);
      if (!sure.length) h += '<p class="fd-note">' + (f.band || f.uk ? "None like that yet. Try taking a filter off." : "I haven&rsquo;t found a vegan one from a certified cruelty-free brand yet. I&rsquo;m still looking.") + "</p>";
      var first = kind(r) && L[0] && L[0].b.slug === r.brand.slug && L[0].v !== "unsure" ? L[0] : null;
      if (first) h += '<div class="fd-list">' + card(first, id) + "</div>";
      ["cert", "says", "these", "varies"].forEach(function (v) {
        var p = sure.filter(function (x) { return x.v === v && x !== first; }); if (!p.length) return;
        h += '<h2>' + HEAD[v] + "<span>" + p.length + '</span></h2><div class="fd-list" data-g="' + v + '">' + p.slice(0, SHOW).map(function (x) { return card(x, id); }).join("") + "</div>" + (p.length > SHOW ? '<button type="button" class="fd-all" data-all="' + v + '">Show all ' + p.length + "</button>" : "");
      });
      var un = L.filter(function (x) { return x.v === "unsure"; }), pt = (D.peta && D.peta[id]) || [];
      if (un.length && !f.att && !f.text) h += '<details class="fd-d"><summary><b>' + un.length + " more, not sure about vegan</b>" + ic("down", 20) + "</summary><p>Certified cruelty-free, but I can&rsquo;t say yet whether these are vegan.</p><div>" + un.map(function (x) { return '<a href="/brands/' + encodeURIComponent(x.b.slug) + '/">' + esc(x.b.name) + "</a>"; }).join("") + "</div></details>";
      if (pt.length && !f.att && !f.text) h += '<details class="fd-d"><summary><b>' + pt.length + " more names to look up</b>" + ic("down", 20) + "</summary><p>On PETA&rsquo;s cruelty-free and vegan list. I&rsquo;m going by the name, so check what they make.</p><div>" + pt.map(function (x) { return '<a href="/brand-check.html?q=' + encodeURIComponent(x) + '">' + esc(x) + "</a>"; }).join("") + "</div></details>";
      var y = window.scrollY; out.innerHTML = h + foot(); if (o.keep) window.scrollTo(0, y); else top();
      document.title = t.label + ": cruelty-free and vegan - a home kind";
    });
  }
  function kind(r) { return !!(r && r.brand && (r.brand.tier === "good" || r.brand.tier === "check")); }   // they named a brand that's already fine: it goes first
  // what somebody typed, said back to them
  function strip(r, sure) {
    var b = r.brand, h = "";
    if (b) {
      var fine = b.tier === "good" || b.tier === "check", nm = esc(r.fam && !/^[a-z]/.test(r.fam) ? r.fam : b.name);
      h = '<a class="fd-strip ' + (fine ? "yes" : b.tier === "bad" ? "no" : "un") + '" href="/brands/' + encodeURIComponent(b.slug) + '/"><span><b>' + esc(b.name) + "</b> " + esc(V.headline(b).replace(/&rsquo;/g, "\u2019")) + (fine ? "" : " Here&rsquo;s what to get instead.") + "</span>" + ic("go", 20) + "</a>";
    } else if (r.fam) h = '<p class="fd-note">I don&rsquo;t have an answer on ' + esc(cap(r.fam)) + ' itself. <a href="/brand-check.html?q=' + encodeURIComponent(r.fam) + '">Look it up</a>, or pick one of these.</p>';
    else if (r.how === "close") h = '<p class="fd-note">I don&rsquo;t know &ldquo;' + esc(r.q) + "&rdquo;, but this is close.</p>";
    if (r.fixed) h = '<p class="fd-note">Showing <b>' + esc(r.fixed) + "</b>.</p>" + h;
    return h;
  }
  function cap(s) { return s.replace(/(^|\s)[a-z]/g, function (c) { return c.toUpperCase(); }); }
  /* only the filters that would leave something: UK, price, then colours and "fragrance free" for this kind */
  function filters(id, f, L) {
    var h = '<div class="fd-row fl" role="group" aria-label="Filters">', on = function (k, v, l) { return '<button type="button" class="fd-c' + (f[k] === v ? " on" : "") + '" aria-pressed="' + (f[k] === v) + '" data-f="' + k + '" data-v="' + esc(v) + '">' + l + (f[k] === v ? ic("x", 15, 3) : "") + "</button>"; };
    if (f.text) h += on("text", f.text, esc(f.text));
    if (f.uk || L.some(function (x) { return x.uk && x.v !== "unsure"; })) h += on("uk", 1, "UK brands");
    if (f.band || L.some(function (x) { return x.b.price === "\u00a3" && x.v !== "unsure"; })) h += on("band", 1, "\u00a3 only");
    var c = {}; L.forEach(function (x) { if (x.v !== "unsure") x.items.forEach(function (i) { for (var k = 0; k < i[2].length; k++) c[i[2][k]] = (c[i[2][k]] || 0) + 1; }); });
    var A = D.atts, lb = { mini: "Mini", men: "For men", kids: "For kids", curly: "Curly hair", blonde: "Blonde hair", refill: "Refills" }, COL = "red pink nude brown black white blue green purple orange coral peach yellow gold silver grey burgundy bronze clear glitter".split(" "), show = /^(nails|makeup)$/.test(F.kind(id).g) || id === "hair-colour";
    var l = A.map(function (a, i) { return [a, c[i < 26 ? String.fromCharCode(97 + i) : String.fromCharCode(65 + i - 26)] || 0]; }).filter(function (a) { return a[0] === f.att || a[1] > 2 && (show || COL.indexOf(a[0]) < 0) && !(a[0] === "blonde" && !/shampoo|conditioner|hair/.test(id)) && !(a[0] === "curly" && !/shampoo|conditioner|hair|leave|curl/.test(id)) && !(a[0] === "curly" && id === "curl") && !(a[0] === "kids" && /baby|nappy/.test(id)); }).sort(function (a, b) { return (b[0] === f.att) - (a[0] === f.att) || b[1] - a[1]; }).slice(0, 9);
    h += l.map(function (a) { return on("att", a[0], esc(lb[a[0]] || a[0].charAt(0).toUpperCase() + a[0].slice(1))); }).join("");
    return h + "</div>";
  }

  function none(r) {
    root.className = "fd at-none"; hi.hidden = true; sug.hidden = true; now.id = "";
    var o = r.out && D.out[r.out], g = r.out === "food" ? '<a class="fd-btn" href="/ingredient-check.html">Check a label</a>' : "";
    out.innerHTML = '<div class="fd-none"><h1 tabindex="-1">' + (o ? "Not one of mine." : "I don&rsquo;t know that one.") + "</h1><p>" + (o ? esc(o) : "Try the kind of thing it is, like shampoo or oven cleaner. If it&rsquo;s a brand, I can look it up.") + "</p>" + (o ? g : '<a class="fd-btn" href="/brand-check.html?q=' + encodeURIComponent(r.q || "") + '">Look up &ldquo;' + esc(String(r.q || "").slice(0, 30)) + "&rdquo;</a>") + '</div><div class="fd-shelves">' + D.groups.map(function (x) { return '<a class="fd-sh" href="?in=' + x[0] + '" data-in="' + x[0] + '" style="' + col(x[0]) + '"><b>' + esc(x[1]) + "</b>" + pic(x[0], "fd-pic") + "</a>"; }).join("") + "</div>";
    top();
  }

  /* ---------- typing ---------- */
  function run(q, push) {
    q = String(q || "").trim(); inp.value = q; clr.hidden = !q;
    if (!q) { if (push) url("", true); return shelves(); }
    if (push) url("?q=" + encodeURIComponent(q), true);
    return F.words().catch(function () {}).then(function () { var r = F.understand(q); return r.kinds.length ? show(r.kinds[0], { f: { att: r.att, text: r.text }, r: r }) : none(r); });
  }
  function hints() {
    var q = inp.value.trim(); clr.hidden = !q && document.activeElement !== inp; if (!q || !D) { sug.hidden = true; root.classList.remove("typing"); return; }
    var l = F.suggest(q, 7).filter(function (x) { return has(x.kind); });
    root.classList.add("typing"); sug.hidden = false;
    sug.innerHTML = l.map(function (x) { var t = F.kind(x.kind); return '<button type="button" class="fd-s" data-k="' + x.kind + '"><i style="background:' + C[t.g][0] + '">' + pic(t.g, "") + "</i><b>" + esc(t.label) + (x.as ? "<small>" + esc(x.as) + "</small>" : "") + "</b><span>" + n(x.kind) + "</span></button>"; }).join("") +
      '<button type="button" class="fd-s find" data-find>' + ic("search", 20) + "<b>Find &ldquo;" + esc(q.slice(0, 40)) + "&rdquo;</b></button>";
  }
  function pick(id) { var l = F.kind(id).label; inp.value = l; clr.hidden = false; inp.blur(); root.classList.remove("typing"); url("?q=" + encodeURIComponent(l), true); show(id, { f: {} }); }

  form.addEventListener("submit", function (e) { e.preventDefault(); inp.blur(); root.classList.remove("typing"); if (D) run(inp.value, true); });
  inp.addEventListener("input", function () { F.words().then(hints).catch(hints); hints(); });
  inp.addEventListener("focus", function () { F.words().catch(function () {}); if (inp.value && root.className.indexOf("at-home") > -1) hints(); });
  clr.addEventListener("click", function () { inp.value = ""; clr.hidden = true; sug.hidden = true; root.classList.remove("typing"); if (root.className.indexOf("at-home") < 0) { url("", true); shelves(); top(); } inp.focus(); });
  root.addEventListener("click", function (e) {
    var x, q = function (s) { return (x = e.target.closest(s)); };
    if (q("[data-find]")) { inp.blur(); root.classList.remove("typing"); return run(inp.value, true); }
    if (e.metaKey || e.ctrlKey) return;
    if (q("[data-in]")) { e.preventDefault(); url("?in=" + x.dataset.in, true); inp.value = ""; clr.hidden = true; shelf(x.dataset.in); return top(); }
    if (q("[data-k]")) { e.preventDefault(); return pick(x.dataset.k); }
    if (q("[data-also]")) return show(x.dataset.also, { f: {}, r: now.r });
    if (q("[data-f]")) { var f = {}, k = x.dataset.f, v = x.dataset.v; ["att", "text", "uk", "band"].forEach(function (y) { if (now.f[y]) f[y] = now.f[y]; }); if (k === "uk" || k === "band") v = 1; if (f[k] === v) delete f[k]; else f[k] = v; return show(now.id, { f: f, r: now.r && now.r.brand ? { brand: now.r.brand, fam: now.r.fam, kinds: now.r.kinds, q: now.r.q } : now.r && { kinds: now.r.kinds, q: now.r.q }, keep: true }); }
    if (q("[data-more]")) { var ul = x.nextElementSibling, s = ul.dataset.rest, it = LIST.filter(function (y) { return y.b.slug === s; })[0]; ul.innerHTML = it.items.slice(3).map(function (i) { var h = it.host && i[1] ? "https://" + it.host + "/products/" + encodeURIComponent(i[1]) : ""; return "<li>" + (h ? '<a href="' + esc(h) + '" target="_blank" rel="noopener nofollow"><span>' + esc(i[0]) + "</span>" + ic("out", 17) + "</a>" : "<span>" + esc(i[0]) + "</span>") + "</li>"; }).join(""); ul.hidden = false; x.remove(); return; }
    if (q("[data-all]")) { var g = x.dataset.all, box = out.querySelector('[data-g="' + g + '"]'), first = kind(now.r) && LIST[0] && LIST[0].b.slug === now.r.brand.slug ? LIST[0] : null; box.innerHTML = LIST.filter(function (y) { return y.v === g && y !== first; }).map(function (y) { return card(y, now.id); }).join(""); x.remove(); }
  });
  function start() { var u = new URLSearchParams(location.search), q = u.get("q"), i = u.get("in"); root.classList.remove("typing"); if (q) return run(q, false); inp.value = ""; clr.hidden = true; if (i) shelf(i); else shelves(); top(); }
  window.addEventListener("popstate", function () { if (D) start(); });
  F.load().then(function () { D = F.data(); start(); }).catch(function () { out.innerHTML = '<p class="fd-note">This didn&rsquo;t load. Check your connection and try again.</p>'; });
})();
