import json,re,sys,unicodedata
S='/tmp/claude-0/-home-claude/d363d9d8-af35-5a53-a376-33775a81adda/scratchpad'
sys.path.insert(0,S+'/find'); import importlib,kinds
KS=[(k,re.compile(k['m']) if k['m'] else None,re.compile(k['x']) if k['x'] else None) for k in kinds.K]
def nz(s): return re.sub(r'\s+',' ',''.join(c for c in unicodedata.normalize('NFD',s or '') if not unicodedata.combining(c)).lower().replace('’',"'").replace('™','').replace('®','').replace('©','')).strip()
JUNK=re.compile(r"gift ?(card|voucher|wrap|bag|note|receipt|message|certificate)|e-?gift|voucher|\btote\b|t-?shirt|\btee\b|hoodie|sweatshirt|\bcap\b(?!sul)|\bmug\b|\bsample\b|samples|\btester\b|donation|shipping|insurance|(protection|route|return)s? (plan|fee|package)|subscription|membership|\bcourse\b|workshop|masterclass|consultation|appointment|treatment room|\bposter\b|sticker sheet|leaflet|\bbook\b|e-?book|\bgwp\b|free gift|mystery|\bpump\b|dispenser|empty|\btray\b|display|stand\b|\bpouch\b(?!.*refill)|make ?up bag|cosmetics? bag|drawstring|\bscarf\b|t-?shirt|sweater|it factor|mist bag|\bbag$|beanie|\bhat\b|\bhut\b|key ?chain|plushie|trinket|purifier|poncho|wash ?bag|toiletry|\btin\b$|storage|magnetic case|\bcase\b$|\bcandle holder|snuffer|wick trimmer|keyring|key ring|tumbler|water bottle|umbrella|necklace|earring|bracelet|\bring\b|\bsocks?\b|slippers|robe\b|pyjama|blanket|\btowel\b(?!s?ettes)|apron|do not|test product|\btest\b|warranty|damaged|b-?stock|end of line|outlet\b$|bb \d|short dated|expir|wholesale|trade only|\bpro (kit|only)|salon only|vitamin d|multivitamin|gumm(y|ies)|supplement|capsules?\b(?!.*(laundry|washing|dish))|\btea\b(?! ?(tree|light|rose))|coffee(?! ?(scrub|body|face|eye|bean|mask|soap))|\bsnack|chocolate bar\b|100% off|sachet|\bvial\b|case pack|gallon|\bbulk\b|header card|wall mount|replacement|cartridge refill|litre case|pro pan|back ?bar|minoxidil|booby|\bcase of|100 ?% discount|syringe|catheter|\bwalker\b|rollator|wheelchair|commode")
SETS=re.compile(r"\b(gift ?sets?|sets?|bundles?|kits?|duos?|trios?|hampers?|multipack|value pack|\d+[- ]?(pc|pcs|piece|pack|pck|ct|count)|case of \d+|advent|calendar|stocking|crackers?|regimen|discovery|starter|gift)\b|\b(collection|essentials|routine|edit|minis)$|save \d+%|personal note")
NOTSET=re.compile(r"toilet (paper|roll|tissue)|tissue|palette|eyeshadow quad|shadow (duo|trio|quad)|press[- ]?on|nail (kit|set)|brush set|brow kit|dye kit|colou?r kit|whitening kit|lash kit|box of|toothbrush|floss|setting")
def kind(title,typ='',depth=0):
    t=nz(title)
    if JUNK.search(t) or re.search(r'gift card|insurance|sample|apparel|clothing|book|merch|jewel|mug|supplement|vitamin|drink|food|medical|gwp',nz(typ)): return None
    if SETS.search(t) and (not NOTSET.search(t) or 'bundle' in t): return 'gift-set' if re.search(r'gift|hamper|advent|cracker|stocking|christmas|discovery (set|kit)|minis?\b.*(set|kit|collection)|(set|kit|collection).*minis?\b|travel (set|kit)|starter (set|kit)',t) and not re.search(r'\(gift\)|lipstick|refill|card|shade',t) else None
    for k,m,x in KS:
        if m and m.search(t) and not (x and x.search(t)): return k['id']
    ty=nz(typ)
    if ty and depth==0:
        if SETS.search(ty) and not NOTSET.search(ty): return 'gift-set' if re.search(r'gift',ty) else None
        for k,m,x in KS:
            if k['id'] in ('balm','moisturiser') and ty in ('cream',): continue
            if m and m.search(ty) and not (x and (x.search(ty) or x.search(t))): return k['id']
    return None
