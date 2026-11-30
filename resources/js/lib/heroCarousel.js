/* The hero's carousel (home and inner pages): a coverflow of glass screens [data-cv] around the laptop, and the
   laptop screen's own cards ([data-sl-track] > [data-sl-card]) in step with it.
   Glass screens: place d = -2..2 around the laptop (0 = inside the laptop: it slides in behind the glass and fades,
   while the laptop screen shows that card). A step moves every screen one place to the left.
   The laptop screen's cards: .on slides in from the right, .out slides away left.
   It waits while the mouse is on the stage, the hero is off screen or scrolled away, or the tab is hidden.
   startHeroCarousel({ dv, page, hero, reduce }) -> cleanup. */
export function startHeroCarousel({ dv, page, hero, reduce }) {
    const tracks = Array.prototype.map.call(dv.querySelectorAll('[data-sl-track]'), (tr) => ({
        off: parseInt(tr.getAttribute('data-sl-track'), 10) || 0, cards: tr.querySelectorAll('[data-sl-card]'),
    }));
    const ring = page.querySelectorAll('[data-cv]');
    const dots = dv.querySelectorAll('[data-sl-dot]'), stage = page.querySelector('[data-h2-stage]');
    const n = tracks.length ? tracks[0].cards.length : ring.length;
    let idx = 0, paused = false, parkTimer = 0, intervalId = 0;
    if (n === 1) { tracks.forEach((tr) => tr.cards[0].classList.add('on')); dots.forEach((d) => d.classList.add('on')); }
    if (n < 2) return () => {};

    function place(first) {
        ring.forEach((c, k) => {
            let d = ((k - idx) % n + n) % n;
            if (d > n / 2) d -= n;
            const a = Math.abs(d), prev = c._d;
            // a screen going round from one end to the other jumps there hidden instead of flying across
            const wrap = !first && prev !== undefined && Math.abs(d - prev) > 1;
            if (wrap) { c.classList.add('jump'); c.style.opacity = '0'; }
            c.style.setProperty('--d', d);
            c.style.setProperty('--a', a);
            c.style.setProperty('--s', d === 0 ? 0 : d > 0 ? 1 : -1);
            c.style.zIndex = 10 - a;
            c.setAttribute('aria-hidden', a === 0 || a > 2 ? 'true' : 'false');
            c.tabIndex = a === 1 ? 0 : -1;
            const op = a === 0 ? 0 : a === 1 ? 1 : a === 2 ? 0.5 : 0;
            if (wrap) { void c.offsetWidth; c.classList.remove('jump'); requestAnimationFrame(() => { c.style.opacity = op; }); }
            else c.style.opacity = op;
            c._d = d;
        });
    }
    function go(i, first) {
        idx = ((i % n) + n) % n;
        place(first);
        tracks.forEach((tr) => {
            const want = ((idx + tr.off) % n + n) % n;
            tr.cards.forEach((c, k) => {
                const was = c.classList.contains('on');
                c.classList.toggle('on', k === want);
                c.classList.toggle('out', !first && was && k !== want);
            });
        });
        dots.forEach((d, k) => d.classList.toggle('on', k === idx));
        // once a card has slid away, park it back on the right (hidden) so it can come in from the right again
        clearTimeout(parkTimer);
        parkTimer = setTimeout(() => {
            tracks.forEach((tr) => tr.cards.forEach((c) => { if (!c.classList.contains('on')) c.classList.remove('out'); }));
        }, 650);
    }
    go(0, true);

    const enter = () => { paused = true; }, leave = () => { paused = false; };
    if (stage) { stage.addEventListener('mouseenter', enter); stage.addEventListener('mouseleave', leave); }
    intervalId = window.setInterval(() => {
        if (paused || document.hidden || hero.classList.contains('off') || hero.classList.contains('away')) return;
        go(idx + 1);
    }, reduce ? 5000 : 2200); // a step every 2.2 s

    return () => {
        clearInterval(intervalId);
        clearTimeout(parkTimer);
        if (stage) { stage.removeEventListener('mouseenter', enter); stage.removeEventListener('mouseleave', leave); }
    };
}
