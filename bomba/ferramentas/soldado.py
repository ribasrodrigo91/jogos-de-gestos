# Molda e veste o soldado dos dois times. Na raiz do repositório: python3 bomba/ferramentas/soldado.py <pasta com os arquivos do MakeHuman>
# Entrada: MakeHuman hm08 (CC0). Saída: bomba/a/soldado.bin + soldado.json
import json,numpy as np,math,sys
D=sys.argv[1].rstrip('/')+'/'; V=[];VT=[];F={};c=None
for l in open(D+'base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': c=p[1]
    elif p[0]=='f': F.setdefault(c,[]).append([int(q.split('/')[0])-1 for q in p[1:]])
V=np.array(V)
for f,k in (('caucasian-male-young',1),('universal-male-young-averagemuscle-averageweight',.55),('universal-male-young-maxmuscle-averageweight',.45)):
    for l in open(D+f+'.target'):
        p=l.split()
        if l[0]!='#' and len(p)==4: V[int(p[0])]+=k*np.array([float(x) for x in p[1:]])
S=json.load(open(D+'default.mhskel')); W=json.load(open(D+'default_weights.mhw'))['weights']
J={k:V[v].mean(0) for k,v in S['joints'].items()}; head=lambda b:J[S['bones'][b]['head']]; tail=lambda b:J[S['bones'][b]['tail']]
floor=V[[i for f in F['body'] for i in f]][:,1].min(); K=.176/ (1.76*0+ .176) * (1.74/(V[[i for f in F['body'] for i in f]][:,1].max()-floor))
BN=['hips','spine','chest','neck','head']+[b+s for s in 'LR' for b in ('clav','uarm','farm','hand','thigh','shin','foot')]
MAP={'root':'hips','spine05':'hips','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','neck01':'neck','neck02':'neck','neck03':'head','head':'head'}
for s in 'LR': MAP.update({f'pelvis.{s}':'hips',f'clavicle.{s}':'clav'+s,f'shoulder01.{s}':'clav'+s,f'upperarm01.{s}':'uarm'+s,f'upperarm02.{s}':'uarm'+s,f'lowerarm01.{s}':'farm'+s,f'lowerarm02.{s}':'farm'+s,f'wrist.{s}':'hand'+s,f'upperleg01.{s}':'thigh'+s,f'upperleg02.{s}':'thigh'+s,f'lowerleg01.{s}':'shin'+s,f'lowerleg02.{s}':'shin'+s,f'foot.{s}':'foot'+s})
def m(b):
    while b not in MAP: b=S['bones'][b]['parent']
    return MAP[b]
w=np.zeros((len(V),len(BN)))
for b,l in W.items():
    if b in S['bones']:
        j=BN.index(m(b))
        for i,x in l: w[i,j]+=x
PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}; HD={'hips':head('spine05'),'spine':head('spine04'),'chest':head('spine02'),'neck':head('neck01'),'head':head('neck03')}
for s in 'LR':
    PAR.update({'clav'+s:'chest','uarm'+s:'clav'+s,'farm'+s:'uarm'+s,'hand'+s:'farm'+s,'thigh'+s:'hips','shin'+s:'thigh'+s,'foot'+s:'shin'+s})
    HD.update({'clav'+s:head('clavicle.'+s),'uarm'+s:head('upperarm01.'+s),'farm'+s:head('lowerarm01.'+s),'hand'+s:head('wrist.'+s),'thigh'+s:head('upperleg01.'+s),'shin'+s:head('lowerleg01.'+s),'foot'+s:head('foot.'+s)})
def rot(ax,a):
    x,y_,z=ax/np.linalg.norm(ax); c_,s_=math.cos(a),math.sin(a); K_=np.array([[0,-z,y_],[z,0,-x],[-y_,x,0]]); return np.eye(3)+s_*K_+(1-c_)*K_@K_
def curl():
    G={}; order=[]
    def visit(b):
        if b in order: return
        p=S['bones'][b]['parent']
        if p: visit(p)
        order.append(b)
    for b in S['bones']: visit(b)
    for b in order:
        p=S['bones'][b]['parent']; Rp,tp=G[p] if p else (np.eye(3),np.zeros(3)); Rl=np.eye(3)
        if b.startswith('finger'):
            f,rest_=b[6],b[7:]; sd=b[-1]; kn=head(f'finger5-1.{sd}')-head(f'finger2-1.{sd}'); d=tail(f'finger3-3.{sd}')-head(f'finger3-1.{sd}')
            if f=='1': Rl=rot(kn,(-1 if sd=='L' else 1)*-.12)
            else:
                ax=kn/np.linalg.norm(kn); Rl=rot(ax,(1 if sd=='L' else -1)*CURL*{'1':.75,'2':1.0,'3':.7}[b[8]])
                if b[8]=='1':
                    own=tail(b)-head(b); n_=np.cross(ax,d); n_/=np.linalg.norm(n_); own=own-n_*(own@n_); d2=d-n_*(d@n_); an_=math.atan2(np.cross(own,d2)@n_,own@d2); Rl=Rl@rot(n_,an_*.8)
        h_=head(b); G[b]=(Rp@Rl,Rp@(h_-Rl@h_)+tp)
    O=np.zeros_like(V); tot=np.zeros(len(V))
    for b,l in W.items():
        if b in G and l:
            i=np.array([a for a,_ in l]); x=np.array([c_ for _,c_ in l]); Rg,tg=G[b]; np.add.at(O,i,(V[i]@Rg.T+tg)*x[:,None]); np.add.at(tot,i,x)
    ok=tot>.5; V[ok]=O[ok]/tot[ok,None]
CURL=.62; curl()
ix={b:i for i,b in enumerate(BN)}; H=np.array([HD[b] for b in BN])
def compact(fs):
    u=sorted({i for f in fs for i in f}); r={v:i for i,v in enumerate(u)}; return V[u].copy(),w[u].copy(),[[r[i] for i in f] for f in fs],np.array(u)
def tris(fs): return np.array([t for f in fs for t in ([f[0],f[1],f[2]],[f[0],f[2],f[3]] if len(f)==4 else [f[0]]*3) if len(set(t))==3])
def nrm(P,fs):
    T=tris(fs); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N=np.zeros_like(P)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def smooth(P,fs,it=1,k=.5):
    E={(min(a,b),max(a,b)) for f in fs for a,b in zip(f,f[1:]+f[:1])}; E=np.array(list(E)); d=np.zeros(len(P)); np.add.at(d,E[:,0],1); np.add.at(d,E[:,1],1)
    for _ in range(it):
        A=np.zeros_like(P); np.add.at(A,E[:,0],P[E[:,1]]); np.add.at(A,E[:,1],P[E[:,0]]); P=P*(1-k)+k*A/d[:,None]
    return P
def subdiv(P,W_,fs):
    P=list(P);W_=list(W_);e={};o=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in e: e[k]=len(P);P.append((P[a]+P[b])/2);W_.append((W_[a]+W_[b])/2)
        return e[k]
    for f in fs:
        if len(set(f))<4: continue
        a,b,c_,d=f; ab,bc,cd,da=mid(a,b),mid(b,c_),mid(c_,d),mid(d,a); m_=len(P);P.append((P[a]+P[b]+P[c_]+P[d])/4);W_.append((W_[a]+W_[b]+W_[c_]+W_[d])/4)
        o+=[[a,ab,m_,da],[ab,b,bc,m_],[m_,bc,c_,cd],[da,m_,cd,d]]
    return np.array(P),np.array(W_),o
def cut(P,W_,fs,keep):
    fs=[f for f in fs if all(keep[i] for i in f)]; u=sorted({i for f in fs for i in f}); r={v:i for i,v in enumerate(u)}; return P[u],W_[u],[[r[i] for i in f] for f in fs]
def clip(P,W_,fs,fld,uvn=None):
    T=tris(fs); Pp=list(P); Ww=list(W_); e={}; o=[]
    def x(a,b):
        k=(min(a,b),max(a,b))
        if k not in e: t=fld[k[0]]/(fld[k[0]]-fld[k[1]]); e[k]=len(Pp); Pp.append(P[k[0]]*(1-t)+P[k[1]]*t); Ww.append(W_[k[0]]*(1-t)+W_[k[1]]*t)
        return e[k]
    for t in T:
        q=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if fld[a]>0: q.append(a)
            if (fld[a]>0)!=(fld[b]>0): q.append(x(a,b))
        if len(q)>=3: o.append(q[:3])
        if len(q)==4: o.append([q[0],q[2],q[3]])
    u=sorted({i for f in o for i in f}); r={v:i for i,v in enumerate(u)}; return np.array(Pp)[u],np.array(Ww)[u],[[r[i] for i in f] for f in o]
M=lambda *a:np.min(np.stack(np.broadcast_arrays(*a)),0)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hsh(p): return np.modf(np.abs(np.sin(p@np.array([127.1,311.7,74.7]))*43758.5453))[0]
def noise(p):
    i=np.floor(p);f=p-i;f=f*f*(3-2*f);r=0
    for a in (0,1):
        for b in (0,1):
            for c_ in (0,1): r=r+hsh(i+np.array([a,b,c_]))*np.where(a,f[:,0],1-f[:,0])*np.where(b,f[:,1],1-f[:,1])*np.where(c_,f[:,2],1-f[:,2])
    return r*2-1
parts=[]
def add(name,mat,P,W_,fs,col=None,uv=None,flip=False):
    N=nrm(P,fs);T=tris(fs)
    if flip: T=T[:,::-1];N=-N
    if uv is None:
        a=np.abs(N); uv=np.where((a[:,0]>a[:,2])[:,None],P[:,[2,1]],P[:,[0,1]])*.32
    if col is None: col=np.ones((len(P),3))
    parts.append(dict(name=name,mat=mat,P=(P-[0,floor,0])*K,N=N,W=W_,T=T,C=col,UV=uv))
arm=lambda W_:sum(W_[:,ix[b+s]] for s in 'LR' for b in ('uarm','farm','hand'))
fa=lambda W_:sum(W_[:,ix[b+s]] for s in 'LR' for b in ('farm','hand'))
def along(P,b,e):  # posição relativa no segmento
    r=np.zeros(len(P));
    for s,x in (('L',P[:,0]>=0),('R',P[:,0]<0)): a,z=HD[b+s],HD[e+s]; d=z-a; r=np.where(x,(P-a)@d/(d@d),r)
    return r
# --- cabeça e pescoço
P0,W0,F0,_=compact(F['body']); eye=np.mean([V[i] for f in F['helper-l-eye'] for i in f],0); mouth=J[S['bones']['oris04.L']['head']]
P,w_,fs=cut(P0,W0,F0,(P0[:,1]>5.8)&(np.abs(P0[:,0])<1.6)); N=nrm(P,fs); C=np.ones((len(P),3))*(1+.05*noise(P*3)[:,None])
br=np.exp(-(((np.abs(P[:,0])-.36)/.27)**4+((P[:,1]-(eye[1]+.27+.08*np.abs(P[:,0])))/.07)**2))*(P[:,2]>1.0); C=C*(1-br[:,None]*.8)+br[:,None]*.8*np.array([.15,.1,.08])
lips=np.exp(-((P[:,0]/.27)**4+((P[:,1]-7.5)/.13)**2))*(P[:,2]>1.35); C=C*(1-lips[:,None]*.5)+C*lips[:,None]*.5*np.array([.78,.5,.52]); add('pele','skin',P,w_,fs,C)
for s in 'LR':
    E,ew,ef,_=compact(F[f'helper-{s.lower()}-eye']); r=np.linalg.norm(E[:,:2]-E[:,:2].mean(0),axis=1); f=E[:,2]>E[:,2].mean(); c0=np.tile([.8,.76,.7],(len(E),1)); c0[f&(r<.075)]=[.13,.06,.03]; c0[f&(r<.03)]=[.01,.01,.01]; add('olho'+s,'eye',E,ew,ef,c0)
# touca: casca da cabeça com abertura nos olhos
n=nrm(P0,F0); q=P0+n*.055; k=M(P0[:,1]-5.95,1.5-np.abs(P0[:,0]),np.maximum(np.maximum(np.abs(P0[:,1]-eye[1]-.02)-.2,np.abs(P0[:,0])-.78),.55-P0[:,2])); a,b_,f_=clip(q,W0,F0,k); add('touca','mask',a,b_,f_)
# luvas: as mãos já vêm fechadas
t0=along(P0,'farm','hand'); k=M(fa(W0)-.5,t0-.8); a,b_,f_=clip(P0+n*.035,W0,F0,k); add('luvas','glove',a,b_,f_)
# --- farda, a partir da malha auxiliar
P,w_,fs,_=compact(F['helper-tights']); N=nrm(P,fs); A=arm(w_); tf=along(P,'farm','hand'); tu=along(P,'uarm','farm'); y=P[:,1]
fold=noise(P*[1.6,3.2,1.6])*.07+np.sin(tu*30+P[:,2]*3)*.025*sm(.4,.9,A); Q=P+N*(.14+.1*sm(0,.7,A)+fold)[:,None]
k=M(np.where(np.abs(P[:,0])>3.0,.97-tf,1),A-.35); a,b_,f_=clip(Q,w_,fs,k); add('mangas','jacket',a,b_,f_)
k=M(y-1.2,np.maximum(6.62-y,np.abs(P[:,0])-1.35),.6-A); a,b_,f_=clip(Q,w_,fs,k); add('tronco','jacket',a,b_,f_)
k=M(y-2.3,5.75-y,.34-A,np.maximum(1.25-np.abs(P[:,0]),5.2-y)); Q=smooth(P,fs,2)+N*(.34+noise(P*1.3)*.02)[:,None]; a,b_,f_=clip(Q,w_,fs,k); add('colete','vest',a,b_,f_)
# calça larga, presa na bota
sd=np.where(P[:,0]>=0,1,-1); cx=np.interp(-y,[-1.15,-.34,3.11,7.46],[1.1,1.03,1.53,1.96])*sd; cz=np.interp(-y,[-1.15,3.11,7.46],[0,.31,.19]); rx=P[:,0]-cx; rz=P[:,2]-cz; an=np.arctan2(rz,rx*sd); inner=sm(-.3,.6,np.cos(an))
R=np.stack([rx,0*rx,rz],1); R/=np.maximum(np.linalg.norm(R,axis=1,keepdims=True),.05); R=np.where((y>.6)[:,None],N,R); vol=np.interp(-y,[-2.1,-1.2,0,1.4,3,4.5,5.3,5.8],[.1,.14,.26,.36,.42,.46,.36,.1])*(.5+.5*inner); wr=noise(P*[1.3,2.4,1.3])*.1*sm(0,-2,y)
a,b_,f_=clip(P+R*(vol+wr)[:,None],w_,fs,M(2.0-y,y+5.7,.4-A)); a=smooth(a,f_,1,.3); add('calca','pants',a,b_,f_)
Q=P+N*np.interp(-y,[5.0,5.6,6.5,7.5,8.3],[.22,.18,.15,.14,.1])[:,None]; Q[:,1]=np.maximum(Q[:,1],floor-.02); a,b_,f_=clip(Q,w_,fs,-5.2-y); add('bota','boot',a,b_,f_)
# exporta
bl=b'';meta=[]
def put(a):
    global bl; o=len(bl); bl+=a.tobytes(); bl+=b'\0'*(-len(bl)%4); return [o,a.size]
for p in parts:
    s=np.argsort(-p['W'],axis=1)[:,:4]; ww=np.take_along_axis(p['W'],s,1); ww/=np.maximum(ww.sum(1,keepdims=True),1e-9)
    meta.append(dict(name=p['name'],mat=p['mat'],p=put(p['P'].astype('f4')),n=put(p['N'].astype('f4')),uv=put(p['UV'].astype('f4')),c=put(p['C'].astype('f4')),si=put(s.astype('u2')),sw=put(ww.astype('f4')),i=put(p['T'].astype('u4')))); print(p['name'],len(p['P']),len(p['T']))
hp=(H-[0,floor,0])*K; ends={'head':((tail('head')-[0,floor,0])*K).tolist(),**{'hand'+s:((tail('wrist.'+s)-[0,floor,0])*K).tolist() for s in 'LR'},**{'foot'+s:((tail('foot.'+s)-[0,floor,0])*K).tolist() for s in 'LR'}}
json.dump(dict(bones=[dict(name=b,parent=PAR[b],head=hp[ix[b]].tolist()) for b in BN],ends=ends,parts=meta,K=K,floor=floor,eye=((eye-[0,floor,0])*K).tolist()),open('bomba/a/soldado.json','w')); open('bomba/a/soldado.bin','wb').write(bl); print(len(bl)//1024,'K')
