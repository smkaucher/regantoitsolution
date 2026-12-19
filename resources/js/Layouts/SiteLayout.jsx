/* The frame of every React public page: the same top bar, navbar, footer and chat buttons as
   resources/views/layouts/app.blade.php. It stays mounted while Inertia changes pages, so the chat keeps its
   state; page content goes in <main>. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Icon from '../Components/Icon';
import { initAiChat } from '../lib/aiChat';
import ServicePop from '../Components/ServicePop';
import { initServicePop } from '../lib/servicePop';
import { initLinks } from '../lib/links';
import { watchTranslations } from '../lib/translate';
import { slowNet } from '../lib/perf';

const url = (p) => p; // same-site paths; kept as a function so links read like the Blade url() calls

/* Round flags drawn as SVG (Windows shows flag emoji as two letters): England for English, Bangladesh for Bangla. */
const FlagEn = () => (
    <svg className="rg-flag" viewBox="10 0 40 40" width="26" height="26" aria-hidden="true" focusable="false">
        <clipPath id="fl-en"><circle cx="30" cy="20" r="20" /></clipPath>
        <g clipPath="url(#fl-en)">
            <rect x="0" width="60" height="40" fill="#012169" />
            <path d="M0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="7" />
            <path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="2.6" />
            <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="11" />
            <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="6.5" />
        </g>
    </svg>
);
const FlagBd = () => (
    <svg className="rg-flag" viewBox="10 0 40 40" width="26" height="26" aria-hidden="true" focusable="false">
        <clipPath id="fl-bd"><circle cx="30" cy="20" r="20" /></clipPath>
        <g clipPath="url(#fl-bd)">
            <rect x="0" width="60" height="40" fill="#006a4e" />
            <circle cx="27" cy="20" r="11" fill="#f42a41" />
        </g>
    </svg>
);

function Navbar({ site, navServices, locale, path }) {
    const hd = useRef(null), nav = useRef(null), menu = useRef(null);
    const bn = locale === 'bn';
    const over = 'rg-hd--over rg-hd--h2'; // every page opens with the photo hero, so the bar floats over it

    useEffect(() => {
        const h = hd.current, n = nav.current, m = menu.current;
        const wide = window.matchMedia('(min-width:1181px)');
        const onMenu = () => {
            const open = !h.classList.contains('menu-open');
            h.classList.toggle('menu-open', open);
            m.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        // Wide screens: if the links don't fit between the logo and the buttons, use the menu button (.rg-tight).
        const fit = () => {
            if (!wide.matches) { h.classList.remove('rg-tight'); return; }
            const wasOpen = h.classList.contains('menu-open');
            h.classList.remove('rg-tight');
            const tight = n.scrollWidth > n.clientWidth + 1;
            h.classList.toggle('rg-tight', tight);
            if (!tight && wasOpen) { h.classList.remove('menu-open'); m.setAttribute('aria-expanded', 'false'); }
        };
        const onScroll = () => h.classList.toggle('stuck', window.scrollY > 10);
        m.addEventListener('click', onMenu);
        window.addEventListener('resize', fit);
        window.addEventListener('load', fit);
        window.addEventListener('scroll', onScroll, { passive: true });
        fit();
        onScroll();
        return () => {
            m.removeEventListener('click', onMenu);
            window.removeEventListener('resize', fit);
            window.removeEventListener('load', fit);
            window.removeEventListener('scroll', onScroll);
        };
    }, [navServices.length]);

    // a page change closes the mobile menu
    useEffect(() => {
        hd.current.classList.remove('menu-open');
        menu.current.setAttribute('aria-expanded', 'false');
    }, [path]);

    const on = (test) => (test ? ' on' : '');
    return (
        <header className={'rg-hd ' + over} id="rgHd" ref={hd}>
            <div className="rg-in">
                <a className="rg-logo" href={url('/')}>
                    <img src="/assets/img/logo.svg" alt="Reganto IT Solution" width="1232" height="232" />
                </a>
                <nav className="rg-nav" id="rgNav" aria-label="Main" ref={nav}>
                    {navServices.map((s) => (
                        <a key={s.slug} className={'rg-lk' + on(path.startsWith('/services/' + s.slug))} href={url('/services/' + s.slug)}>{s.title}</a>
                    ))}
                    <a className={'rg-lk rg-lk--blue' + on(path === '/pricing')} href={url('/pricing')}>Pricing</a>
                </nav>
                <div className="rg-act">
                    {/* a full page load: the language is chosen on the server */}
                    {/* a switch: the round flag of the language you are reading sits at one end; a click slides it across, then the page reloads in the other language */}
                    <a className={'rg-lang' + (bn ? ' is-bn' : '')} href={'/lang/' + (bn ? 'en' : 'bn')} role="switch" aria-checked={bn} aria-label="Switch language" title={bn ? 'Switch to English' : 'বাংলায় দেখুন'} hrefLang={bn ? 'en' : 'bn'}
                        onClick={(e) => { const a = e.currentTarget; if (a.classList.contains('go') || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); a.classList.add('go'); a.classList.toggle('is-bn'); setTimeout(() => { window.location.href = a.getAttribute('href'); }, 260); }}>
                        <span className="rg-knob">{bn ? <FlagBd /> : <FlagEn />}</span>
                    </a>
                    <a className="rg-quote" href={url('/contact') + '#brief'}>Start a project <Icon name="arrow-circle" size="16" /></a>
                    <button type="button" className="rg-menu" id="rgMenu" ref={menu} aria-label="Menu" aria-expanded="false" aria-controls="rgNav"><span></span></button>
                </div>
            </div>
        </header>
    );
}

/* The footer. Its background is a looping video (/assets/video/footer.mp4, a copy of the Video & Motion Graphics demo).
   The video is lazy: the <video> has no src until the footer is about to scroll into view, it pauses when the footer
   leaves the screen, and it is never loaded for visitors who ask for reduced motion or Data Saver. Until it plays, the
   dark gradient behind it is all that shows, so nothing jumps. */
function Footer({ site, navServices, legalLinks = [], year }) {
    const root = useRef(null), vid = useRef(null);
    const soc = [['Facebook', 'facebook', site.facebook], ['Instagram', 'instagram', site.instagram], ['YouTube', 'youtube', site.youtube],
        ['TikTok', 'tiktok', site.tiktok], ['LinkedIn', 'linkedin', site.linkedin]];
    const tel = (site.phone || '').replace(/[^\d+]/g, '');

    useEffect(() => {
        const el = root.current, v = vid.current;
        if (!el || !v || !('IntersectionObserver' in window)) return;
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
        if (calm) return;
        const shown = () => v.classList.add('on');
        v.addEventListener('playing', shown);
        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting) {
                if (!v.getAttribute('src')) { v.src = '/assets/video/footer.mp4'; v.load(); }
                const p = v.play(); if (p && p.catch) p.catch(() => {});
            } else if (v.getAttribute('src')) {
                v.pause();
            }
        }, { rootMargin: '400px 0px 0px 0px' });
        io.observe(el);
        return () => { io.disconnect(); v.removeEventListener('playing', shown); };
    }, []);

    return (
        <footer className="ft" id="contact">
            {/* the video plays only behind this top box; everything below it sits on the flat footer colour */}
            <div className="ft-hero" ref={root}>
            <video className="ft-video" ref={vid} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
            <div className="ft-shade" aria-hidden="true"></div>
            <div className="ft-hero-in">
                <div className="ft-top">
                    <div className="ft-ask">
                        <h2>Let’s build something bold, together.</h2>
                        <p>Book a free 15-minute strategy call with our expert team in Dhaka, serving clients worldwide, and get personalized guidance in minutes.</p>
                        <div className="ft-actions">
                            <a className="ft-btn" href={site.book_call_url || url('/contact')}>Book your free strategy call <Icon name="arrow-right" /></a>
                            <a className="ft-btn ghost" href={url('/services')}>View services <Icon name="layers" /></a>
                        </div>
                        <ul className="ft-keys">
                            <li><Icon name="shield" size="16" /> Privacy-first</li>
                            <li><Icon name="sparkle" size="16" /> Modern UI</li>
                            <li><Icon name="rocket" size="16" /> Fast delivery</li>
                        </ul>
                    </div>
                    <aside className="ft-talk">
                        <div className="ft-talk-head"><i><Icon name="star" size="20" /></i><div><b>Talk to an expert</b><small>We reply within 30 minutes</small></div></div>
                        <a href={'mailto:' + (site.email || '')}><Icon name="mail" /><span><small>Email us</small>{site.email || ''}</span></a>
                        <a href={'tel:' + tel}><Icon name="phone" /><span><small>Call now</small>{site.phone || ''}</span></a>
                        <a href={site.whatsapp || '#'} target="_blank" rel="noreferrer"><Icon name="whatsapp" /><span><small>WhatsApp</small>Message us</span></a>
                        <p className="ft-live">Available 24/7</p>
                    </aside>
                </div>
            </div>
            </div>
            <div className="ft-in">
                <div className="ft-cols">
                    <div className="ft-brand">
                        <img src="/assets/img/logo.svg" alt="Reganto IT Solution" width="1232" height="232" />
                        <p className="ft-tag">One studio.<br />Every digital<br />possibility.</p>
                        <div className="ft-soc">
                            {soc.map(([n, ic, href]) => href && (
                                <a key={ic} href={href} aria-label={n} title={n} target="_blank" rel="noreferrer"><Icon name={ic} /></a>
                            ))}
                        </div>
                    </div>
                    <nav aria-label="Quick links">
                        <h4>Quick links</h4>
                        <a href={url('/')}>Home</a>
                        <a href={url('/projects')}>Projects</a>
                        <a href={url('/about')}>About</a>
                        <a href={url('/team')}>Team</a>
                        <a href={url('/pricing')}>Pricing</a>
                        <a href={url('/contact')}>Book a service</a>
                    </nav>
                    <nav aria-label="Services">
                        <h4>Services</h4>
                        {navServices.map((s) => <a key={s.slug} href={url('/services/' + s.slug)}>{s.title}</a>)}
                    </nav>
                    <div>
                        <h4>Find us</h4>
                        <a href={'mailto:' + (site.email || '')}><small className="ft-lbl">Email</small>{site.email || ''}</a>
                        <a href={'tel:' + tel}><small className="ft-lbl">Contact number</small>{site.phone || ''}</a>
                        <a href={site.map_url} target="_blank" rel="noreferrer"><small className="ft-lbl">Address</small>{site.address || site.address_fallback}</a>
                    </div>
                </div>
                <div className="ft-bar"><div className="ft-copy"><small>{'© ' + year + ' ' + (site.footer_text || 'Reganto IT Solution. All Rights Reserved.')}</small>{legalLinks.map((l) => <a key={l.url} href={url(l.url)}>{l.title}</a>)}</div><span className="ft-bar-links"><a href={url('/contact')}>Contact</a><a href={url('/team')}>Team</a></span></div>
            </div>
        </footer>
    );
}

/* The AI robot in the bottom-right corner (lib/robot3d.js, Three.js). It waves "hi", walks, sits, dances and so on, and opens the Reganto AI chat when
   clicked (any [data-ai-open] element opens it). Messenger and WhatsApp are not offered here any more: the robot is
   the only chat entry. Without WebGL (or if the 3D fails) a plain round robot button is shown instead. */
function Chat() {
    const canvas = useRef(null);
    const [say, setSay] = useState(null);    // the speech bubble: { title, sub } or null
    const [fallback, setFallback] = useState(false);
    useEffect(() => {
        let api = null, stopped = false, hide = 0, idleId = 0;
                const onSay = (title, sub, ms) => { setSay({ title, sub }); clearTimeout(hide); hide = setTimeout(() => setSay(null), ms || 3000); };
        const go = () => {
            if (slowNet()) { setFallback(true); return; }   // Data Saver / 2G: the plain round robot button, no Three.js download (weak phones get the light 3D)
            import('../lib/robot3d')
                .then((m) => {
                    if (stopped) return;
                    api = m.bootRobot({ canvas: canvas.current, onSay, onLost: () => setFallback(true) });
                    if (!api) { setFallback(true); return; }
                    setTimeout(() => { if (!stopped) api.wave(); }, 900);   // says hi once it has appeared
                })
                .catch(() => setFallback(true));
        };
        const start = () => { idleId = (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(go, { timeout: 1500 }); };
        if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
        return () => { stopped = true; clearTimeout(hide); window.removeEventListener('load', start); if (idleId && window.cancelIdleCallback) window.cancelIdleCallback(idleId); if (api) api.dispose(); };
    }, []);
    return (
        <div className={'rbt' + (fallback ? ' rbt--fb' : '')} id="chat">
            <div className={'rbt-say' + (say ? ' on' : '')} aria-hidden={say ? 'false' : 'true'}>
                <b>{say ? (window.t ? window.t(say.title) : say.title) : ''}</b>
                {say && say.sub ? <small>{window.t ? window.t(say.sub) : say.sub}</small> : null}
            </div>
            <a className="rbt-btn" href="#" data-ai-open aria-label="Chat with Reganto AI" title="Chat with Reganto AI">
                <canvas ref={canvas} className="rbt-cv" aria-hidden="true"></canvas>
                <span className="rbt-emoji" aria-hidden="true">🤖</span>
            </a>
        </div>
    );
}

function AiChat({ chatUrl }) {
    const ref = useRef(null);
    useEffect(() => initAiChat(ref.current, chatUrl), [chatUrl]);
    return (
        <div className="aic" id="aic" hidden ref={ref}>
            <div className="aic-back" data-aic-close></div>
            <section className="aic-box" role="dialog" aria-modal="true" aria-label="Chat with Reganto AI">
                <header className="aic-head">
                    <span className="aic-avatar"><Icon name="bot" size="22" /></span>
                    <div className="aic-who"><b>Reganto AI</b><small>Online · ask me anything about our work</small></div>
                    <button type="button" className="aic-reset" data-aic-reset title="New chat" aria-label="New chat">↺</button>
                    <button type="button" className="aic-x" data-aic-close aria-label="Close chat">×</button>
                </header>
                <div className="aic-log" id="aicLog" aria-live="polite"></div>
                <div className="aic-chips" id="aicChips">
                    <button type="button">I want to start a project</button>
                    <button type="button">What services do you offer?</button>
                    <button type="button">Show your recent projects</button>
                    <button type="button">How can I book a service?</button>
                    <button type="button">Where is your office?</button>
                </div>
                <form className="aic-form" id="aicForm" autoComplete="off">
                    <input type="text" id="aicInput" maxLength="500" placeholder="Type a message…" aria-label="Message" />
                    <button type="submit" aria-label="Send"><Icon name="send" size="18" /></button>
                </form>
            </section>
        </div>
    );
}

export default function SiteLayout({ children }) {
    const { props, url: pageUrl } = usePage();
    const { site = {}, navServices = [], legalLinks = [], locale = 'en', year, aiChatUrl } = props;
    const path = pageUrl.split(/[?#]/)[0] || '/';
    const frame = useRef(null);

    // Bangla visitors: translate the page as React renders it (before the browser paints)
    useLayoutEffect(() => watchTranslations(document.body), []);
    // Repeat visits load from the phone's own storage (public/sw.js). Production build only, so `npm run dev` is never cached.
    useEffect(() => {
        if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
        const reg = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
        if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg, { once: true });
    }, []);
    useEffect(() => {
        const offLinks = initLinks();
        const offPop = initServicePop();
        return () => { offLinks(); offPop(); };
    }, []);

    return (
        <>
            <div className="page" id="top" ref={frame}>
                <Navbar site={site} navServices={navServices} locale={locale} path={path} />
                <main>{children}</main>
                <Footer site={site} navServices={navServices} legalLinks={legalLinks} year={year} />
            </div>
            <Chat />
            <AiChat chatUrl={aiChatUrl} />
            <ServicePop />
        </>
    );
}
