/* a home kind: one scanner for everything (Barcode, Label, Type or speak).
   AHKScanner.open({ mode, modes, onBarcode, onLabel, onText, onClose })
   - modes: the ways this page can handle itself. Any other tab goes to the page that can:
     barcodes to scan.html, ingredients (photo, typed or spoken) to ingredient-check.html.
   - Nothing is uploaded or kept: the camera picture stays on the device, and spoken words
     are turned into text by the browser's own speech-to-text (or the keyboard's microphone). */
(function () {
  if (window.AHKScanner) return;
  var MODES = [["barcode", "Barcode"], ["label", "Label"], ["type", "Type or speak"]];
  var GO = { barcode: "/scan.html?scanner=barcode", label: "/ingredient-check.html?scanner=label",
             type: "/ingredient-check.html?scanner=type" };
  var PILL = { barcode: "Looking for a barcode", label: "Fit the list inside the frame" };
  var SV = 'width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var ICON = {
    close: '<svg ' + SV + ' stroke-width="2.2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    torch: '<svg ' + SV + ' stroke-width="1.9"><path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z"/></svg>',
    rabbit: '<svg ' + SV + ' stroke-width="1.9"><path d="M9.2 10.4V5.2a1.7 1.7 0 0 1 3.4 0v4.6M12.6 9.8V4.6a1.7 1.7 0 0 1 3.4 0v5.8"/><circle cx="12.6" cy="15" r="5.2"/><path d="M11 14.6h.01M14.2 14.6h.01"/></svg>',
    leaf: '<svg ' + SV + ' stroke-width="1.9"><path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l8-8"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    mic: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>'
  };
  var o = {}, root = null, mode = "barcode", stream = null, timer = null, tries = 0, done = false;
  var detector = null, zx = null, rec = null, listening = false, torchOn = false, lastFocus = null;

  function q(s) { return root.querySelector(s); }
  function inApp() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  function can(m) { return (o.modes || []).indexOf(m) !== -1; }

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
      '<div class="ahk-scn-top">' +
        '<button type="button" class="ahk-scn-round" data-act="close" aria-label="Close the scanner">' + ICON.close + '</button>' +
        '<p class="ahk-scn-mark">a home kind<span>.</span></p>' +
        '<button type="button" class="ahk-scn-round" data-act="torch" aria-label="Torch" aria-pressed="false" hidden>' + ICON.torch + '</button>' +
      '</div>' +
      '<p class="ahk-scn-toast" role="status" hidden></p>' +
      '<div class="ahk-scn-view"><div class="ahk-scn-frame"><i></i><i></i><i></i><i></i><span class="ahk-scn-line"></span></div><p class="ahk-scn-pill" aria-live="polite"></p></div>' +
      '<div class="ahk-scn-cam" hidden><p class="ahk-scn-cam-msg"></p>' +
        '<button type="button" data-act="camera">Turn on the camera</button>' +
        '<button type="button" class="alt" data-act="native" hidden>Use the phone’s scanner</button></div>' +
      '<section class="ahk-scn-panel" aria-label="How to check">' +
        '<span class="ahk-scn-grab" aria-hidden="true"></span>' +
        '<div class="ahk-scn-tabs" role="group" aria-label="How to check">' +
          MODES.map(function (m) { return '<button type="button" class="ahk-scn-tab" data-mode="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>'; }).join("") +
        '</div>' +
        '<div class="ahk-scn-body" data-for="barcode"><p class="ahk-scn-h">Point at the barcode</p>' +
          '<div class="ahk-scn-chips"><span class="ahk-scn-chip">' + ICON.rabbit + 'Cruelty-free?</span><span class="ahk-scn-chip">' + ICON.leaf + 'Vegan?</span></div></div>' +
        '<div class="ahk-scn-body" data-for="label"><p class="ahk-scn-h">Snap the ingredients</p>' +
          '<button type="button" class="ahk-scn-shutter" data-act="snap" aria-label="Take the photo"><span></span></button>' +
          '<label class="ahk-scn-link">Or choose a photo<input type="file" accept="image/*" class="visually-hidden-scn" data-act="file"></label></div>' +
        '<div class="ahk-scn-body" data-for="type"><label class="ahk-scn-h" id="ahkScnTypeH" for="ahkScnType">Type or speak them</label>' +
          '<textarea id="ahkScnType" class="ahk-scn-text" rows="6" placeholder="e.g. aqua, glycerin, beeswax, or the barcode number" autocomplete="off" autocapitalize="none" spellcheck="false"></textarea>' +
          '<p class="ahk-scn-note" id="ahkScnSpeakNote" hidden>Say \u201ccomma\u201d between ingredients. Nothing is recorded or kept.</p>' +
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
      if (document.hidden) stopCamera();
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
    var t = e.target.closest("[data-act],[data-mode]");
    if (!t || !root.contains(t)) return;
    if (t.classList.contains("ahk-scn-tab")) { setMode(t.getAttribute("data-mode"), true); return; }
    var a = t.getAttribute("data-act");
    if (a === "close") close();
    else if (a === "torch") toggleTorch();
    else if (a === "camera") startCamera(true);
    else if (a === "native") { close(); if (typeof window.startScan === "function") window.startScan(); }
    else if (a === "snap") snap();
    else if (a === "check") check(t.getAttribute("data-src"));
    else if (a === "listen") toggleListen();
  }

  function toast(text) {
    var el = q(".ahk-scn-toast");
    el.textContent = text; el.hidden = !text;
    clearTimeout(toast.t);
    if (text) toast.t = setTimeout(function () { el.hidden = true; }, 4200);
  }

  /* ---------- modes ---------- */
  function setMode(m, user) {
    if (m === "speak") m = "type";
    if (!GO[m]) m = "barcode";
    if (user && m === mode) return;
    if (!can(m)) { stopAll(); location.href = GO[m]; return; }
    if (listening) stopListen();
    mode = m;
    root.setAttribute("data-mode", m);
    root.classList.toggle("tall", m === "type");
    [].forEach.call(root.querySelectorAll(".ahk-scn-tab"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-mode") === m ? "true" : "false");
    });
    q(".ahk-scn-pill").textContent = PILL[m] || "";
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
  function toggleTorch() {
    if (!stream) return;
    var track = stream.getVideoTracks()[0];
    torchOn = !torchOn;
    track.applyConstraints({ advanced: [{ torch: torchOn }] }).then(function () {
      q('[data-act="torch"]').setAttribute("aria-pressed", torchOn ? "true" : "false");
    }).catch(function () { torchOn = false; toast("This phone won’t let me switch the torch on from here."); });
  }

  /* ---------- barcodes ---------- */
  var FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];
  function startDecoding() {
    if (timer || mode !== "barcode") return;
    done = false; tries = 0;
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
    if (done || !stream || mode !== "barcode" || detecting) return;
    tries++;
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
  function found(code) {
    if (done) return;
    done = true;
    code = String(code).trim();
    if (navigator.vibrate) { try { navigator.vibrate(60); } catch (x) {} }
    q(".ahk-scn-pill").textContent = "Got it";
    setTimeout(function () {
      var cb = o.onBarcode;
      close(true);
      if (typeof cb === "function") cb(code);
      else location.href = "/scan.html?code=" + encodeURIComponent(code);
    }, 180);
  }

  /* ---------- label photo ---------- */
  function snap() {
    var v = q(".ahk-scn-video");
    if (!stream || !v.videoWidth) { toast("The camera isn’t ready yet. Give it a second."); return; }
    var w = v.videoWidth, h = v.videoHeight, s = Math.min(1, 2000 / Math.max(w, h));
    var c = document.createElement("canvas");
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    photo(c.toDataURL("image/jpeg", 0.92));
  }
  function onFile(e) {
    var f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function (ev) { photo(ev.target.result); };
    rd.readAsDataURL(f);
  }
  function photo(dataUrl) {
    var cb = o.onLabel;
    close(true);
    if (typeof cb === "function") cb(dataUrl);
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
    q("#ahkScnTypeH").textContent = on ? "Listening\u2026" : "Type or speak them";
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
        if (p && p.speechRecognition && p.speechRecognition !== "granted") { toast("Speech isn\u2019t allowed for a home kind. You can turn it on in Settings."); return; }
        nativeHandles.forEach(function (h) { try { h.remove(); } catch (x) {} }); nativeHandles = [];
        var h1 = N.addListener("partialResults", function (d) { var m = d && d.matches && d.matches[0]; if (m) show(m); });
        var h2 = N.addListener("listeningState", function (d) { if (d && d.status === "stopped") setListenUI(false); });
        [h1, h2].forEach(function (h) { if (h && h.then) h.then(function (x) { nativeHandles.push(x); }); else if (h) nativeHandles.push(h); });
        setListenUI(true);
        return N.start({ language: "en-GB", maxResults: 1, partialResults: true, popup: false });
      }).catch(function () { setListenUI(false); toast("I couldn\u2019t start listening. You can type them instead."); });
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
      if (e.error === "not-allowed" || e.error === "service-not-allowed") toast("The microphone isn\u2019t allowed here. You can type them instead.");
      else if (e.error === "no-speech") toast("I didn\u2019t hear anything. Tap the microphone and try again.");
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
  function stopAll() { stopCamera(); if (listening) stopListen(); }
  function open(opts) {
    o = opts || {};
    if (!root) build();
    lastFocus = document.activeElement;
    done = false;
    root.classList.add("open");
    document.documentElement.classList.add("ahk-scn-on");
    camMessage("");
    mode = null;
    setMode(o.mode || (o.modes && o.modes[0]) || "barcode");
    if (o.listen && mode === "type" && canSpeak()) setTimeout(toggleListen, 150);
    if (mode !== "type") { try { root.focus({ preventScroll: true }); } catch (x) {} }
  }
  function close(keepPage) {
    if (!root || !root.classList.contains("open")) return;
    stopAll();
    root.classList.remove("open");
    document.documentElement.classList.remove("ahk-scn-on");
    var cb = o.onClose;
    if (!keepPage && typeof cb === "function") cb();
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (x) {} }
  }
  window.AHKScanner = { open: open, close: close, canSpeak: canSpeak, isOpen: function () { return !!(root && root.classList.contains("open")); } };
})();
