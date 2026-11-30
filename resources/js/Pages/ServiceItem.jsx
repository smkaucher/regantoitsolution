/* One service on a page of its own (/services/{category}/{service}): a slim hero, what the service includes as
   cards (a click opens a small window with related points and "Start a project"), the designs we build where we have
   them (category chips, and each picture scrolls down on hover to show the whole page), the other services of the
   category, and a closing call to action. Styles: public/assets/css/svitem.css. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { CtaBand, SecHead } from '../Components/PageParts';
import { kindOf } from '../Sections/Home/serviceArt';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

const tr = (s) => (window.t ? window.t(s) : s);
const pad = (n) => String(n).padStart(2, '0');

/* The window of one point: what it is, a few related points of the same service (the ones around it in the list),
   and the buttons to start a project. */
function PointModal({ item, service, index, onPick, onClose, start }) {
    const box = useRef(null), closeBtn = useRef(null);
    const point = item.points[index];

    useEffect(() => {
        closeBtn.current?.focus();
        document.documentElement.classList.add('sp-lock');
        const onKey = (e) => {
            if (e.key === 'Escape') { onClose(); return; }
            if (e.key !== 'Tab' || !box.current) return;
            const f = [...box.current.querySelectorAll('a[href], button:not([disabled])')];
            if (!f.length) return;
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); document.documentElement.classList.remove('sp-lock'); };
    }, [onClose]);

    // up to four neighbours in the list, nearest first
    const related = useMemo(() => {
        const out = [];
        for (let d = 1; out.length < 4 && d < item.points.length; d++) {
            for (const j of [index + d, index - d]) {
                if (j >= 0 && j < item.points.length && out.length < 4) out.push(j);
            }
        }
        return out;
    }, [item.points.length, index]);

    return createPortal(
        <div className="ptm" role="presentation">
            <div className="ptm-back" onClick={onClose}></div>
            <div className="ptm-box" role="dialog" aria-modal="true" aria-labelledby="ptmTitle" ref={box}>
                <button type="button" className="ptm-x" ref={closeBtn} aria-label="Close" onClick={onClose}>×</button>
                <div className="ptm-head">
                    <span className="ptm-ico"><Icon name={point.icon} size={26} /></span>
                    <div>
                        <small>{item.title}</small>
                        <h3 id="ptmTitle">{point.text}</h3>
                    </div>
                </div>
                <p className="ptm-lead">
                    {tr('Included in') + ' ' + item.title + '. ' + tr('Tell us what you need and we will plan it with you.')}
                </p>
                {related.length ? (
                    <>
                        <h4 className="ptm-sub">{tr('Related points')}</h4>
                        <ul className="ptm-list">
                            {related.map((j) => (
                                <li key={j}>
                                    <button type="button" onClick={() => onPick(j)}>
                                        <i><Icon name={item.points[j].icon} size={16} /></i>
                                        <span>{item.points[j].text}</span>
                                        <Icon name="arrow-right" size="14" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                ) : null}
                <div className="ptm-act">
                    <a className="hm-btn" href={start}>Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <button type="button" className="ptm-close" onClick={onClose}>{tr('Close')}</button>
                </div>
                <p className="ptm-foot">{service.title + ' · ' + pad(index + 1) + ' / ' + pad(item.points.length)}</p>
            </div>
        </div>,
        document.body,
    );
}

/* One design: a picture (a tall page shown in a fixed frame; hovering scrolls it down and back) or a video (plays on
   hover / tap, nothing is downloaded until then). Pictures come in three sizes (srcSet), "Full quality" opens the biggest. */
function DesignCard({ d, label }) {
    const [dur, setDur] = useState(5);
    const vid = useRef(null);
    const onLoad = (e) => {
        const im = e.currentTarget;
        const over = Math.max(0, im.naturalHeight / im.naturalWidth - 0.9); // how much taller than the frame (width = 1, frame height = 0.9)
        setDur(Math.min(9, Math.max(3, 2 + over * 4)));
    };
    const full = d.full || d.src;
    const link = <a className="dz-full" href={full} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>{tr('Full quality')}</a>;
    if (d.type === 'video') {
        const play = () => { const v = vid.current; if (v) { v.preload = 'auto'; v.play().catch(() => {}); } };
        const stop = () => { const v = vid.current; if (v) v.pause(); };
        const toggle = () => { const v = vid.current; if (v) (v.paused ? play() : stop()); };
        return (
            <figure className="dz-card dz-vid" tabIndex={0} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop} onClick={toggle}>
                <span className="dz-frame">
                    <video ref={vid} className="dz-video" src={d.src} poster={d.thumb || undefined} muted loop playsInline preload="none" aria-label={label + ' video'} />
                    <i className="dz-play" aria-hidden="true"></i>
                </span>
                <figcaption>{label}{link}</figcaption>
            </figure>
        );
    }
    const srcSet = d.thumb && d.thumb !== d.src ? d.thumb + ' 640w, ' + d.src + ' 1280w' + (d.full && d.full !== d.src ? ', ' + d.full + ' 1920w' : '') : undefined;
    return (
        <figure className="dz-card" style={{ '--dur': dur + 's' }} tabIndex={0} onClick={(e) => e.currentTarget.classList.toggle('go')}>
            <span className="dz-frame"><img className="dz-img" src={d.src} srcSet={srcSet} sizes="(max-width: 900px) 50vw, 25vw" alt={label + ' design'} loading="lazy" decoding="async" onLoad={onLoad} /></span>
            <figcaption>{label}{d.full && d.full !== d.src ? link : null}</figcaption>
        </figure>
    );
}

function Designs({ designs }) {
    const [cat, setCat] = useState('all');
    const [all, setAll] = useState(false);
        const list = cat === 'all' ? designs.items : designs.items.filter((d) => d.cat === cat);
    const shown = all ? list : list.slice(0, 8);
    const pick = (k) => { setCat(k); setAll(false); };
    return (
        <section className="block hm ph-sec dz" id="designs">
            {designs.categories.length > 1 ? (
                <div className="dz-chips" role="tablist">
                    <button type="button" role="tab" aria-selected={cat === 'all'} className={cat === 'all' ? 'on' : ''} onClick={() => pick('all')}>{tr('All')} <b>{designs.items.length}</b></button>
                    {designs.categories.map((c) => (
                        <button type="button" role="tab" key={c.key} aria-selected={cat === c.key} className={cat === c.key ? 'on' : ''} onClick={() => pick(c.key)}>{tr(c.label)} <b>{c.count}</b></button>
                    ))}
                </div>
            ) : null}
            <div className="dz-grid">
                {shown.map((d) => <DesignCard key={d.src} d={d} label={d.label ? tr(d.label) : ''} />)}
            </div>
            {!all && list.length > shown.length ? (
                <p className="dz-more"><button type="button" className="btn btn-sm" onClick={() => setAll(true)}>{tr('See more designs') + ' (' + list.length + ')'} <Icon name="arrow-circle" size="16" /></button></p>
            ) : null}
        </section>
    );
}

export default function ServiceItem({ service, item, siblings, designs, contact, team = [] }) {
    usePageBehaviors([initAnimations], [item.slug]);
    const [open, setOpen] = useState(-1);
    const close = useMemo(() => () => setOpen(-1), []);
    const kind = kindOf(service.slug);
    const start = '/contact?service=' + encodeURIComponent(service.title) + '#brief';
    const cards = item.points.slice(0, 5).map((p) => ({ title: p.text, icon: p.icon, kind, href: '#included', cta: 'See what is included' }));

    return (
        <>
            <Seo />
            <PageHero compact key={item.slug} crumb={'Services / ' + service.title} title={item.title} lead={item.lead} cards={cards}
                cta={<>
                    <a className="hm-btn" href={start}>Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <a className="h2-ghost" href="#included">What is included</a>
                </>} />

            {designs ? <Designs designs={designs} /> : null}

            <section className="block hm ph-sec pt" id="included">
                <SecHead label="WHAT IS INCLUDED" title={'Everything in ' + item.title} sub="Choose a point to see related work and start your project." />
                <ul className="pt-grid">
                    {item.points.map((p, i) => (
                        <li key={p.text + i}>
                            <button type="button" className="pt-card" onClick={() => setOpen(i)} aria-haspopup="dialog">
                                <span className="pt-num">{pad(i + 1)}</span>
                                <span className="pt-ico"><Icon name={p.icon} size={20} /></span>
                                <span className="pt-txt">{p.text}</span>
                                <span className="pt-go"><Icon name="arrow-right" size="14" /></span>
                            </button>
                        </li>
                    ))}
                </ul>
                <p className="pt-cta"><a className="hm-btn" href={start}>Start a project <span><Icon name="arrow-right" size="14" /></span></a></p>
            </section>

            {siblings.length ? (
                <section className="block hm ph-sec svx pt-more">
                    <div className="svx-main">
                        <SecHead label="MORE SERVICES" title={'More in ' + service.title} />
                        <ul className="svx-cards">
                            {siblings.map((i) => (
                                <li key={i.slug}>
                                    <a className="svx-card" href={'/services/' + service.slug + '/' + i.slug}>
                                        <span className={'svx-shot' + (i.image ? '' : ' is-plain')}>
                                            {i.image ? <img src={i.image} alt="" loading="lazy" width="960" height="600" decoding="async" /> : <Icon name={service.icon} size="34" />}
                                        </span>
                                        <span className="svx-body"><b>{i.title}</b><small>{tr('View service')}<Icon name="arrow-right" size="14" /></small></span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            ) : null}

            <CtaBand href={start} />

            {open >= 0 ? <PointModal item={item} service={service} index={open} onPick={setOpen} onClose={close} start={start} /> : null}
        </>
    );
}
