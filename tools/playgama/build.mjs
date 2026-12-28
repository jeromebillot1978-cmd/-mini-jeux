// Construit la version Playgama : node tools/playgama/build.mjs  ->  dist/playgama/ et dist/nova-party-playgama.zip
// Avant : npm i --no-save acorn. Anglais par défaut, français si la plateforme le demande.
import fs from 'fs'; import { execSync } from 'child_process'; import { js, html } from './i18n.mjs';
const R = new URL('../../', import.meta.url).pathname, O = R + 'dist/playgama/', T = R + 'tools/playgama/', rd = (f) => fs.readFileSync(R + f, 'utf8'), wr = (f, s) => { fs.mkdirSync((O + f).replace(/[^/]*$/, ''), { recursive: true }); fs.writeFileSync(O + f, s); };
fs.rmSync(O, { recursive: true, force: true });
const read = (f) => Object.fromEntries(fs.readFileSync(T + f, 'utf8').split('\n').filter(Boolean).map((l) => { const a = l.split('\t'); if (a.length !== 2) throw Error('ligne invalide : ' + l); return a; })), EN = read('en.tsv'), PIC = read('images.tsv');
const files = (d) => fs.readdirSync(R + d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const src = files('js').filter((f) => !f.startsWith('js/culture/')); const miss = new Set();
const min = (s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/\n{2,}/g, '\n');
const page = rd('index.html'); const body = page.match(/<body>([^]*)<\/body>/)[1].replace(/<script[^]*?<\/script>|<noscript>[^]*?<\/noscript>/g, '').replace(/<main id="culture"[^]*?<\/main>/, '<main id="culture" class="screen" hidden></main>').replace(/<a [^>]*data-to="s-culture">[^<]*<\/a>/, '').replace(/<section id="s-culture">[^]*?<\/section>/, '').trim();
for (const lang of ['en', 'fr']) { const D = lang === 'en' ? EN : {}, no = lang === 'en' ? miss : new Set(), d = `js-${lang}/`;
  for (const f of src) { const s = f === 'js/platform.js' ? fs.readFileSync(T + 'platform.js', 'utf8') : rd(f); wr(f.replace('js/', d), min(js(s, D, no, f))); }
  wr(d + 'culture/index.js', 'export const CULTURE = [], cultureById = {}; export const startCulture = () => {}, stopCulture = () => {};\n'); // jeux de culture absents de cette version
  wr(d + 'body.js', `export const body = ${JSON.stringify(html(body, D, no))};\n`);
  // la page web décrit la culture : on retire ce qui s'y rapporte
  let a = fs.readFileSync(O + d + 'app.js', 'utf8'); for (const [x, y] of [["$('#s-culture').hidden = $('.jump [data-to=s-culture]').hidden = !plat.culture; ", ''], ["$('#c-back').onclick = () => go('');", ''], ["import { LEVELS } from '../data/levels.js';", `import { LEVELS } from '../data/levels-${lang}.js';`]]) { if (!a.includes(x)) throw Error('app.js a changé : ' + x); a = a.replace(x, y); } a = a.replace(/^\s*\$\('#culture-list'\)\.innerHTML = .*$/m, ''); if (a.includes('culture-list')) throw Error('app.js : liste de culture'); fs.writeFileSync(O + d + 'app.js', a); }
if (miss.size) { console.error('Textes sans traduction :\n' + [...miss].join('\n')); process.exit(1); }
// niveaux : noms des images traduits, et images à thème religieux ou d'alcool remplacées (règle 4.1.3)
const { LEVELS } = await import(R + 'data/levels.js'); const BAN = ['Mosquée', 'Église', 'Chope'], ok = LEVELS.nonogramme.filter((l) => !BAN.includes(l.t)).slice(60); let k = 0; const L = { ...LEVELS, nonogramme: LEVELS.nonogramme.map((l) => (BAN.includes(l.t) ? ok.filter((x) => x.w === l.w && x.h === l.h)[k++] || ok[k++] : l)) };
for (const lang of ['en', 'fr']) wr(`data/levels-${lang}.js`, 'export const LEVELS = ' + JSON.stringify({ ...L, nonogramme: L.nonogramme.map((l) => { if (lang === 'en' && !PIC[l.t]) throw Error('image sans traduction : ' + l.t); return { ...l, t: lang === 'en' ? PIC[l.t] : l.t === 'Croix' ? 'Plus' : l.t }; }) }) + ';\n');
for (const f of [...files('css'), ...files('fonts'), ...files('vendor'), ...files('snd')]) { fs.mkdirSync((O + f).replace(/[^/]*$/, ''), { recursive: true }); fs.copyFileSync(R + f, O + f); }
const CUL = ['quiz', 'carte', 'drapeaux', 'vf', 'echelle', 'chrono', 'capitales', 'duel']; fs.mkdirSync(O + 'img', { recursive: true }); for (const f of files('img')) if (!CUL.some((c) => f === `img/${c}.webp`)) fs.copyFileSync(R + f, O + f);
fs.copyFileSync(T + 'boot.js', O + 'boot.js'); fs.copyFileSync(T + 'playgama-bridge-config.json', O + 'playgama-bridge-config.json');
const first = ['app', 'meta', 'platform', 'sound', 'board', 'icons', 'solvers', 'skin', 'games/index', 'games/deduction', 'games/liaison', 'action/index', 'action/engine', 'sim/index', 'culture/index', 'body', 'hits/index', 'hits/kit', 'hits/course', 'sim/util', 'sim/g3'].map((f) => `js/${f}.js`).concat(['vendor/three.module.min.js', 'css/style.css', 'fonts/bricolage.woff2', 'fonts/instrument.woff2', 'img/course.webp']);
wr('index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<script src="https://bridge.playgama.com/v2/stable/playgama-bridge.js"></script>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#10272b">
<title>Nova Party</title>
<link rel="stylesheet" href="css/style.css">
<style>#boot{position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:22px;background:#10272b;color:#f3ecdc;font:800 44px Bricolage,system-ui,sans-serif}#boot i{width:220px;height:12px;border-radius:6px;background:#0a1b1f;overflow:hidden}#boot u{display:block;height:100%;width:0;background:#f0b43c;transition:width .15s}</style>
</head>
<body>
<script>window.NP_FILES = ${JSON.stringify(first)};</script>
<script src="boot.js"></script>
</body>
</html>
`);
for (const f of files('dist/playgama')) if (/\.(js|html|css|json)$/.test(f) && !f.includes('vendor/') && /localStorage|sessionStorage|indexedDB|document\.cookie|'Escape'/.test(rd(f))) throw Error('interdit par Playgama : ' + f);
const zip = R + 'dist/nova-party-playgama.zip'; fs.rmSync(zip, { force: true }); execSync(`cd ${O} && zip -qr9 ${zip} .`); console.log('OK', files('dist/playgama').length, 'fichiers', (fs.statSync(zip).size / 1e6).toFixed(2) + ' Mo');
