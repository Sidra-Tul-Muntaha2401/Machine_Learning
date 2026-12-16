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
  const font = { family: '"Atkinson Hyperlegible Next",sans-serif', size: 14, color: INK }, axis = t => ({ title: { text: t, font, standoff: 8 }, gridcolor: 'rgba(27,16,53,.12)', zeroline: false, linecolor: 'rgba(27,16,53,.35)', automargin: true, fixedrange: true });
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
  box.innerHTML = `<div class="live-eq" aria-live="off"></div><div class="host"></div><ul class="legend">${L.legend.map(([c, t]) => `<li><i style="background:${c}"></i>${esc(t)}</li>`).join('')}</ul>
    <div class="dock"><p class="say" aria-live="polite"></p><dl class="stats"></dl><div class="params"></div>
    <div class="acts"><button class="go" data-a="play">Play</button><button data-a="step">Step</button><button data-a="reset">Reset</button><span class="gap"></span><button data-a="flat" aria-pressed="false">Flat view</button><button data-a="in" aria-label="Zoom in">+</button><button data-a="out" aria-label="Zoom out">−</button></div>
    <p class="note"></p></div>`;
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
  params.innerHTML = L.params.map(d => d.options ? `<label>${esc(d.label)}<select data-p="${d.id}">${d.options.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>` : `<label>${esc(d.label)}<output>${d.fmt ? d.fmt(d.value) : d.value}</output><input type="range" data-p="${d.id}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.value}"></label>`).join('');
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
function topicPage(t) {
  const c = CHAPTERS[t.ch], k = TOPICS.indexOf(t), page = el('article', 'topic'), b = makeBench(t); page.style.setProperty('--c', c.color); page.style.setProperty('--t', c.tint);
  const head = el('header', 'lead', `<h1>${esc(t.title)}</h1><p class="where">Topic ${k + 1} of 19, in ${esc(c.name.toLowerCase())}</p><p class="idea">${rich(t.idea)}</p>`);
  const body = el('div', 'read', `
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
  page.append(head, b.box, body);
  const truth = $('.truth', body); $$('.predict .opt', body).forEach(o => o.onclick = () => { $$('.predict .opt', body).forEach(x => x.classList.toggle('chosen', x === o)); truth.hidden = false; $('.why', truth).innerHTML = 'Now run the experiment and compare it with your prediction.'; $('.go', truth).onclick = () => { if (matchMedia('(max-width:900px)').matches) b.box.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); b.test(t.whatif.set); $$('.predict .opt', body).forEach(x => { x.disabled = true; if (+x.dataset.i === t.whatif.ans) x.classList.add('right'); else if (x.classList.contains('chosen')) x.classList.add('wrong'); }); $('.why', truth).innerHTML = `<strong>${+o.dataset.i === t.whatif.ans ? 'Your prediction holds.' : 'The lab disagrees with your prediction.'}</strong> ${rich(t.whatif.why)}`; const show = () => { $('.before-after', truth).innerHTML = compareTable(runLab(t.id, t.whatif.from), runLab(t.id, { ...t.whatif.from, ...t.whatif.set }), 'Before', 'After the change'); $('.more', truth).hidden = false; }; b.L.heavy ? setTimeout(show, 1500) : show(); }; });
  $('.copy', body).onclick = async () => { const st = $('.copied', body); try { await navigator.clipboard.writeText(t.py); st.textContent = 'Copied.'; } catch { const r = document.createRange(); r.selectNodeContents($('pre code', body)); getSelection().removeAllRanges(); getSelection().addRange(r); st.textContent = 'Press Ctrl+C to copy the selected code.'; } };
  const mine = answered[t.id] ||= Array(5).fill(null); t.quiz.forEach((q, i) => $('.quiz', body).append(question(q, seedOf(t.id) + i, ok => { mine[i] = ok; store.set('answers', answered); drawMenu(); }, mine[i])));
  if (b.L.chart || b.L.extra) {
    const sec = $('.numbers', body); sec.hidden = false; let wait = 0;
    b.after.push((s, p) => { if (b.L.extra) { const x = b.L.extra(s, p); $('h3', sec).textContent = x.title; $('.extra', sec).innerHTML = x.html; }
      if (b.L.chart) { clearTimeout(wait); wait = setTimeout(() => { if (!sec.isConnected) return; const g = b.L.chart(s, p); $('h3', sec).textContent = g.title; UI.plot($('.chart', sec), g.series.map(([name, x, y], i) => ({ name, x, y, type: 'scatter', mode: x.length < 14 ? 'lines+markers' : 'lines', line: { color: CH[i], width: 2.5 }, marker: { size: 8, color: CH[i] }, hovertemplate: `${name}: %{y:.3~f}<extra></extra>` })), { x: g.x, y: g.y, hover: 'x unified', yaxis: g.log ? { type: 'log' } : {}, layout: { hoverlabel: { bgcolor: '#fff', font: { color: INK } } }, shapes: g.mark ? [{ type: 'line', x0: g.mark, x1: g.mark, yref: 'paper', y0: 0, y1: 1, line: { color: CH[1], width: 1.5 } }] : [] }); }, 90); } });
    leave.push(() => { clearTimeout(wait); Plotly.purge($('.chart', sec)); });
  }
  return { page, color: c.color, title: t.title, ready: () => { b.open(); leave.push(() => b.close()); } };
}

/* ---------- home ---------- */
function homePage() {
  const page = el('div', 'home'), SPAN = .6, START = 1.75;
  page.innerHTML = `<section class="track" style="height:${(START + 19 * SPAN + 1) * 100}vh"><div class="stage"><div class="host"></div>
      <h1 class="sr">Machine Learning</h1>
      <div class="record" aria-hidden="true"></div>
      <div class="hero-copy"><p>Every dot is one of 649 real students. The 100 dark ones failed their final exam. Move through them, then scroll: the same dots will act out 19 machine learning topics.</p><p class="by">By <b>Sidra-Tul-Muntaha</b>, BSM-23-02, for MATH 461. <button class="to-purpose">Purpose and learning objectives</button></p><div><a class="btn go" href="#intro">Start with topic 1</a><a class="btn" href="#project">Predict a student’s risk</a></div></div>
      <div class="ring-copy"><p><b>19 topics</b><span class="wide-only">Pick one, or keep scrolling to travel through them.</span><span class="small-only">Scroll to travel through them, or open the menu.</span></p></div>
      <nav class="ring-names" aria-label="Topics">${TOPICS.map(t => `<a href="#${t.id}" tabindex="-1">${esc(NICK[t.id])}</a>`).join('')}</nav>
      <div class="chain">${TOPICS.map((t, i) => `<div class="link"><h2>${esc(t.title)}</h2><p>${esc(t.short)}</p><a class="btn go" href="#${t.id}" tabindex="-1">Open topic ${i + 1}</a></div>`).join('')}</div></div></section>
    <section class="purpose"><div><h2>What this site is for</h2><p>Machine learning is applied mathematics that you can watch. This site teaches all 19 topics of MATH 461, lets you change the data and the settings yourself, and turns the methods into tools that answer real questions.</p>
      <dl class="who"><dt>Student</dt><dd>Sidra-Tul-Muntaha</dd><dt>Roll number</dt><dd>BSM-23-02</dd><dt>Course</dt><dd>MATH 461, Fundamentals of Machine Learning, BS Mathematics, Semester VII</dd><dt>Instructor</dt><dd>Prof. Dr. Imran Javaid</dd><dt>Institution</dt><dd>CASPAM, Bahauddin Zakariya University, Multan</dd></dl></div>
      <div><h3>Learning objectives</h3><p>After working through the site you should be able to:</p><ol><li>state the objective that each algorithm optimises, and derive its key result;</li><li>prepare data without letting test information leak into training;</li><li>predict how a result changes when a setting changes, then test your prediction;</li><li>compare models fairly and choose the right measure of success;</li><li>recognise overfitting and explain when a method fails;</li><li>use a trained model to support a real decision, and state its limits.</li></ol></div></section>
    <section class="directory"><h2>Find your way</h2><div>${SECTIONS.map(([g, list]) => `<div><h3>${esc(g)}</h3><ul>${list.map(([id, n, d]) => `<li><a href="#${id}">${esc(n)}</a> <span>${esc(d)}</span></li>`).join('')}</ul></div>`).join('')}</div></section>
    <section class="ask"><div><h2>Who needs help before it is too late?</h2><p>Seven models read the records of 519 students, then face 130 they have never seen. You decide which mistakes matter more, and see why each student is flagged.</p><a class="btn go" href="#project">Open the early-warning system</a></div></section>
    <section class="exam"><div><h2>95 exam questions, every answer explained</h2><p>Choose your chapters, answer at your own pace, and get a list of the topics to revisit.</p><a class="btn go" href="#practice">Open the assessment centre</a></div></section>`;
  $('.to-purpose', page).onclick = () => { const h = $('.purpose h2', page); h.tabIndex = -1; h.scrollIntoView(); h.focus({ preventScroll: true }); };
  const track = $('.track', page), stage = $('.stage', page), host = $('.host', page), links = $$('.link', page), names = $$('.ring-names a', page), rec = $('.record', page), hero = $('.hero-copy', page), ringCopy = $('.ring-copy', page);
  let phase = '', focus = -1; const mouse = { x: 0, y: 0, on: false }, hole = { x: 0, y: 0, a: 0, who: -1 }; let lastWho = -1;
  const wide = () => cloud.W > 900, word = () => { const v = new Picture(), hw = cloud.W / cloud.H > 1 ? Math.min(2.15, 1.62 * cloud.W / cloud.H * .84) : 1.46, up = wide() ? .3 : .55 + Math.max(0, 812 - innerHeight) / 350; cloud.wordScale = hw; WORD.forEach(([x, z], i) => v.point(i, x * hw, ((i * .618) % 1 - .5) * .07, z * hw + up, Y[i] ? INK : WHITE, { s: 1.62 * hw / 1.95 })); return v; };
  const clump = i => i % 19, ringAt = (i, t) => { const k = clump(i), a = Math.PI / 2 - k / 19 * 2 * Math.PI, m = Math.floor(i / 19), q = m * 2.39996, r = .026 * Math.sqrt(m + .4) * (wide() ? 1 : .9), R = (wide() ? 1.06 : 1.2) + (calm.matches ? 0 : .035 * Math.sin(t * 1.1 + k * .66)); return [Math.cos(a) * R + Math.cos(q) * r, Math.sin(q * 1.7) * r, Math.sin(a) * R + Math.sin(q) * r]; };
  const ring = () => { const v = new Picture(); for (let i = 0; i < N; i++) { const q = ringAt(i, 0); v.point(i, ...q, CHAPTERS[TOPICS[clump(i)].ch].color, { s: .95 }); } return v; };
  const STEPS = { intro: 19, math: 10, data: 16, pipeline: 4, scrape: 7, prep: 2, features: 39, validation: 5, knn: 9, nb: 3, linear: 119, logistic: 59, svm: 12, tree: 7, forest: 12, pca: 9, manifold: 0, kmeans: 40, face: 64 }, cache = {};
  const preview = k => cache[k] ||= (() => { const t = TOPICS[k], L = LABS[t.id], p = Object.fromEntries(L.params.map(d => [d.id, d.value])); if (t.id === 'features') p.lift = L.params[0].options[1]; if (t.id === 'pca') p.flat = 0; const s = L.init(p); for (let i = 0; i < STEPS[t.id] && L.step(s, p) !== false; i++); const v = new Picture(); L.draw(v, s, p); v.labels = []; v.frame = { x: '', y: '', z: '' }; return v; })();
  function scroll() {
    const q = Math.max(0, -track.getBoundingClientRect().top / innerHeight), now = q < .45 ? 'word' : q < START ? 'ring' : 'chain', kf = (q - START) / SPAN - .5, k = Math.max(0, Math.min(18, Math.round(kf)));
    if (now !== phase) {
      phase = now; stage.dataset.phase = now; cloud.pace = now === 'word' ? .55 : .9; focus = -1; names.forEach(a => { a.tabIndex = now === 'ring' && wide() ? 0 : -1; }); hole.a = now === 'word' ? hole.a : 0; rec.classList.remove('on');
      if (now === 'word') { cloud.show(word()); cloud.view({ az: 0, el: 0, zoom: 1, fov: 24, ox: 0, oy: 0 }); stage.style.setProperty('--c', '#FF5B45'); } if (now === 'ring') { cloud.show(ring()); cloud.view({ az: 0, el: 0, zoom: 1, fov: 24, ox: 0, oy: 0 }); stage.style.setProperty('--c', '#FFFFFF'); placeNames(); }
    }
    if (now === 'chain') {
      links.forEach((l, i) => { const d = i - Math.max(0, Math.min(18, kf)), n = Math.abs(d); l.style.transform = `translateY(${(d * (wide() ? 56 : 34)).toFixed(2)}vh) scale(${(1 - Math.min(.45, n * .42)).toFixed(3)})`; l.style.visibility = n < 1.6 ? 'visible' : 'hidden'; l.classList.toggle('now', i === k); $('.btn', l).tabIndex = i === k ? 0 : -1; });
      if (k !== focus) { focus = k; cloud.show(preview(k)); cloud.view({ az: -.62 + (k % 3) * .12, el: .36, zoom: wide() ? .84 : .9, fov: 30, ...LABS[TOPICS[k].id].cam, ox: wide() ? .22 : 0, oy: wide() ? .02 : .2 }); stage.style.setProperty('--c', CHAPTERS[TOPICS[k].ch].color); }
    }
  }
  function placeNames() { const u = cloud.H / 2 / (1.62 / Math.min(1, cloud.W / cloud.H)); names.forEach((a, k) => { const g = Math.PI / 2 - k / 19 * 2 * Math.PI, x = Math.cos(g), y = Math.sin(g), R = k ? 1.28 : 1.31; a.style.left = cloud.W / 2 + x * R * u + 'px'; a.style.top = cloud.H / 2 - y * R * u + 'px'; a.style.transform = `translate(${x > .1 ? 0 : x < -.1 ? -100 : -50}%,-50%)`; }); }
  const displace = (out, dt) => {                    // the clearing that follows the cursor
    const want = phase === 'word' && mouse.on ? 1 : 0; hole.a += (want - hole.a) * Math.min(1, dt * 6); if (hole.a < .01) { if (rec.classList.contains('on')) rec.classList.remove('on'); return want; }
    const u = cloud.pxPerUnit(), R = Math.min(118, cloud.W * .2) / u, mx = (mouse.x - cloud.W / 2) / u, my = (cloud.H / 2 - mouse.y) / u, far = Math.hypot(mx - hole.x, my - hole.y);
    if (far > R * .55) { const k = Math.min(1, dt * 5) * (1 - R * .55 / far); hole.x += (mx - hole.x) * k; hole.y += (my - hole.y) * k; }      // it rests while the cursor stays inside
    let best = 1e9, who = -1; for (let i = 0; i < N; i++) { const d = Math.hypot(this_pos(i, 0) - hole.x, this_pos(i, 1) - hole.y); if (d < best) { best = d; who = i; } }
    for (let i = 0; i < N; i++) { const x = out[i * 3] - hole.x, y = out[i * 3 + 1] - hole.y, d = Math.hypot(x, y) || 1e-4, W = R * 2; if (d < W) { const nd = d + hole.a * (R * 1.04 + d * (W - R * 1.04) / W - d); out[i * 3] = hole.x + x / d * nd; out[i * 3 + 1] = hole.y + y / d * nd; } }
    const ok = best < R * 1.1; rec.classList.toggle('on', ok && hole.a > .5); if (ok) { out[who * 3] += (hole.x - out[who * 3]) * hole.a; out[who * 3 + 1] += (hole.y + R * .6 - out[who * 3 + 1]) * hole.a; out[who * 3 + 2] = .4; rec.style.transform = `translate(-50%,-50%) translate(${cloud.W / 2 + hole.x * u}px,${cloud.H / 2 - hole.y * u + 14}px)`; if (who !== lastWho) { lastWho = who; const r = S[who]; rec.innerHTML = `<b>Student ${who + 1}</b>First grade ${r.G1}, final ${r.G3}<br>${r.absences} absences<br><b>${Y[who] ? 'Failed' : 'Passed'}</b>`; } }
    return Math.abs(want - hole.a) > .01 || far > R * .56;
  }, this_pos = (i, a) => cloud.pos[i * 3 + a];
  const move = e => { const r = stage.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (!mouse.on && phase === 'word') { const u = cloud.pxPerUnit(); hole.x = (mouse.x - cloud.W / 2) / u; hole.y = (cloud.H / 2 - mouse.y) / u; } mouse.on = !e.target.closest('.hero-copy'); if (phase === 'word' && !calm.matches && e.pointerType === 'mouse') cloud.view({ az: (mouse.x / r.width - .5) * .16, el: (mouse.y / r.height - .5) * .1 }); else cloud.wake(); };
  stage.addEventListener('pointermove', move); stage.addEventListener('pointerdown', move); stage.addEventListener('pointerleave', () => { mouse.on = false; cloud.wake(); });
  const breathe = (dt, t) => { if (phase !== 'ring' || calm.matches) return false; for (let i = 0; i < N; i++) { const q = ringAt(i, t); cloud.goal[i * 3] = q[0]; cloud.goal[i * 3 + 1] = q[2]; cloud.goal[i * 3 + 2] = -q[1]; } return true; };
  return { page, color: '#FF5B45', title: 'Machine Learning', ready() {
    cloud.mount(host); cloud.canTurn = false; cloud.canvas.style.touchAction = 'auto'; cloud.pointSize = .05; cloud.fit = 1.62; cloud.displace = displace; cloud.hooks.push(breathe); cloud.onresize = () => { phase = ''; scroll(); }; addEventListener('scroll', scroll, { passive: true }); scroll();
    leave.push(() => { removeEventListener('scroll', scroll); cloud.displace = cloud.onresize = null; cloud.hooks = []; });
  } };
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
  function run(list) {
    let k = 0; const res = []; const next = () => {
      if (k === list.length) return finish(list, res); const { t, q, i } = list[k]; paper.innerHTML = `<div class="meter" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${list.length}" aria-valuenow="${k}"><i style="width:${100 * k / list.length}%"></i></div><p class="count">Question ${k + 1} of ${list.length}, from ${esc(t.title)}</p>`;
      const b = el('button', 'go', k + 1 < list.length ? 'Next question' : 'See your result'); b.hidden = true; b.onclick = () => { k++; next(); }; paper.append(question(q, (Date.now() >>> 0) + k, ok => { res.push(ok); (answered[t.id] ||= Array(5).fill(null))[i] = ok; store.set('answers', answered); drawMenu(); b.hidden = false; b.focus({ preventScroll: true }); }), b);
    }; next();
  }
  function finish(list, res) {
    const right = res.filter(Boolean).length, pc = Math.round(100 * right / list.length), miss = list.filter((_, i) => !res[i]), topics = [...new Set(miss.map(m => m.t))]; store.set('best', Math.max(pc, store.get('best', 0) ?? 0));
    paper.innerHTML = `<h2>${right} of ${list.length} correct</h2>${topics.length ? `<p>Revisit these topics:</p><ul class="again">${topics.map(t => `<li style="--c:${CHAPTERS[t.ch].color}"><a href="#${t.id}">${esc(t.title)}</a></li>`).join('')}</ul>` : '<p>Nothing to revisit. Try more questions or another chapter.</p>'}`;
    if (miss.length) { const b = el('button', 'go', 'Retry the ones you missed'); b.onclick = () => run(miss); paper.append(b); } const a = el('button', '', 'Choose new questions'); a.onclick = setup; paper.append(a);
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
const menu = $('#menu'), menuBtn = $('#topics');
const SECTIONS = window.SECTIONS = [
  ['Learn', [['foundations', 'Machine learning and mathematical foundations', 'Key terms, mathematics and how learning works'], ['data-lab', 'Data laboratory', 'Acquisition, wrangling, representation and features'], ['supervised', 'Supervised learning', 'Seven methods for classes and numbers'], ['unsupervised', 'Unsupervised learning', 'Clusters, components and manifolds']]],
  ['Experiment', [['visuals', 'Visualization gallery', 'Every picture in 2D and 3D, with a guide to reading it'], ['animations', 'Animation laboratory', 'Algorithms one step at a time'], ['simulations', 'Simulation laboratory', 'Change inputs and record every run'], ['whatif', 'What-if playground', 'Two scenarios side by side'], ['compare', 'Algorithm comparison workbench', 'Four fair contests on four real datasets']]],
  ['Apply', [['project', 'Semester project', 'The student early-warning system, end to end'], ['tools', 'Digital artifact gallery', 'Working tools you can use now'], ['applications', 'Real-world applications', 'Where each method earns its place']]],
  ['Resources', [['python', 'Python and scikit-learn laboratory', '19 examples with explanations and output'], ['datasets', 'Dataset repository', 'Sources, licences and downloads'], ['practice', 'Assessment centre', 'Questions and numerical exercises'], ['about', 'About and references', 'Student, AI use, sources and GitHub']]]
];
function drawMenu() { menu.innerHTML = `<div class="places">${SECTIONS.map(([g, list]) => `<section><h2>${g}</h2><ul>${list.map(([id, n]) => `<li><a href="#${id}">${esc(n)}</a></li>`).join('')}</ul></section>`).join('')}</div>` + CHAPTERS.map((c, i) => `<section style="--c:${c.color}"><h2>${esc(c.name)}</h2><ul>${TOPICS.filter(t => t.ch === i).map(t => { const a = (answered[t.id] || []).filter(v => v === true).length; return `<li><a href="#${t.id}">${esc(t.title)}</a>${a ? `<small>${a} of 5 correct</small>` : ''}</li>`; }).join('')}</ul></section>`).join(''); }
const setMenu = on => { menu.hidden = !on; menuBtn.setAttribute('aria-expanded', on); menuBtn.textContent = on ? 'Close' : 'Menu'; document.documentElement.classList.toggle('locked', on); if (on) { $('a', menu)?.focus({ preventScroll: true }); } };
menuBtn.onclick = () => setMenu(menu.hidden); addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
let origin = null; document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { origin = [e.clientX || innerWidth / 2, e.clientY || innerHeight / 2]; if (a.getAttribute('href') === location.hash) { setMenu(false); scrollTo(0, 0); } } });
Object.assign(UI, { makeBench, runLab, defaults, compareTable, question, seedOf, NICK });
const iris = $('#iris');
function route() {
  const id = location.hash.slice(1) || 'home', t = TOPICS.find(x => x.id === id), make = () => {
    leave.forEach(f => f()); leave = []; const v = t ? topicPage(t) : id === 'project' ? PROJECT.page() : id === 'practice' ? practicePage() : window.PAGES[id] ? PAGES[id]() : homePage();
    $('#view').replaceChildren(v.page); document.title = v.title === 'Machine Learning' ? 'Machine Learning, MATH 461' : v.title + ', Machine Learning'; document.body.dataset.page = t ? 'topic' : v.title === 'Machine Learning' ? 'home' : id; document.body.style.setProperty('--page', v.color); $$('.bar a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + id)); scrollTo(0, 0); v.ready(); return v;
  };
  setMenu(false); const o = origin; origin = null; if (!o || calm.matches || !iris.animate) { make(); if (o) $('#view').focus({ preventScroll: true }); return; }
  iris.style.background = t ? CHAPTERS[t.ch].color : id === 'home' || id === 'project' ? '#FF5B45' : '#FFFFFF'; iris.hidden = false; const at = `at ${o[0]}px ${o[1]}px`;
  iris.animate([{ clipPath: `circle(0 ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px ${at})` }], { duration: 420, easing: 'cubic-bezier(.6,0,.3,1)' }).finished.then(() => { make(); $('#view').focus({ preventScroll: true }); return iris.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 }).finished; }).finally(() => { iris.hidden = true; });
}
addEventListener('hashchange', route); drawMenu(); addEventListener('load', () => document.fonts.ready.then(route));
})();
