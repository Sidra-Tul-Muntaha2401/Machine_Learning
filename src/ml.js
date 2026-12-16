/* ============================================================================
   ML.JS : every algorithm on this site, written by hand. No ML library is used.
   Each function starts with the equation it implements.
   Convention: X is an array of rows, y is an array of 0/1 (1 = at risk) or numbers.
   ========================================================================== */
(function (root) {
'use strict';

/* ---------- random numbers: a seeded generator, so every run is repeatable ---------- */
function rng(seed) {                       // mulberry32; validate.py contains the same function
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());  // Box-Muller
function shuffle(list, r) {                // Fisher-Yates
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- basic statistics ---------- */
const sum = a => a.reduce((s, v) => s + v, 0);
const mean = a => sum(a) / a.length;                                   // mu = (1/n) sum x_i
const variance = a => { const m = mean(a); return mean(a.map(v => (v - m) ** 2)); }; // sigma^2 = (1/n) sum (x_i - mu)^2
const sd = a => Math.sqrt(variance(a));
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const sigmoid = z => 1 / (1 + Math.exp(-Math.max(-40, Math.min(40, z)))); // sigma(z) = 1/(1+e^-z)
function quantile(a, q) { const s = [...a].sort((x, y) => x - y), h = (s.length - 1) * q, l = Math.floor(h); return s[l] + (h - l) * ((s[l + 1] ?? s[l]) - s[l]); }
function corr(a, b) {                      // r = cov(a,b) / (sd_a sd_b)
  const ma = mean(a), mb = mean(b), d = sd(a) * sd(b);
  return d ? mean(a.map((v, i) => (v - ma) * (b[i] - mb))) / d : 0;
}
function covariance(X) {                   // S_jk = (1/n) sum (x_ij - mu_j)(x_ik - mu_k)
  const p = X[0].length, m = Array.from({ length: p }, (_, j) => mean(X.map(x => x[j])));
  return m.map((_, j) => m.map((_, k) => mean(X.map(x => (x[j] - m[j]) * (x[k] - m[k])))));
}
function distance(a, b, p = 2) {           // Minkowski: d = (sum |a_j - b_j|^p)^(1/p); p=2 Euclidean, p=1 Manhattan
  let s = 0; for (let j = 0; j < a.length; j++) s += Math.abs(a[j] - b[j]) ** p; return s ** (1 / p);
}

/* ---------- linear algebra ---------- */
function solve(A, b) {                     // solve A x = b by Gaussian elimination with partial pivoting
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const d = M[c][c] || 1e-12;
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / d; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / (M[r][r] || 1e-12); }
  return x;
}
function eigen(S) {                        // Jacobi rotations: S v = lambda v, sorted by lambda descending
  const n = S.length, A = S.map(r => [...r]), V = S.map((_, i) => S.map((_, j) => +(i === j)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      off += A[p][q] ** 2; if (Math.abs(A[p][q]) < 1e-14) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
    if (off < 1e-20) break;
  }
  return A.map((r, i) => ({ value: r[i], vector: V.map(v => v[i]) })).sort((a, b) => b.value - a.value);
}

/* ---------- splitting ---------- */
function stratifiedSplit(y, testFraction, seed) { // the same share of each class goes to the test set
  const r = rng(seed), train = [], test = [];
  for (const c of [0, 1]) {
    const ids = shuffle(y.map((v, i) => i).filter(i => y[i] === c), r), n = Math.round(ids.length * testFraction);
    test.push(...ids.slice(0, n)); train.push(...ids.slice(n));
  }
  const up = (a, b) => a - b; return { train: train.sort(up), test: test.sort(up) };
}
function stratifiedFolds(y, k, seed) {     // returns the fold number of every row
  const r = rng(seed), fold = Array(y.length); let next = 0;
  for (const c of [0, 1]) for (const i of shuffle(y.map((v, i) => i).filter(i => y[i] === c), r)) fold[i] = next++ % k;
  return fold;
}

/* ---------- preprocessing: learn from training rows only, then apply to any row ---------- */
function fitEncoder(rows, numeric, binary, nominal) {
  const num = numeric.map(k => { const v = rows.map(r => r[k]); return { k, m: mean(v), s: sd(v) || 1 }; });
  const nom = nominal.map(k => ({ k, values: [...new Set(rows.map(r => r[k]))].sort() }));
  return {
    names: [...numeric, ...binary.map(b => b.k), ...nom.flatMap(n => n.values.map(v => n.k + '=' + v))],
    encode: r => [
      ...num.map(c => (r[c.k] - c.m) / c.s),                       // z = (x - mu) / sigma
      ...binary.map(b => +(r[b.k] === b.one)),                     // two-valued column -> 0 or 1
      ...nom.flatMap(c => c.values.map(v => +(r[c.k] === v)))      // one-hot; an unseen category becomes all zeros
    ]
  };
}

/* ---------- 1. logistic regression (Newton's method) ----------
   minimise J(w) = (1/2)|w|^2 + C sum_i [ -y_i ln p_i - (1-y_i) ln(1-p_i) ],  p_i = sigma(w.x_i + b)
   gradient  g = w + C X'(p - y)        Hessian  H = I + C X' diag(p(1-p)) X        step  w <- w - H^-1 g   */
function logistic(X, y, { C = 1 } = {}) {
  const Z = X.map(x => [1, ...x]), d = Z[0].length; let w = Array(d).fill(0);
  for (let it = 0; it < 30; it++) {
    const g = w.map((v, j) => (j ? v : 0)), H = w.map((_, j) => w.map((_, k) => (j === k ? (j ? 1 : 1e-10) : 0)));
    Z.forEach((z, i) => {
      const p = sigmoid(dot(w, z)), e = C * (p - y[i]), h = C * p * (1 - p);
      for (let j = 0; j < d; j++) { g[j] += e * z[j]; const hz = h * z[j]; if (hz) for (let k = 0; k < d; k++) H[j][k] += hz * z[k]; }
    });
    const step = solve(H, g); w = w.map((v, j) => v - step[j]);
    if (Math.max(...step.map(Math.abs)) < 1e-9) break;
  }
  return { w, prob: x => sigmoid(w[0] + x.reduce((s, v, j) => s + v * w[j + 1], 0)) };
}

/* ---------- 2. k-nearest neighbours ----------  p(x) = (1/k) sum of y_i over the k closest training points */
function knn(X, y, { k = 5, p = 2 } = {}) {
  const nearest = x => X.map((z, i) => [distance(x, z, p), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k);
  return { nearest, prob: x => mean(nearest(x).map(([, i]) => y[i])) };
}

/* ---------- 3. Gaussian naive Bayes ----------
   P(c|x) proportional to P(c) prod_j N(x_j ; mu_cj, var_cj); added in logs to avoid underflow */
function naiveBayes(X, y, { smoothing = 1e-9, prior = null } = {}) {
  const p = X[0].length, cols = Array.from({ length: p }, (_, j) => X.map(x => x[j])), eps = smoothing * Math.max(...cols.map(variance));
  const cls = [0, 1].map(c => { const R = X.filter((_, i) => y[i] === c); return { prior: R.length / X.length, mu: cols.map((_, j) => mean(R.map(x => x[j]))), va: cols.map((_, j) => variance(R.map(x => x[j])) + eps) }; });
  if (prior !== null) { cls[1].prior = prior; cls[0].prior = 1 - prior; }
  const logJoint = (x, c) => Math.log(cls[c].prior) - .5 * x.reduce((s, v, j) => s + Math.log(2 * Math.PI * cls[c].va[j]) + (v - cls[c].mu[j]) ** 2 / cls[c].va[j], 0);
  return { cls, prob: x => sigmoid(logJoint(x, 1) - logJoint(x, 0)) };   // the sigmoid of the log-odds is the posterior
}

/* ---------- 4. support vector machine (SMO on the dual) ----------
   maximise  sum a_i - 1/2 sum a_i a_j t_i t_j K(x_i,x_j)   with 0 <= a_i <= C, sum a_i t_i = 0, t = +1 or -1.
   Each pass picks the pair that violates the optimality conditions most and solves for those two exactly. */
function svm(X, y, { C = 1, gamma = null, kernel = 'rbf', tol = 1e-3, maxPairs = 200000 } = {}) {
  const n = X.length, t = y.map(v => (v ? 1 : -1));
  const g = gamma ?? 1 / (X[0].length * variance(X.flat()));                       // sklearn's gamma="scale"
  const K = kernel === 'rbf' ? (a, b) => { let s = 0; for (let j = 0; j < a.length; j++) s += (a[j] - b[j]) ** 2; return Math.exp(-g * s); } : dot;
  const Q = X.map(a => Float64Array.from(X, b => K(a, b))), a = new Float64Array(n), G = new Float64Array(n).fill(-1);
  let up = 0, lo = 0;
  let pairs = 0;
  for (; pairs < maxPairs; pairs++) {
    let i = -1, j = -1; up = -Infinity; lo = Infinity;
    for (let m = 0; m < n; m++) {
      const v = -t[m] * G[m];
      if ((t[m] > 0 ? a[m] < C : a[m] > 0) && v > up) { up = v; i = m; }
      if ((t[m] > 0 ? a[m] > 0 : a[m] < C) && v < lo) { lo = v; j = m; }
    }
    if (up - lo < tol) break;
    let s = (up - lo) / Math.max(Q[i][i] + Q[j][j] - 2 * Q[i][j], 1e-12);
    s = Math.min(s, t[i] > 0 ? C - a[i] : a[i], t[j] > 0 ? a[j] : C - a[j]);       // stay inside the box [0, C]
    a[i] += t[i] * s; a[j] -= t[j] * s;
    for (let m = 0; m < n; m++) G[m] += t[m] * s * (Q[i][m] - Q[j][m]);
  }
  const b = (up + lo) / 2, sv = []; a.forEach((v, i) => { if (v > 1e-9) sv.push(i); });
  const score = x => sv.reduce((s, i) => s + a[i] * t[i] * K(X[i], x), b);         // f(x) = sum a_i t_i K(x_i,x) + b
  return { alpha: a, b, sv, score, pairs, converged: up - lo < tol, w: kernel === 'linear' ? X[0].map((_, j) => sv.reduce((s, i) => s + a[i] * t[i] * X[i][j], 0)) : null };
}

/* ---------- 5. decision tree (CART) ----------
   Gini = 2p(1-p), entropy = -p log2 p - (1-p) log2(1-p). Choose the split with the largest drop in weighted impurity. */
const impurity = (p, criterion) => criterion === 'entropy' ? (p > 0 && p < 1 ? -p * Math.log2(p) - (1 - p) * Math.log2(1 - p) : 0) : 2 * p * (1 - p);
function bestSplit(X, y, ids, { criterion = 'gini', minLeaf = 1, features = null } = {}) {
  const n = ids.length, total = ids.reduce((s, i) => s + y[i], 0), parent = impurity(total / n, criterion); let best = null;
  for (const f of features || X[0].keys()) {
    const s = [...ids].sort((a, b) => X[a][f] - X[b][f]); let left = 0;
    for (let k = 1; k < n; k++) {
      left += y[s[k - 1]];
      if (X[s[k]][f] - X[s[k - 1]][f] < 1e-9 || k < minLeaf || n - k < minLeaf) continue;
      const gain = parent - (k * impurity(left / k, criterion) + (n - k) * impurity((total - left) / (n - k), criterion)) / n;
      if (gain > 1e-12 && (!best || gain > best.gain + 1e-12)) best = { f, t: (X[s[k]][f] + X[s[k - 1]][f]) / 2, gain };
    }
  }
  return best;
}
const leaf = (y, ids, depth) => ({ p: mean(ids.map(i => y[i])), n: ids.length, depth, ids });
function growNode(X, y, node, opts) {      // turn one leaf into a question; returns false if no useful split exists
  const s = node.p > 0 && node.p < 1 && bestSplit(X, y, node.ids, opts); if (!s) return false;
  Object.assign(node, s, { left: leaf(y, node.ids.filter(i => X[i][s.f] <= s.t), node.depth + 1), right: leaf(y, node.ids.filter(i => X[i][s.f] > s.t), node.depth + 1) });
  return true;
}
const treeProb = (node, x) => { while (node.left) node = x[node.f] <= node.t ? node.left : node.right; return node.p; };
function tree(X, y, { maxDepth = 3, criterion = 'gini', minLeaf = 1, maxFeatures = null, random = null, ids = null } = {}) {
  const rootNode = leaf(y, ids || y.map((_, i) => i), 0), queue = [rootNode], all = [...X[0].keys()];
  while (queue.length) {
    const node = queue.shift(); if (node.depth >= maxDepth) continue;
    const features = maxFeatures ? shuffle(all, random).slice(0, maxFeatures) : null;
    if (growNode(X, y, node, { criterion, minLeaf, features })) queue.push(node.left, node.right);
  }
  return { root: rootNode, prob: x => treeProb(rootNode, x) };
}

/* ---------- 6. random forest ----------  p(x) = (1/B) sum_b p_b(x); each tree sees a bootstrap sample and random features */
function bootstrapIds(n, r) { return Array.from({ length: n }, () => Math.floor(r() * n)); }
function forest(X, y, { trees = 100, maxDepth = 6, minLeaf = 2, maxFeatures = null, seed = 1 } = {}) {
  const r = rng(seed), m = maxFeatures || Math.max(1, Math.floor(Math.sqrt(X[0].length))), T = [];
  for (let b = 0; b < trees; b++) T.push(tree(X, y, { maxDepth, minLeaf, maxFeatures: m, random: r, ids: bootstrapIds(X.length, r) }));
  return { trees: T, prob: x => mean(T.map(t => t.prob(x))) };
}

/* ---------- least squares ----------  beta = (X'X + lambda I)^-1 X'y, intercept not penalised */
function leastSquares(X, y, lambda = 0) {
  const Z = X.map(x => [1, ...x]), d = Z[0].length, A = Array.from({ length: d }, () => Array(d).fill(0)), b = Array(d).fill(0);
  Z.forEach((z, i) => { for (let j = 0; j < d; j++) { b[j] += z[j] * y[i]; for (let k = 0; k < d; k++) A[j][k] += z[j] * z[k]; } });
  for (let j = 1; j < d; j++) A[j][j] += lambda;
  return solve(A, b);
}

/* ---------- metrics ---------- */
function confusion(y, p, t) { const c = { tp: 0, fp: 0, tn: 0, fn: 0 }; y.forEach((v, i) => c[p[i] >= t ? (v ? 'tp' : 'fp') : (v ? 'fn' : 'tn')]++); return c; }
function rates({ tp, fp, tn, fn }) {
  return { accuracy: (tp + tn) / (tp + fp + tn + fn), precision: tp + fp ? tp / (tp + fp) : 0, recall: tp + fn ? tp / (tp + fn) : 0, f1: tp ? 2 * tp / (2 * tp + fp + fn) : 0, specificity: tn + fp ? tn / (tn + fp) : 0 };
}
function curves(y, p) {                    // walk the threshold from high to low, one distinct score at a time
  const s = y.map((_, i) => i).sort((a, b) => p[b] - p[a]), P = sum(y), N = y.length - P, roc = [[0, 0]], pr = []; let tp = 0, fp = 0, ap = 0, auc = 0;
  for (let i = 0; i < s.length;) {
    const v = p[s[i]], r0 = tp / P, x0 = fp / N;
    while (i < s.length && p[s[i]] === v) { y[s[i]] ? tp++ : fp++; i++; }
    const rec = tp / P, pre = tp / (tp + fp), x = fp / N;
    ap += (rec - r0) * pre;                // average precision = sum (R_k - R_k-1) P_k
    auc += (x - x0) * (rec + r0) / 2;      // trapezium rule under the ROC curve
    roc.push([x, rec, v]); pr.push([rec, pre, v]);
  }
  return { roc, pr, auc, ap };
}
const brier = (y, p) => mean(y.map((v, i) => (v - p[i]) ** 2));
function calibration(y, p, bins = 5) {     // equal-sized groups: mean predicted risk against the share truly at risk
  const s = y.map((_, i) => i).sort((a, b) => p[a] - p[b]), out = [];
  for (let b = 0; b < bins; b++) { const g = s.slice(Math.round(b * s.length / bins), Math.round((b + 1) * s.length / bins)); out.push({ predicted: mean(g.map(i => p[i])), observed: mean(g.map(i => y[i])), n: g.length }); }
  return out;
}
function bestThreshold(y, p) {             // threshold with the highest F1
  let best = { t: .5, f1: -1 };
  for (const t of [...new Set(p)].sort((a, b) => a - b)) { const f1 = rates(confusion(y, p, t)).f1; if (f1 > best.f1 + 1e-12) best = { t, f1 }; }
  return best.t;
}
function bootstrapCI(y, p, t, B = 1000, seed = 7) { // resample the test students with replacement B times
  const r = rng(seed), keep = { recall: [], precision: [], f1: [], auc: [], ap: [] };
  for (let b = 0; b < B; b++) {
    const id = bootstrapIds(y.length, r), yy = id.map(i => y[i]), pp = id.map(i => p[i]), s = sum(yy); if (!s || s === yy.length) continue;
    const m = rates(confusion(yy, pp, t)), c = curves(yy, pp);
    keep.recall.push(m.recall); keep.precision.push(m.precision); keep.f1.push(m.f1); keep.auc.push(c.auc); keep.ap.push(c.ap);
  }
  return Object.fromEntries(Object.entries(keep).map(([k, v]) => [k, [quantile(v, .025), quantile(v, .975)]]));
}

/* ---------- k-means ---------- */
const nearestCentre = (x, C) => { let b = 0, bd = Infinity; C.forEach((c, j) => { let d = 0; for (let k = 0; k < x.length; k++) d += (x[k] - c[k]) ** 2; if (d < bd) { bd = d; b = j; } }); return [b, bd]; };
function kmeansInit(X, k, plus, r) {       // plus: the next centre is drawn with probability proportional to squared distance
  const C = [[...X[Math.floor(r() * X.length)]]];
  while (C.length < k) {
    if (!plus) { C.push([...X[Math.floor(r() * X.length)]]); continue; }
    const d = X.map(x => nearestCentre(x, C)[1]); let u = r() * sum(d), i = 0; while (i < d.length - 1 && (u -= d[i]) > 0) i++; C.push([...X[i]]);
  }
  return C;
}
const kmeansUpdate = (X, lab, C) => C.map((c, j) => { const G = X.filter((_, i) => lab[i] === j); return G.length ? c.map((_, d) => mean(G.map(x => x[d]))) : c; });
function kmeans(X, k, { plus = true, seed = 1, runs = 5 } = {}) {
  const r = rng(seed); let best = null;
  for (let q = 0; q < runs; q++) {
    let C = kmeansInit(X, k, plus, r), lab = [], J = 0;
    for (let it = 0; it < 100; it++) { const a = X.map(x => nearestCentre(x, C)), next = a.map(v => v[0]); J = sum(a.map(v => v[1])); if (next.every((v, i) => v === lab[i])) break; lab = next; C = kmeansUpdate(X, lab, C); }
    if (!best || J < best.J) best = { C, lab, J };
  }
  return best;
}
function silhouette(X, lab, k) {           // s = (b - a) / max(a, b): a = mean distance inside own cluster, b = to the closest other one
  return mean(X.map((x, i) => {
    const s = Array(k).fill(0), n = Array(k).fill(0); X.forEach((z, j) => { if (j !== i) { s[lab[j]] += distance(x, z); n[lab[j]]++; } });
    if (!n[lab[i]]) return 0; const a = s[lab[i]] / n[lab[i]], b = Math.min(...s.map((v, c) => (c !== lab[i] && n[c] ? v / n[c] : Infinity)));
    return Number.isFinite(b) ? (b - a) / Math.max(a, b) : 0;
  }));
}

/* ---------- THE EARLY-WARNING EXPERIMENT ----------
   A generator: it yields its progress so the page can breathe between pieces of work. */
const SCHEMA = {
  numeric: ['age', 'Medu', 'Fedu', 'traveltime', 'studytime', 'failures', 'famrel', 'freetime', 'goout', 'Dalc', 'Walc', 'health'],
  binary: [['school', 'MS'], ['address', 'U'], ['famsize', 'LE3'], ['Pstatus', 'T'], ['schoolsup', 'yes'], ['famsup', 'yes'], ['paid', 'yes'], ['activities', 'yes'], ['nursery', 'yes'], ['higher', 'yes'], ['internet', 'yes'], ['romantic', 'yes']].map(([k, one]) => ({ k, one })),
  nominal: ['Mjob', 'Fjob', 'reason', 'guardian']
};
const inputs = mode => ({ ...SCHEMA, numeric: mode === 'after' ? [...SCHEMA.numeric, 'G1'] : SCHEMA.numeric });
const SPLIT_SEED = 461, FOLD_SEED = 2026;
const CANDIDATES = {                       // the settings that cross-validation is allowed to choose from
  'Majority class': [{}],
  'Logistic regression': [{ C: .001 }, { C: .01 }, { C: .1 }, { C: 1 }, { C: 10 }],
  'k-nearest neighbours': [{ k: 5 }, { k: 15 }, { k: 25 }, { k: 45 }, { k: 75 }, { k: 105 }],
  'Naive Bayes': [{ smoothing: 1e-9 }, { smoothing: .01 }, { smoothing: .1 }, { smoothing: .3 }, { smoothing: 1 }],
  'Support vector machine': [{ C: .03 }, { C: .1 }, { C: 1 }, { C: 10 }, { C: 100 }],
  'Decision tree': [{ maxDepth: 2, minLeaf: 10 }, { maxDepth: 3, minLeaf: 10 }, { maxDepth: 4, minLeaf: 10 }, { maxDepth: 6, minLeaf: 5 }],
  'Random forest': [{ maxDepth: 4, minLeaf: 2 }, { maxDepth: 8, minLeaf: 2 }, { maxDepth: 12, minLeaf: 1 }]
};
const FIT = {
  'Majority class': (X, y) => { const p = mean(y); return { prob: () => p }; },
  'Logistic regression': logistic, 'k-nearest neighbours': knn, 'Naive Bayes': naiveBayes,
  'Support vector machine': (X, y, o) => { const m = svm(X, y, o); return { ...m, prob: m.score }; }, // raw score, turned into a probability below
  'Decision tree': tree, 'Random forest': (X, y, o) => forest(X, y, { trees: 100, ...o })
};
function* earlyWarning(rows, mode) {
  const { numeric, binary, nominal } = inputs(mode), y = rows.map(r => +(r.G3 < 10)), split = stratifiedSplit(y, .2, SPLIT_SEED);
  const R = split.train.map(i => rows[i]), yTr = split.train.map(i => y[i]), yTe = split.test.map(i => y[i]), fold = stratifiedFolds(yTr, 5, FOLD_SEED);
  const folds = [0, 1, 2, 3, 4].map(f => {           // the encoder is fitted again inside every fold
    const a = [], b = []; fold.forEach((v, i) => (v === f ? b : a).push(i));
    const enc = fitEncoder(a.map(i => R[i]), numeric, binary, nominal);
    return { X: a.map(i => enc.encode(R[i])), y: a.map(i => yTr[i]), val: b, V: b.map(i => enc.encode(R[i])) };
  });
  const enc = fitEncoder(R, numeric, binary, nominal), XTr = R.map(enc.encode), XTe = split.test.map(i => enc.encode(rows[i])), models = [];
  const total = sum(Object.values(CANDIDATES).map(c => c.length * 5 + 1)); let done = 0;
  for (const [name, grid] of Object.entries(CANDIDATES)) {
    let best = null; const tried = [];
    for (const opts of grid) {
      const oof = Array(R.length);                     // out-of-fold predictions: each student is scored by a model that never saw them
      for (const f of folds) { const m = FIT[name](f.X, f.y, opts); f.val.forEach((id, j) => { oof[id] = m.prob(f.V[j]); }); done++; yield { done, total, name }; }
      const ap = curves(yTr, oof).ap; tried.push({ opts, ap }); if (!best || ap > best.ap + 1e-12) best = { opts, oof, ap };
    }
    const m = FIT[name](XTr, yTr, best.opts); let prob = m.prob, oof = best.oof;
    if (name === 'Support vector machine') {           // Platt scaling: p = sigma(A f(x) + B), fitted on out-of-fold scores
      const platt = logistic(oof.map(v => [v]), yTr, { C: 1e4 }); prob = x => platt.prob([m.score(x)]); oof = oof.map(v => platt.prob([v]));
    }
    const t = name === 'Majority class' ? .5 : bestThreshold(yTr, oof), pTe = XTe.map(prob), cm = confusion(yTe, pTe, t);
    models.push({ name, opts: best.opts, tried, cvAP: best.ap, oof, threshold: t, prob: r => prob(enc.encode(r)), fitted: m, test: { p: pTe, cm, ...rates(cm), ...curves(yTe, pTe), brier: brier(yTe, pTe), calibration: calibration(yTe, pTe), ci: bootstrapCI(yTe, pTe, t) } });
    done++; yield { done, total, name };
  }
  const chosen = models.reduce((a, b) => (b.cvAP > a.cvAP ? b : a)).name;   // chosen on cross-validation, never on the test set
  return { mode, split, yTr, yTe, train: R, test: split.test.map(i => rows[i]), names: enc.names, models, chosen };
}

/* Feature engineering for the project: does a new column improve the cross-validated PR-AUC on the same folds? */
const ENGINEERED = { parentEducation: r => Math.max(r.Medu, r.Fedu), weeklyAlcohol: r => (5 * r.Dalc + 2 * r.Walc) / 7, supportCount: r => ['schoolsup', 'famsup', 'paid'].filter(k => r[k] === 'yes').length };
function* featureTrial(rows, mode) {
  const { numeric, binary, nominal } = inputs(mode), y = rows.map(r => +(r.G3 < 10)), tr = stratifiedSplit(y, .2, SPLIT_SEED).train, R = tr.map(i => ({ ...rows[i], ...Object.fromEntries(Object.entries(ENGINEERED).map(([k, f]) => [k, f(rows[i])])) })), yTr = tr.map(i => y[i]), fold = stratifiedFolds(yTr, 5, FOLD_SEED), names = Object.keys(ENGINEERED), sets = [[], ...names.map(n => [n]), names], out = []; let done = 0;
  for (const add of sets) { const row = { add }; for (const [name, opts] of [['Logistic regression', { C: .1 }], ['Random forest', { maxDepth: 8, minLeaf: 2 }]]) { const oof = Array(R.length); for (let f = 0; f < 5; f++) { const a = [], b = []; fold.forEach((v, i) => (v === f ? b : a).push(i)); const enc = fitEncoder(a.map(i => R[i]), [...numeric, ...add], binary, nominal), m = FIT[name](a.map(i => enc.encode(R[i])), a.map(i => yTr[i]), opts); b.forEach(i => { oof[i] = m.prob(enc.encode(R[i])); }); done++; yield { done, total: sets.length * 10, name: 'new features' }; } row[name] = curves(yTr, oof).ap; } out.push(row); }
  return out;
}

/* ---------- regression trees and forests ----------  split where the squared error falls most: minimise sum (y - mean)^2 on both sides */
function regressionTree(X, y, { maxDepth = 5, minLeaf = 5, maxFeatures = null, random = null, ids = null } = {}) {
  const all = [...X[0].keys()], grow = (id, depth) => {
    const n = id.length, S = id.reduce((s, i) => s + y[i], 0), node = { value: S / n, n }; if (depth >= maxDepth || n < 2 * minLeaf) return node; let best = null;
    for (const f of maxFeatures ? shuffle(all, random).slice(0, maxFeatures) : all) {
      const s = [...id].sort((a, b) => X[a][f] - X[b][f]); let L = 0;
      for (let k = 1; k < n; k++) { L += y[s[k - 1]]; if (X[s[k]][f] - X[s[k - 1]][f] < 1e-9 || k < minLeaf || n - k < minLeaf) continue; const gain = L * L / k + (S - L) ** 2 / (n - k) - S * S / n; if (gain > 1e-9 && (!best || gain > best.gain + 1e-9)) best = { f, t: (X[s[k]][f] + X[s[k - 1]][f]) / 2, gain }; }
    }
    return best ? Object.assign(node, best, { left: grow(id.filter(i => X[i][best.f] <= best.t), depth + 1), right: grow(id.filter(i => X[i][best.f] > best.t), depth + 1) }) : node;
  };
  const rootNode = grow(ids || y.map((_, i) => i), 0); return { root: rootNode, predict: x => { let t = rootNode; while (t.left) t = x[t.f] <= t.t ? t.left : t.right; return t.value; } };
}
function regressionForest(X, y, { trees = 80, maxDepth = 10, minLeaf = 2, seed = 1 } = {}) {
  const r = rng(seed), m = Math.max(1, Math.ceil(X[0].length / 2)), T = Array.from({ length: trees }, () => regressionTree(X, y, { maxDepth, minLeaf, maxFeatures: m, random: r, ids: bootstrapIds(X.length, r) }));
  return { predict: x => mean(T.map(t => t.predict(x))) };
}

/* ---------- text: words become numbers ---------- */
const cutWords = s => (s.toLowerCase().replace(/\d(?:[\s-]?\d){4,}/g, '#####').match(/#####|[a-z]+|[£$€]|\d+/g) || []).map(t => t === '#####' ? 'longnumber' : /^\d/.test(t) ? 'number' : t);
const cut = new Map(), tokens = s => { if (!cut.has(s)) cut.set(s, cutWords(s)); return cut.get(s); };                 // each message is cut up once
function vectorizer(texts, minDocs = 3) {    // learned from training messages only
  const df = new Map(); texts.forEach(s => new Set(tokens(s)).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
  const words = [...df].filter(([, c]) => c >= minDocs).map(([w]) => w).sort(), index = new Map(words.map((w, i) => [w, i])), idf = words.map(w => Math.log((1 + texts.length) / (1 + df.get(w))) + 1);   // idf = ln((1+n)/(1+df)) + 1
  const counts = s => { const c = new Map(); for (const w of tokens(s)) if (index.has(w)) c.set(index.get(w), (c.get(index.get(w)) || 0) + 1); return [...c]; };       // [word number, count]
  const tfidf = s => { const v = counts(s).map(([j, c]) => [j, c * idf[j]]), len = Math.sqrt(sum(v.map(([, x]) => x * x))) || 1; return v.map(([j, x]) => [j, x / len]); };  // scaled to length 1
  return { words, counts, tfidf };
}
const sdot = (w, x) => { let s = 0; for (const [j, v] of x) s += w[j] * v; return s; };
function multinomialNB(X, y, d, { alpha = 1 } = {}) {       // P(word|c) = (count + alpha) / (total + alpha d)
  const C = [0, 1].map(c => { const n = new Float64Array(d).fill(alpha); let docs = 0; X.forEach((x, i) => { if (y[i] === c) { docs++; for (const [j, v] of x) n[j] += v; } }); const t = n.reduce((a, b) => a + b, 0); return { prior: Math.log(docs / X.length), logp: n.map(v => Math.log(v / t)) }; });
  const weight = C[1].logp.map((v, j) => v - C[0].logp[j]), bias = C[1].prior - C[0].prior; return { weight, bias, prob: x => sigmoid(bias + sdot(weight, x)) };
}
function pack(X) {                         // all rows in two long arrays: row i occupies positions start[i] to start[i+1]
  const start = new Int32Array(X.length + 1); X.forEach((x, i) => { start[i + 1] = start[i] + x.length; }); const word = new Int32Array(start[X.length]), value = new Float64Array(start[X.length]); X.forEach((x, i) => x.forEach(([j, v], k) => { word[start[i] + k] = j; value[start[i] + k] = v; })); return { start, word, value };
}
function sparseLogistic(X, y, d, { C = 1 } = {}) {         // same loss as logistic(), minimised by Nesterov's accelerated gradient descent
  const n = X.length, { start, word, value } = pack(X), score = (w, b, i) => { let s = b; for (let k = start[i]; k < start[i + 1]; k++) s += w[word[k]] * value[k]; return s; }, spread = (g, i, e) => { for (let k = start[i]; k < start[i + 1]; k++) g[word[k]] += e * value[k]; };
  let u = new Float64Array(d).fill(1), ub = 1, lam = 1;      // power iteration finds the largest curvature, which sets a safe step
  for (let it = 0; it < 30; it++) { const g = new Float64Array(d); let gb = 0; for (let i = 0; i < n; i++) { const r = score(u, ub, i); gb += r; spread(g, i, r); } lam = Math.sqrt(dot(g, g) + gb * gb); u = g.map(v => v / lam); ub = gb / lam; }
  const step = 1 / (1 + C * lam * 1.05 / 4); let w = new Float64Array(d), b = 0, pw = new Float64Array(d), pb = 0, t = 1; const v = new Float64Array(d), g = new Float64Array(d);
  for (let it = 0; it < 4000; it++) {
    const t2 = (1 + Math.sqrt(1 + 4 * t * t)) / 2, m = (t - 1) / t2, vb = b + m * (b - pb); let gb = 0; for (let j = 0; j < d; j++) { v[j] = w[j] + m * (w[j] - pw[j]); g[j] = v[j]; }
    for (let i = 0; i < n; i++) { const e = C * (sigmoid(score(v, vb, i)) - y[i]); gb += e; spread(g, i, e); }
    pb = b; b = vb - step * gb; let turn = gb * (b - pb), size = gb * gb; for (let j = 0; j < d; j++) { pw[j] = w[j]; w[j] = v[j] - step * g[j]; turn += g[j] * (w[j] - pw[j]); size += g[j] * g[j]; } t = turn > 0 ? 1 : t2; if (size < 1e-4 * C) break;
  }
  return { weight: w, bias: b, prob: x => sigmoid(sdot(w, x) + b) };
}
function linearSVM(X, y, d, { C = 1 } = {}) {              // dual coordinate descent: one multiplier at a time, 0 <= a_i <= C
  const r = rng(3), n = X.length, { start, word, value } = pack(X), a = new Float64Array(n), w = new Float64Array(d), q = X.map(x => 1 + sum(x.map(([, v]) => v * v))), ids = y.map((_, i) => i); let b = 0;
  for (let pass = 0; pass < 400; pass++) {
    let worst = 0; for (const i of shuffle(ids, r)) {
      const t = y[i] ? 1 : -1; let f = b; for (let k = start[i]; k < start[i + 1]; k++) f += w[word[k]] * value[k]; const g = t * f - 1, pg = a[i] <= 0 ? Math.min(g, 0) : a[i] >= C ? Math.max(g, 0) : g; worst = Math.max(worst, Math.abs(pg));
      if (Math.abs(pg) > 1e-9) { const old = a[i]; a[i] = Math.min(C, Math.max(0, old - g / q[i])); const s = (a[i] - old) * t; b += s; for (let k = start[i]; k < start[i + 1]; k++) w[word[k]] += s * value[k]; }
    } if (worst < 1e-3) break;
  }
  return { weight: w, bias: b, score: x => sdot(w, x) + b };
}
function cosineKNN(X, y, d, { k = 5 } = {}) {              // vectors have length 1, so the dot product is the cosine similarity
  const lists = Array.from({ length: d }, () => []); X.forEach((x, i) => { for (const [j, v] of x) lists[j].push([i, v]); });
  return { prob: x => { const s = new Float64Array(X.length); for (const [j, v] of x) for (const [i, u] of lists[j]) s[i] += u * v; const best = []; for (let i = 0; i < s.length; i++) if (best.length < k || s[i] > s[best[k - 1]]) { let q = best.length; while (q && s[best[q - 1]] < s[i]) q--; best.splice(q, 0, i); if (best.length > k) best.pop(); } return mean(best.map(i => y[i])); } };
}

/* ---------- EXPERIMENT 2: is this message spam? ---------- */
const SPAM_GRID = { 'Majority class': [{}], 'Naive Bayes': [{ alpha: .01 }, { alpha: .1 }, { alpha: 1 }], 'Logistic regression': [{ C: 1 }, { C: 5 }, { C: 25 }], 'Support vector machine': [{ C: .1 }, { C: 1 }, { C: 5 }], 'k-nearest neighbours': [{ k: 1 }, { k: 5 }, { k: 15 }] };
const SPAM_FIT = { 'Majority class': (X, y) => { const p = mean(y); return { prob: () => p }; }, 'Naive Bayes': multinomialNB, 'Logistic regression': sparseLogistic, 'Support vector machine': (X, y, d, o) => { const m = linearSVM(X, y, d, o); return { ...m, prob: x => sigmoid(2 * m.score(x)) }; }, 'k-nearest neighbours': cosineKNN };   // the SVM has no probabilities: its score is squashed to 0..1, with 0.5 at the boundary
function* spamExperiment(messages) {
  const y = messages.map(m => +(m.label === 'spam')), split = stratifiedSplit(y, .2, SPLIT_SEED), T = split.train.map(i => messages[i].text), yTr = split.train.map(i => y[i]), yTe = split.test.map(i => y[i]), fold = stratifiedFolds(yTr, 5, FOLD_SEED), rep = (v, name) => name === 'Naive Bayes' ? v.counts : v.tfidf;
  const folds = [0, 1, 2, 3, 4].map(f => { const a = [], b = []; fold.forEach((v, i) => (v === f ? b : a).push(i)); return { a, b, v: vectorizer(a.map(i => T[i])) }; }), vec = vectorizer(T), models = [], total = sum(Object.values(SPAM_GRID).map(g => g.length * 5 + 1)); let done = 0;
  for (const [name, grid] of Object.entries(SPAM_GRID)) {
    let best = null; const tried = [];
    for (const opts of grid) { const oof = Array(T.length); for (const f of folds) { const r = rep(f.v, name), m = SPAM_FIT[name](f.a.map(i => r(T[i])), f.a.map(i => yTr[i]), f.v.words.length, opts); f.b.forEach(i => { oof[i] = m.prob(r(T[i])); }); done++; yield { done, total, name }; } const ap = curves(yTr, oof).ap; tried.push({ opts, ap }); if (!best || ap > best.ap + 1e-12) best = { opts, ap }; }
    const r = rep(vec, name), m = SPAM_FIT[name](T.map(r), yTr, vec.words.length, best.opts), p = split.test.map(i => m.prob(r(messages[i].text))), cm = confusion(yTe, p, .5);
    models.push({ name, opts: best.opts, tried, cvAP: best.ap, fitted: m, prob: s => m.prob(r(s)), test: { p, cm, ...rates(cm), ...curves(yTe, p), ci: bootstrapCI(yTe, p, .5, 300) } }); done++; yield { done, total, name };
  }
  return { split, yTr, yTe, vec, models, chosen: models.reduce((a, b) => b.cvAP > a.cvAP ? b : a).name };
}

/* ---------- EXPERIMENT 3: how many bikes will be rented? ---------- */
const DEMAND_NAMES = ['Days since start', 'Temperature', 'Humidity', 'Wind', 'Working day', 'Holiday', 'Misty', 'Rain or snow', 'Spring', 'Summer', 'Autumn'], demandRow = r => [r.day, r.temp, r.humidity, r.wind, r.workingday, r.holiday, +(r.weather === 2), +(r.weather >= 3), +(r.season === 2), +(r.season === 3), +(r.season === 4)];
const withSquares = x => [...x, x[1] ** 2, x[2] ** 2, x[1] * x[2]];       // engineered: rentals rise with warmth, then fall when it is too hot
const DEMAND_GRID = { 'Average of the past': [{}], 'Linear regression': [{ lambda: 0 }, { lambda: 1 }, { lambda: 10 }, { lambda: 100 }], 'Linear with squared weather': [{ lambda: 0 }, { lambda: 1 }, { lambda: 10 }, { lambda: 100 }], 'k-nearest neighbours': [{ k: 3 }, { k: 7 }, { k: 15 }, { k: 30 }], 'Regression tree': [{ maxDepth: 3 }, { maxDepth: 5 }, { maxDepth: 8 }], 'Random forest': [{ maxDepth: 5 }, { maxDepth: 10 }] };
function demandFit(name, X, y, o) {
  if (name === 'Average of the past') { const m = mean(y); return { predict: () => m }; } if (name === 'Regression tree') return regressionTree(X, y, o); if (name === 'Random forest') return regressionForest(X, y, o);
  const F = name === 'Linear with squared weather' ? withSquares : x => x, Z = X.map(F), m = Z[0].map((_, j) => mean(Z.map(z => z[j]))), s = Z[0].map((_, j) => sd(Z.map(z => z[j])) || 1), tf = x => F(x).map((v, j) => (v - m[j]) / s[j]), A = Z.map((z, i) => z.map((v, j) => (v - m[j]) / s[j]));
  if (name === 'k-nearest neighbours') { const { nearest } = knn(A, y, o); return { predict: x => mean(nearest(tf(x)).map(([, i]) => y[i])) }; } const w = leastSquares(A, y, o.lambda); return { w, predict: x => w[0] + dot(w.slice(1), tf(x)) };
}
const errors = (y, p) => { const m = mean(y); return { mae: mean(y.map((v, i) => Math.abs(v - p[i]))), rmse: Math.sqrt(mean(y.map((v, i) => (v - p[i]) ** 2))), r2: 1 - sum(y.map((v, i) => (v - p[i]) ** 2)) / sum(y.map(v => (v - m) ** 2)) }; };
function* demandExperiment(days, protocol) {              // 'time': train on the past, test on the future. 'shuffled': test days are mixed in among training days
  const X = days.map(demandRow), y = days.map(d => d.rentals), n = days.length, cut = Math.round(n * .8), ord = protocol === 'time' ? y.map((_, i) => i) : shuffle(y.map((_, i) => i), rng(SPLIT_SEED)), up = (a, b) => a - b, train = ord.slice(0, cut).sort(up), test = ord.slice(cut).sort(up), fr = protocol === 'time' ? null : shuffle(train.map((_, i) => i % 5), rng(FOLD_SEED));
  const folds = [0, 1, 2, 3].map(f => protocol === 'time' ? [train.slice(0, Math.round(cut * (f + 2) / 6)), train.slice(Math.round(cut * (f + 2) / 6), Math.round(cut * (f + 3) / 6))] : [train.filter((_, i) => fr[i] !== f), train.filter((_, i) => fr[i] === f)]), pick = (A, id) => id.map(i => A[i]), models = [], total = sum(Object.values(DEMAND_GRID).map(g => g.length * 4 + 1)); let done = 0;
  for (const [name, grid] of Object.entries(DEMAND_GRID)) {
    let best = null; const tried = []; for (const opts of grid) { const e = []; for (const [a, b] of folds) { const m = demandFit(name, pick(X, a), pick(y, a), opts); e.push(mean(b.map(i => Math.abs(m.predict(X[i]) - y[i])))); done++; yield { done, total, name }; } const mae = mean(e); tried.push({ opts, mae }); if (!best || mae < best.mae - 1e-9) best = { opts, mae }; }
    const m = demandFit(name, pick(X, train), pick(y, train), best.opts), p = test.map(i => m.predict(X[i])); models.push({ name, opts: best.opts, tried, cvMAE: best.mae, predict: d => m.predict(demandRow(d)), test: { p, ...errors(pick(y, test), p) } }); done++; yield { done, total, name };
  }
  return { protocol, split: { train, test }, yTe: pick(y, test), models, chosen: models.reduce((a, b) => b.cvMAE < a.cvMAE ? b : a).name };
}

/* ---------- comparing two groupings ----------  adjusted Rand index: 1 = same groups, about 0 = chance */
function randIndex(a, b) { const c2 = n => n * (n - 1) / 2, t = new Map(), A = new Map(), B = new Map(), add = (m, k) => m.set(k, (m.get(k) || 0) + 1); a.forEach((v, i) => { add(t, v + '|' + b[i]); add(A, v); add(B, b[i]); }); const s = m => sum([...m.values()].map(c2)), e = s(A) * s(B) / c2(a.length), top = (s(A) + s(B)) / 2; return top === e ? 1 : (s(t) - e) / (top - e); }

const ML = { rng, gauss, shuffle, sum, mean, variance, sd, dot, sigmoid, quantile, corr, covariance, distance, solve, eigen, stratifiedSplit, stratifiedFolds, fitEncoder, logistic, knn, naiveBayes, svm, impurity, bestSplit, leaf, growNode, treeProb, tree, bootstrapIds, forest, leastSquares, confusion, rates, curves, brier, calibration, bestThreshold, bootstrapCI, nearestCentre, kmeansInit, kmeansUpdate, kmeans, silhouette, SCHEMA, inputs, CANDIDATES, earlyWarning, featureTrial, regressionTree, regressionForest, tokens, vectorizer, multinomialNB, sparseLogistic, linearSVM, cosineKNN, spamExperiment, SPAM_GRID, DEMAND_NAMES, demandRow, demandFit, demandExperiment, DEMAND_GRID, errors, randIndex };
root.ML = ML; if (typeof module !== 'undefined') module.exports = ML;
})(typeof window !== 'undefined' ? window : globalThis);
