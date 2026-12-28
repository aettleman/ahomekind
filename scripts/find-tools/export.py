import json,re,sys,os,shutil
S='/tmp/claude-0/-home-claude/d363d9d8-af35-5a53-a376-33775a81adda/scratchpad'; sys.path.insert(0,S+'/find')
import kinds,situ
OUT=sys.argv[1]; P0=json.load(open(S+'/find/prod.json')); P=P0['P']; shops=P0['shops']; man=json.load(open(S+'/find/manual.json')); w=json.load(open(S+'/find/wmap.json'))
off=json.load(open(S+'/find/off.json')) if os.path.exists(S+'/find/off.json') else {}
ids=[k['id'] for k in kinds.K]; ix={k:i for i,k in enumerate(ids)}
ATTS=['red','pink','nude','brown','black','white','blue','green','purple','orange','coral','peach','yellow','gold','silver','grey','burgundy','bronze','clear','glitter','matte','waterproof','fragrance free','sensitive','refill','blonde','curly','men','kids','mini']
from prod import ATT
for b,d in man.items():
    for k,L in d.items():
        have={re.sub(r'[^a-z0-9]','',e[0].lower()) for e in P.setdefault(k,{}).get(b,[])}
        for t in L:
            if re.sub(r'[^a-z0-9]','',t.lower()) not in have: P[k].setdefault(b,[]).append([t,'',sorted(a for a,rx in ATT.items() if rx.search(t.lower())),1,1])
d=OUT+'/data/find'; shutil.rmtree(d,ignore_errors=True); os.makedirs(d); tot=0; br=set()
for k in ids:
    o={}
    for s,L in sorted(P.get(k,{}).items()):
        L=sorted(L,key=lambda e:(-e[4],-e[3],len(e[0])))
        o[s]=[[e[0],e[1],''.join(chr(97+ATTS.index(a)) if ATTS.index(a)<26 else chr(65+ATTS.index(a)-26) for a in e[2])] for e in L]; tot+=len(L); br.add(s)
    json.dump(o,open(d+'/'+k+'.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump({k:dict(sorted(v.items())) for k,v in P0['A'].items()},open(OUT+'/data/find-also.json','w'),separators=(',',':'))
UK=['bio-d','smol','ecover','ecozone','the-pink-stuff','natracare','totm','salt-of-the-earth']
for b in UK: shops.setdefault(b,['','GB'])
json.dump({'_note':'The product finder: kinds of thing, the words people use for them, and what to say when it is something else. Edit by hand. The products themselves are in data/find/, read from the brands\' own shops.',
 'groups':kinds.G,'atts':ATTS,'kinds':[{'id':k['id'],'label':k['label'],'plural':k['plural'],'g':k['g'],'words':k['w']} for k in kinds.K],'shops':{s:v for s,v in shops.items()},'out':situ.OUT},open(OUT+'/data/find-kinds.json','w'),ensure_ascii=False,separators=(',',':'))
enc=lambda L:[ix[x] if x in ix else x[2:] for x in L]
json.dump({'s':{k:enc(v) for k,v in situ.SIT.items()},'f':{k:enc(v) for k,v in situ.FAMOUS.items()},'m':{k:enc(v) for k,v in w['out'].items()},'t':{k:enc(v) for k,v in w['tw'].items()}},open(OUT+'/data/find-words.json','w'),ensure_ascii=False,separators=(',',':'))
print('products',tot,'brands',len(br)); os.system('du -sh %s/data/find %s/data/find-*.json; ls -S %s/data/find | head -3'%(OUT,OUT,OUT))
