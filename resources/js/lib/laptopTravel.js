/* Home page: the travelling laptop (#dv). The logic of public/assets/js/home2.js, unchanged in what it does,
   rewritten so it starts on the React page and stops cleanly when the page is left (no listener, timer, frame,
   observer or WebGL context is left behind).

   Desktop: it is fixed to the viewport and placed by blending the rectangles of "slots" on the page:
     hero slot  --(scroll to Services: the keyboard folds away = a monitor)-->  Services slot (while pinned)
     --(leaving Services: back to a small laptop)-->  bottom-left corner  --(near the end)-->  dock slot above the footer.
   Its screen follows: the active service, the Services panels (in step with the pinned section), the section being
   read, then "Let's build yours". Phones/tablets and reduced motion: it simply sits in the hero slot.
   The 3D model (laptop3d.js, with Three.js) is downloaded only on capable desktops, after the page has loaded.

   start({ dv, home, page }) -> cleanup.  dv: the #dv element; home: where #dv lives when it is drawn over the
   window; page: the page root (the hero, slots and sections are looked up inside it). */
import { startHeroCarousel } from './heroCarousel';
import { startWinClock } from './winClock';
import { lowEnd } from './perf';

export function startLaptop({ dv, home, page }) {
    const hero = page.querySelector('[data-h2-hero]');
    if (!dv || !hero) return () => {};

    const W = 600;                                       // the CSS laptop's own width in px (see home2.css)
    const HERO_TURN = 0;                                 // degrees of turn in the hero
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const desktop = window.matchMedia('(min-width:1001px)');
    const $ = (s, r) => (r || page).querySelector(s);
    const slots = { hero: $('[data-dv-slot=hero]'), svc: $('[data-dv-slot=services]'), dock: $('[data-dv-slot=dock]') };
    const svs = $('[data-svs]'), track = svs && $('.svs-track', svs);
    const sitePanels = svs ? svs.querySelectorAll('[data-svs-panel]') : [];
    const screens = {};
    dv.querySelectorAll('[data-scr]').forEach((s) => { screens[s.getAttribute('data-scr')] = s; });
    const panels = dv.querySelectorAll('[data-dv-panel]'), svCount = $('[data-sv-count]', dv), svProg = $('[data-sv-progress]', dv);
    const miniLabel = $('[data-mini-label]', dv), miniProg = $('[data-mini-progress]', dv);
    const miniItems = dv.querySelectorAll('[data-mi-item]'), miniDots = dv.querySelectorAll('[data-mi-dot]');
    let miniSvc = 0;
    const LABELS = { services: 'Our services', work: 'Our work', features: 'Why us', reviews: 'Reviews', faq: 'FAQ' };
    let current = '', active = -1, intro = 0, moving = false;
    let three = null;                                    // the 3D laptop once loaded; until then (or never) the CSS laptop
    let had3d = false, returning = false;                // the 3D laptop was used before / is being brought back
    const M = {};                                        // page measurements, refreshed only when the page changes size
    let raf = 0, stopped = false;
    const timers = [], intervals = [], offs = [];
    const on = (t, type, fn, opts) => { t.addEventListener(type, fn, opts); offs.push(() => t.removeEventListener(type, fn, opts)); };

    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const lerp = (a, b, t) => a + (b - a) * t;
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; };
    const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t) });
    const parts = () => page.querySelectorAll('[data-h2-part]'); // sections can arrive later (deferred data)
    function show(name) {
        if (current === name) return;
        current = name;
        for (const k in screens) screens[k].classList.toggle('on', k === name);
    }

    /* ---------- Measuring (only on load, resize and when the page height changes) ---------- */
    function measure() {
        const y = window.scrollY, top = (el) => (el ? el.getBoundingClientRect().top + y : 0);
        M.vh = window.innerHeight;
        M.heroH = hero.offsetHeight;
        M.svsTop = svs ? top(svs) : M.heroH + M.vh;
        M.trackH = track ? track.offsetHeight : 0;
        M.dockTop = slots.dock ? top(slots.dock) : M.svsTop + M.trackH + 2 * M.vh;
        M.dockH = slots.dock ? slots.dock.offsetHeight : 0;
        M.heroSlotTop = slots.hero ? top(slots.hero) : 0;
    }

    /* Services screen: the same panel as the pinned section's active one */
    function syncServices() {
        let idx = 0;
        for (let i = 0; i < sitePanels.length; i++) if (sitePanels[i].classList.contains('on')) { idx = i; break; }
        if (idx !== active) {
            active = idx;
            panels.forEach((p, i) => p.classList.toggle('on', i === idx));
            if (svCount) svCount.textContent = (idx + 1 < 10 ? '0' : '') + (idx + 1) + ' / ' + (panels.length < 10 ? '0' : '') + panels.length;
        }
        if (svProg && svs) svProg.style.setProperty('--p', parseFloat(svs.style.getPropertyValue('--pp')) || 0);
    }

    /* The small screen on the way down: the section being read, and how far along the page the laptop has come. */
    function updateMini(y, from, to) {
        const mid = M.vh / 2;
        let label = null, key = null;
        parts().forEach((p) => { if (p.getBoundingClientRect().top <= mid) { key = p.getAttribute('data-h2-part'); label = LABELS[key]; } });
        // Services (phones: a plain list): the screen names the service in view, changing as you scroll through them
        const inServices = key === 'services' && sitePanels.length > 0;
        if (screens.mini) screens.mini.classList.toggle('is-svc', inServices);
        if (inServices) {
            let best = 0, bd = Infinity;
            sitePanels.forEach((pn, i) => { const r = pn.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = i; } });
            if (best !== miniSvc) {
                miniSvc = best;
                miniItems.forEach((n, i) => n.classList.toggle('on', i === best));
                miniDots.forEach((n, i) => n.classList.toggle('on', i === best));
            }
        }
        if (label && window.t) label = window.t(label);
        if (miniLabel && label && miniLabel.textContent !== label) miniLabel.textContent = label;
        if (miniProg) miniProg.style.setProperty('--p', clamp((y - from) / Math.max(1, to - from)).toFixed(3));
    }

    /* Phones: the same journey with less on screen. It rests in the hero, then shrinks to a small laptop in the
       bottom-left corner (the robot has the right one) that tells which section you are reading, and when the
       dock comes up it lands there. No pinned Services monitor: on a phone the services are a plain list. */
    function phoneTarget(A, y, vh) {
        const D = slots.dock ? box(slots.dock) : A;
        const mw = Math.min(150, window.innerWidth * 0.38);
        const C = { x: 10, y: vh - 14 - mw * 0.64, w: mw };
        const y0 = Math.max(0, M.heroSlotTop - vh * 0.25), y1 = y0 + vh * 0.7;
        const y4 = Math.max(y1 + 1, M.dockTop - vh * 0.9);
        const y5 = Math.max(y4 + 60, M.dockTop - (vh - M.dockH) / 2 - 30);
        M.y5 = y5;
        const t = { lid: lerp(92, 0, intro), base: 0, tilt: 0, anchor: null };
        let e;
        if (y <= y0) {                                              // resting in the hero
            t.r = A; t.scr = 'site'; t.anchor = slots.hero;
            hero.classList.remove('away');
        } else if (y < y1) {                                        // leaving the hero: shrinks into the corner
            e = ease(clamp((y - y0) / (y1 - y0)));
            t.r = mix(A, C, e); t.tilt = Math.sin(e * Math.PI) * 12;
            t.scr = e > 0.45 ? 'mini' : 'site';
            hero.classList.toggle('away', e > 0.1);
        } else if (y < y4) {                                        // riding along in the corner
            t.r = C; t.scr = 'mini';
        } else if (y < y5) {                                        // landing in the dock
            e = ease(clamp((y - y4) / (y5 - y4)));
            t.r = mix(C, D, e); t.tilt = Math.sin(e * Math.PI) * -10;
            t.scr = e > 0.55 ? 'cta' : 'mini';
        } else {                                                    // landed: resting in the dock
            t.r = D; t.scr = 'cta'; t.anchor = slots.dock;
        }
        if (y >= y1) hero.classList.add('away');
        if (t.scr === 'mini') updateMini(y, y1, y4);
        return t;
    }

    /* ---------- Where the laptop should be now, from the scroll position ---------- */
    function target() {
        const vh = M.vh, y = window.scrollY;
        const A = box(slots.hero);
        if (!moving) return { r: A, lid: lerp(92, 0, intro), base: 0, tilt: 0, scr: 'site', anchor: slots.hero };
        if (!desktop.matches) return phoneTarget(A, y, vh);

        const B = slots.svc ? box(slots.svc) : A, D = slots.dock ? box(slots.dock) : A;
        const y1 = M.svsTop, y2 = y1 + Math.max(0, M.trackH - vh);
        const y0 = Math.min(y1 - 80, Math.max(M.heroH * 0.3, y1 - vh * 0.55));
        // the dock sits right under Services: from the pinned monitor the laptop goes straight to it
        const y5 = Math.max(y2 + 60, M.dockTop - (vh - M.dockH) / 2 - 30);
        M.y5 = y5;
        const t = { lid: lerp(92, 0, intro), base: 0, tilt: 0, anchor: null };
        let e;

        if (y <= y0) {                                              // resting in the hero
            t.r = A; t.scr = 'site'; t.anchor = slots.hero; t.tilt = HERO_TURN;
            hero.classList.remove('away');
        } else if (y < y1) {                                        // hero -> Services: fold into a monitor
            e = ease(clamp((y - y0) / (y1 - y0)));
            t.r = mix(A, B, e); t.base = clamp(e * 1.8); t.tilt = Math.sin(e * Math.PI) * -16 + (1 - e) * HERO_TURN;
            t.scr = e > 0.5 ? 'svc' : 'site';
            hero.classList.toggle('away', e > 0.1);
        } else if (y <= y2) {                                       // pinned: the monitor shows the services
            t.r = B; t.base = 1; t.scr = 'svc'; t.anchor = slots.svc;
        } else if (y < y5) {                                        // leaving Services: straight into the dock, folding back to a laptop
            e = ease(clamp((y - y2) / (y5 - y2)));
            t.r = mix(B, D, e); t.base = 1 - clamp(e * 1.4); t.tilt = Math.sin(e * Math.PI) * -10;
            t.scr = e > 0.5 ? 'cta' : 'svc';
        } else {                                                    // landed: resting in the dock
            t.r = D; t.scr = 'cta'; t.anchor = slots.dock;
        }
        if (y >= y1) hero.classList.add('away');
        return t;
    }

    /* Draw the pose: the 3D model if loaded, else the CSS laptop. With an anchor (a slot) the laptop sits inside
       that slot and scrolls with the page; without one it is fixed over the window. */
    function draw(p, anchor) {
        if (three) { three.apply({ x: p.x, y: p.y, w: p.w, lid: p.lid, base: p.base, tilt: p.tilt, anchor: anchor || null }); return; }
        if (anchor) {
            if (dv.parentNode !== anchor) anchor.appendChild(dv);
            dv.classList.add('is-static');
            dv.style.transform = 'scale(' + (anchor.clientWidth / W).toFixed(4) + ')';
        } else {
            if (dv.parentNode !== home) home.appendChild(dv);
            dv.classList.remove('is-static');
            dv.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) scale(' + (p.w / W).toFixed(4) + ')';
        }
        dv.style.setProperty('--lid', p.lid.toFixed(2) + 'deg');
        dv.style.setProperty('--base', p.base.toFixed(3));
        dv.style.setProperty('--tilt', p.tilt.toFixed(2) + 'deg');
    }

    /* ---------- One frame: the laptop is exactly where the scroll says (no easing, so it never lags the page) ---------- */
    function frame() {
        raf = 0;
        if (stopped) return;
        const t = target();
        // Landed in the dock the 3D laptop stays (anchored in the slot, it keeps its hover turn) and scrolls away with it.
        if (moving || three) draw({ x: t.r.x, y: t.r.y, w: t.r.w, lid: t.lid, base: t.base, tilt: t.tilt }, t.anchor);
        if (intro > 0.75) show(t.scr);
        if (t.scr === 'svc') syncServices();
    }
    const schedule = () => { if (!raf && !stopped) raf = window.requestAnimationFrame(frame); };
    const kick = schedule;

    /* ---------- Phones / reduced motion without 3D: the CSS laptop sits in the hero slot ---------- */
    function placeStatic() {
        if (dv.parentNode !== slots.hero) slots.hero.appendChild(dv);
        dv.classList.add('is-static');
        dv.style.transform = 'scale(' + (slots.hero.clientWidth / W).toFixed(4) + ')';
        dv.style.setProperty('--lid', lerp(92, 0, intro).toFixed(2) + 'deg');
        dv.style.setProperty('--base', '0');
        dv.style.setProperty('--tilt', '0deg');
    }

    function mode() {
        moving = !reduce && (desktop.matches ? !!slots.svc : !!slots.dock);
        measure();
        if (moving || three) kick();
        else {
            placeStatic();
            hero.classList.remove('away');
            if (intro > 0.75) show('site');
        }
    }

    /* ---------- Opening: shut, the lid swings up, the screen lights, the screens fan out. Runs once, with whichever
       laptop is shown, so the visitor never sees one laptop and then another. ---------- */
    let opened = false, introRaf = 0;
    function openLid() {
        if (opened || stopped) return;
        opened = true;
        intro = 0;
        dv.classList.add('ready');
        if (reduce) { intro = 1; dv.classList.add('lit'); hero.classList.add('mons'); show('site'); if (moving || three) kick(); else placeStatic(); return; }
        let start = null;
        const step = (now) => {
            if (stopped) return;
            if (start === null) start = now;
            intro = ease(clamp((now - start - 350) / 1500));
            if (intro > 0.55) hero.classList.add('mons');
            if (intro > 0.75 && !dv.classList.contains('lit')) { dv.classList.add('lit'); show('site'); }
            if (moving || three) kick(); else placeStatic();
            if (intro < 1) introRaf = window.requestAnimationFrame(step);
        };
        introRaf = window.requestAnimationFrame(step);
    }

    /* ---------- The 3D model: draws the laptop from now on; the HTML screen is mapped onto its screen ---------- */
    const screenEl = $('.dv-screen', dv), screenHome = screenEl.parentNode;
    function use3d(api) {
        if (three || stopped) { if (stopped && api) api.dispose(); return; }
        if (opened) { api.dispose(); return; } // too late: the CSS laptop has already opened, keep it
        three = api;
        had3d = true;
        dv.appendChild(screenEl);
        dv.classList.add('dv--3d');
        mode();
        openLid();
    }
    // Switch the 3D off for good measure: free the GPU, give the screen back to the plain laptop
    function release3d() {
        if (!three) return;
        const api = three;
        three = null;
        api.dispose();                                   // also takes the 3D layer (and #dv inside it) out of the page
        screenEl.style.transform = '';
        screenEl.style.visibility = '';
        screenHome.appendChild(screenEl);
        dv.classList.remove('dv--3d');
        kick();                                          // draw() puts the plain laptop into the dock's slot
    }
    function return3d() {
        returning = true;
        import('./laptop3d.js')
            .then((m) => {
                returning = false;
                if (stopped || three) return;
                const api = m.bootLaptop3D({ dv, screenEl, onLost: drop3d });
                if (!api) return;
                three = api;
                dv.appendChild(screenEl);
                dv.classList.add('dv--3d');
                kick();
            })
            .catch(() => { returning = false; });
    }
    // The GPU gave up (old or busy device): back to the CSS laptop, nothing breaks.
    function drop3d() {
        if (!three) return;
        three = null;
        screenEl.style.transform = '';
        screenEl.style.visibility = '';
        screenHome.appendChild(screenEl);
        dv.classList.remove('dv--3d');
        home.appendChild(dv);
        mode();
    }

    function can3d() {
        if (!moving) return false;
        return !lowEnd();   // slow network or weak device: keep the light CSS laptop (lib/perf.js)
    }
    let idleId = 0;
    function load3d() {
        const go = () => {
            import('./laptop3d.js')
                .then((m) => { if (stopped) return; const api = m.bootLaptop3D({ dv, screenEl, onLost: drop3d }); if (api) use3d(api); else openLid(); })
                .catch(() => openLid());
        };
        const idle = () => {
            if (stopped) return;
            idleId = (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(go, { timeout: 700 });
            // if the 3D laptop has not arrived a few seconds after the page loaded, open the CSS one instead
            timers.push(setTimeout(openLid, 6000));
        };
        if (document.readyState === 'complete') idle(); else on(window, 'load', idle, { once: true });
    }

    /* ---------- Hero carousel: a coverflow of glass screens around the laptop (lib/heroCarousel.js) ---------- */
    offs.push(startHeroCarousel({ dv, page, hero, reduce }));
    offs.push(startWinClock(dv));

    // Pause the hero's looping animations while it is off screen
    let io = null;
    if (window.IntersectionObserver) {
        io = new IntersectionObserver((es) => hero.classList.toggle('off', !es[0].isIntersecting));
        io.observe(hero);
    }

    hero.classList.add('go');           // the headline and text come in at once
    mode();
    if (can3d()) load3d(); else openLid();
    on(window, 'scroll', () => { if (moving || three) schedule(); }, { passive: true });
    on(window, 'resize', () => { measure(); if (moving || three) kick(); else placeStatic(); });
    on(desktop, 'change', mode);
    // Sections arriving later (deferred data) change the page height: measure again (once per frame at most)
    let ro = null, mq = 0;
    if (window.ResizeObserver) {
        ro = new ResizeObserver(() => { if (!mq) mq = window.requestAnimationFrame(() => { mq = 0; if (stopped) return; measure(); if (moving || three) schedule(); }); });
        ro.observe(document.body);
    }

    return function stop() {
        stopped = true;
        cancelAnimationFrame(raf);
        cancelAnimationFrame(introRaf);
        cancelAnimationFrame(mq);
        if (idleId && window.cancelIdleCallback) window.cancelIdleCallback(idleId);
        timers.forEach(clearTimeout);
        intervals.forEach(clearInterval);
        offs.forEach((f) => f());
        if (io) io.disconnect();
        if (ro) ro.disconnect();
        if (three) { three.dispose(); three = null; }
        screenHome.appendChild(screenEl);
        dv.remove();
    };
}
