/* ============================================================================
   LABS.JS : the 19 live experiments.
   Every lab has the same parts:
     params        the controls
     init(p)       the starting state
     step(s, p)    one step of the algorithm; returns false when it has finished
     draw(v, s, p) the picture for the 649 points (v is a Picture, see scene.js)
     eq(s, p)      the live equation with the current numbers (LaTeX)
     stats(s, p)   the readouts          say(s, p)  one sentence on what just happened
   ========================================================================== */
(function (root) {
'use strict';
const ML = root.ML, { N, INK, WHITE, mix } = root.SCENE, { mean, sd, dot, sigmoid } = ML;
const S = root.STUDENTS;                                        // the 649 checked rows
const Y = S.map(r => +(r.G3 < 10)), SPLIT = ML.stratifiedSplit(Y, .2, 461), TR = SPLIT.train, TE = SPLIT.test;
const HOT = '#FF5B45', SUN = '#FFC629', MINT = '#2FD69A', SKY = '#56C2FF', GROUPS = [WHITE, INK, SUN, MINT, HOT, SKY];
const FEATURE = {                                              // name, axis range
  G1: ['First period grade', 0, 20], G2: ['Second period grade', 0, 20], G3: ['Final grade', 0, 20], absences: ['Absences', 0, 32], studytime: ['Study time', .5, 4.5],
  failures: ['Past failures', -.5, 3.5], age: ['Age', 14.5, 22.5], goout: ['Going out', .5, 5.5], freetime: ['Free time', .5, 5.5], Medu: ["Mother's education", -.5, 4.5], Fedu: ["Father's education", -.5, 4.5], traveltime: ['Travel time', .5, 4.5], health: ['Health', .5, 5.5]
};
const pos = (v, k) => -1 + 2 * (v - FEATURE[k][1]) / (FEATURE[k][2] - FEATURE[k][1]), unpos = (x, k) => FEATURE[k][1] + (x + 1) / 2 * (FEATURE[k][2] - FEATURE[k][1]);
const jitter = (i, s) => ((i * .754877 + s * .569840 + .31 * s) % 1) - .5;      // grades are whole numbers, so spread ties a little (display only)
const at = (i, k, s = 0) => pos(S[i][k], k) + jitter(i, s + 1) * 1.5 / (FEATURE[k][2] - FEATURE[k][1]);
const n = (v, d = 2) => !Number.isFinite(v) ? '\\text{none}' : (Math.abs(v) >= 1e5 ? v.toExponential(1).replace(/e\+?(-?\d+)/, '\\times10^{$1}') : v.toFixed(d)).replace(/^-(0(\.0+)?)$/, '$1');
const sg = (v, d = 2) => (v < 0 ? '-' : '+') + n(Math.abs(v), d), pct = v => (100 * v).toFixed(1) + '%', T = s => `\\text{${s}}`;
const colour = i => (Y[i] ? INK : WHITE);
const CLASSES = [[WHITE, 'Passed'], [INK, 'At risk (final grade below 10)']];
const power = v => String(+(10 ** v).toPrecision(2));                 // a slider that moves in powers of ten
const opt = (id, label, options, value) => ({ id, label, options, value: value ?? options[0] }), range = (id, label, min, max, step, value, fmt) => ({ id, label, min, max, step, value, fmt });
const memo = f => { const c = new Map(); return (...a) => { const k = JSON.stringify(a); if (!c.has(k)) { if (c.size > 60) c.clear(); c.set(k, f(...a)); } return c.get(k); }; };

/* standardise two or three student columns with the training mean and standard deviation */
const scaler = memo((...ks) => { const m = ks.map(k => mean(TR.map(i => S[i][k]))), s = ks.map(k => sd(TR.map(i => S[i][k]))); return { m, s }; });
const std = (i, ks) => { const c = scaler(...ks); return ks.map((k, j) => (S[i][k] - c.m[j]) / c.s[j]); };
const stdXY = (x, y, ks) => { const c = scaler(...ks); return [(unpos(x, ks[0]) - c.m[0]) / c.s[0], (unpos(y, ks[1]) - c.m[1]) / c.s[1]]; };
const scoreOn = (ids, ks, prob, t = .5) => ML.rates(ML.confusion(ids.map(i => Y[i]), ids.map(i => prob(std(i, ks))), t));

function contour(f, level, z, res = 44) {                      // marching squares: where does f(x,y) cross the level?
  const G = [], out = []; for (let i = 0; i <= res; i++) { G[i] = []; for (let j = 0; j <= res; j++) G[i][j] = f(-1 + 2 * i / res, -1 + 2 * j / res) - level; }
  const P = (i, j) => [-1 + 2 * i / res, -1 + 2 * j / res], cut = (a, b, va, vb) => { const t = va / (va - vb); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), z]; };
  for (let i = 0; i < res; i++) for (let j = 0; j < res; j++) { const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hit = []; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], va = G[a[0]][a[1]], vb = G[b[0]][b[1]]; if ((va > 0) !== (vb > 0)) hit.push(cut(P(...a), P(...b), va, vb)); } for (let k = 0; k + 1 < hit.length; k += 2) out.push([hit[k], hit[k + 1]]); }
  return out;
}
/* the shared stage for classifiers: two features on the floor, class or probability as height */
function classStage(v, ks, prob, { level = .5, surface = true, skip = null, n: res = 34, zname = 'Chance of being at risk' } = {}) {
  const top = v.flat ? 1.1 : null; S.forEach((r, i) => { if (!skip || !skip(i)) v.point(i, at(i, ks[0]), at(i, ks[1], 1), top ?? (Y[i] ? 1 : -1) + jitter(i, 3) * .08, colour(i), { s: .9 }); });
  if (surface) { const f = (x, y) => prob(stdXY(x, y, ks)); v.surf((x, y) => -1 + 2 * Math.max(0, Math.min(1, f(x, y))), z => mix(WHITE, INK, .06 + .84 * (z + 1) / 2), { n: res, alpha: .8 }); if (level !== null) for (const [a, b] of contour(f, level, v.flat ? 1.05 : -1 + 2 * level + .015)) v.line(a, b, HOT, true); }
  v.axes(FEATURE[ks[0]][0], FEATURE[ks[1]][0], v.flat ? '' : zname);
}
const wall = i => [-1 + 2 * (i % 33) / 32, 1.25, 1 - 2 * Math.floor(i / 33) / 19];   // a sheet of students waiting at the back

const LABS = {};

/* ---------------- 1. Introduction ---------------- */
LABS.intro = {
  flat: 'front', legend: CLASSES, params: [opt('task', 'What should it learn?', ['Classification', 'Regression', 'Clustering']), range('n', 'Examples it may see', 10, 480, 10, 200)],
  init: () => ({ n: 10, order: ML.shuffle(S.map((_, i) => i), ML.rng(5)) }),
  step(s, p) { s.n = Math.min(p.n, s.n + 10); return s.n < p.n; },
  fit: memo((task, ids, rest) => {
    if (task === 'Classification') { let b = { e: 1e9 }; for (let t = 1.5; t < 19; t++) { const e = ids.filter(i => +(S[i].G1 < t) !== Y[i]).length; if (e < b.e) b = { e, t }; } return { t: b.t, test: mean(rest.map(i => +(+(S[i].G1 < b.t) === Y[i]))) }; }
    if (task === 'Regression') { const w = ML.leastSquares(ids.map(i => [S[i].G1]), ids.map(i => S[i].G3), 1e-6); return { w, test: mean(rest.map(i => Math.abs(w[0] + w[1] * S[i].G1 - S[i].G3))) }; }
    const X = ids.map(i => std(i, ['G1', 'absences', 'G3'])); return ML.kmeans(X, 2, { seed: 3 });
  }),
  model(s, p) { return this.fit(p.task, s.order.slice(0, s.n), s.order.slice(500)); },
  draw(v, s, p) {
    const m = this.model(s, p), seen = new Set(s.order.slice(0, s.n));
    S.forEach((r, i) => { const c = p.task === 'Clustering' ? (seen.has(i) ? GROUPS[2 + ML.nearestCentre(std(i, ['G1', 'absences', 'G3']), m.C)[0]] : WHITE) : colour(i); v.point(i, at(i, 'G1'), at(i, 'absences', 1), at(i, 'G3', 2), c, { s: seen.has(i) ? 1.15 : .42 }); });
    if (p.task === 'Classification') v.surf((x, y) => [pos(m.t, 'G1'), x, y], () => HOT, { n: 8, alpha: .55 });
    if (p.task === 'Regression') v.surf(x => pos(m.w[0] + m.w[1] * unpos(x, 'G1'), 'G3'), () => HOT, { n: 10, alpha: .55 });
    if (p.task === 'Clustering') m.C.forEach((c, j) => { const k = scaler('G1', 'absences', 'G3'); v.mark(['G1', 'absences', 'G3'].map((f, q) => pos(c[q] * k.s[q] + k.m[q], f)), GROUPS[2 + j], 'Group ' + (j + 1), { s: 4 }); });
    v.axes('First period grade', 'Absences', 'Final grade');
  },
  eq(s, p) { const m = this.model(s, p); return p.task === 'Classification' ? `\\hat y=\\begin{cases}1\\ (${T('at risk')})&G_1<${m.t}\\\\0&${T('otherwise')}\\end{cases}` : p.task === 'Regression' ? `\\hat G_3=${n(m.w[0])}${sg(m.w[1])}\\,G_1` : `J=\\sum_i\\lVert x_i-\\mu_{c(i)}\\rVert^2=${n(m.J, 0)}`; },
  stats(s, p) { const m = this.model(s, p); return [['Examples seen', s.n], p.task === 'Classification' ? ['Correct on 149 unseen students', pct(m.test)] : p.task === 'Regression' ? ['Average error on 149 unseen students', m.test.toFixed(2) + ' marks'] : ['Group sizes', [0, 1].map(j => m.lab.filter(c => c === j).length).join(' and ')]]; },
  say(s, p) { return { Classification: 'It learned one cut-off on the first period grade. Large dots are the students it has seen.', Regression: 'It learned a sloping sheet that turns a first period grade into a predicted final grade.', Clustering: 'No labels here. It split the students it saw into two groups that sit close together.' }[p.task]; }
};

/* ---------------- 2. Mathematical foundations ---------------- */
const K3 = ['G1', 'studytime', 'absences'];
LABS.math = {
  flat: 'front', legend: [[INK, 'Inside the distance ball'], [WHITE, 'Outside']], params: [range('p', 'Distance power p', 1, 6, .5, 2), range('g', 'First period grade', 0, 20, 1, 10), range('t', 'Study time (1 to 4)', 1, 4, 1, 2), range('a', 'Absences', 0, 32, 1, 4)],
  init: () => ({ r: .25 }), step(s) { s.r = +(s.r + .125).toFixed(3); return s.r < 2.5; },
  calc: memo((p, g, t, a) => { const c = scaler(...K3), q = [g, t, a].map((v, j) => (v - c.m[j]) / c.s[j]), d = S.map((_, i) => ML.distance(std(i, K3), q, p)); return { c, q, d, near: d.indexOf(Math.min(...d.filter(v => v > 1e-9))) }; }),
  draw(v, s, p) {
    const { c, d, near } = this.calc(p.p, p.g, p.t, p.a), q = [pos(p.g, 'G1'), pos(p.t, 'studytime'), pos(p.a, 'absences')];
    S.forEach((_, i) => v.point(i, at(i, 'G1'), at(i, 'studytime', 1), at(i, 'absences', 2), d[i] <= s.r ? INK : WHITE, { s: d[i] <= s.r ? 1.15 : .75 }));
    v.surf((u, w) => { const a = Math.PI * u, b = Math.PI / 2 * w, e = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)], k = s.r / ML.distance(e, [0, 0, 0], p.p); return e.map((x, j) => q[j] + x * k * c.s[j] * 2 / (FEATURE[K3[j]][2] - FEATURE[K3[j]][1])); }, () => HOT, { n: 26, alpha: .42 });
    v.mark(q, HOT, 'You', { s: 3 }); v.line(q, near, HOT, true); v.axes('First period grade', 'Study time', 'Absences');
  },
  eq(s, p) { const { q, d, near } = this.calc(p.p, p.g, p.t, p.a), z = std(near, K3), df = z.map((v, j) => Math.abs(v - q[j])); return `d=\\Big(${df.map(v => `${n(v)}^{${p.p}}`).join('+')}\\Big)^{1/${p.p}}=${n(d[near])}`; },
  stats(s, p) { const { d, near } = this.calc(p.p, p.g, p.t, p.a), k = d.map((v, i) => i).filter(i => d[i] <= s.r); return [['Ball radius', s.r.toFixed(2)], ['Students inside', k.length], ['Share at risk inside', k.length ? pct(mean(k.map(i => Y[i]))) : 'none yet'], ['Nearest different student', '#' + (near + 1)]]; },
  say(s, p) { return p.p === 1 ? 'With p = 1 the ball is a diamond: distance is the sum of the separate gaps.' : p.p === 2 ? 'With p = 2 the ball is round: ordinary straight-line distance.' : p.p > 3 ? 'As p grows the ball turns into a box: only the largest gap still matters.' : 'Between the diamond and the box, large gaps count for more than small ones.'; }
};

/* ---------------- 3. Data representation ---------------- */
const PICK = ['First period grade', 'Second period grade', 'Final grade', 'Absences', 'Study time', 'Past failures', 'Age', 'Going out'], keyOf = name => Object.keys(FEATURE).find(k => FEATURE[k][0] === name);
LABS.data = {
  flat: 'front', legend: CLASSES, params: [opt('x', 'Left to right', PICK, 'First period grade'), opt('y', 'Front to back', PICK, 'Study time'), opt('z', 'Bottom to top', PICK, 'Absences')],
  init: () => ({ n: 24 }), step(s) { s.n = Math.min(N, s.n + 25); return s.n < N; },
  draw(v, s, p) { const k = [p.x, p.y, p.z].map(keyOf); S.forEach((_, i) => i < s.n ? v.point(i, at(i, k[0]), at(i, k[1], 1), at(i, k[2], 2), colour(i)) : v.point(i, ...wall(i), colour(i), { s: .6 })); v.mark([at(s.n - 1, k[0]), at(s.n - 1, k[1], 1), at(s.n - 1, k[2], 2)], HOT, 'Row ' + s.n, { s: 2.2 }); v.axes(p.x, p.y, p.z); },
  eq(s, p) { const r = S[s.n - 1]; return `x_{${s.n}}=\\begin{bmatrix}${[p.x, p.y, p.z].map(k => r[keyOf(k)]).join('\\\\')}\\end{bmatrix}\\in\\mathbb R^3,\\qquad y_{${s.n}}=${Y[s.n - 1]}`; },
  stats(s, p) { const a = k => S.slice(0, s.n).map(r => r[keyOf(k)]); return [['Rows placed', `${s.n} of 649`], ['Matrix shape', `${s.n} × 3`], ['Correlation, left-right with bottom-top', ML.corr(a(p.x), a(p.z)).toFixed(2)]]; },
  say: (s, p) => s.n < N ? `Row ${s.n} of the table just became a point. Its three numbers are its three coordinates.` : 'Every row is now a point. Change an axis and the same students rearrange.'
};

/* ---------------- 4. scikit-learn workflow ---------------- */
const PK = ['G1', 'absences'];
LABS.pipeline = {
  flat: 'top', legend: CLASSES, params: [range('test', 'Share held out for testing', .1, .5, .05, .2, pct), range('k', 'Neighbours k', 1, 41, 2, 15), opt('scale', 'Scaler', ['StandardScaler', 'MinMaxScaler', 'No scaling'])],
  init: () => ({ stage: 0 }), step(s) { s.stage = Math.min(5, s.stage + 1); return s.stage < 5; }, slow: true,
  run: memo((test, k, scale) => {
    const { train, test: te } = ML.stratifiedSplit(Y, test, 461), col = PK.map(f => train.map(i => S[i][f])), c = col.map(v => scale === 'StandardScaler' ? [mean(v), sd(v)] : scale === 'MinMaxScaler' ? [Math.min(...v), Math.max(...v) - Math.min(...v)] : [0, 1]);
    const tf = r => PK.map((f, j) => (r[f] - c[j][0]) / c[j][1]), m = ML.knn(train.map(i => tf(S[i])), train.map(i => Y[i]), { k }), p = te.map(i => m.prob(tf(S[i])));
    return { train, te, isTest: new Set(te), c, tf, m, pred: new Map(te.map((i, j) => [i, +(p[j] >= .5)])), r: ML.rates(ML.confusion(te.map(i => Y[i]), p, .5)) };
  }),
  place(p, r, x) { return p.scale === 'StandardScaler' ? x.map((v, j) => v / 2.6 - (j ? .45 : 0)) : p.scale === 'MinMaxScaler' ? x.map(v => v * 1.8 - .9) : x.map(v => v / 16 - 1); },
  draw(v, s, p) {
    const r = this.run(p.test, p.k, p.scale);
    S.forEach((row, i) => { const j = [jitter(i, 1) * .07, jitter(i, 2) * .05], raw = [row.G1 / 16 - 1, row.absences / 16 - 1], q = s.stage >= 3 ? this.place(p, r, r.tf(row)) : raw, t = r.isTest.has(i), wrong = t && s.stage >= 4 && r.pred.get(i) !== Y[i];
      v.point(i, q[0] + j[0], q[1] + j[1], v.flat ? (t ? 1 : .9) : t && s.stage >= 1 ? .75 : -.75, s.stage >= 4 && t ? (r.pred.get(i) ? INK : WHITE) : colour(i), { s: t && s.stage >= 1 ? 1.2 : .8, rim: wrong ? HOT : undefined }); });
    if (s.stage >= 1 && !v.flat) { v.label([-1.1, -1, .9], 'Test set'); v.label([-1.1, -1, -.6], 'Training set'); }
    if (s.stage === 2) { const m = r.c.map(c => (p.scale === 'StandardScaler' ? c[0] : c[0]) / 16 - 1); v.mark([m[0], m[1], -.5], HOT, p.scale === 'StandardScaler' ? 'Training mean' : 'Scaler start', { s: 4 }); }
    v.axes(s.stage >= 3 ? 'Grade, after scaling' : 'First period grade', s.stage >= 3 ? 'Absences, after scaling' : 'Absences', '');
  },
  eq(s, p) { const r = this.run(p.test, p.k, p.scale), [a, b] = r.c; return [`X\\in\\mathbb R^{649\\times2}`, `649=${r.train.length}\\ (${T('train')})+${r.te.length}\\ (${T('test')})`, p.scale === 'StandardScaler' ? `\\mu_{${T('train')}}=(${n(a[0])},${n(b[0])}),\\ \\sigma_{${T('train')}}=(${n(a[1])},${n(b[1])})` : p.scale === 'MinMaxScaler' ? `\\min=(${a[0]},${b[0]}),\\ ${T('range')}=(${a[1]},${b[1]})` : `x'=x`, p.scale === 'StandardScaler' ? `x'=\\frac{x-\\mu_{${T('train')}}}{\\sigma_{${T('train')}}}` : p.scale === 'MinMaxScaler' ? `x'=\\frac{x-\\min}{${T('range')}}` : `x'=x`, `\\hat y=\\mathbf 1\\Big[\\tfrac1{${p.k}}\\textstyle\\sum_{i\\in N_{${p.k}}(x')}y_i\\ge0.5\\Big]`, `${T('accuracy')}=${pct(r.r.accuracy).replace('%', '\\%')},\\quad${T('recall')}=${pct(r.r.recall).replace('%', '\\%')}`][s.stage]; },
  stats(s, p) { const r = this.run(p.test, p.k, p.scale); return [['Stage', ['Raw table', 'train_test_split', 'scaler.fit', 'scaler.transform', 'model.predict', 'score'][s.stage]], ['Training students', s.stage ? r.train.length : 'not split yet'], ['Test accuracy', s.stage >= 5 ? pct(r.r.accuracy) : 'not scored yet'], ['At-risk students found', s.stage >= 5 ? pct(r.r.recall) : 'not scored yet']]; },
  say: s => ['All 649 students in their original units.', 'The test students float up and out of reach until the end.', 'The scaler learns its numbers from the lower layer only.', 'The same training numbers now rescale both layers.', 'Each test student takes the majority colour of the nearest training students. A red ring marks a mistake.', 'Now, and only now, we look at the test score.'][s.stage]
};

/* ---------------- 5. Data acquisition ---------------- */
LABS.scrape = {
  flat: 'front', legend: [...CLASSES, [HOT, 'Rejected by the checks']], note: 'The records are real. The web page and its broken cells are simulated, and nothing is sent over the network.', params: [range('rows', 'Records per page', 10, 100, 10, 50), range('delay', 'Wait between requests', .5, 5, .5, 2, v => v + ' s'), range('bad', 'Broken cells on the site', 0, .3, .02, .08, pct)],
  init: p => { const r = ML.rng(12); return { page: 0, bad: S.map(() => r()) }; }, step(s, p) { s.page = Math.min(Math.ceil(N / p.rows), s.page + 1); return s.page < Math.ceil(N / p.rows); },
  draw(v, s, p) { const got = Math.min(N, s.page * p.rows); S.forEach((_, i) => i >= got ? v.point(i, ...wall(i), colour(i), { s: .65 }) : s.bad[i] < p.bad ? v.point(i, -1 + 2 * ((i * .618) % 1), -1.2 + jitter(i, 4) * .1, -1, HOT, { s: .9 }) : v.point(i, at(i, 'G1'), at(i, 'absences', 1), at(i, 'G3', 2), colour(i))); v.axes('First period grade', 'Absences', 'Final grade'); },
  eq: (s, p) => `${T('requests')}=\\left\\lceil\\frac{649}{${p.rows}}\\right\\rceil=${Math.ceil(N / p.rows)},\\qquad ${T('waiting')}=(${Math.ceil(N / p.rows)}-1)\\times${p.delay}=${((Math.ceil(N / p.rows) - 1) * p.delay).toFixed(1)}\\ ${T('s')}`,
  stats(s, p) { const got = Math.min(N, s.page * p.rows), bad = s.bad.slice(0, got).filter(b => b < p.bad).length; return [['Pages fetched', `${s.page} of ${Math.ceil(N / p.rows)}`], ['Valid records', got - bad], ['Rejected', bad], ['Share of final table usable', got ? pct((got - bad) / got) : 'none yet']]; },
  say: (s, p) => s.page ? `Page ${s.page} was parsed. Clean records became points; broken ones fell in front of the box.` : 'The site is waiting at the back. Press Step to fetch the first page.',
  extra(s, p) { const i = Math.max(0, Math.min(N, s.page * p.rows) - 1), r = S[i], b = s.bad[i] < p.bad, g = b ? 'n/a' : r.G1; return { title: 'What the parser sees', html: `<pre>&lt;tr&gt;&lt;td&gt;${i + 1}&lt;/td&gt;&lt;td&gt;${g}&lt;/td&gt;&lt;td&gt;${r.absences}&lt;/td&gt;&lt;td&gt;${r.G3}&lt;/td&gt;&lt;/tr&gt;</pre><p>${b ? `Rejected: first period grade is "n/a", expected a number from 0 to 20.` : `Accepted: {grade: ${r.G1}, absences: ${r.absences}, final: ${r.G3}}`}</p>` }; }
};

/* ---------------- 6. Preprocessing ---------------- */
LABS.prep = {
  flat: 'top', legend: [[WHITE, 'Recorded value'], [HOT, 'Missing, then filled in']], note: 'The students are real. The gaps are made on purpose, so we can check the filled-in values against the truth.', params: [range('miss', 'Absence records removed', 0, .6, .05, .25, pct), opt('fill', 'Fill gaps with', ['Mean', 'Median', 'Drop the row']), opt('scale', 'Then scale', ['Standardise', 'Min-max', 'Leave as is'])],
  init: () => { const r = ML.rng(31); return { stage: 0, u: S.map(() => r()) }; }, step(s) { s.stage = Math.min(2, s.stage + 1); return s.stage < 2; }, slow: true,
  calc: memo((u, miss, fill, scale) => {
    const gap = u.map(v => v < miss), have = S.filter((_, i) => !gap[i]).map(r => r.absences), f = fill === 'Median' ? ML.quantile(have, .5) : mean(have), rows = S.map((r, i) => fill === 'Drop the row' && gap[i] ? null : [r.G1, gap[i] ? f : r.absences]), ok = rows.filter(Boolean);
    const c = [0, 1].map(j => { const v = ok.map(r => r[j]); return { m: mean(v), s: sd(v) || 1, lo: Math.min(...v), w: Math.max(...v) - Math.min(...v) || 1 }; });
    const tf = r => r.map((v, j) => scale === 'Standardise' ? (v - c[j].m) / c[j].s : scale === 'Min-max' ? (v - c[j].lo) / c[j].w : v);
    const sample = ok.slice(0, 200), nn = X => X.map((a, i) => { let b = -1, d = 1e9; X.forEach((z, j) => { if (i !== j) { const e = (a[0] - z[0]) ** 2 + (a[1] - z[1]) ** 2; if (e > 1e-9 && e < d - 1e-12) { d = e; b = j; } } }); return [b, d]; });
    const A = sample, B = sample.map(tf), na = nn(A), nb = nn(B), changed = mean(A.map((a, i) => { const j = nb[i][0]; return +((a[0] - A[j][0]) ** 2 + (a[1] - A[j][1]) ** 2 > na[i][1] + 1e-9); }));
    const G = S.map((_, i) => i).filter(i => gap[i]); return { gap, f, rows, c, tf, ok, changed, rmse: G.length ? Math.sqrt(mean(G.map(i => (S[i].absences - f) ** 2))) : 0, sd0: sd(S.map(r => r.absences)), sd1: c[1].s };
  }),
  get(s, p) { return this.calc(s.u, p.miss, p.fill, p.scale); },
  draw(v, s, p) {
    const m = this.get(s, p); S.forEach((r, i) => { const g = m.gap[i], j = [jitter(i, 1) * .07, jitter(i, 2) * .05]; let q = [r.G1 / 16 - 1, r.absences / 16 - 1], z = -.8 + jitter(i, 5) * .1;
      if (g && s.stage === 0) { q[1] = -1.3; } if (s.stage >= 1) { if (!m.rows[i]) { v.point(i, q[0], -1.3, -1, HOT, { s: .3 }); return; } q = [m.rows[i][0] / 16 - 1, m.rows[i][1] / 16 - 1]; }
      if (s.stage === 2 && p.scale !== 'Leave as is') { const t = m.tf(m.rows[i]); q = p.scale === 'Min-max' ? [t[0] * 1.8 - .9, t[1] * 1.8 - .9] : [t[0] / 2.8, t[1] / 2.8 - .4]; }
      v.point(i, q[0] + j[0], q[1] + j[1], g ? z + .9 : z, g ? HOT : WHITE, { s: g ? 1.1 : .9 }); });
    v.axes(s.stage === 2 && p.scale !== 'Leave as is' ? 'Grade, scaled' : 'First period grade', s.stage === 2 && p.scale !== 'Leave as is' ? 'Absences, scaled' : 'Absences', '');
  },
  eq(s, p) { const m = this.get(s, p), c = m.c[1]; return s.stage < 2 ? (p.fill === 'Drop the row' ? `n=649-${m.gap.filter(Boolean).length}=${m.ok.length}` : `\\hat x=${T(p.fill.toLowerCase())}(x_{${T('recorded')}})=${n(m.f)}`) : p.scale === 'Standardise' ? `z=\\frac{x-\\mu}{\\sigma}=\\frac{10-${n(c.m)}}{${n(c.s)}}=${n((10 - c.m) / c.s)}\\quad(${T('10 absences')})` : p.scale === 'Min-max' ? `x'=\\frac{x-${n(c.lo, 0)}}{${n(c.w, 0)}}=${n((10 - c.lo) / c.w)}\\quad(${T('10 absences')})` : `x'=x`; },
  stats(s, p) { const m = this.get(s, p), G = m.gap.filter(Boolean).length; return [['Missing values', G], ['Typical error of a filled value', p.fill === 'Drop the row' ? 'rows removed' : s.stage ? m.rmse.toFixed(2) + ' absences' : 'not filled yet'], ['Spread of absences', `${m.sd0.toFixed(2)} → ${s.stage ? m.sd1.toFixed(2) : '?'}`], ['Nearest neighbour changed by scaling', s.stage === 2 ? pct(m.changed) : 'not scaled yet']]; },
  say: (s, p) => ['The red students have no absence record, so they cannot be placed. They wait outside the box.', p.fill === 'Drop the row' ? 'Rows with gaps are gone. The data are clean but smaller.' : 'Every gap got the same value. Look at the red line: real students are never that tidy.', p.scale === 'Leave as is' ? 'Without scaling, the feature with the largest numbers dominates every distance.' : 'Both features now use comparable units, so both can influence a distance.'][s.stage]
};

/* ---------------- 7. Feature engineering ---------------- */
LABS.features = {
  flat: 'top', legend: [[WHITE, 'Class 0'], [INK, 'Class 1']], synthetic: true, note: 'Synthetic data: two rings, generated to show one idea clearly.', params: [opt('lift', 'Features given to the model', ['x₁ and x₂ only', 'x₁, x₂ and x₁² + x₂²']), range('noise', 'Noise', 0, .6, .05, .2)],
  make: memo((noise, seed) => { const r = ML.rng(seed); return S.map((_, i) => { const c = i % 2, a = 2 * Math.PI * r(), R = (c ? .85 : .38) + noise * .28 * ML.gauss(r); return { x: [R * Math.cos(a), R * Math.sin(a)], c }; }); }),
  phi: (x, p) => p.lift.length > 14 ? [1, ...x, x[0] ** 2 + x[1] ** 2] : [1, ...x],
  init(p) { return { w: Array(p.lift.length > 14 ? 4 : 3).fill(0), t: 0 }; },
  step(s, p) { const D = this.make(p.noise, 4); for (let q = 0; q < 10; q++) { const g = s.w.map(() => 0); for (const d of D) { const f = this.phi(d.x, p), e = sigmoid(dot(s.w, f)) - d.c; f.forEach((v, j) => { g[j] += e * v / N; }); } s.w = s.w.map((v, j) => v - 4 * g[j]); s.t++; } return s.t < 400; },
  acc(s, p, seed) { return mean(this.make(p.noise, seed).map(d => +(+(dot(s.w, this.phi(d.x, p)) > 0) === d.c))); },
  draw(v, s, p) {
    const L = p.lift.length > 14, D = this.make(p.noise, 4), h = x => L ? -1 + 1.9 * Math.min(1.1, x[0] ** 2 + x[1] ** 2) : -.6; D.forEach((d, i) => v.point(i, d.x[0], d.x[1], v.flat ? 1 : h(d.x), d.c ? INK : WHITE));
    if (s.t) { if (L && Math.abs(s.w[3]) > .05) v.surf((x, y) => -1 + 1.9 * Math.max(0, Math.min(1.12, -(s.w[0] + s.w[1] * x + s.w[2] * y) / s.w[3])), () => HOT, { n: 12, alpha: .6 }); const f = (x, y) => dot(s.w, this.phi([x, y], p)); for (const [a, b] of contour(f, 0, v.flat ? .95 : -1.02)) v.line(a, b, HOT, true); }
    v.axes('x₁', 'x₂', L && !v.flat ? 'x₁² + x₂²' : '');
  },
  eq: (s, p) => `z=${n(s.w[0])}${sg(s.w[1])}\\,x_1${sg(s.w[2])}\\,x_2${s.w.length > 3 ? sg(s.w[3]) + '\\,(x_1^2+x_2^2)' : ''}`,
  stats(s, p) { return [['Training steps', s.t], ['Training accuracy', pct(this.acc(s, p, 4))], ['Accuracy on fresh data', pct(this.acc(s, p, 77))]]; },
  say: (s, p) => p.lift.length > 14 ? (s.t ? 'In the lifted space a flat sheet separates the rings. Seen from above, that sheet is a circle.' : 'The outer ring has risen, because its points are further from the centre.') : 'One straight line cannot separate a ring from the ring around it, however long it trains.'
};

/* ---------------- 8. Training and validation ---------------- */
LABS.validation = {
  flat: 'front', legend: [[HOT, 'Held out in this fold'], [WHITE, 'The other students']], params: [range('degree', 'Polynomial degree', 1, 12, 1, 3), range('n', 'Students used for training', 15, 100, 5, 30), range('lam', 'Ridge penalty λ', -6, 1, .5, -6, power)],
  basis: (g, d) => { const x = g / 10 - 1, b = [x]; let a = 1; for (let j = 1; j < d; j++) { const c = 2 * x * b[j - 1] - a; a = b[j - 1]; b.push(c); } return b; },   // Chebyshev polynomials: same curves, stable arithmetic
  init: () => ({ fold: 0 }), step(s) { s.fold = Math.min(5, s.fold + 1); return s.fold < 5; }, slow: true,
  run: memo(function (d, n, lam) {
    const ids = ML.shuffle(TR, ML.rng(8)).slice(0, n), rest = S.map((_, i) => i).filter(i => !ids.includes(i)), L = 10 ** lam, B = LABS.validation.basis;
    const fit = I => ML.leastSquares(I.map(i => B(S[i].G1, d)), I.map(i => S[i].G3), L), pr = (w, g) => w[0] + B(g, d).reduce((a, v, j) => a + v * w[j + 1], 0), mse = (w, I) => mean(I.map(i => (pr(w, S[i].G1) - S[i].G3) ** 2));
    const w = fit(ids), folds = [0, 1, 2, 3, 4].map(f => { const out = ids.filter((_, i) => i % 5 === f), wf = fit(ids.filter((_, i) => i % 5 !== f)); return { out, w: wf, e: mse(wf, out) }; });
    return { ids, folds, pr, w, train: mse(w, ids), cv: mean(folds.map(f => f.e)), unseen: mse(w, rest) };
  }),
  draw(v, s, p) {
    const r = this.run(p.degree, p.n, p.lam), ys = f => -.9 + f * .42; S.forEach((_, i) => v.point(i, at(i, 'G1'), 1.2, at(i, 'G3', 2), WHITE, { s: .4 }));
    r.folds.forEach((f, k) => { f.out.forEach(i => v.point(i, pos(S[i].G1, 'G1'), ys(k), pos(S[i].G3, 'G3'), k < s.fold ? HOT : WHITE, { s: 1.3 })); if (k < s.fold) { const c = []; for (let g = 2; g <= 19; g += .2) c.push([pos(g, 'G1'), ys(k), Math.max(-1.1, Math.min(1.1, pos(r.pr(f.w, g), 'G3')))]); v.path(c, INK, true); f.out.forEach(i => v.line(i, [pos(S[i].G1, 'G1'), ys(k), Math.max(-1.1, Math.min(1.1, pos(r.pr(f.w, S[i].G1), 'G3')))], HOT)); v.label([-1.15, ys(k), -1], 'Fold ' + (k + 1)); } });
    v.axes('First period grade', '', 'Final grade');
  },
  eq(s, p) { const r = this.run(p.degree, p.n, p.lam), e = r.folds.slice(0, s.fold).map(f => n(f.e, 1)); return e.length ? `\\mathrm{CV}=\\tfrac1{${e.length}}(${e.join('+')})=${n(mean(r.folds.slice(0, s.fold).map(f => f.e)))}` : `\\mathrm{CV}=\\frac15\\sum_{f=1}^{5}\\mathrm{MSE}_f`; },
  stats(s, p) { const r = this.run(p.degree, p.n, p.lam); return [['Training error (MSE)', r.train.toFixed(2)], ['Cross-validation error', s.fold === 5 ? r.cv.toFixed(2) : `after 5 folds (${s.fold} done)`], [`Error on the other ${N - p.n} students`, r.unseen.toFixed(2)]]; },
  say: s => s.fold ? `In fold ${s.fold} the curve was fitted without the red students, then judged on them. Red lines are its mistakes.` : 'Five slices, one per fold. Each step hides one slice, fits on the rest and measures the error.',
  chart(s, p) { const d = Array.from({ length: 12 }, (_, i) => i + 1), R = d.map(k => this.run(k, p.n, p.lam)); return { title: 'Error at every degree, for the current settings', x: 'Polynomial degree', y: 'Mean squared error (log scale)', log: true, mark: p.degree, series: [['Training', d, R.map(r => r.train)], ['Cross-validation', d, R.map(r => r.cv)], ['Unseen students', d, R.map(r => r.unseen)]] }; }
};

/* ---------------- 9. k-nearest neighbours ---------------- */
LABS.knn = {
  flat: 'top', legend: CLASSES, params: [range('k', 'Neighbours k', 1, 41, 2, 9), opt('metric', 'Distance', ['Euclidean', 'Manhattan']), range('g', 'First period grade', 0, 20, 1, 8), range('a', 'Absences', 0, 32, 1, 12)],
  init: () => ({ m: 0 }), step(s, p) { s.m = Math.min(p.k, s.m + 1); return s.m < p.k; },
  fit: memo((k, p) => { const m = ML.knn(TR.map(i => std(i, PK)), TR.map(i => Y[i]), { k, p }), G = [], R = 30; for (let i = 0; i <= R; i++) for (let j = 0; j <= R; j++) G.push(m.prob(stdXY(-1 + 2 * i / R, -1 + 2 * j / R, PK))); return { m, G, R, score: scoreOn(TE, PK, m.prob), tr: scoreOn(TR, PK, m.prob) }; }),
  near(p) { const c = scaler(...PK), f = this.fit(p.k, p.metric === 'Euclidean' ? 2 : 1); return f.m.nearest([(p.g - c.m[0]) / c.s[0], (p.a - c.m[1]) / c.s[1]]).map(([d, j]) => ({ d, i: TR[j] })); },
  draw(v, s, p) {
    const f = this.fit(p.k, p.metric === 'Euclidean' ? 2 : 1), near = this.near(p).slice(0, s.m), c = scaler(...PK), prob = z => { const x = (pos(z[0] * c.s[0] + c.m[0], 'G1') + 1) / 2 * f.R, y = (pos(z[1] * c.s[1] + c.m[1], 'absences') + 1) / 2 * f.R, i = Math.max(0, Math.min(f.R - 1, Math.floor(x))), j = Math.max(0, Math.min(f.R - 1, Math.floor(y))), a = x - i, b = y - j, q = (u, w) => f.G[u * (f.R + 1) + w]; return (1 - a) * (1 - b) * q(i, j) + a * (1 - b) * q(i + 1, j) + (1 - a) * b * q(i, j + 1) + a * b * q(i + 1, j + 1); };
    classStage(v, PK, prob, { n: 30, zname: 'Share of at-risk neighbours' }); const all = this.near(p), h = -1 + 2 * mean(all.map(o => Y[o.i])), q = [pos(p.g, 'G1'), pos(p.a, 'absences'), v.flat ? 1.15 : h]; near.forEach(o => { v.pts[o.i].s = 1.7; v.pts[o.i].rim = HOT; v.line(q, o.i, HOT); }); v.mark(q, HOT, 'New student', { s: 3.4 });
  },
  eq(s, p) { const a = this.near(p).slice(0, s.m), r = a.filter(o => Y[o.i]).length; return s.m ? `\\hat p(x)=\\frac1{${s.m}}\\sum_{i\\in N(x)}y_i=\\frac{${r}}{${s.m}}=${n(r / s.m)}` : `\\hat p(x)=\\frac1k\\sum_{i\\in N_k(x)}y_i`; },
  stats(s, p) { const f = this.fit(p.k, p.metric === 'Euclidean' ? 2 : 1), a = this.near(p), r = mean(a.map(o => Y[o.i])); return [['Verdict', s.m < p.k ? `asking neighbour ${s.m + 1}` : r >= .5 ? 'At risk' : 'Likely to pass'], ['Training accuracy', pct(f.tr.accuracy)], ['Test accuracy', pct(f.score.accuracy)], ['At-risk students found in test', pct(f.score.recall)]]; },
  say: (s, p) => s.m ? `Neighbour ${s.m} of ${p.k} has voted. The height of the sheet is the vote at every possible position.` : 'Press Step to let the nearest student vote, then the next.'
};

/* ---------------- 10. Naive Bayes ---------------- */
const GK = ['G1', 'G2'];
LABS.nb = {
  flat: 'top', legend: CLASSES, params: [range('prior', 'Share at risk before any evidence', .02, .9, .02, .16, pct), range('g', 'First period grade', 0, 20, 1, 9), range('h', 'Second period grade', 0, 20, 1, 10)],
  init: () => ({ m: 0 }), step(s) { s.m = Math.min(3, s.m + 1); return s.m < 3; }, slow: true,
  fit: memo(prior => ML.naiveBayes(TR.map(i => std(i, GK)), TR.map(i => Y[i]), { prior })),
  post(s, p, z) { const m = this.fit(p.prior), l = c => { let v = Math.log(m.cls[c].prior); for (let j = 0; j < Math.min(2, s.m); j++) v -= .5 * (Math.log(2 * Math.PI * m.cls[c].va[j]) + (z[j] - m.cls[c].mu[j]) ** 2 / m.cls[c].va[j]); return v; }; return [l(0), l(1), sigmoid(l(1) - l(0))]; },
  q: p => { const c = scaler(...GK); return [(p.g - c.m[0]) / c.s[0], (p.h - c.m[1]) / c.s[1]]; },
  draw(v, s, p) {
    classStage(v, GK, z => this.post(s, p, z)[2]); const m = this.fit(p.prior), c = scaler(...GK);
    [0, 1].forEach(k => [1, 2].forEach(r => { const L = []; for (let a = 0; a <= 40; a++) { const t = a / 40 * 2 * Math.PI, u = [Math.cos(t), Math.sin(t)].map((e, j) => pos((m.cls[k].mu[j] + r * e * Math.sqrt(m.cls[k].va[j])) * c.s[j] + c.m[j], GK[j])); L.push([Math.max(-1, Math.min(1, u[0])), Math.max(-1, Math.min(1, u[1])), v.flat ? 1.06 : k ? 1.02 : -1.02]); } v.path(L, k ? INK : WHITE, r === 1); }));
    v.mark([pos(p.g, 'G1'), pos(p.h, 'G2'), v.flat ? 1.15 : -1 + 2 * this.post(s, p, this.q(p))[2]], HOT, 'New student', { s: 3.4 });
  },
  eq(s, p) { const [a, b, r] = this.post(s, p, this.q(p)), m = this.fit(p.prior), z = this.q(p), N1 = (c, j) => Math.exp(-((z[j] - m.cls[c].mu[j]) ** 2) / (2 * m.cls[c].va[j])) / Math.sqrt(2 * Math.PI * m.cls[c].va[j]); const fac = c => [n(m.cls[c].prior), ...[0, 1].slice(0, Math.min(2, s.m)).map(j => n(N1(c, j), 3))].join('\\times'); return s.m < 3 ? `${T('risk: ')}${fac(1)}=${n(Math.exp(b), 4)}\\qquad${T('pass: ')}${fac(0)}=${n(Math.exp(a), 4)}` : `P(${T('risk')}\\mid x)=\\frac{${n(Math.exp(b), 4)}}{${n(Math.exp(b), 4)}+${n(Math.exp(a), 4)}}=${n(r)}`; },
  stats(s, p) { const m = this.fit(p.prior), r = scoreOn(TE, GK, m.prob); return [['Chance of being at risk so far', pct(this.post(s, p, this.q(p))[2])], ['Test accuracy', pct(r.accuracy)], ['At-risk students found in test', pct(r.recall)]]; },
  say: s => ['Only the prior so far, so the sheet is flat: everyone has the same chance.', 'Multiplied by the evidence from the first grade. The sheet now bends in one direction.', 'Multiplied by the evidence from the second grade, as if it were new information.', 'Divided by the total, so the two chances add up to 1.'][s.m]
};

/* ---------------- 11. Linear regression ---------------- */
LABS.linear = {
  cam: { az: .75, el: .2 },
  flat: 'front', legend: [[WHITE, 'Students (large: used for training)'], [HOT, 'Residuals (up to 60 shown)']], note: p => (p.noise ? `Simulated noise (standard deviation ${p.noise} marks) is added to the real training grades. ` : '') + 'This lab uses both earlier grades to show the geometry. The early-warning system never uses the second period grade.',
  params: [range('rate', 'Learning rate η', .02, .7, .02, .1), range('n', 'Training students', 10, 519, 1, 519), range('noise', 'Noise added to grades', 0, 6, .5, 0), opt('use', 'Predict from', ['Both earlier grades', 'Study time and absences'])],
  keys: p => p.use === 'Both earlier grades' ? GK : ['studytime', 'absences'],
  order: ML.shuffle(TR, ML.rng(77)), rough: (() => { const r = ML.rng(78); return S.map(() => ML.gauss(r)); })(),
  ids(p) { return this.order.slice(0, p.n); }, goal(i, p) { return S[i].G3 + p.noise * this.rough[i]; },
  init: () => ({ w: [0, 0, 0], t: 0, loss: [] }),
  mse(w, ids, ks, y) { return mean(ids.map(i => { const z = std(i, ks); return (w[0] + w[1] * z[0] + w[2] * z[1] - y(i)) ** 2; })); },
  best: memo((n, noise, ...ks) => { const L = LABS.linear, p = { n, noise }, I = L.ids(p), w = ML.leastSquares(I.map(i => std(i, ks)), I.map(i => L.goal(i, p))); return { train: L.mse(w, I, ks, i => L.goal(i, p)), test: L.mse(w, TE, ks, i => S[i].G3) }; }),
  step(s, p) { const ks = this.keys(p), I = this.ids(p), y = i => this.goal(i, p); if (!s.loss.length) s.loss.push(this.mse(s.w, I, ks, y)); const g = [0, 0, 0]; for (const i of I) { const z = std(i, ks), e = 2 * (s.w[0] + s.w[1] * z[0] + s.w[2] * z[1] - y(i)) / I.length; g[0] += e; g[1] += e * z[0]; g[2] += e * z[1]; } s.w = s.w.map((v, j) => v - p.rate * g[j]); s.t++; const L = this.mse(s.w, I, ks, y); s.loss.push(L); return s.t < 120 && L < 1e6 && Math.hypot(...g) > .01; },
  draw(v, s, p) {
    const ks = this.keys(p), f = z => s.w[0] + s.w[1] * z[0] + s.w[2] * z[1], clip = z => Math.max(-1.12, Math.min(1.12, z)), I = this.ids(p), used = new Set(I), up = i => clip(pos(used.has(i) ? this.goal(i, p) : S[i].G3, 'G3') + jitter(i, 3) * .075); S.forEach((_, i) => v.point(i, at(i, ks[0]), at(i, ks[1], 1), up(i), WHITE, { s: used.has(i) ? .95 : .4 }));
    v.surf((x, y) => clip(pos(f(stdXY(x, y, ks)), 'G3')), () => SKY, { n: 14, alpha: .7 }); I.slice(0, 60).forEach(i => { v.line(i, [at(i, ks[0]), at(i, ks[1], 1), clip(pos(f(std(i, ks)), 'G3'))], HOT); }); v.axes(FEATURE[ks[0]][0], FEATURE[ks[1]][0], 'Final grade');
  },
  eq: s => `\\hat y=${n(s.w[0])}${sg(s.w[1])}\\,z_1${sg(s.w[2])}\\,z_2`,
  stats(s, p) { const ks = this.keys(p), b = this.best(p.n, p.noise, ...ks), te = this.mse(s.w, TE, ks, i => S[i].G3), m = mean(TE.map(i => S[i].G3)), v0 = mean(TE.map(i => (S[i].G3 - m) ** 2)), L = this.mse(s.w, this.ids(p), ks, i => this.goal(i, p)), big = v => v > 1e5 ? v.toExponential(1) : v.toFixed(2); return [['Updates', s.t], ['Training MSE', `${big(L)} (best possible ${b.train.toFixed(2)})`], ['Test MSE', big(te)], ['Test R²', te > 1e4 ? 'diverging' : (1 - te / v0).toFixed(2)]]; },
  say(s) { const L = s.loss; return !s.t ? 'The sheet starts at zero, so every prediction is far too low.' : L.length > 2 && L.at(-1) > L.at(-2) * 1.001 ? 'The loss is rising. Each step overshoots the bottom by more than the last one.' : 'Each update tilts and lifts the sheet to shorten the red residuals.'; },
  chart: s => ({ title: 'Training loss after each update', x: 'Update', y: 'Mean squared error (log scale)', log: true, series: [['Training', s.loss.map((_, i) => i), s.loss]] })
};

/* ---------------- 12. Logistic regression ---------------- */
LABS.logistic = {
  flat: 'top', legend: CLASSES, params: [range('rate', 'Learning rate η', .1, 4, .1, 1), range('t', 'Decision threshold', .05, .95, .05, .5), range('weight', 'Weight on at-risk students', 1, 10, 1, 1, v => v + '×'), range('b', 'Intercept w₀, by hand', -6, 6, .25, 0), range('w1', 'Grade coefficient w₁', -6, 6, .25, 0), range('w2', 'Absence coefficient w₂', -6, 6, .25, 0)].map(d => ['b', 'w1', 'w2'].includes(d.id) ? { ...d, fresh: true } : d),
  init: p => ({ w: [p.b, p.w1, p.w2], t: 0, loss: [] }),
  step(s, p) { for (let q = 0; q < 4; q++) { const g = [0, 0, 0]; let L = 0, W = 0; for (const i of TR) { const z = std(i, PK), a = Y[i] ? p.weight : 1, pr = sigmoid(s.w[0] + s.w[1] * z[0] + s.w[2] * z[1]), e = a * (pr - Y[i]); W += a; L -= a * Math.log(Math.max(1e-12, Y[i] ? pr : 1 - pr)); g[0] += e; g[1] += e * z[0]; g[2] += e * z[1]; } if (!(s.t % 4)) s.loss.push(L / W); s.g = g.map(v => v / W); s.w = s.w.map((v, j) => v - p.rate * s.g[j]); s.t++; } return s.t < 240 && Math.hypot(...s.g) > 1e-3; },
  lossNow(s, p) { const f = this.prob(s); let L = 0, W = 0; for (const i of TR) { const a = Y[i] ? p.weight : 1, pr = f(std(i, PK)); W += a; L -= a * Math.log(Math.max(1e-12, Y[i] ? pr : 1 - pr)); } return L / W; },
  prob: s => z => sigmoid(s.w[0] + s.w[1] * z[0] + s.w[2] * z[1]),
  draw(v, s, p) { classStage(v, PK, this.prob(s), { level: s.t || s.w.some(Boolean) ? p.t : null }); },
  eq: s => `\\hat p=\\sigma(${n(s.w[0])}${sg(s.w[1])}\\,z_1${sg(s.w[2])}\\,z_2),\\quad ${T('e.g. 5 marks and 10 absences: ')}${n(LABS.logistic.prob(s)([5, 10].map((v, j) => (v - scaler(...PK).m[j]) / scaler(...PK).s[j])))}`,
  stats(s, p) { const r = scoreOn(TE, PK, this.prob(s), p.t); return [['Updates', s.t], ['Training loss', this.lossNow(s, p).toFixed(3)], ['Test accuracy', pct(r.accuracy)], ['Test recall, at risk', pct(r.recall)], ['Test precision, at risk', pct(r.precision)]]; },
  say: (s, p) => !s.t ? (s.w.some(Boolean) ? 'You set these coefficients by hand. Press Play and gradient descent will improve them from here.' : 'All coefficients are zero, so every student gets a chance of exactly 0.5. Set them by hand or press Play.') : p.weight > 1 ? `Each at-risk student now counts ${p.weight} times, so the red boundary moves to catch more of them.` : 'The sheet bends into an S. Students above the red line are flagged.',
  chart: s => ({ title: 'Training loss', x: 'Update', y: 'Cross-entropy', series: [['Training', s.loss.map((_, i) => i * 4), s.loss]] })
};

/* ---------------- 13. Support vector machines ---------------- */
const LIFTED = 'Linear, on lifted features', RINGS = 'Two rings (synthetic)';
LABS.svm = {
  flat: 'top', legend: [...CLASSES.map(([c, t]) => [c, c === INK ? 'At risk, or inner ring' : 'Passed, or outer ring']), [HOT, 'Ring: support vector']], note: p => p.data === RINGS ? 'Synthetic data: two rings that no straight line can separate.' : 'Real data: 649 students, one dot each. 519 of them train the model.',
  params: [range('c', 'Penalty C', -2, 2, .5, 0, power), opt('kernel', 'Kernel', ['Linear', 'RBF', LIFTED]), range('gamma', 'RBF width γ (RBF only)', -1.5, 1, .25, -.5, power), opt('data', 'Data', ['Students', RINGS])],
  set: memo(data => { if (data === 'Students') return { Z: S.map((_, i) => std(i, GK)), y: Y, put: i => [at(i, 'G1'), at(i, 'G2', 1)], z: (x, y) => stdXY(x, y, GK) }; const D = LABS.features.make(.2, 4); return { Z: D.map(d => d.x.map(v => 2 * v)), y: D.map(d => 1 - d.c), put: i => D[i].x, z: (x, y) => [2 * x, 2 * y] }; }),
  phi: (z, kernel) => kernel === LIFTED ? [...z, (z[0] ** 2 + z[1] ** 2) / 2] : z,
  init: () => ({ pairs: 0 }), step(s, p) { s.pairs = s.pairs ? Math.round(s.pairs * 1.5) + 1 : 2; return !this.m(s, p).converged && s.pairs < 1e5; },
  fit: memo((pairs, c, kernel, gamma, data) => { const L = LABS.svm, D = L.set(data), f = i => L.phi(D.Z[i], kernel), m = ML.svm(TR.map(f), TR.map(i => D.y[i]), { C: 10 ** c, kernel: kernel === 'RBF' ? 'rbf' : 'linear', gamma: 10 ** gamma, maxPairs: pairs }); return { ...m, test: ML.rates(ML.confusion(TE.map(i => D.y[i]), TE.map(i => m.score(f(i))), 1e-12)) }; }),
  m(s, p) { return this.fit(s.pairs, p.c, p.kernel, p.kernel === 'RBF' ? p.gamma : 0, p.data); },
  draw(v, s, p) {
    const m = this.m(s, p), D = this.set(p.data), up = p.kernel === LIFTED && !v.flat, clip = f => Math.max(-1, Math.min(1, f / 2.5)), f = (x, y) => m.score(this.phi(D.z(x, y), p.kernel)), top = p.data === RINGS ? 2.6 : 9, lift = z => -1 + 2 * Math.min(1.05, (z[0] ** 2 + z[1] ** 2) / 2 / top);
    S.forEach((_, i) => { const q = D.put(i), c = D.y[i]; v.point(i, q[0], q[1], v.flat ? 1.1 : up ? lift(D.Z[i]) : (c ? 1 : -1) + jitter(i, 3) * .08, c ? INK : WHITE, { s: .85 }); });
    if (s.pairs) { const line = (L, z) => { for (const [a, b] of contour(f, L, z)) v.line(a, b, HOT, L === 0); };
      if (up) { if (Math.abs(m.w[2]) > .02) v.surf((x, y) => { const z = D.z(x, y); return -1 + 2 * Math.max(-.05, Math.min(1.05, -(m.w[0] * z[0] + m.w[1] * z[1] + m.b) / m.w[2] / top)); }, () => HOT, { n: 14, alpha: .55 }); line(0, -1.03); }
      else { v.surf((x, y) => clip(f(x, y)), z => mix(WHITE, INK, .06 + .84 * (z + 1) / 2), { n: 34, alpha: .8 }); for (const L of [-1, 0, 1]) line(L, v.flat ? 1.05 : clip(L) + .015); }
      m.sv.forEach(j => { const q = v.pts[TR[j]]; q.rim = HOT; q.s = 1.15; }); }
    v.axes(p.data === RINGS ? 'x₁' : 'First period grade', p.data === RINGS ? 'x₂' : 'Second period grade', v.flat ? '' : up ? 'Lifted feature x₁² + x₂²' : 'Score f(x)');
  },
  eq(s, p) { const m = this.m(s, p); return m.w ? `f(x)=${n(m.w[0])}\\,z_1${sg(m.w[1])}\\,z_2${m.w.length > 2 ? sg(m.w[2]) + '\\,\\tfrac{z_1^2+z_2^2}{2}' : ''}${sg(m.b)},\\quad ${T('margin')}=\\frac{2}{\\lVert w\\rVert}=${n(2 / Math.hypot(...m.w))}` : `f(x)=\\sum_{i=1}^{${m.sv.length}}\\alpha_i t_i\\,e^{-${n(10 ** p.gamma)}\\lVert x_i-x\\rVert^2}${sg(m.b)}`; },
  stats(s, p) { const m = this.m(s, p); return [['Pair updates', s.pairs ? `${m.pairs}${m.converged ? ', solved' : ''}` : 0], ['Support vectors', `${m.sv.length} of ${TR.length}`], ['Test accuracy', pct(m.test.accuracy)], [p.data === RINGS ? 'Inner ring found in test' : 'At-risk students found in test', pct(m.test.recall)]]; },
  say: (s, p) => !s.pairs ? 'No point has any influence yet. Each step improves the pair that breaks the rules most.' : p.kernel === LIFTED ? 'Height is the new feature x₁² + x₂². The boundary is a flat sheet up here, and a curve when seen from above.' : 'The thick red line is the boundary. The thin lines are the edges of the margin. Only ringed points hold them in place.'
};

/* ---------------- 14. Decision trees ---------------- */
LABS.tree = {
  flat: 'top', legend: CLASSES, params: [range('depth', 'Maximum depth', 1, 7, 1, 3), opt('criterion', 'Impurity measure', ['Gini', 'Entropy']), range('leaf', 'Smallest group allowed', 1, 40, 1, 5)],
  X: TR.map(i => PK.map(k => S[i][k])), y: TR.map(i => Y[i]),
  init() { return { root: ML.leaf(this.y, TR.map((_, i) => i), 0), splits: [], done: false }; },
  step(s, p) {
    const o = { criterion: p.criterion.toLowerCase(), minLeaf: p.leaf }, L = []; (function go(t) { if (t.left) { go(t.left); go(t.right); } else if (t.depth < p.depth && t.p > 0 && t.p < 1) L.push(t); })(s.root);
    let b = null; for (const t of L) { const q = ML.bestSplit(this.X, this.y, t.ids, o); if (q && (!b || q.gain * t.n > b.g)) b = { t, g: q.gain * t.n }; } if (!b) { s.done = true; return false; }
    ML.growNode(this.X, this.y, b.t, o); s.splits.push(b.t); return true;
  },
  prob: s => x => ML.treeProb(s.root, x),
  raw: z => { const c = scaler(...PK); return z.map((v, j) => v * c.s[j] + c.m[j]); },
  draw(v, s) { classStage(v, PK, z => ML.treeProb(s.root, this.raw(z)), { n: 40, level: null }); const z = v.flat ? 1.05 : 1.02; (function go(t, a, b, c, d) { if (!t.left) return; const q = pos(t.t, PK[t.f]); if (t.f === 0) { v.line([q, c, z], [q, d, z], HOT, true); if (!v.flat) v.line([q, c, -1], [q, c, z], HOT); go(t.left, a, q, c, d); go(t.right, q, b, c, d); } else { v.line([a, q, z], [b, q, z], HOT, true); if (!v.flat) v.line([a, q, -1], [a, q, z], HOT); go(t.left, a, b, c, q); go(t.right, a, b, q, d); } })(s.root, -1, 1, -1, 1); },
  eq(s, p) { const t = s.splits.at(-1), I = q => n(ML.impurity(q, p.criterion.toLowerCase()), 3); return t ? `\\Delta=${I(t.p)}-\\tfrac{${t.left.n}}{${t.n}}(${I(t.left.p)})-\\tfrac{${t.right.n}}{${t.n}}(${I(t.right.p)})=${n(t.gain, 3)}` : p.criterion === 'Gini' ? `G=2p(1-p)=2(${n(s.root.p, 3)})(${n(1 - s.root.p, 3)})=${I(s.root.p)}` : `H=-p\\log_2p-(1-p)\\log_2(1-p)=${I(s.root.p)}`; },
  stats(s) { const f = z => ML.treeProb(s.root, this.raw(z)), a = scoreOn(TR, PK, f), b = scoreOn(TE, PK, f); return [['Questions asked', s.splits.length], ['Training accuracy', pct(a.accuracy)], ['Test accuracy', pct(b.accuracy)], ['At-risk students found in test', pct(b.recall)]]; },
  say: s => { const t = s.splits.at(-1); return s.done ? 'Finished: no allowed split lowers the impurity further.' : t ? `Newest question: is ${FEATURE[PK[t.f]][0].toLowerCase()} at most ${t.t}? It splits ${t.n} students into ${t.left.n} and ${t.right.n}.` : 'One group holding everyone. Press Step to ask the best first question.'; },
  extra(s) { const go = t => t.left ? `<li>${FEATURE[PK[t.f]][0]} at most ${t.t}<ul>${go(t.left)}</ul></li><li>${FEATURE[PK[t.f]][0]} above ${t.t}<ul>${go(t.right)}</ul></li>` : `<li><b>${t.p >= .5 ? 'At risk' : 'Pass'}</b>, ${Math.round(t.p * t.n)} of ${t.n} at risk</li>`; return { title: 'The tree as rules', html: `<ul class="rules">${go(s.root)}</ul>` }; }
};

/* ---------------- 15. Random forests ---------------- */
LABS.forest = {
  flat: 'top', legend: CLASSES, params: [range('trees', 'Number of trees', 1, 80, 1, 40), range('depth', 'Depth of each tree', 1, 10, 1, 6), opt('mf', 'Features tried at each split', ['1 (random)', '2 (all)'])],
  init: () => ({ T: [], r: ML.rng(99), sum: TR.map(() => 0), cnt: TR.map(() => 0), oob: [], te: [] }),
  step(s, p) {
    const { X, y } = LABS.tree, ids = ML.bootstrapIds(X.length, s.r), t = ML.tree(X, y, { maxDepth: p.depth, maxFeatures: p.mf[0] === '1' ? 1 : null, random: s.r, ids }), inBag = new Set(ids); s.T.push(t);
    X.forEach((x, i) => { if (!inBag.has(i)) { s.sum[i] += t.prob(x); s.cnt[i]++; } }); const k = X.map((_, i) => i).filter(i => s.cnt[i]);
    s.oob.push(mean(k.map(i => (s.sum[i] / s.cnt[i] - y[i]) ** 2))); const f = this.prob(s); s.te.push(mean(TE.map(i => (f(std(i, PK)) - Y[i]) ** 2))); return s.T.length < p.trees;
  },
  prob: s => z => { const x = LABS.tree.raw(z); return s.T.length ? mean(s.T.map(t => t.prob(x))) : .154; },
  draw(v, s) { classStage(v, PK, this.prob(s), { n: 34, level: s.T.length ? .5 : null }); },
  eq: s => s.T.length ? `\\hat p(x)=\\frac1{${s.T.length}}\\sum_{b=1}^{${s.T.length}}p_b(x),\\quad ${T('for 7 marks and 10 absences: ')}${n(LABS.forest.prob(s)([7, 10].map((v, j) => (v - scaler(...PK).m[j]) / scaler(...PK).s[j])))}` : `\\hat p(x)=\\frac1B\\sum_{b=1}^{B}p_b(x)`,
  stats(s) { const r = s.T.length ? scoreOn(TE, PK, this.prob(s)) : null; return [['Trees', s.T.length], ['Out-of-bag error', s.T.length ? s.oob.at(-1).toFixed(3) : 'no trees yet'], ['Test accuracy', r ? pct(r.accuracy) : 'no trees yet'], ['At-risk students found in test', r ? pct(r.recall) : 'no trees yet']]; },
  say: s => s.T.length < 2 ? 'One tree gives a sheet of sharp steps. Add more and watch the steps average out.' : `${s.T.length} different trees are averaged. Their separate mistakes partly cancel.`,
  chart: s => ({ title: 'Error as trees are added', x: 'Trees', y: 'Brier score (lower is better)', series: [['Out-of-bag', s.oob.map((_, i) => i + 1), s.oob], ['Test', s.te.map((_, i) => i + 1), s.te]] })
};

/* ---------------- 16. PCA ---------------- */
LABS.pca = {
  flat: 'front', legend: [[WHITE, 'Students'], [HOT, 'Direction being found']], params: [opt('use', 'Columns', ['The three grades', 'Study time, absences, going out']), opt('scale', 'Scaling', ['Standardise', 'Centre only']), range('q', 'Components kept', 1, 2, 1, 1), range('flat', 'Flatten onto them', 0, 1, .05, 0, pct)],
  keys: p => p.use === 'The three grades' ? ['G1', 'G2', 'G3'] : ['studytime', 'absences', 'goout'],
  calc: memo((scale, ...ks) => { const m = ks.map(k => mean(S.map(r => r[k]))), real = ks.map(k => sd(S.map(r => r[k]))), s = scale === 'Standardise' ? real : real.map(() => 1), Z = S.map(r => ks.map((k, j) => (r[k] - m[j]) / s[j])), C = ML.covariance(Z); return { Z, C, E: ML.eigen(C), big: scale === 'Standardise' ? 1 : Math.max(...real) }; }),
  init: () => ({ v: [.2, -.9, .39], t: 0, found: [] }),
  step(s, p) { const { C, E } = this.calc(p.scale, ...this.keys(p)); let w = C.map(r => dot(r, s.v)); for (const u of s.found) { const d = dot(w, u); w = w.map((x, j) => x - d * u[j]); } const len = Math.hypot(...w), next = w.map(x => x / len), move = Math.hypot(...next.map((x, j) => x - s.v[j])); s.v = next; s.len = len; s.t++; if (move < 2e-3) { s.found.push(s.v); if (s.found.length === 2) return false; s.v = (() => { const u = s.found[0], a = Math.abs(u[0]) < .9 ? [1, 0, 0] : [0, 1, 0], d = dot(a, u), r = a.map((x, j) => x - d * u[j]), l = Math.hypot(...r); return r.map(x => x / l); })(); } return s.t < 120; },
  draw(v, s, p) {
    const ks = this.keys(p), { Z, E, big } = this.calc(p.scale, ...ks), V = E.slice(0, p.q).map(e => e.vector), sc = 3.1 * big;
    Z.forEach((z, i) => { const j = [0, 1, 2].map(a => jitter(i, a + 1) * .14 * (p.scale === 'Standardise' ? 1 : 2.5)), x = z.map((a, b) => a + j[b] * 1.3), pr = [0, 0, 0]; V.forEach(u => { const d = dot(x, u); u.forEach((a, b) => { pr[b] += d * a; }); }); const r = x.map((a, b) => (a + p.flat * (pr[b] - a)) / sc); v.point(i, r[0], r[1], r[2], WHITE, { s: .9 }); });
    const ray = (u, L, c, t) => { const a = u.map(x => x * Math.min(1.05, L / sc * 1.6)); v.line(a.map(x => -x), a, c, true); v.mark(a, c, t, { s: 2.4 }); }; s.found.forEach((u, j) => ray(u, Math.sqrt(E[j].value) * 1.2, j ? SUN : INK, 'PC' + (j + 1))); if (s.found.length < 2) ray(s.v, 1.5 * big, HOT, 'v');
    v.axes(...ks.map(k => FEATURE[k][0]));
  },
  eq(s, p) { return `v\\leftarrow\\frac{\\Sigma v}{\\lVert\\Sigma v\\rVert}=(${s.v.map(x => n(x)).join(',\\,')}),\\quad \\lambda\\approx${n(s.len ?? 0)}`; },
  stats(s, p) { const { E } = this.calc(p.scale, ...this.keys(p)), t = ML.sum(E.map(e => e.value)), k = ML.sum(E.slice(0, p.q).map(e => e.value)) / t; return [['Power iterations', s.t], ['Variance kept', pct(k)], ['Variance lost when flattened', pct(1 - k)], ['Eigenvalues', E.map(e => e.value.toFixed(2)).join(', ')]]; },
  say: (s, p) => s.found.length === 2 ? 'Both directions are found. Slide "Flatten onto them" to see what is lost.' : s.found.length ? 'The first direction is fixed. The search now looks only at right angles to it.' : s.t ? 'Multiplying by the covariance matrix swings the arrow towards the longest direction of the cloud.' : 'The red arrow starts in a deliberately poor direction.'
};

/* ---------------- 17. Manifold learning ---------------- */
function topTwo(B) {                       // two leading eigenvectors by orthogonal power iteration
  const r = ML.rng(3), m = B.length; let V = [0, 1].map(() => Float64Array.from({ length: m }, () => r() - .5)), L = [0, 0];
  for (let it = 0; it < 120; it++) { V = V.map(v => Float64Array.from(B, row => dot(row, v))); for (let a = 0; a < 2; a++) { for (let b = 0; b < a; b++) { const d = dot(V[a], V[b]); V[a] = V[a].map((x, i) => x - d * V[b][i]); } L[a] = Math.sqrt(dot(V[a], V[a])); V[a] = V[a].map(x => x / L[a]); } }
  return { V, L };
}
function classicalMDS(D) {                 // B = -1/2 J D^2 J, then coordinates = eigenvector * sqrt(eigenvalue)
  const Q = D.map(r => Float64Array.from(r, v => v * v)), m = Q.map(r => dot(r, r.map(() => 1)) / r.length), g = mean(m), B = Q.map((r, i) => r.map((v, j) => -.5 * (v - m[i] - m[j] + g))), { V, L } = topTwo(B); return D.map((_, i) => [V[0][i] * Math.sqrt(L[0]), V[1][i] * Math.sqrt(L[1])]);
}
function shortest(adj, s) {                // Dijkstra with a small binary heap
  const d = Array(adj.length).fill(Infinity), H = [[0, s]]; d[s] = 0;
  while (H.length) { const [x, u] = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= H[i][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } if (x > d[u]) continue; for (const [w, e] of adj[u]) if (x + e < d[w]) { d[w] = x + e; let i = H.push([d[w], w]) - 1; while (i && H[(i - 1) >> 1][0] > H[i][0]) { [H[(i - 1) >> 1], H[i]] = [H[i], H[(i - 1) >> 1]]; i = (i - 1) >> 1; } } }
  return d;
}
function lle(X, near) {                    // weights that rebuild each point from its neighbours, then coordinates that keep them
  const m = X.length, k = near[0].length, W = near.map((nb, i) => { const Z = nb.map(j => X[j].map((v, c) => v - X[i][c])), C = Z.map(a => Z.map(b => dot(a, b))), tr = ML.sum(C.map((r, a) => r[a])); C.forEach((r, a) => { r[a] += 1e-3 * tr; }); const w = ML.solve(C, Array(k).fill(1)), t = ML.sum(w); return w.map(v => v / t); });
  const M = Array.from({ length: m }, () => new Float64Array(m)); for (let i = 0; i < m; i++) { const id = [i, ...near[i]], c = [1, ...W[i].map(v => -v)]; for (let a = 0; a < id.length; a++) for (let b = 0; b < id.length; b++) M[id[a]][id[b]] += c[a] * c[b]; }
  for (let i = 0; i < m; i++) { M[i][i] += 1e-9; for (let j = 0; j < m; j++) M[i][j] += 1 / m; }          // push the constant vector away from zero
  for (let j = 0; j < m; j++) { let s = M[j][j]; for (let q = 0; q < j; q++) s -= M[j][q] ** 2; const l = M[j][j] = Math.sqrt(Math.max(s, 1e-14)); for (let i = j + 1; i < m; i++) { let t = M[i][j]; const a = M[i], b = M[j]; for (let q = 0; q < j; q++) t -= a[q] * b[q]; a[j] = t / l; } } // Cholesky
  const inv = b => { const z = Float64Array.from(b); for (let i = 0; i < m; i++) { for (let q = 0; q < i; q++) z[i] -= M[i][q] * z[q]; z[i] /= M[i][i]; } for (let i = m - 1; i >= 0; i--) { for (let q = i + 1; q < m; q++) z[i] -= M[q][i] * z[q]; z[i] /= M[i][i]; } return z; };
  const r = ML.rng(6); let V = [0, 1].map(() => Float64Array.from({ length: m }, () => r() - .5)); for (let it = 0; it < 60; it++) { V = V.map(inv); for (let a = 0; a < 2; a++) { if (a) { const d = dot(V[1], V[0]); V[1] = V[1].map((x, i) => x - d * V[0][i]); } const l = Math.sqrt(dot(V[a], V[a])); V[a] = V[a].map(x => x / l); } }
  return X.map((_, i) => [V[0][i], V[1][i]]);
}
LABS.manifold = {
  flat: 'front', heavy: true, legend: [[WHITE, 'Start of the roll'], [INK, 'End of the roll']], synthetic: true, note: 'Synthetic data: a rolled-up sheet, where the correct unrolled answer is known.', params: [opt('method', 'Method', ['Isomap', 'MDS', 'LLE']), range('k', 'Neighbours per point', 4, 20, 1, 6)],
  roll: memo(() => { const r = ML.rng(21); return S.map(() => { const u = r(), t = 1.5 * Math.PI * (1 + 2 * u), h = r() * 18; return { x: [t * Math.cos(t), h, t * Math.sin(t)], t, h, arc: .5 * (t * Math.sqrt(1 + t * t) + Math.asinh(t)) }; }); }),
  near: memo(k => { const X = LABS.manifold.roll().map(r => r.x); return X.map((a, i) => X.map((b, j) => [ML.distance(a, b), j]).filter(d => d[1] !== i).sort((p, q) => p[0] - q[0]).slice(0, k).map(d => d[1])); }),
  embed: memo((method, k) => {
    const R = LABS.manifold.roll(), X = R.map(r => r.x), near = LABS.manifold.near(k); let E, broken = false;
    if (method === 'LLE') E = lle(X, near); else { let D; if (method === 'MDS') D = X.map(a => X.map(b => ML.distance(a, b))); else { const A = X.map(() => new Map()); near.forEach((nb, i) => nb.forEach(j => { const d = ML.distance(X[i], X[j]); A[i].set(j, d); A[j].set(i, d); })); const adj = A.map(m => [...m]); D = X.map((_, i) => shortest(adj, i)); let top = 0; D.forEach(r => r.forEach(v => { if (Number.isFinite(v) && v > top) top = v; })); D = D.map(r => r.map(v => Number.isFinite(v) ? v : (broken = true, top * 1.3))); } E = classicalMDS(D); }
    const c = [0, 1].map(j => mean(E.map(e => e[j]))), w = [0, 1].map(j => Math.max(...E.map(e => Math.abs(e[j] - c[j])))), eq = method === 'LLE' ? w : [Math.max(...w), Math.max(...w)]; E = E.map(e => e.map((v, j) => (v - c[j]) / eq[j] * (method === 'LLE' && j ? .6 : 1)));
    if (ML.corr(E.map(e => e[0]), R.map(r => r.arc)) < 0) E.forEach(e => { e[0] *= -1; });
    const a = [], b = []; for (let i = 0; i < N; i += 3) for (let j = i + 1; j < N; j += 5) { a.push(Math.hypot(R[i].arc - R[j].arc, R[i].h - R[j].h)); b.push(Math.hypot(E[i][0] - E[j][0], E[i][1] - E[j][1])); }
    const flat = R.map(r => [r.arc, r.h]), nn = (P, i) => new Set(P.map((q, j) => [Math.hypot(q[0] - P[i][0], q[1] - P[i][1]), j]).sort((p, q) => p[0] - q[0]).slice(1, 11).map(d => d[1])); let keep = 0, m = 0; for (let i = 0; i < N; i += 8) { const A = nn(flat, i), B = nn(E, i); keep += [...A].filter(j => B.has(j)).length / 10; m++; }
    return { E, broken, r: ML.corr(a, b), keep: keep / m };
  }),
  init: () => ({ u: 0 }), step(s) { s.u = Math.min(1, +(s.u + .05).toFixed(2)); return s.u < 1; },
  draw(v, s, p) { const R = this.roll(), m = s.u ? this.embed(p.method, p.k) : null, e = s.u * s.u * (3 - 2 * s.u); R.forEach((r, i) => { const a = [r.x[0] / 15, r.x[1] / 10 - .9, r.x[2] / 15], b = m ? [m.E[i][0], 0, m.E[i][1]] : a; v.point(i, ...a.map((x, j) => x + e * (b[j] - x)), mix(WHITE, INK, (r.t - 4.71) / 9.43)); }); if (!s.u) this.near(p.k).forEach((nb, i) => { if (i % 4 === 0) nb.forEach(j => v.line(i, j, INK)); }); v.axes(s.u ? 'New coordinate 1' : 'x', s.u ? '' : 'y', s.u ? 'New coordinate 2' : 'z'); },
  eq: (s, p) => ({ Isomap: `d_{ij}=\\min_{${T('paths')}}\\sum_{(a,b)}\\lVert x_a-x_b\\rVert,\\quad B=-\\tfrac12JD^2J`, MDS: `B=-\\tfrac12JD^2J=V\\Lambda V^{\\top},\\quad z_i=(\\sqrt{\\lambda_1}v_{1i},\\sqrt{\\lambda_2}v_{2i})`, LLE: `\\min_Z\\sum_i\\Big\\lVert z_i-\\sum_{j\\in N_{${p.k}}(i)}w_{ij}z_j\\Big\\rVert^2` })[p.method],
  stats(s, p) { const m = s.u ? this.embed(p.method, p.k) : null; return [['Unrolled', pct(s.u)], ['Agreement with true distances (r)', m ? m.r.toFixed(3) : 'press Play'], ['True neighbours kept', m ? pct(m.keep) : 'press Play']]; },
  say(s, p) { const m = s.u ? this.embed(p.method, p.k) : null; return !m ? 'A flat sheet rolled up in space. Lines join each point to its neighbours.' : m.broken ? 'The neighbour graph broke into pieces, so some distances are guesses. Raise the number of neighbours.' : m.r > .95 ? 'The sheet came out flat: distances along the sheet were kept.' : p.method === 'MDS' ? 'MDS keeps straight-line distances, so the roll is squashed, with far layers on top of each other.' : p.method === 'LLE' ? 'LLE keeps each point close to its neighbours but stretches long distances.' : 'A shortcut between layers pulled distant parts of the sheet together. Try fewer neighbours.'; }
};

/* ---------------- 18. k-means ---------------- */
LABS.kmeans = {
  flat: 'front', legend: [[WHITE, 'Dots: one colour per cluster'], [HOT, 'Red-edged diamonds: the centres']], params: [range('k', 'Clusters k', 2, 6, 1, 3), opt('init', 'Starting centres', ['Random students', 'k-means++']), range('seed', 'Which random start', 1, 12, 1, 1), opt('data', 'Data', ['Students', 'Three round groups', 'Two half-moons']), range('noise', 'Added noise', 0, 1.5, .1, 0)],
  note: p => (p.data === 'Students' ? 'Real data: 649 students, one dot each.' : 'Synthetic data, so the correct groups are known.') + (p.noise ? ' Random noise is added to every point.' : ''),
  X: memo((data, noise) => { const r = ML.rng(52), g = () => ML.gauss(r); return S.map((_, i) => { let x; if (data === 'Students') x = std(i, K3); else if (data === 'Three round groups') { const c = i % 3, a = 2 * Math.PI * c / 3; x = [1.7 * Math.cos(a) + .33 * g(), 1.7 * Math.sin(a) + .33 * g(), (c - 1) * .9 + .33 * g()]; } else { const a = Math.PI * r(), m = i % 2; x = [(m ? 1 - Math.cos(a) : Math.cos(a)) * 1.5 - .75, (m ? .5 - Math.sin(a) : Math.sin(a)) * 1.5 - .4, .1 * g()].map((v, j) => j < 2 ? v + .09 * g() : v); } return x.map(v => v + noise * g()); }); }),
  get(p) { return this.X(p.data, p.noise); },
  init(p) { return { C: ML.kmeansInit(this.get(p), p.k, p.init === 'k-means++', ML.rng(p.seed * 17)), lab: null, next: 'assign', t: 0, J: null }; },
  step(s, p) { const X = this.get(p); if (s.next === 'assign') { const a = X.map(x => ML.nearestCentre(x, s.C)), lab = a.map(v => v[0]); s.J = ML.sum(a.map(v => v[1])); if (s.lab && lab.every((v, i) => v === s.lab[i])) { s.done = true; return false; } s.lab = lab; s.next = 'update'; } else { s.C = ML.kmeansUpdate(X, s.lab, s.C); s.next = 'assign'; s.t++; } return true; },
  draw(v, s, p) { const c = scaler(...K3), real = p.data === 'Students', X = this.get(p), put = m => real ? m.map((x, j) => Math.max(-1.15, Math.min(1.15, pos(x * c.s[j] + c.m[j], K3[j])))) : m.map(x => Math.max(-1.15, Math.min(1.15, x / 2.8))), P = s.C.map(put); S.forEach((_, i) => v.point(i, ...(real && !p.noise ? [at(i, 'G1'), at(i, 'studytime', 1), at(i, 'absences', 2)] : put(X[i])), s.lab ? GROUPS[s.lab[i]] : WHITE)); P.forEach((q, j) => v.mark(q, GROUPS[j], 'μ' + '₁₂₃₄₅₆'[j], { s: 4.5, rim: HOT })); if (s.lab) S.forEach((_, i) => { if (i % 9 === 0) v.line(i, P[s.lab[i]], INK); }); v.axes(...(real ? ['First period grade', 'Study time', 'Absences'] : ['x₁', 'x₂', 'x₃'])); },
  eq: s => s.lab ? `J=\\sum_{j=1}^{${s.C.length}}\\sum_{i\\in C_j}\\lVert x_i-\\mu_j\\rVert^2=${n(s.J, 1)}` : `J=\\sum_j\\sum_{i\\in C_j}\\lVert x_i-\\mu_j\\rVert^2`,
  stats(s, p) { return [['Rounds', s.t], ['Inertia J', s.J === null ? 'not assigned yet' : s.J.toFixed(1)], ['Cluster sizes', s.lab ? s.C.map((_, j) => s.lab.filter(c => c === j).length).join(', ') : 'not assigned yet'], ['Silhouette', s.done ? (s.sil ??= ML.silhouette(this.get(p), s.lab, p.k)).toFixed(2) : 'when it settles']]; },
  say: s => s.done ? 'Nobody changed cluster, so the algorithm has settled.' : !s.lab ? 'The diamonds are the starting centres. No student belongs to one yet.' : s.next === 'update' ? 'Assign: every student joined the nearest centre.' : 'Update: every centre moved to the average of its students.',
  elbow: memo((data, noise) => [1, 2, 3, 4, 5, 6, 7, 8].map(k => ML.kmeans(LABS.kmeans.X(data, noise), k, { seed: 4, runs: 3 }).J)),
  chart(s, p) { return { title: 'Elbow chart: inertia for each k', x: 'Clusters k', y: 'Inertia J', series: [['Best of 3 starts', [1, 2, 3, 4, 5, 6, 7, 8], this.elbow(p.data, p.noise)]] }; }
};

/* ---------------- 19. Face detection ---------------- */
const IW = 26, IH = 25, FW = 7;
const FACE = [[.35, .3, .3, .3, .3, .3, .35], [.8, .85, .85, .85, .85, .85, .8], [.8, .1, .1, .85, .1, .1, .8], [.85, .85, .85, .9, .85, .85, .85], [.85, .85, .85, .85, .85, .85, .85], [.8, .85, .2, .2, .2, .85, .8], [.6, .8, .85, .85, .85, .8, .6]];
const OTHER = [FACE.map((r, i) => r.map(() => (i % 2 ? .8 : .25))), FACE.map(r => r.map((_, j) => (j % 2 ? .85 : .2))), FACE.map(r => r.map(v => 1 - v)), FACE.map((r, i) => r.map((_, j) => ((i - 3) ** 2 + (j - 3) ** 2 < 9 ? .85 : .4)))];
function integral(I) { const A = Array.from({ length: IH + 1 }, () => new Float64Array(IW + 1)); for (let r = 0; r < IH; r++) for (let c = 0; c < IW; c++) A[r + 1][c + 1] = I[r][c] + A[r][c + 1] + A[r + 1][c] - A[r][c]; return A; }
function haar(A, r, c, size = FW) { const g = size / FW, b = (y, x, hh, ww) => { const r0 = Math.round(y * g), c0 = Math.round(x * g), h = Math.max(1, Math.round((y + hh) * g) - r0), w = Math.max(1, Math.round((x + ww) * g) - c0); return (A[r + r0 + h][c + c0 + w] - A[r + r0][c + c0 + w] - A[r + r0 + h][c + c0] + A[r + r0][c + c0]) / (h * w); }, eyes = (b(2, 1, 1, 2) + b(2, 4, 1, 2)) / 2; return [b(3, 1, 2, 5) - eyes, b(2, 3, 1, 1) - eyes, b(4, 2, 1, 3) - b(5, 2, 1, 3)]; }
LABS.face = {
  cam: { az: -.12, el: .98, zoom: 1.12 },  flat: 'top', legend: [[WHITE, 'Bright pixel'], [INK, 'Dark pixel'], [HOT, 'Search window and detections']], synthetic: true, note: 'Synthetic data: a 26 × 25 drawing of three cartoon faces and four look-alikes. Each dot is one pixel.', params: [range('t', 'Detection threshold', .05, .99, .02, .5), range('w', 'Window size', 5, 11, 1, 7, v => v + ' × ' + v), range('stride', 'Pixels moved per step', 1, 4, 1, 1), range('noise', 'Camera noise', 0, .5, .05, .05)],
  truth: [[1, 2], [9, 17], [17, 4]], fakes: [[1, 10], [1, 18], [10, 8], [17, 14]],
  image: memo(noise => { const r = ML.rng(44), L = LABS.face, I = Array.from({ length: IH }, () => Array(IW).fill(.55)), put = (F, [a, b]) => F.forEach((row, i) => row.forEach((v, j) => { I[a + i][b + j] = v; })); L.truth.forEach(q => put(FACE, q)); L.fakes.forEach((q, i) => put(OTHER[i], q)); return I.map(row => row.map(v => Math.max(0, Math.min(1, v + noise * ML.gauss(r))))); }),
  clf: memo(() => { const r = ML.rng(71), X = [], y = []; for (let q = 0; q < 400; q++) { const c = q % 2, F = c ? FACE : q % 4 ? OTHER[Math.floor(r() * 4)] : FACE.map(x => x.map(() => .2 + .7 * r())), s = .05 + .3 * r(), I = Array.from({ length: IH }, () => Array(IW).fill(0)); F.forEach((row, i) => row.forEach((v, j) => { I[i][j] = v + s * ML.gauss(r); })); X.push(haar(integral(I), 0, 0)); y.push(c); } const m = ML.logistic(X.slice(0, 300), y.slice(0, 300), { C: 1 }); return { m, acc: mean(X.slice(300).map((x, i) => +(+(m.prob(x) >= .5) === y[300 + i]))) }; }),   // trained on 300 generated patches, checked on 100 others
  wins: p => { const W = []; for (let r = 0; r + p.w <= IH; r += p.stride) for (let c = 0; c + p.w <= IW; c += p.stride) W.push([r, c]); return W; },
  init(p) { const A = integral(this.image(p.noise)), m = this.clf().m; return { k: 0, W: this.wins(p).map(([r, c]) => { const f = haar(A, r, c, p.w); return { r, c, f, p: m.prob(f) }; }) }; },
  step(s) { s.k = Math.min(s.W.length, s.k + Math.max(4, Math.round(s.W.length / 60))); return s.k < s.W.length; },
  found(s, p) { const out = []; for (const w of s.W.slice(0, s.k).filter(w => w.p >= p.t).sort((a, b) => b.p - a.p)) if (out.every(o => Math.abs(o.r - w.r) >= p.w * .57 || Math.abs(o.c - w.c) >= p.w * .57)) out.push(w); return out; },   // keep the best of overlapping windows
  hit(w, p) { const m = (p.w - FW) / 2; return this.truth.some(([r, c]) => Math.abs(r - w.r - m) <= 2 && Math.abs(c - w.c - m) <= 2); },
  draw(v, s, p) {
    const I = this.image(p.noise), X = c => -1 + 2 * (c + .5) / IW, Yy = r => 1 - 2 * (r + .5) / IH, hz = v.flat ? 0 : .5; for (let i = 0; i < N; i++) { const r = Math.floor(i / IW), c = i % IW, b = I[r][c]; v.point(i, X(c), Yy(r), -.5 + b * hz, mix(INK, WHITE, b), { s: 1.35, rim: mix(INK, WHITE, b * .8) }); }
    const box = (w, z, t) => { const a = X(w.c - .5), b = X(w.c + p.w - .5), c = Yy(w.r - .5), d = Yy(w.r + p.w - .5), q = [[a, c, z], [b, c, z], [b, d, z], [a, d, z], [a, c, z]]; v.path(q, HOT, t); }; const F = this.found(s, p); F.forEach(w => { box(w, .03, true); v.label([X(w.c + (p.w - 1) / 2), Yy(w.r - 1.2), .08], this.hit(w, p) ? 'Face ' + w.p.toFixed(2) : 'False alarm ' + w.p.toFixed(2)); }); if (s.k && s.k < s.W.length) box(s.W[s.k], .03, false);
  },
  eq(s) { const w = s.W[Math.min(s.k, s.W.length - 1)], m = this.clf().m.w; return `\\hat p=\\sigma(${n(m[0], 1)}${sg(m[1], 1)}(${n(w.f[0])})${sg(m[2], 1)}(${n(w.f[1])})${sg(m[3], 1)}(${n(w.f[2])}))=${n(w.p, 3)}`; },
  stats(s, p) { const F = this.found(s, p), h = F.filter(w => this.hit(w, p)).length; return [['Windows checked', `${s.k} of ${s.W.length}`], ['Faces found', `${h} of 3`], ['False alarms', F.length - h], ['Classifier accuracy on 100 new patches', pct(this.clf().acc)]]; },
  say: s => s.k === 0 ? 'Press Play to slide the window across the picture.' : s.k < s.W.length ? 'At each stop the detector compares the eye band with the cheeks, the nose with the eyes, and the chin with the mouth.' : 'The scan is complete. The detector says where a face is, never whose face it is.'
};

root.LABS = LABS; root.LABKIT = { S, Y, TR, TE, at, pos, jitter, colour, FEATURE, scaler, std, classicalMDS, lle, shortest, HOT, SUN, MINT, SKY, GROUPS, pct };
if (typeof module !== 'undefined') module.exports = LABS;
})(typeof window !== 'undefined' ? window : globalThis);
