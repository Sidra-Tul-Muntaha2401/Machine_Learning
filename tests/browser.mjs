// Opens index.html in Chrome, offline, and uses it the way a visitor would:  npm test
// It moves every control to both ends, answers every question and opens every page. It writes pictures and downloads to the temporary folder.
// Set CHROME to the browser's path if Chrome is not in its usual place.
import { chromium } from 'playwright-core'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { pathToFileURL } from 'url';
const ROOT = path.join(import.meta.dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-test-')) + '/', U = pathToFileURL(path.join(ROOT, 'index.html')).href; process.chdir(ROOT);
const launch = () => chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const b=await launch();const E=[];let pass=0;const ok=(c,m)=>{c?pass++:(console.log('FAIL',m),process.exitCode=1)};
const mk=async(o={},u=U)=>{const c=await b.newContext({viewport:{width:1440,height:860},offline:true,acceptDownloads:true,...o}),p=await c.newPage();p.on('console',m=>m.type()=='error'&&E.push(m.text().slice(0,300)));p.on('pageerror',e=>E.push(e.stack.slice(0,400)));p.on('request',r=>/^https?:/.test(r.url())&&E.push('NETWORK '+r.url()));await p.goto(u);await p.waitForTimeout(900);return p};
let p=await mk();ok(await p.evaluate(()=>STUDENTS.length===649&&LABKIT.Y.filter(Boolean).length===100&&STUDENTS.filter(r=>r.G3===0).length===15&&TOPICS.length===19),'facts in copy match data');
const ids=await p.evaluate(()=>TOPICS.map(t=>t.id));
// menu: two clicks to any topic
for(const id of ids){await p.click('#topics');await p.click(`#menu a[href="#${id}"]`);await p.waitForFunction(i=>location.hash==='#'+i&&document.querySelector('.bench')&&document.querySelector('#menu').hidden&&document.querySelector('#iris').hidden,id,{timeout:9000});
 const r=await p.evaluate(async id=>{const out=[],$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const eq=()=>$('.live-eq').textContent+$('.stats').textContent+$('.say').textContent;
  // every control to both ends
  for(const i of $$('.params [data-p]')){const before=eq();let changed=false;for(const v of i.tagName==='SELECT'?[...i.options].map(o=>o.value):[i.min,i.max]){i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));if(id==='manifold')await new Promise(r=>setTimeout(r,60));for(let k=0;k<2;k++)$('[data-a=step]').click();if(id==='manifold')await new Promise(r=>setTimeout(r,60));if(eq()!==before)changed=true}if(!changed&&i.dataset.p!=='gamma')out.push('control has no visible effect: '+i.dataset.p)}
  $('[data-a=reset]').click();$('[data-a=flat]').click();if($('[data-a=flat]').textContent!=='3D view')out.push('flat');$('[data-a=in]').click();$('[data-a=reset]').click();
  // what-if
  $$('.predict .opt')[0].click();$('.truth .go').click();if(!$('.truth .why strong'))out.push('whatif');if(id!=='manifold'&&!$('.before-after tr.on'))out.push('no before/after change');if($$('.five dt').length!==4||!$('.out').textContent)out.push('sections');if($$('.predict .opt.right').length!==1)out.push('whatif right');
  // quiz: click first option of each
  const Q=$$('.quiz .question');if(Q.length!==5)out.push('quiz count');Q.forEach(q=>{q.querySelector('.opt').click();if(q.querySelectorAll('.opt.right').length!==1||!q.querySelector('.why strong'))out.push('quiz')});
  if($$('.katex-error').length)out.push('katex');if(document.documentElement.scrollWidth>innerWidth)out.push('overflow');if(/NaN|undefined|Infinity/.test($('#view').innerText))out.push('NaN text');return out},id);
 r.forEach(m=>console.log(id,m));if(!r.length)pass++;else process.exitCode=1;await p.waitForTimeout(id==='manifold'?2500:250);ok(await p.evaluate(()=>document.activeElement.id==='view'||document.activeElement!==document.body),'focus '+id)}
ok(await p.evaluate(()=>/of 5 correct/.test(document.querySelector('#menu').textContent)),'menu progress');
await p.reload();await p.waitForTimeout(800);ok(await p.evaluate(()=>/of 5 correct/.test(document.querySelector('#menu').textContent)),'progress survives reload');
// keyboard turning
await p.focus('.cloud');const az=await p.evaluate(()=>CLOUD.camGoal.az);await p.keyboard.press('ArrowLeft');ok(await p.evaluate(a=>CLOUD.camGoal.az!==a,az),'keyboard');
// wheel over the canvas scrolls the page
await p.evaluate(()=>scrollTo(0,0));const bx=await p.locator('.cloud').boundingBox();await p.mouse.move(bx.x+200,bx.y+200);await p.mouse.wheel(0,500);await p.waitForTimeout(500);ok(await p.evaluate(()=>scrollY>100),'wheel scrolls page');
// practice
await p.click('.bar a[href="#practice"]');await p.waitForTimeout(1200);await p.locator('.num',{hasText:'5'}).first().click();await p.click('.paper form .go');
for(let i=0;i<5;i++){await p.locator('.opt').first().click();await p.locator('.paper > .go').click()}ok(/of 5 correct/.test(await p.innerText('.paper h2')),'practice result');await p.screenshot({path:TMP+'pr2.png'});
// project
await p.click('.bar a[href="#project"]');await p.waitForFunction(()=>document.querySelector('.train.done'),null,{timeout:90000});await p.waitForTimeout(600);
const opts=await p.evaluate(()=>[...document.querySelector('.col').options].map(o=>o.value));for(const o of opts)await p.selectOption('.col',o);ok(opts.length===33,'explorer columns '+opts.length);await p.selectOption('.col','absences');
for(let i=0;i<7;i++){await p.click(`[data-m="${i}"]`);await p.waitForTimeout(80)}await p.click('[data-m="6"]');await p.click('[data-c=roc]');
const cm=await p.evaluate(()=>[...document.querySelectorAll('.cm b')].map(b=>+b.textContent));ok(cm.reduce((a,b)=>a+b)===130,'confusion sums to 130 '+cm);
await p.evaluate(()=>{const s=document.querySelectorAll('.dials input');s[1].value=20;s[1].dispatchEvent(new Event('input'))});await p.click('.cheap');const d=await p.innerText('#choose .stats');console.log('cheapest at cost 20:',d.replace(/\n+/g,' '));
for(const v of ['high','low','typical','mid'])await p.selectOption('.seedwho',v);const r0=await p.innerText('.dial .big');await p.selectOption('.inputs [data-k=G1]','4');const r1=await p.innerText('.dial .big');console.log('risk',r0,'->',r1,'with a first grade of 4');ok(r0!==r1,'student form');console.log(await p.innerText('.gap'));
// uploads
const up=async(n,t)=>{fs.writeFileSync(TMP+''+n,t);await p.setInputFiles('input[type=file]',TMP+''+n);await p.waitForTimeout(400);return (await p.innerText('.upmsg')).slice(0,260)};
const csv=fs.readFileSync('data/student-por.csv','utf8').split(/\r?\n/);
console.log('U1',await up('a.csv','name,age\nAli,20'));console.log('U2',await up('b.csv',''));console.log('U3',await up('c.csv',[csv[0],csv[1].replace(';18;',';abc;'),csv[2].replace('"GP"','"XX"'),csv[3],csv[4]].join('\n')));ok(/2 students/.test(await p.innerText('.upmsg')),'bad rows skipped');
console.log('U4',await up('d.csv',csv.slice(0,9).join('\n').replace(/;/g,',')));console.log('scored:',(await p.innerText('.scored')).slice(0,160).replace(/\n+/g,' '));
await p.setInputFiles('input[type=file]',{name:'x.csv',mimeType:'text/csv',buffer:Buffer.from('<img src=x onerror=window.HACK=1>;age\n1;2')});await p.waitForTimeout(300);ok(!await p.evaluate(()=>window.HACK),'no injection');
await p.click('.back');ok(/649/.test(await p.innerText('.facts')),'back to 649');
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:90000}),p.click('.dl')]);await dl.saveAs(TMP+'page_results.json');const A=JSON.parse(fs.readFileSync(TMP+'page_results.json')),B=JSON.parse(fs.readFileSync('js_results.json'));const near=(x,y)=>typeof x==='number'?Math.abs(x-y)<1e-9:x&&typeof x==='object'?Object.keys(x).every(k=>near(x[k],y[k])):x===y;ok(near(A,B),'page download equals the validated results');
await p.locator('.modes label').first().click();await p.waitForTimeout(1200);console.log('start mode:',(await p.innerText('.lead-in')));await p.waitForTimeout(800);

// ---- new pages
const go=async(id,w=700)=>{await p.evaluate(v=>{location.hash=v},id);await p.waitForTimeout(w);await p.waitForFunction(()=>{const t=document.querySelector('.train');return !t||t.classList.contains('done')},null,{timeout:90000});await p.waitForTimeout(150)},clean=async id=>ok(!/NaN|undefined|Infinity|\[object/.test(await p.innerText('#view')),'clean text '+id);
p=await mk();
for(const id of ['foundations','data-lab','supervised','unsupervised','applications','tools','python','datasets','about']){await go(id,250);await clean(id);ok(await p.evaluate(()=>document.querySelectorAll('.katex-error').length===0&&document.querySelector('h1')),id)}
const links=await p.evaluate(()=>{const seen=new Set();for(const id of [...SECTIONS.flatMap(g=>g[1].map(x=>x[0])),'spam','demand','segments','reduce']){location.hash=id}return [...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href').slice(1))});const known=new Set([...ids,...await p.evaluate(()=>[...Object.keys(PAGES),'home','project','practice'])]);ok(links.every(l=>known.has(l)||l==='view'),'menu links '+links.filter(l=>!known.has(l)));
for(const id of ['about','applications','python','datasets','tools','foundations','home']){await go(id,300);const L=await p.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href').slice(1)));ok(L.every(l=>known.has(l)||l==='view'),'links on '+id+' '+L.filter(l=>!known.has(l)))}
// laboratories: every experiment in each
for(const room of ['visuals','animations','simulations']){await go(room,500);for(const id of ids.filter(i=>i!=='manifold')){await p.click(`.picker [data-id="${id}"]`);await p.waitForTimeout(60);if(room==='simulations')await p.click('[data-r=run]');if(room==='visuals'){await p.click('.read [data-v="2"]');await p.click('.read [data-v="3"]')}if(room==='animations')await p.click('.read [data-s="3"]')}await p.waitForTimeout(400);await clean(room);ok(await p.evaluate(()=>!!document.querySelector('.bench .stats dd')),room)}
await p.click('.picker [data-id="knn"]');await p.click('[data-r=run]');const [csvd]=await Promise.all([p.waitForEvent('download'),p.click('[data-r=csv]')]);await csvd.saveAs(TMP+'log.csv');console.log('log:',fs.readFileSync(TMP+'log.csv','utf8').split('\n').length,'lines');
// what-if: every scenario must change something
await go('whatif',900);for(const id of ids){await p.selectOption('.pick-lab',id);await p.waitForFunction(()=>document.querySelector('.res table')&&!/Running/.test(document.querySelector('.res').textContent),null,{timeout:30000});await p.waitForTimeout(id==='manifold'?2500:120);ok(await p.evaluate(()=>document.querySelectorAll('.ba tr.on').length>0&&document.querySelector('.why-box').innerText.length>60),'what-if '+id)}
await p.click('.same');await p.waitForTimeout(400);ok(/same/.test(await p.innerText('.why-box')),'control experiment');
// workbench
await go('compare');for(let i=0;i<4;i++){await p.click(`[data-c="${i}"]`);await p.waitForTimeout(500);await p.waitForFunction(()=>document.querySelector('.train').classList.contains('done')&&document.querySelector('.full table'),null,{timeout:90000});await p.waitForTimeout(400);for(const m of await p.evaluate(()=>[...document.querySelector('.metric-pick').options].map(o=>o.value)))await p.selectOption('.metric-pick',m);if(i===2){await p.click('[data-m=shuffled]');await p.waitForTimeout(400);await p.waitForFunction(()=>document.querySelector('.train').classList.contains('done'),null,{timeout:60000});await p.waitForTimeout(500)}await clean('contest '+i);console.log('contest',i+1,(await p.innerText('.concl')).slice(0,330))}
// tools
await go('demand');const q0=await p.innerText('.verdict .big');await p.evaluate(()=>{const e=document.querySelector('[data-k=temp]');e.value=-5;e.dispatchEvent(new Event('input'))});ok(q0!==await p.innerText('.verdict .big'),'demand reacts');await p.selectOption('[data-k=kind]','holiday');await p.selectOption('[data-k=weather]','3');await clean('demand');
await go('segments');for(let k=2;k<=6;k++)for(const h of [0,1,2]){await p.evaluate(([k,h])=>{const a=document.querySelector('[data-k=k]'),b=document.querySelector('[data-k=how]');a.value=k;b.selectedIndex=h;b.dispatchEvent(new Event('input'))},[k,h])}await p.fill('[data-j="0"]','');await clean('segments');await p.evaluate(()=>{const a=document.querySelector('[data-k=k]'),b=document.querySelector('[data-k=how]');a.value=3;b.selectedIndex=0;a.dispatchEvent(new Event('input'))});console.log('groups:',(await p.innerText('.profile tbody')).split('\n').filter(x=>/more|ittle|typical/i.test(x)).join(' | '));
await go('reduce');for(const m of ['MDS','Isomap','LLE','PCA'])for(const s of [1,0]){await p.evaluate(([m,s])=>{document.querySelector('[data-k=set]').selectedIndex=s;const e=document.querySelector('[data-k=method]');e.value=m;e.dispatchEvent(new Event('input'))},[m,s]);await p.waitForFunction(()=>!/Working/.test(document.querySelector('.say').textContent),null,{timeout:30000});await clean('reduce');console.log(m,s,(await p.innerText('.studio .stats')).replace(/\n+/g,' '))}
// numerical exercises
await go('practice');for(let i=0;i<13;i++){await p.selectOption('.sums select',String(i));await p.fill('.sums input','abc');await p.click('.sums .go');ok(/Type a number/.test(await p.innerText('.sums .why')),'exercise validation');await p.fill('.sums input','1/3');await p.click('.sums .go');ok(/answer is/.test(await p.innerText('.sums .why')),'exercise '+i)}
await go('project');await p.waitForFunction(()=>/Decision/.test(document.querySelector('.t-feat').textContent),null,{timeout:60000});console.log('features:',(await p.innerText('.t-feat')).replace(/\s+/g,' '));
// fallback without WebGL
p=await mk({},U+'?flat#knn');ok(await p.evaluate(()=>!CLOUD.gl),'2D fallback active');await p.click('[data-a=play]');await p.waitForTimeout(4500);await p.screenshot({path:TMP+'flat.png'});
// reduced motion
p=await mk({reducedMotion:'reduce'});await p.waitForTimeout(400);await p.screenshot({path:TMP+'rm.png'});await p.click('#topics');await p.click('#menu a[href="#svm"]');await p.waitForTimeout(500);ok(await p.evaluate(()=>!!document.querySelector('.bench')),'reduced motion route');
// CPU per frame without the GPU part
p=await mk({},U+'#linear');await p.click('[data-a=play]');console.log('JS ms per frame:',await p.evaluate(()=>{const R=CLOUD.gl.R,o=R.render;R.render=()=>{};const t=performance.now();for(let i=0;i<120;i++){CLOUD.last=performance.now()-16;CLOUD.tick(performance.now())}const d=(performance.now()-t)/120;R.render=o;return d.toFixed(2)}));
// touch
p=await mk({viewport:{width:375,height:700},hasTouch:true,isMobile:true});for(const h of ['home',...ids,'project','practice','foundations','data-lab','supervised','unsupervised','visuals','animations','simulations','whatif','compare','applications','tools','python','datasets','about','spam','demand','segments','reduce']){await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(250);const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(o<=0,'mobile overflow '+h+' '+o)}
if(E.length)process.exitCode=1;console.log('passed',pass,'page errors',E);await b.close()
