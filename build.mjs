// Joins everything into one offline index.html:  node build.mjs
import fs from 'fs'; import { buildSync } from 'esbuild';
const read = p => fs.readFileSync(p, 'utf8'), b64 = p => fs.readFileSync(p).toString('base64'), safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/\uFFFD/g, '\\uFFFD');
const three = buildSync({ entryPoints: ['src/three-entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'none' }).outputFiles[0].text;
const face = (name, file, weight) => `@font-face{font-family:"${name}";src:url(data:font/woff2;base64,${b64('node_modules/' + file)}) format("woff2");font-weight:${weight};font-display:block}`;
const fonts = face('Bagel Fat One', '@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2', 400) + face('Instrument Sans', '@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2', '400 700');
const katexCss = read('node_modules/katex/dist/katex.min.css').replace(/src:url\(fonts\/([\w-]+\.woff2)\) format\("woff2"\)[^}]*/g, (_, f) => `src:url(data:font/woff2;base64,${b64('node_modules/katex/dist/fonts/' + f)}) format("woff2")`);
const script = (id, s) => `<script id="${id}">\n${safe(s)}\n</script>`, vendor = [['three', three], ['plotly', read('node_modules/plotly.js-basic-dist-min/plotly-basic.min.js')], ['katex', read('node_modules/katex/dist/katex.min.js')], ['papaparse', read('node_modules/papaparse/papaparse.min.js')]];
const csv = read('data/student-por.csv').trim().replace(/\r/g, ''), mine = ['ml', 'data', 'boot', 'scene', 'labs', 'content1', 'content2', 'extra', 'pyout', 'stage', 'shop', 'app', 'project', 'tools', 'sections'].map(f => script('app-' + f, f === 'boot' ? `/* the dataset is embedded above as plain CSV text */\nwindow.CSV_TEXT = document.getElementById('student-por').textContent.trim();\nwindow.STUDENTS = DATA.parseStudents(CSV_TEXT, Papa).rows;\nwindow.FILES = Object.fromEntries([...document.querySelectorAll('script[data-file]')].map(x => [x.dataset.file, x.textContent.trim()]));` : read(`src/${f}.js`))).join('\n');
globalThis.window = globalThis; for (const f of ['content1', 'content2']) (0, eval)(read(`src/${f}.js`)); const secs = (0, eval)('(' + read('src/app.js').match(/const SECTIONS = window\.SECTIONS = (\[[\s\S]*?\n\]);/)[1] + ')');
const overview = secs.map(([g, l]) => `<h2>${g}</h2><ul>${l.map(([id, n, d]) => `<li><a href="#${id}">${n}</a>: ${d}</li>`).join('')}</ul>`).join('\n') + `<h2>The 19 topics</h2><ol>${TOPICS.map(t => `<li><a href="#${t.id}">${t.title}</a>: ${t.short}</li>`).join('')}</ol>`;
fs.writeFileSync('index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Machine Learning, MATH 461</title>
<script>document.documentElement.className = "js"</script>
<meta name="description" content="Take 19 machine learning topics off the shelf: the maths, live labs, real data, working tools and exam practice.">
<meta name="claude:search" content="An interactive course website for MATH 461 machine learning. Nineteen topics sit as product boxes on shop shelves, on a wall that opens around the cursor and in a spinning ring. Each opens the maths, a live 3D lab, Python and a quiz. It also has five tools on real data, a student risk project and exam practice.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23FFC7DD'/%3E%3Cg stroke='%231B1035' stroke-width='2' fill='%23fff'%3E%3Ccircle cx='10' cy='21' r='5'/%3E%3Ccircle cx='21' cy='21' r='5'/%3E%3Ccircle cx='16' cy='11' r='5' fill='%231B1035' stroke='%23fff'/%3E%3C/g%3E%3C/svg%3E">
<style>${fonts}</style>
<style>${katexCss}</style>
<style>
${read('src/style.css')}</style>
</head>
<body>
<a class="skip" href="#view" onclick="event.preventDefault();event.stopPropagation();document.getElementById('view').focus()">Skip to content</a>
<header class="bar"><a class="brand" href="#home" aria-label="Machine Learning, home"><span>Machine Learning</span></a><nav aria-label="Main">${["Learn", "Experiment", "Apply", "About"].map(t => `<a href="#${t.toLowerCase()}">${t}</a>`).join("")}</nav></header>
<main id="view" tabindex="-1"><div class="plain-start">
<h1>Machine Learning</h1>
<p>An interactive website for MATH 461, Fundamentals of Machine Learning. Student: Sidra-tul-Muntaha, roll number BSM-23-02. Instructor: Prof. Dr. Imran Javaid. CASPAM, Bahauddin Zakariya University, Multan.</p>
<p>Purpose: to teach 19 topics through mathematics and live experiments, and to apply them in working tools on real data. The experiments run in your browser and need JavaScript.</p>
${overview}
</div></main>
<footer>2026. Sidra-tul-Muntaha</footer>
<div id="iris" hidden></div>
<script id="student-por" type="text/csv">
${csv}
</script>
${['sms-spam.tsv', 'bike-days.csv', 'wholesale.csv'].map(f => `<script type="text/plain" data-file="${f}">\n${safe(read('data/' + f)).trim()}\n</script>`).join('\n')}
${vendor.map(([i, s]) => script('lib-' + i, s)).join('\n')}
${mine}
</body>
</html>
`);
console.log((fs.statSync('index.html').size / 1e6).toFixed(2) + ' MB');
