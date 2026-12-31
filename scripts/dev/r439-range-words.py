"""Round 439 (the owner's yes of 29 December 2026; the reviewer's replies 140 and 141): the pages whose shown place, or a tenth or more of
whose records, lies outside Kew's own words for the range. Reads the corpus and writes <out.json>, {key: [place outside 0/1, share of records]}
and nothing else; no position is written or printed. `scripts/dev/r439-range-words.ts` makes the site's file of it.
  python -X utf8 scripts/dev/r439-range-words.py <corpus dir> <out.json>        (from the repo's root; about two minutes)

The rule, made to miss:
  - compass words ("SW. Cape Prov."): the place is in the opposite third of the country or state, and fewer than 1 in 20 of the other plants Kew
    words the same way have theirs within 200 km of it. A phrase under 15 plants share is read by hand (HAND).
  - provinces in brackets: the place is in a province not named, over 100 km from the nearest the site has in a named one, and not inside the
    area drawn round them (reply 141).
  - "A to B" is all the area drawn round both ends, with BUF km round it, the ends read from where the site's pages have their places. A stretch
    with an end that cannot be placed, or written inside brackets, is left alone.
  - records: the same, of every open record, from a tenth.
"""
import collections, json, math, random, re, sys, unicodedata
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
import numpy as np
R=sys.argv[1].rstrip('/')+'/' if len(sys.argv)>2 else ''
def rd(a):
    d=json.load(open(a[0]+a[1]+'.json',encoding='utf8')); c=d.get('climate') or {}; w=((d.get('distribution') or {}).get('kew') or {}).get('area')
    if c.get('status')!='ok': return a[1],w,None,None
    return a[1],w,[c['at']['lat'],c['at']['lon']] if c.get('at') else None,[[round(x[0],2),round(x[1],2)] for x in (d.get('occurrences') or {}).get('open') or [] if isinstance(x[0],(int,float))][:400]
if __name__=='__main__':
    idx={e['key']:e for e in json.load(open(R+'index.json',encoding='utf8'))}; kw={}; sp={}
    with ProcessPoolExecutor(6) as p:
        for r in p.map(rd,[(R,k) for k in idx],chunksize=400):
            if r[1]: kw[r[0]]=[r[1]]
            if r[3] is not None: sp[r[0]]=dict(at=r[2],open=r[3])
    def fold(s): return unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()
    ALIAS={'united states':['U.S.A.'],'türkiye':['Türkiye','Turkey'],'south africa':['South Africa'],'russia':['Russia'],'czechia':['Czech Rep.'],'myanmar':['Myanmar'],'vietnam':['Vietnam'],'laos':['Laos'],'dr congo':['DR Congo'],'new guinea':['New Guinea']}
    ST={'western cape':'Cape Prov.','eastern cape':'Cape Prov.','northern cape':'Cape Prov.','new south wales':'New South Wales','queensland':'Queensland','western australia':'Western Australia','victoria':'Victoria','northern territory':'Northern Territory','south australia':'South Australia','kwazulu-natal':'KwaZulu-Natal','california':'California','texas':'Texas','florida':'Florida'}
    ext=collections.defaultdict(list)
    def regs(k):
        s=idx[k].get('spot')
        if not s or ', ' not in s: return []
        a,c=s.rsplit(', ',1); out=[(c,ALIAS.get(c.lower(),[c]))]
        if a.lower() in ST: out.append((ST[a.lower()],[ST[a.lower()]]))
        return out
    for k,r in sp.items():
        if r['at']:
            for n,_ in regs(k): ext[n].append(r['at'])
    box={}
    for n,v in ext.items():
        if len(v)<60: continue
        la=sorted(x[0] for x in v); lo=sorted(x[1] for x in v); q=lambda a,p:a[int(p*(len(a)-1))]
        box[n]=(q(la,.01),q(la,.99),q(lo,.01),q(lo,.99))
    D=r'(?:N|S|E|W|C|NE|NW|SE|SW|NC|SC|EC|WC|CE|CW|CS|CN|CENTRAL)\.'
    def off(d,y,x):
        d=d.strip('.'); m=.33
        if 'N' in d and y<m: return True
        if 'S' in d and y>1-m: return True
        if 'E' in d and x<m: return True
        if 'W' in d and x>1-m: return True
        return False
    hit=[];tested=0;par=0;parhit=[]
    vocab=collections.defaultdict(set)
    for k,v in kw.items():
        for c,p in re.findall(r"([A-Z][\w. '-]+?) \(([^)]*)\)",v[0]):
            for q in re.split(r', | to | & ',p): vocab[c.strip()].add(fold(re.sub(r'^(?:'+D+r'(?: & )?)+ *','',q)))
    for k,r in sp.items():
        w=(kw.get(k) or [''])[0]
        if not w or not r['at']: continue
        done=False
        for n,al in regs(k):
            if n not in box: continue
            b=box[n]; y=(r['at'][0]-b[0])/(b[1]-b[0]); x=(r['at'][1]-b[2])/(b[3]-b[2])
            for a in al:
                ms=[(m.group(1),m.start()) for m in re.finditer(r'((?:'+D+r' ?(?:& |to )?)*)'+re.escape(a)+r'(?![\w])',w)]
                if not ms: continue
                if any(not re.search(D,m[0]) for m in ms): continue
                # a "to" just before a phrase means a path that ends here: still its last part
                tested+=1; done=True
                ds=[d for m in ms for d in re.findall(D,m[0])]
                if all(off(d,y,x) for d in ds): hit.append((k,n,ds,round(y,2),round(x,2)))
                break
            m=re.search(re.escape(al[0])+r' \(([^)]*)\)',w)
            if m and n==regs(k)[0][0]:
                adm=fold(idx[k]['spot'].rsplit(', ',1)[0]); names=[fold(re.sub(r'^(?:'+D+r'(?: & )?)+ *','',q)) for q in re.split(r', | to | & ',m[1])]
                if adm in vocab[al[0]]:
                    par+=1
                    if ' to ' not in m[1] and adm not in names: parhit.append((k,m[0]))
    atoms=collections.defaultdict(list); ofk={}
    for k,r in sp.items():
        w=(kw.get(k) or [''])[0]
        if not w or not r['at']: continue
        for n,al in regs(k):
            ms=[m for a in al for m in re.finditer(r'((?:'+D+r' ?(?:& |to )?)*)'+re.escape(a)+r'(?![\w])',w)]
            if len(ms)==1 and ms[0][1].strip():
                t=(' '.join(ms[0][1].split()),n); atoms[t].append((k,r['at'])); ofk.setdefault(k,[]).append(t)
    km=lambda a,b:111.2*math.hypot(a[0]-b[0],(a[1]-b[1])*math.cos(math.radians((a[0]+b[0])/2)))
    cand={h[0]:h for h in hit}; keep=[];few=0;rare=[]
    def alike(t):
        if len(atoms.get(t,[]))>=15: return [t]
        ds=re.findall(D,t[0]); out=[]
        for d in ds:
            c=[(x,t[1]) for x in (d,d.replace('C','') if len(d)==3 else d) if len(atoms.get((x,t[1]),[]))>=15][:1]
            if not c: return []
            out+=c
        return out
    for k,h in cand.items():
        t=next((t for t in ofk.get(k,[]) if t[1]==h[1]),None)
        if not t or not alike(t): few+=1; rare.append(h); continue
        at=sp[k]['at']; gs=[[a for q,a in atoms[u] if q!=k] for u in alike(t)]; near=max(sum(km(at,a)<200 for a in oth)/len(oth) for oth in gs); oth=gs[0]
        if near<.05: keep.append((k,t,round(near,3),len(oth)))
    print('opposite third',len(cand),'phrase used by under 15',few,'kept',len(keep))
    # provinces: every name in the brackets is a province the spots use
    adms=collections.defaultdict(set)
    for k in sp:
        s=idx[k].get('spot') or ''
        if ', ' in s: a,c=s.rsplit(', ',1); adms[c].add(fold(a))
    pk=[];odd=0
    for k,m in parhit:
        c=idx[k]['spot'].rsplit(', ',1)[1]; w=kw[k][0]
        nm=[fold(x) for x in re.split(r', | & ',re.search(r'\(([^)]*)\)',m)[1])]
        if any(x not in adms[c] for x in nm): odd+=1; continue
        # the country named once, and by nothing before the brackets
        pre=w[:w.index(m)]
        if len(re.findall(re.escape(c),w))!=1 or re.search(D+r'\s*$',pre): odd+=1; continue
        pk.append((k,m))
    print('provinces',len(parhit),'left out as unclear',odd,'kept',len(pk))

    HAND='''Alocasia hypoleuca|Alyssum montanum|Antirrhinum majus|Aphelandra crispata|Armoracia rusticana|Atractocarpus bracteatus|Bivinia jalbertii|Blepharis calcitrapa|Bonellia stenophylla|Colutea persica|Cynoglossum montanum|Diospyros flavocarpa|Epithema carnosum|Eucalyptus jucunda|Euphorbia adenopoda|Euphorbia fiherenensis|Eurya gnaphalocarpa|Fernandoa adenophylla|Habenaria pantlingiana|Hedera colchica|Juglans regia|Limonium binervosum|Mandragora officinarum|Moringa oleifera|Narcissus × compressus|Nymphaea rubra|Persea bernardii|Pycnandra acuminata|Roystonea princeps|Sobralia powellii|Tillandsia extensa|Utricularia alpina'''.split('|')
    def path(k,t): return any(' to ' in p and t[0] not in p for p in kw[k][0].split(', '))
    A={n:ALIAS.get(n.lower(),[n]) for n in box}
    allt=collections.defaultdict(list)
    SH=json.load(open('scripts/tdwg3-shapes.json',encoding='utf8'))
    ISO={'South Africa':'ZA','Türkiye':'TR','United States':'US','Russia':'RU','Iran':'IR','Vietnam':'VN','Bolivia':'BO','Venezuela':'VE','Tanzania':'TZ'}
    nm=json.load(open('src/lib/dossier/tdwg3.json',encoding='utf8'))
    code={}
    for n in box:
        if n=='Cape Prov.': code[n]=['CPP']; continue
        if n in ST.values(): code[n]=[r[0] for r in nm if r[1]==n]; continue
        v=[ (p.rsplit('|',1)[1],r) for r,ps in SH['places'].items() for p in ps]
        c=ISO.get(n) or collections.Counter()  # below: the country of the spots themselves
        code[n]=c
    def rings(r): return [ring for poly in SH['shapes'].get(r,[]) for ring in poly]
    @lru_cache(None)
    def regof(y,x):
        for r,b in RB.items():
            if not any(b0<=x*1000<=b1 and c0<=y*1000<=c1 for b0,b1,c0,c1 in [b]): continue
            ins=False
            for ring in RG[r]:
                j=len(ring)-1
                for i in range(len(ring)):
                    xi,yi=ring[i];xj,yj=ring[j]
                    if (yi>y*1000)!=(yj>y*1000) and x*1000<(xj-xi)*(y*1000-yi)/(yj-yi)+xi: ins=not ins
                    j=i
            if ins: return r
        return None
    RG={r:rings(r) for r in SH['shapes']}
    RB={r:(min(p[0] for g in R for p in g),max(p[0] for g in R for p in g),min(p[1] for g in R for p in g),max(p[1] for g in R for p in g)) for r,R in RG.items() if R}
    for n in box:
        if isinstance(code[n],list): continue
        c=code[n]
        if not c:
            q=collections.Counter(i for a in ext[n][:60] for i in SH['countries'].get(regof(*a),[]) ); c=q.most_common(1)[0][0] if q else ''
        code[n]=[r for r,cs in SH['countries'].items() if c in cs]
    pats={n:[re.compile(r'((?:'+D+r' ?(?:& |to )?)*)'+re.escape(a)+r'(?![\w])') for a in al] for n,al in A.items()}
    for k in sp:
        w=(kw.get(k) or [''])[0]
        if not w: continue
        for n,ps in pats.items():
            if not any(a in w for a in A[n]): continue
            ms=[m for p in ps for m in p.finditer(w)]
            if len(ms)==1 and ms[0][1].strip(): allt[k].append((' '.join(ms[0][1].split()),n))
    @lru_cache(None)
    def share(t,cy,cx): return max(sum(km((cy,cx),q)<200 for _,q in atoms[u])/len(atoms[u]) for u in alike(t))

    BUF=250.  # km a stretch is given round its area
    # ---- the place an end of a stretch names, as points: where the pages' own typical spots lie in it
    pts=collections.defaultdict(list); prov=collections.defaultdict(list)
    for k,r in sp.items():
        s=idx[k].get('spot') or ''
        if not r['at'] or ', ' not in s: continue
        a,c=s.rsplit(', ',1); pts[c].append(r['at']); prov[(c,fold(a))].append(r['at'])
        if a.lower() in ST: pts[ST[a.lower()]].append(r['at'])
        elif len(a)>3: pts[a].append(r['at'])
    AL={'Balkan Pen.':'Slovenia,Croatia,Bosnia and Herzegovina,Serbia,Montenegro,Albania,North Macedonia,Kosovo,Greece,Bulgaria,Romania','C. America':'Guatemala,Belize,Honduras,El Salvador,Nicaragua,Costa Rica,Panama','Indo-China':'Vietnam,Laos,Cambodia,Thailand,Myanmar','Malesia':'Indonesia,Malaysia,Philippines,Papua New Guinea','Himalaya':'Nepal,Bhutan,Himachal Pradesh,Uttarakhand,Sikkim,Arunachal Pradesh','Caucasus':'Georgia,Armenia,Azerbaijan','Trop. Africa':'Senegal,Guinea,Ghana,Nigeria,Cameroon,Gabon,Kenya,Tanzania,Uganda,Ethiopia,Zambia,Angola,Mozambique,Malawi,Zimbabwe','Pyrenees':'Huesca,Lérida,Pyrénées-Atlantiques,Hautes-Pyrénées,Ariège,Pyrénées-Orientales,Andorra','Assam':'Assam','Pen. Malaysia':'Johor,Pahang,Perak,Kedah,Kelantan,Terengganu,Selangor','Lesser Antilles':'Dominica,Guadeloupe,Martinique,Grenada,Saint Lucia','Cape Prov.':'Western Cape,Eastern Cape,Northern Cape'}
    AL={a:b.split(',') for a,b in AL.items()}
    K2={'U.S.A.':'United States','x':None}
    def pt(name):
        if name in AL:
            if name not in pts or len(pts[name])<5 or name=='Cape Prov.': pts[name]=[q for x in AL[name] for q in pts.get(x,[])]
        n=K2.get(name,name)
        if n in pts and len(pts[n])>=5: return n
        return None
    def part(ds,a):
        a=np.array(a); lo=np.percentile(a,1,axis=0); hi=np.percentile(a,99,axis=0); f=(a-lo)/np.maximum(hi-lo,1e-6)
        a=a[((f>=0)&(f<=1)).all(1)]; f=(a-lo)/np.maximum(hi-lo,1e-6)
        if not ds: return a
        m=np.zeros(len(a),bool)
        for d in ds:
            d=d.strip('.'); q=np.ones(len(a),bool); y,x=f[:,0],f[:,1]
            if 'N' in d: q&=y>=.5
            if 'S' in d: q&=y<=.5
            if 'E' in d: q&=x>=.5
            if 'W' in d: q&=x<=.5
            if d=='C' or d=='CENTRAL': q&=(abs(y-.5)<=.3)&(abs(x-.5)<=.3)
            elif 'C' in d: q&=(abs((x if d.strip('C') in('N','S') else y)-.5)<=.3)
            m|=q
        return a[m]
    def ends(p):  # every place a piece names, as points; None where one of them cannot be placed
        out=[]; q=re.sub(r'\([^)]*\)',lambda m:m[0].replace(' to ','~').replace(' & ',';').replace(', ',';').replace(' and ',';'),p)
        for e in re.split(r' to | and ',q):
            e=e.strip(); br=re.search(r'\(([^)]*)\)',e); e=re.sub(r'\s*\([^)]*\)','',e).strip()
            ds=re.findall(D,e); n=re.sub(r'(?:'+D+r' ?(?:& )?)+','',e).strip()
            if e.endswith('C. America') and not e.startswith('SC'): n='C. America'; ds=ds[:-1]
            c=pt(n)
            if not c: return None
            if br:
                a=[]
                for x in re.split(r';|~',br[1]):
                    x=re.sub(r'^(?:'+D+r'(?: & )?;?)+ *','',x.strip()); a+=prov.get((c,fold(x)),[])
                if a: out.append(np.array(a)); continue
            a=part(ds,pts[c])
            if len(a)<2: return None
            out.append(a)
        return np.vstack(out)
    def hull(P):
        P=sorted(set(map(tuple,P[:,::-1])))
        if len(P)<3: return P
        cr=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
        def half(q):
            h=[]
            for p in q:
                while len(h)>1 and cr(h[-2],h[-1],p)<=0: h.pop()
                h.append(p)
            return h[:-1]
        return half(P)+half(P[::-1])
    def dist(H,at):  # km from the drawn area, 0 within it
        y,x=at; c=math.cos(math.radians(y)); ins=len(H)>2; best=1e9
        for i in range(len(H)):
            (x1,y1),(x2,y2)=H[i],H[(i+1)%len(H)]
            if (x2-x1)*(y-y1)-(y2-y1)*(x-x1)<0: ins=False
            ax,ay,bx,by=(x1-x)*c,y1-y,(x2-x)*c,y2-y; dx,dy=bx-ax,by-ay; L=dx*dx+dy*dy; t=0 if L==0 else max(0,min(1,-(ax*dx+ay*dy)/L))
            best=min(best,111.2*math.hypot(ax+t*dx,ay+t*dy))
        return 0 if ins else best
    pieces=lambda w:[p for p in re.split(r', (?![^(]*\))',w)]
    ispath=lambda p:' to ' in re.sub(r'\([^)]*\)','',p)
    @lru_cache(None)
    def area(p): e=ends(p); return None if e is None else hull(e)
    def stretch_ok(w,at):
        """True where a stretch in the words may hold the place, or cannot be read: then the page is left alone."""
        for p in pieces(w):
            if not ispath(p): continue
            H=area(p)
            if H is None or dist(H,at)<=BUF: return True
        return False
    def near_named(c,m,at):
        names=[fold(re.sub(r'^(?:'+D+r'(?: & )?)+ *','',x)) for x in re.split(r', | & ',re.search(r'\(([^)]*)\)',m)[1])]
        a=[q for x in names for q in prov.get((c,x),[])]
        return len(a)<8 or min(km(at,q) for q in a)<=100
    # Round 444: read by hand and decided there, so the stretch test (BUF) does not take them back: every page 100 to 250 km from its drawn
    # stretch was read against Kew's words (432), and these lie plainly in another part of the country than the part the words name. The
    # snapdragon is the reviewer's (reply 140); Aspidistra elatior no rule can reach, "S. Japan" having its place in the middle third;
    # the royal palm of round 439 is held here, since the rule let it go when the corpus grew.
    FIRM={ # each with its reason and the day it was read, for the next reader to judge (the reviewer's reply 144); countries and compass points only
        'Allium staticiforme': 'Kew: S. Greece; the spot is in the north; read 29 December 2026',
        'Allium tuberosum': 'Kew: to Shanxi; the spot is north-east of it; read 29 December 2026',
        'Antirrhinum majus': "the reviewer's reply 140: planted far outside the range Kew names; read 29 December 2026",
        'Aphelandra crispata': 'Kew: NE. Ecuador; the spot is in the west; read 29 December 2026',
        'Armoracia rusticana': 'Kew: S. Ukraine; the spot is in the north-west; read 29 December 2026',
        'Aspidistra elatior': "Kew: S. Japan; the spot is in the middle third, which Kew writes C. & S. Japan on 454 pages (yes in the reviewer's reply 144); read 29 December 2026",
        'Campanula herminii': 'Kew: C. & S. Spain; the spot is in the north-west; read 29 December 2026',
        'Chionanthus pubescens': 'Kew: S. Ecuador; the spot is in the north; read 29 December 2026',
        'Cleome boliviensis': 'Kew: C. Peru; the spot is in the north; read 29 December 2026',
        'Collinsia heterophylla': 'Kew: S. California; the spot is in the north; read 29 December 2026',
        'Cynoglossum montanum': 'Kew: NW. Türkiye; the spot is in the south; read 29 December 2026',
        'Echinopsis pachanoi': 'Kew: S. Ecuador; the spot is in the north; read 29 December 2026',
        'Habenaria pantlingiana': 'Kew names no part of central India, where the spot is; read 29 December 2026',
        'Hedera colchica': 'Kew: N. Türkiye; the spot is on the south coast; read 29 December 2026',
        'Heliconia pastazae': 'Kew: S. Colombia; the spot is in the north-east; read 29 December 2026',
        'Lamprocapnos spectabilis': 'Kew: to N. Korea; the spot is in South Korea; read 31 December 2026',
        'Lagunaria patersonia': 'Kew: NE. New South Wales; the spot is in the south; read 29 December 2026',
        'Macrozamia lucida': 'Kew: NE. New South Wales; the spot is in the south; read 29 December 2026',
        'Mertensia viridis': 'Kew: N. Colorado; the spot is in the south; read 29 December 2026',
        'Narcissus × compressus': 'Kew: SW. France; the spot is in the south-east; read 29 December 2026',
        'Persea bernardii': 'Kew: NE. Colombia; the spot is in the north-west; read 29 December 2026',
        'Phacelia campanularia': 'Kew: SW. California; the spot is in the north; read 29 December 2026',
        'Phyllostachys aurea': 'the spot is in a province north of those Kew names, away from Vietnam; read 29 December 2026',
        'Pilea cadierei': 'the spot is in a province north of those Kew names, away from Vietnam; read 29 December 2026',
        'Prestoea decurrens': 'Kew: W. Ecuador; the spot is in the east; read 29 December 2026',
        'Romulea clusiana': 'Kew: S. & SW. Spain; the spot is in the north-west; read 29 December 2026',
        'Roystonea princeps': 'Kew: SW. Jamaica; the spot is outside it, held from round 439; read 29 December 2026',
        'Sedum morganianum': 'Kew names three states of Mexico and the spot is in none of them, nor are most of the open records; read 31 December 2026',
        'Sobralia powellii': 'Kew: NW. Ecuador; the spot is in the south-west; read 29 December 2026',
        'Utricularia alpina': 'Kew: N. Colombia; the spot is in the south-west; read 29 December 2026',
    }
    firm=[k for k in sp if idx[k]['name'] in FIRM and sp[k]['at']]; print('read by hand, firm:',len(firm),'of',len(FIRM))
    hand=[h[0] for h in rare if idx[h[0]]['name'] in HAND and h[0] not in firm]
    hole=[];spot={};was=collections.Counter();lost=[]
    for src,ks in(('by the rule',[x[0] for x in keep if not path(x[0],x[1])]),('by the province',[k for k,m in pk if 'Baja California' not in m]),('read by hand',hand)):
        for k in ks:
            w=kw[k][0]; at=sp[k]['at']
            pl,co=idx[k]['spot'].rsplit(', ',1)
            if any(fold(pl) in fold(b) for b in re.findall(r'\(([^)]*)\)',w)): was['its own province is named']+=1; continue
            if k in firm: continue
            if stretch_ok(w,at): was[src+': in a stretch']+=1; lost.append((idx[k]['name'],w,idx[k]['spot'],src,[area(p) and round(dist(area(p),at)) for p in pieces(w) if ispath(p)])); continue
            if src=='by the province':
                br=dict(pk)[k]; c=pl_c=idx[k]['spot'].rsplit(', ',1)[1]
                names=[fold(re.sub(r'^(?:'+D+r'(?: & )?)+ *','',x)) for x in re.split(r', | & ',re.search(r'\(([^)]*)\)',br)[1])]
                P=[q for x in names for q in prov.get((c,x),[])]
                if len(names)>1 and len(P)>=3 and dist(hull(np.array(P)),at)==0: was['inside the provinces named']+=1; hole.append((idx[k]['name'],w,idx[k]['spot'])); continue
            if src=='by the province' and near_named(idx[k]['spot'].rsplit(', ',1)[1],dict(pk)[k],at): was['province within 100 km']+=1; continue
            spot[k]=src
    for k in firm: spot[k]='read by hand, firm'
    print('BUF',BUF,collections.Counter(spot.values()),dict(was))

    sh={}; cut=0; unread=0
    for k,ts in allt.items():
        o=sp[k]['open']
        if len(o)<10: continue
        ok=[t for t in ts if alike(t) and not path(k,t)]; best=0
        P=[p for p in pieces(kw[k][0]) if ispath(p)]; H=[area(p) for p in P]; first=0
        for t in ok:
            b=box[t[1]]; ds=re.findall(D,t[0]); c=0; c0=0
            for y,x in o:
                if not(b[0]<=y<=b[1] and b[2]<=x<=b[3]): continue
                fy=(y-b[0])/(b[1]-b[0]); fx=(x-b[2])/(b[3]-b[2])
                if all(off(d,fy,fx) for d in ds) and share(t,round(y),round(x))<.05 and regof(y,x) in code[t[1]]:
                    c0+=1
                    if all(h is not None and dist(h,(y,x))>BUF for h in H): c+=1
            best=max(best,c/len(o)); first=max(first,c0/len(o))
        if best>=.1: sh[k]=best
        elif first>=.1: cut+=1; unread+=any(h is None for h in H)

    bracket=lambda k: re.search(r'\([^)]*\bto ',kw[k][0])
    out={k:[int(k in spot),round(sh.get(k,0),2)] for k in sorted(set(spot)|set(sh)) if not bracket(k)}
    json.dump(out,open(sys.argv[2],'w'),indent=0); print('pages',len(out),'place',sum(v[0] for v in out.values()),'records',sum(v[1]>0 for v in out.values()),'both',sum(v[0] and v[1]>0 for v in out.values()))

