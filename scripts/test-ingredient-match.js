/* Run: node scripts/test-ingredient-match.js
   Real-world label wording the scanners must get right. Each case lists what must be flagged
   as animal ("animal"), as maybe ("maybe"), and what must NOT be flagged at all ("clean"). */
var m = require("../js/ingredient-match.js");
var dict = require("../data/ingredients.json");
function names(list, type){ return list.filter(function(e){ return e.type === type; }).map(function(e){ return e.name; }); }

var CASES = [
  { n: "shea butter by its Latin name is a plant", t: "Aqua, Butyrospermum Parkii Butter, Theobroma Cacao Seed Butter, Persea Gratissima Butter, Parfum", animal: [], maybe: [], clean: ["Butter"] },
  { n: "plain butter is still dairy", t: "Wheat Flour, Butter (Milk), Sugar, Salt", animal: ["Butter", "Milk"], maybe: [] },
  { n: "Oreo UK: may contain milk, soya and sunflower lecithin", t: "Wheat Flour, Sugar, Palm Oil, Rapeseed Oil, Fat Reduced Cocoa Powder 4.5%, Wheat Starch, Glucose-Fructose Syrup, Raising Agents (Potassium Hydrogen Carbonates, Ammonium Hydrogen Carbonates, Sodium Hydrogen Carbonates), Salt, Emulsifiers (Soya Lecithin, Sunflower Lecithin), Flavouring. May contain Milk.", animal: [], maybe: [], warned: ["Milk"] },
  { n: "Oreo OCR with line breaks", t: "Emulsifiers (Soya Lecithin, Sunflower\nLecithin), Flavouring. May\ncontain Milk", animal: [], maybe: [], warned: ["Milk"] },
  { n: "Oreo OCR, no full stop", t: "Salt, Emulsifiers (Soya Lecithin, Sunflower Lecithin), Flavouring May contain Milk", animal: [], maybe: [], warned: ["Milk"] },
  { n: "Oreo photo: MAY CONTANMILK (letters dropped, words glued)", t: "Salt, Emulsifier (Soya Lecithin, Sunflower Lecithin), Flavouring. MAY CONTANMILK", animal: [], maybe: [], warned: ["Milk"] },
  { n: "photo: maycontainmilk all glued", t: "Sugar, cocoa butter. maycontainmilk", animal: [], maybe: [], warned: ["Milk"] },
  { n: "photo: may contain mllk", t: "Sugar, cocoa mass. May contain mllk.", animal: [], maybe: [], warned: ["Milk"] },
  { n: "May as a month is left alone", t: "Oat flakes, honey 5%. Best before May 2027.", animal: ["Honey"], maybe: [] },
  { n: "Maybelline is left alone", t: "Maybelline mascara. Ingredients: Aqua, Cera Alba", animal: ["Beeswax"], maybe: [] },
  { n: "factory warning", t: "Sugar, cocoa butter, cocoa mass. Made in a factory that also handles milk, egg and nuts.", animal: [], maybe: [] },
  { n: "traces of", t: "Oats, sugar, sunflower oil. May contain traces of milk and egg.", animal: [], maybe: [] },
  { n: "not suitable for allergy", t: "Dark chocolate 70% (cocoa mass, sugar). Not suitable for milk allergy sufferers.", animal: [], maybe: [] },
  { n: "free from list", t: "Free from: milk, egg, gluten. Ingredients: rice flour, sugar, coconut oil.", animal: [], maybe: [] },
  { n: "dairy-free and egg-free claims", t: "Dairy-free, egg-free. Ingredients: oat drink, sugar.", animal: [], maybe: [] },
  { n: "real milk chocolate", t: "Sugar, cocoa butter, whole milk powder, cocoa mass, emulsifier (soya lecithin).", animal: ["Milk"], maybe: [] },
  { n: "UK allergen brackets", t: "Wheat flour, butter (milk), cream (milk), free range egg, sugar.", animal: ["Milk", "Butter", "Cream (dairy)", "Egg"], maybe: [] },
  { n: "whey powder", t: "Maize, sunflower oil, cheese flavour seasoning (whey powder (milk), salt).", animal: ["Whey", "Milk"], maybe: [] },
  { n: "caramel is not honey", t: "Sugar, glucose syrup, caramel colour, salt.", animal: [], maybe: [] },
  { n: "honey really there", t: "Oat flakes, honey 5%, sunflower oil.", animal: ["Honey"], maybe: [] },
  { n: "INCI Mel", t: "Aqua, Glycerin, Mel, Parfum", animal: ["Honey"], maybe: ["Glycerin"] },
  { n: "honeysuckle is a plant", t: "Aqua, Lonicera Caprifolium (Honeysuckle) Flower Extract, Citric Acid", animal: [], maybe: [] },
  { n: "veggie is not egg", t: "Veggie crisps: potato, beetroot, sunflower oil, salt", animal: [], maybe: [] },
  { n: "plant milks", t: "Water, coconut milk 20%, almond milk, oat milk, rice", animal: [], maybe: [] },
  { n: "plant butters", t: "Butyrospermum Parkii (Shea) Butter, Theobroma Cacao (Cocoa) Seed Butter, Mangifera Indica (Mango) Seed Butter", animal: [], maybe: [] },
  { n: "peanut butter and butter beans", t: "Peanut butter (peanuts, salt), butter beans, tomato", animal: [], maybe: [] },
  { n: "cleansing milk product name", t: "Gentle Cleansing Milk. Ingredients: Aqua, Caprylic/Capric Triglyceride, Cetearyl Alcohol", animal: [], maybe: ["Cetyl/Stearyl Alcohol"] },
  { n: "vegetable glycerin", t: "Aqua, Vegetable Glycerin, Glycerin (vegetable origin), Sodium Benzoate", animal: [], maybe: [] },
  { n: "plain glycerin is a maybe", t: "Aqua, Glycerin, Sodium Benzoate", animal: [], maybe: ["Glycerin"] },
  { n: "lecithins (sunflower)", t: "Emulsifier: lecithins (sunflower), salt", animal: [], maybe: [] },
  { n: "plain lecithin is a maybe", t: "Sugar, cocoa butter, emulsifier: lecithin, vanilla", animal: [], maybe: ["Lecithin"] },
  { n: "cetyl palmitate is not spermaceti", t: "Aqua, Cetyl Palmitate, Cetearyl Alcohol", animal: [], maybe: ["Cetyl/Stearyl Alcohol"] },
  { n: "carmine in make-up", t: "Ricinus Communis Seed Oil, Cera Alba, CI 75470", animal: ["Carmine (Cochineal)", "Beeswax"], maybe: [] },
  { n: "make-up shade list stays", t: "Talc, Mica. May contain (+/-): CI 77491, CI 75470, CI 77891.", animal: ["Carmine (Cochineal)"], maybe: [] },
  { n: "silky is not silk", t: "For silky smooth hair. Aqua, Behentrimonium Chloride", animal: [], maybe: [] },
  { n: "hydrolyzed silk", t: "Aqua, Hydrolyzed Silk, Parfum", animal: ["Silk"], maybe: [] },
  { n: "collagen boosting claim", t: "Collagen boosting serum with peptides. Aqua, Niacinamide, Palmitoyl Tripeptide-1", animal: [], maybe: [] },
  { n: "real collagen", t: "Aqua, Hydrolyzed Collagen, Glycerin", animal: ["Collagen"], maybe: ["Glycerin"] },
  { n: "OCR glued hydrolyzedkeratin", t: "Aqua,HydrolyzedKeratin,Parfum", animal: ["Keratin"], maybe: [] },
  { n: "Made in Turkey", t: "Made in Turkey. Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine", animal: [], maybe: [] },
  { n: "real turkey", t: "Turkey breast (88%), water, salt", animal: ["Meat, fish or animal derivatives"], maybe: [] },
  { n: "beef tomato and lambs lettuce", t: "Beef tomato, lamb's lettuce, olive oil", animal: [], maybe: [] },
  { n: "meat-free and chicken style", t: "Meat-free chicken style pieces: soya protein, wheat gluten", animal: [], maybe: [] },
  { n: "shellac on sweets", t: "Sugar, glucose syrup, glazing agent (shellac), colour (carmine)", animal: ["Shellac", "Carmine (Cochineal)"], maybe: [] },
  { n: "E numbers", t: "Sugar, gelling agent (pectin), E120, E904, E471", animal: ["Carmine (Cochineal)", "Shellac"], maybe: ["Mono- and diglycerides (E471)"] },
  { n: "E471 of plant origin", t: "Emulsifier: mono- and diglycerides of fatty acids (plant origin)", animal: [], maybe: [] },
  { n: "musk rose is a plant", t: "Aqua, Rosa Moschata (Musk Rose) Seed Oil", animal: [], maybe: [] },
  { n: "salmon pink shade", t: "Shade: Salmon Pink. Talc, Mica, CI 77491", animal: [], maybe: [] },
  { n: "isinglass in beer", t: "Water, malted barley, hops, yeast, isinglass", animal: ["Isinglass"], maybe: [] },
  { n: "algal omega-3", t: "Algal oil, omega-3 (from algae), vitamin D3 (from lichen)", animal: [], maybe: [] },
  { n: "vegan cheese", t: "Vegan cheese (coconut oil, starch), tomato", animal: [], maybe: [] },
  { n: "real cheese", t: "Wheat flour, mozzarella cheese (milk), tomato", animal: ["Milk", "Cheese"], maybe: [] },
  { n: "lanolin", t: "Lanolin, Paraffinum Liquidum, Petrolatum", animal: ["Lanolin"], maybe: [] },
  { n: "tallowate soap", t: "Sodium Tallowate, Sodium Cocoate, Aqua", animal: ["Tallow"], maybe: [] },
  { n: "paracetamol tablet, vegan", t: "Each tablet contains 500 mg paracetamol. Other ingredients: maize starch, povidone, potassium sorbate, talc, stearic acid (vegetable)", animal: [], maybe: [] },
  { n: "tablet with lactose and gelatin capsule", t: "Other ingredients: lactose monohydrate, magnesium stearate. Capsule shell: gelatin, titanium dioxide", animal: ["Lactose", "Gelatin"], maybe: ["Stearic Acid"] },
  { n: "heparin injection", t: "Each syringe contains enoxaparin sodium 40 mg (porcine intestinal mucosa)", animal: ["Heparin", "From cows, pigs, sheep or horses"], maybe: [] },
  { n: "joint supplement", t: "Glucosamine sulphate (from shellfish), chondroitin sulphate (bovine), vitamin C", animal: ["Chondroitin", "From cows, pigs, sheep or horses"], maybe: ["Glucosamine"] },
  { n: "gelatine sweets", t: "Glucose syrup, sugar, gelatine, dextrose", animal: ["Gelatin"], maybe: [] }
];

var fails = 0;
CASES.forEach(function(c){
  var r = m.analyse(c.t, dict), a = names(r.found, "animal").sort(), mb = names(r.found, "ambiguous").sort();
  var ok = JSON.stringify(a) === JSON.stringify(c.animal.slice().sort()) && JSON.stringify(mb) === JSON.stringify(c.maybe.slice().sort());
  if(c.warned) ok = ok && JSON.stringify(r.warned.map(function(e){ return e.name; })) === JSON.stringify(c.warned);
  if(!ok){ fails++; console.log("FAIL  " + c.n + "\n   animal " + JSON.stringify(a) + " (want " + JSON.stringify(c.animal) + ")\n   maybe  " + JSON.stringify(mb) + " (want " + JSON.stringify(c.maybe) + ")" + (c.warned ? "\n   warned " + JSON.stringify(r.warned.map(function(e){ return e.name; })) : "")); }
});
console.log((CASES.length - fails) + " of " + CASES.length + " passed");
process.exit(fails ? 1 : 0);
