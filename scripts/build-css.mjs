// Joins the ten public stylesheets into ONE minified file, public/build/app.css (run by `npm run build`).
// One request instead of ten, about 30% fewer bytes before compression. inertia.blade.php uses it when it exists and
// falls back to the separate files when it does not (for example in plain `npm run dev`), so nothing breaks either way.
// The order below is the order of the <link> tags it replaces: do not change it, later files override earlier ones.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { transform } from 'lightningcss';

const FILES = ['site', 'blade', 'home2', 'svpop', 'pagehero', 'svitem', 'briefform', 'buttons', 'faq', 'footer', 'pricing', 'legal'];
const dir = 'public/assets/css/';

let code = '';
for (const f of FILES) code += `/* ${f}.css */\n` + readFileSync(dir + f + '.css', 'utf8') + '\n';
// the bundle lives in /build, so the "../img/x.webp" paths of the originals must become absolute
code = code.replaceAll('../img/', '/assets/img/');

const out = transform({ filename: 'app.css', code: Buffer.from(code), minify: true });
mkdirSync('public/build', { recursive: true });
writeFileSync('public/build/app.css', out.code);
const kb = (n) => (n / 1024).toFixed(1) + ' KB';
console.log(`app.css: ${kb(Buffer.byteLength(code))} -> ${kb(out.code.length)} (${FILES.length} files in one)`);
