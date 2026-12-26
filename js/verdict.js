/* One place for what the site says about a brand's vegan status, so the brand page, Brand check,
   the scanner, Ask and search all say the same thing. Used by the page builders (Node) and the
   checks in scripts/audit-consistency.js; the browser pages read the same vegan code from the data.

   The vegan code comes only from the brand list:
     cert     whole range certified vegan (veganBasis "certified")
     says     the brand says its whole range is vegan, no certification on file
     varies   some products are vegan
     no       not vegan
     unknown  not confirmed (or not checked yet) */
(function (root) {
  function esc(s) { return s ? String(s).split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;").split('"').join("&quot;") : ""; }
  var TIERS = { good: 1, check: 1, warn: 1, bad: 1, unverified: 1 };

  function vegan(b) {
    var v = b && b.vegan;
    if (v === "full") return b.veganBasis === "certified" ? "cert" : "says";
    if (v === "partial") return "varies";
    if (v === "no") return "no";
    return "unknown";
  }

  // The big answer on the brand page
  var HEAD = {
    warn: "Cruelty-free, but its owner isn't.",
    bad: "Tests on animals, or sells where it's required.",
    unverified: "Not certified either way, yet."
  };
  function headline(b) {
    if (b.tier === "unverified" && b.claim) return "Says it's cruelty-free. Not certified yet.";
    if (b.tier !== "good" && b.tier !== "check") return HEAD[b.tier] || HEAD.unverified;
    if (b.ownerNotCertified) return "Cruelty-free, but its owner isn't certified.";   // not the same as an owner that tests
    var v = vegan(b);
    if (v === "cert") return "Cruelty-free and vegan.";
    if (v === "says") return "Cruelty-free. Says it's vegan.";
    if (v === "varies") return "Cruelty-free. Vegan status varies by product.";
    if (v === "no") return "Cruelty-free, but not vegan.";
    return b.uncheckedOn ? "Cruelty-free. Vegan status not checked yet." : "Cruelty-free. Vegan status not confirmed yet.";
  }

  // The "Vegan" fact on the brand page
  function veganLine(b) {
    var v = vegan(b);
    if (v === "cert") return "Vegan, certified by " + esc(b.veganCert || "a vegan certifier");
    if (v === "says") return "Says it's vegan (its own word)";
    if (v === "varies") return b.veganCert ? "varies by product (some certified by " + esc(b.veganCert) + ")" : "varies by product";
    if (v === "no") return "not vegan";
    return b.uncheckedOn ? "not checked yet (as of " + b.uncheckedOn + ")" : "not yet confirmed";
  }

  // "Is X vegan?" on the brand page and in its search data
  function veganAnswer(b) {
    var n = esc(b.name), v = vegan(b), a;
    if (v === "cert") a = "Yes. " + n + " is certified vegan by " + esc(b.veganCert || "a vegan certifier") + ".";
    else if (v === "says") a = n + " says its products are vegan. That's its own word: I haven't found a vegan certification.";
    else if (b.certs && b.certs.vs) a = "Yes, for the products it has registered with The Vegan Society: the Vegan Trademark means vegan. Look for the sunflower logo on the pack.";
    else if (v === "varies") a = "Not everything. Some of " + n + "'s products are vegan and some aren't, so check the label." + (b.veganCert ? " Some are certified by " + esc(b.veganCert) + "." : "");
    else if (v === "no") a = "No. " + n + " isn't vegan.";
    else a = "Not confirmed yet. I haven't been able to check whether " + n + " is vegan.";
    if (b.tier === "bad" && (v === "cert" || v === "says" || v === "varies")) a += " A vegan product still isn't cruelty-free if the company tests on animals.";
    return a;
  }

  // The label on a Brand check card
  function cardLabel(b) {
    if (b.tier === "unverified") return b.claim ? "says it's cruelty-free, not certified" : "not certified";
    if (b.tier === "warn") return "cruelty-free itself, parent company isn't";
    if (b.tier === "bad") return "tested on animals";
    if (b.ownerNotCertified) return "cruelty-free, but its owner isn't certified";
    var v = vegan(b);
    if (v === "cert") return b.tier === "good" ? "fully cruelty-free &amp; vegan" : "cruelty-free &amp; vegan";
    if (v === "says") return "cruelty-free, says it's vegan";
    if (v === "varies") return "cruelty-free, check vegan status per product";
    if (v === "no") return "cruelty-free, not vegan";
    return "cruelty-free, vegan status not confirmed";
  }

  // The name without "Cosmetics", "London", "Skincare"... (BPerfect for BPerfect Cosmetics)
  var SUFFIX = / (cosmetics|cosmetic|beauty|skincare|skin care|haircare|hair care|london|organics|organic|naturals|makeup|make up|paris|co|company|labs|botanicals|products|fragrances|laboratories|inc|ltd|international|professional)$/;
  function shortName(name) {
    var w = String(name || "").replace(/\(.*?\)/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");
    var s = w.replace(SUFFIX, "");
    if (s === w || s.replace(/ /g, "").length < 4 || /(^| )(of|the|and|for|by|n)$/.test(s)) return "";
    return s;
  }

  /* Swaps match the budget (Ash, 17 Dec): a swap costs the same or less than the brand it replaces, closest price
     first. Price bands are £ to ££££. A brand with no price yet is never swapped for a ££££ one; a priced brand is
     only swapped for priced brands. */
  function band(p) { return /^\u00a3{1,4}$/.test(p || "") ? p.length : 0; }
  function swapFits(from, to) {
    var a = band(from && from.price), b = band(to && to.price);
    return a ? (b > 0 && b <= a) : b < 4;
  }
  function swapRank(from, to) {   // lower is better
    var a = band(from && from.price), b = band(to && to.price);
    return a ? a - b : (b ? b : 5);
  }

  var api = { TIERS: TIERS, swapFits: swapFits, swapRank: swapRank, vegan: vegan, headline: headline, veganLine: veganLine, veganAnswer: veganAnswer, cardLabel: cardLabel, shortName: shortName };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.AHKVerdict = api;
})(this);
