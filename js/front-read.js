/* a home kind: reading the front of a pack, and working out the brand safely.

   AHKFront.read(canvas, { live })  -> Promise<{ words, engine }>
     In the app, the iPhone's own text recognition (Apple Vision, the engine behind Live Text) reads the
     picture on the phone. Elsewhere the in-browser reader does, twice: once for dark writing and once for
     light writing on colour (white "GARNIER" on a purple box), because it only reads dark-on-light well.
     { live: true } reads only one of the two, taking turns, to keep the live camera quick; the scanner
     always checks a live find with a full read of a new picture before it answers.
     Nothing is uploaded or kept.
   AHKFront.readLines(canvas)       -> Promise<string|null>  (a label's text, app only; null elsewhere)
   AHKFront.match(read, brands, { common }) -> {
     state: "sure" | "ask" | "none", candidates, top, category, claims, guess }

   The rules, because a wrong answer is worse than a question:
   - Only whole brand names (and their other names) count. A name one letter out is only ever offered as
     "Is it one of these?", never answered on its own.
   - Brand names that are everyday words ("Bold", "Simple", "Dove") or 4 letters or fewer only count on
     their own when they are the biggest writing on the pack AND the pack's own words fit that brand's kind
     of product. "Bold" on a hair dye box is a shade, not the laundry brand.
   - If the pack's words say it's a different kind of product from everything the brand makes (hair colour
     vs laundry), that brand is ruled out.
   - If the pack says cruelty-free or shows the Leaping Bunny wording but the brand on my list tests on
     animals, something has been misread: ask.
   - If two brands are both plausible: ask.
   Warnings ("can cause allergic reactions") are never taken as the product's name. */
(function (root) {
  "use strict";
  var TESS = "https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js";

  /* ---------------- reading ---------------- */
  var nativeBroken = false;
  function native() {
    var C = root.Capacitor;
    if (nativeBroken || !C || !C.isNativePlatform || !C.isNativePlatform()) return null;
    try { return (C.Plugins && C.Plugins.AHKVision) || (C.registerPlugin ? C.registerPlugin("AHKVision") : null); } catch (e) { return null; }
  }
  /* barcodes the iPhone saw in the same picture (UPC codes come back with a 0 in front; everything else here drops it) */
  function codesOf(r) { return ((r && r.barcodes) || []).map(function (c) { c = String(c || "").replace(/\D/g, ""); return c.length === 13 && c.charAt(0) === "0" ? c.slice(1) : c; }).filter(function (c) { return c.length >= 8 && c.length <= 14; }); }
  /* A quick look at a photo, in the iPhone app: any barcode in it, and how much writing there is beside it */
  function peek(canvas) {
    var V = native();
    if (!V || !V.readText) return Promise.resolve({ codes: [], letters: 0 });
    return V.readText({ image: canvas.toDataURL("image/jpeg", 0.85), minHeight: 0.01 }).then(function (r) {
      return { codes: codesOf(r), letters: ((r && r.lines) || []).map(function (l) { return l.text || ""; }).join("").replace(/[^a-z]/gi, "").length };
    }).catch(function () { return { codes: [], letters: 0 }; });
  }
  function viaVision(canvas) {
    var V = native();
    if (!V || !V.readText) return Promise.reject(new Error("no-native"));
    return V.readText({ image: canvas.toDataURL("image/jpeg", 0.88) }).then(function (r) {
      var W = canvas.width, H = canvas.height, words = [];
      ((r && r.lines) || []).forEach(function (l, i) {
        var toks = String(l.text || "").split(/\s+/).filter(Boolean);
        if (!toks.length) return;
        var h = (l.h || 0) * H, x0 = (l.x || 0) * W, lw = (l.w || 0) * W, y = (l.y || 0) * H;
        var total = toks.join(" ").length || 1, off = 0;
        toks.forEach(function (t) {
          var tw = lw * t.length / total;
          words.push({ text: t, conf: Math.round((l.conf || 0) * 100), h: h, x: x0 + off, y: y, w: tw, line: i });
          off += tw + lw / total;
        });
      });
      return { words: words, engine: "vision", codes: codesOf(r) };
    }, function (e) {
      if (e && (e.code === "UNIMPLEMENTED" || /not implemented|unimplemented/i.test(e.message || ""))) nativeBroken = true;   // an app built before the reader was added
      throw e;
    });
  }
  function readLines(canvas) {
    var V = native();
    if (!V || !V.readText) return Promise.resolve(null);
    return V.readText({ image: canvas.toDataURL("image/jpeg", 0.9) }).then(function (r) {
      if (!r || !r.lines) return null;
      var ls = ((r && r.lines) || []).filter(function (l) { return (l.conf || 0) >= 0.3; });
      ls.sort(function (a, b) { return Math.abs(a.y - b.y) > Math.min(a.h, b.h) * 0.5 ? a.y - b.y : a.x - b.x; });
      return ls.map(function (l) { return l.text; }).join("\n");
    }).catch(function (e) { if (e && (e.code === "UNIMPLEMENTED" || /not implemented|unimplemented/i.test(e.message || ""))) nativeBroken = true; return null; });
  }
  var tessP = null;
  function loadTess() {
    if (root.Tesseract && root.Tesseract.createWorker) return Promise.resolve();
    if (loadTess.p) return loadTess.p;
    loadTess.p = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = TESS; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { loadTess.p = null; rej(new Error("no-reader")); };
      document.head.appendChild(s);
    });
    return loadTess.p;
  }
  function tess() {
    if (tessP) return tessP;
    tessP = loadTess().then(function () { return root.Tesseract.createWorker("eng", 1); })
      .then(function (w) { return w.setParameters({ tessedit_pageseg_mode: "11", preserve_interword_spaces: "1" }).then(function () { return w; }); })
      .catch(function (e) { tessP = null; throw e; });
    return tessP;
  }
  /* Two versions of the picture. "dark": the brightest of the three colours, so dark writing stays dark on
     any colour. "light": the darkest of the three, flipped, so white or pale writing on colour becomes dark
     on light. Each is then evened out against its surroundings, which takes away glare and shadows (a shiny
     box under a kitchen light hid "GARNIER" before). At most 1200 pixels on the longest side. */
  function variant(src, mode) {
    var s = Math.min(1, 1200 / Math.max(src.width, src.height)), W = Math.max(1, Math.round(src.width * s)), H = Math.max(1, Math.round(src.height * s));
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(src, 0, 0, W, H);
    var im = x.getImageData(0, 0, W, H), d = im.data, n = W * H, v = new Float32Array(n), i, X, Y;
    for (i = 0; i < n; i++) {
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      v[i] = mode === "light" ? 255 - Math.min(r, g, b) : Math.max(r, g, b);
    }
    var W1 = W + 1, S1 = new Float64Array(W1 * (H + 1)), S2 = new Float64Array(W1 * (H + 1));
    for (Y = 0; Y < H; Y++) {
      var row = 0, row2 = 0;
      for (X = 0; X < W; X++) {
        var q = v[Y * W + X]; row += q; row2 += q * q;
        S1[(Y + 1) * W1 + X + 1] = S1[Y * W1 + X + 1] + row;
        S2[(Y + 1) * W1 + X + 1] = S2[Y * W1 + X + 1] + row2;
      }
    }
    var R = Math.max(8, Math.round(Math.min(W, H) / 16));
    for (Y = 0; Y < H; Y++) {
      var y0 = Math.max(0, Y - R), y1 = Math.min(H, Y + R + 1);
      for (X = 0; X < W; X++) {
        var x0 = Math.max(0, X - R), x1 = Math.min(W, X + R + 1), area = (x1 - x0) * (y1 - y0);
        var sum = S1[y1 * W1 + x1] - S1[y0 * W1 + x1] - S1[y1 * W1 + x0] + S1[y0 * W1 + x0];
        var sq = S2[y1 * W1 + x1] - S2[y0 * W1 + x1] - S2[y1 * W1 + x0] + S2[y0 * W1 + x0];
        var mean = sum / area, sd = Math.sqrt(Math.max(1, sq / area - mean * mean));
        var o = 128 + (v[Y * W + X] - mean) / sd * 48;
        o = o < 0 ? 0 : o > 255 ? 255 : o;
        i = (Y * W + X) * 4; d[i] = d[i + 1] = d[i + 2] = o; d[i + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    return c;
  }
  var flip = 0;
  function viaTesseract(canvas, live) {
    var modes = live ? [(flip++ % 2) ? "light" : "dark"] : ["dark", "light"];
    return tess().then(function (w) {
      var words = [], base = 0, seq = Promise.resolve();
      modes.forEach(function (m) {
        seq = seq.then(function () { return w.recognize(variant(canvas, m), {}, { text: true, blocks: true }); }).then(function (r) {
          var lines = (r && r.data && r.data.lines) || [];
          lines.forEach(function (l, li) {
            (l.words || []).forEach(function (wd) {
              var bb = wd.bbox || {}, t = String(wd.text || "").trim();
              if (t) words.push({ text: t, conf: wd.confidence || 0, h: (bb.y1 - bb.y0) || 0, x: bb.x0 || 0, y: bb.y0 || 0, w: (bb.x1 - bb.x0) || 0, line: base + li });
            });
          });
          base += lines.length + 1;
        });
      });
      return seq.then(function () { return { words: words, engine: "tesseract", variant: modes.join("+") }; });
    });
  }
  /* ---------------- the in-browser reader: PaddleOCR (PP-OCRv4) on the phone ----------------
     A text finder and a text reader (two small models, about 15 MB, downloaded once and then cached), run in
     the browser with ONNX Runtime. It reads shop packaging far better than Tesseract: script logos
     ("Superdrug"), white writing on colour, small print. If it can't load, Tesseract is used instead. */
  var ORT_VER = "1.22.0", MODELS = "@gutenye/ocr-models@1.4.2/assets/";
  var CDNS = ["https://cdn.jsdelivr.net/npm/", "https://unpkg.com/"];
  var paddleP = null, paddleBroken = false;
  function loadScript(urls) {
    return urls.reduce(function (p, u) {
      return p.catch(function () {
        return new Promise(function (res, rej) {
          var s = document.createElement("script"); s.src = u; s.async = true; s.crossOrigin = "anonymous";
          s.onload = function () { res(u); }; s.onerror = function () { s.remove(); rej(new Error("load")); };
          document.head.appendChild(s);
        });
      });
    }, Promise.reject(new Error("start")));
  }
  function fetchBuf(path) {
    return CDNS.reduce(function (p, base) {
      return p.catch(function () { return fetch(base + path).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); });
    }, Promise.reject(new Error("start")));
  }
  function paddle() {
    if (paddleP) return paddleP;
    if (paddleBroken || typeof document === "undefined" || typeof fetch === "undefined") return Promise.reject(new Error("no-paddle"));
    paddleP = (root.ort ? Promise.resolve(CDNS[0]) : loadScript(CDNS.map(function (c) { return c + "onnxruntime-web@" + ORT_VER + "/dist/ort.wasm.min.js"; }))).then(function (base) {
      var ort = root.ort;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = (typeof base === "string" && base.indexOf("onnxruntime-web") !== -1 ? base.replace(/ort\.wasm\.min\.js$/, "") : CDNS[0] + "onnxruntime-web@" + ORT_VER + "/dist/");
      return Promise.all([fetchBuf(MODELS + "ch_PP-OCRv4_det_infer.onnx"), fetchBuf(MODELS + "ch_PP-OCRv4_rec_infer.onnx"), fetchBuf(MODELS + "ppocr_keys_v1.txt")]).then(function (b) {
        var keys = new TextDecoder().decode(b[2]).split(/\r?\n/);
        if (keys[keys.length - 1] === "") keys.pop();
        var opt = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
        return Promise.all([ort.InferenceSession.create(b[0], opt), ort.InferenceSession.create(b[1], opt)]).then(function (s) {
          return { ort: ort, det: s[0], rec: s[1], chars: ["\u0000"].concat(keys, [" "]) };
        });
      });
    }).catch(function (e) { paddleP = null; paddleBroken = true; throw e; });
    return paddleP;
  }
  function pixels(src, W, H, x, y, w, h) {
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(src, x || 0, y || 0, w || src.width, h || src.height, 0, 0, W, H);
    return g.getImageData(0, 0, W, H).data;
  }
  // the model was trained on blue-green-red pictures: same order here
  function tensorFrom(ort, d, W, H, mean, std) {
    var n = W * H, f = new Float32Array(3 * n);
    for (var i = 0; i < n; i++) {
      f[i] = (d[i * 4 + 2] / 255 - mean[0]) / std[0];
      f[n + i] = (d[i * 4 + 1] / 255 - mean[1]) / std[1];
      f[2 * n + i] = (d[i * 4] / 255 - mean[2]) / std[2];
    }
    return new ort.Tensor("float32", f, [1, 3, H, W]);
  }
  /* where the writing is: the finder's map, thresholded, joined into areas, each area grown a little */
  function findBoxes(P, prob, W, H, sx, sy) {
    var bin = new Uint8Array(W * H), lab = new Int32Array(W * H), boxes = [], i, k;
    for (i = 0; i < W * H; i++) bin[i] = prob[i] > 0.3 ? 1 : 0;
    var stack = new Int32Array(W * H), next = 1;
    for (i = 0; i < W * H; i++) {
      if (!bin[i] || lab[i]) continue;
      var pts = [], top = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, sum = 0, cnt = 0, mx = 0, my = 0, mxx = 0, myy = 0, mxy = 0;
      stack[top++] = i; lab[i] = next;
      while (top) {
        k = stack[--top];
        var x = k % W, y = (k / W) | 0;
        pts.push(k); sum += prob[k]; cnt++; mx += x; my += y; mxx += x * x; myy += y * y; mxy += x * y;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        var nb = [k - 1, k + 1, k - W, k + W];
        for (var j = 0; j < 4; j++) {
          var q = nb[j];
          if (q < 0 || q >= W * H || lab[q] || !bin[q]) continue;
          if ((j === 0 && x === 0) || (j === 1 && x === W - 1)) continue;
          lab[q] = next; stack[top++] = q;
        }
      }
      next++;
      var bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      if (Math.min(bw, bh) < 3 || sum / cnt < 0.5) continue;
      var d = (bw * bh * 1.6) / (2 * (bw + bh));   // grow the box like PaddleOCR's "unclip" (ratio 1.6)
      var X0 = Math.max(0, x0 - d), Y0 = Math.max(0, y0 - d), X1 = Math.min(W, x1 + 1 + d), Y1 = Math.min(H, y1 + 1 + d);
      var box = { x: X0 * sx, y: Y0 * sy, w: (X1 - X0) * sx, h: (Y1 - Y0) * sy };
      /* a tilted line of writing (a photo taken at a slight angle): its own direction, from the spread of its
         pixels, so it's cut out straight instead of as a box that also catches bits of the lines above and below */
      var cx = mx / cnt, cy = my / cnt, vxx = mxx / cnt - cx * cx, vyy = myy / cnt - cy * cy, vxy = mxy / cnt - cx * cy;
      var ang = 0.5 * Math.atan2(2 * vxy, vxx - vyy);
      if (Math.abs(ang) > 0.035 && Math.abs(ang) < 0.6 && bw > bh * 2) {
        var ca = Math.cos(ang), sa = Math.sin(ang), lo = 1e9, hi = -1e9, lo2 = 1e9, hi2 = -1e9;
        for (var pi = 0; pi < pts.length; pi++) {   // the line's exact length and thickness along its own direction
          var px = pts[pi] % W - cx, py = ((pts[pi] / W) | 0) - cy, u = px * ca + py * sa, v = -px * sa + py * ca;
          if (u < lo) lo = u; if (u > hi) hi = u; if (v < lo2) lo2 = v; if (v > hi2) hi2 = v;
        }
        var len = hi - lo + 1, thick = hi2 - lo2 + 1;
        cx += (lo + hi) / 2 * ca - (lo2 + hi2) / 2 * sa; cy += (lo + hi) / 2 * sa + (lo2 + hi2) / 2 * ca;
        var dd = (len * thick * 1.6) / (2 * (len + thick));
        box.rot = { cx: (cx + 0.5) * sx, cy: (cy + 0.5) * sy, w: (len + 2 * dd) * sx, h: (thick + 2 * dd) * sy, a: ang };
      }
      boxes.push(box);
    }
    return boxes;
  }
  function viaPaddle(canvas, maxSide) {
    return paddle().then(function (P) {
      var s = Math.min(1, (maxSide || 960) / Math.max(canvas.width, canvas.height));
      var W = Math.max(32, Math.round(canvas.width * s / 32) * 32), H = Math.max(32, Math.round(canvas.height * s / 32) * 32);
      var input = tensorFrom(P.ort, pixels(canvas, W, H), W, H, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]);
      var feeds = {}; feeds[P.det.inputNames[0]] = input;
      return P.det.run(feeds).then(function (out) {
        var prob = out[P.det.outputNames[0]].data;
        var boxes = findBoxes(P, prob, W, H, canvas.width / W, canvas.height / H);
        var mid = function (b) { return b.rot ? b.rot.cy : b.y + b.h / 2; }, hh = function (b) { return b.rot ? b.rot.h : b.h; };
        boxes.sort(function (a, b) { return Math.abs(mid(a) - mid(b)) > Math.min(hh(a), hh(b)) * 0.5 ? mid(a) - mid(b) : a.x - b.x; });
        boxes = boxes.slice(0, maxSide ? 160 : 60);
        var words = [], seq = Promise.resolve();
        boxes.forEach(function (b, li) {
          seq = seq.then(function () {
            var tall = b.h >= b.w * 1.5, bw = tall ? b.h : b.w, bh = tall ? b.w : b.h;
            var RH = 48, RW = Math.max(16, Math.min(1600, Math.ceil(RH * bw / bh)));
            var d;
            if (tall) {   // writing that runs up the pack: turned upright first
              var c = document.createElement("canvas"); c.width = RW; c.height = RH;
              var g = c.getContext("2d", { willReadFrequently: true });
              g.translate(0, RH); g.rotate(-Math.PI / 2);
              g.drawImage(canvas, b.x, b.y, b.w, b.h, 0, 0, RH, RW);
              d = g.getImageData(0, 0, RW, RH).data;
            } else if (b.rot) {   // turned level first
              var r = b.rot; RW = Math.max(16, Math.min(1600, Math.ceil(RH * r.w / r.h)));
              var c2 = document.createElement("canvas"); c2.width = RW; c2.height = RH;
              var g2 = c2.getContext("2d", { willReadFrequently: true });
              g2.fillStyle = "#fff"; g2.fillRect(0, 0, RW, RH);
              g2.translate(RW / 2, RH / 2); g2.scale(RW / r.w, RH / r.h); g2.rotate(-r.a); g2.translate(-r.cx, -r.cy);
              g2.drawImage(canvas, 0, 0);
              d = g2.getImageData(0, 0, RW, RH).data;
            } else d = pixels(canvas, RW, RH, b.x, b.y, b.w, b.h);
            var f = {}; f[P.rec.inputNames[0]] = tensorFrom(P.ort, d, RW, RH, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]);
            return P.rec.run(f).then(function (o) {
              var t = o[P.rec.outputNames[0]], T = t.dims[1], C = t.dims[2], v = t.data, text = "", last = 0, cs = 0, cn = 0;
              for (var s2 = 0; s2 < T; s2++) {
                var best = 0, bp = -1;
                for (var cc = 0; cc < C; cc++) if (v[s2 * C + cc] > bp) { bp = v[s2 * C + cc]; best = cc; }
                if (best && best !== last) { text += P.chars[best] || ""; cs += bp; cn++; }
                last = best;
              }
              text = text.replace(/[^\x20-\x7E£€éèêëàâäôöûüçíñ’]/g, "").trim();   // a Latin-script pack: anything else is noise
              if (!text || !cn) return;
              var conf = Math.round(cs / cn * 100), toks = text.split(/\s+/), total = text.length, off = 0;
              toks.forEach(function (tk) {
                var tw = b.w * tk.length / total;
                words.push({ text: tk, conf: conf, h: b.rot ? b.rot.h : tall ? b.w : b.h, x: b.x + off, y: b.y, w: tw, line: li });
                off += tw + b.w / total;
              });
            });
          });
        });
        return seq.then(function () { return { words: words, engine: "paddle" }; });
      });
    });
  }
  function read(canvas, opts) {
    opts = opts || {};
    return viaVision(canvas).catch(function () {
      return viaPaddle(canvas).catch(function () { return viaTesseract(canvas, !!opts.live); });
    });
  }
  /* A label's text in the browser (the ingredients page): the same reader, at a higher resolution for small print.
     Lines in reading order, joined with new lines. Resolves "" when nothing readable was found. */
  function readLinesWeb(canvas) {
    return viaPaddle(canvas, 1600).then(function (r) {
      var lines = {}, order = [];
      r.words.forEach(function (w) { if (w.conf < 50) return; if (!lines[w.line]) { lines[w.line] = []; order.push(w.line); } lines[w.line].push(w.text); });
      return order.map(function (k) { return lines[k].join(" "); }).join("\n");
    });
  }
  function warm() { if (!native()) paddle().catch(function () { tess().catch(function () {}); }); }

  /* ---------------- words ---------------- */
  function plain(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/&/g, " and ").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  /* letters the reader mixes up are made the same on both sides: 0/o, 1/l/i/|, 5/s, 8/b, rn/m, vv/w */
  function canon(k) {
    return k.replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/[1l|]/g, "i").replace(/5/g, "s").replace(/8/g, "b");
  }
  function osa(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      var lo = max + 1;
      for (j = 1; j <= b.length; j++) {
        var v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
        d[i][j] = v; if (v < lo) lo = v;
      }
      if (lo > max) return max + 1;
    }
    return d[a.length][b.length];
  }

  /* ---------------- what kind of product the pack says it is ---------------- */
  var GROUP = { skincare: "me", "makeup-beauty": "me", "body-shower": "me", haircare: "me", hygiene: "me", dental: "me",
    fragrance: "me", "period-menstrual": "me", "paper-hygiene": "home", "household-cleaning": "home", laundry: "home",
    "food-kitchen": "home", "pet-care": "pet", "pet-food": "pet", stationery: "other" };
  var KINDS = [
    ["haircare", "Hair colour", 3, ["hair colour", "hair color", "hair dye", "haircolour", "haircolor", "permanent colour", "permanent color", "permanent hair", "semi permanent", "colourant", "colorant", "colourants", "colorants", "grey coverage", "gray coverage", "root touch up", "nutrisse", "olia", "severe allergic reactions", "allergy alert test", "skin allergy test"]],
    ["haircare", "Hair colour", 2, ["allergic reactions"]],   // the warning printed on every hair dye: "hair colorants can cause severe allergic reactions"
    ["haircare", "Hair care", 3, ["shampoo", "hairspray", "hair spray", "dry shampoo", "hair mask", "hair oil", "hair serum", "mousse", "frizz", "curls", "scalp", "leave in", "styling gel", "heat protect"]],
    ["haircare", "Hair care", 1, ["hair", "permanent", "dye", "roots", "keratin", "conditioner", "blonde", "brunette", "shade"]],
    ["skincare", "Skincare", 3, ["moisturiser", "moisturizer", "face cream", "day cream", "night cream", "eye cream", "serum", "cleanser", "micellar", "toner", "sunscreen", "sun cream", "spf", "face mask", "sheet mask", "retinol", "hyaluronic", "niacinamide", "exfoliating"]],
    ["skincare", "Skincare", 1, ["skin", "face", "facial", "hydrating", "anti ageing", "anti aging", "wrinkle"]],
    ["makeup-beauty", "Make-up", 3, ["foundation", "concealer", "mascara", "lipstick", "lip gloss", "eyeliner", "eyeshadow", "eye shadow", "bronzer", "blusher", "highlighter", "primer", "setting spray", "nail polish", "nail varnish", "makeup", "make up", "palette", "contour"]],
    ["makeup-beauty", "Make-up", 1, ["lip", "lips", "lash", "lashes", "brow", "nail", "blush", "shimmer", "matte"]],
    ["body-shower", "Body and shower", 3, ["shower gel", "body wash", "bodywash", "bath foam", "bubble bath", "hand wash", "handwash", "body lotion", "body butter", "hand cream", "hand and nail", "nail cream", "moisturises hands", "moisturizes hands", "deodorant", "antiperspirant", "anti perspirant", "body spray", "shower cream"]],
    ["body-shower", "Body and shower", 1, ["shower", "body", "bath", "soap"]],
    ["dental", "Dental", 3, ["toothpaste", "mouthwash", "toothbrush", "floss", "fluoride", "whitening", "enamel"]],
    ["dental", "Dental", 1, ["teeth", "tooth", "gums", "breath"]],
    ["household-cleaning", "Cleaning", 3, ["washing up", "dishwasher", "disinfectant", "limescale", "surface cleaner", "multi purpose", "multipurpose", "toilet cleaner", "glass cleaner", "degreaser", "air freshener", "oven cleaner", "kills 99"]],
    ["household-cleaning", "Cleaning", 1, ["cleaner", "cleaning", "kitchen", "bathroom", "toilet", "surfaces", "germs", "bleach"]],
    ["laundry", "Laundry", 3, ["laundry", "detergent", "washing liquid", "washing powder", "non bio", "fabric conditioner", "fabric softener", "stain remover", "stain removal", "fast dissolving", "washes", "liquitabs", "capsules", "pods"]],
    ["laundry", "Laundry", 1, ["fabric", "bio", "whites", "softener"]],
    ["fragrance", "Fragrance", 3, ["eau de parfum", "eau de toilette", "cologne", "perfume"]],
    ["period-menstrual", "Period care", 3, ["tampon", "tampons", "sanitary", "period pants", "menstrual", "pantyliners", "panty liners"]],
    ["paper-hygiene", "Paper", 3, ["toilet tissue", "toilet roll", "kitchen roll", "facial tissues"]],
    ["pet-care", "Pet care", 3, ["dog food", "cat food", "for dogs", "for cats", "puppy", "kitten"]]
  ];
  function kindOf(text) {
    var score = {}, label = {}, lw = {}, best = null;
    KINDS.forEach(function (k) {
      k[3].forEach(function (p) {
        if (text.indexOf(" " + p + " ") === -1) return;
        score[k[0]] = (score[k[0]] || 0) + k[2];
        if (!label[k[0]] || k[2] > lw[k[0]]) { label[k[0]] = k[1]; lw[k[0]] = k[2]; }
      });
    });
    var cats = Object.keys(score).filter(function (c) { return score[c] >= 3; });
    cats.forEach(function (c) { if (!best || score[c] > score[best]) best = c; });
    var groups = {}; cats.forEach(function (c) { groups[GROUP[c] || c] = 1; });
    return { cats: cats, groups: groups, best: best, label: best ? label[best] : "", score: score };
  }
  var CF_RE = / (cruelty free|crueltyfree|leaping bunny|not tested on animals|never tested on animals|cruelty free international|against animal testing|peta approved)/;
  var VEGAN_RE = / (vegan|suitable for vegans|vegan society|certified vegan)( |$)/;
  /* "Not suitable for vegans" contains "suitable for vegans": any of these and the pack is never taken as saying vegan */
  var NOT_VEGAN_RE = / (not|non|isnt|unsuitable|nicht|pas|no) (suitable for |for |suitable to )?vegans?( |$)| (not|un)suitable for (vegans?|vegetarians?)( |$)| not vegan/;
  var NOT_NAME = {};
  ("warning warnings caution allergic allergy allergies reaction reactions contains contain avoid keep children child eyes eye " +
   "test read instructions directions cause causes can may irritation harmful damage professional use only before after " +
   "new improved with and for the of up to weeks week ml g pack free from our your all in by plus more less out of reach " +
   "see inside leaflet box kit includes").split(" ").forEach(function (w) { NOT_NAME[w] = 1; });

  /* ---------------- the brand index ---------------- */
  var IDX = null;
  var SHORT_SUFFIX = / (cosmetics|cosmetic|beauty|skincare|skin care|haircare|hair care|london|organics|organic|naturals|makeup|make up|paris|co|company|labs|botanicals|products|fragrances|laboratories|inc|ltd|international|professional)$/;
  function index(brands) {
    if (IDX && IDX.src === brands && IDX.n === brands.length) return IDX;
    var map = {};
    brands.forEach(function (b) {
      [b.name].concat(b.aliases || []).forEach(function (nm) {
        var w = plain(String(nm).replace(/\(.*?\)/g, " ")).replace(/^the /, ""), toks = w.split(" ").filter(Boolean);
        if (!toks.length) return;
        var pkey = toks.join(""), key = canon(pkey);
        if (key.length < 3) return;
        (map[key] = map[key] || []).push({ b: b, words: toks.length, toks: toks, key: key, pkey: pkey, main: nm === b.name });
      });
    });
    /* The pack often shows the name without "Cosmetics", "London", "Skincare" (BPERFECT for BPerfect Cosmetics):
       that shorter name counts too, but only when no other brand has it and it's distinctive (checked in match) */
    brands.forEach(function (b) {
      var w = plain(String(b.name).replace(/\(.*?\)/g, " ")).replace(/^the /, ""), s = w.replace(SHORT_SUFFIX, "");
      if (s === w) return;
      var toks = s.split(" ").filter(Boolean);
      if (!toks.length || /^(of|the|and|for|by|n)$/.test(toks[toks.length - 1])) return;
      var pkey = toks.join(""), key = canon(pkey);
      if (pkey.length < 4 || map[key]) return;
      map[key] = [{ b: b, words: toks.length, toks: toks, key: key, pkey: pkey, main: false, short: true }];
    });
    IDX = { src: brands, n: brands.length, map: map, keys: Object.keys(map) };
    return IDX;
  }

  /* ---------------- the brand ---------------- */
  function match(read, brands, opt) {
    opt = opt || {};
    var common = opt.common || {}, vision = read && read.engine === "vision";
    var idx = index(brands || []);
    var raw = ((read && read.words) || []).map(function (w) {
      var p = plain(String(w.text || "").replace(/([A-Za-z])[!|](?=[A-Za-z]|$)/g, "$1l")).replace(/ /g, "");   // "ARIE!": a ! or | at the end of a word is an l
      return { t: w.text, p: p, k: canon(p), h: w.h || 0, conf: w.conf || 0, x: w.x || 0, y: w.y || 0, w: w.w || (w.h || 0) * Math.max(1, p.length) * 0.6 };
    }).filter(function (w) { return w.p.length >= 1 && w.h > 0 && w.conf >= (vision ? 30 : 40); });
    // the two passes read many words twice: keep one of each, the surer one
    raw.sort(function (a, b) { return b.conf - a.conf; });
    var toks = [];
    raw.forEach(function (w) {
      var dup = toks.some(function (o) {
        if (o.p !== w.p) return false;   // only the same word read twice; a fragment ("Nu") never replaces the whole word ("Nutrisse")
        var ix = Math.max(0, Math.min(o.x + o.w, w.x + w.w) - Math.max(o.x, w.x)), iy = Math.max(0, Math.min(o.y + o.h, w.y + w.h) - Math.max(o.y, w.y));
        return ix * iy > 0.5 * Math.min(o.w * o.h, w.w * w.h);
      });
      if (!dup) toks.push(w);
    });
    // rows, top to bottom, then left to right within a row
    toks.sort(function (a, b) { return (a.y + a.h / 2) - (b.y + b.h / 2); });
    var rows = [];
    toks.forEach(function (w) {
      var cy = w.y + w.h / 2, r = rows.length ? rows[rows.length - 1] : null;
      if (r && Math.abs(cy - r.cy) < Math.max(r.h, w.h) * 0.5) { r.items.push(w); r.h = Math.max(r.h, w.h); }
      else rows.push({ cy: cy, h: w.h, items: [w] });
    });
    toks = [];
    rows.forEach(function (r, ri) { r.items.sort(function (a, b) { return a.x - b.x; }).forEach(function (w) { w.line = ri; toks.push(w); }); });
    var empty = { state: "none", candidates: [], top: null, category: "", categoryKey: "", claims: { cf: false, vegan: false }, guess: "" };
    if (!toks.length) return empty;
    var maxH = 0;
    toks.forEach(function (w) { if (w.p.length >= 2 && w.conf >= 50 && /[a-z]/.test(w.p) && w.h > maxH) maxH = w.h; });
    if (!maxH) maxH = Math.max.apply(null, toks.map(function (w) { return w.h; })) || 1;
    // "50WASHES" read as one word still says washes: numbers and letters are split apart for this
    var text = " " + toks.filter(function (w) { return w.conf >= 50; }).map(function (w) { return plain(w.t).replace(/([0-9])([a-z])/g, "$1 $2").replace(/([a-z])([0-9])/g, "$1 $2"); }).join(" ") + " ";
    var kind = kindOf(text);
    var claims = { cf: CF_RE.test(text), vegan: VEGAN_RE.test(text) && !NOT_VEGAN_RE.test(text) };
    /* 0: a distinctive name. 1: a name made only of everyday words ("Original Source"). 2: one everyday
       word, or 4 letters or fewer ("Bold", "Dove", "Simple"). */
    function level(e) {
      var all = !!common["*"];   // the everyday-words list hasn't loaded yet: treat every one-word name as everyday (more questions, never a guess)
      if (e.words === 1) return e.pkey.length <= 4 || all || common[e.pkey] ? 2 : 0;
      return e.toks.every(function (x) { return x.length <= 3 || all || common[x]; }) ? 1 : 0;
    }
    function isCommon(e) { return level(e) > 0; }
    function catFit(b) {
      var cats = b.category || [];
      if (!cats.length || !kind.cats.length) return 0;
      for (var i = 0; i < cats.length; i++) if (kind.cats.indexOf(cats[i]) !== -1) return 1;
      for (i = 0; i < cats.length; i++) if (kind.groups[GROUP[cats[i]] || cats[i]]) return 0;
      return -1;
    }
    var c = {}, ranges = {};
    function add(e, span, how) {
      var hs = 0, cs = 0;
      for (var i = span[0]; i <= span[1]; i++) { hs += toks[i].h; cs += toks[i].conf; }
      var n = span[1] - span[0] + 1, rel = Math.min(1, hs / n / maxH), conf = cs / n, cf = catFit(e.b), lv = level(e), com = lv > 0;
      var score = Math.pow(rel, 0.7) * (conf / 100) * (how === "exact" ? 1 : how === "joined" ? 0.85 : how === "near" ? 0.55 : 0.4) * (lv === 2 ? 0.5 : lv === 1 ? 0.8 : 1) *
        (e.words > 1 ? 1.15 : 1) * (cf === 1 ? 1.2 : cf === -1 ? 0.15 : 1);
      var s = e.b.slug, cur = c[s];
      if (!e.main && how === "exact") { ranges[s] = ranges[s] || {}; ranges[s][e.pkey] = 1; }
      if (cur && cur.score >= score) return;
      c[s] = { slug: s, name: e.b.name, brand: e.b, score: score, how: how, common: com, level: lv, pkey: e.pkey, main: e.main, cat: cf, rel: rel, conf: conf, span: span,
        conflict: claims.cf && e.b.tier === "bad" };
    }
    // whole names, from one to four words in a row; a name stacked over two lines ("Original / Source") counts too
    for (var i = 0; i < toks.length; i++) {
      var key = "";
      for (var n = 1; n <= 4 && i + n - 1 < toks.length; n++) {
        var w = toks[i + n - 1];
        if (n > 1) {
          var prev = toks[i + n - 2], ratio = w.h / (prev.h || 1), hh = Math.max(w.h, prev.h);
          if (ratio < 0.6 || ratio > 1.65) break;
          if (w.line === prev.line) { if (w.x - (prev.x + prev.w) > hh * 1.5) break; }
          else if (w.line - prev.line > 1 || w.y - (prev.y + prev.h) > hh * 0.9 || Math.min(w.x + w.w, prev.x + prev.w) - Math.max(w.x, prev.x) < Math.min(w.w, prev.w) * 0.3) break;
        }
        key += w.k;
        var hits = idx.map[key];
        if (hits) hits.forEach(function (e) { if (!(e.short && isCommon(e))) add(e, [i, i + n - 1], "exact"); });
      }
      // two names run together by the reader ("GARNIERNutrisse"): a distinctive name at the start of one word
      var t = toks[i];
      if (t.k.length >= 8) idx.keys.forEach(function (k) {
        if (k.length >= 6 && t.k.length > k.length && t.k.indexOf(k) === 0) idx.map[k].forEach(function (e) { if (!isCommon(e)) add(e, [i, i], "joined"); });
      });
    }
    // near misses (one or two letters out on long names): only ever offered as a question
    if (!Object.keys(c).some(function (s) { return !c[s].common; })) {
      toks.forEach(function (w, i) {
        if (w.k.length < 5 || w.conf < 50 || common[w.p]) return;   // "Lovely" is a word, not a misread brand
        idx.keys.forEach(function (k) {
          var lim = k.length >= 9 ? 2 : 1;
          if (k.length < 5 || Math.abs(k.length - w.k.length) > lim) return;
          var d = osa(k, w.k, lim);
          if (d >= 1 && d <= lim) idx.map[k].forEach(function (e) { if (!isCommon(e)) add(e, [i, i], "near"); });
        });
      });
    }
    /* Still nothing: a looser look, so the person gets "Is it one of these?" instead of a dead end. Two or
       three letters out on long names, or a long piece of a name ("utrisse" from Nutrisse). Only ever a question. */
    if (!Object.keys(c).length) {
      toks.forEach(function (w, i) {
        if (w.k.length < 6 || w.conf < 60 || common[w.p] || w.h < maxH * 0.12) return;
        idx.keys.forEach(function (k) {
          if (k.length < 6) return;
          var lim = k.length >= 11 ? 3 : k.length >= 7 ? 2 : 1, hit = false;
          if (Math.abs(k.length - w.k.length) <= lim && osa(k, w.k, lim) <= lim) hit = true;
          else if (w.k.length >= 6 && k.indexOf(w.k) !== -1 && w.k.length >= k.length * 0.7) hit = true;   // the start or end of the name was cut off
          else if (k.length >= 7 && w.k.indexOf(k) !== -1) hit = true;   // the name run into another word
          if (hit) idx.map[k].forEach(function (e) { if (!isCommon(e)) add(e, [i, i], "maybe"); });
        });
      });
    }
    var all = Object.keys(c).map(function (s) { return c[s]; }).sort(function (a, b) { return b.score - a.score; });
    /* A name read whole inside a longer brand name isn't another brand: "Tropic" in HAWAIIAN TROPIC, "Wild" in
       wet n wild, "Essence" in Desert Essence, "Billie" in Billie Eilish */
    all = all.filter(function (x) {
      return !all.some(function (y) {
        return y !== x && y.how === "exact" && y.span[0] <= x.span[0] && y.span[1] >= x.span[1] && y.span[1] - y.span[0] > x.span[1] - x.span[0];
      });
    });
    /* A short or everyday-word name ("all", "Bold") is only even asked about when it's big, clearly read, and the
       picture has other real words on it. Otherwise it's just a scrap read off a towel or the background. */
    var realWords = toks.filter(function (w) { return w.conf >= 70 && w.p.length >= 3 && (common[w.p] || common["*"]); }).length;
    var usable = all.filter(function (x) { return x.cat !== -1 && (x.level !== 2 || (x.rel >= 0.6 && x.conf >= 75 && realWords >= 2)); });
    /* Small print naming another brand ("with Lenor freshness" on a Bold box) is never the brand when a name
       three times its size was read: it isn't offered at all. */
    var bigRel = usable.reduce(function (m, x) { return Math.max(m, x.rel); }, 0);
    usable = usable.filter(function (x) { return !(bigRel >= 0.9 && x.rel < 0.35 && x.rel * 3 <= bigRel); });
    // the biggest, clearest name comes first (score already weighs size, how clearly it was read and the kind of product)
    var list = usable.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3);
    var top = list[0] || null, state = top ? "ask" : "none";
    if (top) {
      var minConf = vision ? 50 : read.engine === "paddle" ? 80 : 70, sure = (top.how === "exact" || top.how === "joined") && top.conf >= minConf && !top.conflict;
      /* An everyday word ("Bold", "Fairy", "Daz") is answered straight away only when it's the biggest writing on the
         pack, read clearly, with words around it that say it's that kind of product (washes, non bio...). */
      if (sure && top.level === 2) sure = top.rel >= 0.92 && top.cat === 1 && realWords >= 2 &&
        top.pkey.length >= (top.rel >= 0.97 && top.conf >= (vision ? 60 : 90) ? 3 : 5);
      else if (sure && top.level === 1) sure = top.rel >= 0.6;
      else if (sure) sure = top.rel >= 0.3;
      if (sure) {
        var rivals = usable.filter(function (x) {
          if (x.slug === top.slug) return false;
          if (top.level === 0 && x.level === 2) return false;   // a big distinctive name isn't shaken by an everyday word ("Bold" as a shade)
          if (x.rel < top.rel * 0.5) return false;   // nor by a name in writing half its size
          return x.score >= top.score * (top.level === 0 ? 0.6 : 0.5);
        });
        if (rivals.length) sure = false;
      }
      if (sure) state = "sure";
    }
    // what the product is: the biggest writing near the brand that isn't the brand, a warning or filler
    var used = {}, lines = {};
    if (top && top.span && top.main) for (var u = top.span[0]; u <= top.span[1]; u++) used[u] = 1;   // a range name ("Nutrisse") stays in the product's name
    var brandBits = top ? plain(top.name).split(" ") : [];
    toks.forEach(function (w, i) { (lines[w.line] = lines[w.line] || []).push({ w: w, i: i }); });
    var cand = Object.keys(lines).map(function (l) {
      var ws = lines[l], bad = ws.some(function (x) { return /^(warning|warnings|caution|allergic|allergy|allergies|reaction|reactions|contains|avoid|keep|children|test|instructions|directions|cause|causes|irritation|harmful)$/.test(plain(x.w.t)); });
      var keep = ws.filter(function (x) { var p = plain(x.w.t); return !used[x.i] && x.w.conf >= 60 && /^[a-z][a-z'+-]{2,}$/.test(p) && !NOT_NAME[p] && brandBits.indexOf(p) === -1 && (x.w.conf >= 88 || common["*"] || common[p]); });   // half-read words ("BOL") are left out
      var h = keep.length ? keep.reduce(function (s, x) { return s + x.w.h; }, 0) / keep.length : 0;
      return { line: +l, bad: bad, h: h, text: keep.map(function (x) { return x.w.t.replace(/[^\w'&+-]/g, ""); }).join(" ") };
    }).filter(function (x) { return !x.bad && x.text && x.h >= maxH * 0.3; }).sort(function (a, b) { return b.h - a.h; }).slice(0, 2)
      .sort(function (a, b) { return a.line - b.line; });
    // range names read on the pack come first ("Nutrisse"), then the rest, each word once
    var seen = {}, out = [];
    if (top) {
      var al = (top.brand.aliases || []).filter(function (a) { return ranges[top.slug] && ranges[top.slug][plain(a).replace(/ /g, "")]; });
      al.forEach(function (a) { a.split(" ").forEach(function (x) { var k = plain(x); if (k && !seen[k]) { seen[k] = 1; out.push(x); } }); });
    }
    cand.map(function (x) { return x.text; }).join(" ").split(" ").forEach(function (x) {
      var k = plain(x); if (!k || seen[k] || out.length >= 5) return;
      if (Object.keys(seen).some(function (s) { return s.length > k.length && (s.indexOf(k) === 0 || s.slice(-k.length) === k); })) return;   // "Nut" or "risse" when "Nutrisse" is already there
      seen[k] = 1; out.push(x);
    });
    var guess = out.slice(0, 5).join(" ");
    return {
      state: state,
      candidates: list.map(function (x) { return { slug: x.slug, name: x.name, brand: x.brand, score: x.score, how: x.how, level: x.level, cat: x.cat, rel: x.rel, conf: x.conf, conflict: x.conflict }; }),
      top: top ? { slug: top.slug, name: top.name, brand: top.brand, how: top.how, level: top.level, cat: top.cat, conflict: top.conflict } : null,
      ruledOut: all.filter(function (x) { return x.cat === -1; }).map(function (x) { return x.name; }),
      category: kind.label, categoryKey: kind.best || "", claims: claims, guess: guess, engine: read.engine
    };
  }

  var api = { peek: peek, read: read, readLines: readLines, readLinesWeb: readLinesWeb, warm: warm, match: match, hasNative: function () { return !!native(); }, _plain: plain, _canon: canon, _kindOf: kindOf };
  root.AHKFront = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
