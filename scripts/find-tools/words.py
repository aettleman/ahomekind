import json,re,sys,numpy as np
from wordfreq import top_n_list,zipf_frequency
from collections import Counter,defaultdict
S='/tmp/claude-0/-home-claude/d363d9d8-af35-5a53-a376-33775a81adda/scratchpad'
sys.path.insert(0,S+'/find'); import kinds
j=json.load(open(S+'/emb/node_modules/wink-embeddings-sg-100d/wink-embeddings-sg-100d.json')); V=j['vectors']
def vec(w):
    v=V.get(w); 
    if v is None: return None
    a=np.array(v[:100],dtype=np.float32); n=np.linalg.norm(a); return a/n if n else None
STOP=set('the a an for of and to in on my me i is it that with some any what which best good cheap need want get buy no not free kind new use without around thats as off up out our your do does can be from at by or if really very too so this these those stuff thing things product products uk day time make made old big set away look less more'.split())
def pv(ph):
    vs=[(vec(t),1.0) for t in re.findall(r'[a-z]+',ph.lower()) if t not in STOP]; vs=[(v,w) for v,w in vs if v is not None]
    if not vs: return None
    a=sum(v*w for v,w in vs); n=np.linalg.norm(a); return a/n if n else None
X={'x-food':'food cheese milk bread meat chicken beef fish butter eggs chocolate cake pasta pizza vegetables fruit sandwich sausage burger ice cream biscuits cereal curry rice bacon ham crisps yoghurt breakfast dinner lunch wine beer coffee tea juice drink gin vodka honey soup sauce sugar flour',
'x-wear':'clothes shoes jeans jacket coat jumper trousers skirt boots handbag leather wool silk trainers sneakers t-shirt socks hat gloves scarf underwear bra suit sweater wallet belt purse',
'x-med':'paracetamol ibuprofen medicine tablets antibiotics painkillers prescription antidepressants inhaler insulin aspirin vaccine pills steroid antihistamine',
'x-tech':'phone laptop television computer camera headphones charger tablet printer console software battery internet',
'x-home':'sofa bed mattress table chair lamp curtains wardrobe shelf desk pillow duvet kettle toaster fridge oven saucepan plates garden plant car bicycle'}
ids=[k['id'] for k in kinds.K]; M=[];O=[]
for k in kinds.K:
    for ph,w in [(k['label'],1.0)]+[(p,.96) for p in k['w']]:
        v=pv(ph)
        if v is not None: M.append(v*w);O.append(k['id'])
for x,t in X.items():
    for w in t.split():
        v=vec(w)
        if v is not None: M.append(v);O.append(x)
M=np.array(M);O=np.array(O); cen={}
for i in ids+list(X): c=M[O==i].mean(0) if (O==i).any() else None; cen[i]=c/np.linalg.norm(c)
allv=ids+list(X); C=np.array([cen[i] for i in allv])
known=set(); [known.update(re.findall(r"[a-z0-9]+",p.lower())) for k in kinds.K for p in [k['label']]+k['w']]
def near(w):
    v=vec(w)
    if v is None: return []
    s=M@v; best={}
    for i in np.argsort(-s)[:60]:
        o=O[i]; 
        if o not in best: best[o]=s[i]
    cs=C@v; sc=[]
    for idx,i in enumerate(allv):
        b=best.get(i,0); 
        if b: sc.append((0.62*b+0.38*cs[idx],b,i))
    sc.sort(reverse=True); return sc[:4]
if __name__=='__main__':
    for w in sys.argv[1:]: print(w,[(round(float(a),2),round(float(b),2),i) for a,b,i in near(w)])
