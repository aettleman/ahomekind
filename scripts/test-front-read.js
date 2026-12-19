/* Run: node scripts/test-front-read.js
   What the scanner must decide from the words it reads on the front of a pack. Each case is the words
   with their size (height in pixels) and how sure the reader was (0-100). "sure" means it answers
   straight away; "ask" means it asks "Is it one of these?"; "none" means it found no brand. */
var F = require("../js/front-read.js");
var fs = require("fs"), path = require("path");
var B = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/brands-lite.json"), "utf8"));
var common = {}; JSON.parse(fs.readFileSync(path.join(__dirname, "../data/front-words.json"), "utf8")).common.forEach(function (w) { common[w] = 1; });
function W(lines) {   // [[text, height, conf], ...] one entry per line of the pack
  var words = [], y = 0;
  lines.forEach(function (l) {
    var h = l[1], x = 20;
    String(l[0]).split(" ").forEach(function (t) { var w = t.length * h * 0.62; words.push({ text: t, h: h, w: w, conf: l[2] == null ? 90 : l[2], x: x, y: y }); x += w + h * 0.35; });
    y += h * 1.35;
  });
  return { words: words, engine: "tesseract" };
}
function P(lines) {   // the in-browser reader (PaddleOCR): [[text, height, conf], ...]
  var r = W(lines.map(function (l) { return [l[0], l[1], l[2]]; })); r.engine = "paddle"; return r;
}
var CASES = [
  { n: "Ash's Garnier hair dye: GARNIER read, 'Bold' shade and the allergy warning ignored", w: W([["GARNIER", 60], ["Nutrisse", 90], ["ULTRA COLOR", 40], ["BOLD", 70], ["Bold vibrant brown", 30], ["Permanent hair colour", 22], ["COLOUR BOND", 26], ["VEGAN FORMULA", 20], ["CAN CAUSE ALLERGIC REACTIONS", 14]]), state: "sure", top: "Garnier", vegan: true, notName: /allergic|reactions/i },
  { n: "Garnier box, logo not read but 'Nutrisse' is", w: W([["Nutrisse", 90], ["ULTRA COLOR", 40], ["BOLD", 70], ["Permanent hair colour", 22]]), state: "sure", top: "Garnier" },
  { n: "Garnier box, neither name read, hair words read: 'Bold' (laundry) is ruled out", w: W([["ULTRA COLOR", 40], ["BOLD", 70], ["Permanent hair colour", 22], ["CAN CAUSE ALLERGIC REACTIONS", 14]]), state: "none" },
  { n: "Garnier box, only 'BOLD' read and nothing else: not even asked (no other real words)", w: W([["BOLD", 70], ["4.0", 90]]), state: "none" },
  { n: "Camera on a blanket: a scrap read as 'all' is never offered", w: W([["all", 60, 72], ["~", 30, 40], ["ii", 20, 45]]), state: "none" },
  { n: "Bold washing liquid: the biggest writing, with laundry words round it, is answered straight away", w: W([["Bold", 100], ["2in1 washing liquid", 30], ["35 washes", 24]]), state: "sure", top: "Bold" },
  { n: "Ash's Bold box at Asda (real read): 'and Lenor Freshness' in small print isn't offered", w: P([["44 WASHES", 55, 94], ["Outdoor freshness that lasts", 24, 95], ["Bold", 142, 100], ["FAST DISSOLVING", 31, 97], ["Built-in Stain Remover", 20, 98], ["and Lenor Freshness", 17, 96]]), state: "sure", top: "Bold" },
  { n: "Ash's Bold box, '50WASHES' read as one word: still laundry", w: P([["50WASHES", 50, 98], ["Bold", 128, 99], ["Bold", 56, 91]]), state: "sure", top: "Bold" },
  { n: "Ariel with 'a touch of Lenor' in small print: Ariel", w: P([["65 WASHES", 58, 95], ["ARIEL", 71, 98], ["FAST DISSOLVING", 30, 96], ["with a touch of Lenor", 14, 95]]), state: "sure", top: "Ariel" },
  { n: "Ariel logo read as 'ARIE!' (real read): the ! is an l", w: P([["65WASHES", 44, 99], ["Tough stain removal", 26, 99], ["ARIE!", 72, 90], ["FAST DISSOLVING", 34, 96]]), state: "sure", top: "Ariel" },
  { n: "Daz washing powder: a 3-letter name, biggest writing, laundry words", w: P([["MEGA PACK", 40, 95], ["DAZ", 150, 99], ["Cleaning & freshness", 22, 95], ["washing powder", 20, 95]]), state: "sure", top: "Daz" },
  { n: "Bold with nothing saying what the product is: asked, not answered", w: W([["Bold", 100], ["outdoor freshness", 30]]), state: "ask", top: "Bold" },
  { n: "Simple moisturiser: everyday word, biggest writing, skincare words fit", w: W([["Simple", 100], ["Kind to Skin", 40], ["Hydrating Light Moisturiser", 30]]), state: "sure", top: "Simple" },
  { n: "Simple brand mentioned small on a shampoo: not taken", w: W([["Shampoo", 100], ["simple and gentle", 20]]), state: "none" },
  { n: "The Body Shop body butter", w: W([["THE BODY SHOP", 80], ["Shea", 50], ["Body Butter", 40]]), state: "sure", top: "The Body Shop" },
  { n: "Original Source stacked over two lines", w: W([["Original", 70], ["Source", 70], ["Mint & Tea Tree", 40], ["shower gel", 20]]), state: "sure", top: "Original Source" },
  { n: "Reader mixes l and I: GARNlER", w: W([["GARNlER", 60], ["Nutrisse", 30, 30], ["hair colour", 20]]), state: "sure", top: "Garnier" },
  { n: "One letter wrong: GARMIER is asked about, never answered", w: W([["GARMIER", 60], ["hair colour", 20]]), state: "ask", top: "Garnier" },
  { n: "Pack says cruelty-free but the name read tests on animals: ask", w: W([["Pantene", 80], ["Pro-V", 40], ["shampoo", 30], ["cruelty free", 14]]), state: "ask" },
  { n: "Two distinctive names, both big: ask", w: W([["Garnier", 80], ["Nivea", 75], ["skin", 20]]), state: "ask" },
  { n: "No brand at all", w: W([["Lovely", 80], ["hand cream", 30]]), state: "none" },
  { n: "Unsure reader (low confidence) on the brand: ask", w: W([["Garnier", 70, 55], ["hair colour", 20]]), state: "ask", top: "Garnier" },
  { n: "'Not suitable for vegans' on the pack is never read as saying vegan", w: W([["GARNIER", 60], ["Ultimate Blends", 40], ["Honey Treasures", 36], ["shampoo", 20], ["Not suitable for vegans", 14]]), state: "sure", top: "Garnier", vegan: false },
  { n: "'Vegan formula' on the pack is read as saying vegan", w: W([["GARNIER", 60], ["Nutrisse", 90], ["Permanent hair colour", 22], ["VEGAN FORMULA", 16]]), state: "sure", top: "Garnier", vegan: true },
  { n: "Superdrug hand cream, script logo read one letter out by the in-browser reader: 'Is it Superdrug?'", w: P([["STRENGTHENS", 89, 100], ["NAILS", 163, 99], ["&MOISTURISES", 70, 98], ["HANDS", 67, 97], ["Superdhrug", 61, 87], ["HAND& NAIL CREAM", 49, 98]]), state: "ask", top: "Superdrug" },
  { n: "Superdrug logo read cleanly: answered", w: P([["STRENGTHENS", 89, 100], ["NAILS", 163, 99], ["Superdrug", 61, 92], ["HAND& NAIL CREAM", 49, 98]]), state: "sure", top: "Superdrug" },
  { n: "In-browser reader, unsure of the brand word (conf 72): ask", w: P([["GARNIER", 140, 72], ["Nutrisse", 180, 60], ["Permanent haircolour", 99, 91]]), state: "ask", top: "Garnier" },
  { n: "Revolution make-up: 'Revolution' is an everyday word, big and make-up words fit", w: W([["Revolution", 100], ["IRL Filter Foundation", 30]]), state: "sure", top: "Revolution Beauty" },
  { n: "BPerfect lip liner: the pack says BPERFECT, the list says BPerfect Cosmetics", w: P([["BPERFECT", 100, 97], ["Lip liner", 30, 95]]), state: "sure", top: "BPerfect Cosmetics" },
  { n: "Hawaiian Tropic sun cream: never Tropic Skincare", w: P([["HAWAIIAN TROPIC", 80, 97], ["sun cream SPF 30", 30, 95]]), state: "sure", top: "Hawaiian Tropic" },
  { n: "Tropic Skincare: the pack just says Tropic", w: P([["Tropic", 90, 97], ["skin smoothie", 30, 95]]), state: "sure", top: "Tropic Skincare" },
  { n: "Desert Essence: not asked about essence", w: P([["Desert Essence", 70, 97], ["shampoo", 30, 95]]), state: "sure", top: "Desert Essence" },
  { n: "Billie Eilish perfume: not the razor brand Billie", w: P([["Billie Eilish", 70, 97], ["eau de parfum", 20, 95]]), state: "sure", top: "Billie Eilish Fragrances" }
];
var bad = 0;
CASES.forEach(function (c) {
  var m = F.match(c.w, B, { common: common }), errs = [];
  if (m.state !== c.state) errs.push("state " + m.state + " (want " + c.state + ")");
  if (c.top && (!m.top || m.top.name !== c.top)) errs.push("top " + (m.top && m.top.name) + " (want " + c.top + ")");
  if (c.vegan != null && m.claims.vegan !== c.vegan) errs.push("vegan claim " + m.claims.vegan);
  if (c.notName && c.notName.test(m.guess)) errs.push("product name taken from a warning: " + m.guess);
  console.log((errs.length ? "FAIL  " : "ok    ") + c.n + (errs.length ? "\n      " + errs.join("; ") : "") + "\n      -> " + m.state + " " + (m.top ? m.top.name : "-") + " | asks: " + m.candidates.map(function (x) { return x.name; }).join(", ") + (m.ruledOut.length ? " | ruled out: " + m.ruledOut.join(", ") : "") + " | kind: " + m.category + " | name: " + m.guess);
  if (errs.length) bad++;
});
console.log((CASES.length - bad) + " of " + CASES.length + " passed");
process.exit(bad ? 1 : 0);
