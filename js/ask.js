/* Ask: a question box that answers from Ash's own written, sourced answers. Not a chatbot: nothing is
   generated, nothing is sent anywhere. Brand and ingredient questions are looked up in the site's own data.
   Usage: <div data-ask></div> <script src="/js/ask.js"></script>   (or AHKAsk(element)) */
(function(){
var SRC = {
  awc:['Animal Welfare Committee, 2023','https://assets.publishing.service.gov.uk/media/65eae6e062ff48ff7487b270/AWC_Opinion_on_chick_culling_alternatives.pdf'],
  bsas:['British Society of Animal Science','https://www.bsas.org.uk/news/the-issue-of-dairy-cow-calf-separation'],
  fsa:['Food Standards Agency, 2024','https://assets.publishing.service.gov.uk/media/67c5cf0e750837d7604dbdbf/25-02-14_Slaughter_Sector_Survey_2024__REVISED_.pdf'],
  awcPig:['Animal Welfare Committee, 2025','https://www.gov.uk/government/publications/opinion-on-carbon-dioxide-gas-stunning-of-pigs-and-alternative-methods/opinion-on-the-welfare-impacts-on-pigs-of-high-concentration-co2-gas-stunning-and-of-potential-alternative-stunning-methods'],
  rspca:['RSPCA','https://www.rspca.org.uk/adviceandwelfare/farm/meatchickens'],
  rspcaPig:['RSPCA, pigs','https://www.rspca.org.uk/documents/1494939/7712578/FAD-Pigs-Information-Sheet-2022.pdf'],
  who:['World Health Organization','https://www.who.int/news-room/questions-and-answers/item/cancer-carcinogenicity-of-the-consumption-of-red-meat-and-processed-meat'],
  nhs:['NHS','https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/the-vegan-diet/'],
  bda:['British Dietetic Association','https://www.bda.uk.com/resource/british-dietetic-association-confirms-well-planned-vegan-diets-can-support-healthy-living-in-people-of-all-ages.html'],
  oxford:['University of Oxford, 2021','https://www.ox.ac.uk/news/2021-11-11-sustainable-eating-cheaper-and-healthier-oxford-study'],
  taiz:['University of California, 2019','https://news.ucsc.edu/2019/07/plant-consciousness/'],
  fwi:['Farmers Weekly','https://www.fwi.co.uk/livestock/livestock-breeding/8-step-guide-artificially-inseminating-dairy-cow'],
  ed:['University of Edinburgh, 2025','https://vet.ed.ac.uk/sites/default/files/2025-05/Dairy%20cows%20-%20production%20systems.pdf'],
  soy:['Our World in Data','https://ourworldindata.org/soy'],
  vs:['The Vegan Society','https://www.vegansociety.com/go-vegan/definition-veganism'],
  honey:['The Vegan Society','https://www.vegansociety.com/go-vegan/why-go-vegan/honey-industry'],
  umn:['University of Minnesota Extension','https://extension.umn.edu/small-scale-poultry/raising-layer-chicks-and-pullets'],
  aid:['Animal Aid','https://www.animalaid.org.uk/news/male-calf-slaughter/'],
  ahdb:['AHDB','https://ahdb.org.uk/news/gb-dairy-population-2025-marks-the-lowest-on-record'],
  law:['Animal Welfare (Sentience) Act 2022','https://www.legislation.gov.uk/ukpga/2022/22/section/5'],
  fish:['fishcount','https://fishcount.org.uk/fish-count-estimates-2'],
  ciwf:['CIWF, 2024','https://ciwf.org.uk/media/press-releases-statements/2024/02/new-fishcount-study-sheds-light-on-the-staggering-numbers-of-wild-fishes-caught-annually'],
  owid:['UN FAO via Our World in Data','https://ourworldindata.org/grapher/land-animals-slaughtered-for-meat'],
  owidUK:['UN FAO via Our World in Data','https://ourworldindata.org/grapher/animals-slaughtered-for-meat'],
  wap:['World Animal Protection, 2026','https://www.worldanimalprotection.org.uk/latest/news/bred-to-entertain-report/'],
  nyc:['ASPCA','https://www.aspca.org/news/historic-win-new-york-city-passes-law-end-horse-drawn-carriages'],
  hw:['Humane World for Animals','https://www.humaneworld.org/en/issue/cosmetics-animal-testing-FAQ'],
  cfi:['Cruelty Free International','https://www.crueltyfreeinternational.org/about-animals-in-laboratories/what-is-animal-testing'],
  faun:['Faunalytics','https://faunalytics.org/wild-fishes-are-caught-by-the-trillions-every-year/']
};
/* Each answer: q = the question as shown, k = phrases people might type, h = the short answer, p = the rest,
   s = receipts, go = [link text, href] */
var QA = [
 { id:'count', q:'How many animals am I paying for?', k:['how many animals am i','how many am i','how many animals do i','animals do i eat','do i eat a year','responsible for','killed for me','am i paying for','paying for','my impact','in my life','in my lifetime','my lifetime','have i killed','how many have i','calculator','my number','directly responsible','because of me'], calc:1 },
 { id:'money', q:'Where does my money actually go?', k:['what are you paying for','what am i paying for','where does my money go','my money','money','follow the money','not directly','dont kill','didnt kill','i dont kill them','workers','pay someone'], h:'You&rsquo;re not in the room. Your money is.', p:'You pay the shop, the shop pays a supplier, the supplier pays a slaughterhouse, and the slaughterhouse pays someone to do the killing. Beauty works the same way: the brand, whoever owns it, and the lab, where tests are required by law. Stop paying, and your money is out of the chain.', go:['Follow the money','/impact.html#hmMoneyH'] },
 { id:'honey', q:'Is honey vegan?', k:['honey','bees','bee','beeswax','royal jelly','propolis','manuka','queen bee','queen bees','wings clipped'], h:'No. It&rsquo;s their food, and it gets taken off them.', p:'Bees make honey so they don&rsquo;t starve in winter. When it&rsquo;s taken, they&rsquo;re given a sugar substitute instead. Queen bees often have their wings clipped so they can&rsquo;t leave, and whole hives can be killed after the harvest to save money.', s:['honey'] },
 { id:'eggs', q:'What&rsquo;s wrong with eggs?', k:['local eggs','eggs','egg','are eggs','eggs ok','eggs if','eggs free range','free range eggs','farm eggs','happy hens','organic eggs','egg farm','wrong with eggs','whats wrong with local eggs'], h:'The boys are killed at about a day old.', p:'Boys don&rsquo;t lay eggs, so the hatcheries don&rsquo;t want them. In Great Britain that&rsquo;s 40 to 45 million chicks a year, mostly gassed. In the US, Australia and India they&rsquo;re mostly ground up. Local eggs are the same, because local farms get their hens from hatcheries too. And they&rsquo;re her eggs. You don&rsquo;t need them.', s:['awc'] },
 { id:'hens', q:'What if I keep my own hens?', k:['own hens','my own hens','backyard','keep hens','keep chickens','rescue hens','garden hens','my own chickens'], h:'Backyard hens come from hatcheries too.', p:'Keepers are told to order female chicks, because nobody wants the boys. Their brothers are killed within a day or two of hatching. Rehoming ex-farm hens from a rescue is different: that&rsquo;s a retirement, not an order.', s:['umn','awc'] },
 { id:'chicks', q:'What happens to male chicks?', k:['male chicks','chick culling','chicks','maceration','macerated','shredded','gassed','hatchery','hatcheries','boy chicks'], h:'They&rsquo;re killed, because they&rsquo;ll never lay eggs.', p:'In Great Britain it&rsquo;s 40 to 45 million a year, at 12 to 36 hours old, mostly with argon gas. Shredding (maceration) is still legal here but not used, and it&rsquo;s the main method in the US, Australia, New Zealand and India. Germany banned chick culling in 2022.', s:['awc'] },
 { id:'milk', q:'Milk doesn&rsquo;t kill anyone, does it?', k:['milk','dairy','cheese','butter','yoghurt','yogurt','cream','cows milk','calf','calves','veal','dairy cows'], h:'Milk is for calves. So the calves have to go.', p:'A cow only makes milk after giving birth. On dairy farms, calves are normally taken from their mothers within 24 hours. In 2025, 60,745 male dairy calves were killed in Great Britain before they were eight months old. The average cow in Britain&rsquo;s milking herd is 4.5 years old.', s:['bsas','aid','ahdb'] },
 { id:'pregnant', q:'Don&rsquo;t cows need milking anyway?', k:['need milking','need to be milked','have to be milked','milked','pregnant','impregnate','insemination','artificially inseminated','always make milk'], h:'Only because she keeps being made pregnant.', p:'A cow only makes milk when she&rsquo;s had a baby. So on most big dairy farms, someone puts an arm inside her to make her pregnant, about once a year. Her baby is usually taken within a day. A boy will never make milk, so he&rsquo;s killed young or raised for beef. A girl is often kept, and goes through the same as her mum.', s:['fwi','ed','aid'] },
 { id:'butcher', q:'What if I buy from a local butcher?', k:['butcher','local meat','farm shop','organic meat','grass fed','grassfed','british meat','local farm'], h:'Local or not, it&rsquo;s the same ending.', p:'The animal still went to a slaughterhouse, and young. In the UK, most meat chickens are slaughtered at about five weeks old, and most pigs at 18 to 30 weeks. 90% of pigs in England and Wales are gassed with CO2, which causes them severe pain and fear.', s:['rspca','rspcaPig','fsa','awcPig'] },
 { id:'humane', q:'Isn&rsquo;t it fine if they&rsquo;re treated well?', k:['humane','high welfare','welfare','free range','free range chicken','free range meat','free range pork','outdoor reared','treated well','rspca assured','happy animals','outdoor bred','ethical meat','kind farm','good life'], h:'Welfare is about how they live. Not whether they do.', p:'A better life still ends at a slaughterhouse, usually very young. Most meat chickens in the UK are slaughtered at around 35 days old.', s:['rspca'] },
 { id:'own', q:'What if I raised and killed my own?', k:['raise my own','kill my own','killed my own','slaughter my own','hunt','hunting','shoot my own'], h:'Fair. Most people who say this never do it.', p:'Which says a lot. If you couldn&rsquo;t do it yourself, it&rsquo;s worth asking why you&rsquo;d pay someone else to.' },
 { id:'pigs', q:'How are pigs killed in the UK?', k:['pigs','pig','pork','bacon pigs','gas chamber','co2','carbon dioxide','stunned','stunning','slaughterhouse','slaughterhouses','abattoir'], h:'With a gas that hurts to breathe.', p:'90% of pigs in England and Wales are gassed with high-concentration CO2. The government&rsquo;s own animal welfare advisers say it causes severe pain, breathlessness and fear: pigs gasp, scream and try to escape for up to a minute before they lose consciousness. Most are killed at 18 to 30 weeks old.', s:['fsa','awcPig','rspcaPig'] },
 { id:'chickenAge', q:'How old are chickens when they&rsquo;re killed?', k:['how old','chicken age','meat chickens','broiler','broilers','weeks old','days old','chicken breast','chicken nuggets','chicken'], h:'About five weeks.', p:'Most meat chickens in the UK are slaughtered at around 35 days old. Chickens are most of the animals behind a UK diet: about 17 a year for every person.', s:['rspca','owidUK'] },
 { id:'fish', q:'Do fish feel pain?', k:['fish','fish feel pain','pescatarian','pescetarian','seafood','salmon','tuna','cod','sushi','prawns','shrimp','crab','crabs','lobster','lobsters','octopus','fishing'], h:'UK law says they&rsquo;re sentient.', p:'Since 2022, UK law has recognised every animal with a backbone as sentient, fish included, along with octopuses, crabs and lobsters. An estimated 1.1 to 2.2 trillion wild fish are caught every year, plus about 124 billion farmed fish killed in 2019. About half of the wild catch is fed to farmed animals.', s:['law','fish','ciwf'] },
 { id:'world', q:'How many animals are killed in the world?', k:['in the world','world','worldwide','globally','global','every year','each year','a second','per second','billion','trillion'], h:'Nearly 88 billion land animals a year.', p:'87,896,724,892 land animals were slaughtered for meat in 2024. Then the fish: an estimated 1.1 to 2.2 trillion wild fish are caught every year, plus about 124 billion farmed fish.', s:['owid','fish'], go:['See it for yourself','/receipts.html#numbers'] },
 { id:'uk', q:'How many animals are killed in the UK?', k:['in the uk','uk','britain','british','england','united kingdom','per person'], h:'1.22 billion land animals in 2024.', p:'That&rsquo;s about 17.7 for every person, every year. Almost all of them chickens: about 17 each.', s:['owidUK'], go:['Work out your own number','/impact.html'] },
 { id:'nature', q:'But animals eat other animals?', k:['lions','lion','natural','nature','animals eat animals','eat other animals','food chain','top of the food chain','canine teeth','canines','ancestors','cavemen','circle of life'], h:'Lions need meat. You don&rsquo;t.', p:'The UK&rsquo;s dietitians say a well-planned plant-based diet supports healthy living in people of all ages. A lion can&rsquo;t say the same, and a lion doesn&rsquo;t pay anyone to do it.', s:['bda'] },
 { id:'plants', q:'Don&rsquo;t plants feel pain too?', k:['plants feel pain','plants','plant pain','crops kill','crops','soy','harvest','deforestation','field mice'], h:'Plants don&rsquo;t have a brain, or any nerves.', p:'Cows, pigs and chickens have both. And if you&rsquo;re still worried about plants, eating animals uses up more of them: more than three quarters of the world&rsquo;s soy is fed to animals raised for meat and dairy.', s:['taiz','soy'] },
 { id:'choice', q:'Isn&rsquo;t it my choice what I eat?', k:['my choice','personal choice','my body','freedom','dont tell me','preachy','judging','judgemental','pushy'], h:'It is. Theirs is the one that&rsquo;s missing.', p:'Nobody&rsquo;s taking your choices away. This site is just here so you make them knowing what they pay for.' },
 { id:'one', q:'Does one person really make a difference?', k:['one person','make a difference','difference','does it matter','pointless','supply and demand','change anything','wont change','just me','drop in the ocean'], h:'Yes, though it&rsquo;s slower than you&rsquo;d like.', p:'One person not buying a chicken doesn&rsquo;t mean exactly one fewer chicken is farmed: economists reckon the effect is real but less than one-to-one. What is direct is this: you stop paying for it. Over a lifetime, a UK diet adds up to over 1,000 land animals.', go:['Work out your own number','/impact.html'] },
 { id:'less', q:'Does cutting down count?', k:['once a week','cut down','cutting down','less meat','eat less','reduce','reducing','meat free monday','a few days','part time','sometimes','flexitarian','in moderation'], h:'Every plant-based day counts.', p:'On the UK average, three plant-based days a week is about eight animals a year you&rsquo;re not paying for. Every day is about 18.', go:['Work out your own number','/impact.html'] },
 { id:'drinks', q:'Is beer or wine vegan?', k:['beer','wine','cider','lager','ale','prosecco','champagne','alcohol','drinks','isinglass','fining'], h:'Often, but not always.', p:'Some are filtered with isinglass, which comes from fish swim bladders, or with gelatine, egg white or milk protein. Plenty of brewers and winemakers now say on the label when a drink is vegan.', go:['Check an ingredients list','/ingredient-check.html'] },
 { id:'protein', q:'Where do you get your protein?', k:['protein','muscle','gym','bodybuilding','enough protein'], h:'Beans, lentils, chickpeas, tofu, nuts and seeds.', p:'The NHS&rsquo;s advice for vegans is simply to eat some beans, pulses and other proteins. The cow got hers from plants too.', s:['nhs'] },
 { id:'nutrients', q:'Where do you get your nutrients?', k:['nutrients','b12','vitamin','vitamins','iron','calcium','omega','omega 3','healthy','health','deficient','deficiency','supplement','supplements'], h:'From planning, same as anyone.', p:'The NHS says that with good planning you can get all the nutrients your body needs, and that a B12 supplement may be needed. The UK&rsquo;s dietitians say a well-planned plant-based diet supports healthy living at every age.', s:['nhs','bda'] },
 { id:'cost', q:'Isn&rsquo;t it expensive?', k:['expensive','cost','costs','cheap','cheaper','afford','price','prices','budget','money to go vegan'], h:'It doesn&rsquo;t have to be.', p:'Eating plant-based can be cheaper. An Oxford study found it cut food costs by up to a third in countries like the UK. Beans, lentils, pasta and rice are some of the cheapest food there is. Ready meals and fancy cheese cost more.', s:['oxford'] },
 { id:'bacon', q:'But bacon though?', k:['bacon','cancer','processed meat','carcinogen','carcinogenic','sausage','sausages','ham','hot dog','red meat','burger','steak'], h:'Processed meat is Group 1, &ldquo;carcinogenic to humans&rdquo;.', p:'That&rsquo;s the WHO&rsquo;s classification. Red meat is Group 2A, &ldquo;probably carcinogenic&rdquo;. Smoky plant-based rashers are in most big supermarkets now. Your call.', s:['who'] },
 { id:'vegan', q:'What does vegan actually mean?', k:['what is vegan','what does vegan mean','vegan meaning','meaning of vegan','definition','veganism','what is a vegan','vegan'], h:'Not paying for animals to be used, as far as you reasonably can.', p:'Food, clothes, cosmetics, days out. Plant-based is the food part.', s:['vs'] },
 { id:'veggie', q:'What about vegetarian?', k:['vegetarian','veggie','plant based','plantbased','difference between vegan','flexitarian'], h:'Vegetarian still pays for eggs and dairy.', p:'Which means male chicks killed at the hatchery and dairy calves taken within a day. Plant-based means no animal products in your food. Vegan is that, plus everything else you buy.', s:['awc','bsas'] },
 { id:'wear', q:'Are wool, leather and silk vegan?', k:['wool','leather','silk','down','feathers','fur','suede','cashmere','mohair','angora','clothes','fashion','shoes'], h:'No. They all come from animals.', p:'Leather is skin, wool and cashmere come from sheep and goats, silk comes from silkworm cocoons, and down is feathers. Plenty of brands make the same things without them.' },
 { id:'days', q:'Are zoos, aquariums and elephant rides okay?', k:['zoo','zoos','aquarium','aquariums','sea life','elephant','elephants','elephant ride','horse carriage','carriage','circus','dolphin','dolphins','safari','camel ride','donkey ride','entertainment','holiday','tourist'], h:'It&rsquo;s worth asking what the ticket pays for.', p:'World Animal Protection found 2,849 elephants at 236 venues in Thailand, most of them in poor conditions, and calves are often taken from their mothers. New York has passed a law ending horse-drawn carriages by 2028.', s:['wap','nyc'], go:['See the holiday receipt','/receipts.html'] },
 { id:'testing', q:'Is makeup still tested on animals?', k:['makeup','make up','cosmetics','animal testing','tested on animals','tests on animals','test on animals','testing','beauty','mascara','shampoo','skincare','lab','labs','rabbits','guinea pigs'], h:'Some brands still pay for it.', p:'Mostly where it&rsquo;s required by law. The tests include dripping product in rabbits&rsquo; eyes, rubbing it into shaved skin and force-feeding rats. There&rsquo;s no pain relief, and the animals are killed when the tests are over.', s:['hw','cfi'], go:['Check a brand','/brand-check.html'] },
 { id:'cf', q:'What does cruelty-free mean here?', k:['what does cruelty free mean','cruelty free meaning','what is cruelty free','cruelty free','crueltyfree','leaping bunny','peta certified','vegan society','vegan trademark','certified','certification','how do you decide'], h:'Certified, and the owner matters too.', p:'Brands here are checked against Leaping Bunny, PETA and The Vegan Society, and against who owns them. If a certified brand&rsquo;s parent company tests on animals, it&rsquo;s flagged, because your money still reaches them.', go:['How I decide','/how-i-decide.html'] },
 { id:'sentient', q:'Are animals legally sentient?', k:['sentient','sentience','feel pain','feelings','emotions','conscious','animal welfare act','the law','legally'], h:'Yes. UK law says so.', p:'The Animal Welfare (Sentience) Act 2022 recognises every animal with a backbone as sentient, plus octopuses, crabs and lobsters. Laws say how farmed animals must be kept and killed. They don&rsquo;t say they can&rsquo;t be.', s:['law'] },
 { id:'dominion', q:'Where can I watch Dominion?', k:['dominion','documentary','documentaries','film','movie','watch','earthlings'], h:'It&rsquo;s free on the film&rsquo;s own website.', p:'Dominion (2018) shows real animals being hurt and killed in farms and slaughterhouses. It&rsquo;s hard to watch, and not watching is completely fine. There&rsquo;s a link on the vegan page too.', go:['Go to the vegan page','/vegan.html'] },
 { id:'start', q:'Where do I start?', k:['where do i start','how do i start','start','begin','beginner','go vegan','going vegan','how do i go vegan','tips','swaps','swap','recipes','first step','easy','gently'], h:'Small swaps count.', p:'Start with the things you eat most often and swap one at a time. There are food swaps on here, and the ingredients camera tells you what&rsquo;s in a label.', go:['Food swaps','/testing.html#vegan'] },
 { id:'scan', q:'How do I check a product?', k:['check a product','scan','barcode','ingredients list','check ingredients','label','is this product'], h:'Scan it, or snap the ingredients.', p:'The scanner reads barcodes, and the ingredients camera reads a label and picks out anything from animals.', go:['Scan a product','/scan.html'] }
];
var BRAND_INTENT = 'cruelty free crueltyfree vegan test tests tested testing animal animals on brand owned owner owns parent company safe ok okay good buy still really certified leaping bunny peta use uses fine'.split(' ');
var ING_INTENT = 'vegan animal animals from made derived contain contains in what come comes plant ok okay safe ingredient ingredients'.split(' ');
var STOP = 'is it a an the do does did i im you are to of for in on at what whats how why can my me if and or be really actually that this there about with so just any get got much would will was were should could they them their its am who where which when'.split(' ');
var TIER = { good:['Cruelty-free &amp; vegan','Not tested, nothing from animals.'], check:['Cruelty-free','Not tested. Vegan varies by product.'], warn:['Owner isn&rsquo;t','Certified brand, but their parent company tests.'], bad:['Tested','Tests on animals, or sells where it&rsquo;s legally required.'], unverified:['Not certified','Says it&rsquo;s cruelty-free, but no Leaping Bunny, PETA or Vegan Society certification.'] };
var VEG_HEAD = { cert:'Cruelty-free &amp; vegan', no:'Cruelty-free, not vegan' };
var VEG_LINE = { cert:'Certified vegan.', says:'Says it&rsquo;s vegan (its own word).', varies:'Vegan varies by product.', no:'Not vegan.', unknown:'Vegan status not confirmed yet.' };
var TIER_COL = { good:'#7C9A78', check:'#A9C4A3', warn:'#E8804C', bad:'#D7708A', unverified:'#B9A3B0' };

function nz(s){ s = String(s || '').toLowerCase(); try { s = s.normalize('NFKD').replace(/[̀-ͯ]/g, ''); } catch(e) {} return s.replace(/&/g, ' and ').replace(/[‘’']/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function stem(w){ if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y'; if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1); return w; }
function toks(s){ return nz(s).split(' ').filter(function(w){ return w && STOP.indexOf(w) < 0; }).map(stem); }
function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
QA.forEach(function(a){ a.kn = a.k.map(nz); a.bag = {}; toks(a.q.replace(/&rsquo;/g, "'") + ' ' + a.k.join(' ')).forEach(function(w){ a.bag[w] = 1; }); });

function score(q){
  var qn = ' ' + nz(q) + ' ', qt = toks(q);
  return QA.map(function(a){
    var s = 0, hit = '';
    a.kn.forEach(function(p){ if (p && qn.indexOf(' ' + p + ' ') >= 0){ var w = p.split(' ').length; s += 1 + w * 1.6; if (p.length > hit.length) hit = p; } });
    qt.forEach(function(w){ if (a.bag[w]) s += .6; });
    return { a:a, s:s, hit:hit };
  }).sort(function(x, y){ return y.s - x.s; });
}

var brands = null, ings = null, loading = null;
function loadData(){
  if (loading) return loading;
  function j(u){ return fetch(u).then(function(r){ return r.ok ? r.json() : []; }).catch(function(){ return []; }); }
  loading = Promise.all([j('/data/search-own.json'), j('/data/ingredients.json'), j('/data/food-ingredients.json')]).then(function(r){
    brands = r[0].map(function(x){ return { n:x[0], k:nz(x[0]), slug:x[1], t:x[2], v:x[3] || 'unknown' }; }).filter(function(x){ return x.k.length >= 2; });
    ings = [];
    r[1].concat(r[2]).forEach(function(i){ (i.terms || []).forEach(function(t){ ings.push({ k:nz(t), i:i }); }); });
  });
  return loading;
}
function leftover(q, phrase, intent){
  var rest = (' ' + nz(q) + ' ').replace(' ' + phrase + ' ', ' ');
  return rest.split(' ').filter(function(w){ return w && STOP.indexOf(w) < 0 && intent.indexOf(w) < 0; });
}
function findBrand(q){
  if (!brands) return null;
  var qn = ' ' + nz(q) + ' ', best = null;
  brands.forEach(function(b){ if (qn.indexOf(' ' + b.k + ' ') >= 0 && (!best || b.k.length > best.k.length)) best = b; });
  if (best && leftover(q, best.k, BRAND_INTENT).length === 0){ best.exact = 1; return best; }
  var rest = leftover(q, '', BRAND_INTENT).join(' ');
  if (rest.length < 3) return null;
  var pre = brands.filter(function(b){ return b.k.indexOf(rest + ' ') === 0; }).sort(function(a, c){ return a.k.length - c.k.length; });
  /* "bperfect" for BPerfect Cosmetics: the rest of the name only says what kind of brand it is, so it's the brand asked about */
  if (pre[0]) pre[0].exact = /^(cosmetics|cosmetic|beauty|skincare|skin care|haircare|hair care|london|organics|organic|naturals|makeup|make up|paris|co|company|labs|botanicals|products|fragrances|laboratories|inc|ltd|international|professional)$/.test(pre[0].k.slice(rest.length + 1)) ? 1 : 0;
  return pre[0] || null;
}
function findIng(q){
  if (!ings) return null;
  var qn = ' ' + nz(q) + ' ', best = null;
  ings.forEach(function(g){ if (g.k && qn.indexOf(' ' + g.k + ' ') >= 0 && (!best || g.k.length > best.k.length)) best = g; });
  if (!best) return null;
  return leftover(q, best.k, ING_INTENT).length <= 1 ? best : null;
}

/* ---------- styles ---------- */
var CSS = '.aska{--ap:#E8804C;--apl:#F6C6A8;--pa:#FBF4EF;--so:#D9C3CF;--mu:#B9A3B0;--pl:#2A1630;--pl2:#3A1F3D;font:400 16px/1.55 "Hanken Grotesk",system-ui,sans-serif;color:var(--so)}' +
'.aska *{box-sizing:border-box}' +
'.ask-f{display:flex;gap:8px;background:rgba(251,244,239,.08);border:1.5px solid rgba(251,244,239,.18);border-radius:99px;padding:6px;transition:border-color .2s,background .2s}' +
'.ask-f:focus-within{border-color:var(--ap);background:rgba(251,244,239,.11)}' +
'.ask-f input{flex:1;min-width:0;border:0;background:transparent;color:var(--pa);font:500 17px "Hanken Grotesk",system-ui,sans-serif;padding:10px 6px 10px 14px;outline:0;-webkit-appearance:none;appearance:none}' +
'.ask-f input::placeholder{color:var(--mu)}' +
'.ask-f input::-webkit-search-cancel-button{display:none}' +
'.ask-f button{border:0;border-radius:99px;background:var(--ap);color:var(--pl);font:700 15px "Hanken Grotesk",sans-serif;padding:0 20px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
'.ask-f button:focus-visible{outline:2px solid var(--apl);outline-offset:3px}' +
'.ask-chips{display:flex;gap:8px;overflow-x:auto;margin:14px -2px 0;padding:2px;scrollbar-width:none}.ask-chips::-webkit-scrollbar{display:none}' +
'.ask-chip{flex:none;border:1px solid rgba(251,244,239,.18);background:transparent;color:var(--pa);font:600 13.5px "Hanken Grotesk",sans-serif;border-radius:99px;padding:8px 13px;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent}' +
'.ask-chip:hover,.ask-chip:focus-visible{border-color:var(--ap);color:var(--apl);outline:0}' +
'.ask-out{margin-top:16px;display:grid;gap:12px}' +
'.ask-a{background:#3A1F3D;color:#D9C3CF;border-radius:22px;padding:20px;animation:askIn .35s ease both}' +
'@keyframes askIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
'@media (prefers-reduced-motion:reduce){.ask-a{animation:none}}' +
'.ask-you{font-size:12.5px;letter-spacing:.06em;color:var(--mu);margin:0 0 8px}' +
'.ask-a h3{font:400 25px/1.15 Gloock,Georgia,serif;color:var(--pa);margin:0;text-wrap:balance}' +
'.ask-a p.ask-p{margin:10px 0 0;font-size:15px;line-height:1.55;color:#D9C3CF}.ask-a .ask-you{color:#B9A3B0}' +
'.ask-src{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:12px;font-size:12.5px}' +
'.ask-src a{color:var(--apl);text-decoration:underline;text-decoration-color:rgba(246,198,168,.35);text-underline-offset:3px}' +
'.ask-src b{color:var(--mu);font-weight:600}' +
'.ask-go{display:inline-flex;margin-top:14px;font:700 14.5px "Hanken Grotesk",sans-serif;color:var(--ap);text-decoration:none}' +
'.ask-go:hover{text-decoration:underline}' +
'.ask-rel{font-size:12.5px;letter-spacing:.06em;color:var(--mu);margin:4px 0 -4px}' +
'.ask-rels{display:flex;flex-wrap:wrap;gap:8px}' +
'.ask-tier{display:inline-flex;align-items:center;gap:8px;margin-top:10px;font:700 14px "Hanken Grotesk",sans-serif;color:var(--pa)}' +
'.ask-tier i{width:12px;height:12px;border-radius:50%}' +
'.ask-calc{display:flex;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap}' +
'.ask-calc label{font:400 21px Gloock,Georgia,serif;color:var(--pa)}' +
'.ask-calc input{width:84px;border:0;border-bottom:2px dashed rgba(232,128,76,.6);background:transparent;color:var(--ap);font:400 26px Gloock,Georgia,serif;text-align:center;padding:2px;outline:0;-moz-appearance:textfield}' +
'.ask-calc input::-webkit-outer-spin-button,.ask-calc input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}' +
'.ask-big{font:400 54px/1 Gloock,Georgia,serif;color:var(--ap);margin-top:14px;font-variant-numeric:tabular-nums}' +
'.ask-none{font-size:15px}' +
'.aska.ask-light{color:#5A4550}.aska.ask-light .ask-f{background:#fff;border-color:#E5CFC4}.aska.ask-light .ask-f:focus-within{border-color:#E8804C;background:#fff}.aska.ask-light .ask-f input{color:#2A1630}.aska.ask-light .ask-f input::placeholder{color:#8A7480}.aska.ask-light .ask-chip{color:#2A1630;border-color:#E5CFC4;background:#fff}.aska.ask-light .ask-chip:hover,.aska.ask-light .ask-chip:focus-visible{border-color:#E8804C;color:#C2613A}.aska.ask-light .ask-rel{color:#7A6670}';

var STARTERS = ['count', 'milk', 'eggs', 'honey', 'fish', 'protein', 'testing', 'one'];
var POP = 69256300, PER = (1178200000 + 12871000 + 10540000 + 10157000 + 8800000 + 2852000) / POP;   // UK 2024, about 17.7

function mount(root, opts){
  opts = opts || {};
  if (!document.getElementById('ask-css')){ var st = document.createElement('style'); st.id = 'ask-css'; st.textContent = CSS; document.head.appendChild(st); }
  var uid = 'ask' + Math.random().toString(36).slice(2, 7);
  root.classList.add('aska'); if (opts.light) root.classList.add('ask-light');
  root.innerHTML = '<form class="ask-f" role="search"><label class="sr-only" for="' + uid + '" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Ask a question</label>' +
    '<input id="' + uid + '" type="search" enterkeyhint="search" autocomplete="off" placeholder="' + esc(opts.placeholder || 'Ask anything. Is honey vegan?') + '">' +
    '<button type="submit">Ask</button></form>' +
    '<div class="ask-chips" role="list">' + STARTERS.map(function(id){ var a = QA.filter(function(x){ return x.id === id; })[0]; return '<button type="button" class="ask-chip" role="listitem" data-id="' + id + '">' + a.q + '</button>'; }).join('') + '</div>' +
    '<div class="ask-out" aria-live="polite"></div>';
  var form = root.querySelector('form'), inp = root.querySelector('input'), out = root.querySelector('.ask-out');
  function srcHtml(s){ return s && s.length ? '<div class="ask-src"><b>Receipts:</b>' + s.map(function(k){ return '<a href="' + SRC[k][1] + '" target="_blank" rel="noopener">' + SRC[k][0] + '</a>'; }).join('') + '</div>' : ''; }
  function relHtml(list){ return list.length ? '<p class="ask-rel">Related</p><div class="ask-rels">' + list.map(function(a){ return '<button type="button" class="ask-chip" data-id="' + a.id + '">' + a.q + '</button>'; }).join('') + '</div>' : ''; }
  function you(q){ return q ? '<p class="ask-you">You asked: &ldquo;' + esc(q) + '&rdquo;</p>' : ''; }
  function answer(a, q, rel){
    var h = '<article class="ask-a">' + you(q);
    if (a.calc){
      h += '<h3>' + a.q + '</h3><p class="ask-p">On the UK average, about 17.7 land animals a year: 17 chickens, plus sheep, pigs, ducks, turkeys and the odd cow. Add your age:</p>' +
        '<div class="ask-calc"><label for="' + uid + 'a">I&rsquo;m</label><input id="' + uid + 'a" type="number" inputmode="numeric" min="1" max="100" placeholder="30"></div>' +
        '<div class="ask-calc-r"></div><a class="ask-go" href="/impact.html">Make it yours: eggs, milk, fish and your receipt &rarr;</a>' + srcHtml(['owidUK']);
    } else {
      h += '<h3>' + a.h + '</h3>' + (a.p ? '<p class="ask-p">' + a.p + '</p>' : '') + srcHtml(a.s) + (a.go ? '<a class="ask-go" href="' + a.go[1] + '">' + a.go[0] + ' &rarr;</a>' : '');
    }
    h += '</article>' + relHtml(rel || []);
    out.innerHTML = h;
    if (a.calc){
      var ai = out.querySelector('input[type=number]'), r = out.querySelector('.ask-calc-r'), go = out.querySelector('.ask-go');
      ai.addEventListener('input', function(){
        var n = Math.max(0, Math.min(100, parseInt(this.value, 10) || 0));
        if (!n){ r.innerHTML = ''; go.href = '/impact.html'; return; }
        r.innerHTML = '<div class="ask-big">' + Math.round(n * PER).toLocaleString('en-GB') + '</div><p class="ask-p">land animals so far, if you&rsquo;ve eaten like the UK average. Not counting the fish.</p>';
        go.href = '/impact.html?age=' + n;
      });
      if (!opts.noFocus) setTimeout(function(){ ai.focus(); }, 60);
    }
  }
  function brandAnswer(b, q){
    var t = TIER[b.t] || ['Checked', ''];
    // cruelty-free brands: the vegan line comes from the brand list, the same words as its page (js/verdict.js)
    if (b.t === 'check') t = [VEG_HEAD[b.v] || 'Cruelty-free', 'Not tested. ' + (VEG_LINE[b.v] || VEG_LINE.unknown)];
    out.innerHTML = '<article class="ask-a">' + you(q) + '<h3>' + esc(b.n) + '</h3><div class="ask-tier"><i style="background:' + (TIER_COL[b.t] || '#B9A3B0') + '"></i>' + t[0] + '</div><p class="ask-p">' + t[1] + '</p><a class="ask-go" href="/brands/' + encodeURIComponent(b.slug) + '/">See the full check, sources and owner &rarr;</a></article>';
  }
  function ingAnswer(g, q){
    var i = g.i, lab = i.type === 'animal' ? 'From animals' : 'It depends';
    out.innerHTML = '<article class="ask-a">' + you(q) + '<h3>' + esc(i.name) + '</h3><div class="ask-tier"><i style="background:' + (i.type === 'animal' ? '#D7708A' : '#E8804C') + '"></i>' + lab + '</div><p class="ask-p">' + esc(i.note) + '</p><a class="ask-go" href="/ingredient-check.html">Check a whole ingredients list &rarr;</a></article>';
  }
  function none(q, top){
    var list = top.filter(function(x){ return x.s > 0; }).slice(0, 3).map(function(x){ return x.a; });
    if (!list.length) list = STARTERS.slice(0, 3).map(function(id){ return QA.filter(function(x){ return x.id === id; })[0]; });
    out.innerHTML = '<article class="ask-a">' + you(q) + '<h3>No written answer for that one yet.</h3><p class="ask-p ask-none">Every answer here is written and sourced by hand, so nothing gets made up. Try one of these, check a brand by name, or send the question on Instagram and it might get added.</p>' +
      '<a class="ask-go" href="https://instagram.com/ahomekind" target="_blank" rel="noopener">Ask on Instagram &rarr;</a></article>' + relHtml(list);
  }
  function reveal(){
    if (opts.scroll === false) return;
    var r = out.getBoundingClientRect();
    if (r.top > window.innerHeight * .55) window.scrollBy({ top:r.top - 110, behavior:'smooth' });
  }
  /* "I need micellar water": the product finder (js/finder.js, loaded when first needed) lists the certified
     cruelty-free brands that make it, the same list as /find.html */
  var finderP = null;
  function loadFinder(){
    if (finderP) return finderP;
    function js(src){ return new Promise(function(ok, no){ var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
    finderP = (window.AHKVerdict ? Promise.resolve() : js('/js/verdict.js?v=1')).then(function(){ return window.AHKFinder ? 0 : js('/js/finder.js?v=2'); })
      .then(function(){ return window.AHKFinder.load(); }).catch(function(){ return null; });
    return finderP;
  }
  function productAnswer(t, q){
    var F = window.AHKFinder, list = F.brandsFor(t.id, 0), top6 = list.slice(0, 6);
    out.innerHTML = '<article class="ask-a">' + you(q) + '<h3>' + esc(t.label) + '</h3>' +
      (list.length ? '<p class="ask-p">' + list.length + ' certified cruelty-free brand' + (list.length === 1 ? '' : 's') + ' on my list make it. Vegan ones first:</p><ul class="ask-p" style="padding-left:18px;margin:6px 0 10px">' +
        top6.map(function(b){ return '<li><a href="/brands/' + encodeURIComponent(b.slug) + '/">' + esc(b.name) + '</a> &middot; ' + F.veg(b) + (b.tier === 'warn' ? ' &middot; owner isn&rsquo;t cruelty-free' : b.ownerNotCertified ? ' &middot; owner isn&rsquo;t certified' : '') + '</li>'; }).join('') + '</ul>'
        : '<p class="ask-p">No certified cruelty-free brand on my list makes this yet.</p>') +
      '<a class="ask-go" href="/find.html?q=' + encodeURIComponent(t.label) + '">See them all, and filter by price &rarr;</a></article>';
  }
  function run(q){
    q = (q || '').trim(); if (!q) return;
    Promise.all([loadData(), loadFinder()]).then(function(){ setTimeout(reveal, 30); }).then(function(){
      var top = score(q), best = top[0], ing = findIng(q), br = findBrand(q);
      if (br && br.exact && !(best.s >= 4 && best.hit && best.hit.indexOf(br.k) >= 0)) return brandAnswer(br, q);
      var pt = window.AHKFinder && !br ? window.AHKFinder.match(q, true)[0] : null;
      if (pt && !(best.s >= 4)) return productAnswer(pt, q);
      if (br && !br.exact && best.s < 2.5) return brandAnswer(br, q);
      if (ing && !(best.s >= 3 && best.hit && (best.hit.indexOf(ing.k) >= 0 || ing.k.indexOf(best.hit) >= 0))) return ingAnswer(ing, q);
      if (best.s >= 2.5) return answer(best.a, q, top.slice(1).filter(function(x){ return x.s >= 2.5; }).slice(0, 3).map(function(x){ return x.a; }));
      if (best.s >= 1.6 && top[1].s < best.s) return answer(best.a, q, top.slice(1, 4).filter(function(x){ return x.s > 0; }).map(function(x){ return x.a; }));
      none(q, top);
    });
  }
  form.addEventListener('submit', function(e){ e.preventDefault(); run(inp.value); inp.blur(); });
  root.addEventListener('click', function(e){
    var c = e.target.closest('.ask-chip'); if (!c) return;
    var a = QA.filter(function(x){ return x.id === c.dataset.id; })[0]; if (!a) return;
    answer(a, '', score(a.q.replace(/&[a-z]+;/g, "'")).filter(function(x){ return x.a !== a && x.s >= 2.5; }).slice(0, 3).map(function(x){ return x.a; }));
    if (opts.scroll !== false) out.scrollIntoView({ block:'nearest', behavior:'smooth' });
  });
  inp.addEventListener('focus', loadData, { once:true });
  var m = /[?&]q=([^&]+)/.exec(location.search);
  if (m && opts.readUrl){ inp.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); run(inp.value); }
  return { run:run };
}
window.AHKAsk = mount;
window.AHKAskQA = QA;
window.AHKAskSRC = SRC;
function auto(){ document.querySelectorAll('[data-ask]').forEach(function(el){ if (!el.classList.contains('aska')) mount(el, { light:el.hasAttribute('data-ask-light'), readUrl:el.hasAttribute('data-ask-url'), noFocus:true }); }); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
