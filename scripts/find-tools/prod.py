import json,sys,re,html
from collections import Counter,defaultdict
S='/tmp/claude-0/-home-claude/d363d9d8-af35-5a53-a376-33775a81adda/scratchpad'
sys.path.insert(0,S+'/find'); from cls import *
R=json.load(open(S+'/find/raw2.json')); B=json.load(open(S+'/built/data/brands.json')); B=B['brands'] if isinstance(B,dict) else B; BY={b['slug']:b for b in B}
NOTVEG=json.load(open(S+'/find/notveg.json'))
EX={'cultured','saira','phoenix-crown','spigen-beauty','coco-and-lola','carex','norse-organics','handmade-naturals','pretty-vulgar','essence','biolet','original-source','eveline-cosmetics','foamie','lvx','kadalys','surya-brasil','symbiosis-london'}
NEG=re.compile(r"(not|non|n't|isn.t|aren.t|never)[ -]*(be |a |100% |fully |suitable for |currently )*vegan|vegan[- ]?(silk|keratin|collagen|squalane|lanolin|honey|suede|bristle|brush|leather|beeswax|wax|mink|cashmere|protein|society)(?! approved| certified| registered)|following shades",re.I)
SOC=re.compile(r"vegan society (approved|certified|registered)|certified by the vegan society|registered (with|by) the vegan society|vegan society",re.I)
ANIMAL=re.compile(r"\b(honey|manuka|beeswax|bees?|goat'?s?|lanolin|snail|silk protein|propolis|royal jelly|venom|caviar|carmine|milk ?(and|&) honey|buttermilk|egg|tallow|emu|horse|marine collagen|donkey|whey|yogh?urt|cashmere|bee)\b")
COLOURK={'nail','lipstick','lip-gloss','eyeshadow','blush','hair-colour','lip-liner','eyeliner','highlighter','bronzer','lip-oil','false-nails','concealer','foundation','glitter','mascara','brow','fragrance','body-mist','candle','wax-melt'}
def core(n): 
    n=nz(n); c=re.sub(r'\b(cosmetics|beauty|skincare|the|haircare|naturals|organics|london|ltd|co|company|botanicals|uk|usa)\b','',n); return re.sub(r'[^a-z0-9]','',c) or re.sub(r'[^a-z0-9]','',n)
SIZE=re.compile(r"\(?\b\d+([.,]\d+)?\s?(ml|g|gr|kg|l|ltr|litres?|liters?|oz|fl\.? ?oz\.?|floz|mg|ea|washes|loads|count|ct|pcs?|pack|sheets|tabs?|tablets?|cl)\b\.?\)?( ?/ ?\d+([.,]\d+)?\s?(ml|g|oz|fl\.? ?oz))?",re.I)
def clean(t,brand):
    t=html.unescape(html.unescape(t)); t=re.sub(r'<[^>]+>',' ',t); t=re.sub(r'[\U0001F000-\U0001FFFF\u2600-\u27BF\ufe0f\u200b-\u200f®™©✨]','',t).replace('\u00cd\u008f','')
    t=re.sub(r'\s+',' ',t).strip(' -–|:,*•.')
    if re.search(r'[üÃâ]é|Ã|â€',t): t=re.sub(r'^\W*[^\x00-\x7f]+\w*\s*','',t)
    for bn in (brand,re.sub(r'\s+(Cosmetics|Beauty|Skincare|Haircare|London|Organics|Naturals)$','',brand)):
        t2=re.sub(r'^(the )?'+re.escape(bn)+r"('s)?\b[\s\-–|:,]*",'',t,flags=re.I).strip()
        if len(t2)>3: t=t2
    return t
def base(t,kd):
    b=SIZE.sub('',t); b=re.sub(r'\((travel|mini|full|refill|new|vegan|discontinued|old|jumbo)[^)]*\)','',b,flags=re.I)
    parts=re.split(r'\s+[-–—|•]\s+|\s*\|\s*|: ',b); keep=parts[0]
    if len(parts)>1 and kind(keep)!=kd:
        for p in parts[1:]:
            if kind(p)==kd: keep=(parts[0]+', '+p) if len(parts[0]+p)<58 and not re.search(r'\d',parts[0]) else p; break
        else: keep=parts[0]+', '+parts[1] if len(parts)>1 and len(parts[0])+len(parts[1])<60 else parts[0]
    keep=re.sub(r'^(mini|travel[- ]?size|travel|jumbo|new!?|sale|supersized?|limited edition|vegan)\b[\s:!,-]*','',keep,flags=re.I) or keep; keep=re.sub(r'\s+(mini|travel|travel size|supersized?|jumbo|refill|refill pouch|full size|limited edition|supersize|\(half gallon\)|new)$','',keep,flags=re.I) or keep
    keep=re.sub(r'\(\s*\)','',keep); keep=re.sub(r'\s*\([^)]*$','',keep) or keep; keep=re.sub(r'\s+',' ',keep).strip(' -–|:,*•./+&')
    letters=[c for c in keep if c.isalpha()]
    if letters and (sum(c.isupper() for c in letters)>len(letters)*.6 or keep==keep.lower()) and len(letters)>3:
        keep=' '.join(w if re.search(r'\d',w) or w.lower() in('spf','aha','bha','pha','uv','diy') and not w.islower() else w.capitalize() for w in keep.lower().split(' '))
        keep=re.sub(r"\b(And|For|The|With|Of|In|To|A|On|Or)\b",lambda m:m.group(0).lower() if m.start() else m.group(0),keep); keep=re.sub(r'\bspf ?(\d)',r'SPF \1',keep,flags=re.I); keep=re.sub(r'\b(aha|bha|pha|uv)\b',lambda m:m.group(0).upper(),keep,flags=re.I)
    keep=re.sub(r'\s*[<>]+\s*',' ',keep).strip(); keep=keep.replace('—',', ').replace(' – ',', ')
    return keep
NAILB={'holo-taco','nailberry','nails-inc','manucurist','orly','kiara-sky','china-glaze','sparitual'}; STICK={'ohora','dashing-diva','glamnetic'}; DYE={'arctic-fox','crazy-color','good-dye-young','manic-panic','splat-hair-color','tints-of-nature'}
GR={k['id']:k['g'] for k in kinds.K}
def force(s,kd,t):
    tn=nz(t)
    if s=='invisibobble' and kd: return 'hair-brush'
    if s in NAILB and (kd is None or GR.get(kd)=='makeup' or kd in('moisturiser','balm','serum','candle','glitter')): return None if kd is None else 'nail'
    if s in STICK and kd and (GR.get(kd) in('makeup','face') or kd=='nail') and not re.search(r'lash|liner|cream$|serum|glue|remover',tn): return 'false-nails'
    if s=='dossier' and kd!='diffuser' and kd!='candle' and not re.search(r'\d ?ml|cap|gift|duo|trio|set|daily',tn): return 'fragrance'
    if s in DYE and (kd is None or GR.get(kd) in('makeup','nails')): return None if kd is None else 'hair-colour'
    return kd
ATT={w:re.compile(r'\b'+p+r'\b') for w,p in {'red':'(red|scarlet|crimson|ruby|cherry)','pink':'(pink|fuchsia|magenta|rose)','nude':'(nude|beige|naked)','brown':'(brown|chocolate|mocha|chestnut|espresso)','black':'(black|noir|onyx|jet)','white':'(white|ivory)','blue':'(blue|navy|cobalt|teal|turquoise|aqua)','green':'(green|emerald|olive|sage|mint|khaki)','purple':'(purple|violet|lilac|lavender|mauve|plum|aubergine)','orange':'(orange|tangerine|apricot)','coral':'coral','peach':'peach','yellow':'yellow','gold':'(gold|golden)','silver':'silver','grey':'(grey|gray|charcoal)','burgundy':'(burgundy|wine|berry|bordeaux|oxblood)','bronze':'(bronze|copper)','clear':'(clear|transparent)','glitter':'(glitter|sparkl\\w+|shimmer\\w*)','matte':'(matte?|velvet)','waterproof':'(waterproof|water resistant|smudge ?proof)','fragrance free':'(fragrance[- ]free|unscented|unfragranced|no scent|perfume free|unperfumed)','sensitive':'(sensitive|gentle|hypoallergenic)','refill':'(refills?|refillable|5l|5 litres?)','blonde':'(blondes?|silver|platinum)','curly':'(curl\\w*|coil\\w*|wav\\w+|afro)','men':"(men'?s?|homme|him|gentleman\\w*)",'kids':"(kids?|child\\w*|baby|junior|toddler)",'mini':'(mini|minis|travel)'}.items()}
A=defaultdict(lambda:defaultdict(int)); P=defaultdict(lambda:defaultdict(dict)); shops={}; un=Counter(); unk=Counter(); tot=0; drop=Counter()
for s,r in R.items():
    b=BY[s]
    if s in EX: continue
    full=b.get('vegan')=='full'; c6=core(b['name'])[:6]
    vends=[core(v[0]) for v in r['vend']]; multi=sum(1 for v in r['vend'])>1
    good=any(c6 in v or v in core(b['name']) for v in vends if v)
    kept=0; tv=r['vend'][0][0]
    for t,ty,h,g,sn,v,av in r['P']:
        vend=v or tv
        if good and multi:
            cv=core(vend)
            if not(c6 in cv or (cv and cv in core(b['name']))):
                if s in('bperfect-cosmetics','plouise','natio','essence') or (len(r['vend'])>2): drop[s]+=1; continue
        if s=='bperfect-cosmetics' and 'bperfect' not in nz(t): drop[s]+=1; continue
        kd=kind(t,ty)
        kd=force(s,kd,t)
        if not kd: un[s]+=1; unk[nz(t)[:60]]+=1; continue
        veg=0
        if full: veg=1
        elif t in NOTVEG.get(s,[]): veg=0
        elif g: veg=1
        elif sn and not NEG.search(sn): veg=1
        elif sn and SOC.search(sn): veg=1
        tn=nz(t)
        if ANIMAL.search(tn) and kd not in COLOURK and not re.search(r'vegan|honeydew|honeycomb|bee ?free|milk (thistle|chocolate)|coconut milk|oat',tn): 
            veg=0; 
            if full: drop['animal:'+s]+=1
        if not veg:
            if not full and kd!='gift-set': A[kd][s]+=1
            continue
        ct=clean(t,b['name']); bs=base(ct,kd)
        if len(bs)<3 or re.match(r'includ|with |and |or |for ',bs,re.I): continue
        key=re.sub(r'[^a-z0-9]','',nz(bs))
        a=set(k for k,rx in ATT.items() if rx.search(tn))
        hd=h or re.sub(r"^-|-$",'',re.sub(r'[^a-z0-9]+','-',re.sub(r"['’™®©]",'',nz2(t) if False else nz(t))))
        e=P[kd][s].get(key)
        if e: e[2]|=a; e[3]+=1; e[4]=max(e[4],av)
        else: P[kd][s][key]=[bs[:80],hd,a,1,av]
        kept+=1; tot+=1
    if kept: shops[s]=[r['h'],r['ctry']]
json.dump({'P':{k:{s:[[e[0],e[1],sorted(e[2]),e[3],e[4]] for e in d.values()] for s,d in v.items()} for k,v in P.items()},'shops':shops,'A':A},open(S+'/find/prod.json','w'),ensure_ascii=False)
if __name__=='__main__':
    print('listings kept',tot,'products',sum(len(d) for v in P.values() for d in v.values()),'brands',len(shops))
    for k in kinds.K:
        v=P.get(k['id'],{}); print(k['id'],len(v),sum(len(d) for d in v.values()),end=' | ')
    print(); print('unclassified',sum(un.values()),un.most_common(40)); print('dropped',drop.most_common(40))
