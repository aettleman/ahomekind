/* a home kind: one ingredient matcher for every scanner (barcode, photo, typed).
   Used by scan.html and ingredient-check.html, and by the tests in scripts/test-ingredient-match.js.

   What it does, in order:
   1. Takes allergy warnings out first ("may contain milk", "made in a factory that also handles egg",
      "free from milk"). Those are about shared factories or what is NOT in the product, so they must
      never decide the verdict. They are handed back separately so the page can explain them.
   2. Matches whole words only, so "caramel" is not honey ("mel"), "veggie" is not egg,
      "honeysuckle" is not honey and "silky" is not silk.
   3. Skips plant versions: coconut milk, cocoa butter, soya lecithin, vegetable glycerin,
      "lecithins (sunflower)", "glycerine (vegetable origin)" and so on.
   4. Skips product-type words printed on packs: cleansing milk, body milk, face cream, milk thistle.
   5. Skips negations: "no milk", "milk-free", "dairy free", "egg alternative". */
(function(root){
"use strict";

/* words that, straight before an ingredient, mean the plant version */
var PLANT_BEFORE = ["coconut","almond","oat","oats","soy","soya","rice","cashew","hazelnut","pea","hemp","flax","macadamia","peanut","walnut","pistachio",
  "cocoa","cacao","shea","mango","kokum","murumuru","cupuacu","illipe","sal","avocado","olive","sunflower","rapeseed","canola","corn","maize","palm",
  "vegetable","plant","plants","botanical","vegan","dairy free","nut","seed","tiger nut","quinoa","sugarcane","amaranth","lichen","algae","algal",
  "microbial","fungal","mushroom","synthetic","nature identical","apple","lemon"];
/* words just after an ingredient (often in brackets) that mean the plant version */
var PLANT_AFTER = ["vegetable","vegetable origin","of vegetable origin","plant","plant origin","plant based","of plant origin","from plants","plant derived",
  "vegetable derived","soy","soya","sunflower","rapeseed","canola","palm","coconut","olive","corn","maize","lichen","algae","algal","fungal","microbial","synthetic","vegan","from algae","from algal oil","algae oil","algal oil","from lichen"];
/* words before that cancel it */
var NEG_BEFORE = ["no","non","without","free from","not","zero","nil","never","free of",
  "boosts","boost","boosting","supports","support","promotes","stimulates","increases","improves","protects","your","skins","skin s","own"];
/* words after that cancel it */
var NEG_AFTER = ["free","alternative","alternatives","substitute","substitutes","style","flavour","flavor","flavoured","flavored","flavouring","flavoring",
  "like","analogue","replacer","replacement","effect","look","finish","scented","scent","fragrance accord",
  "boosting","booster","boost","building","production","producing","support","supporting","stimulating","stimulation","synthesis","friendly"];

function norm(t){
  return String(t || "").toLowerCase()
    .replace(/[‘’‛']/g, "")
    .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}
/* the same, but list separators survive as a "," word so checks never run past the next ingredient */
function normList(t){
  return String(t || "").toLowerCase()
    .replace(/[‘’‛']/g, "")
    .replace(/[,;.:]+/g, " , ")
    .replace(/[^a-z0-9,]+/g, " ").replace(/\s+/g, " ").trim();
}

/* ---- 1. allergy and "free from" wording ---- */
var PRECAUTION_START = [
  /\b(?:may|might|could|can)\s+(?:also\s+)?contains?\b/gi,
  /\b(?:made|produced|manufactured|packed|prepared|processed|baked|blended|bottled|handled)\s+(?:in|on|at|using|with)\b[^.;\n]{0,40}?\b(?:factory|factories|facility|facilities|site|premises|kitchen|bakery|line|lines|environment|equipment)\b/gi,
  /\b(?:this\s+)?(?:factory|facility|site|kitchen|bakery|line)\s+(?:also\s+)?(?:handles|uses|processes)\b/gi,
  /\b(?:possible\s+|potential\s+)?traces?\s+of\b/gi,
  /\bnot\s+suitable\s+for\b(?=[^.;\n]{0,60}\ballerg)/gi,
  /\b(?:cannot|can\s*not|can'?t|unable\s+to)\s+guarantee\b/gi,
  /\bcross[\s-]*contaminat\w*/gi
];
var FREE_START = [ /\bfree\s+(?:from|of)\b\s*:?/gi ];
var FREE_WORD = /\b(?:dairy|milk|egg|eggs|lactose|gluten|nut|nuts|peanut|soy|soya|fragrance|alcohol|paraben|parabens|sulphate|sulfate|sls|cruelty|palm\s+oil|meat|gelatine|gelatin|animal|honey|beeswax|lanolin|silicone)\s*[-‐‑ ]\s*free\b/gi;
/* a warning runs until a full stop, semicolon or the word "ingredients", or 140 characters at most */
function cutFrom(text, start){
  var rest = text.slice(start), m = rest.slice(1).search(/[.;]|\bingredients?\b|\ballergy\b|\bstorage\b|\bstore\b|\bbest before\b/i);
  var end = m === -1 ? Math.min(rest.length, 140) : Math.min(m + 1, 140);
  return end;
}
function strip(text, starts, out){
  starts.forEach(function(re){
    var m, guard = 0;
    re.lastIndex = 0;
    while((m = re.exec(text)) && guard++ < 50){
      var len = cutFrom(text, m.index), piece = text.substr(m.index, len);
      /* "may contain (+/-): CI 75470" on make-up is the list of shade colours, not an allergy warning, so it stays */
      if(/\+\s*\/\s*-|\bci\s*\d{5}/i.test(piece)){ re.lastIndex = m.index + m[0].length; continue; }
      out.push(piece.trim());
      text = text.slice(0, m.index) + " . " + text.slice(m.index + len);
      re.lastIndex = m.index + 3;
    }
  });
  return text;
}
/* Photos: the reader often drops a letter or glues words in small print, e.g. "MAY CONTANMILK".
   Only the "may contain <allergen>" wording is repaired, nothing else is guessed. */
var ALLERGENS = ["milk", "egg", "eggs", "nuts", "nut", "peanuts", "peanut", "soya", "soy", "sesame", "mustard", "celery", "wheat",
  "gluten", "lupin", "fish", "crustaceans", "molluscs", "sulphites", "barley", "oats", "almonds", "hazelnuts", "cereals"];
function lev(a, b){
  var m = a.length, n = b.length, d = [], i, j;
  for(i = 0; i <= m; i++){ d[i] = [i]; }
  for(j = 1; j <= n; j++){ d[0][j] = j; }
  for(i = 1; i <= m; i++) for(j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1, d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[m][n];
}
function repairOCR(raw){
  return String(raw || "").replace(/\bmay\s*(also\s*)?([a-z01]{4,24})/gi, function(whole, also, w){
    var lw = w.toLowerCase().replace(/1/g, "i").replace(/0/g, "o");
    for(var cut = 5; cut <= Math.min(9, lw.length); cut++){
      var head = lw.slice(0, cut), tail = lw.slice(cut).replace(/rn/g, "m");
      if(lev(head, "contain") > 2 && lev(head, "contains") > 2) continue;
      if(!tail) return "may " + (also ? "also " : "") + "contain";
      for(var k = 0; k < ALLERGENS.length; k++){
        var a = ALLERGENS[k];
        if(lev(tail, a) <= (a.length > 4 ? 1 : 0)) return "may " + (also ? "also " : "") + "contain " + a;
      }
    }
    return whole;
  }).replace(/\b(may\s+(?:also\s+)?contains?\s+(?:traces?\s+of\s+)?)([a-z01]{3,12})\b/gi, function(whole, lead, w){
    var lw = w.toLowerCase().replace(/1/g, "l").replace(/0/g, "o").replace(/rn/g, "m");
    if(ALLERGENS.indexOf(lw) !== -1) return whole;
    for(var k = 0; k < ALLERGENS.length; k++){
      var a = ALLERGENS[k];
      if(a.length > 3 && lev(lw, a) <= 1 && lw[0] === a[0]) return lead + a;
    }
    return whole;
  });
}
function pullWarnings(raw){
  var text = repairOCR(String(raw || "")).replace(/\r/g, "")
    .replace(/(\w)[-­]\n(\w)/g, "$1$2")      // words split over a line end by a hyphen
    .replace(/\n+/g, " ");
  var precautions = [], freeFrom = [];
  text = strip(text, PRECAUTION_START, precautions);
  text = strip(text, FREE_START, freeFrom);
  text = text.replace(FREE_WORD, function(m){ freeFrom.push(m.trim()); return " . "; });
  return { text: text, precautions: precautions, freeFrom: freeFrom };
}

/* ---- 2-5. whole-word matching with plant / product-type / negation checks ---- */
function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function endsWithAny(before, list){
  for(var i = 0; i < list.length; i++){ var w = list[i]; if(before === w || before.slice(-(w.length + 1)) === " " + w) return true; }
  return false;
}
function startsWithAny(after, list){
  for(var i = 0; i < list.length; i++){ var w = list[i]; if(after === w || after.indexOf(w + " ") === 0) return true; }
  return false;
}
function occurrenceCounts(entry, text, idx, len){
  var before = text.slice(0, idx).trim(), after = text.slice(idx + len).trim();
  var span = text.slice(Math.max(0, idx - 40), idx + len + 40);
  var i;
  /* product-type and plant phrases listed on the entry itself */
  var nots = entry.not || [];
  for(i = 0; i < nots.length; i++){
    var p = norm(nots[i]), from = Math.max(0, idx - 40), at = -1;
    while((at = text.indexOf(p, from)) !== -1 && at <= idx){
      if(at + p.length >= idx + len) return false;
      from = at + 1;
    }
  }
  /* only look as far as the next comma, so "lecithin, sunflower oil" is not read as sunflower lecithin */
  var upto = after.split(" ,")[0].split(",")[0].trim();
  if(endsWithAny(before, NEG_BEFORE)) return false;
  if(startsWithAny(upto, NEG_AFTER) && !/^free range\b/.test(upto)) return false;
  if(entry.plantCheck !== false){
    if(endsWithAny(before, PLANT_BEFORE.concat(entry.plantBefore || []))) return false;
    var next = " " + upto.split(" ").slice(0, 6).join(" ") + " ", pa = PLANT_AFTER.concat(entry.plantAfter || []);
    for(i = 0; i < pa.length; i++) if(next.indexOf(" " + pa[i] + " ") !== -1) return false;
  }
  return true;
}
function termHit(entry, term, text, compact){
  var t = norm(term);
  if(!t) return false;
  var re = new RegExp("(^| )" + esc(t) + (t.length > 3 && !/[0-9]$/.test(t) ? "(?:s|es)?" : "") + "(?= |$)", "g"), m;
  while((m = re.exec(text))){
    var idx = m.index + m[1].length;
    if(occurrenceCounts(entry, text, idx, m[0].length - m[1].length)) return true;
  }
  /* OCR often glues words together ("hydrolyzedcollagen"): multi-word terms only, long enough to be safe */
  if(t.indexOf(" ") !== -1){
    var ct = t.replace(/ /g, "");
    /* only when the words really are stuck together in one run of letters */
    if(ct.length >= 9 && text.split(" ").some(function(tok){ return tok.indexOf(ct) !== -1; })) return true;
  }
  return false;
}

function analyse(raw, dict){
  var w = pullWarnings(raw);
  var text = normList(w.text), compact = text.replace(/[ ,]/g, "");
  var found = [];
  (dict || []).forEach(function(entry){
    var terms = entry.terms || [];
    for(var i = 0; i < terms.length; i++){
      if(termHit(entry, terms[i], text, compact)){ found.push(entry); return; }
    }
  });
  /* what the warnings mention, so the page can say "the label says may contain milk" */
  var warned = [];
  w.precautions.forEach(function(p){
    var pt = norm(p), pc = pt.replace(/ /g, "");
    (dict || []).forEach(function(entry){
      if(entry.type !== "animal" || warned.indexOf(entry) !== -1) return;
      for(var i = 0; i < entry.terms.length; i++){
        var t = norm(entry.terms[i]);
        if(t && new RegExp("(^| )" + esc(t) + "(?:s|es)?( |$)").test(pt)){ warned.push(entry); return; }
      }
    });
  });
  return { found: found, precautions: w.precautions, freeFrom: w.freeFrom, warned: warned, cleaned: w.text };
}

var api = { analyse: analyse, pullWarnings: pullWarnings, norm: norm, repairOCR: repairOCR };
if(typeof module !== "undefined" && module.exports) module.exports = api;
root.AHKIngredients = api;
})(typeof window !== "undefined" ? window : this);
