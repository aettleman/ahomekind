/* a home kind: one scanner for everything (Product, Label, Type or speak).
   AHKScanner.open({ mode, modes, onBarcode, onLabel, onLabels, onText, onClose, matchFront, onFront })
   - modes: the ways this page can handle itself. Any other tab goes to the page that can:
     products to scan.html, ingredients (photos, typed or spoken) to ingredient-check.html.
   - Product: looks for a barcode, and (when the page gives matchFront) reads the brand name off the
     front of the pack at the same time. Whichever it finds first wins. "Snap the front" reads a
     sharper still picture, and asks "Is it one of these?" when it isn't sure.
   - Label: snap, turn the bottle, snap again (up to six photos), or film it turning with on-screen
     guidance. The photos go to onLabels (all of them) or onLabel (the first).
   - Nothing is uploaded or kept: pictures are read on the device, and spoken words are turned into
     text by the phone's or browser's own speech-to-text. */
(function () {
  if (window.AHKScanner) return;
  var MODES = [["barcode", "Product"], ["label", "Label"], ["type", "Type or speak"]];
  var GO = { barcode: "/scan.html?scanner=barcode", label: "/ingredient-check.html?scanner=label",
             type: "/ingredient-check.html?scanner=type" };
  var TESS = "https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js";
  var MAX_SHOTS = 6, FILM_MS = 9000;
  var SV = 'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var ICON = {
    close: '<svg ' + SV + ' stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    torch: '<svg ' + SV + ' stroke-width="1.9"><path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z"/></svg>',
    rabbit: '<svg ' + SV + ' stroke-width="1.9"><path d="M9.2 10.4V5.2a1.7 1.7 0 0 1 3.4 0v4.6M12.6 9.8V4.6a1.7 1.7 0 0 1 3.4 0v5.8"/><circle cx="12.6" cy="15" r="5.2"/><path d="M11 14.6h.01M14.2 14.6h.01"/></svg>',
    leaf: '<svg ' + SV + ' stroke-width="1.9"><path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l8-8"/></svg>',
    cam: '<svg ' + SV + ' stroke-width="2"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    film: '<svg ' + SV + ' stroke-width="2"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10.5l5-3v9l-5-3"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    mic: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>'
  };
  var o = {}, root = null, mode = "barcode", stream = null, timer = null, tries = 0, done = false;
  var detector = null, zx = null, rec = null, listening = false, torchOn = false, lastFocus = null;
  var shots = [], film = null, front = null, frontWorker = null, picking = false, openedAt = 0;

  function q(s) { return root.querySelector(s); }
  function inApp() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  function can(m) { return (o.modes || []).indexOf(m) !== -1; }
  function readsFronts() { return typeof o.matchFront === "function" && typeof o.onFront === "function"; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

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
        '<svg class="ahk-scn-turn" viewBox="0 0 300 46" aria-hidden="true"><path d="M268 12 C 230 40, 70 40, 32 12" fill="none" stroke="#E8804C" stroke-width="3.5" stroke-linecap="round"/><path d="M32 12 l2 13 M32 12 l12 4" fill="none" stroke="#E8804C" stroke-width="3.5" stroke-linecap="round"/></svg>' +
        '</div><p class="ahk-scn-pill" aria-live="polite"></p></div>' +
      '<div class="ahk-scn-cam" hidden><p class="ahk-scn-cam-msg"></p>' +
        '<button type="button" data-act="camera">Turn on the camera</button>' +
        '<button type="button" class="alt" data-act="native" hidden>Use the phone’s scanner</button></div>' +
      '<section class="ahk-scn-panel" aria-label="How to check">' +
        '<span class="ahk-scn-grab" aria-hidden="true"></span>' +
        '<div class="ahk-scn-tabs" role="group" aria-label="How to check">' +
          MODES.map(function (m) { return '<button type="button" class="ahk-scn-tab" data-mode="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>'; }).join("") +
        '</div>' +
        '<div class="ahk-scn-body" data-for="barcode">' +
          '<div class="ahk-scn-ask"><p class="ahk-scn-h">Point at the product</p>' +
          '<div class="ahk-scn-chips"><span class="ahk-scn-chip">' + ICON.rabbit + 'Cruelty-free?</span><span class="ahk-scn-chip">' + ICON.leaf + 'Vegan?</span></div>' +
          '<button type="button" class="ahk-scn-front" data-act="front" hidden>' + ICON.cam + 'Snap the front</button></div>' +
          '<div class="ahk-scn-pick" hidden><p class="ahk-scn-h">Is it one of these?</p><div class="ahk-scn-picks"></div>' +
          '<button type="button" class="ahk-scn-link" data-act="pick-none">None of these</button></div></div>' +
        '<div class="ahk-scn-body" data-for="label"><p class="ahk-scn-h">Snap the ingredients</p>' +
          '<p class="ahk-scn-sub">Round bottle? Snap, turn it, snap again.</p>' +
          '<div class="ahk-scn-shotrow"><div class="ahk-scn-thumbs" aria-live="polite"></div>' +
          '<button type="button" class="ahk-scn-shutter" data-act="snap" aria-label="Take a photo"><span></span></button>' +
          '<div class="ahk-scn-donebox"><button type="button" class="ahk-scn-done" data-act="done" hidden>Check<b>0</b></button></div></div>' +
          '<div class="ahk-scn-more"><button type="button" class="ahk-scn-link" data-act="film">' + ICON.film + 'Or film it turning</button>' +
          '<label class="ahk-scn-link">Or choose photos<input type="file" accept="image/*" multiple class="visually-hidden-scn" data-act="file"></label></div></div>' +
        '<div class="ahk-scn-body" data-for="type"><label class="ahk-scn-h" id="ahkScnTypeH" for="ahkScnType">Type or speak them</label>' +
          '<textarea id="ahkScnType" class="ahk-scn-text" rows="6" placeholder="e.g. aqua, glycerin, beeswax, or the barcode number" autocomplete="off" autocapitalize="none" spellcheck="false"></textarea>' +
          '<p class="ahk-scn-note" id="ahkScnSpeakNote" hidden>Say “comma” between ingredients. Nothing is recorded or kept.</p>' +
          '<div class="ahk-scn-row"><button type="button" class="ahk-scn-mic" data-act="listen" aria-pressed="false" aria-label="Speak them" hidden>' + ICON.mic + '</button>' +
          '<button type="button" class="ahk-scn-go" data-act="check" data-src="type">Check</button></div></div>' +
        '<a class="ahk-scn-search" href="/brand-check.html">' + ICON.search + 'Know the brand? Search it instead</a>' +
      '</section>';
    document.body.appendChild(root);
    root.addEventListener("click", onClick);
    q('[data-act="file"]').addEventListener("change", onFile);
    q(".ahk-scn-search").addEventListener("click", function () { stopAll(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("open")) close();
    });
    document.addEventListener("visibilitychange", function () {
      if (!root.classList.contains("open")) return;
      if (document.hidden) { stopFilm(false); stopCamera(); }
      else if (mode === "barcode" || mode === "label") startCamera();
    });
    window.addEventListener("pagehide", stopAll);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(q(".ahk-scn-panel"));
    window.addEventListener("resize", measure);
  }
  function measure() {
    if (!root) return;
    var h = q(".ahk-scn-panel").getBoundingClientRect().height;
    if (!root.classList.contains("tall")) root.style.setProperty("--ahk-scn-ph", Math.round(h) + "px");
  }

  function onClick(e) {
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
    else if (a === "front") snapFront();
    else if (a === "pick-none") endPick(true);
    else if (a === "check") check(t.getAttribute("data-src"));
    else if (a === "listen") toggleListen();
  }

  function toast(text) {
    var el = q(".ahk-scn-toast");
    el.textContent = text; el.hidden = !text;
    clearTimeout(toast.t);
    if (text) toast.t = setTimeout(function () { el.hidden = true; }, 4200);
  }
  function pill(text) { var p = q(".ahk-scn-pill"); if (p.textContent !== text) p.textContent = text; }
  function basePill() {
    if (mode === "barcode") return o.hint || (readsFronts() ? "Looking for a barcode or brand name" : "Looking for a barcode");
    if (mode === "label") return shots.length ? "Turn it a little, then snap again" : "Fit the list inside the frame";
    return "";
  }
  function buzz(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms || 40); } catch (x) {} } }
  function flash() { var f = q(".ahk-scn-flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); }

  /* ---------- modes ---------- */
  function setMode(m, user) {
    if (m === "speak") m = "type";
    if (!GO[m]) m = "barcode";
    if (user && m === mode) return;
    if (!can(m)) { stopAll(); location.href = GO[m]; return; }
    if (listening) stopListen();
    if (film) stopFilm(false);
    if (picking) endPick(false);
    mode = m;
    root.setAttribute("data-mode", m);
    root.classList.toggle("tall", m === "type");
    [].forEach.call(root.querySelectorAll(".ahk-scn-tab"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false");
    });
    q('[data-act="front"]').hidden = !readsFronts();
    q(".ahk-scn-ask .ahk-scn-h").textContent = o.frontFirst ? "Show me the front" : "Point at the product";
    root.classList.toggle("frontfirst", !!o.frontFirst && m === "barcode");
    pill(basePill());
    if (m === "barcode" || m === "label") { startCamera(); if (m === "barcode") startDecoding(); else stopDecoding(); }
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
    if (stream || !(mode === "barcode" || mode === "label")) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camMessage("This browser can’t use the camera. You can type or speak the ingredients instead.", false, true);
      return;
    }
    camMessage("");
    var want = { video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false };
    navigator.mediaDevices.getUserMedia(want).then(function (s) {
      if (!root.classList.contains("open") || !(mode === "barcode" || mode === "label")) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      var v = q(".ahk-scn-video");
      v.srcObject = s;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      var track = s.getVideoTracks()[0], caps = {};
      try { caps = track.getCapabilities ? track.getCapabilities() : {}; } catch (x) {}
      q('[data-act="torch"]').hidden = !caps.torch;
      if (mode === "barcode") startDecoding();
    }).catch(function (err) {
      var n = err && err.name;
      if (n === "NotAllowedError" || n === "SecurityError") camMessage("Camera access is off. Allow it for this site, then try again. Or switch to Type or speak below.", true, true);
      else if (n === "NotFoundError" || n === "OverconstrainedError") camMessage("I couldn’t find a camera on this device. Switch to Type or speak below.", false, true);
      else camMessage("The camera didn’t start. Try again, or switch to Type or speak below.", true, true);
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

  /* ---------- barcodes ---------- */
  var FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];
  function startDecoding() {
    if (timer || mode !== "barcode") return;
    done = false; tries = 0; openedAt = Date.now();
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
    timer = setInterval(tick, 260);
  }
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
    if (done || !stream || mode !== "barcode" || detecting || picking) return;
    tries++;
    if (tries % 6 === 0) guideLive();
    if (readsFronts()) liveFront();
    if (o.frontFirst) return;   // the barcode was just read and isn't known: only the front can help now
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
    if (!m || front && front.busy) return;
    if (m.light < 50) pill(torchAvailable() && !torchOn ? "Too dark. Try the torch" : "Too dark. Find a bit more light");
    else pill(basePill());
  }
  function found(code) {
    if (done) return;
    done = true;
    code = String(code).trim();
    buzz(60);
    pill("Got it");
    setTimeout(function () {
      var cb = o.onBarcode;
      close(true);
      if (typeof cb === "function") cb(code);
      else location.href = "/scan.html?code=" + encodeURIComponent(code);
    }, 180);
  }

  /* ---------- the front of the pack ---------- */
  function loadReader() {
    if (window.Tesseract && Tesseract.createWorker) return Promise.resolve();
    if (loadReader.p) return loadReader.p;
    loadReader.p = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = TESS; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { loadReader.p = null; rej(new Error("no-reader")); };
      document.head.appendChild(s);
    });
    return loadReader.p;
  }
  function getFrontWorker() {
    if (frontWorker) return frontWorker;
    frontWorker = loadReader().then(function () { return Tesseract.createWorker("eng", 1); })
      .then(function (w) { return w.setParameters({ tessedit_pageseg_mode: "11" }).then(function () { return w; }); })
      .catch(function (e) { frontWorker = null; throw e; });
    return frontWorker;
  }
  /* The reader's words with how sure it is and how big they are (brand names are usually the biggest) */
  function readFront(canvas) {
    return getFrontWorker().then(function (w) { return w.recognize(canvas, {}, { text: true, blocks: true }); }).then(function (r) {
      var d = r && r.data || {}, words = [], lines = [];
      (d.lines || []).forEach(function (l, li) {
        var lw = [];
        (l.words || []).forEach(function (wd) {
          var t = String(wd.text || "").trim();
          if (!t) return;
          var x = { text: t, conf: wd.confidence || 0, h: wd.bbox ? wd.bbox.y1 - wd.bbox.y0 : 0, line: li };
          words.push(x); lw.push(x);
        });
        if (lw.length) lines.push({ words: lw, h: lw.reduce(function (s, x) { return s + x.h; }, 0) / lw.length });
      });
      return { words: words, lines: lines };
    });
  }
  function frontCrop() {
    var v = q(".ahk-scn-video"), w = v.videoWidth, h = v.videoHeight;
    if (!w || !h) return null;
    var sw = w * 0.84, sh = h * 0.7, s = Math.min(1, 1000 / sw), c = document.createElement("canvas");
    c.width = Math.round(sw * s); c.height = Math.round(sh * s);
    c.getContext("2d").drawImage(v, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    return c;
  }
  /* Live: once no barcode has turned up for a moment, read the middle of the picture now and then.
     A brand only counts when the same one is read twice, so a sign on the shelf behind can't win. */
  function liveFront() {
    front = front || { busy: false, last: "", seen: 0, at: 0 };
    if (front.busy || done || Date.now() - openedAt < (o.frontFirst ? 300 : 1200) || Date.now() - front.at < 900) return;
    var c = frontCrop();
    if (!c) return;
    front.busy = true; front.at = Date.now();
    readFront(c).then(function (r) {
      front.busy = false; front.at = Date.now();
      if (done || picking || mode !== "barcode" || !root.classList.contains("open")) return;
      var m = o.matchFront(r) || {}, top = m.candidates && m.candidates[0];
      if (!top || !top.exact) { front.last = ""; front.seen = 0; return; }
      if (top.slug === front.last) front.seen++; else { front.last = top.slug; front.seen = 1; }
      if (front.seen >= 2) goFront(top, m);
      else pill("Hold it there…");
    }).catch(function () { front.busy = false; front.at = Date.now() + 60000; });
  }
  function snapFront() {
    var c = still(1800);
    if (!c) { toast("The camera isn’t ready yet. Give it a second."); return; }
    flash(); buzz(30);
    front = front || { busy: false, last: "", seen: 0, at: 0 };
    front.busy = true;
    root.classList.add("reading");
    pill("Reading the front…");
    readFront(c).then(function (r) {
      front.busy = false; root.classList.remove("reading");
      if (done || !root.classList.contains("open")) return;
      var m = o.matchFront(r) || {}, list = (m.candidates || []).slice(0, 3);
      var exact = list.filter(function (x) { return x.exact; });
      if (exact.length === 1 || (exact.length > 1 && exact[0].score >= exact[1].score * 2)) { goFront(exact[0], m); return; }
      if (list.length) { showPick(list, m); return; }
      pill(basePill());
      toast("I couldn’t read a brand name. Try a little closer, with the name in the middle, or point at the barcode.");
    }).catch(function (e) {
      front.busy = false; root.classList.remove("reading"); pill(basePill());
      toast(e && e.message === "no-reader" ? "The reader needs a connection the first time. Point at the barcode instead." : "I couldn’t read that. Try again, or point at the barcode.");
    });
  }
  function showPick(list, m) {
    picking = { list: list, m: m };
    q(".ahk-scn-picks").innerHTML = list.map(function (x, i) {
      return '<button type="button" class="ahk-scn-pickb" data-pick="' + i + '">' + esc(x.name) + '</button>';
    }).join("");
    q(".ahk-scn-ask").hidden = true; q(".ahk-scn-pick").hidden = false;
    pill("Tap the brand on the pack");
    measure();
  }
  function endPick(none) {
    picking = false;
    if (!root) return;
    q(".ahk-scn-ask").hidden = false; q(".ahk-scn-pick").hidden = true;
    pill(basePill());
    if (none) toast("No problem. Point at the barcode, or search the brand below.");
    measure();
  }
  function choosePick(i) { var p = picking; if (!p || !p.list[i]) return; endPick(false); goFront(p.list[i], p.m); }
  function goFront(top, m) {
    if (done) return;
    done = true; buzz(60);
    pill("Found " + top.name);
    setTimeout(function () {
      var cb = o.onFront;
      close(true);
      if (typeof cb === "function") cb(top, m);
    }, 350);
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
    d.querySelector("b").textContent = String(n);
    d.setAttribute("aria-label", "Check " + n + " photo" + (n === 1 ? "" : "s"));
    if (mode === "label" && !film) pill(basePill());
  }
  function snap() {
    var c = still(2000);
    if (!c) { toast("The camera isn’t ready yet. Give it a second."); return; }
    flash(); buzz(30);
    addShot(c.toDataURL("image/jpeg", 0.92));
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
    q(".ahk-scn-shutter").setAttribute("aria-label", "Stop filming");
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
    if (root) { root.classList.remove("filming"); q('[data-for="label"] .ahk-scn-h').textContent = "Snap the ingredients"; root.style.removeProperty("--ahk-scn-p"); q(".ahk-scn-shutter").setAttribute("aria-label", "Take a photo"); }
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
    done = false; shots = []; front = null; picking = false;
    drawShots();
    q(".ahk-scn-ask").hidden = false; q(".ahk-scn-pick").hidden = true;
    root.classList.remove("reading", "filming");
    root.classList.add("open");
    document.documentElement.classList.add("ahk-scn-on");
    camMessage("");
    mode = null;
    setMode(o.mode || (o.modes && o.modes[0]) || "barcode");
    if (o.listen && mode === "type" && canSpeak()) setTimeout(toggleListen, 150);
    if (mode !== "type") { try { root.focus({ preventScroll: true }); } catch (x) {} }
    if (readsFronts() && mode === "barcode") getFrontWorker().catch(function () {});   // warm the reader up
  }
  function close(keepPage) {
    if (!root || !root.classList.contains("open")) return;
    stopAll();
    picking = false;
    root.classList.remove("open", "reading", "filming");
    document.documentElement.classList.remove("ahk-scn-on");
    var cb = o.onClose;
    if (!keepPage && typeof cb === "function") cb();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (x) {} }
  }
  window.AHKScanner = { open: open, close: close, canSpeak: canSpeak, isOpen: function () { return !!(root && root.classList.contains("open")); } };
})();
