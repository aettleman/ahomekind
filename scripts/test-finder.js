/* Run: node scripts/test-finder.js   Checks that the product finder understands what people type, and never shows anything it can't back up. */
var fs = require("fs"), path = require("path"), vm = require("vm"), ROOT = path.join(__dirname, "..");
var rd = function (f) { return fs.readFileSync(path.join(ROOT, f), "utf8"); }, V = require("../js/verdict.js");
var ctx = { window: { AHKVerdict: V }, document: { getElementById: function () { return null; } }, console: console, fetch: function (u) { return Promise.resolve({ ok: true, json: function () { return Promise.resolve(JSON.parse(rd(u.replace(/^\//, "")))); } }); } };
ctx.window.fetch = ctx.fetch; vm.createContext(ctx); vm.runInContext(rd("js/finder.js"), ctx);
var F = ctx.window.AHKFinder, good = 0, bad = [];
function is(n, ok, got) { if (ok) good++; else bad.push(n + (got === undefined ? "" : "  got: " + got)); }
/* what they type | the kinds that would be right, any of them first | what else should be true */
var T = `shampoo|shampoo
shampoos|shampoo
micellar water|micellar
mascara|mascara
mascera|mascara
masacra|mascara
condishioner|conditioner
deoderant|deodorant
deodrant|deodorant
moisterizer|moisturiser
exfoliater|exfoliator
tothpaste|toothpaste
greasy hair|shampoo
my hair is so greasy|shampoo
my hair is falling out|scalp
frizz|conditioner hair-styling
curly hair|curl
dry hair|hair-mask conditioner
dandruff|scalp shampoo
head and shoulders|shampoo scalp|brand
head & sholders|shampoo scalp
grey hair|hair-colour
pink hair dye|hair-colour|att pink
purple shampoo|shampoo
hair straighteners|heat-protect
nail varnish|nail
fake nails|false-nails
gel nails|nail false-nails
nail varnish remover|nail-remover
red lipstick|lipstick|att red
lip gloss|lip-gloss
chapped lips|lip-balm
vaseline|lip-balm|brand
lash glue|false-lashes
eyebrow pencil|brow
make up|foundation mascara
make up wipes|makeup-remover
take my makeup off|makeup-remover
concealer for dark circles|concealer
foundation for dark skin|foundation
bronzer|bronzer
setting spray|setting-spray
wedding|setting-spray lipstick
halloween|glitter
spots|spot
acne|spot
face wash for acne|cleanser
blackheads|exfoliator
wrinkles|retinol
anti aging cream|retinol
retinol|retinol
vitamin c serum|vitamin-c
hyaluronic acid|serum
dry skin|body-lotion moisturiser
dry skin on my face|moisturiser body-lotion
moisturizer for oily skin|moisturiser
eczema|body-lotion moisturiser
cracked hands|hand-cream
cracked heels|foot-care
smelly feet|foot-care
smelly trainers|foot-care fabric-spray
something for my smelly trainers|foot-care fabric-spray
body wash|shower
shower gel for men|shower|att men
dove body wash|shower|brand
dove|soap shower|brand
soap|soap
bar of soap|soap
hand soap refill|hand-wash|att refill
bath bomb|bubble-bath
lush bath bombs|bubble-bath|brand
epsom salts|bubble-bath
bo|deodorant
sweaty|deodorant
lynx africa|body-mist deodorant|brand
sure|deodorant|brand
perfume|fragrance
aftershave|fragrance
dior sauvage|fragrance
toothpaste|toothpaste
kids toothpaste|toothpaste|att kids
toothpaste for kids|toothpaste|att kids
colgate|toothpaste|brand
bad breath|mouthwash toothpaste
floss|floss
electric toothbrush|toothbrush
razor|razor
shaving cream for legs|shaving-foam
beard oil|beard
ingrown hairs|aftershave-balm
sun cream|spf
factor 50|spf
sunscreen for kids|spf|att kids
holiday|spf
fake tan|fake-tan
fake tan for pale skin|fake-tan
after sun|after-sun
sunburn|after-sun
tampons|period
sanitary towels|period
tampax|period|brand
loo roll|loo-roll
andrex|loo-roll
nappy cream|nappy-cream
sudocrem|nappy-cream
baby shampoo|baby-wash
new baby|baby-wash baby-skin
washing powder|laundry
non bio|laundry
fairy non bio|laundry|brand
persil|laundry|brand
fabric softener|fabric-conditioner
lenor|fabric-conditioner
red wine on carpet|stain-remover floor
vanish|stain-remover
washing up liquid|washing-up
fairy liquid|washing-up|brand
dishwasher tablets|dishwasher
finish|dishwasher|brand
bleach|toilet-cleaner
domestos|toilet-cleaner|brand
toilet cleaner|toilet-cleaner
black mould in the bathroom|bathroom-cleaner
limescale on taps|bathroom-cleaner
oven cleaner|kitchen-cleaner
burnt pan|kitchen-cleaner washing-up
grease on hob|kitchen-cleaner
blocked sink|drain
window cleaner|glass
zoflora|cleaning
floor cleaner|floor
sponge|sponge
candle|candle
lavender candle|candle
smelly house|room-spray
air freshener|diffuser room-spray
febreze|room-spray fabric-spray
incense|essential-oil
cant sleep|pillow
dog shampoo|dog-shampoo
i need something for my itchy dog|dog-shampoo
fox poo|dog-shampoo
gift for my mum|gift-set
xmas|gift-set
secret santa|gift-set
coconut shampoo|shampoo
unicorn|glitter
elf|makeup-brush mascara foundation-primer|brand
elf mascara|mascara|brand
noughty shampoo|shampoo|brand
the body shop|body-butter|brand
body shop shower gel|shower|brand
tattoo aftercare|balm
midges|balm
menopause|face-mist
hangover|eye-patches
teenager|spot
plastic free|shampoo-bar
what can i use instead of vanish|stain-remover`.split("\n");
F.words().then(function () {
  T.forEach(function (l) { var a = l.split("|"), r = F.understand(a[0]), k = r.kinds[0]; is("'" + a[0] + "'", a[1].split(" ").indexOf(k) > -1, k + (r.out ? " (" + r.out + ")" : ""));
    if (a[2] === "brand") is("'" + a[0] + "' names a brand", !!(r.brand || r.fam)); if (/^att /.test(a[2] || "")) is("'" + a[0] + "' keeps '" + a[2].slice(4) + "'", r.att === a[2].slice(4), r.att); });
  ["cheese|food", "oat milk|food", "coco pops|food", "paracetamol|med", "iphone|tech", "trousers|wear"].forEach(function (l) { var a = l.split("|"), r = F.understand(a[0]); is("'" + a[0] + "' isn't something I list", r.out === a[1] && !r.kinds.length, r.out + " " + r.kinds); });
  ["asdfgh", "qwertyuiop", "vegan", ""].forEach(function (q) { var r = F.understand(q); is("'" + q + "' finds nothing", !r.kinds.length && !r.out, r.kinds.join()); });
  // every kind can be reached by its own name, by its plural, and by the name the scanner's swaps use for it
  var D = F.data(); D.types.forEach(function (t) { is("'" + t.label + "' finds itself", F.understand(t.label).kinds[0] === t.id, F.understand(t.label).kinds[0]); (t.words || []).forEach(function (w) { is("'" + w + "' (" + t.id + ") finds something", F.understand(w).kinds.length > 0); }); });
  JSON.parse(rd("data/swaps.json")).types.forEach(function (t) { var k = F.understand(t.label).kinds; is("the swaps link '" + t.label + "'", k.slice(0, 3).indexOf(t.id) > -1, k.slice(0, 3).join()); });
  // Ask only answers for whole product names
  is("Ask: micellar water", (F.match("i need micellar water", true)[0] || {}).id === "micellar"); is("Ask: not for a brand question", !F.match("is dove cruelty free", true).length, F.match("is dove cruelty free", true).map(function (x) { return x.id; }).join());
  // nothing shown that can't be backed up
  return Promise.all(D.types.map(function (t) { return F.listFor(t.id, {}).then(function (L) {
    is(t.label + " has something to show", L.some(function (x) { return x.v !== "unsure"; }));
    L.forEach(function (x) { if (!/^(good|check|warn)$/.test(x.b.tier)) bad.push(x.b.name + " in " + t.id + " isn't certified cruelty-free"); if ((x.v === "cert" || x.v === "says") && x.b.vegan !== "full") bad.push(x.b.name + " isn't all vegan");
      x.items.forEach(function (i) { if (!i[0] || /[<>\u2014]|&[a-z]+;|undefined/.test(i[0]) || i[0].length > 82) bad.push("odd product name in " + t.id + ": " + x.b.name + ": " + i[0]); }); });
  }); }));
}).then(function () { bad.forEach(function (b) { console.log("  WRONG " + b); }); console.log(good + " of " + (good + bad.length) + " passed"); process.exit(bad.length ? 1 : 0); });
