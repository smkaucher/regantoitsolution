/* Home page campaign pop-up (Admin > Campaigns). Data comes from <script id="campaign-data"> (see
   resources/views/partials/campaign-popup.blade.php). Plain JavaScript, no build step.
   - Shows in the middle of the home page ("/") only, after the delay set in the admin.
   - The site changes pages without a reload (Inertia), so it listens for "inertia:navigate": leaving "/" removes
     the pop-up, coming back to "/" can show it again.
   - How often a visitor sees it is kept in the browser (localStorage / sessionStorage) per campaign. Editing a
     campaign in the admin changes its version ("v"), so everyone sees the new one. A preview ignores all of that. */
(function () {
    var node = document.getElementById('campaign-data');
    if (!node) return;
    var c;
    try { c = JSON.parse(node.textContent); } catch (e) { return; }
    if (!c || !c.title) return;

    var KEY = 'cmp:' + c.id + ':' + c.v;
    var DAY = 24 * 60 * 60 * 1000;
    var timer = null, root = null, opener = null, shownThisLoad = false;

    function store(kind) { try { return window[kind]; } catch (e) { return null; } }
    function read(s, k) { try { return s && s.getItem(k); } catch (e) { return null; } }
    function write(s, k, v) { try { s && s.setItem(k, v); } catch (e) { /* private mode: just show it again next time */ } }

    function allowed() {
        if (c.preview) return true;
        if (c.frequency === 'always') return !shownThisLoad;
        if (c.frequency === 'session') return !read(store('sessionStorage'), KEY);
        if (c.frequency === 'once') return !read(store('localStorage'), KEY);
        var last = parseInt(read(store('localStorage'), KEY), 10);   // daily
        return !last || Date.now() - last > DAY;
    }
    function remember() {
        shownThisLoad = true;
        if (c.preview) return;
        if (c.frequency === 'session') write(store('sessionStorage'), KEY, '1');
        else if (c.frequency === 'once' || c.frequency === 'daily') write(store('localStorage'), KEY, String(Date.now()));
    }

    function isHome() { return location.pathname === '/' || location.pathname === ''; }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }

    function close() {
        if (!root) return;
        document.removeEventListener('keydown', onKey, true);
        document.documentElement.classList.remove('cmp-lock');
        var r = root; root = null;
        r.classList.remove('is-in');
        setTimeout(function () { r.remove(); }, 220);
        if (opener && opener.focus) { try { opener.focus(); } catch (e) {} }
    }

    function onKey(e) {
        if (!root) return;
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key !== 'Tab') return;
        var f = root.querySelectorAll('a[href],button');            // keep Tab inside the pop-up
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function build() {
        opener = document.activeElement;
        root = el('div', 'cmp');
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-labelledby', 'cmpTitle');
        root.addEventListener('mousedown', function (e) { if (e.target === root) close(); });

        var card = el('div', 'cmp-card');
        var box = el('div', 'cmp-box');
        var x = el('button', 'cmp-x', '×');
        x.type = 'button';
        x.setAttribute('aria-label', (window.t && window.t('Close')) || 'Close');
        x.addEventListener('click', close);
        box.appendChild(x);

        var hasBtn = !!(c.button && c.button.text && c.button.url);
        var head, h = el('h2', 'cmp-title', c.title);
        h.id = 'cmpTitle';
        if (c.image) {                                   // picture on top, title goes in the stub
            head = el('div', 'cmp-head');
            var img = document.createElement('img');
            img.src = c.image; img.alt = ''; img.decoding = 'async';
            img.addEventListener('load', notch);
            head.appendChild(img);
        } else {                                         // no picture: the title is the head
            head = el('div', 'cmp-head is-title');
            head.appendChild(h);
        }
        box.appendChild(head);

        var stub = null;
        if (c.image || c.body || hasBtn) {
            stub = el('div', 'cmp-stub');
            var copy = el('div', 'cmp-copy');
            if (c.image) copy.appendChild(h);
            if (c.body) copy.appendChild(el('p', 'cmp-text', c.body));
            stub.appendChild(copy);
            if (hasBtn) {
                var act = el('div', 'cmp-act');
                var a = el('a', 'cmp-btn');
                a.appendChild(el('span', null, c.button.text));
                a.appendChild(el('i', 'cmp-chev'));
                a.href = c.button.url;
                if (/^https?:\/\//i.test(c.button.url) && c.button.url.indexOf(location.origin) !== 0) { a.target = '_blank'; a.rel = 'noopener'; }
                a.addEventListener('click', function () { if (a.target !== '_blank') close(); });
                act.appendChild(a);
                stub.appendChild(act);
            }
            box.appendChild(stub);
        } else {
            box.classList.add('is-bare');
        }
        if (c.preview) box.appendChild(el('div', 'cmp-prev', 'Preview: visitors will not see this label'));

        // the half-circle notches sit on the tear line, wherever the picture ends
        function notch() { if (stub) box.style.setProperty('--cut', (stub.offsetTop + 1) + 'px'); }
        window.addEventListener('resize', notch);
        card.appendChild(box);
        root.appendChild(card);
        document.body.appendChild(root);
        document.documentElement.classList.add('cmp-lock');
        document.addEventListener('keydown', onKey, true);
        requestAnimationFrame(function () { notch(); root && root.classList.add('is-in'); x.focus({ preventScroll: true }); });
    }

    // Fetch the picture in the background while the delay runs, so it is ready the moment the pop-up opens.
    var warmed = false;
    function warm() {
        if (warmed || !c.image) return;
        warmed = true;
        var go = function () { var i = new Image(); i.decoding = 'async'; i.src = c.image; };
        if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
    }

    function check() {
        clearTimeout(timer);
        if (!isHome()) { close(); return; }
        if (root || !allowed()) return;
        warm();
        timer = setTimeout(function () {
            if (!isHome() || root || !allowed()) return;
            remember();
            build();
        }, Math.max(0, c.delay || 0) * 1000);
    }

    document.addEventListener('inertia:navigate', check);
    window.addEventListener('popstate', function () { setTimeout(check, 0); });
    check();
})();
