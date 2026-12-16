/* ============================================================================
   APP.JS : pages, menu, topic layout, the lab bench and exam practice.
   ========================================================================== */
(function () {
'use strict';
const { Picture, Cloud, INK, WHITE, calm, N } = SCENE, { Y, S } = LABKIT;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tex = (s, display) => katex.renderToString(s, { throwOnError: false, displayMode: !!display });
const rich = s => s.split('$').map((p, i) => i % 2 ? tex(p) : esc(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')).join('');   // $maths$ and **bold**
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ml461-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ml461-' + k, JSON.stringify(v)); } catch { /* private window: progress lasts until the tab closes */ } } };
const answered = store.get('answers', {});           // { topicId: [true, false, null, ...] }
const shuffled = (a, seed) => ML.shuffle(a, ML.rng(seed));
const NICK = { intro: 'Introduction', math: 'Foundations', data: 'Data', pipeline: 'Workflow', scrape: 'Scraping', prep: 'Preprocessing', features: 'Features', validation: 'Validation', knn: 'kNN', nb: 'Naive Bayes', linear: 'Linear regression', logistic: 'Logistic regression', svm: 'SVM', tree: 'Trees', forest: 'Forests', pca: 'PCA', manifold: 'Manifolds', kmeans: 'k-means', face: 'Face detection' };
const cloud = window.CLOUD = new Cloud(); let leave = [];        // leave: clean-up jobs for the current page
const UI = window.UI = { $, $$, el, esc, tex, rich, store, cloud, onLeave: f => leave.push(f) };

/* ---------- charts: one quiet style for the whole site ---------- */
const CH = UI.colors = ['#1B1035', '#D93A22', '#1668C4', '#0B7F57'];
UI.plot = (node, traces, o = {}) => {
  const font = { family: '"Instrument Sans",sans-serif', size: 14, color: INK }, axis = t => ({ title: { text: t, font, standoff: 8 }, gridcolor: 'rgba(27,16,53,.12)', zeroline: false, linecolor: 'rgba(27,16,53,.35)', automargin: true, fixedrange: true });
  Plotly.react(node, traces, { font, height: o.height || 300, margin: { l: 56, r: 14, t: 8, b: 48 }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', hoverlabel: { font: { ...font, color: '#fff' }, bgcolor: INK }, hovermode: o.hover || 'closest', showlegend: o.legend ?? traces.length > 1, legend: { orientation: 'h', y: 1.14, x: 0 }, bargap: .12, ...o.layout, xaxis: { ...axis(o.x), ...o.xaxis }, yaxis: { ...axis(o.y), ...o.yaxis }, shapes: o.shapes || [] }, { displayModeBar: false, responsive: true });
};

/* ---------- the lab bench ---------- */
const PACE = { linear: 60, logistic: 70, features: 90, face: 70, manifold: 80, forest: 150, kmeans: 700, tree: 900, knn: 320, svm: 420, pca: 420, data: 160, scrape: 420, intro: 160, math: 170, pipeline: 1500, prep: 1600, validation: 1300, nb: 1300 };
/* run a lab to its end without drawing it, for before-and-after comparisons */
const defaults = id => Object.fromEntries(LABS[id].params.map(d => [d.id, d.value]));
function runLab(id, set = {}) { const L = LABS[id], p = { ...defaults(id), ...set }, s = L.init(p); let k = 0; while (k++ < 400 && L.step(s, p) !== false); return { L, p, s, stats: L.stats(s, p), say: L.say(s, p) }; }
const asNumber = v => { const m = /^(-?[\d.]+(?:e[+-]?\d+)?)(%?)(?=$|[ ,])/.exec(String(v)); return m ? [+m[1], m[2]] : null; };
function compareTable(A, B, a = 'Before', b = 'After') {
  const keys = [...new Set([...A.stats, ...B.stats].map(x => x[0]))], get = (R, k) => R.stats.find(x => x[0] === k)?.[1] ?? 'not used';
  return `<div class="scroll" tabindex="0"><table class="ba"><thead><tr><th scope="col">Result</th><th scope="col">${esc(a)}</th><th scope="col">${esc(b)}</th><th scope="col">Change</th></tr></thead><tbody>${keys.map(k => { const x = get(A, k), y = get(B, k), u = asNumber(x), v = asNumber(y), d = u && v ? v[0] - u[0] : null; return `<tr class="${String(x) === String(y) ? '' : 'on'}"><th scope="row">${esc(k)}</th><td>${esc(x)}</td><td>${esc(y)}</td><td>${String(x) === String(y) ? 'none' : d === null ? 'different' : (d > 0 ? '+' : '−') + (Math.abs(d) >= 1e4 ? Math.abs(d).toExponential(1) : +Math.abs(d).toFixed(3)) + (v[1] ? ' points' : '')}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function makeBench(topic) {
  const L = LABS[topic.id], box = el('section', 'bench'), home = { az: -.62, el: .36, zoom: 1, fov: 30, ox: 0, oy: .055, ...L.cam }; box.setAttribute('aria-label', 'Live lab');
  box.innerHTML = `<div class="view"><div class="live-eq" aria-live="off"></div><div class="host"></div><ul class="legend">${L.legend.map(([c, t]) => `<li><i style="background:${c}"></i>${esc(t)}</li>`).join('')}</ul>
    <div class="acts"><button class="go" data-a="play">Play</button><button data-a="step">Step</button><button data-a="reset">Reset</button><span class="gap"></span><button data-a="flat" aria-pressed="false">Flat view</button><button data-a="in" aria-label="Zoom in">+</button><button data-a="out" aria-label="Zoom out">−</button></div></div>
    <div class="dock"><p class="say" aria-live="polite"></p><dl class="stats"></dl><div class="params"></div><p class="note"></p></div>`;
  const p = Object.fromEntries(L.params.map(d => [d.id, d.value])); let s, steps = 0, over = false, timer = 0, flat = false, speed = 1;
  const say = $('.say', box), stats = $('.stats', box), eq = $('.live-eq', box), play = $('[data-a=play]', box), noteBox = $('.note', box), after = [];
  function draw() {
    const v = new Picture(); v.flat = flat; L.draw(v, s, p); cloud.show(v); eq.innerHTML = tex(L.eq(s, p), true); fitEq(); noteBox.textContent = (typeof L.note === 'function' ? L.note(p) : L.note) || 'Real data: 649 students, one dot each. Equal values are spread slightly so dots do not hide each other.'; say.textContent = L.say(s, p);
    stats.innerHTML = L.stats(s, p).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join(''); cloud.canvas.setAttribute('aria-label', `3D picture. ${L.say(s, p)} Drag or use the arrow keys to turn it.`); after.forEach(f => f(s, p));
  }
  function fitEq() { const k = eq.firstElementChild; if (!k) return; k.style.fontSize = ''; const r = (eq.clientWidth - 8) / k.scrollWidth; if (r < 1) k.style.fontSize = Math.max(.55, r) + 'em'; }
  const one = () => { steps++; if (L.step(s, p) === false) { over = true; stop(); } };
  function stop() { clearTimeout(timer); timer = 0; play.textContent = over ? 'Play again' : 'Play'; }
  const beat = () => { one(); draw(); if (!over) timer = setTimeout(beat, (calm.matches ? Math.max(400, PACE[topic.id]) : PACE[topic.id]) / speed); };
  const busy = f => { if (!L.heavy) return f(); say.textContent = 'Working out the new map. This takes a moment.'; setTimeout(f, 30); };
  function reset() { stop(); s = L.init(p); steps = 0; over = false; play.textContent = 'Play'; draw(); }
  function start() { if (over) { s = L.init(p); steps = 0; over = false; } play.textContent = 'Pause'; busy(() => { timer = setTimeout(beat, 20); }); }
  function replay() { const done = steps, was = over, run = !!timer; stop(); s = L.init(p); steps = 0; over = false; while (!over && (was || steps < done)) one(); draw(); if (run && !over) start(); else play.textContent = over ? 'Play again' : 'Play'; }  // keep the progress when a control moves
  const params = $('.params', box);
  params.innerHTML = L.params.map(d => d.options ? `<label>${esc(d.label)}<select data-p="${d.id}">${d.options.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>` : `<label>${esc(d.label)}<output>${d.fmt ? d.fmt(d.value) : d.value}</output><input type="range" aria-label="${esc(d.label)}" data-p="${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.value}"></label>`).join('');
  const setP = (id, v) => { const d = L.params.find(x => x.id === id), i = $(`[data-p="${id}"]`, params); p[id] = v; i.value = v; const o = i.parentElement.querySelector('output'); if (o) o.textContent = d.fmt ? d.fmt(v) : v; };
  for (const d of L.params) { setP(d.id, d.value); const i = $(`[data-p="${d.id}"]`, params); i.addEventListener('input', () => { setP(d.id, d.options ? i.value : +i.value); if (d.fresh) { stop(); s = L.init(p); steps = 0; over = false; draw(); } else if (!L.heavy || d.options) busy(replay); }); if (L.heavy) i.addEventListener('change', () => busy(replay)); }
  const look = () => cloud.view(flat ? (L.flat === 'top' ? { az: 0, el: Math.PI / 2, fov: 4, zoom: 1.14, oy: 0 } : { az: 0, el: 0, fov: 4, zoom: 1.14, oy: 0 }) : home);
  $('.acts', box).addEventListener('click', e => { const a = e.target.dataset.a; if (!a) return; if (a === 'play') timer ? stop() : start(); else if (a === 'step') { stop(); if (over) return; busy(() => { one(); draw(); }); } else if (a === 'reset') { reset(); flat = false; $('[data-a=flat]', box).setAttribute('aria-pressed', 'false'); $('[data-a=flat]', box).textContent = 'Flat view'; look(); } else if (a === 'flat') { flat = !flat; e.target.setAttribute('aria-pressed', flat); e.target.textContent = flat ? '3D view' : 'Flat view'; draw(); look(); } else cloud.view({ zoom: Math.max(.6, Math.min(2.5, cloud.camGoal.zoom * (a === 'in' ? 1.2 : 1 / 1.2))) }); });
  const setFlat = on => { if (on !== flat) $('[data-a=flat]', box).click(); };
  return { box, L, p, after, setFlat, start, get s() { return s; }, get steps() { return steps; }, setSpeed(v) { speed = v; }, finish() { busy(() => { stop(); while (!over && steps < 400) one(); draw(); }); },
    open() { cloud.mount($('.host', box)); cloud.canTurn = true; cloud.canvas.style.touchAction = 'pan-y'; cloud.pointSize = .056; cloud.fit = 1.56; cloud.pace = 1; cloud.onturn = () => { if (flat) { flat = false; $('[data-a=flat]', box).setAttribute('aria-pressed', 'false'); $('[data-a=flat]', box).textContent = 'Flat view'; draw(); } }; cloud.onresize = fitEq; look(); reset(); },
    test(set) { Object.entries(set).forEach(([k, v]) => setP(k, v)); s = L.init(p); steps = 0; over = false; stop(); draw(); start(); },
    close() { stop(); cloud.onturn = cloud.onresize = null; cloud.canTurn = false; } };
}

/* ---------- a question with shuffled options ---------- */
function question([q, opts, why], seed, done, before) {
  const order = shuffled(opts.map((_, i) => i), seed), box = el('div', 'question', `<p class="q">${rich(q)}</p><div class="opts"></div><p class="why" role="status"></p>`);
  order.forEach(i => { const b = el('button', 'opt', rich(opts[i])); b.type = 'button'; b.onclick = () => { $$('.opt', box).forEach((x, j) => { x.disabled = true; if (order[j] === 0) x.classList.add('right'); }); if (i) b.classList.add('wrong'); $('.why', box).innerHTML = `<strong>${i ? 'Not quite.' : 'Correct.'}</strong> ${rich(why)}`; done && done(i === 0); }; $('.opts', box).append(b); });
  if (before === true || before === false) $('.why', box).innerHTML = before ? 'You answered this correctly before.' : 'You missed this one before. Try it again.';
  return box;
}
const seedOf = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/* ---------- topic page ---------- */
const shop_line = id => SHOPLAB[id] === 'compare' ? 'Five models face the same held-out customers. Select this one, compare it with the others, then decide who gets an offer.' : 'A second lab on an invented shop. The customers are generated, so you can ask for more noise, more data or a new sample.';
function topicPage(t) {
  const c = CHAPTERS[t.ch], k = TOPICS.indexOf(t), page = el('article', 'topic'), b = makeBench(t); page.style.setProperty('--c', c.color); page.style.setProperty('--t', c.tint);
  b.box.prepend(el('header', 'name', `<h1>${esc(t.title)}</h1><p class="where">Topic ${k + 1} of 19, in <a href="#${['foundations', 'data-lab', 'foundations', 'supervised', 'unsupervised', 'applications'][t.ch]}">${esc(c.name.toLowerCase())}</a></p>`));
  const body = el('div', 'read', `
    <section><h2>The idea</h2><p class="idea">${rich(t.idea)}</p></section>
    <section><h2>Why, how, where and when</h2><dl class="five"><dt>Why we need it</dt><dd>${rich(t.why)}</dd><dt>How it works</dt><dd><ol>${t.how.map(h => `<li>${rich(h)}</li>`).join('')}</ol></dd><dt>Where it is used</dt><dd>${rich(t.use)}</dd><dt>When to use it</dt><dd>${rich(t.when)}</dd></dl></section>
    <section><h2>The maths</h2><h3>What the symbols mean</h3><dl class="symbols">${t.symbols.map(([a, d]) => `<div><dt>${tex(a)}</dt><dd>${rich(d)}</dd></div>`).join('')}</dl>
      <h3>The objective</h3><div class="tex big">${tex(t.objective, true)}</div><p>${rich(t.objectiveText)}</p>
      <h3>Where it comes from</h3><ol class="derive">${t.steps.map(([a, d]) => `<li><p>${rich(a)}</p><div class="tex">${tex(d, true)}</div></li>`).join('')}</ol><p class="result">${rich(t.result)}</p>
      <h3>One worked example</h3><div class="worked"><p>${rich(t.example[0])}</p>${t.example[1].map(x => /[\\=]/.test(x) ? `<div class="tex">${tex(x, true)}</div>` : `<p>${esc(x)}</p>`).join('')}</div></section>
    <section class="predict"><h2>Predict, then test</h2><p class="q">${rich(t.whatif.q)}</p><div class="opts">${shuffled([0, 1, 2], seedOf(t.id)).map(i => `<button type="button" class="opt" data-i="${i}">${rich(t.whatif.opts[i])}</button>`).join('')}</div><div class="truth" hidden><button type="button" class="go">Test it in the lab</button><p class="why" role="status"></p><div class="before-after"></div><p class="hint more" hidden><a href="#whatif">Build your own comparison in the what-if playground</a></p></div></section>
    <section class="numbers" hidden><h2>The lab in numbers</h2><h3></h3><div class="chart"></div><div class="extra"></div></section>
    <section><h2>How to evaluate it</h2><p>${rich(t.judge)}</p></section>
    <section><h2>When it fails</h2><p>${rich(t.fails)}</p></section>
    <section><h2>The same idea in Python</h2><p>${rich(t.pyNote)}</p><pre tabindex="0"><code>${esc(t.py)}</code></pre><p class="hint">Output with scikit-learn 1.9.1:</p><pre class="out" tabindex="0">${esc(PYOUT[t.id])}</pre><button type="button" class="copy">Copy code</button> <span role="status" class="copied"></span></section>
    <section class="quiz"><h2>Check yourself</h2></section>
    <nav class="turn" aria-label="Next and previous topic">${k ? `<a href="#${TOPICS[k - 1].id}">Back to ${esc(TOPICS[k - 1].title)}</a>` : '<span></span>'}${k < 18 ? `<a class="next" href="#${TOPICS[k + 1].id}">Next: ${esc(TOPICS[k + 1].title)}</a>` : '<a class="next" href="#practice">Next: assessment centre</a>'}</nav>`);
  page.append(b.box, body); const shop = SHOPLAB[t.id] && el('section', 'on-shop', `<h2>The same method at ShopSense</h2><p>${shop_line(t.id)}</p><div class="shoplab"></div>`); if (shop) page.append(shop);
  const truth = $('.truth', body); $$('.predict .opt', body).forEach(o => o.onclick = () => { $$('.predict .opt', body).forEach(x => x.classList.toggle('chosen', x === o)); truth.hidden = false; $('.why', truth).innerHTML = 'Now run the experiment and compare it with your prediction.'; $('.go', truth).onclick = () => { b.box.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); b.test(t.whatif.set); $$('.predict .opt', body).forEach(x => { x.disabled = true; if (+x.dataset.i === t.whatif.ans) x.classList.add('right'); else if (x.classList.contains('chosen')) x.classList.add('wrong'); }); $('.why', truth).innerHTML = `<strong>${+o.dataset.i === t.whatif.ans ? 'Your prediction holds.' : 'The lab disagrees with your prediction.'}</strong> ${rich(t.whatif.why)}`; const show = () => { $('.before-after', truth).innerHTML = compareTable(runLab(t.id, t.whatif.from), runLab(t.id, { ...t.whatif.from, ...t.whatif.set }), 'Before', 'After the change'); $('.more', truth).hidden = false; }; b.L.heavy ? setTimeout(show, 1500) : show(); }; });
  $('.copy', body).onclick = async () => { const st = $('.copied', body); try { await navigator.clipboard.writeText(t.py); st.textContent = 'Copied.'; } catch { const r = document.createRange(); r.selectNodeContents($('pre code', body)); getSelection().removeAllRanges(); getSelection().addRange(r); st.textContent = 'Press Ctrl+C to copy the selected code.'; } };
  const mine = answered[t.id] ||= Array(5).fill(null); t.quiz.forEach((q, i) => $('.quiz', body).append(question(q, seedOf(t.id) + i, ok => { mine[i] = ok; store.set('answers', answered); }, mine[i])));
  if (b.L.chart || b.L.extra) {
    const sec = $('.numbers', body); sec.hidden = false; let wait = 0;
    b.after.push((s, p) => { if (b.L.extra) { const x = b.L.extra(s, p); $('h3', sec).textContent = x.title; $('.extra', sec).innerHTML = x.html; }
      if (b.L.chart) { clearTimeout(wait); wait = setTimeout(() => { if (!sec.isConnected) return; const g = b.L.chart(s, p); $('h3', sec).textContent = g.title; UI.plot($('.chart', sec), g.series.map(([name, x, y], i) => ({ name, x, y, type: 'scatter', mode: x.length < 14 ? 'lines+markers' : 'lines', line: { color: CH[i], width: 2.5 }, marker: { size: 8, color: CH[i] }, hovertemplate: `${name}: %{y:.3~f}<extra></extra>` })), { x: g.x, y: g.y, hover: 'x unified', yaxis: g.log ? { type: 'log' } : {}, layout: { hoverlabel: { bgcolor: '#fff', font: { color: INK } } }, shapes: g.mark ? [{ type: 'line', x0: g.mark, x1: g.mark, yref: 'paper', y0: 0, y1: 1, line: { color: CH[1], width: 1.5 } }] : [] }); }, 90); } });
    leave.push(() => { clearTimeout(wait); Plotly.purge($('.chart', sec)); });
  }
  return { page, color: c.color, title: t.title, ready: () => { b.open(); leave.push(() => b.close()); if (shop) { const box = $('.shoplab', shop); let end = null; const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); end = SHOP.mount(SHOPLAB[t.id], box); } }, { rootMargin: '300px' }); io.observe(box); leave.push(() => { io.disconnect(); end && end(); }); } } };
}

/* ---------- the cards, and three ways to browse them ---------- */
const ART = { intro: 'scatter', math: 'vectors', data: 'table', pipeline: 'pipeline', scrape: 'table', prep: 'prep', features: 'lift', validation: 'curve', knn: 'knn', nb: 'nb', linear: 'line', logistic: 'sigmoid', svm: 'margin', tree: 'tree', forest: 'forest', pca: 'pca', manifold: 'roll', kmeans: 'kmeans', face: 'face' };
const SHOPLAB = { validation: 'validation', knn: 'knn', linear: 'linear', logistic: 'logistic', kmeans: 'kmeans', nb: 'compare', tree: 'compare', forest: 'compare' };     // topics that also have a ShopSense lab
const CARDS = [...TOPICS.map((t, i) => ({ id: t.id, n: i + 1, title: t.title, art: ART[t.id], color: CHAPTERS[t.ch].card, accent: CHAPTERS[t.ch].accent, lab: !!SHOPLAB[t.id] })), { id: 'shopsense', n: '', title: 'ShopSense: compare, then decide', art: 'bars', color: '#A78BFF', accent: '#FFE04A' }];
const play = (page, how, cards) => { const e = STAGE[how]($('.show', page), cards); leave.push(() => e.stop()); };
function homePage() {
  const page = el('div', 'home'); page.innerHTML = '<section class="show shop" aria-label="Topics on two shelves. Drag sideways, or use the arrow keys."><header><h1>Machine Learning</h1><p>Drag the shelves or pick a box.</p></header></section>';
  return { page, color: '#FFC7DD', title: 'Machine Learning', ready() { play(page, 'shop', CARDS); } };
}
const score = t => { const a = (answered[t.id] || []).filter(v => v === true).length; return a ? `<small>${a} of 5 correct</small>` : ''; };
function learnPage() {
  const page = el('div', 'hub'); page.innerHTML = `<section class="show living"><header><h1>Learn</h1></header></section>
    <section class="panels topic-boxes"><h2>19 topics</h2><ul>${TOPICS.map((t, i) => `<li style="--c:${CHAPTERS[t.ch].color}"><a href="#${t.id}"><span>${i + 1}</span><h3>${esc(t.title)}</h3>${score(t)}</a></li>`).join('')}</ul></section>`;
  return { page, color: '#FFE04A', title: 'Learn', ready() { play(page, 'wall', CARDS.slice(0, 19)); } };
}
/* large links to the pages of one tab */
const PANEL = ['#FFD15C', '#A5D8FF', '#FFC7DD', '#A9EBCF', '#C9B8FF', '#FFBE93'];
const panels = (group, title) => `<section class="panels">${title ? `<h2>${title}</h2>` : ''}<ul>${SECTIONS.find(g => g[0] === group)[1].map(([id, n, d], i) => `<li style="--c:${PANEL[i % 6]}"><a href="#${id}"><h3>${esc(n)}</h3><p>${esc(d)}</p></a></li>`).join('')}</ul></section>`;
function experimentPage() {
  const page = el('div', 'hub'); page.innerHTML = `<section class="show ring" aria-label="Experiments in a ring. Drag sideways, or use the arrow keys."><header><h1>Experiment</h1></header></section>${panels('Experiment', 'Choose how to experiment')}`;
  return { page, color: '#7FE0D0', title: 'Experiment', ready() { play(page, 'orbit', CARDS); } };
}
const groupPage = (group, color) => { const page = el('div', 'hub tall'); page.innerHTML = `<header class="sheet-head" style="--c:${color}"><h1>${group}</h1></header>${panels(group)}`; return { page, color, title: group, ready() {} }; };

/* ---------- the six ShopSense labs ---------- */
const SHOPNAMES = [['compare', 'Compare models, then decide'], ['knn', 'k-nearest neighbours'], ['logistic', 'Logistic regression'], ['linear', 'Linear regression'], ['kmeans', 'k-means'], ['validation', 'Validation']];
function shopPage() {
  const page = UI.shell('#C9B8FF', 'ShopSense labs', 'ShopSense is an invented shop. Predict which customers will leave, forecast demand, find segments, and decide who gets an offer.', `<section><div class="btns" role="group" aria-label="Choose a lab">${SHOPNAMES.map(([k, n]) => `<button type="button" data-k="${k}">${esc(n)}</button>`).join('')}</div><div class="shoplab"></div><p class="hint gap-top">These customers are generated from a fixed seed, so every visitor sees the same shop until they ask for new customers. For real customers, open the <a href="#segments">segmentation studio</a>.</p></section>`); let end = null;
  const open = k => { end && end(); const old = $('.shoplab', page), box = el('div', 'shoplab'); old.replaceWith(box); end = SHOP.mount(k, box); $$('[data-k]', page).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); };
  $$('[data-k]', page).forEach(b => b.onclick = () => open(b.dataset.k)); return { page, color: '#C9B8FF', title: 'ShopSense labs', ready() { open('compare'); leave.push(() => end()); } };
}

/* ---------- exam practice ---------- */
function practicePage() {
  const page = el('div', 'practice'); page.innerHTML = `<header><h1>Assessment centre</h1><p>95 questions with explanations, and 13 kinds of numerical exercise that use new numbers every time. Nothing is timed.</p></header><h2>Questions</h2><div class="paper"></div><h2 class="gap-top">Numerical exercises</h2><div class="sums"></div>`; const paper = $('.paper', page);
  function setup() {
    paper.innerHTML = `<form><fieldset><legend>Which chapters?</legend>${CHAPTERS.map((c, i) => `<label class="pick" style="--c:${c.color}"><input type="checkbox" value="${i}" checked><span>${esc(c.name)}</span> <small>${TOPICS.filter(t => t.ch === i).length * 5} questions</small></label>`).join('')}</fieldset>
      <fieldset><legend>How many questions?</legend>${[5, 10, 20, 95].map(v => `<label class="num"><input type="radio" name="n" value="${v}" ${v === 10 ? 'checked' : ''}><span>${v === 95 ? 'All' : v}</span></label>`).join('')}</fieldset><button class="go">Start</button><p class="err" role="alert"></p></form>`;
    const best = store.get('best', null); if (best) paper.append(el('p', 'best', `Your best score so far: ${best}%`));
    $('form', paper).onsubmit = e => { e.preventDefault(); const ch = $$('input[type=checkbox]:checked', paper).map(i => +i.value); if (!ch.length) { $('.err', paper).textContent = 'Choose at least one chapter to start.'; return; } const all = TOPICS.filter(t => ch.includes(t.ch)).flatMap(t => t.quiz.map((q, i) => ({ t, q, i }))); run(shuffled(all, Date.now() >>> 0).slice(0, +$('input[name=n]:checked', paper).value)); };
  }
  function run(list, retry) {
    let k = 0; const res = []; const next = () => {
      if (k === list.length) return finish(list, res, retry); const { t, q, i } = list[k]; paper.innerHTML = `<div class="meter" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${list.length}" aria-valuenow="${k}"><i style="width:${100 * k / list.length}%"></i></div><p class="count">Question ${k + 1} of ${list.length}, from ${esc(t.title)}</p>`;
      const b = el('button', 'go', k + 1 < list.length ? 'Next question' : 'See your result'); b.hidden = true; b.onclick = () => { k++; next(); }; paper.append(question(q, (Date.now() >>> 0) + k, ok => { res.push(ok); (answered[t.id] ||= Array(5).fill(null))[i] = ok; store.set('answers', answered); b.hidden = false; b.focus({ preventScroll: true }); }), b);
    }; next();
  }
  function finish(list, res, retry) {
    const right = res.filter(Boolean).length, pc = Math.round(100 * right / list.length), miss = list.filter((_, i) => !res[i]), topics = [...new Set(miss.map(m => m.t))]; if (!retry) store.set('best', Math.max(pc, store.get('best', 0) ?? 0));
    paper.innerHTML = `<h2>${right} of ${list.length} correct</h2>${topics.length ? `<p>Revisit these topics:</p><ul class="again">${topics.map(t => `<li style="--c:${CHAPTERS[t.ch].color}"><a href="#${t.id}">${esc(t.title)}</a></li>`).join('')}</ul>` : '<p>Nothing to revisit. Try more questions or another chapter.</p>'}`;
    if (miss.length) { const b = el('button', 'go', 'Retry the ones you missed'); b.onclick = () => run(miss, true); paper.append(b); } const a = el('button', '', 'Choose new questions'); a.onclick = setup; paper.append(a);
  }
  const sums = $('.sums', page); let pick = 0, seed = 1 + Date.now() % 1e6, right = 0, tried = 0;
  function exercise() {
    const [name, id, make] = EXERCISES[pick], [q, answer, tol, lines] = make(ML.rng(seed)), t = TOPICS.find(x => x.id === id); let done = false;
    sums.innerHTML = `<label class="field">Choose a type<select>${EXERCISES.map((e, i) => `<option value="${i}" ${i === pick ? 'selected' : ''}>${esc(e[0])}</option>`).join('')}</select></label><p class="q">${rich(q)}</p><form class="answer-row"><label class="field">Your answer<input type="text" inputmode="decimal" autocomplete="off"></label><button class="go">Check</button> <button type="button" class="new">New numbers</button></form><div class="why" role="status"></div><p class="hint">${tried ? `${right} of ${tried} correct so far. ` : ''}<a href="#${id}">Review ${esc(t.title)}</a></p>`;
    $('select', sums).onchange = e => { pick = +e.target.value; seed++; exercise(); $('select', sums).focus(); }; $('.new', sums).onclick = () => { seed++; exercise(); $('input', sums).focus(); };
    $('form', sums).onsubmit = e => { e.preventDefault(); const raw = $('input', sums).value.trim().replace(',', '.').replace('%', ''), frac = /^(-?[\d.]+)\s*\/\s*([\d.]+)$/.exec(raw), v = frac ? frac[1] / frac[2] : raw === '' ? NaN : Number(raw), out = $('.why', sums); if (!Number.isFinite(v)) { out.innerHTML = '<p class="err">Type a number, such as 0.56 or 5/9.</p>'; return; } const ok = Math.abs(v - answer) <= tol; if (!done) { done = true; tried++; right += ok; } out.innerHTML = `<p><strong>${ok ? 'Correct.' : 'Not quite.'}</strong> The answer is ${+answer.toFixed(3)}.</p>${lines.map(l => `<div class="tex">${tex(l, true)}</div>`).join('')}`; };
  }
  setup(); exercise(); return { page, color: '#FFFFFF', title: 'Assessment centre', ready() {} };
}

/* ---------- menu, routing, the iris ---------- */
const SECTIONS = window.SECTIONS = [
  ['Learn', [['foundations', 'Machine learning and mathematical foundations', 'Key terms, mathematics and how learning works'], ['data-lab', 'Data laboratory', 'Acquisition, wrangling, representation and features'], ['supervised', 'Supervised learning', 'Seven methods for classes and numbers'], ['unsupervised', 'Unsupervised learning', 'Clusters, components and manifolds']]],
  ['Experiment', [['shopsense', 'ShopSense labs', 'Six labs on an invented shop, from segments to decisions'], ['visuals', 'Visualization gallery', 'Every picture in 2D and 3D, with a guide to reading it'], ['animations', 'Animation laboratory', 'Algorithms one step at a time'], ['simulations', 'Simulation laboratory', 'Change inputs and record every run'], ['whatif', 'What-if playground', 'Two scenarios side by side'], ['compare', 'Algorithm comparison workbench', 'Four fair contests on four real datasets'], ['python', 'Python and scikit-learn laboratory', '19 examples with explanations and output'], ['practice', 'Assessment centre', 'Questions and numerical exercises']]],
  ['Apply', [['project', 'Semester project', 'The student early-warning system, end to end'], ['tools', 'Digital artifact gallery', 'Working tools you can use now'], ['applications', 'Real-world applications', 'Where each method earns its place'], ['datasets', 'Dataset repository', 'Sources, licences and downloads']]]
];
/* the tab that a page belongs to */
const tabOf = id => id === 'home' || id === 'about' ? id : id === 'sources' ? 'about' : TOPICS.some(t => t.id === id) ? 'learn' : (SECTIONS.find(g => g[1].some(x => x[0] === id))?.[0] || (['spam', 'demand', 'segments', 'reduce'].includes(id) ? 'Apply' : id)).toLowerCase();
let origin = null; document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { origin = [e.clientX || innerWidth / 2, e.clientY || innerHeight / 2]; if (a.getAttribute('href') === location.hash) scrollTo(0, 0); } });
Object.assign(UI, { makeBench, runLab, defaults, compareTable, question, seedOf, NICK });
const iris = $('#iris');
function route() {
  const id = location.hash.slice(1) || 'home', t = TOPICS.find(x => x.id === id), make = () => {
    leave.forEach(f => f()); leave = []; const v = t ? topicPage(t) : id === 'project' ? PROJECT.page() : id === 'practice' ? practicePage() : id === 'learn' ? learnPage() : id === 'experiment' || id === 'labs' ? experimentPage() : id === 'apply' ? groupPage('Apply', '#FF6F66') : id === 'shopsense' ? shopPage() : window.PAGES[id] ? PAGES[id]() : homePage();
    $('#view').replaceChildren(v.page); document.title = v.title === 'Machine Learning' ? 'Machine Learning, MATH 461' : v.title + ', Machine Learning'; document.body.dataset.page = t ? 'topic' : v.title === 'Machine Learning' ? 'home' : id; document.body.style.setProperty('--page', v.color); $$('.bar a').forEach(a => a.getAttribute('href') === '#' + tabOf(id === 'labs' ? 'experiment' : id) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); scrollTo(0, 0); v.ready(); return v;
  };
  const o = origin; origin = null; if (!o || calm.matches || !iris.animate) { make(); if (o) $('#view').focus({ preventScroll: true }); return; }
  iris.style.background = CARDS.find(c => c.id === id)?.color || ({ home: '#FFC7DD', learn: '#FFE04A', experiment: '#7FE0D0', apply: '#FF6F66', project: '#FF6F66' })[id] || '#FFFFFF'; iris.hidden = false; const at = `at ${o[0]}px ${o[1]}px`;
  iris.animate([{ clipPath: `circle(0 ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px ${at})` }], { duration: 420, easing: 'cubic-bezier(.6,0,.3,1)' }).finished.then(() => { make(); $('#view').focus({ preventScroll: true }); return iris.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 }).finished; }).finally(() => { iris.hidden = true; });
}
addEventListener('hashchange', route); addEventListener('load', () => document.fonts.ready.then(route));
})();
