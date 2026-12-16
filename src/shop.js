/* ============================================================================
   SHOP.JS : the six ShopSense labs from the course's ML Studio page, with generated
   customers. The labs keep their own drawing helpers and styles, in a shadow root.
   SHOP.mount(name, element) starts a lab and returns its clean-up function.
   ========================================================================== */
(function(){
/* ================= utilities ================= */
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const mean=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length);
const sig=z=>1/(1+Math.exp(-clamp(z,-35,35)));
function rng(seed){let s=(seed>>>0)||1;return()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)}
const randn=r=>Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(TAU*r());
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f3=v=>Number.isFinite(v)?(Math.abs(v)>=1000?v.toFixed(0):Math.abs(v)>=100?v.toFixed(1):v.toFixed(3)):'—';
const pct=v=>Number.isFinite(v)?(100*v).toFixed(1)+'%':'—';
const rs=v=>'Rs '+Math.round(v).toLocaleString('en-US');
const pad2=n=>String(n).padStart(2,'0');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEAL='#1b7a6c',RED='#d4472c',GOLD='#cf9526',BLUE='#2d5c9c',INK='#17202b',PAL=[TEAL,RED,BLUE,GOLD,'#7a4fa3','#4f8a3a','#b5557f'];

/* ================= canvas helpers ================= */
function fitCanvas(cv,maxD=2){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,maxD),W=Math.max(1,r.width),H=Math.max(1,r.height);
  if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);return {g,W,H}}
const tick=v=>Math.abs(v)>=10?v.toFixed(0):String(+v.toFixed(2));
function axes(g,W,H,xr,yr,o={}){const p=o.pad||[42,12,12,30],L=p[0],T=p[1],R=W-p[2],B=H-p[3];
  const sx=x=>L+(x-xr[0])/(xr[1]-xr[0])*(R-L),sy=y=>B-(y-yr[0])/(yr[1]-yr[0])*(B-T);
  g.fillStyle='#fbfaf6';g.fillRect(0,0,W,H);g.strokeStyle='rgba(23,32,43,.07)';g.lineWidth=1;g.font='10px "JetBrains Mono",monospace';g.fillStyle='#8a929c';
  const nt=o.ticks||5;for(let i=0;i<=nt;i++){const x=lerp(xr[0],xr[1],i/nt),y=lerp(yr[0],yr[1],i/nt);g.beginPath();g.moveTo(sx(x),T);g.lineTo(sx(x),B);g.moveTo(L,sy(y));g.lineTo(R,sy(y));g.stroke();
    g.textAlign='center';g.textBaseline='top';g.fillText(o.fx?o.fx(x):tick(x),sx(x),B+5);g.textAlign='right';g.textBaseline='middle';g.fillText(o.fy?o.fy(y):tick(y),L-6,sy(y))}
  g.strokeStyle='rgba(23,32,43,.32)';g.strokeRect(L,T,R-L,B-T);g.fillStyle='#3f4b59';g.font='600 11px Inter,sans-serif';
  if(o.xl){g.textAlign='right';g.textBaseline='bottom';g.fillText(o.xl,R,H-1)}
  if(o.yl){g.save();g.translate(10,(T+B)/2);g.rotate(-Math.PI/2);g.textAlign='center';g.textBaseline='middle';g.fillText(o.yl,0,0);g.restore()}
  return {sx,sy,L,T,R,B,ix:px=>xr[0]+(px-L)/(R-L)*(xr[1]-xr[0]),iy:py=>yr[0]+(B-py)/(B-T)*(yr[1]-yr[0])}}
function dot(g,x,y,r,fill,stroke='#fff',lw=1.2){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
function diamond(g,x,y,r,fill,stroke,lw=1.6){g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
function lineChart(cv,series,o){const {g,W,H}=fitCanvas(cv),xs=o.x,all=series.flatMap(s=>s.y).filter(Number.isFinite);let lo=o.ymin??Math.min(...all),hi=o.ymax??Math.max(...all);if(!(hi-lo>1e-9))hi=lo+1;
  const padY=o.ymin!=null&&o.ymax!=null?0:(hi-lo)*.08,A=axes(g,W,H,[xs[0],xs[xs.length-1]],[o.ymin??lo-padY,o.ymax??hi+padY],{pad:[40,10,10,28],ticks:4,xl:o.xl,fy:o.fy});
  g.save();g.beginPath();g.rect(A.L,A.T,A.R-A.L,A.B-A.T);g.clip();
  for(const s of series){g.beginPath();let on=false;s.y.forEach((v,i)=>{if(!Number.isFinite(v))return;const X=A.sx(xs[i]),Y=A.sy(v);on?g.lineTo(X,Y):(g.moveTo(X,Y),on=true)});g.strokeStyle=s.c;g.lineWidth=s.w||2;g.setLineDash(s.dash||[]);g.stroke();g.setLineDash([]);
    if(s.dots)s.y.forEach((v,i)=>Number.isFinite(v)&&dot(g,A.sx(xs[i]),A.sy(v),3,s.c,'#fff',1))}
  if(o.mark!=null){const X=A.sx(o.mark);g.strokeStyle='rgba(212,71,44,.75)';g.setLineDash([4,4]);g.lineWidth=1.5;g.beginPath();g.moveTo(X,A.T);g.lineTo(X,A.B);g.stroke();g.setLineDash([])}
  g.restore();
  if(o.legend){g.font='600 10.5px Inter,sans-serif';g.textAlign='left';g.textBaseline='middle';let y=A.T+10;for(const [t,c] of o.legend){g.fillStyle=c;g.fillRect(A.R-112,y-1.5,14,3);g.fillStyle='#3f4b59';g.fillText(t,A.R-93,y);y+=15}}
  return A}
let live={on:true};
function rafLoop(fn){const L=live;let id=0,last=performance.now(),alive=true;const f=now=>{if(!alive)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(L.on)fn(dt,now);id=requestAnimationFrame(f)};id=requestAnimationFrame(f);return()=>{alive=false;cancelAnimationFrame(id)}}
function watch(el,cb){const ro=new ResizeObserver(()=>cb());ro.observe(el);return()=>ro.disconnect()}

/* ================= data (seeded, synthetic ShopSense customers) ================= */
function churnData(seed,noise=1,n=260){const r=rng(seed),out=[];for(let i=0;i<n;i++){const c=r()<.42?1:0,m=c?[-.85,-.55]:[.75,.55],s=.5+.45*noise,z1=randn(r),z2=randn(r);
  out.push({x:clamp(m[0]+s*z1,-3.1,3.1),y:clamp(m[1]+s*(.35*z1+.94*z2),-3.1,3.1),c})}return out}
function split(pts,seed,frac=.3){const r=rng(seed),idx=pts.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
  const nt=Math.round(pts.length*frac);return {test:idx.slice(0,nt).map(i=>pts[i]),train:idx.slice(nt).map(i=>pts[i])}}
function demandData(seed,noise,n=70){const r=rng(seed);return Array.from({length:n},()=>{const x=10*r();return {x,y:8+3.1*x+4*noise*randn(r)}})}
function segData(seed,noise,n=212){const r=rng(seed),C=[[-1.6,1.3],[1.5,1.6],[1.5,-1.3],[-1.3,-1.5]];return Array.from({length:n},(_,i)=>{const c=C[i%4],s=.3+.33*noise;return {x:c[0]+s*randn(r),y:c[1]+s*randn(r)}})}

/* ================= models (from scratch) ================= */
function neighbours(train,q,k,p){return train.map(o=>({o,d:p===1?Math.abs(o.x-q.x)+Math.abs(o.y-q.y):Math.hypot(o.x-q.x,o.y-q.y)})).sort((a,b)=>a.d-b.d).slice(0,k)}
function solve(A,b){const n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let j=0;j<n;j++){let k=j;for(let i=j+1;i<n;i++)if(Math.abs(M[i][j])>Math.abs(M[k][j]))k=i;[M[j],M[k]]=[M[k],M[j]];
  const pv=Math.abs(M[j][j])<1e-14?1e-14:M[j][j];for(let a=j;a<=n;a++)M[j][a]/=pv;for(let i=0;i<n;i++)if(i!==j){const v=M[i][j];if(v)for(let a=j;a<=n;a++)M[i][a]-=v*M[j][a]}}return M.map(r=>r[n])}
function treeFit(d,depth,r=null,minLeaf=3){const p=mean(d.map(o=>o.c)),node={p};if(depth===0||d.length<2*minLeaf||p===0||p===1)return node;
  const gini=(n1,n)=>{const q=n1/n;return 2*q*(1-q)};let best=gini(d.reduce((s,o)=>s+o.c,0),d.length)-1e-9,ch=null;
  for(const k of (r?[r()<.5?'x':'y']:['x','y'])){const s=[...d].sort((a,b)=>a[k]-b[k]),tot=s.reduce((a,o)=>a+o.c,0);let left=0;
    for(let i=1;i<s.length;i++){left+=s[i-1].c;if(i<minLeaf||s.length-i<minLeaf||s[i][k]===s[i-1][k])continue;const sc=(i*gini(left,i)+(s.length-i)*gini(tot-left,s.length-i))/s.length;if(sc<best){best=sc;ch={k,v:(s[i][k]+s[i-1][k])/2,i,s}}}}
  if(!ch)return node;return {p,k:ch.k,v:ch.v,l:treeFit(ch.s.slice(0,ch.i),depth-1,r,minLeaf),h:treeFit(ch.s.slice(ch.i),depth-1,r,minLeaf)}}
function treeP(t,x,y){while(t.k)t=(t.k==='x'?x:y)<t.v?t.l:t.h;return t.p}
const M={
  knn(train,k,p=2){return (x,y)=>{let s=0;for(const n of neighbours(train,{x,y},k,p))s+=n.o.c;return s/k}},
  logisticW(train,iters=600,lr=.8){let w=[0,0,0];for(let t=0;t<iters;t++){const g=[0,0,0];for(const o of train){const e=sig(w[0]+w[1]*o.x+w[2]*o.y)-o.c;g[0]+=e;g[1]+=e*o.x;g[2]+=e*o.y}w=w.map((v,j)=>v-lr*g[j]/train.length)}return w},
  logistic(train){const w=M.logisticW(train);return (x,y)=>sig(w[0]+w[1]*x+w[2]*y)},
  nb(train){const st=[0,1].map(c=>{const d=train.filter(o=>o.c===c),f=k=>{const m=mean(d.map(o=>o[k]));return [m,Math.max(1e-3,mean(d.map(o=>(o[k]-m)**2)))]};return {p:d.length/train.length,x:f('x'),y:f('y')}});
    const ll=(s,x,y)=>Math.log(s.p)-.5*(Math.log(TAU*s.x[1])+(x-s.x[0])**2/s.x[1])-.5*(Math.log(TAU*s.y[1])+(y-s.y[0])**2/s.y[1]);return (x,y)=>sig(ll(st[1],x,y)-ll(st[0],x,y))},
  tree(train,depth){const t=treeFit(train,depth);return (x,y)=>treeP(t,x,y)},
  forest(train,B,depth,seed){const r=rng(seed),ts=[];for(let b=0;b<B;b++)ts.push(treeFit(train.map(()=>train[Math.floor(r()*train.length)]),depth,r));return (x,y)=>mean(ts.map(t=>treeP(t,x,y)))}
};
function polyFit(xs,ys,d,lam=1e-7){const m=d+1,A=Array.from({length:m},()=>Array(m).fill(0)),b=Array(m).fill(0);
  for(let i=0;i<xs.length;i++){const ph=[];let v=1;for(let j=0;j<m;j++){ph.push(v);v*=xs[i]/3}for(let a=0;a<m;a++){b[a]+=ph[a]*ys[i];for(let c=0;c<m;c++)A[a][c]+=ph[a]*ph[c]}}
  for(let j=1;j<m;j++)A[j][j]+=lam;return solve(A,b)}
const polyV=(w,x)=>{let s=0,v=1;for(const c of w){s+=c*v;v*=x/3}return s};
const accOf=(pts,f,t=.5)=>mean(pts.map(o=>+((f(o.x,o.y)>=t)===(o.c===1))));
function confusion(pts,f,t=.5){let tp=0,fp=0,tn=0,fn=0;for(const o of pts){const p=f(o.x,o.y)>=t;if(p&&o.c)tp++;else if(p)fp++;else if(o.c)fn++;else tn++}
  const prec=tp+fp?tp/(tp+fp):NaN,rec=tp+fn?tp/(tp+fn):NaN;return {tp,fp,tn,fn,acc:(tp+tn)/pts.length,prec,rec,f1:prec+rec?2*prec*rec/(prec+rec):NaN,fpr:fp+tn?fp/(fp+tn):0}}
function roc(pts,f){const s=pts.map(o=>[f(o.x,o.y),o.c]).sort((a,b)=>b[0]-a[0]),P=s.filter(a=>a[1]).length,N=s.length-P,curve=[[0,0]];let tp=0,fp=0,auc=0;
  for(let i=0;i<s.length;i++){s[i][1]?tp++:fp++;if(i===s.length-1||s[i+1][0]!==s[i][0]){const [px,py]=curve[curve.length-1],X=fp/N,Y=tp/P;auc+=(X-px)*(Y+py)/2;curve.push([X,Y])}}return {curve,auc}}

/* ================= lab scaffolding ================= */
function labShell(el,L){el.innerHTML=`<div class="lab"><div class="lab-head"><div class="kicker">ShopSense lab</div><h3>${L.title}</h3><p>${L.desc}</p></div>
  <div class="lab-grid"><div class="lab-stage">${L.stage||'<canvas class="cv"></canvas>'}<div class="lab-cap"></div></div><div class="lab-side"><div class="ctrls"></div><div class="btns"></div><div class="stats" aria-live="polite"></div></div></div>
  <div class="lab-extra">${L.extra||''}</div><div class="whatif"><div class="kicker" style="margin-bottom:4px">What-if · predict first, then reveal</div>${L.whatif.map(w=>`<details><summary>${w.q}</summary><p>${w.a}</p></details>`).join('')}</div></div>`;
  return {cv:el.querySelector('.cv'),cap:el.querySelector('.lab-cap'),ctrls:el.querySelector('.ctrls'),btns:el.querySelector('.btns'),stats:el.querySelector('.stats')}}
function slider(box,o,cb){const w=document.createElement('div'),fm=o.fmt||String;w.className='ctl';w.innerHTML=`<label>${o.label}<output>${fm(o.value)}</output></label><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.value}" aria-label="${esc(o.label)}">`;box.appendChild(w);
  const inp=w.querySelector('input'),out=w.querySelector('output');inp.addEventListener('input',()=>{out.textContent=fm(+inp.value);cb(+inp.value)});return {set(v){inp.value=v;out.textContent=fm(v)}}}
function choose(box,o,cb){const w=document.createElement('div');w.className='ctl';w.innerHTML=`<label>${o.label}</label><select aria-label="${esc(o.label)}">${o.options.map((x,i)=>`<option value="${i}" ${i===(o.value||0)?'selected':''}>${esc(x)}</option>`).join('')}</select>`;box.appendChild(w);
  const s=w.querySelector('select');s.addEventListener('change',()=>cb(+s.value));return s}
function btn(box,label,cb){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=cb;box.appendChild(b);return b}
function stats(box,rows){box.innerHTML=rows.map(([k,v,c])=>`<div class="st ${c||''}">${k}<b>${v}</b></div>`).join('')}
const LABS={};

/* ---------- Lab 1: k-NN ---------- */
LABS.knn={title:'Will this customer churn? Ask the neighbours',
 desc:'260 ShopSense customers (engagement and spend, standardised). 70% train, 30% held out. <b>Drag the gold customer</b>: the k nearest training customers vote.',
 whatif:[{q:'Set k = 1. Training accuracy jumps to 100%. Good news?',a:'No. With k = 1 every training point is its own nearest neighbour, so training accuracy is trivially perfect. The jagged boundary and the lower held-out accuracy show the model memorised noise: overfitting.'},
  {q:'Now push k to 25. What happens to the boundary?',a:'It smooths out towards a straight line. Variance falls but bias rises. The cross-validation curve below shows which k works best without touching the held-out customers.'},
  {q:'Switch to Manhattan distance. Why does the neighbourhood turn into a diamond?',a:'The set of points with |Δx| + |Δy| ≤ r is a square rotated 45°. Under the Euclidean norm the same set is a circle. The metric decides who counts as "near".'}],
 mount(el){const S=labShell(el,{...this,extra:`<div class="panel wide"><h4>Validation curve: 5-fold cross-validated accuracy against k</h4><canvas class="pk"></canvas><p class="pnote">Every point uses training customers only, so the held-out accuracy stays an honest final check. Dashed line = current k.</p></div>`});
  const pk=el.querySelector('.pk'),XR=[-3.2,3.2],YR=[-3.2,3.2];let k=7,p=2,noise=1,seed=11,q={x:.3,y:-.2},sp,f,grid,reveal=1,curve=[],down=false,A=null;
  function rebuild(){sp=split(churnData(seed,noise),seed+5);curve=[];for(let kk=1;kk<=25;kk+=2)curve.push(mean([0,1,2,3,4].map(fo=>accOf(sp.train.filter((_,i)=>i%5===fo),M.knn(sp.train.filter((_,i)=>i%5!==fo),kk,p)))));refit()}
  function refit(){f=M.knn(sp.train,k,p);const nx=56,ny=40,v=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[j*nx+i]=f(lerp(XR[0],XR[1],(i+.5)/nx),lerp(YR[1],YR[0],(j+.5)/ny));grid={nx,ny,v};reveal=reduced?1:0;chart();upd()}
  function chart(){lineChart(pk,[{y:curve,c:TEAL,dots:true}],{x:curve.map((_,i)=>1+2*i),mark:k,xl:'k',fy:v=>(100*v).toFixed(0)+'%'})}
  function upd(){const pq=f(q.x,q.y),tr=accOf(sp.train,f),te=accOf(sp.test,f);stats(S.stats,[['Prediction',pq>=.5?'Churn':'Stays',pq>=.5?'bad':'good'],['P(churn) vote',f3(pq)],['Train accuracy',pct(tr)],['Test accuracy',pct(te),'good'],['Gap (overfit)',pct(tr-te),tr-te>.08?'warn':''],['Train / test',sp.train.length+' / '+sp.test.length]]);
    S.cap.innerHTML='● training customer &nbsp;◆ held-out customer &nbsp;· shading = predicted class (red = churn)'}
  function draw(now){const {g,W,H}=fitCanvas(S.cv);A=axes(g,W,H,XR,YR,{xl:'engagement (z)',yl:'spend (z)'});const {nx,ny,v}=grid,cw=(A.R-A.L)/nx,chh=(A.B-A.T)/ny,cols=Math.ceil(reveal*nx);
    for(let j=0;j<ny;j++)for(let i=0;i<cols;i++){const pv=v[j*nx+i];g.fillStyle=pv>=.5?`rgba(212,71,44,${.06+.3*(pv-.5)})`:`rgba(27,122,108,${.06+.3*(.5-pv)})`;g.fillRect(A.L+i*cw,A.T+j*chh,cw+.6,chh+.6)}
    if(reveal<1){const X=A.L+reveal*(A.R-A.L);g.strokeStyle=RED;g.lineWidth=2;g.beginPath();g.moveTo(X,A.T);g.lineTo(X,A.B);g.stroke()}
    for(const o of sp.train)dot(g,A.sx(o.x),A.sy(o.y),3.2,o.c?RED:TEAL,'rgba(255,255,255,.9)',1);
    for(const o of sp.test)diamond(g,A.sx(o.x),A.sy(o.y),4.3,'#fff',o.c?RED:TEAL);
    const nb=neighbours(sp.train,q,k,p),R=nb[nb.length-1].d,rx=R*(A.R-A.L)/(XR[1]-XR[0]),ry=R*(A.B-A.T)/(YR[1]-YR[0]),qx=A.sx(q.x),qy=A.sy(q.y);
    g.save();g.setLineDash([5,5]);g.strokeStyle='rgba(207,149,38,.95)';g.lineWidth=1.5;g.beginPath();if(p===2)g.ellipse(qx,qy,rx,ry,0,0,TAU);else{g.moveTo(qx,qy-ry);g.lineTo(qx+rx,qy);g.lineTo(qx,qy+ry);g.lineTo(qx-rx,qy);g.closePath()}g.stroke();g.restore();
    for(const n of nb){g.strokeStyle='rgba(207,149,38,.8)';g.lineWidth=1.4;g.beginPath();g.moveTo(qx,qy);g.lineTo(A.sx(n.o.x),A.sy(n.o.y));g.stroke();dot(g,A.sx(n.o.x),A.sy(n.o.y),5,n.o.c?RED:TEAL,GOLD,2)}
    const pu=.5+.5*Math.sin(now/280);g.beginPath();g.arc(qx,qy,10+7*pu,0,TAU);g.strokeStyle=`rgba(207,149,38,${.55-.45*pu})`;g.lineWidth=2;g.stroke();dot(g,qx,qy,7.5,GOLD,INK,2)}
  function setQ(e){if(!A)return;const r=S.cv.getBoundingClientRect();q={x:clamp(A.ix(e.clientX-r.left),XR[0],XR[1]),y:clamp(A.iy(e.clientY-r.top),YR[0],YR[1])};upd()}
  S.cv.addEventListener('pointerdown',e=>{down=true;S.cv.setPointerCapture(e.pointerId);setQ(e)});S.cv.addEventListener('pointermove',e=>{if(down)setQ(e)});S.cv.addEventListener('pointerup',()=>down=false);S.cv.style.cursor='crosshair';
  slider(S.ctrls,{label:'Neighbours k',min:1,max:25,step:2,value:k},v=>{k=v;refit()});
  choose(S.ctrls,{label:'Distance',options:['Euclidean (L2)','Manhattan (L1)']},v=>{p=v?1:2;rebuild()});
  slider(S.ctrls,{label:'Class overlap (noise)',min:.4,max:2,step:.1,value:noise},v=>{noise=v;rebuild()});
  btn(S.btns,'New customers',()=>{seed+=7;rebuild()});
  rebuild();const stop=rafLoop((dt,now)=>{if(reveal<1)reveal=Math.min(1,reveal+dt/.6);draw(now)}),un=watch(pk,chart);return()=>{stop();un()}}};

/* ---------- Lab 2: logistic regression ---------- */
LABS.logistic={title:'Logistic regression, trained live by gradient descent',
 desc:'Watch the decision boundary rotate into place as cross-entropy falls. Then move the <b>threshold</b> and see the confusion matrix, precision and recall trade off on the held-out set.',
 whatif:[{q:'Lower the threshold to 0.2. What happens to recall and precision?',a:'More customers are flagged as churners, so recall (churners caught) rises while precision (flags that are correct) falls. The point on the ROC curve slides up and to the right. The ROC curve and AUC do not change: they summarise all thresholds at once.'},
  {q:'Set the learning rate to 3. Does training still converge?',a:'Yes, and faster: the loss drops almost to its floor in one or two epochs. Cross-entropy is convex and these features are standardised, so a step of 3 is still inside the stable range. The limit depends on the data, as the linear regression lab shows.'},
  {q:'Raise the noise. Why can AUC drop while the boundary looks similar?',a:'The boundary direction stays roughly the same, but the classes overlap more, so the score ranks fewer churner/non-churner pairs correctly. That is exactly what AUC measures.'}],
 mount(el){const S=labShell(el,{...this,extra:`<div class="panel"><h4>Training loss · cross-entropy</h4><canvas class="pl"></canvas></div><div class="panel"><h4>ROC curve · test set</h4><canvas class="pr"></canvas></div><div class="panel"><h4>Confusion matrix · test set</h4><div class="cm"></div><p class="pnote">Rows = truth, columns = prediction.</p></div>`});
  const pl=el.querySelector('.pl'),pr=el.querySelector('.pr'),cm=el.querySelector('.cm'),XR=[-3.2,3.2],YR=[-3.2,3.2];
  let seed=21,noise=1,lr=.6,thr=.5,sp,w,losses,epoch,playing=true,lastR=0,playB;
  const f=(x,y)=>sig(w[0]+w[1]*x+w[2]*y);
  function rebuild(){sp=split(churnData(seed,noise),seed+3);reset()}
  function reset(){w=[0,0,0];losses=[];epoch=0;record();refresh()}
  function record(){losses.push(mean(sp.train.map(o=>{const p=clamp(f(o.x,o.y),1e-9,1-1e-9);return -(o.c*Math.log(p)+(1-o.c)*Math.log(1-p))})))}
  function epochStep(){const g=[0,0,0];for(const o of sp.train){const e=f(o.x,o.y)-o.c;g[0]+=e;g[1]+=e*o.x;g[2]+=e*o.y}w=w.map((v,j)=>v-lr*g[j]/sp.train.length);epoch++;record()}
  function refresh(){const c=confusion(sp.test,f,thr),R=roc(sp.test,f);
    stats(S.stats,[['Epoch',epoch],['Train loss',f3(losses[losses.length-1])],['Test accuracy',pct(c.acc),'good'],['Precision',f3(c.prec)],['Recall',f3(c.rec)],['F1',f3(c.f1)],['ROC-AUC',f3(R.auc),'good'],['w = (b, w₁, w₂)',w.map(v=>v.toFixed(2)).join(', ')]]);
    const n=sp.test.length,cell=(v,col,lab)=>`<div class="cmc" style="background:${col}${Math.round(40+180*v/n).toString(16).padStart(2,'0')}">${v}<small>${lab}</small></div>`;
    cm.innerHTML=`<div class="cmg"><div></div><div class="cmh">pred. stays</div><div class="cmh">pred. churn</div><div class="cmh r">stays</div>${cell(c.tn,'#1b7a6c','TN')}${cell(c.fp,'#d4472c','FP')}<div class="cmh r">churn</div>${cell(c.fn,'#d4472c','FN')}${cell(c.tp,'#1b7a6c','TP')}</div>`;
    lineChart(pl,[{y:losses,c:RED}],{x:losses.map((_,i)=>i),xl:'epoch',ymin:0});
    const {g,W,H}=fitCanvas(pr),A=axes(g,W,H,[0,1],[0,1],{pad:[40,10,10,28],ticks:4,xl:'false-positive rate'});g.setLineDash([4,4]);g.strokeStyle='#b9b2a4';g.beginPath();g.moveTo(A.sx(0),A.sy(0));g.lineTo(A.sx(1),A.sy(1));g.stroke();g.setLineDash([]);
    g.beginPath();R.curve.forEach(([x,y],i)=>i?g.lineTo(A.sx(x),A.sy(y)):g.moveTo(A.sx(x),A.sy(y)));g.strokeStyle=BLUE;g.lineWidth=2.2;g.stroke();dot(g,A.sx(c.fpr),A.sy(c.rec||0),6,GOLD,INK,1.5);
    g.fillStyle=INK;g.font='600 12px "JetBrains Mono",monospace';g.textAlign='right';g.fillText('AUC '+R.auc.toFixed(3),A.R-6,A.B-10)}
  function draw(){const {g,W,H}=fitCanvas(S.cv),A=axes(g,W,H,XR,YR,{xl:'engagement (z)',yl:'spend (z)'}),nx=44,ny=32,cw=(A.R-A.L)/nx,chh=(A.B-A.T)/ny;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const pv=f(lerp(XR[0],XR[1],(i+.5)/nx),lerp(YR[1],YR[0],(j+.5)/ny));g.fillStyle=pv>=thr?`rgba(212,71,44,${.05+.28*pv})`:`rgba(27,122,108,${.05+.28*(1-pv)})`;g.fillRect(A.L+i*cw,A.T+j*chh,cw+.6,chh+.6)}
    for(const o of sp.train)dot(g,A.sx(o.x),A.sy(o.y),3,o.c?RED:TEAL,'rgba(255,255,255,.9)',1);
    for(const o of sp.test){const wrong=(f(o.x,o.y)>=thr)!==(o.c===1);diamond(g,A.sx(o.x),A.sy(o.y),4.3,wrong?'#fff3d6':'#fff',o.c?RED:TEAL,wrong?2.4:1.6)}
    if(Math.abs(w[2])>1e-6||Math.abs(w[1])>1e-6){const lg=Math.log(thr/(1-thr));g.save();g.beginPath();g.rect(A.L,A.T,A.R-A.L,A.B-A.T);g.clip();g.beginPath();
      if(Math.abs(w[2])>Math.abs(w[1])){g.moveTo(A.sx(XR[0]),A.sy((lg-w[0]-w[1]*XR[0])/w[2]));g.lineTo(A.sx(XR[1]),A.sy((lg-w[0]-w[1]*XR[1])/w[2]))}else{g.moveTo(A.sx((lg-w[0]-w[2]*YR[0])/w[1]),A.sy(YR[0]));g.lineTo(A.sx((lg-w[0]-w[2]*YR[1])/w[1]),A.sy(YR[1]))}
      g.strokeStyle=INK;g.lineWidth=2.6;g.stroke();g.restore();const nrm=Math.hypot(w[1],w[2]);g.strokeStyle=GOLD;g.fillStyle=GOLD;g.lineWidth=2.5;const x0=A.sx(0),y0=A.sy(0),x1=A.sx(1.2*w[1]/nrm),y1=A.sy(1.2*w[2]/nrm);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();dot(g,x1,y1,4,GOLD,null)}
    S.cap.innerHTML=`black line: p(churn) = ${thr.toFixed(2)} · gold arrow: direction of w (log-odds increase) · highlighted ◆ = misclassified test customer`}
  slider(S.ctrls,{label:'Learning rate η',min:.05,max:3,step:.05,value:lr},v=>lr=v);
  slider(S.ctrls,{label:'Decision threshold',min:.05,max:.95,step:.01,value:thr},v=>{thr=v;refresh()});
  slider(S.ctrls,{label:'Class overlap (noise)',min:.4,max:2,step:.1,value:noise},v=>{noise=v;rebuild()});
  playB=btn(S.btns,'❚❚ Pause',()=>{playing=!playing;if(playing&&epoch>=300)reset();playB.textContent=playing?'❚❚ Pause':'▶ Train';playB.classList.toggle('on',playing)});playB.classList.add('on');
  btn(S.btns,'+10 epochs',()=>{for(let i=0;i<10;i++)epochStep();refresh()});btn(S.btns,'↺ Reset',reset);btn(S.btns,'New data',()=>{seed+=5;rebuild()});
  rebuild();const stop=rafLoop((dt,now)=>{if(playing){epochStep();if(epoch>=300){playing=false;playB.textContent='▶ Train';playB.classList.remove('on');refresh()}else if(now-lastR>120){lastR=now;refresh()}}draw()});
  const un=watch(pl,refresh);return()=>{stop();un()}}};

/* ---------- Lab 3: linear regression (demand forecast) ---------- */
LABS.linear={title:'Forecast demand from ad spend: gradient descent on the loss surface',
 desc:'Left: weekly demand versus advertising spend, with the line being learned. Right: the <b>loss landscape</b> MSE(β₀, β₁) and the path gradient descent takes. <b>Click the landscape</b> to choose a new starting point.',
 whatif:[{q:'Raise the learning rate past the “Stable while” number. Predict the path.',a:'It diverges. The Hessian of the MSE is 2·E[[1, x],[x, x²]], whose largest eigenvalue is about 79 for the starting data. Gradient descent is stable only if η < 2/λ_max, about 0.025 here. The lab works this limit out again whenever the data change. Above it, the path zig-zags outward and the loss explodes.'},
  {q:'Why does the path first rush sideways, then crawl along a valley?',a:'The loss surface is an elongated bowl (ill-conditioned). The steep direction is fixed in a few steps; the shallow direction (largest-to-smallest eigenvalue ratio about 200 for the starting data) takes hundreds. This is why feature scaling speeds up training.'},
  {q:'Does gradient descent find the same line as least squares?',a:'Yes, once converged: the badge turns green when GD agrees with the normal-equation solution β̂ = (XᵀX)⁻¹Xᵀy to three decimals. That closed form is what scikit-learn\'s LinearRegression computes.'}],
 mount(el){const S=labShell(el,{...this,stage:'<div class="two"><canvas class="cv"></canvas><canvas class="cv cvb"></canvas></div>',extra:`<div class="panel wide"><h4>Training curve · MSE per epoch (log scale)</h4><canvas class="pl"></canvas></div>`});
  const cvb=el.querySelector('.cvb'),pl=el.querySelector('.pl'),B0=[-6,30],B1=[-2.5,6.5];let seed=4,noise=1,size=70,lr=.012,sp,ols,b,path,losses,epoch,playing=true,div=false,img=null,Ab=null,mom,playB;
  const etaMax=()=>2/(1+mom.xx+Math.sqrt((1-mom.xx)**2+4*mom.x**2)),mseOf=(pts,b0,b1)=>mean(pts.map(o=>(o.y-b0-b1*o.x)**2));
  function rebuild(){sp=split(demandData(seed,noise,size),seed+1);
    const t=sp.train,n=t.length,xm=mean(t.map(o=>o.x)),ym=mean(t.map(o=>o.y)),sxy=t.reduce((s,o)=>s+(o.x-xm)*(o.y-ym),0),sxx=t.reduce((s,o)=>s+(o.x-xm)**2,0);ols=[ym-sxy/sxx*xm,sxy/sxx];
    mom={x:xm,xx:mean(t.map(o=>o.x*o.x)),y:ym,xy:mean(t.map(o=>o.x*o.y)),yy:mean(t.map(o=>o.y*o.y))};
    const N=110,Mh=80,vals=[];let lo=Infinity,hi=-Infinity;for(let j=0;j<Mh;j++)for(let i=0;i<N;i++){const b0=lerp(B0[0],B0[1],i/(N-1)),b1=lerp(B1[1],B1[0],j/(Mh-1)),v=Math.log(mse2(b0,b1));vals.push(v);lo=Math.min(lo,v);hi=Math.max(hi,v)}
    img=document.createElement('canvas');img.width=N;img.height=Mh;const ig=img.getContext('2d'),id=ig.createImageData(N,Mh);vals.forEach((v,k)=>{const t=(v-lo)/(hi-lo),band=Math.floor(t*18),sh=band%2?.93:1,c=[lerp(250,40,t)*sh,lerp(246,110,t)*sh,lerp(236,120,t)*sh];id.data.set([c[0],c[1],c[2],255],k*4)});ig.putImageData(id,0,0);restart(26,-1.5)}
  function mse2(b0,b1){const m=mom;return m.yy-2*b0*m.y-2*b1*m.xy+b0*b0+2*b0*b1*m.x+b1*b1*m.xx}
  function restart(b0,b1){b=[b0,b1];path=[[b0,b1]];losses=[mse2(b0,b1)];epoch=0;div=false;playing=true;if(playB){playB.textContent='❚❚ Pause';playB.classList.add('on')}}
  function step(){if(div)return;let g0=0,g1=0;for(const o of sp.train){const e=b[0]+b[1]*o.x-o.y;g0+=e;g1+=e*o.x}const n=sp.train.length;b=[b[0]-lr*2*g0/n,b[1]-lr*2*g1/n];epoch++;
    if(!b.every(Number.isFinite)||Math.abs(b[0])>1e5||Math.abs(b[1])>1e5){div=true;playing=false;return}path.push([...b]);losses.push(mse2(b[0],b[1]));if(Math.hypot(g0,g1)/n<2e-5||epoch>=6000)playing=false}
  function draw(){let {g,W,H}=fitCanvas(S.cv),A=axes(g,W,H,[0,10],[-5,55],{xl:'ad spend (×10k Rs)',yl:'weekly demand'});
    g.save();g.beginPath();g.rect(A.L,A.T,A.R-A.L,A.B-A.T);g.clip();for(const o of sp.train){g.strokeStyle='rgba(212,71,44,.35)';g.lineWidth=1;g.beginPath();g.moveTo(A.sx(o.x),A.sy(o.y));g.lineTo(A.sx(o.x),A.sy(b[0]+b[1]*o.x));g.stroke()}
    g.strokeStyle=INK;g.lineWidth=2.6;g.beginPath();g.moveTo(A.sx(0),A.sy(b[0]));g.lineTo(A.sx(10),A.sy(b[0]+10*b[1]));g.stroke();g.restore();
    for(const o of sp.train)dot(g,A.sx(o.x),A.sy(o.y),3.4,BLUE,'#fff',1);for(const o of sp.test)diamond(g,A.sx(o.x),A.sy(o.y),4.2,'#fff',GOLD);
    ({g,W,H}=fitCanvas(cvb));Ab=axes(g,W,H,B0,B1,{xl:'β₀ intercept',yl:'β₁ slope'});g.imageSmoothingEnabled=true;g.drawImage(img,Ab.L,Ab.T,Ab.R-Ab.L,Ab.B-Ab.T);g.strokeStyle='rgba(23,32,43,.32)';g.strokeRect(Ab.L,Ab.T,Ab.R-Ab.L,Ab.B-Ab.T);
    g.save();g.beginPath();g.rect(Ab.L,Ab.T,Ab.R-Ab.L,Ab.B-Ab.T);g.clip();g.beginPath();const st=Math.max(1,Math.floor(path.length/600));path.forEach((q,i)=>{if(i%st&&i!==path.length-1)return;i?g.lineTo(Ab.sx(q[0]),Ab.sy(q[1])):g.moveTo(Ab.sx(q[0]),Ab.sy(q[1]))});g.strokeStyle=RED;g.lineWidth=2;g.stroke();
    const sx=Ab.sx(ols[0]),sy=Ab.sy(ols[1]);g.fillStyle=GOLD;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?4:9;g.lineTo(sx+r*Math.cos(a),sy+r*Math.sin(a))}g.closePath();g.fill();g.strokeStyle=INK;g.lineWidth=1;g.stroke();
    dot(g,Ab.sx(b[0]),Ab.sy(b[1]),6,RED,'#fff',2);g.restore()}
  function refresh(){const gap=Math.hypot(b[0]-ols[0],b[1]-ols[1]),te=mseOf(sp.test,b[0],b[1]),vy=mean(sp.test.map(o=>(o.y-mean(sp.test.map(q=>q.y)))**2));
    stats(S.stats,[['Epoch',epoch],['β₀ · β₁',b[0].toFixed(2)+' · '+b[1].toFixed(2)],['Train MSE',div?'∞':f3(losses[losses.length-1]),div?'bad':''],['Test MSE',div?'∞':f3(te),div?'bad':'good'],['Test R²',div?'—':f3(1-te/vy)],['OLS β̂',ols[0].toFixed(2)+' · '+ols[1].toFixed(2)],['Stable while η <',etaMax().toFixed(4),lr<etaMax()?'good':'bad']]);
    S.cap.innerHTML=div?'<span class="wait" style="background:#fbe3dc;color:#9c2e19">Diverged: η is above the stability limit 2/λmax</span>':gap<1e-3?`<span class="ver">✓ Gradient descent matches the closed-form least-squares solution (|Δβ| = ${gap.toExponential(1)})</span>`:`<span class="wait">Converging… distance to OLS solution ${gap.toFixed(3)}</span> &nbsp;★ = normal-equation optimum · ◆ = held-out weeks`;
    lineChart(pl,[{y:losses.map(v=>Math.log10(Math.max(v,1e-9))),c:RED}],{x:losses.map((_,i)=>i),xl:'epoch',fy:v=>'10^'+v.toFixed(1)})}
  cvb.style.cursor='crosshair';cvb.addEventListener('pointerdown',e=>{if(!Ab)return;const r=cvb.getBoundingClientRect();restart(clamp(Ab.ix(e.clientX-r.left),B0[0],B0[1]),clamp(Ab.iy(e.clientY-r.top),B1[0],B1[1]))});
  slider(S.ctrls,{label:'Learning rate η',min:.002,max:.034,step:.002,value:lr,fmt:v=>v.toFixed(3)},v=>lr=v);
  slider(S.ctrls,{label:'Weeks of data',min:20,max:200,step:10,value:size},v=>{size=v;rebuild()});
  slider(S.ctrls,{label:'Noise in demand',min:0,max:2.5,step:.1,value:noise},v=>{noise=v;rebuild()});
  playB=btn(S.btns,'❚❚ Pause',()=>{if(div)return;playing=!playing;playB.textContent=playing?'❚❚ Pause':'▶ Run';playB.classList.toggle('on',playing)});playB.classList.add('on');
  btn(S.btns,'Step ×10',()=>{for(let i=0;i<10;i++)step()});btn(S.btns,'↺ Restart',()=>restart(26,-1.5));btn(S.btns,'New data',()=>{seed+=3;rebuild()});
  rebuild();let lastR=0;const stop=rafLoop((dt,now)=>{if(playing)for(let i=0;i<8;i++)step();if(!playing&&playB.classList.contains('on')){playB.textContent='▶ Run';playB.classList.remove('on')}draw();if(now-lastR>110){lastR=now;refresh()}});return stop}};

/* ---------- Lab 4: k-means ---------- */
function kmInit(pts,k,mode,r){if(mode===2)return Array.from({length:k},(_,i)=>({x:-2.6+.25*i,y:-2.6+.12*i}));
  if(mode===1){const idx=pts.map((_,i)=>i).sort(()=>r()-.5);return idx.slice(0,k).map(i=>({x:pts[i].x,y:pts[i].y}))}
  const C=[pts[Math.floor(r()*pts.length)]];while(C.length<k){const d=pts.map(p=>Math.min(...C.map(c=>(p.x-c.x)**2+(p.y-c.y)**2))),s=d.reduce((a,b)=>a+b,0);let u=r()*s,j=0;while(j<d.length-1&&u>d[j]){u-=d[j];j++}C.push(pts[j])}return C.map(c=>({x:c.x,y:c.y}))}
const nearestC=(p,C)=>{let bi=0,bd=Infinity;C.forEach((c,i)=>{const d=(p.x-c.x)**2+(p.y-c.y)**2;if(d<bd){bd=d;bi=i}});return bi};
function kmRun(pts,k,seed,iters=30){const r=rng(seed);let C=kmInit(pts,k,0,r),lab=[];for(let t=0;t<iters;t++){lab=pts.map(p=>nearestC(p,C));C=C.map((c,j)=>{const a=pts.filter((_,i)=>lab[i]===j);return a.length?{x:mean(a.map(o=>o.x)),y:mean(a.map(o=>o.y))}:c})}return pts.reduce((s,p,i)=>s+(p.x-C[lab[i]].x)**2+(p.y-C[lab[i]].y)**2,0)}
function silhouette(pts,lab,k){return mean(pts.map((p,i)=>{const dsum=Array(k).fill(0),cnt=Array(k).fill(0);pts.forEach((q,j)=>{if(i===j)return;dsum[lab[j]]+=Math.hypot(p.x-q.x,p.y-q.y);cnt[lab[j]]++});
  if(!cnt[lab[i]])return 0;const a=dsum[lab[i]]/cnt[lab[i]];let b=Infinity;for(let c=0;c<k;c++)if(c!==lab[i]&&cnt[c])b=Math.min(b,dsum[c]/cnt[c]);return Number.isFinite(b)?(b-a)/Math.max(a,b):0}))}
LABS.kmeans={title:'Segment ShopSense customers with k-means',
 desc:'Customers described by annual spend and visits (standardised). Each step alternates between <b>assigning</b> customers to the nearest centroid and <b>moving</b> each centroid to the mean of its customers. Watch J fall every time.',
 whatif:[{q:'Choose "Bad start (one corner)" with k = 4. Will it find the four segments?',a:'On these four well separated segments, usually yes: over 40 generated datasets it got stuck only once. But there is no guarantee. k-means only promises a local minimum of J, and centroids that start bunched together can split one real segment and merge two others. k-means++ spreads the initial centroids out, which is why scikit-learn uses it by default (with several restarts, n_init).'},
  {q:'Set k = 6 on data with four real segments. Does inertia still drop?',a:'Yes. Inertia always decreases as k grows (k = n gives J = 0), so it cannot choose k by itself. Look for the elbow, and check the silhouette score, which usually falls once you split real segments.'},
  {q:'Raise the noise to the maximum. What happens to the silhouette score?',a:'Segments overlap, the mean intra-cluster distance a grows relative to the nearest other cluster b, and s = (b − a)/max(a, b) drops towards 0. The structure is getting weaker.'}],
 mount(el){const S=labShell(el,{...this,extra:`<div class="panel wide"><h4>Elbow method · best inertia J for k = 1…8</h4><canvas class="pe"></canvas><p class="pnote">Each point: best of 4 k-means++ runs. Dashed line = current k. The bend ("elbow") suggests a sensible k.</p></div>`});
  const pe=el.querySelector('.pe'),XR=[-3.2,3.2],YR=[-3.2,3.2];let k=4,noise=1,mode=0,seed=5,pts,C,D,lab,phase,iter,conv,trails,sil=NaN,playing=true,acc=0,elbow=[],playB;
  function rebuild(){pts=segData(seed,noise);elbow=[1,2,3,4,5,6,7,8].map(kk=>Math.min(...[0,1,2,3].map(s=>kmRun(pts,kk,seed*31+s*7+kk))));init()}
  function init(){C=kmInit(pts,k,mode,rng(seed*13+k+mode));D=C.map(c=>({...c}));lab=pts.map(()=>-1);phase='assign';iter=0;conv=false;sil=NaN;trails=C.map(c=>[{...c}]);elbowChart();upd()}
  function step(){if(conv)return;if(phase==='assign'){lab=pts.map(p=>nearestC(p,C));phase='update'}else{let mv=0;C=C.map((c,j)=>{const a=pts.filter((_,i)=>lab[i]===j),n=a.length?{x:mean(a.map(o=>o.x)),y:mean(a.map(o=>o.y))}:c;mv+=Math.hypot(n.x-c.x,n.y-c.y);return n});C.forEach((c,j)=>trails[j].push({...c}));iter++;phase='assign';if(mv<1e-6){conv=true;sil=silhouette(pts,lab,k)}}upd()}
  const J=()=>lab[0]<0?NaN:pts.reduce((s,p,i)=>s+(p.x-C[lab[i]].x)**2+(p.y-C[lab[i]].y)**2,0);
  function upd(){stats(S.stats,[['Iteration',iter],['Next step',conv?'done ✓':phase==='assign'?'assign':'update',conv?'good':''],['Inertia J',f3(J())],['Silhouette',Number.isFinite(sil)?f3(sil):'—',sil>.5?'good':''],['k',k],['Customers',pts.length]]);
    S.cap.innerHTML=`J = Σ‖x − μ‖² = <b>${f3(J())}</b> · faint lines: customer → assigned centroid · thin trails: centroid history`}
  function elbowChart(){lineChart(pe,[{y:elbow,c:BLUE,dots:true}],{x:[1,2,3,4,5,6,7,8],mark:k,xl:'k'})}
  function draw(dt){const {g,W,H}=fitCanvas(S.cv),A=axes(g,W,H,XR,YR,{xl:'annual spend (z)',yl:'visits (z)'}),e=1-Math.exp(-dt*7);D.forEach((d,j)=>{d.x=lerp(d.x,C[j].x,e);d.y=lerp(d.y,C[j].y,e)});
    const nx=48,ny=34,cw=(A.R-A.L)/nx,chh=(A.B-A.T)/ny;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const c=nearestC({x:lerp(XR[0],XR[1],(i+.5)/nx),y:lerp(YR[1],YR[0],(j+.5)/ny)},D);g.fillStyle=PAL[c%PAL.length]+'14';g.fillRect(A.L+i*cw,A.T+j*chh,cw+.6,chh+.6)}
    if(lab[0]>=0){g.lineWidth=1;pts.forEach((p,i)=>{g.strokeStyle=PAL[lab[i]%PAL.length]+'40';g.beginPath();g.moveTo(A.sx(p.x),A.sy(p.y));g.lineTo(A.sx(D[lab[i]].x),A.sy(D[lab[i]].y));g.stroke()})}
    pts.forEach((p,i)=>dot(g,A.sx(p.x),A.sy(p.y),3.3,lab[i]<0?'#9aa2ab':PAL[lab[i]%PAL.length],'rgba(255,255,255,.9)',1));
    trails.forEach((t,j)=>{g.strokeStyle=PAL[j%PAL.length];g.lineWidth=1.2;g.setLineDash([3,3]);g.beginPath();t.forEach((c,i)=>i?g.lineTo(A.sx(c.x),A.sy(c.y)):g.moveTo(A.sx(c.x),A.sy(c.y)));g.stroke();g.setLineDash([])});
    D.forEach((d,j)=>{const x=A.sx(d.x),y=A.sy(d.y);dot(g,x,y,11,PAL[j%PAL.length],INK,2.2);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(x-5,y-5);g.lineTo(x+5,y+5);g.moveTo(x+5,y-5);g.lineTo(x-5,y+5);g.stroke();
      g.fillStyle=INK;g.font='italic 600 13px Fraunces,serif';g.textAlign='left';g.fillText('μ'+(j+1),x+14,y-10)})}
  slider(S.ctrls,{label:'Clusters k',min:2,max:7,step:1,value:k},v=>{k=v;init();playing=true;playB.textContent='❚❚ Pause';playB.classList.add('on')});
  choose(S.ctrls,{label:'Initialisation',options:['k-means++','Random customers','Bad start (one corner)']},v=>{mode=v;init();playing=true});
  slider(S.ctrls,{label:'Segment spread (noise)',min:.3,max:2.2,step:.1,value:noise},v=>{noise=v;rebuild()});
  playB=btn(S.btns,'❚❚ Pause',()=>{playing=!playing;if(playing&&conv)init();playB.textContent=playing?'❚❚ Pause':'▶ Play';playB.classList.toggle('on',playing)});playB.classList.add('on');
  btn(S.btns,'Step',()=>{playing=false;playB.textContent='▶ Play';playB.classList.remove('on');step()});btn(S.btns,'↺ Re-init',init);btn(S.btns,'New data',()=>{seed+=11;rebuild()});
  rebuild();const stop=rafLoop(dt=>{if(playing){acc+=dt;if(acc>.6){acc=0;step();if(conv){playing=false;playB.textContent='▶ Play';playB.classList.remove('on')}}}draw(dt)}),un=watch(pe,elbowChart);return()=>{stop();un()}}};

/* ---------- Lab 5: validation, bias–variance ---------- */
const ftrue=x=>Math.sin(1.4*x)+.3*x;
LABS.validation={title:'Seasonal demand: how complex should the model be?',
 desc:'Fit polynomials of increasing degree to a noisy seasonal signal. Training error always falls; <b>held-out</b> and <b>5-fold cross-validation</b> error fall and then rise again: the U-shape of bias versus variance.',
 whatif:[{q:'Slide the degree from 1 to 12. Where is the best model?',a:'Near the minimum of the cross-validation curve, most often degree 3 or 5 here. Lower degrees underfit (high bias): even the training error is high. Higher degrees overfit (high variance): training error keeps falling while held-out error climbs.'},
  {q:'Keep degree 12 but raise training points to 80. What changes?',a:'Variance shrinks: with more data the wiggles have less room. The best degree tends to shift upward, from 3 or 5 to 5 or more. More data lets you afford a more complex model.'},
  {q:'Why use cross-validation if we already have a test set?',a:'The test set must stay untouched until the very end. If we pick the degree by looking at test error, the test error stops being an honest estimate. Cross-validation chooses the degree using the training data only.'}],
 mount(el){const S=labShell(el,{...this,extra:`<div class="panel wide"><h4>Error vs model complexity</h4><canvas class="pv"></canvas><p class="pnote">Choose the degree that minimises <b>cross-validation</b> error; report test error once, at the end.</p></div>`});
  const pv=el.querySelector('.pv'),GX=Array.from({length:121},(_,i)=>-3+i*.05);let deg=3,n=25,noise=.35,seed=8,train,test,w,curves,shown,target,t=1,sweep=null,best=3;
  const mse=(pts,w)=>mean(pts.map(o=>(o.y-polyV(w,o.x))**2));
  function rebuild(){const r=rng(seed),mk=m=>Array.from({length:m},()=>{const x=-3+6*r();return {x,y:ftrue(x)+noise*randn(r)}});train=mk(n);test=mk(200);
    curves={tr:[],te:[],cv:[]};for(let d=1;d<=12;d++){const ww=polyFit(train.map(o=>o.x),train.map(o=>o.y),d);curves.tr.push(mse(train,ww));curves.te.push(mse(test,ww));
      curves.cv.push(mean([0,1,2,3,4].map(fo=>{const a=train.filter((_,i)=>i%5!==fo),b=train.filter((_,i)=>i%5===fo),wf=polyFit(a.map(o=>o.x),a.map(o=>o.y),d);return mse(b,wf)})))}
    best=1+curves.cv.indexOf(Math.min(...curves.cv));refit(true)}
  function refit(snap){w=polyFit(train.map(o=>o.x),train.map(o=>o.y),deg);const nt=GX.map(x=>polyV(w,x));shown=snap||!shown?nt:shown.map((v,i)=>lerp(v,target[i],t));target=nt;t=snap||reduced?1:0;chart();upd()}
  function chart(){const all=[...curves.tr,...curves.te,...curves.cv],ymax=Math.min(Math.max(...all),Math.max(.6,4*Math.min(...curves.te)));
    lineChart(pv,[{y:curves.tr,c:BLUE,dots:true},{y:curves.cv,c:GOLD,dots:true,dash:[5,4]},{y:curves.te,c:RED,dots:true}],{x:[1,2,3,4,5,6,7,8,9,10,11,12],mark:deg,xl:'polynomial degree',ymin:0,ymax:ymax,legend:[['training',BLUE],['5-fold CV',GOLD],['held-out test',RED]]})}
  function upd(){const tr=mse(train,w),te=mse(test,w),cv=curves.cv[deg-1],v=deg<best?['underfitting (bias)','warn']:deg>best+1?['overfitting (variance)','bad']:['near the CV optimum','good'];
    stats(S.stats,[['Degree',deg],['Verdict',v[0],v[1]],['Train MSE',f3(tr)],['CV MSE',f3(cv)],['Test MSE',f3(te),'good'],['Noise floor σ²',f3(noise*noise)]]);S.cap.innerHTML=`dashed blue: true signal · red: degree-${deg} fit · ● ${n} training weeks · faint: 200 held-out weeks · CV picks degree <b>${best}</b>`}
  function draw(dt){if(t<1)t=Math.min(1,t+dt/.4);const e=1-Math.pow(1-t,3),{g,W,H}=fitCanvas(S.cv),A=axes(g,W,H,[-3,3],[-3,3],{xl:'week of season (scaled)',yl:'demand (scaled)'});
    for(const o of test)dot(g,A.sx(o.x),A.sy(o.y),2,'rgba(123,132,145,.28)',null);g.save();g.beginPath();g.rect(A.L,A.T,A.R-A.L,A.B-A.T);g.clip();
    g.setLineDash([6,5]);g.strokeStyle=BLUE;g.lineWidth=2;g.beginPath();GX.forEach((x,i)=>i?g.lineTo(A.sx(x),A.sy(ftrue(x))):g.moveTo(A.sx(x),A.sy(ftrue(x))));g.stroke();g.setLineDash([]);
    g.strokeStyle=RED;g.lineWidth=3;g.beginPath();GX.forEach((x,i)=>{const y=clamp(lerp(shown[i],target[i],e),-9,9);i?g.lineTo(A.sx(x),A.sy(y)):g.moveTo(A.sx(x),A.sy(y))});g.stroke();g.restore();
    for(const o of train)dot(g,A.sx(o.x),A.sy(o.y),4,BLUE,'#fff',1.4)}
  const dS=slider(S.ctrls,{label:'Polynomial degree',min:1,max:12,step:1,value:deg},v=>{deg=v;refit()});
  slider(S.ctrls,{label:'Training points n',min:10,max:80,step:1,value:n},v=>{n=v;rebuild()});
  slider(S.ctrls,{label:'Noise σ',min:.05,max:1,step:.05,value:noise},v=>{noise=v;rebuild()});
  const swB=btn(S.btns,'▶ Sweep 1→12',()=>{sweep=sweep?null:{t:0};swB.classList.toggle('on',!!sweep)});btn(S.btns,'New sample',()=>{seed+=5;rebuild()});
  rebuild();const stop=rafLoop(dt=>{if(sweep){sweep.t+=dt;const d=Math.min(12,1+Math.floor(sweep.t/.55));if(d!==deg){deg=d;dS.set(d);refit()}if(sweep.t>12*.55+.3){sweep=null;swB.classList.remove('on')}}draw(dt)}),un=watch(pv,chart);return()=>{stop();un()}}};

/* ---------- Lab 6: capstone model comparison + decision ---------- */
LABS.compare={title:'Model comparison and a retention decision',
 desc:'Five classifiers, all written from scratch, trained on the same 70% and scored on the same 30% held-out customers. Then choose <b>whom to send a retention offer</b>: the cheapest threshold is picked on training data and reported on test data.',
 whatif:[{q:'Which model has the biggest gap between training and test accuracy, and why?',a:'Usually the random forest or the decision tree: flexible models fit the training set closely. Over 40 generated datasets one of them had the widest gap 37 times. A large train–test gap is the signature of variance. Logistic regression and Naive Bayes are simpler and generalise more evenly here because the true boundary is close to linear.'},
  {q:'Make a missed churner very expensive (Rs 5,000) and the offer cheap. What happens to the threshold?',a:'It drops. When missing a churner costs far more than a wasted offer, it pays to contact anyone with even a modest churn probability. The optimal threshold for costs c_offer and c_loss is roughly t* = c_offer / c_loss.'},
  {q:'Why choose the threshold on training data and not on test data?',a:'If we tuned it on the test set, the reported test cost would be optimistically biased. Choosing on training (or validation) data and reporting on test data keeps the final number honest.'}],
 mount(el){const S=labShell(el,{...this,extra:`<div class="panel wide"><h4>Leaderboard · same held-out test set (78 customers)</h4><div class="lbwrap"></div><p class="pnote">Click a row to inspect that model. Compare train vs test accuracy to spot overfitting.</p></div>
   <div class="panel"><h4>Expected cost per customer vs threshold</h4><canvas class="pcost"></canvas><p class="pnote pol"></p></div><div class="panel"><h4>What-if · this customer</h4><div class="wi"></div><p class="pnote">Move the customer with the sliders or by clicking the map. Bars show each model's P(churn).</p></div>`});
  const lb=el.querySelector('.lbwrap'),pcost=el.querySelector('.pcost'),pol=el.querySelector('.pol'),wi=el.querySelector('.wi'),XR=[-3.2,3.2],YR=[-3.2,3.2];
  const NAMES=['k-NN (k = 9)','Logistic regression','Gaussian Naive Bayes','Decision tree (depth 3)','Random forest (25 trees)'];
  let seed=31,noise=1,sel=1,loss=2000,offer=400,cust={x:-.6,y:-.4},sp,models,grid,tstar=.5,A=null,selEl,eS,sS;
  function rebuild(){sp=split(churnData(seed,noise),seed+9);const fs=[M.knn(sp.train,9),M.logistic(sp.train),M.nb(sp.train),M.tree(sp.train,3),M.forest(sp.train,25,4,seed)];
    models=fs.map((f,i)=>({name:NAMES[i],f,c:confusion(sp.test,f),auc:roc(sp.test,f).auc,tr:accOf(sp.train,f),col:PAL[i]}));
    wi.innerHTML=models.map(m=>`<div class="wib"><span>${m.name.split(' (')[0]}</span><div class="hbar"><span style="background:${m.col}"></span><em></em></div></div>`).join('');board(true);pick(sel)}
  function board(anim){const best=models.reduce((a,m,i)=>m.auc>models[a].auc?i:a,0);
    lb.innerHTML=`<table class="lbt"><thead><tr><th>Model</th><th>Test accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>ROC-AUC</th><th>Train acc.</th></tr></thead><tbody>${models.map((m,i)=>`<tr data-i="${i}" class="${i===sel?'sel':''}"><td><i style="background:${m.col}"></i>${m.name}${i===best?'<span class="crown">BEST AUC</span>':''}</td><td><div class="hbar"><span style="background:${m.col};width:${anim?0:100*m.c.acc}%" data-w="${100*m.c.acc}"></span><em>${pct(m.c.acc)}</em></div></td><td>${f3(m.c.prec)}</td><td>${f3(m.c.rec)}</td><td>${f3(m.c.f1)}</td><td><b>${f3(m.auc)}</b></td><td>${pct(m.tr)}</td></tr>`).join('')}</tbody></table>`;
    lb.querySelectorAll('tr[data-i]').forEach(r=>r.onclick=()=>{selEl.value=r.dataset.i;pick(+r.dataset.i)});
    if(anim)requestAnimationFrame(()=>requestAnimationFrame(()=>lb.querySelectorAll('[data-w]').forEach((s,i)=>setTimeout(()=>s.style.width=s.dataset.w+'%',i*110))))}
  function pick(i){sel=i;lb.querySelectorAll('tr[data-i]').forEach(r=>r.classList.toggle('sel',+r.dataset.i===i));const f=models[i].f,nx=48,ny=34,v=new Float32Array(nx*ny);
    for(let j=0;j<ny;j++)for(let k=0;k<nx;k++)v[j*nx+k]=f(lerp(XR[0],XR[1],(k+.5)/nx),lerp(YR[1],YR[0],(j+.5)/ny));grid={nx,ny,v};policy();whatif()}
  const costAt=(pts,f,t)=>mean(pts.map(o=>f(o.x,o.y)>=t?offer:o.c?loss:0));
  function policy(){const f=models[sel].f,ts=Array.from({length:51},(_,i)=>i/50),tr=ts.map(t=>costAt(sp.train,f,t)),te=ts.map(t=>costAt(sp.test,f,t)),bi=tr.indexOf(Math.min(...tr));tstar=ts[bi];
    lineChart(pcost,[{y:tr,c:BLUE},{y:te,c:RED,dash:[5,4]}],{x:ts,mark:tstar,xl:'threshold t',ymin:0,fy:v=>Math.round(v),legend:[['train (chooses t*)',BLUE],['held-out test',RED]]});
    const n=sp.test.length,c=confusion(sp.test,f,tstar),cost=te[bi]*n,none=sp.test.filter(o=>o.c).length*loss,all=n*offer;
    pol.innerHTML=`Policy: contact customers with P(churn) ≥ <b>${tstar.toFixed(2)}</b>. On ${n} held-out customers we contact <b>${c.tp+c.fp}</b> (catching ${c.tp} of ${c.tp+c.fn} churners). Cost <b>${rs(cost)}</b> vs ${rs(none)} doing nothing and ${rs(all)} contacting everyone → saves <b>${(100*(1-cost/Math.min(none,all))).toFixed(0)}%</b> against the better naive option. <i>Assumes an offer always retains a churner.</i>`;upd()}
  function whatif(){wi.querySelectorAll('.wib').forEach((r,i)=>{const p=models[i].f(cust.x,cust.y);r.querySelector('span[style]').style.width=(100*p)+'%';r.querySelector('em').textContent=p.toFixed(2)});upd()}
  function upd(){const m=models[sel],p=m.f(cust.x,cust.y);stats(S.stats,[['Selected model',['k-NN','Logistic','Naive Bayes','Tree','Forest'][sel]],['Test accuracy',pct(m.c.acc),'good'],['ROC-AUC',f3(m.auc)],['Cost-optimal t*',tstar.toFixed(2)],['Customer P(churn)',f3(p),p>=tstar?'bad':'good'],['Decision',p>=tstar?'Send offer':'No action',p>=tstar?'bad':'good']])}
  function draw(now){const {g,W,H}=fitCanvas(S.cv);A=axes(g,W,H,XR,YR,{xl:'engagement (z)',yl:'spend (z)'});const {nx,ny,v}=grid,cw=(A.R-A.L)/nx,chh=(A.B-A.T)/ny;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const pv=v[j*nx+i];g.fillStyle=pv>=tstar?`rgba(212,71,44,${.06+.3*pv})`:`rgba(27,122,108,${.06+.3*(1-pv)})`;g.fillRect(A.L+i*cw,A.T+j*chh,cw+.6,chh+.6)}
    for(const o of sp.test)diamond(g,A.sx(o.x),A.sy(o.y),4.4,'#fff',o.c?RED:TEAL);const x=A.sx(cust.x),y=A.sy(cust.y),pu=.5+.5*Math.sin(now/280);
    g.beginPath();g.arc(x,y,10+7*pu,0,TAU);g.strokeStyle=`rgba(207,149,38,${.55-.45*pu})`;g.lineWidth=2;g.stroke();dot(g,x,y,7.5,GOLD,INK,2);
    S.cap.innerHTML=`${models[sel].name}: shading = decision at cost-optimal t* = ${tstar.toFixed(2)} (red = send offer) · ◆ = held-out customers`}
  S.cv.style.cursor='crosshair';S.cv.addEventListener('pointerdown',e=>{if(!A)return;const r=S.cv.getBoundingClientRect();cust={x:clamp(A.ix(e.clientX-r.left),-3,3),y:clamp(A.iy(e.clientY-r.top),-3,3)};eS.set(+cust.x.toFixed(1));sS.set(+cust.y.toFixed(1));whatif()});
  selEl=choose(S.ctrls,{label:'Inspect model',options:NAMES,value:sel},v=>pick(v));
  slider(S.ctrls,{label:'Cost of a missed churner',min:500,max:5000,step:100,value:loss,fmt:rs},v=>{loss=v;policy()});
  slider(S.ctrls,{label:'Cost of one offer',min:100,max:1500,step:50,value:offer,fmt:rs},v=>{offer=v;policy()});
  eS=slider(S.ctrls,{label:'Customer engagement',min:-3,max:3,step:.1,value:cust.x},v=>{cust.x=v;whatif()});
  sS=slider(S.ctrls,{label:'Customer spend',min:-3,max:3,step:.1,value:cust.y},v=>{cust.y=v;whatif()});
  slider(S.ctrls,{label:'Class overlap (noise)',min:.4,max:2,step:.1,value:noise},v=>{noise=v;rebuild()});
  btn(S.btns,'New customers',()=>{seed+=13;rebuild()});
  rebuild();const stop=rafLoop((dt,now)=>draw(now)),un=watch(pcost,policy);return()=>{stop();un()}}};


const CSS=`:host{display:block;--ink:#1B1035;--ink2:#3D3456;--muted:#655C80;--line:#D9D3EA;--red:#C93B22;--teal:#13695D;--gold:#CF9526;--serif:Bagel Fat One;--sans:Instrument Sans,sans-serif;--mono:Instrument Sans,sans-serif;font:400 16px/1.55 Instrument Sans,sans-serif;color:var(--ink)}
*{box-sizing:border-box}button,input,select{font:inherit}:focus-visible{outline:3px solid var(--ink);outline-offset:2px}.kicker{font-weight:600;font-size:13px;color:var(--red)}.lab{margin:0;border:2px solid var(--ink);overflow:hidden;background:#fff}

.lab{margin-top:28px;border:1px solid var(--line);border-radius:0;background:#fff;overflow:hidden}
.lab-head{padding:18px 20px 14px;border-bottom:1px solid var(--line);background:#fff}
.lab-head h3{font:500 1.35rem/1.2 var(--serif);margin:6px 0 4px}.lab-head p{margin:0;font-size:13.5px;color:var(--ink2)}
.lab-grid{display:grid;grid-template-columns:minmax(0,1fr) 220px}
.lab-stage{padding:14px;min-width:0}
.cv{display:block;width:100%;height:340px;border-radius:10px;touch-action:none}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.two .cv{height:300px}
.lab-cap{font-size:12px;color:var(--muted);margin-top:8px;min-height:1.4em}
.lab-cap .ver{display:inline-flex;align-items:center;gap:6px;background:#e3f1ec;color:#0f5a4f;border-radius:999px;padding:2px 10px;font-weight:600}
.lab-cap .wait{display:inline-block;background:#fbf0d9;color:#8a5d08;border-radius:999px;padding:2px 10px;font-weight:600}
.lab-side{padding:16px;border-left:1px solid var(--line);display:flex;flex-direction:column;gap:12px;background:#F8F6FF}
.ctrls{display:flex;flex-direction:column;gap:11px}
.ctl label{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--ink2)}
.ctl output{font:600 12px var(--mono);color:var(--red)}
.ctl input[type=range]{width:100%;accent-color:var(--red);margin:4px 0 0}
.ctl select{width:100%;margin-top:4px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ink);font-size:13px}
.btns{display:flex;flex-wrap:wrap;gap:6px}
.btns button{flex:1 1 auto;border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:9px;padding:7px 10px;font-size:12px;font-weight:600;cursor:pointer;transition:all .15s}
.btns button:hover{border-color:var(--ink)}.btns button.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.st{background:#F1EEFA;border-radius:9px;padding:7px 9px;font-size:10.5px;color:var(--muted);line-height:1.3}
.st b{display:block;font:600 14.5px var(--mono);color:var(--ink);margin-top:3px;overflow-wrap:anywhere}
.st.good b{color:var(--teal)}.st.bad b{color:var(--red)}.st.warn b{color:#a86f0c}
.lab-extra{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;padding:0 14px 14px}
.lab-extra:empty{display:none}
.panel{border:1px solid var(--line);border-radius:12px;padding:12px;background:#F8F6FF;min-width:0}
.panel.wide{grid-column:1/-1}
.panel h4{margin:0 0 8px;font:600 10.5px var(--mono);color:var(--ink2)}
.panel canvas{display:block;width:100%;height:180px}
.pnote{font-size:12px;color:var(--muted);margin:8px 0 0}.pnote b{color:var(--ink)}
.whatif{padding:14px 20px 18px;border-top:1px dashed var(--line);background:#F8F6FF}
.whatif details{border-bottom:1px solid #eee6d8;padding:9px 0}
.whatif summary{cursor:pointer;font-size:13.5px;font-weight:600;color:var(--ink);list-style:none;display:flex;gap:10px}
.whatif summary::before{content:'?';flex-shrink:0;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--gold);color:#fff;font-size:11px}
.whatif details[open] summary::before{content:'!';background:var(--teal)}
.whatif details p{margin:8px 0 2px 30px;font-size:13px;color:var(--ink2)}
.cmg{display:grid;grid-template-columns:auto 1fr 1fr;gap:5px;font-size:11px}
.cmh{color:var(--muted);font-weight:600;text-align:center;align-self:end}.cmh.r{text-align:right;align-self:center;padding-right:4px}
.cmc{border-radius:9px;padding:12px 6px;text-align:center;font:600 20px var(--mono);color:var(--ink);transition:background .4s}
.cmc small{display:block;font:600 9.5px var(--sans);color:var(--ink2);opacity:.75}
.lbwrap{overflow-x:auto}
.lbt{width:100%;border-collapse:collapse;font-size:12.5px;min-width:560px}
.lbt th{text-align:left;font:600 10px var(--mono);color:var(--muted);padding:6px 8px;border-bottom:1px solid var(--line)}
.lbt td{padding:8px;border-bottom:1px solid #eee6d8;font-variant-numeric:tabular-nums;white-space:nowrap}
.lbt tr{cursor:pointer;transition:background .2s}.lbt tbody tr:hover{background:#f6f1e7}.lbt tr.sel{background:#f3ece0}
.lbt td i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px}
.crown{font:600 9px var(--mono);color:#fff;background:var(--teal);border-radius:5px;padding:2px 6px;margin-left:6px}
.hbar{position:relative;height:18px;min-width:120px;background:#efe9dd;border-radius:6px;overflow:hidden}
.hbar span{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:6px;transition:width .9s cubic-bezier(.2,.8,.2,1)}
.hbar em{position:relative;font:600 11px/18px var(--mono);font-style:normal;padding-left:7px;color:var(--ink)}
.wib{display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:center;margin:6px 0;font-size:12px;color:var(--ink2)}
@media(max-width:1000px){.lab-grid{grid-template-columns:1fr}.lab-side{border-left:0;border-top:1px solid var(--line)}.ctrls{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.stats{grid-template-columns:repeat(auto-fit,minmax(110px,1fr))}}
@media(max-width:620px){.four{grid-template-columns:1fr}.two{grid-template-columns:1fr}.cv{height:300px}.two .cv{height:260px}}

.lab-head h3{font:400 1.7rem/1.1 var(--serif)}.lab-head p,.whatif summary,.whatif details p{font-size:15px}.ctl label,.lab-cap,.pnote,.btns button,.lbt,.panel h4{font-size:14px}.st,.lbt th,.cmg,.cmc small,.crown{font-size:12.5px}.panel h4,.lbt th{font-weight:600}.btns button{border:2px solid var(--ink);border-radius:99px;min-height:40px}.lbt td,.lbt th{text-align:left}.ctl input[type=range]{height:28px}.opt{}@media(min-width:1001px){.cv{height:clamp(340px,58vh,560px)}.two .cv{height:clamp(300px,52vh,480px)}.lab-grid{grid-template-columns:minmax(0,1fr) 260px}}@media(max-width:1000px){.btns{order:-1}.btns button{min-height:44px}}@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;
window.SHOP={LABS,f:{split,demandData,churnData,segData,M,accOf,rng,mean},mount(name,el){const root=el.shadowRoot||el.attachShadow({mode:'open'});root.innerHTML='<style>'+CSS+'</style><div></div>';const L=live={on:true},end=LABS[name].mount(root.lastChild),io=new IntersectionObserver(e=>{L.on=e[e.length-1].isIntersecting});io.observe(el);return()=>{io.disconnect();end()}}};
})();
