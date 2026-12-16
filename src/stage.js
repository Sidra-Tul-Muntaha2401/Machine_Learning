/* ============================================================================
   STAGE.JS : the moving pictures on the cards, and the three ways to browse them.
   shop: product boxes on two shelves    orbit: a ring around a title
   wall: cards that make room for the cursor
   Each takes an element and a list of cards { id, n, title, art, color, accent, lab }.
   ========================================================================== */
(function () {
'use strict';
const TAU = Math.PI * 2, INK = '#1B1035', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sig = z => 1 / (1 + Math.exp(-z));
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296); }
const randn = r => Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(TAU * r()), ftrue = x => Math.sin(1.4 * x) + .3 * x;
const mix = (h, t, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(h.slice(i, i + 2), 16), t, k)).toString(16).padStart(2, '0')).join('');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* ---------- the card pictures ---------- */
let BG = '#fff'; const TC = { teal: INK, red: '#ffffff', gold: '#FFE04A', blue: INK, paper: INK };
function artPts(i){const r=rng(100+i*37);return Array.from({length:72},(_,k)=>({a:randn(r),b:randn(r),u:r(),c:k%2,k:k%3}))}
function drawArt(g,W,H,t,type,P){g.fillStyle=BG;g.fillRect(0,0,W,H);const cx=W/2,cy=H*.38,s=Math.min(W,H*.8)*.19,X=v=>cx+v*s,Y=v=>cy-v*s,dc=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()},ln=(a,b,c2,d,col,w=1.5)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c2,d);g.stroke()};
  const R0=Math.max(2.2,s*.055);
  switch(type){
  case 'scatter':P.forEach((p,i)=>{const m=p.c?[.9,.55]:[-.9,-.55];dc(X(m[0]+.5*p.a+.07*Math.sin(t*1.3+i)),Y(m[1]+.5*p.b+.07*Math.cos(t+i)),R0,p.c?TC.red:TC.teal)});break;
  case 'vectors':case 'pca':{const th=.55+.35*Math.sin(t*.4),u=[Math.cos(th),Math.sin(th)],v=[-u[1],u[0]];g.strokeStyle='rgba(27,16,53,.25)';g.lineWidth=1.2;g.beginPath();g.ellipse(cx,cy,2.4*s,.9*s,-th,0,TAU);g.stroke();
    P.forEach(p=>{const x=1.2*p.a*u[0]+.42*p.b*v[0],y=1.2*p.a*u[1]+.42*p.b*v[1];if(type==='pca'){const pr=x*u[0]+y*u[1];ln(X(x),Y(y),X(pr*u[0]),Y(pr*u[1]),'rgba(242,196,109,.25)',1);dc(X(pr*u[0]),Y(pr*u[1]),R0*.7,TC.gold)}dc(X(x),Y(y),R0,TC.blue)});
    ln(cx,cy,X(2.3*u[0]),Y(2.3*u[1]),TC.red,3);ln(cx,cy,X(.9*v[0]),Y(.9*v[1]),TC.teal,3);break}
  case 'pipeline':{const xs=[.14,.38,.62,.86].map(f=>f*W),lab=['split','scale','fit','score'];g.strokeStyle='rgba(27,16,53,.25)';g.lineWidth=2;g.beginPath();g.moveTo(xs[0],cy);g.lineTo(xs[3],cy);g.stroke();
    for(let k=0;k<7;k++){const f=(t*.22+k/7)%1;dc(lerp(xs[0],xs[3],f),cy+Math.sin(f*TAU*2)*4,R0,k%2?TC.red:TC.teal)}
    xs.forEach((x,i)=>{g.fillStyle='#ffffff';g.strokeStyle=i===Math.floor(t*.88)%4?TC.gold:'rgba(27,16,53,.35)';g.lineWidth=1.6;g.beginPath();g.roundRect?g.roundRect(x-s*.42,cy-s*.32,s*.84,s*.64,8):g.rect(x-s*.42,cy-s*.32,s*.84,s*.64);g.fill();g.stroke();
      g.fillStyle=TC.paper;g.font=`600 ${Math.max(9,s*.17)}px "JetBrains Mono",monospace`;g.textAlign='center';g.textBaseline='middle';g.fillText(lab[i],x,cy)});break}
  case 'table':{const rows=8,cols=4,w=W*.7,h=H*.46,x0=cx-w/2,y0=cy-h/2,hi=Math.floor(t*1.6)%rows;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=x0+c*w/cols,y=y0+r*h/rows,on=r===hi;
    g.fillStyle=r===0?'rgba(242,196,109,.5)':on?'rgba(95,211,191,.45)':'rgba(27,16,53,.07)';g.fillRect(x+2,y+2,w/cols-4,h/rows-4);if(r>0){g.fillStyle=on?INK:'rgba(27,16,53,.4)';g.fillRect(x+8,y+h/rows/2-1.5,(w/cols-16)*(.35+.6*Math.abs(Math.sin(r*3.1+c*1.7))),3)}}break}
  case 'prep':{const f=.5+.5*Math.sin(t*.8);ln(X(-2.6),cy,X(2.6),cy,'rgba(27,16,53,.25)',1);ln(cx,Y(-1.7),cx,Y(1.7),'rgba(27,16,53,.25)',1);P.forEach(p=>dc(X(p.a*lerp(2.1,.6,f)+lerp(.9,0,f)),Y(p.b*lerp(.28,.6,f)+lerp(.5,0,f)),R0,p.u<.15?TC.gold:TC.teal));break}
  case 'lift':{const lift=.5+.5*Math.sin(t*.9);g.strokeStyle='rgba(242,196,109,.5)';g.setLineDash([5,5]);g.beginPath();g.ellipse(cx,cy+.15*s,2.3*s,.55*s,0,0,TAU);g.stroke();g.setLineDash([]);
    P.forEach(p=>{const r=p.c?1.75:.65,a=p.u*TAU,h=(r*r-1.4)*.55*lift;dc(X(r*Math.cos(a)),cy+r*Math.sin(a)*.4*s-h*s,R0,p.c?TC.red:TC.teal)});break}
  case 'curve':{g.setLineDash([5,5]);g.strokeStyle=TC.blue;g.lineWidth=2;g.beginPath();for(let i=0;i<=80;i++){const x=-2.6+5.2*i/80;i?g.lineTo(X(x),Y(.8*ftrue(x*1.15))):g.moveTo(X(x),Y(.8*ftrue(x*1.15)))}g.stroke();g.setLineDash([]);
    const amp=.35*Math.sin(t*.7);g.strokeStyle=TC.red;g.lineWidth=2.6;g.beginPath();for(let i=0;i<=80;i++){const x=-2.6+5.2*i/80,y=.8*ftrue(x*1.15)+amp*Math.sin(5*x+t*1.5);i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}g.stroke();
    P.slice(0,24).forEach(p=>{const x=-2.5+5*p.u;dc(X(x),Y(.8*ftrue(x*1.15)+.25*p.a),R0,TC.paper)});break}
  case 'knn':{const q=[1.3*Math.sin(t*.55),.9*Math.sin(t*.8+1)],pts=P.map(p=>({x:(p.c?.8:-.8)+.75*p.a,y:(p.c?.4:-.4)+.6*p.b,c:p.c}));pts.map(o=>({o,d:Math.hypot(o.x-q[0],o.y-q[1])})).sort((a,b)=>a.d-b.d).slice(0,5).forEach(n=>ln(X(q[0]),Y(q[1]),X(n.o.x),Y(n.o.y),'rgba(242,196,109,.75)',1.4));
    pts.forEach(o=>dc(X(o.x),Y(o.y),R0,o.c?TC.red:TC.teal));dc(X(q[0]),Y(q[1]),R0*2.2,TC.gold);break}
  case 'line':{const m=.6+1.1*Math.exp(-(t%7)*.8)*Math.cos((t%7)*3);P.forEach(p=>{const x=2.4*(p.u*2-1),y=.6*x+.3*p.a;ln(X(x),Y(y),X(x),Y(m*x),'rgba(255,122,92,.3)',1);dc(X(x),Y(y),R0,TC.blue)});ln(X(-2.6),Y(-2.6*m),X(2.6),Y(2.6*m),TC.paper,2.6);break}
  case 'sigmoid':{const sh=.5*Math.sin(t*.6);g.strokeStyle=TC.gold;g.lineWidth=2.8;g.beginPath();for(let i=0;i<=80;i++){const x=-2.6+5.2*i/80,y=2*sig(2.4*(x-sh))-1;i?g.lineTo(X(x),Y(y*1.2)):g.moveTo(X(x),Y(y*1.2))}g.stroke();
    P.slice(0,40).forEach((p,i)=>{const x=(((p.u*5.2+t*.25*(p.c?1:-1))%5.2)+5.2)%5.2-2.6,c=x+.5*p.a>sh;dc(X(x),Y(c?1.2:-1.2)+p.b*3,R0,c?TC.red:TC.teal)});ln(X(sh),Y(1.5),X(sh),Y(-1.5),'rgba(27,16,53,.35)',1);break}
  case 'tree':case 'forest':{const ph=(t%8)/8,n=Math.min(5,1+Math.floor(ph*7)),L=X(-2.4),Rr=X(2.4),T=Y(1.6),B=Y(-1.6),sx=X(-.2),sy1=Y(.5),sy2=Y(-.4),sx2=X(1.3);
    P.forEach(p=>{const x=2.3*(p.u*2-1),y=1.5*Math.tanh(p.a);dc(X(x),Y(y),R0,(x>-.2)!==(y>(x<-.2?.5:-.4))?TC.red:TC.teal)});
    const segs=[[sx,T,sx,B],[L,sy1,sx,sy1],[sx,sy2,Rr,sy2],[sx2,sy2,sx2,T],[X(-1.4),sy1,X(-1.4),B]];g.setLineDash(type==='forest'?[4,4]:[]);segs.slice(0,n).forEach(s=>ln(...s,TC.gold,2.6));
    if(type==='forest')[-.25,0,.25].forEach((o,k)=>{g.save();g.translate(X(-1.8+1.8*k),Y(-2.1));g.rotate(.08*Math.sin(t+k));ln(0,0,0,-s*.5,TC.paper,2);ln(0,-s*.5,-s*.3,-s*.25,TC.paper,1.5);ln(0,-s*.5,s*.3,-s*.25,TC.paper,1.5);dc(0,-s*.5,4,TC.gold);dc(-s*.3,-s*.25,3.5,TC.teal);dc(s*.3,-s*.25,3.5,TC.red);g.restore()});
    g.setLineDash([]);g.strokeStyle='rgba(27,16,53,.25)';g.strokeRect(L,T,Rr-L,B-T);break}
  case 'margin':{const w=.35+.15*Math.sin(t*1.2),a=.5;const u=[Math.cos(a),Math.sin(a)],nn=[-u[1],u[0]];g.fillStyle='rgba(242,196,109,.12)';g.beginPath();g.moveTo(X(-3*u[0]+w*nn[0]),Y(-3*u[1]+w*nn[1]));g.lineTo(X(3*u[0]+w*nn[0]),Y(3*u[1]+w*nn[1]));g.lineTo(X(3*u[0]-w*nn[0]),Y(3*u[1]-w*nn[1]));g.lineTo(X(-3*u[0]-w*nn[0]),Y(-3*u[1]-w*nn[1]));g.fill();
    ln(X(-3*u[0]),Y(-3*u[1]),X(3*u[0]),Y(3*u[1]),TC.gold,2.4);P.forEach(p=>{const side=p.c?1:-1,d=side*(.55+.5*Math.abs(p.a)),along=2.2*(p.u*2-1);const x=along*u[0]+d*nn[0],y=along*u[1]+d*nn[1];dc(X(x),Y(y),R0,p.c?TC.red:TC.teal);if(Math.abs(d)<w+.12){g.strokeStyle=TC.paper;g.lineWidth=1.4;g.beginPath();g.arc(X(x),Y(y),R0+3,0,TAU);g.stroke()}});break}
  case 'nb':{const m0=-.9+.3*Math.sin(t*.7),m1=.9,base=Y(-1.3),hgt=2.6*s,bell=(m,col)=>{g.beginPath();for(let i=0;i<=90;i++){const x=-2.8+5.6*i/90,y=Math.exp(-((x-m)**2)/.7);i?g.lineTo(X(x),base-y*hgt):g.moveTo(X(x),base-y*hgt)}g.lineTo(X(2.8),base);g.lineTo(X(-2.8),base);g.closePath();g.fillStyle=col+'40';g.fill();g.strokeStyle=col;g.lineWidth=2;g.stroke()};
    bell(m0,TC.teal);bell(m1,TC.red);ln(X((m0+m1)/2),base,X((m0+m1)/2),base-hgt*1.05,TC.gold,2);ln(X(-2.9),base,X(2.9),base,'rgba(27,16,53,.3)',1);break}
  case 'roll':{const a=t*.4;for(let i=0;i<90;i++){const th=1.5*Math.PI+3*Math.PI*i/90,h=(P[i%P.length].u-.5)*2.2,x0=th*Math.cos(th)/5.5,z0=th*Math.sin(th)/5.5,x=x0*Math.cos(a)-z0*Math.sin(a),z=x0*Math.sin(a)+z0*Math.cos(a),f=i/89;
    dc(X(x*1.25),Y(h*.75+z*.35),R0,`rgb(${lerp(95,242,f)|0},${lerp(211,196,f)|0},${lerp(191,109,f)|0})`)}break}
  case 'kmeans':{const ph=(t%6)/6,e=Math.exp(-ph*5),C=[[-1.3,.9],[1.4,.9],[0,-1.2]],start=[[1.6,-1.4],[-1.6,-1.3],[.2,1.5]],cent=C.map((c,k)=>[lerp(c[0],start[k][0],e),lerp(c[1],start[k][1],e)]),col=[TC.teal,TC.red,TC.blue];
    P.forEach((p,i)=>{const c=C[p.k],x=c[0]+.42*p.a,y=c[1]+.42*p.b;let bi=0,bd=Infinity;cent.forEach((q,k)=>{const d=(x-q[0])**2+(y-q[1])**2;if(d<bd){bd=d;bi=k}});ln(X(x),Y(y),X(cent[bi][0]),Y(cent[bi][1]),col[bi]+'33',1);dc(X(x),Y(y),R0,col[bi])});
    cent.forEach((q,k)=>{dc(X(q[0]),Y(q[1]),R0*2.6,col[k]);g.strokeStyle=INK;g.lineWidth=2;g.stroke()});break}
  case 'face':{const gx=5,gy=4,w=W*.72,h=H*.45,x0=cx-w/2,y0=cy-h/2,cw=w/gx,ch=h/gy,k=Math.floor(t*4)%(gx*gy),faces=[1,7,13,18];
    for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const id=j*gx+i,x=x0+(i+.5)*cw,y=y0+(j+.5)*ch,r=Math.min(cw,ch)*.3;if(faces.includes(id)){dc(x,y,r,TC.gold);dc(x-r*.35,y-r*.2,r*.12,INK);dc(x+r*.35,y-r*.2,r*.12,INK);g.strokeStyle=INK;g.lineWidth=2;g.beginPath();g.arc(x,y+r*.05,r*.45,.2,Math.PI-.2);g.stroke();
      if(id<k){g.strokeStyle=TC.teal;g.lineWidth=2;g.strokeRect(x-r*1.35,y-r*1.35,r*2.7,r*2.7)}}else{g.fillStyle='rgba(143,179,255,.45)';g.fillRect(x-r*.8,y-r*.4,r*1.6,r*.8)}}
    g.strokeStyle=TC.red;g.setLineDash([4,4]);g.lineWidth=2;g.strokeRect(x0+(k%gx)*cw+3,y0+Math.floor(k/gx)*ch+3,cw-6,ch-6);g.setLineDash([]);break}
  case 'bars':{const labs=['kNN','LR','NB','DT','RF'],col=[TC.teal,TC.red,TC.blue,TC.gold,'#c9a7ff'],bw=W*.11,b0=Y(-1.5);labs.forEach((l,k)=>{const h=(1.6+1.3*Math.abs(Math.sin(t*.5+k*1.3)))*s,x=cx+(k-2)*bw*1.45;
    g.fillStyle=col[k];g.beginPath();g.roundRect?g.roundRect(x-bw/2,b0-h,bw,h,5):g.rect(x-bw/2,b0-h,bw,h);g.fill();g.fillStyle=TC.paper;g.font=`600 ${Math.max(9,s*.16)}px "JetBrains Mono",monospace`;g.textAlign='center';g.fillText(l,x,b0+14)});ln(X(-2.6),b0,X(2.6),b0,'rgba(27,16,53,.35)',1);break}
  }}


function paint(c, t) { BG = c.color; TC.gold = c.accent; const g = c.cv.getContext('2d'); g.setTransform(c.cv.width / 200, 0, 0, c.cv.width / 200, 0, 0); drawArt(g, 200, 253, t, c.art, c.P); }
const prepare = list => list.map((c, i) => { const cv = document.createElement('canvas'); cv.width = 300; cv.height = 380; const d = { ...c, i, cv, P: artPts(i) }; paint(d, i * 1.7 + 2); return d; });

/* ---------- shared: dragging, the clock, pausing off-screen ---------- */
function run(host, cards, frame) {
  const S = { x: 0, v: 0, drag: null, moved: 0, mouse: [host.clientWidth * .5, host.clientHeight * .56], keys: false }, t0 = performance.now(); let raf = 0, last = 0, n = 0, on = false;
  const at = e => { const r = host.getBoundingClientRect(); S.mouse = [e.clientX - r.left, e.clientY - r.top]; };
  const down = e => { if (e.button) return; S.drag = e.clientX; S.moved = 0; S.v = 0; S.keys = false; at(e); }, move = e => { if (e.target.closest && !host.contains(e.target) && S.drag === null) return; at(e); S.keys = false; if (S.drag !== null) { const d = e.clientX - S.drag; S.moved += Math.abs(d); S.x += d; S.v = d; S.drag = e.clientX; } }, up = () => { S.drag = null; };
  host.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  host.addEventListener('click', e => { if (S.moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true); host.addEventListener('dragstart', e => e.preventDefault());
  host.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); S.v -= e.deltaX * .06; } }, { passive: false });     // up and down still scrolls the page
  host.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); S.turn ? S.turn(d) : S.v -= d * 14; } });
  const tick = now => { raf = 0; if (!on || document.hidden) return; const dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; n++; if (S.drag === null) { S.x += S.v; S.v *= .94; } if (!calm.matches) for (let i = n % 3; i < cards.length; i += 3) paint(cards[i], now / 1000 + i * 1.7); frame(S, (now - t0) / 1000, dt); raf = requestAnimationFrame(tick); };
  const wake = () => { if (!raf && on) { last = 0; raf = requestAnimationFrame(tick); } }, io = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; wake(); }); io.observe(host); document.addEventListener('visibilitychange', wake);
  return { S, stop() { on = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.removeEventListener('visibilitychange', wake); } };
}
function boxes(host, cards, flat) {
  return cards.map(c => { const a = document.createElement('a'); a.href = '#' + c.id; a.className = 'box' + (flat ? ' flat' : ''); a.style.cssText = `--c:${c.color};--d:${mix(c.color, 0, .28)};--l:${mix(c.color, 255, .35)}`; a.innerHTML = `<span class="front"><i>${c.n}</i>${c.lab ? '<em>Two labs</em>' : ''}<strong>${esc(c.title)}</strong></span>${flat ? '' : '<span class="side"></span><span class="top"></span>'}`; a.querySelector('.front').prepend(c.cv); host.append(a); return { c, a, h: 0, size: 0 }; });
}
function setSize(o, w, h, d) { o.a.style.width = w + 'px'; o.a.style.height = h + 'px'; o.a.style.fontSize = w * .116 + 'px'; const [f, s, t] = o.a.children; f.style.transform = `translateZ(${d / 2}px)`; if (s) { s.style.cssText = `width:${d}px;left:${w - d / 2}px;transform:rotateY(90deg)`; t.style.cssText = `height:${d}px;top:${-d / 2}px;transform:rotateX(90deg)`; } }
const focused = a => document.activeElement === a && a.matches(':focus-visible');

/* 1. shop: boxes drop onto two shelves that start at topic 1 and slide in opposite directions; the one under the cursor comes forward */
function shop(host, list) {
  const cards = prepare(list), head = host.querySelector('header'), planks = [0, 1].map(() => { const p = document.createElement('div'); p.className = 'plank'; host.append(p); return p; }), items = boxes(host, cards, false);
  return run(host, cards, (S, t, dt) => {
    const W = host.clientWidth, H = host.clientHeight, top = head.offsetHeight + head.offsetTop + 14, bh = clamp((H - top - 62 - 46) / 2, 120, 250), gap = bh * .98, half = Math.ceil(items.length / 2), tot = half * gap, first = tot > W ? (tot - W) / 2 - gap / 2 + W * .05 : 0, still = calm.matches; if (S.drag === null && !still) S.x += dt * 14;
    const base = r => top + (r + 1) * (bh + 46) - 12; planks.forEach((p, r) => { p.style.top = base(r) + 'px'; });
    items.forEach((o, n) => {
      const r = n % 2, k = (n - r) / 2, q = rng(n + 9), w = bh * (.7 + .12 * q()), h = bh * (.84 + .16 * q()); if (o.size !== bh) { setSize(o, w, h, bh * .26); o.size = bh; }
      const key = focused(o.a); if (key) { const want = W / 2 - w / 2, here = o.px ?? want; S.x += (r ? -1 : 1) * (want - here) * Math.min(1, dt * 5); S.v = 0; }
      let p = k * gap + (r ? -S.x : S.x) + (r ? gap / 2 : 0) + first; p = ((p + gap) % tot + tot) % tot - gap; const px = tot > W ? p - (tot - W) / 2 + gap / 2 : p + (W - tot) / 2 + gap / 2; o.px = px;
      const drop = still ? 0 : (1 - clamp((t - n * .05) / .7, 0, 1)) ** 3 * -H, near = Math.hypot(S.mouse[0] - px - w / 2, S.mouse[1] - base(r) + h / 2) < w * .62 && S.drag === null && matchMedia('(hover:hover)').matches; o.h += ((near || key ? 1 : 0) - o.h) * Math.min(1, dt * 9);
      const ry = lerp(clamp((W / 2 - px - w / 2) / W * 54, -30, 30), clamp((S.mouse[0] - px - w / 2) * .12, -14, 14), o.h);
      o.a.style.transform = `translate3d(${px}px,${base(r) - h + drop - o.h * 14}px,${o.h * 110}px) rotateY(${ry - (1 - o.h) * 9}deg)`; o.a.style.zIndex = o.h > .3 ? 3 : 1; o.a.style.visibility = !key && (px < -w * 2 || px > W + w) ? 'hidden' : '';
    });
  });
}

/* 2. orbit: cards leave the centre in a spiral and settle into a ring around the title */
function orbit(host, list) {
  const cards = prepare(list), items = boxes(host, cards, true);
  return run(host, cards, (S, t, dt) => {
    const W = host.clientWidth, H = host.clientHeight, R = Math.min(W * .43, 640), h = clamp(Math.min(H * .24, W * .3), 112, 200), w = h * .78, still = calm.matches, N = items.length;
    items.forEach((o, n) => {
      if (o.size !== h) { setSize(o, w, h, 0); o.size = h; } const s = still ? 1 : 1 - (1 - clamp((t - n * .045) / 1.5, 0, 1)) ** 4, key = focused(o.a), base = n / N * TAU + S.x * .0022 + (still ? 0 : t * .05);
      if (key) { S.v = 0; S.x += -Math.atan2(Math.sin(base), Math.cos(base)) / .0022 * Math.min(1, dt * 4); } const a = base + (1 - s) * 5, z = Math.cos(a), r = R * s;
      o.h += ((key || o.a.matches(':hover') && S.drag === null ? 1 : 0) - o.h) * Math.min(1, dt * 9);
      o.a.style.transform = `translate3d(${W / 2 - w / 2 + Math.sin(a) * r}px,${H * .49 - h / 2 + z * H * .3 * s + Math.sin(a) * H * .06 * s}px,${z * r * .4 - r * .2 + o.h * 70}px) rotateY(${Math.sin(a) * 24}deg) rotateZ(${Math.sin(a) * -5}deg) scale(${.15 + .85 * s})`; o.a.style.zIndex = z > 0 ? 10 : 1;
    });
  });
}

/* 3. wall: a soft space opens around the cursor and the nearest topic grows inside it */
function wall(host, list) {
  const cards = prepare(list), cv = document.createElement('canvas'), go = document.createElement('a'), N = cards.length; let pick = 0, W3 = null, rect = [0, 0, 0, 0]; cv.className = 'wall'; cv.tabIndex = 0; cv.setAttribute('role', 'link'); go.hidden = true; host.append(cv, go);
  const name = () => cv.setAttribute('aria-label', `${cards[pick].title}. Arrow keys choose another topic, Enter opens it.`); name();
  const open = (x, y) => { go.href = '#' + cards[pick].id; go.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); };
  const eng = run(host, cards, (S, t, dt) => {
    const W = host.clientWidth, H = host.clientHeight, d = Math.min(devicePixelRatio || 1, 1.75), still = calm.matches; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const tw = clamp(W / 8.5, 92, 160), th = tw * 1.26, gx = tw + 10, gy = th + 10, cols = Math.ceil(W / gx) + 3, rows = Math.ceil(H / gy) + 3, ox = S.x + (still ? 0 : t * 14), B = Math.min(W * .4, H * .4, 330), R = B * 1.02, shift = Math.floor(ox / gx); W3 ||= [...S.mouse]; const ease = Math.min(1, dt * 5); W3[0] += (S.mouse[0] - W3[0]) * ease; W3[1] += (S.mouse[1] - W3[1]) * ease;
    const mx = clamp(W3[0], B * .62, W - B * .62), my = clamp(W3[1], B * .75, H - B * .75); let best = 1e9, was = pick;
    for (let r = -1; r < rows; r++) for (let c = -1; c < cols; c++) {
      const id = (((c - shift) * 7 + r * 3) % N + N) % N, px = c * gx + (ox % gx) + (r & 1 ? gx / 2 : 0) - gx / 2, py = r * gy + gy * .2, q = px + tw / 2 - mx, u = py + th / 2 - my, m = Math.hypot(q, u) || 1, come = still ? 1 : clamp((t - (c + r) * .04) / .6, 0, 1); if (m < best && S.drag === null && !S.keys) { best = m; pick = id; }
      const push = m < R * 2 ? (1 - m / (R * 2)) ** 1.4 * R * 1.15 : 0, k = clamp(.5 + m / (R * 2) * .5, 0, 1) * come; g.save(); g.translate(px + tw / 2 + q / m * push, py + th / 2 + u / m * push); g.rotate(q / m * push * .0012); g.drawImage(cards[id].cv, -tw * k / 2, -th * k / 2, tw * k, th * k); g.restore();
    }
    if (pick !== was) name(); const c = cards[pick], bw = B, bh = B * 1.24, L = []; rect = [mx - bw / 2, my - bh / 2, bw, bh]; g.fillStyle = INK; g.fillRect(rect[0] + 10, rect[1] + 10, bw, bh); if (focused(cv)) g.fillRect(rect[0] - 6, rect[1] - 6, bw + 12, bh + 12); g.drawImage(c.cv, ...rect); g.fillStyle = INK; const fs = bw * .118; g.font = `${fs}px "Bagel Fat One"`; let l = ''; for (const a of c.title.split(' ')) { if (l && g.measureText(l + a).width > bw - 36) { L.push(l); l = ''; } l += a + ' '; } L.push(l); L.forEach((s, i) => g.fillText(s, rect[0] + 18, rect[1] + bh - 18 - (L.length - 1 - i) * fs)); g.font = '600 15px "Instrument Sans"'; g.fillText(String(c.n), rect[0] + 18, rect[1] + 28);
  });
  eng.S.turn = d => { pick = (pick + d + N) % N; eng.S.keys = true; name(); };
  cv.addEventListener('click', e => { if (eng.S.moved > 6) return; const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, inside = x > rect[0] && x < rect[0] + rect[2] && y > rect[1] && y < rect[1] + rect[3]; if (inside || matchMedia('(hover:hover)').matches) open(e.clientX, e.clientY); });     // on a phone the first tap moves the space, the second opens the topic
  cv.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = host.getBoundingClientRect(); open(r.left + rect[0] + rect[2] / 2, r.top + rect[1] + rect[3] / 2); } });
  return eng;
}
window.STAGE = { shop, orbit, wall };
})();
