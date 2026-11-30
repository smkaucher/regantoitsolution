/* The service pop-up: one service, what is included, and the ways to book it. Two panes on a computer (the service's
   picture, name and summary with the booking buttons on the left, the list of what we deliver on the right); a sheet
   from the bottom on a phone, with the booking buttons always in reach. Styles: public/assets/css/svpop.css. */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePage } from '@inertiajs/react';
import Icon from './Icon';
import { closeServicePop, getOpenKey, getServiceItem, leaveServicePop, subscribe } from '../lib/servicePop';

export default function ServicePop() {
    const key = useSyncExternalStore(subscribe, getOpenKey, () => null);
    const item = key ? getServiceItem(key) : null;
    const site = usePage().props.site || {};
    const box = useRef(null);
    const closeBtn = useRef(null);

    useEffect(() => {
        if (!item) return undefined;
        closeBtn.current?.focus();
        // Esc closes; Tab stays inside the dialog
        const onKey = (e) => {
            if (e.key === 'Escape') { closeServicePop(); return; }
            if (e.key !== 'Tab' || !box.current) return;
            const f = [...box.current.querySelectorAll('a[href], button:not([disabled])')];
            if (!f.length) return;
            const first = f[0], last = f[f.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [item]);

    if (!item) return null;

    const wa = site.whatsapp ? site.whatsapp + (site.whatsapp.includes('?') ? '&' : '?') + 'text=' + encodeURIComponent("Hi, I'd like to book: " + item.title) : null;
    const mail = site.email ? 'mailto:' + site.email + '?subject=' + encodeURIComponent('Booking: ' + item.title) : null;
    const tel = site.phone ? 'tel:' + site.phone.replace(/[^\d+]/g, '') : null;
    const start = '/contact?service=' + encodeURIComponent(item.category) + '#brief';

    return (
        <div className="svp">
            <div className="svp-back" onClick={closeServicePop}></div>
            <div className="svp-box" role="dialog" aria-modal="true" aria-labelledby="svpTitle" ref={box}>
                <button type="button" className="svp-x" ref={closeBtn} aria-label="Close" onClick={closeServicePop}>×</button>

                <div className={'svp-side' + (item.image ? '' : ' is-plain')}>
                    {item.image
                        ? <img className="svp-img" src={item.image} alt="" width="960" height="600" decoding="async" />
                        : <span className="svp-glyph"><Icon name={item.icon} size={34} /></span>}
                    <div className="svp-intro">
                        <span className="svp-cat">{item.category}</span>
                        <h2 id="svpTitle">{item.title}</h2>
                        <p className="svp-lead">{item.lead}</p>
                    </div>
                </div>

                <div className="svp-main">
                    {item.points.length ? (
                        <>
                            <div className="svp-head">
                                <h3>What we deliver</h3>
                                <span>{item.points.length + ' included'}</span>
                            </div>
                            <ul className="svp-list">
                                {item.points.map((p, i) => (
                                    <li key={i}><i><Icon name={p.icon} size={14} /></i>{p.text}</li>
                                ))}
                            </ul>
                        </>
                    ) : <p className="svp-none">Tell us what you need and we will plan it with you.</p>}
                </div>

                <div className="svp-act">
                    <a className="svp-go" href={start} onClick={(e) => { e.preventDefault(); leaveServicePop(start); }}>Start a project <Icon name="arrow-circle" size={18} /></a>
                    <div className="svp-alt">
                        {wa ? <a className="wa" href={wa} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={15} /> WhatsApp</a> : null}
                        {mail ? <a href={mail}><Icon name="mail" size={15} /> Email</a> : null}
                        {tel ? <a href={tel}><Icon name="phone" size={15} /> Call</a> : null}
                    </div>
                </div>
            </div>
        </div>
    );
}
