/* a home kind: one scanner for everything. Two questions at the top (16 Dec, Ash): "Cruelty-free?" reads the
   brand on the front of the pack, "Vegan?" reads the ingredients. Barcode and typing sit either side of the shutter.
   AHKScanner.open({ mode, modes, onBarcode, onLabel, onLabels, onText, onClose, matchFront, onFront, frontFirst, hint })
   - modes: the ways this page can handle itself. Any other tab goes to the page that can:
     products and barcodes to scan.html, ingredients (photos, typed or spoken) to ingredient-check.html.
   - Product (the main way in): snap the front of the pack and I tell you if it's cruelty-free and vegan.
     The words are read on the phone (js/front-read.js), and the page's matchFront decides the brand:
     "sure" answers straight away, "ask" shows "Is it one of these?", "none" asks for another go.
     While the camera is open it also reads live, and still picks up a barcode if one is in view.
   - Barcode: the barcode on its own.
   - Label: snap, turn the bottle, snap again (up to six photos), or film it turning with on-screen
     guidance. The photos go to onLabels (all of them) or onLabel (the first).
   - Nothing is uploaded or kept: pictures are read on the device, and spoken words are turned into
     text by the phone's or browser's own speech-to-text. */
(function () {
  if (window.AHKScanner) return;
  var TOP_URL = "https://ahomekind-scan-counter.ettlemanash.workers.dev/top";   // "Most checked this week": totals only, never who
  var GO = { front: "/scan.html?scanner=front", barcode: "/scan.html?scanner=barcode",
             label: "/ingredient-check.html?scanner=label", type: "/ingredient-check.html?scanner=type" };
  var CAMERA = { front: 1, barcode: 1, label: 1 };
  var MAX_SHOTS = 6, FILM_MS = 9000;
  var SV = 'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var ICON = {
    close: '<svg ' + SV + ' stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    torch: '<svg ' + SV + ' stroke-width="1.9"><path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z"/></svg>',
    rabbit: '<svg ' + SV + ' stroke-width="1.9"><path d="M9.2 10.4V5.2a1.7 1.7 0 0 1 3.4 0v4.6M12.6 9.8V4.6a1.7 1.7 0 0 1 3.4 0v5.8"/><circle cx="12.6" cy="15" r="5.2"/><path d="M11 14.6h.01M14.2 14.6h.01"/></svg>',
    leaf: '<svg ' + SV + ' stroke-width="1.9"><path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l8-8"/></svg>',
    bunny: '<svg width="26" height="26" viewBox="18 28 62 62" fill="currentColor" aria-hidden="true"><path d="M54.6 50.5C51.3 43.5 49.9 36 51.4 31.6c1.4-2.2 4.3-.4 5.6 3.4 1.5 4.4 1.9 10 1.4 15.2Z"/><path d="M58.2 49.4c.9-6.5 3-12.6 5.6-15.4 1.8-1.7 3.6.3 3.1 3.5-.7 4.4-3.3 9.2-6.2 13.2Z"/><path d="M33.5 88c-1.6-10.8 2.4-20.2 10.6-24.6 3.8-2 6.6-2.9 8.1-5.6.3-2.6 1-5.3 2.4-7.3 1.2-.9 2.7-1.2 4.2-1.3 4-.8 7.6 1.6 8.7 5.2.5 1.6-.2 2.6-1.2 3.4-1.5 1.1-3.6 1.6-5.2 2.8-1.4 1.1-1.8 2.9-1.2 5.2 1 3.8 2.9 7.9.8 12.4-.8 1.8-2.3 3.1-2.1 5.2.2 1.6 1.4 3 1.3 4.4Z"/><circle cx="34.2" cy="83.2" r="4.1"/></svg>',
    keys: '<svg ' + SV + ' stroke-width="1.9"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>',
    film: '<svg ' + SV + ' stroke-width="2"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
    barcode: '<svg ' + SV + ' stroke-width="1.9"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M13.5 8v8M17 8v8"/></svg>',
    photo: '<svg ' + SV + ' stroke-width="1.9"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 15.5l-5-5L5.5 19.5"/></svg>',
    find: '<svg ' + SV + ' stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    mic: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>'
  };
  var o = {}, root = null, mode = "front", stream = null, timer = null, tries = 0, done = false;
  var detector = null, zx = null, rec = null, listening = false, torchOn = false, lastFocus = null;
  var shots = [], film = null, live = null, panel = "ask", picks = null, openedAt = 0, side = "cf", topP = null;

  function q(s) { return root.querySelector(s); }
  function inApp() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  function can(m) { return (o.modes || []).indexOf(m) !== -1; }
  function readsFronts() { return typeof o.matchFront === "function" && typeof o.onFront === "function" && !!window.AHKFront; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sideBtn(act, icon, text) { return '<button type="button" class="ahk-scn-side" data-act="' + act + '"><i>' + icon + '</i>' + text + '</button>'; }

  function build() {
    root = document.createElement("div");
    root.className = "ahk-scn";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Scanner");
    root.tabIndex = -1;
    root.innerHTML =
      '<video class="ahk-scn-video" playsinline muted autoplay></video>' +
      '<div class="ahk-scn-shade"></div>' +
      '<div class="ahk-scn-flash" aria-hidden="true"></div>' +
      '<div class="ahk-scn-top">' +
        '<button type="button" class="ahk-scn-round" data-act="close" aria-label="Close the scanner">' + ICON.close + '</button>' +
        '<p class="ahk-scn-mark">a home kind<span>.</span></p>' +
        '<button type="button" class="ahk-scn-round" data-act="torch" aria-label="Torch" aria-pressed="false" hidden>' + ICON.torch + '</button>' +
      '</div>' +
      '<p class="ahk-scn-toast" role="status" hidden></p>' +
      '<div class="ahk-scn-view"><div class="ahk-scn-frame"><i></i><i></i><i></i><i></i><span class="ahk-scn-line"></span>' +
        '<b class="ahk-scn-tick t"></b><b class="ahk-scn-tick b"></b><b class="ahk-scn-tick l"></b><b class="ahk-scn-tick r"></b>' +
        '<svg class="ahk-scn-turn" viewBox="0 0 300 46" aria-hidden="true"><path d="M268 12 C 230 40, 70 40, 32 12" fill="none" stroke="#E8804C" stroke-width="3.5" stroke-linecap="round"/><path d="M32 12 l2 13 M32 12 l12 4" fill="none" stroke="#E8804C" stroke-width="3.5" stroke-linecap="round"/></svg>' +
        '</div><p class="ahk-scn-pill" aria-live="polite"></p></div>' +
      '<div class="ahk-scn-cam" hidden><p class="ahk-scn-cam-msg"></p>' +
        '<button type="button" data-act="camera">Turn on the camera</button>' +
        '<button type="button" class="alt" data-act="native" hidden>Use the phone’s scanner</button>' +
        '<label class="alt ahk-scn-up" data-up="front">Choose a photo<input type="file" accept="image/*" class="visually-hidden-scn" data-act="front-file" aria-label="Choose a photo of the product"></label>' +
        '<label class="alt ahk-scn-up" data-up="label">Choose photos<input type="file" accept="image/*" multiple class="visually-hidden-scn" data-act="file" aria-label="Choose photos of the ingredients"></label></div>' +
      '<section class="ahk-scn-panel" aria-label="How to check">' +
        '<span class="ahk-scn-grab" aria-hidden="true"></span>' +
        '<div class="ahk-scn-tabs" role="group" aria-label="What do you want to know?">' +
          '<button type="button" class="ahk-scn-tab" data-mode="front" aria-pressed="false">' + ICON.bunny + '<span><b>Cruelty-free?</b><small>reads the brand</small></span></button>' +
          '<button type="button" class="ahk-scn-tab" data-mode="label" aria-pressed="false">' + ICON.leaf + '<span><b>Vegan?</b><small>reads the ingredients</small></span></button>' +
        '</div>' +
        '<div class="ahk-scn-body" data-for="front">' +
          '<div class="ahk-scn-ask"><p class="ahk-scn-h" id="ahkFrontH"></p>' +
          '<div class="ahk-scn-shotrow ahk-scn-snaprow">' + sideBtn("to-barcode", ICON.barcode, "Barcode") +
          '<button type="button" class="ahk-scn-shutter" data-act="front-snap" aria-label="Take a photo of the product"><span></span></button>' +
          sideBtn("type-brand", ICON.find, "Type a brand") + '</div>' +
          '<div class="ahk-scn-top5" hidden><p class="ahk-scn-top5-k">Most checked this week</p><div class="ahk-scn-top5-c"></div></div></div>' +
          '<div class="ahk-scn-pick" hidden><p class="ahk-scn-h" id="ahkPickH">Is it one of these?</p>' +
          '<p class="ahk-scn-sub" id="ahkPickSub"></p><div class="ahk-scn-picks"></div>' +
          '<form class="ahk-scn-typeb" data-form="typeb"><label for="ahkTypeB" class="visually-hidden-scn">Type the brand</label>' +
          '<input id="ahkTypeB" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Or type the brand"><button type="submit">Check</button></form><div class="ahk-scn-sugg" aria-live="polite"></div>' +
          '<div class="ahk-scn-more"><button type="button" class="ahk-scn-link" data-act="pick-none" id="ahkPickNone">None of these</button>' +
          '<button type="button" class="ahk-scn-link" data-act="to-barcode">' + ICON.barcode + 'Scan the barcode</button></div></div></div>' +
        '<div class="ahk-scn-body" data-for="barcode"><p class="ahk-scn-h">Point at the barcode</p></div>' +
        '<div class="ahk-scn-body" data-for="label"><p class="ahk-scn-h"></p>' +
          '<div class="ahk-scn-shotrow"><div class="ahk-scn-lside">' + sideBtn("to-barcode", ICON.barcode, "Barcode") + '<div class="ahk-scn-thumbs" aria-live="polite"></div></div>' +
          '<button type="button" class="ahk-scn-shutter" data-act="snap" aria-label="Take a photo of the ingredients"><span></span></button>' +
          '<div class="ahk-scn-donebox">' + sideBtn("to-type", ICON.keys, "Type them") + '<button type="button" class="ahk-scn-done" data-act="done" hidden>Check<b>0</b></button></div></div>' +
          '<button type="button" class="ahk-scn-pillbtn" data-act="film">' + ICON.film + 'Round bottle? Film it turning</button></div>' +
        '<div class="ahk-scn-body" data-for="type"><label class="ahk-scn-h" id="ahkScnTypeH" for="ahkScnType">Type or speak them</label>' +
          '<textarea id="ahkScnType" class="ahk-scn-text" rows="6" placeholder="e.g. aqua, glycerin, beeswax, or the barcode number" autocomplete="off" autocapitalize="none" spellcheck="false"></textarea>' +
          '<p class="ahk-scn-note" id="ahkScnSpeakNote" hidden>Say “comma” between ingredients. Nothing is recorded or kept.</p>' +
          '<div class="ahk-scn-row"><button type="button" class="ahk-scn-mic" data-act="listen" aria-pressed="false" aria-label="Speak them" hidden>' + ICON.mic + '</button>' +
          '<button type="button" class="ahk-scn-go" data-act="check" data-src="type">Check</button></div></div>' +
        '<a class="ahk-scn-search" href="/brand-check.html">' + ICON.search + 'Know the brand? Search it instead</a>' +
      '</section>';
    document.body.appendChild(root);
    root.addEventListener("click", onClick);
    root.addEventListener("submit", function (e) {
      if (!e.target || e.target.getAttribute("data-form") !== "typeb") return;
      e.preventDefault();
      var inp = q("#ahkTypeB"), v = (inp.value || "").trim();
      if (!v) { inp.focus(); return; }
      typedBrand(v);
    });
    q('[data-act="file"]').addEventListener("change", onFile);
    q('[data-act="front-file"]').addEventListener("change", onFrontFile);
    q("#ahkTypeB").addEventListener("input", function () {
      var v = this.value || "", list = typeof o.suggestBrands === "function" ? o.suggestBrands(v) : [];
      q(".ahk-scn-sugg").innerHTML = list.map(function (n) { return '<button type="button" class="ahk-scn-suggb" data-sugg="' + esc(n) + '">' + esc(n) + '</button>'; }).join("");
    });
    q(".ahk-scn-search").addEventListener("click", function () { stopAll(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("open")) close();
    });
    document.addEventListener("visibilitychange", function () {
      if (!root.classList.contains("open")) return;
      if (document.hidden) { stopFilm(false); stopCamera(); }
      else if (CAMERA[mode]) startCamera();
    });
    window.addEventListener("pagehide", stopAll);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(q(".ahk-scn-panel"));
    window.addEventListener("resize", measure);
  }
  function measure() {
    if (!root) return;
    var pr = q(".ahk-scn-panel").getBoundingClientRect(), h = pr.height;
    if (!h) return;
    if (!root.classList.contains("tall")) root.style.setProperty("--ahk-scn-ph", Math.round(h) + "px");
    // Product: the frame is as tall as the room between the top buttons and the panel allows (leaving space
    // for the hint under it), and always taller than it is wide, so a whole bottle or box fits standing up
    var tb = Math.round(q(".ahk-scn-top").getBoundingClientRect().bottom), avail = Math.round(pr.top) - tb - 70;
    var fh = Math.max(180, Math.min(470, avail)), fw = Math.round(Math.min((window.innerWidth || 390) * 0.72, 300, Math.max(150, fh * 0.74)));
    root.style.setProperty("--ahk-scn-tb", tb + "px");
    root.style.setProperty("--ahk-scn-fh", fh + "px");
    root.style.setProperty("--ahk-scn-fw", fw + "px");
  }

  function onClick(e) {
    var sg = e.target.closest("[data-sugg]");
    if (sg && root.contains(sg)) { typedBrand(sg.getAttribute("data-sugg")); return; }
    var t = e.target.closest("[data-act],[data-mode],[data-pick]");
    if (!t || !root.contains(t)) return;
    if (t.classList.contains("ahk-scn-tab")) { setMode(t.getAttribute("data-mode"), true); return; }
    if (t.hasAttribute("data-pick")) { choosePick(+t.getAttribute("data-pick")); return; }
    var a = t.getAttribute("data-act");
    if (a === "close") close();
    else if (a === "torch") toggleTorch();
    else if (a === "camera") startCamera(true);
    else if (a === "native") { close(); if (typeof window.startScan === "function") window.startScan(); }
    else if (a === "snap") { if (film) stopFilm(true); else snap(); }
    else if (a === "done") finishLabel();
    else if (a === "film") startFilm();
    else if (a === "front-snap") snapFront();
    else if (a === "front-search") stopAll();
    else if (a === "pick-none") { if (picks && picks.typed) missing(picks.typed); else showPanel("ask", true); }
    else if (a === "to-barcode") { if (can("barcode")) { o.frontFirst = false; setMode("barcode", true); } else { stopAll(); location.href = GO.barcode + (side === "vegan" ? "&ask=vegan" : ""); } }
    else if (a === "to-type") setMode("type", true);
    else if (a === "type-brand") showTypeBrand();
    else if (a === "check") check(t.getAttribute("data-src"));
    else if (a === "listen") toggleListen();
  }

  function toast(text) {
    var el = q(".ahk-scn-toast");
    el.textContent = text; el.hidden = !text;
    clearTimeout(toast.t);
    if (text) toast.t = setTimeout(function () { el.hidden = true; }, 4600);
  }
  function pill(text) { var p = q(".ahk-scn-pill"); if (p.textContent !== text) p.textContent = text; }
  function basePill() {
    if (mode === "front") return o.hint || "Point at the brand. It scans by itself.";
    if (mode === "barcode") return "Looking for a barcode";
    if (mode === "label") return shots.length ? "Turn it a little, then snap again" : "Point at the ingredients list";
    return "";
  }
  function buzz(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms || 40); } catch (x) {} } }
  function flash() { var f = q(".ahk-scn-flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); }

  /* ---------- modes ---------- */
  function setMode(m, user) {
    if (m === "speak") m = "type";
    if (!GO[m]) m = "front";
    if (user && m === mode) return;
    if (!can(m)) { stopAll(); location.href = GO[m]; return; }
    if (listening) stopListen();
    if (film) stopFilm(false);
    mode = m;
    if (m === "label" || m === "type") side = "vegan"; else if (m === "front") side = "cf"; else if (!o.ask) side = "cf";
    root.setAttribute("data-mode", m);
    root.setAttribute("data-side", side);
    root.classList.toggle("tall", m === "type");
    [].forEach.call(root.querySelectorAll(".ahk-scn-tab"), function (b) {
      b.setAttribute("aria-pressed", (b.getAttribute("data-mode") === "label") === (side === "vegan") ? "true" : "false");
    });
    q("#ahkFrontH").textContent = o.frontFirst ? "Show me the front" : "";
    if (m === "front") loadTop();
    showPanel("ask");
    pill(basePill());
    if (CAMERA[m]) { startCamera(); if (m === "front" || m === "barcode") startDecoding(); else stopDecoding(); }
    else {
      stopCamera();
      camMessage("");
      q('[data-act="listen"]').hidden = !canSpeak();
    }
    measure();
  }

  /* ---------- camera ---------- */
  function camMessage(text, retry, native) {
    var box = q(".ahk-scn-cam");
    root.classList.toggle("nocam", !!text);
    box.hidden = !text;
    q(".ahk-scn-cam-msg").textContent = text || "";
    q('[data-act="camera"]').hidden = !retry;
    q('[data-act="native"]').hidden = !(native && inApp() && window.AHKNative && typeof window.startScan === "function");
  }
  function startCamera(fromTap) {
    if (stream || !CAMERA[mode]) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camMessage("This browser can’t use the camera. You can choose a photo, or type or speak the ingredients instead.", false, true);
      return;
    }
    camMessage("");
    var want = { video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };
    navigator.mediaDevices.getUserMedia(want).then(function (s) {
      if (!root.classList.contains("open") || !CAMERA[mode]) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      var v = q(".ahk-scn-video");
      v.srcObject = s;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      var track = s.getVideoTracks()[0], caps = {};
      try { caps = track.getCapabilities ? track.getCapabilities() : {}; } catch (x) {}
      q('[data-act="torch"]').hidden = !caps.torch;
      if (mode === "front" || mode === "barcode") startDecoding();
    }).catch(function (err) {
      var n = err && err.name;
      if (n === "NotAllowedError" || n === "SecurityError") camMessage("Camera access is off. Allow it for this site, then try again. Or choose a photo below.", true, true);
      else if (n === "NotFoundError" || n === "OverconstrainedError") camMessage("I couldn’t find a camera on this device. Choose a photo below, or type instead.", false, true);
      else camMessage("The camera didn’t start. Try again, or choose a photo below.", true, true);
    });
  }
  function stopCamera() {
    stopDecoding();
    if (stream) { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (x) {} }); stream = null; }
    var v = root && q(".ahk-scn-video"); if (v) v.srcObject = null;
    torchOn = false;
    if (root) q('[data-act="torch"]').setAttribute("aria-pressed", "false");
  }
  function torchAvailable() { return root && !q('[data-act="torch"]').hidden; }
  function toggleTorch() {
    if (!stream) return;
    var track = stream.getVideoTracks()[0];
    torchOn = !torchOn;
    track.applyConstraints({ advanced: [{ torch: torchOn }] }).then(function () {
      q('[data-act="torch"]').setAttribute("aria-pressed", torchOn ? "true" : "false");
    }).catch(function () { torchOn = false; toast("This phone won’t let me switch the torch on from here."); });
  }
  /* A still picture of the whole camera view, at most `max` pixels on its longest side */
  function still(max) {
    var v = q(".ahk-scn-video"), w = v.videoWidth, h = v.videoHeight;
    if (!stream || !w || !h) return null;
    var s = Math.min(1, (max || 2000) / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    return c;
  }
  /* Only what's inside the frame on screen (plus a little around it), so the rest of the room is ignored.
     The video fills the screen and is cropped to fit, so the frame is mapped back onto the camera picture. */
  function frameCrop(max) {
    var v = q(".ahk-scn-video"), vw = v.videoWidth, vh = v.videoHeight;
    if (!stream || !vw || !vh) return null;
    var vr = v.getBoundingClientRect(), fr = q(".ahk-scn-frame").getBoundingClientRect();
    if (fr.width < 20 || fr.height < 20) return still(max);
    var sc = Math.max(vr.width / vw, vr.height / vh), ox = vr.left + (vr.width - vw * sc) / 2, oy = vr.top + (vr.height - vh * sc) / 2;
    var pad = 0.05, sw = fr.width / sc * (1 + 2 * pad), sh = fr.height / sc * (1 + 2 * pad);
    var sx = Math.max(0, (fr.left - ox) / sc - fr.width / sc * pad), sy = Math.max(0, (fr.top - oy) / sc - fr.height / sc * pad);
    sw = Math.min(vw - sx, sw); sh = Math.min(vh - sy, sh);
    if (sw < 20 || sh < 20) return still(max);
    var s = Math.min(1, (max || 1600) / Math.max(sw, sh)), c = document.createElement("canvas");
    c.width = Math.round(sw * s); c.height = Math.round(sh * s);
    c.getContext("2d").drawImage(v, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }
  /* How light and how sharp the middle of the picture is, from a small grey copy */
  var mcv = null;
  function measureFrame() {
    var v = q(".ahk-scn-video"), w = v.videoWidth, h = v.videoHeight;
    if (!w || !h) return null;
    var W = 160, H = 120;
    mcv = mcv || document.createElement("canvas"); mcv.width = W; mcv.height = H;
    var ctx = mcv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(v, w * 0.15, h * 0.15, w * 0.7, h * 0.7, 0, 0, W, H);
    var d = ctx.getImageData(0, 0, W, H).data, g = new Float32Array(W * H), sum = 0, i;
    for (i = 0; i < W * H; i++) { g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114; sum += g[i]; }
    var mean = sum / (W * H), lap = 0, n = 0;
    for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) {
      var k = y * W + x, L = g[k - 1] + g[k + 1] + g[k - W] + g[k + W] - 4 * g[k];
      lap += L * L; n++;
    }
    return { light: mean, sharp: lap / n };
  }

  /* ---------- barcodes (and, on Product, reading the front as well) ---------- */
  var FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];
  function startDecoding() {
    if (timer || !(mode === "front" || mode === "barcode")) return;
    done = false; tries = 0; openedAt = Date.now();
    readers();
    timer = setInterval(tick, 260);
  }
  function readers() {
    if (!detector && window.BarcodeDetector) {
      try { detector = new window.BarcodeDetector({ formats: FORMATS }); } catch (x) { detector = null; }
    }
    if (!zx && window.ZXing && ZXing.MultiFormatReader) {
      zx = new ZXing.MultiFormatReader();
      var hints = new Map(), F = ZXing.BarcodeFormat;
      hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.ITF]);
      hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
      zx.setHints(hints);
    }
  }
  /* ---------- a photo of the barcode ----------
     Someone who photographs the barcode instead of the front still gets their answer (Ash, 25 Dec): the photo is
     checked for a barcode first, then for the numbers printed under one. */
  function barcodeDigits(d) {   // 8, 12 or 13 digits whose last one checks out
    if (!/^(\d{8}|\d{12}|\d{13})$/.test(d)) return false;
    for (var i = d.length - 2, s = 0, w = 3; i >= 0; i--, w = 4 - w) s += +d.charAt(i) * w;
    return (10 - s % 10) % 10 === +d.charAt(d.length - 1);
  }
  function codeIn(c) {
    readers();
    var first = detector ? detector.detect(c).then(function (r) { return r && r.length ? String(r[0].rawValue || "") : ""; }).catch(function () { return ""; }) : Promise.resolve("");
    return first.then(function (code) {
      if (code || !zx) return code;
      var W = c.width, H = c.height, t = document.createElement("canvas"), x = t.getContext("2d", { willReadFrequently: true });
      // the whole photo, then the middle; upright, then on its side
      var tries = [[0, 0, W, H, 0], [W * 0.1, H * 0.25, W * 0.8, H * 0.5, 0], [0, 0, W, H, 1], [W * 0.25, H * 0.1, W * 0.5, H * 0.8, 1]];
      for (var i = 0; i < tries.length; i++) {
        var a = tries[i], s = Math.min(1, 1200 / Math.max(a[2], a[3])), w = Math.round(a[2] * s), h = Math.round(a[3] * s);
        t.width = a[4] ? h : w; t.height = a[4] ? w : h; x.save();
        if (a[4]) { x.translate(h / 2, w / 2); x.rotate(Math.PI / 2); x.drawImage(c, a[0], a[1], a[2], a[3], -w / 2, -h / 2, w, h); } else x.drawImage(c, a[0], a[1], a[2], a[3], 0, 0, w, h);
        x.restore();
        try { var r = zx.decodeWithState(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(t)))); if (r && r.getText()) return r.getText(); } catch (e) { /* none here */ }
      }
      return "";
    });
  }
  /* What the reader saw: { code } when the printed numbers are a real barcode, { likely } when it's mostly numbers */
  function numbersIn(r) {
    if (r && r.codes && r.codes.length) return { code: r.codes[0] };
    var lines = {}, letters = 0, all = "";
    ((r && r.words) || []).forEach(function (w) { var t = String(w.text || ""); letters += t.replace(/[^a-z]/gi, "").length; if (/^[\d<>|]+$/.test(t)) { lines[w.line] = (lines[w.line] || "") + t.replace(/\D/g, ""); all += t.replace(/\D/g, ""); } });
    var list = Object.keys(lines).map(function (k) { return lines[k]; }).concat(all);
    for (var i = 0; i < list.length; i++) if (barcodeDigits(list[i])) return { code: list[i] };
    return { code: "", likely: all.length >= 8 && letters <= 12 };
  }
  var BAR_SAY = "That’s a barcode. Checking it…";
  function stopDecoding() { if (timer) { clearInterval(timer); timer = null; } }
  var cv = null;
  function frameCanvas(rotate) {
    var v = q(".ahk-scn-video"), w = v.videoWidth, h = v.videoHeight;
    if (!w || !h) return null;
    // the middle of the picture, where the frame is; every fourth try reads the whole picture
    var whole = tries % 4 === 3, sw = whole ? w : Math.round(w * 0.86), sh = whole ? h : Math.round(h * 0.5);
    var sx = Math.round((w - sw) / 2), sy = Math.round((h - sh) / 2), scale = Math.min(1, 1100 / sw);
    cv = cv || document.createElement("canvas");
    var dw = Math.round(sw * scale), dh = Math.round(sh * scale), ctx;
    if (rotate) { cv.width = dh; cv.height = dw; ctx = cv.getContext("2d", { willReadFrequently: true }); ctx.save(); ctx.translate(dh / 2, dw / 2); ctx.rotate(Math.PI / 2); ctx.drawImage(v, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh); ctx.restore(); }
    else { cv.width = dw; cv.height = dh; ctx = cv.getContext("2d", { willReadFrequently: true }); ctx.drawImage(v, sx, sy, sw, sh, 0, 0, dw, dh); }
    return cv;
  }
  var detecting = false;
  function tick() {
    if (done || !stream || !(mode === "front" || mode === "barcode") || detecting || panel !== "ask" || root.classList.contains("reading")) return;
    tries++;
    if (tries % 6 === 0) guideLive();
    if (mode === "front" && readsFronts()) liveFront();
    if (mode === "front" && o.frontFirst) return;   // the barcode was just read and isn't known: only the front can help now
    var v = q(".ahk-scn-video");
    if (detector) {
      detecting = true;
      detector.detect(v).then(function (codes) {
        detecting = false;
        if (codes && codes.length && codes[0].rawValue) found(codes[0].rawValue);
      }).catch(function () { detecting = false; detector = null; });
      return;
    }
    if (!zx) return;
    var c = frameCanvas(tries % 5 === 4);
    if (!c) return;
    try {
      var bmp = new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c)));
      var r = zx.decodeWithState(bmp);
      if (r && r.getText()) found(r.getText());
    } catch (x) { /* nothing in this frame */ }
  }
  function guideLive() {
    var m = measureFrame();
    if (!m || (live && live.busy && live.say)) return;
    if (m.light < 50) pill(torchAvailable() && !torchOn ? "Too dark. Try the torch" : "Too dark. Find a bit more light");
    else if (!(live && live.say)) pill(basePill());
  }
  function found(code, say) {
    if (done) return;
    done = true;
    code = String(code).trim();
    buzz(60);
    pill(say || "Got it");
    setTimeout(function () {
      var cb = o.onBarcode;
      close(true);
      if (typeof cb === "function") cb(code);
      else location.href = "/scan.html?code=" + encodeURIComponent(code) + (side === "vegan" ? "&ask=vegan" : "");
    }, say ? 700 : 180);
  }

  /* ---------- the front of the pack ---------- */
  /* Live: every second or so the frame is read (in the browser, a quick read of one kind of writing at a
     time). When that finds a brand it's sure of, a new picture is read in full, exactly like a photo, and it
     only answers if that full read is sure of the same brand. When it keeps seeing something it isn't sure
     of, it suggests a clear photo. */
  function liveFront() {
    live = live || { busy: false, last: "", seen: 0, at: 0, unsure: 0, say: "" };
    if (live.busy || done || Date.now() - openedAt < (o.frontFirst ? 300 : 900) || Date.now() - live.at < (live.last ? 120 : 700)) return;
    var c = frameCrop(1200);
    if (!c) return;
    var checking = live.last;
    // in the app, every other look that found nothing is a sideways one, for brands printed up the side of the pack
    var side = checking || live.askSlug ? live.deg || 0 : window.AHKFront.hasNative && AHKFront.hasNative() ? [0, 90, 0, 270][live.turn = ((live.turn || 0) + 1) % 4] : 0;
    live.deg = side;
    var now = live;   // closed while the picture was being read: nothing left to update
    live.busy = true; live.at = Date.now();
    window.AHKFront.read(turned(c, side), { live: !checking }).then(function (r) {
      now.busy = false; now.at = Date.now();
      if (live !== now) return;
      if (done || panel !== "ask" || mode !== "front" || !root.classList.contains("open") || root.classList.contains("reading")) return;
      if (!o.frontFirst && r && r.codes && r.codes.length) { found(r.codes[0], BAR_SAY); return; }
      var m = o.matchFront(r) || {};
      if (m.state === "sure" && m.top) {
        if (checking && m.top.slug === checking) { m.photo = thumb(c); goFront(m.top, m, "live"); return; }
        live.last = m.top.slug; live.seen = 1;   // found: the next read is a full one, to check it
        live.say = "Hold it there…"; pill(live.say);
        return;
      }
      live.last = ""; live.seen = 0;
      // big words cut off at the sides of the frame: the pack is too close
      var cut = (side ? [] : (r && r.words) || []).filter(function (w) { return w.h > c.height * 0.05 && w.conf >= 60 && (w.x < c.width * 0.012 || w.x + (w.w || 0) > c.width * 0.988); }).length;
      if (cut >= 2 && m.state !== "ask") { live.say = "Move back a little so the whole front fits"; pill(live.say); return; }
      if (m.state === "ask") {
        // the same likely brand twice in a row: ask the person straight away ("Is it Superdrug?") rather than wait
        var slug = m.candidates && m.candidates[0] && m.candidates[0].slug;
        if (slug && slug === live.askSlug) { live.askSlug = ""; buzz(20); m.photo = thumb(c); showPick(m); return; }
        live.askSlug = slug || "";
        live.unsure++;
        live.say = live.unsure >= 3 ? "Tap the button for a clear photo" : "Hold it steady…";
        pill(live.say);
        q('[data-act="front-snap"]').classList.toggle("nudge", live.unsure >= 3);
      } else { live.askSlug = ""; live.say = ""; pill(basePill()); }
    }).catch(function () { now.busy = false; now.at = Date.now() + 60000; });
  }
  /* The picture turned a quarter: 90 reads writing that runs up the pack, 270 writing that runs down it */
  function turned(c, deg) {
    if (!deg) return c;
    var t = document.createElement("canvas"), x; t.width = c.height; t.height = c.width; x = t.getContext("2d");
    x.translate(t.width / 2, t.height / 2); x.rotate(deg * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2);
    return t;
  }
  /* A brand printed sideways (nail oil, lip balm): when the photo gives no sure answer, it is read again on each side */
  function sideways(canvas, m) {
    var quick = window.AHKFront.hasNative && AHKFront.hasNative();
    if (m.notReady || m.state === "sure" || (m.state === "ask" && !quick)) return Promise.resolve(m);
    pill("Trying it sideways…");
    var best = m;
    return [90, 270].reduce(function (p, d) {
      return p.then(function () {
        if (best.state === "sure" || done) return;
        return window.AHKFront.read(turned(canvas, d), { live: false }).then(function (r2) {
          var m2 = o.matchFront(r2) || {};
          if (m2.state === "sure" || (m2.state === "ask" && best.state !== "ask")) best = m2;
        });
      });
    }, Promise.resolve()).then(function () { return best; }, function () { return best; });
  }
  function readAndDecide(canvas) {
    root.classList.add("reading");
    pill("Reading it…");
    return (o.frontFirst ? Promise.resolve("") : codeIn(canvas)).then(function (code) {
      if (!code) return window.AHKFront.read(canvas, { live: false });
      root.classList.remove("reading");
      if (!done && root.classList.contains("open")) found(code, BAR_SAY);
      return null;
    }).then(function (r) {
      if (!r) return;
      root.classList.remove("reading");
      if (done || !root.classList.contains("open")) return;
      var m = o.matchFront(r) || {}, num = numbersIn(r);
      if ((num.code || num.likely) && m.state === "none") {
        if (o.frontFirst) { showPanel("ask"); toast("That’s the barcode, and it’s a new one to me. Turn it round and show me the front."); return; }
        if (num.code) { found(num.code, BAR_SAY); return; }
        if (can("barcode")) { setMode("barcode", true); toast("That looks like a barcode. Hold it in the frame and it scans by itself."); return; }
      }
      if (m.notReady) { pill(basePill()); toast("Still loading my brand list. Try again in a second."); return; }
      root.classList.add("reading");
      return sideways(canvas, m).then(function (m) {
        root.classList.remove("reading");
        if (done || !root.classList.contains("open")) return;
        m.photo = thumb(canvas);
        if (m.state === "sure" && m.top) goFront(m.top, m, "photo");
        else if (m.state === "ask" && m.candidates && m.candidates.length) showPick(m);
        else showNone(m);
      });
    }).catch(function (e) {
      root.classList.remove("reading"); pill(basePill());
      showNone(null, e && e.message === "no-reader" ? "The reader needs a connection the first time. Scan the barcode instead, or try again when you’re online." : "");
    });
  }
  /* A small copy of the picture that was read, for the result page only. It stays in this page's memory
     and is gone when the page is left: never saved or sent. */
  function thumb(c) {
    try {
      var s = Math.min(1, 240 / Math.max(c.width, c.height)), t = document.createElement("canvas");
      t.width = Math.round(c.width * s); t.height = Math.round(c.height * s);
      t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
      return t.toDataURL("image/jpeg", 0.8);
    } catch (x) { return ""; }
  }
  function showTypeBrand() {
    picks = null; lastM = null;
    q("#ahkPickH").textContent = "Which brand is it?";
    q("#ahkPickSub").textContent = "Type the name on the pack.";
    q(".ahk-scn-picks").innerHTML = ""; q(".ahk-scn-picks").classList.remove("pair");
    q("#ahkPickNone").textContent = "Back to the camera"; q("#ahkPickNone").hidden = false;
    q("#ahkTypeB").placeholder = "The brand name";
    showPanel("none");
    pill(basePill());
    setTimeout(function () { try { q("#ahkTypeB").focus(); } catch (x) {} }, 60);
  }
  /* "Most checked this week": brand totals from everyone's scans, never who scanned what. Only shown when the
     counter has enough scans to list; until then (or offline) the space stays empty. */
  var TIER_STATE = { good: "yes", check: "yes", warn: "warn", bad: "no" };
  function loadTop() {
    if (!topP) topP = (window.fetch ? fetch(TOP_URL, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }) : Promise.reject())
      .catch(function () { return null; });
    topP.then(function (d) {
      var box = root && q(".ahk-scn-top5"), list = (d && d.brands) || [];
      if (!box) return;
      list = list.filter(function (b) { return b && b.slug && b.name; }).slice(0, 5);
      if (list.length < 3) { box.hidden = true; return; }
      q(".ahk-scn-top5-c").innerHTML = list.map(function (b) {
        var st = TIER_STATE[b.tier] || "says";
        return '<a class="ahk-scn-top5-b" href="/brands/' + encodeURIComponent(b.slug) + '/"><i class="st-' + st + '"></i>' + esc(b.name) + '</a>';
      }).join("");
      box.hidden = false;
      measure();
    });
  }
  function snapFront() {
    var c = frameCrop(1600);
    if (!c) { toast("The camera isn’t ready yet. Give it a second, or choose a photo."); return; }
    flash(); buzz(30);
    readAndDecide(c);
  }
  function onFrontFile(e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      readAndDecide(c);
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast("I couldn’t open that photo. Try another one."); };
    img.src = url;
  }
  function showPanel(which, sorry) {
    panel = which;
    root.classList.toggle("picking", which !== "ask");
    q(".ahk-scn-ask").hidden = which !== "ask";
    q(".ahk-scn-pick").hidden = which === "ask";
    q('[data-act="front-snap"]').classList.remove("nudge");
    q("#ahkTypeB").value = ""; q(".ahk-scn-sugg").innerHTML = "";
    if (which === "ask") {
      picks = null; lastM = null;
      if (live) { live.unsure = 0; live.last = ""; live.seen = 0; live.say = ""; live.askSlug = ""; }
      pill(basePill());
      if (sorry) toast("No problem. Try again with the brand name in the middle, or scan the barcode.");
    }
    measure();
  }
  var lastM = null;   // what the last read saw on the pack ("vegan formula", hair colour), kept if the brand is typed
  function showPick(m, typed) {
    lastM = m;
    q("#ahkTypeB").placeholder = "Or type the brand";
    picks = { list: m.candidates.slice(0, 3), m: m, typed: typed || "" };
    var one = picks.list.length === 1, nm = picks.list[0].name, pm = /^(.*?)\s*\((.+)\)$/.exec(nm);
    var main = pm ? pm[1] : nm, desc = pm ? pm[2] : "", shown = main === main.toLowerCase() ? "“" + main + "”" : main;   // "all (laundry detergent)": Is it “all”? The laundry detergent brand.
    q("#ahkPickH").textContent = one ? "Is it " + shown + "?" : "Is it one of these?";
    q("#ahkPickSub").textContent = one ? (desc ? "The " + desc + " brand. " : "") + "Check the brand name on the pack." : "Tap the brand on the pack.";
    q(".ahk-scn-picks").innerHTML = picks.list.map(function (x, i) {
      return '<button type="button" class="ahk-scn-pickb' + (one ? ' yes' : '') + '" data-pick="' + i + '">' + (one ? "Yes, it’s " + esc(shown) : esc(x.name)) + '</button>';
    }).join("") + (one ? '<button type="button" class="ahk-scn-pickb no" data-act="pick-none">No, it isn’t</button>' : "");
    q(".ahk-scn-picks").classList.toggle("pair", one);
    q("#ahkPickNone").hidden = one;   // "No, it isn't" sits next to "Yes" instead
    q("#ahkPickNone").textContent = one ? "No, it isn’t" : "None of these";
    showPanel("pick");
    pill(typed ? "" : "I’m not sure which brand this is");
    buzz(20);
  }
  function showNone(m, why) {
    picks = null; lastM = m || null;
    q("#ahkTypeB").placeholder = "Or type the brand";
    q("#ahkPickH").textContent = "Which brand is it?";
    q("#ahkPickSub").textContent = why || "I couldn’t make out the name this time. Type it below, or try again with the name in the middle of the frame.";
    q(".ahk-scn-picks").innerHTML = "";
    q("#ahkPickNone").textContent = "Try again"; q("#ahkPickNone").hidden = false; q(".ahk-scn-picks").classList.remove("pair");
    showPanel("none");
    pill("No brand name found");
  }
  /* The person types the brand themselves: on my list, it's the answer; not on my list, the page shows
     what it can (and the barcode, if there was one, can be sent to me). */
  function typedBrand(v) {
    var hit = typeof o.onTypeBrand === "function" ? o.onTypeBrand(v) : null;
    var seen = lastM || {};
    if (hit && hit.top) { goFront(hit.top, { guess: seen.guess || "", claims: seen.claims || {}, candidates: [], category: seen.category || "", categoryKey: seen.categoryKey || "" }, "typed"); return; }
    if (hit && hit.ask) { showPick({ candidates: hit.ask, guess: seen.guess || "", claims: seen.claims || {}, category: seen.category || "", categoryKey: seen.categoryKey || "" }, v); return; }
    missing(v);
  }
  function missing(v) {
    var miss = o.onTypeBrandMissing;
    done = true;
    close(true);
    if (typeof miss === "function") miss(v);
  }
  function choosePick(i) {
    var p = picks; if (!p || !p.list[i]) return;
    goFront(p.list[i], p.m, "picked");
  }
  function goFront(top, m, how) {
    if (done) return;
    done = true; buzz(60);
    pill("Found " + top.name);
    setTimeout(function () {
      var cb = o.onFront;
      close(true);
      if (typeof cb === "function") cb(top, m, how);
    }, how === "picked" ? 60 : 300);
  }

  /* ---------- label photos ---------- */
  function addShot(dataUrl) {
    if (shots.length >= MAX_SHOTS) { toast("That’s plenty. Tap Check."); return false; }
    shots.push(dataUrl);
    drawShots();
    return true;
  }
  function drawShots() {
    var n = shots.length;
    q(".ahk-scn-thumbs").innerHTML = shots.map(function (s, i) {
      return '<span class="ahk-scn-thumb" style="background-image:url(' + s + ')"><b>' + (i + 1) + '</b></span>';
    }).join("");
    var d = q('[data-act="done"]');
    d.hidden = !n;
    root.classList.toggle("has-shots", n > 0);
    d.querySelector("b").textContent = String(n);
    d.setAttribute("aria-label", "Check " + n + " photo" + (n === 1 ? "" : "s"));
    if (mode === "label" && !film) pill(basePill());
  }
  function snap() {
    var c = still(2000);
    if (!c) { toast("The camera isn’t ready yet. Give it a second."); return; }
    flash(); buzz(30);
    addShot(c.toDataURL("image/jpeg", 0.92));
    // a photo of just the barcode, not the ingredients beside it: look the product up instead
    if (shots.length === 1 && window.AHKFront && AHKFront.peek) AHKFront.peek(c).then(function (p) {
      if (done || mode !== "label" || shots.length !== 1 || !root.classList.contains("open") || !p.codes.length || p.letters > 40) return;
      shots = []; drawShots(); found(p.codes[0], BAR_SAY);
    });
  }
  function onFile(e) {
    var files = [].slice.call(e.target.files || []).slice(0, MAX_SHOTS);
    e.target.value = "";
    if (!files.length) return;
    var left = files.length;
    files.forEach(function (f) {
      var rd = new FileReader();
      rd.onload = function (ev) { addShot(ev.target.result); if (--left === 0) finishLabel(); };
      rd.onerror = function () { if (--left === 0) finishLabel(); };
      rd.readAsDataURL(f);
    });
  }
  function finishLabel() {
    if (!shots.length) return;
    var list = shots.slice(), many = o.onLabels, one = o.onLabel;
    shots = [];
    close(true);
    if (typeof many === "function") many(list);
    else if (typeof one === "function") one(list[0]);
  }
  /* Film it turning: like a panorama. Frames are taken while the bottle turns, the sharpest one
     from each second is kept, and the guide says when it's too dark or moving too fast. */
  function startFilm() {
    if (film) return;
    if (!stream || !q(".ahk-scn-video").videoWidth) { toast("The camera isn’t ready yet. Give it a second."); return; }
    film = { start: Date.now(), win: -1, cand: null, frames: [], best: 0, iv: null };
    root.classList.add("filming");
    q('[data-for="label"] .ahk-scn-h').textContent = "Turn it slowly";
    q('[data-for="label"] .ahk-scn-shutter').setAttribute("aria-label", "Stop filming");
    buzz(40);
    pill("Turn it slowly, all the way round");
    film.iv = setInterval(filmTick, 300);
  }
  function filmTick() {
    if (!film) return;
    var t = Date.now() - film.start, m = measureFrame();
    root.style.setProperty("--ahk-scn-p", Math.min(1, t / FILM_MS).toFixed(3));
    if (!m) return;
    film.best = Math.max(film.best, m.sharp);
    var w = Math.floor(t / 1100);
    if (w !== film.win) { if (film.cand) film.frames.push(film.cand); film.win = w; film.cand = null; }
    if (m.light >= 45 && (!film.cand || m.sharp > film.cand.sharp)) {
      var c = still(1700);
      if (c) film.cand = { sharp: m.sharp, url: c.toDataURL("image/jpeg", 0.9) };
    }
    if (m.light < 45) pill(torchAvailable() && !torchOn ? "Too dark. Try the torch" : "Too dark. Find a bit more light");
    else if (t > 900 && m.sharp < film.best * 0.35) pill("Hold steady, and turn a bit slower");
    else pill(t < 2500 ? "Turn it slowly, all the way round" : "Keep going…");
    if (t >= FILM_MS) stopFilm(true);
  }
  function stopFilm(keep) {
    if (!film) return;
    clearInterval(film.iv);
    var f = film;
    film = null;
    if (root) {
      root.classList.remove("filming"); root.style.removeProperty("--ahk-scn-p");
      q('[data-for="label"] .ahk-scn-h').textContent = "";
      q('[data-for="label"] .ahk-scn-shutter').setAttribute("aria-label", "Take a photo");
    }
    if (!keep) { pill(basePill()); return; }
    if (f.cand) f.frames.push(f.cand);
    var best = f.frames.reduce(function (s, x) { return Math.max(s, x.sharp); }, 0);
    var keepers = f.frames.filter(function (x) { return x.sharp >= best * 0.45; });
    if (keepers.length > MAX_SHOTS) { var step = keepers.length / MAX_SHOTS, pick = []; for (var i = 0; i < MAX_SHOTS; i++) pick.push(keepers[Math.floor(i * step)]); keepers = pick; }
    if (!keepers.length) { pill(basePill()); toast("That was too dark or too quick to read. Try again a little slower, or snap photos instead."); return; }
    shots = shots.concat(keepers.map(function (x) { return x.url; })).slice(0, MAX_SHOTS);
    drawShots();
    buzz(60);
    pill("Got it");
    setTimeout(finishLabel, 250);
  }

  /* ---------- typed or spoken ---------- */
  function check(src) {
    if (listening) stopListen();
    var ta = q("#ahkScnType");
    var t = (ta.value || "").trim();
    if (!t) { ta.focus(); return; }
    var digits = t.replace(/[\s-]/g, "");
    if (/^\d{8,14}$/.test(digits)) {   // a barcode number, typed or read out
      var cb = o.onBarcode;
      close(true);
      if (typeof cb === "function") cb(digits); else location.href = "/scan.html?code=" + digits;
      return;
    }
    var onText = o.onText;
    close(true);
    if (typeof onText === "function") onText(t);
    else { try { sessionStorage.setItem("ahk-scn-text", t); } catch (x) {} location.href = "/ingredient-check.html?scanner=text"; }
  }
  function tidy(s) {
    return s.replace(/\s*\b(?:comma|next)\b\s*/gi, ", ").replace(/\s*\b(?:full stop|period)\b\s*/gi, ". ")
      .replace(/\s*,\s*(?:,\s*)+/g, ", ").replace(/^\s*,\s*/, "").replace(/\s+/g, " ").trim();
  }
  // Speaking: in the app, the phone's own speech recognition (the SpeechRecognition plugin);
  // in a browser, its speech-to-text. With neither, there's no microphone button at all:
  // the keyboard's own microphone still works in the box.
  function nativeSR() { var C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.SpeechRecognition; }
  function webSR() { return inApp() ? null : (window.SpeechRecognition || window.webkitSpeechRecognition || null); }
  function canSpeak() { return !!(nativeSR() || webSR()); }
  function setListenUI(on) {
    listening = on;
    var b = q('[data-act="listen"]');
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "Stop listening" : "Speak them");
    q("#ahkScnTypeH").textContent = on ? "Listening…" : "Type or speak them";
    q("#ahkScnSpeakNote").hidden = !on && !q("#ahkScnType").value;
  }
  var nativeHandles = [];
  function toggleListen() {
    if (listening) { stopListen(); return; }
    var ta = q("#ahkScnType"), base = ta.value.trim(), finals = [];
    function show(extra) { ta.value = tidy([base].concat(finals).concat(extra ? [extra] : []).filter(Boolean).join(", ")); }
    var N = nativeSR();
    if (N) {
      N.requestPermissions().then(function (p) {
        if (p && p.speechRecognition && p.speechRecognition !== "granted") { toast("Speech isn’t allowed for a home kind. You can turn it on in Settings."); return; }
        nativeHandles.forEach(function (h) { try { h.remove(); } catch (x) {} }); nativeHandles = [];
        var h1 = N.addListener("partialResults", function (d) { var m = d && d.matches && d.matches[0]; if (m) show(m); });
        var h2 = N.addListener("listeningState", function (d) { if (d && d.status === "stopped") setListenUI(false); });
        [h1, h2].forEach(function (h) { if (h && h.then) h.then(function (x) { nativeHandles.push(x); }); else if (h) nativeHandles.push(h); });
        setListenUI(true);
        return N.start({ language: "en-GB", maxResults: 1, partialResults: true, popup: false });
      }).catch(function () { setListenUI(false); toast("I couldn’t start listening. You can type them instead."); });
      return;
    }
    var SR = webSR();
    if (!SR) { ta.focus(); return; }
    rec = new SR(); rec.lang = "en-GB"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = function (e) {
      var interim = "";
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var said = e.results[i][0].transcript.trim();
        if (e.results[i].isFinal) { if (said) finals.push(said); } else interim += " " + said;
      }
      show(interim.trim());
    };
    rec.onerror = function (e) {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") toast("The microphone isn’t allowed here. You can type them instead.");
      else if (e.error === "no-speech") toast("I didn’t hear anything. Tap the microphone and try again.");
    };
    rec.onend = function () { setListenUI(false); };
    try { rec.start(); setListenUI(true); } catch (x) { setListenUI(false); }
  }
  function stopListen() {
    var N = nativeSR();
    if (N) { try { N.stop(); } catch (x) {} }
    if (rec) { try { rec.stop(); } catch (x) {} }
    setListenUI(false);
  }
  /* ---------- open and close ---------- */
  function stopAll() { if (film) stopFilm(false); stopCamera(); if (listening) stopListen(); }
  function open(opts) {
    o = opts || {};
    if (!root) build();
    lastFocus = document.activeElement;
    done = false; shots = []; live = null; picks = null;
    drawShots();
    root.classList.remove("reading", "filming");
    root.classList.add("open");
    document.documentElement.classList.add("ahk-scn-on");
    camMessage("");
    mode = null; side = o.ask === "vegan" ? "vegan" : "cf";
    var first = o.mode || (o.modes && o.modes[0]) || "front";
    if (first === "front" && !readsFronts()) first = "barcode";
    setMode(first);
    if (o.listen && mode === "type" && canSpeak()) setTimeout(toggleListen, 150);
    if (mode !== "type") { try { root.focus({ preventScroll: true }); } catch (x) {} }
    if (readsFronts() && mode === "front") window.AHKFront.warm();   // get the reader ready while the camera starts
  }
  function close(keepPage) {
    if (!root || !root.classList.contains("open")) return;
    stopAll();
    picks = null;
    root.classList.remove("open", "reading", "filming");
    document.documentElement.classList.remove("ahk-scn-on");
    var cb = o.onClose;
    if (!keepPage && typeof cb === "function") cb();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (x) {} }
  }
  window.AHKScanner = { open: open, close: close, canSpeak: canSpeak, isOpen: function () { return !!(root && root.classList.contains("open")); } };
})();
