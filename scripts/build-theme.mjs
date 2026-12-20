// Builds the "Doomsday" theme (Admin > Site settings > Website theme) into ONE file, public/build/theme-doomsday.css.
// Run by `npm run build`, after build-css.mjs.
//
// Part 1 is generated: every rule of the ten public stylesheets that sets a colour is copied, with only its colour
// declarations, under `html[data-theme=doomsday]`, and each colour is turned dark-and-green:
//   backgrounds: light -> near-black green, blue -> green;  text: dark -> light, blue -> bright green;
//   borders: light -> a thin green line;  shadows: blue -> black-green.
// So every page, including ones added later, follows the theme without hand-written rules for each.
// Part 2 is public/assets/css/doomsday.css, written by hand: the ruins background, lightning, embers, metallic
// headings, glowing buttons. It comes last, so it wins over the generated part.
// The Basic theme never loads this file, so Basic stays exactly as the stylesheets are.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import postcss from 'postcss';
import { transform } from 'lightningcss';

const FILES = ['site', 'blade', 'home2', 'svpop', 'pagehero', 'svitem', 'briefform', 'buttons', 'faq', 'footer', 'pricing', 'legal', 'campaign'];
const dir = 'public/assets/css/';
const SCOPE = 'html[data-theme=doomsday]';
const GREEN = 145; // hue of the theme's green

/* ---------- colours ---------- */
const COLOR_RE = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{4}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black)\b/gi;

function parse(c) {
    c = c.toLowerCase();
    if (c === 'white') return [255, 255, 255, 1];
    if (c === 'black') return [0, 0, 0, 1];
    if (c[0] === '#') {
        let h = c.slice(1);
        if (h.length <= 4) h = [...h].map((x) => x + x).join('');
        const n = (i) => parseInt(h.slice(i, i + 2), 16);
        return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
    }
    const nums = c.slice(c.indexOf('(') + 1, -1).split(/[\s,/]+/).filter(Boolean);
    const v = nums.map((x, i) => (x.endsWith('%') ? (i < 3 && c.startsWith('rgb') ? parseFloat(x) * 2.55 : parseFloat(x) / 100) : parseFloat(x)));
    if (c.startsWith('hsl')) return [...hslToRgb(v[0], v[1], v[2]), v[3] ?? 1];
    return [v[0], v[1], v[2], v[3] ?? 1];
}
function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
}
function hslToRgb(h, s, l) {
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [f(0) * 255, f(8) * 255, f(4) * 255];
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out = (h, s, l, a) => {
    const [r, g, b] = hslToRgb(((h % 360) + 360) % 360, clamp(s), clamp(l)).map(Math.round);
    return a >= 1 ? '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('') : `rgba(${r},${g},${b},${+a.toFixed(3)})`;
};
const isBlue = (h, s) => s > 0.12 && h >= 160 && h <= 260;

// kind: bg | text | line | shadow | accent
function mapColor(c, kind) {
    const [r, g, b, a] = parse(c);
    let [h, s, l] = rgbToHsl(r, g, b);
    const blue = isBlue(h, s), gray = s <= 0.12 || (s < 0.3 && (l > 0.85 || l < 0.15));
    const hue = blue || gray ? GREEN : h; // reds, golds, greens keep their own hue
    switch (kind) {
        case 'bg':
            if (l > 0.85) return out(GREEN, 0.32, 0.045 + (1 - l) * 0.55, a);   // white -> #08100c, pale tints a bit lighter
            if (l > 0.6) return out(hue, gray ? 0.25 : 0.4, 0.1 + (1 - l) * 0.25, a);
            if (gray || l < 0.2) return out(GREEN, gray ? 0.2 : 0.45, l * 0.6 + 0.02, a); // navy / near-black -> black-green
            return out(hue, blue ? Math.max(s, 0.6) : s, blue ? clamp(l * 0.95, 0.26, 0.42) : l, a); // accent blue -> green
        case 'text':
            if (gray) return out(GREEN, 0.14, l < 0.55 ? 0.93 - l * 0.55 : Math.max(l, 0.86), a);
            if (blue) return out(GREEN, Math.max(s, 0.7), clamp(l < 0.5 ? 0.58 : l, 0.55, 0.9), a);
            return out(h, s, l < 0.35 ? 0.65 : l, a);
        case 'line':
            if (l > 0.7 || gray) return out(GREEN, 0.7, 0.5, Math.min(a, 1) * 0.22);
            return out(hue, Math.max(s, 0.6), clamp(l, 0.3, 0.55), a);
        case 'shadow':
            if (l > 0.8) return out(GREEN, 0.4, 0.8, a * 0.12);
            return out(GREEN, blue ? 0.6 : 0.3, Math.min(l, 0.08), a);
        default: // accent: svg fill/stroke, custom properties, anything else
            if (blue) return out(GREEN, Math.max(s, 0.6), clamp(l, 0.4, 0.6), a);
            if (gray) return out(GREEN, 0.15, l, a);
            return out(h, s, l, a);
    }
}

function kindOf(prop) {
    // custom properties: guess the use from the name (--ink is the text colour, --paper a background, ...)
    if (prop.startsWith('--')) {
        if (/ink|text|dim|mute|muted|body|head|title/.test(prop)) return 'text';
        if (/paper|lav|soft|canvas|bg|surface|card|cream|pale|deep/.test(prop)) return 'bg';
        if (/line|border|rule/.test(prop)) return 'line';
        if (/shadow/.test(prop)) return 'shadow';
        return 'accent';
    }
    if (/^background|^mask/.test(prop)) return 'bg';
    if (/^(color|-webkit-text-fill-color|caret-color|text-decoration|-webkit-text-stroke|column-rule-color)/.test(prop)) return 'text';
    if (/^(border|outline)/.test(prop)) return 'line';
    if (/shadow|^filter|^-webkit-filter/.test(prop)) return 'shadow';
    return 'accent';
}
const mapValue = (value, prop) => value.replace(COLOR_RE, (c) => mapColor(c, kindOf(prop)));

/* ---------- rules ---------- */
const scope = (sel) => sel.split(',').map((s) => {
    s = s.trim();
    if (/^(:root|html)\b/.test(s)) return s.replace(/^(:root|html)/, SCOPE);
    return SCOPE + ' ' + s;
}).join(',');

const COLOR_PROP = /color|background|border|outline|shadow|fill|stroke|filter|^--|text-decoration|caret|mask/;
const root = postcss.root();
const keyframeNames = new Set();

for (const f of FILES) {
    const css = postcss.parse(readFileSync(dir + f + '.css', 'utf8').replaceAll('../img/', '/assets/img/'));

    // keyframes with colours get a "dd-" copy; rules that use them are pointed at the copy below
    css.walkAtRules(/keyframes$/, (at) => {
        let has = false;
        at.walkDecls((d) => { if (COLOR_RE.test(d.value)) has = true; COLOR_RE.lastIndex = 0; });
        if (!has) return;
        keyframeNames.add(at.params.trim());
        const copy = at.clone({ params: 'dd-' + at.params.trim() });
        copy.walkDecls((d) => { d.value = mapValue(d.value, d.prop); });
        root.append(copy);
    });

    css.walkRules((rule) => {
        if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
        const decls = [];
        rule.each((d) => {
            if (d.type !== 'decl') return;
            const hasColor = COLOR_RE.test(d.value); COLOR_RE.lastIndex = 0;
            if (hasColor && COLOR_PROP.test(d.prop)) decls.push(d.clone({ value: mapValue(d.value, d.prop) }));
        });
        if (!decls.length) return;
        const copy = postcss.rule({ selector: scope(rule.selector) });
        decls.forEach((d) => copy.append(d));
        // keep the rule inside its @media / @supports
        let node = copy, p = rule.parent;
        while (p && p.type === 'atrule') { const w = p.clone({ nodes: [] }); w.append(node); node = w; p = p.parent; }
        root.append(node);
    });
}

// second pass: animations that use a re-coloured keyframe now use the "dd-" copy
const rename = [];
for (const f of FILES) {
    postcss.parse(readFileSync(dir + f + '.css', 'utf8')).walkDecls(/^animation(-name)?$/, (d) => {
        if (d.parent.type !== 'rule' || (d.parent.parent.type === 'atrule' && /keyframes$/.test(d.parent.parent.name))) return;
        let changed = false;
        const v = d.value.replace(/[\w-]+/g, (w) => (keyframeNames.has(w) ? ((changed = true), 'dd-' + w) : w));
        if (!changed) return;
        const copy = postcss.rule({ selector: scope(d.parent.selector) });
        copy.append(d.clone({ value: v }));
        let node = copy, p = d.parent.parent;
        while (p && p.type === 'atrule') { const w = p.clone({ nodes: [] }); w.append(node); node = w; p = p.parent; }
        rename.push(node);
    });
}
rename.forEach((n) => root.append(n));

const generated = root.toString();
const hand = readFileSync(dir + 'doomsday.css', 'utf8').replaceAll('../img/', '/assets/img/');
const code = `/* generated from the site stylesheets */\n${generated}\n/* doomsday.css */\n${hand}`;
const min = transform({ filename: 'theme-doomsday.css', code: Buffer.from(code), minify: true });
mkdirSync('public/build', { recursive: true });
writeFileSync('public/build/theme-doomsday.css', min.code);
console.log(`theme-doomsday.css: ${(min.code.length / 1024).toFixed(1)} KB (${keyframeNames.size} keyframes re-coloured)`);
