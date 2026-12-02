/* Pricing page: one section per category from Admin > Pricing (e.g. Website, Combo packages), one card per price.
   "Book this package" opens a pop-up with the project form, the package shown where "What do you need?" would be, so
   the booking reaches Admin > Project requests with its name and price (BriefForm, "book" mode). */
import { useEffect, useRef, useState } from 'react';
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { SecHead } from '../Components/PageParts';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';
import { BriefForm } from '../Components/BriefForm';

function BookPop({ plan, timelines, onClose }) {
    const box = useRef(null);
    useEffect(() => {
        const opener = document.activeElement;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        box.current?.querySelector('input[name=name]')?.focus();
        const onKey = (e) => {
            if (e.key === 'Escape') { onClose(); return; }
            if (e.key !== 'Tab' || !box.current) return;
            const f = [...box.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), textarea')].filter((x) => x.offsetParent !== null);
            if (!f.length) return;
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; opener?.focus?.(); };
    }, []);
    return (
        <div className="pk">
            <div className="pk-back" onClick={onClose}></div>
            <div className="pk-box" role="dialog" aria-modal="true" aria-labelledby="pkTitle" ref={box}>
                <button type="button" className="pk-x" aria-label="Close" onClick={onClose}>×</button>
                <BriefForm serviceTitles={[]} timelines={timelines} book={plan} onClose={onClose} />
            </div>
        </div>
    );
}

function Plan({ p, onBook }) {
    return (
        <article className={'pr-card' + (p.featured ? ' is-featured' : '')}>
            {p.badge ? <span className="pr-badge">{p.badge}</span> : null}
            <h3>{p.name}</h3>
            {p.tagline ? <p className="pr-tag">{p.tagline}</p> : null}
            <div className="pr-price">
                <strong className={p.price === null ? 'is-text' : ''}>{p.priceLabel}</strong>
                {p.note ? <small>{p.note}</small> : null}
            </div>
            {p.services.length ? (
                <div className="pr-svc" aria-label="Services in this package">
                    {p.services.map((s) => <i key={s}>{s}</i>)}
                </div>
            ) : null}
            {p.points.length ? (
                <ul className="pr-list">
                    {p.points.map((pt, i) => <li key={i}><Icon name="check" size="14" /><span>{pt}</span></li>)}
                </ul>
            ) : null}
            <button type="button" className="pr-btn" onClick={() => onBook(p)} aria-haspopup="dialog">Book this package <Icon name="arrow-right" size="14" /></button>
        </article>
    );
}

export default function Pricing({ groups, timelines }) {
    usePageBehaviors([initAnimations]);
    const [booking, setBooking] = useState(null);
    return (
        <>
            <Seo />
            <PageHero compact plain crumb="Pricing" title="Simple, clear pricing" lead="Pick a size for one service, or a combo package that covers it all. No hidden costs."
                cta={<>
                    <a className="hm-btn" href="/contact#brief">Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    {groups.length ? <a className="h2-ghost" href="#plans">See prices</a> : null}
                </>} />
            <div id="plans" className="ph-anchor"></div>
            {groups.length ? groups.map((g) => (
                <section className="block hm ph-sec pr-sec" key={g.id}>
                    <SecHead label="Pricing" title={g.title} sub={g.subtitle} />
                    <div className={'pr-grid pr-n' + Math.min(g.plans.length, 4)}>
                        {g.plans.map((p) => <Plan p={p} key={p.id} onBook={(plan) => setBooking({ ...plan, group: g.title })} />)}
                    </div>
                </section>
            )) : (
                <section className="block hm ph-sec"><p className="sub">Our prices will appear here soon. <a href="/contact#brief">Tell us about your project</a> and we will send you a quote.</p></section>
            )}
            <section className="block hm ph-sec pr-note">
                <p>Need something different? <a href="/contact#brief">Send us a brief</a> and we will price it for you, free.</p>
            </section>
            {booking ? <BookPop key={booking.id} plan={booking} timelines={timelines || []} onClose={() => setBooking(null)} /> : null}
        </>
    );
}
