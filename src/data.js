/* DATA.JS : read the CSV text and check every value before anything uses it. */
(function (root) {
'use strict';
const NUM = { age: [10, 30], Medu: [0, 4], Fedu: [0, 4], traveltime: [1, 4], studytime: [1, 4], failures: [0, 4], famrel: [1, 5], freetime: [1, 5], goout: [1, 5], Dalc: [1, 5], Walc: [1, 5], health: [1, 5], absences: [0, 93], G1: [0, 20], G2: [0, 20], G3: [0, 20] };
const CAT = { school: ['GP', 'MS'], sex: ['F', 'M'], address: ['R', 'U'], famsize: ['GT3', 'LE3'], Pstatus: ['A', 'T'], Mjob: ['at_home', 'health', 'other', 'services', 'teacher'], Fjob: ['at_home', 'health', 'other', 'services', 'teacher'], reason: ['course', 'home', 'other', 'reputation'], guardian: ['father', 'mother', 'other'], ...Object.fromEntries(['schoolsup', 'famsup', 'paid', 'activities', 'nursery', 'higher', 'internet', 'romantic'].map(k => [k, ['no', 'yes']])) };
const OPTIONAL = ['sex', 'absences', 'G1', 'G2', 'G3'];
function parseStudents(text, Papa) {
  const out = Papa.parse(text.trim(), { header: true, skipEmptyLines: true, transformHeader: h => h.trim() }), have = out.meta.fields || [];
  const missing = [...Object.keys(NUM), ...Object.keys(CAT)].filter(k => !OPTIONAL.includes(k) && !have.includes(k));
  if (!out.data.length) return { rows: [], errors: ['The file has no data rows. Check that it has a header line followed by one line per student.'] };
  if (missing.length) return { rows: [], errors: [`Missing ${missing.length === 1 ? 'column' : 'columns'}: ${missing.join(', ')}. Use the same column names as student-por.csv.`] };
  const errors = [], rows = [];
  out.data.forEach((r, i) => {
    const row = {}, bad = [];
    for (const [k, [lo, hi]] of Object.entries(NUM)) if (have.includes(k)) { const s = String(r[k] ?? '').trim(), v = Number(s); if (s === '') bad.push(`${k} is empty`); else if (!Number.isFinite(v)) bad.push(`${k} is "${s.slice(0, 20)}", expected a number`); else if (v < lo || v > hi) bad.push(`${k} is ${v}, expected ${lo} to ${hi}`); row[k] = v; }
    for (const [k, vals] of Object.entries(CAT)) if (have.includes(k)) { const s = String(r[k] ?? '').trim(); if (!vals.includes(s)) bad.push(`${k} is "${s.slice(0, 20)}", expected ${vals.join(', ')}`); row[k] = s; }
    if (bad.length) errors.push(`Line ${i + 2}: ${bad.join('; ')}.`); else { Object.defineProperty(row, 'line', { value: i + 2 }); rows.push(row); }
  });
  return { rows, errors };
}
const parseMessages = t => t.trim().split('\n').map(l => { const i = l.indexOf('\t'); return { label: l.slice(0, i), text: l.slice(i + 1) }; });
const parseTable = (t, Papa) => Papa.parse(t.trim(), { header: true, dynamicTyping: true }).data;
const parseDays = (t, Papa) => parseTable(t, Papa).map((r, day) => ({ ...r, day }));
root.DATA = { NUM, CAT, parseStudents, parseMessages, parseTable, parseDays }; if (typeof module !== 'undefined') module.exports = root.DATA;
})(typeof window !== 'undefined' ? window : globalThis);
