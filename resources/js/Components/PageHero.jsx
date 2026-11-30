/* The hero of every inner page: the home page's hero (office photo, big title, the laptop on the desk with glass
   screens around it), with the page's own content on the screens, and completely still: a flat laptop in its place
   (no 3D), the glass screens fixed where the home carousel would first put them, the first card on the laptop's
   Windows desktop. Only the taskbar clock ticks.
   cards: [{ title, text, chips, kind | icon, image, href, pop, cta }] up to five.
   stage: your own content for the right side instead of the laptop.
   plain: no laptop and no stage, just the photo and the words (the Team page).
   compact: the slim banner (about the height of a plain page title) with a smaller laptop, for pages that are mostly a list. */
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';
import { Art } from '../Sections/Home/serviceArt';
import { Glyph, WinTaskbar, WinWallpaper } from './WinScreen';
import { useLaptopElement } from '../Sections/Home/Laptop';
import { startWinClock } from '../lib/winClock';

function GlassCard({ card, i, n }) {
    // the place the carousel gives a card at its first step: -2..2 around the laptop (0 = behind its screen)
    let d = i;
    if (d > n / 2) d -= n;
    const a = Math.abs(d);
    const style = { '--d': d, '--a': a, '--s': d === 0 ? 0 : d > 0 ? 1 : -1, zIndex: 10 - a, opacity: a === 0 ? 0 : a === 1 ? 1 : a === 2 ? 0.5 : 0 };
    const external = /^(https?:|mailto:|tel:)/.test(card.href || '');
    return (
        <a className="cv gbox" data-cv href={card.href || '#'} style={style} aria-hidden={a === 0 || a > 2 ? 'true' : 'false'} tabIndex={a === 1 ? 0 : -1} {...(card.pop ? { 'data-svc-pop': '' } : {})} {...(external ? { target: card.href.startsWith('http') ? '_blank' : undefined, rel: 'noreferrer' } : {})}>
            <span className="sl on">
                <span className="sl-txt">
                    <Glyph card={card} className="gp-ico" />
                    <strong>{card.title}</strong>
                    {card.text ? <small>{card.text}</small> : null}
                    <span className="gp-btn">{card.cta || 'Learn More'} <Icon name="arrow-right" size="10" /></span>
                </span>
                <span className="sl-art">
                    {card.image
                        ? <span className="gp-art gp-shot"><img src={card.image} alt="" loading="lazy" decoding="async" /></span>
                        : <span className="gp-art" data-art={card.kind || 'chart'} aria-hidden="true"><Art kind={card.kind || 'chart'} /></span>}
                </span>
            </span>
        </a>
    );
}

function LaptopScreen({ cards }) {
    return (
        <div className="dv-3d">
            <div className="dv-lid">
                <div className="dv-bezel">
                    <i className="dv-cam"></i>
                    <div className="dv-screen">
                        <WinWallpaper cards={cards} active={0} />
                        <WinTaskbar />
                    </div>
                </div>
            </div>
            <div className="dv-base"><div className="dv-deck"><span className="dv-keys"></span><span className="dv-pad"></span></div><div className="dv-lip"><i></i></div></div>
        </div>
    );
}

export default function PageHero({ crumb, title, lead, cta, facts, cards = [], compact = false, stage = null, plain = false }) {
    const hero = useRef(null);
    const dv = useLaptopElement();

    // the laptop: placed into the hero's slot, open, at the slot's size (the size follows the window; nothing else moves)
    useLayoutEffect(() => {
        const slot = hero.current.querySelector('[data-dv-slot=hero]');
        if (!slot) return undefined;                     // a hero with its own stage has no laptop
        slot.appendChild(dv);
        dv.classList.add('ready', 'lit', 'is-static');
        dv.style.setProperty('--lid', '0deg');
        dv.style.setProperty('--base', '0');
        dv.style.setProperty('--tilt', '0deg');
        const fit = () => { dv.style.transform = 'scale(' + (slot.clientWidth / 600).toFixed(4) + ')'; };
        fit();
        const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
        if (ro) ro.observe(slot); else window.addEventListener('resize', fit);
        const stopClock = startWinClock(dv);
        return () => { if (ro) ro.disconnect(); else window.removeEventListener('resize', fit); stopClock(); dv.remove(); };
    }, [dv]);

    return (
        <section className={'h2-hero ph-hero go mons' + (compact ? ' ph-hero--compact' : '') + (stage ? ' ph-hero--stage' : '') + (plain ? ' ph-hero--plain' : '')} data-h2-hero ref={hero}>
            <div className="h2-bg" aria-hidden="true"></div>

            <div className="h2-copy">
                {/* one text after the link, so the Bangla word list finds it */}
                <p className="h2-eb"><i></i><a href="/">Home</a>{' / ' + crumb}</p>
                <h1 className="h2-title"><span><b>{title}</b></span></h1>
                {lead ? <p className="h2-sub">{lead}</p> : null}
                {cta ? <div className="h2-cta">{cta}</div> : null}
                {!compact && facts && facts.length ? (
                    <div className="h2-stats">
                        {facts.map(([value, label]) => (
                            <div key={label}><strong>{value}</strong><small>{label}</small></div>
                        ))}
                    </div>
                ) : null}
            </div>

            {plain ? null : stage ? (
                <div className="h2-stage ph-stage--custom" data-h2-stage>{stage}</div>
            ) : (
                <>
                    <div className="h2-stage" data-h2-stage>
                        <div className="cfv" aria-label="Highlights">
                            {cards.map((c, i) => <GlassCard card={c} i={i} n={cards.length} key={i} />)}
                        </div>
                        <div className="h2-lslot" data-dv-slot="hero" aria-hidden="true"></div>
                    </div>
                    {createPortal(<LaptopScreen cards={cards} />, dv)}
                </>
            )}
        </section>
    );
}
