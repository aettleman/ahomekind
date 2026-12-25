/* Kind Five, the daily puzzle (daily.html). Everyone gets the same five well-known brands each day (data/daily.json,
   built by scripts/build-daily.js) and guesses: certified cruelty-free, or not? The answer is the brand list's own
   (data/brands-lite.json): certified means tier good, check or warn. The words on the reveal come from
   js/verdict.js, the same as every brand page. Progress and streaks stay in this browser only. */
(function () {
  var V = window.AHKVerdict;
  var KEY = "ahk-kind-five-v1";
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function dayNumber(start) {
    var p = start.split("-"), s = new Date(+p[0], +p[1] - 1, +p[2]);
    return Math.round((midnight(new Date()) - midnight(s)) / 864e5) + 1;
  }
  var CAT = { skincare: "Skincare", "makeup-beauty": "Make-up", "body-shower": "Body and shower", "household-cleaning": "Cleaning",
    haircare: "Hair", laundry: "Laundry", hygiene: "Toiletries", dental: "Teeth", "paper-hygiene": "Paper and tissues",
    "period-menstrual": "Period products", "food-kitchen": "Kitchen" };
  function certified(b) { return b.tier === "good" || b.tier === "check" || b.tier === "warn"; }
  function certOf(b) { var c = b.certs || {}, o = []; if (c.lb) o.push("Leaping Bunny"); if (c.peta) o.push("PETA"); if (c.vs) o.push("The Vegan Society"); return o.join(", "); }

  var N = 0, BR = [], st = {}, today = null, i = 0;

  function init() {
    function j(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
    Promise.all([j("/data/daily.json"), j("/data/brands-lite.json")]).then(function (a) {
      var D = a[0], by = {};
      (a[1].brands || a[1]).forEach(function (b) { if (b.slug) by[b.slug] = b; });
      N = Math.max(1, Math.min(dayNumber(D.start), D.days.length));
      BR = (D.days[N - 1] || []).map(function (s) { return by[s]; }).filter(function (b) { return b && b.tier && b.tier !== "unverified"; });
      st = load(); st.stats = st.stats || { played: 0, streak: 0, best: 0, last: 0 };
      today = st.day === N ? st : null;
      if (!today) { st.day = N; st.picks = []; st.done = false; save(st); }
      $("kfNum").textContent = "#" + N;
      i = st.picks.length;
      if (st.done || i >= BR.length) finish(true); else show();
    }).catch(function () {
      $("kfPlay").innerHTML = '<p class="kf-err">Today\u2019s Kind Five didn\u2019t load. Check your connection and refresh the page.</p>';
    });
  }

  function dots() {
    $("kfDots").innerHTML = BR.map(function (b, k) {
      var c = k < st.picks.length ? (st.picks[k] === certified(b) ? " ok" : " no") : (k === i ? " now" : "");
      return '<span class="kf-dot' + c + '"></span>';
    }).join("");
  }

  function show() {
    var b = BR[i]; dots();
    var cats = (b.category || []).map(function (c) { return CAT[c]; }).filter(Boolean).slice(0, 2);
    $("kfPlay").innerHTML =
      '<div class="kf-card" id="kfCard">' +
        '<span class="kf-of">' + (i + 1) + ' of ' + BR.length + '</span>' +
        '<h2 class="kf-name">' + esc(b.name) + '</h2>' +
        (cats.length ? '<p class="kf-cat">' + esc(cats.join(" \u00b7 ")) + '</p>' : '') +
        '<p class="kf-q">Certified cruelty-free?</p>' +
        '<div class="kf-btns">' +
          '<button type="button" class="kf-btn yes" data-a="1">Certified</button>' +
          '<button type="button" class="kf-btn no" data-a="0">Not certified</button>' +
        '</div>' +
      '</div>';
    Array.prototype.forEach.call(document.querySelectorAll(".kf-btn"), function (x) {
      x.addEventListener("click", function () { answer(x.getAttribute("data-a") === "1"); });
    });
    var f = document.querySelector(".kf-btn"); if (f && i > 0) f.focus({ preventScroll: true });
  }

  function answer(said) {
    var b = BR[i], yes = certified(b), right = said === yes;
    st.picks.push(said); save(st); dots();
    var cert = certOf(b), owner = b.tier === "warn" && b.parentCompany;
    var why = yes
      ? (cert ? "Certified by " + esc(cert) + "." : "") + (owner ? " Owned by " + esc(b.parentCompany) + "." : "")
      : (b.parentCompany ? "Owned by " + esc(b.parentCompany) + "." : "");
    $("kfCard").className = "kf-card shown " + (yes ? "is-yes" : "is-no");
    $("kfCard").innerHTML =
      '<span class="kf-stamp" aria-hidden="true">' + (yes ? "Certified" : "Not certified") + '</span>' +
      '<span class="kf-of">' + (i + 1) + ' of ' + BR.length + '</span>' +
      '<h2 class="kf-name">' + esc(b.name) + '</h2>' +
      '<p class="kf-res ' + (right ? "ok" : "no") + '">' + (right ? "You got it." : "Not this time.") + ' <span>You said ' + (said ? "certified" : "not certified") + '.</span></p>' +
      '<p class="kf-head">' + esc(V.headline(b)) + '</p>' +
      (why ? '<p class="kf-why">' + why + '</p>' : '') +
      '<div class="kf-after">' +
        '<a class="kf-link" href="/brands/' + encodeURIComponent(b.slug) + '/">' + (yes ? "See " + esc(b.name) : "See kinder swaps for " + esc(b.name)) + ' &rarr;</a>' +
        '<button type="button" class="kf-next" id="kfNext">' + (i + 1 < BR.length ? "Next brand" : "See my score") + '</button>' +
      '</div>';
    $("kfNext").addEventListener("click", function () { i++; if (i < BR.length) show(); else finish(false); });
    $("kfNext").focus({ preventScroll: true });
  }

  function grid(sq) {
    return BR.map(function (b, k) { var ok = st.picks[k] === certified(b); return sq ? (ok ? "\uD83D\uDFE9" : "\uD83D\uDFE5") : '<span class="kf-tile ' + (ok ? "ok" : "no") + '"></span>'; }).join("");
  }
  function score() { return BR.reduce(function (n, b, k) { return n + (st.picks[k] === certified(b) ? 1 : 0); }, 0); }

  function finish(again) {
    var s = score(), S = st.stats;
    if (!st.done) {
      st.done = true;
      S.streak = S.last === N - 1 ? S.streak + 1 : 1; S.last = N; S.played++; S.best = Math.max(S.best, S.streak);
      save(st);
      try { if (window.posthog && window.posthog.capture) window.posthog.capture("kind five finished", { day: N, score: s }); } catch (e) {}
    }
    dots();
    var LINE = ["Tricky one today.", "A start. These are hard.", "Not bad at all.", "Nicely done.", "So close to perfect.", "Perfect. You know your stuff."];
    var pct = Math.round(s / BR.length * 5);
    $("kfPlay").innerHTML =
      '<div class="kf-end">' +
        '<p class="kf-score"><b>' + s + '</b>/' + BR.length + '</p>' +
        '<p class="kf-hand">' + LINE[pct] + '</p>' +
        '<div class="kf-grid" aria-label="' + s + ' right out of ' + BR.length + '">' + grid(false) + '</div>' +
        '<button type="button" class="kf-share" id="kfShare">Share my score</button>' +
        '<p class="kf-toast" id="kfToast" role="status"></p>' +
        '<dl class="kf-stats"><div><dt>Played</dt><dd>' + S.played + '</dd></div><div><dt>Streak</dt><dd>' + S.streak + '</dd></div><div><dt>Best streak</dt><dd>' + S.best + '</dd></div></dl>' +
        '<p class="kf-next-in">Next Kind Five in <b id="kfClock"></b></p>' +
      '</div>' +
      '<h2 class="kf-h2">Today\u2019s five</h2>' +
      '<ul class="kf-recap">' + BR.map(function (b, k) {
        var yes = certified(b), ok = st.picks[k] === yes;
        return '<li><span class="kf-tile ' + (ok ? "ok" : "no") + '"></span><a href="/brands/' + encodeURIComponent(b.slug) + '/">' + esc(b.name) + '</a><span class="kf-ans ' + (yes ? "y" : "n") + '">' + (yes ? "certified" : "not certified") + '</span></li>';
      }).join("") + '</ul>' +
      '<div class="kf-cta"><a href="/scan.html">Check what&rsquo;s in your bathroom &rarr;</a><a href="/find.html">Find a certified swap &rarr;</a></div>';
    $("kfShare").addEventListener("click", share);
    tick(); setInterval(tick, 1000);
    if (!again) $("kfShare").focus({ preventScroll: true });
  }

  function tick() {
    var el = $("kfClock"); if (!el) return;
    var now = new Date(), t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now;
    if (t < 1000) { location.reload(); return; }
    var h = Math.floor(t / 36e5), m = Math.floor(t / 6e4) % 60, s = Math.floor(t / 1e3) % 60;
    el.textContent = h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function share() {
    var text = "Kind Five #" + N + "  " + score() + "/" + BR.length + "\n" + grid(true) + "\nCertified cruelty-free or not? ahomekind.com/daily";
    function toast(m) { var t = $("kfToast"); t.textContent = m; }
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast("Copied. Paste it anywhere."); }, function () { toast(text); });
    else toast(text);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
