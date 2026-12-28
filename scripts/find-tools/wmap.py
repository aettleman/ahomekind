import json,re,sys
from words import *
import situ
from collections import Counter,defaultdict
P=json.load(open(S+'/find/prod.json'))['P']
ix={k['id']:i for i,k in enumerate(kinds.K)}
sitw=set(situ.SIT)|set(situ.FAMOUS)
out={}; prev=[]
BADW=re.compile(r'^(fuck|shit|cunt|rape|nazi|porn|nigg|slut|whore|penis|anal)')
names=set()
for w in top_n_list('en',30000):
    if not re.fullmatch(r'[a-z]{3,}',w) or w in STOP or w in known or w in sitw or BADW.search(w): continue
    n=near(w)
    if not n: continue
    th=.66 if zipf_frequency(w,'en')<4.6 else .74
    top=[x for x in n if x[0]>=(.62 if x[2].startswith('x-') and x is n[0] else th)]
    if not top: continue
    if top[0][2].startswith('x-'): out[w]=[top[0][2]]; continue
    ks=[x[2] for x in top if not x[2].startswith('x-') and x[0]>top[0][0]-.09][:3]
    out[w]=ks
for x,t in X.items():
    for w in t.split():
        if w not in sitw and w not in known: out[w]=[x]
for w in 'paracetamol calpol nurofen lemsip gaviscon rennie anadin panadol codeine statins sertraline antihistamines contraception'.split(): out[w]=['x-med']
for w in 'quorn tofu falafel hummus houmous mayo ketchup nutella marmite oatly haribo sweets crisps cheddar mozzarella halloumi kebab takeaway lasagne porridge smoothie protein supplements vitamins multivitamin gravy stock stuffing turkey pops cornflakes weetabix'.split(): out[w]=['x-food']
for w in list(out):
    if out[w][0].startswith('x-') and w in known: del out[w]
# words in product names
tc=defaultdict(Counter); tot=Counter()
for k,v in P.items():
    if k=='gift-set': continue
    n=sum(len(d) for d in v.values()); tot[k]=n
    for s,d in v.items():
        seen=set()
        for e in d:
            for t in set(re.findall(r'[a-z]{3,}',e[0].lower())): 
                if (t,s) not in seen: tc[t][k]+=1; seen.add((t,s))
tw={}
for t,c in tc.items():
    if t in STOP or t in known or t in sitw or t in out: continue
    n=sum(c.values())
    if n<2: continue
    tw[t]=[k for k,_ in c.most_common(3)]
if __name__=='__main__':
    import random; random.seed(2)
    print(len(out),len(tw)); L=[w for w in out]; 
    for w in random.sample(L,90): print(w,'/'.join(out[w]),end=' ; ')
    print(); print([ (w,tw[w][0]) for w in random.sample(list(tw),60)])
    json.dump({'out':out,'tw':tw},open('wmap.json','w'))
