/* The project brief (public/assets/css/briefform.css), one form in two places:
   - the Contact page: sent through Inertia (the server's own messages come back under each field);
   - inline: the same form drawn on the laptop's screen on the home page, sent with fetch so the visitor stays there
     (its fields scroll inside the screen, Submit stays at the bottom right).
   Both post to ContactController@store, which saves the brief to Admin > Project requests (the phone must be an
   11-digit Bangladeshi number). */
import { useRef, useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import Icon from './Icon';

export const PHONE_OK = /^01[3-9]\d{8}$/;
export const PHONE_MSG = 'Enter an 11-digit Bangladeshi mobile number, like 01712345678.';

// Bangla digits become 0-9, and a pasted +880 / 880 number becomes 01XXXXXXXXX, before the 11-digit limit.
export function tidyPhone(v) {
    v = v.replace(/[০-৯]/g, (c) => String(c.charCodeAt(0) - 0x09E6)).replace(/\D/g, '');
    if (v.indexOf('880') === 0 && v.length > 11) v = '0' + v.slice(3);
    return v.slice(0, 11);
}

const tr = (s) => (window.t ? window.t(s) : s);

/* ---------- The Contact page form ---------- */
export function BriefForm({ serviceTitles, preselect, timelines, sent, plan = null, inline = false, book = null, onClose = null }) {
    const { site = {} } = usePage().props;
    const tel = (site.phone || '').replace(/[^\d+]/g, '');
    const form = useForm({ website: '', name: '', phone: '', email: '', company: '', services: book ? book.categories : (preselect || []), timeline: timelines[0], message: '', plan_id: book ? book.id : (plan ? plan.id : '') });
    // in the Book this package pop-up the brief is sent with fetch too, so the visitor stays on the Pricing page
    const ajax = inline || !!book;
    const errors = form.errors;
    const d = form.data;
    const [phoneHint, setPhoneHint] = useState(false);
    const [nameBad, setNameBad] = useState(false);
    const [sending, setSending] = useState(false);
    const [okInline, setOkInline] = useState(false);
    const [netErr, setNetErr] = useState('');
    const nameRef = useRef(null), phoneRef = useRef(null);

    const checkPhone = (value, strict) => {
        const bad = !PHONE_OK.test(value);
        setPhoneHint(bad && (strict || value.length >= 11));
        return !bad;
    };
    const toggleService = (t) => form.setData('services', d.services.includes(t) ? d.services.filter((x) => x !== t) : [...d.services, t]);
    const submit = (e) => {
        e.preventDefault();
        let good = checkPhone(d.phone, true);
        if (!d.name.trim()) { setNameBad(true); good = false; }
        if (!good) { (d.name.trim() ? phoneRef : nameRef).current.focus(); return; }
        if (ajax) { sendInline(); return; }
        form.post('/contact', { preserveScroll: true });
    };
    // on the laptop screen: fetch, so the home page stays where it is
    const sendInline = async () => {
        if (sending) return;
        setSending(true); setNetErr(''); form.clearErrors();
        const m = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
        try {
            const res = await fetch('/contact', {
                method: 'POST', credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-XSRF-TOKEN': m ? decodeURIComponent(m[1]) : '' },
                body: JSON.stringify(d),
            });
            if (res.ok) { setOkInline(true); }
            else {
                const j = await res.json().catch(() => ({}));
                const errs = {};
                Object.entries(j.errors || {}).forEach(([k, v]) => { errs[k] = v[0]; });
                if (Object.keys(errs).length) form.setError(errs); else setNetErr('Could not send. Please try again.');
            }
        } catch (x) { setNetErr('No connection. Please try again.'); }
        setSending(false);
    };

    const phoneError = errors.phone || (phoneHint ? PHONE_MSG : null);
    const hasErrors = Object.keys(errors).length > 0;
    const parts = [d.name.trim().length > 1 && PHONE_OK.test(d.phone), d.services.length > 0, d.message.trim().length >= 10];
    const pct = Math.round((parts.filter(Boolean).length / parts.length) * 100);

    if (sent || okInline) {
        return (
            <div className={'bf bf-done' + (inline ? ' bf--screen' : '') + (book ? ' bf-done--pk' : '')} role="status">
                <span className="bf-done-ico" aria-hidden="true"><i></i><i></i><Icon name="check" size={inline ? 24 : 34} /></span>
                <h2>{book ? 'Package booked' : 'Brief received'}</h2>
                <p>{book ? <>Thank you! We have your request for <b>{book.name}</b>. We'll call you on the number you gave us within 30 minutes during working hours.</> : "Thank you! We'll call you on the number you gave us within 30 minutes during working hours."}</p>
                <ol className="bf-done-steps">
                    <li><b>1</b><span>We read your brief</span></li>
                    <li><b>2</b><span>A free 15-minute call</span></li>
                    <li><b>3</b><span>A clear quote</span></li>
                </ol>
                {book ? (
                    <div className="bf-done-acts">
                        {tel ? <a className="bf-call" href={'tel:' + tel}><Icon name="phone" size="15" /> Instant call</a> : null}
                        <button type="button" className="bf-send" onClick={onClose}>Done</button>
                    </div>
                ) : inline ? null : <a className="hm-btn" href="/">Back to home <span><Icon name="arrow-right" size="14" /></span></a>}
            </div>
        );
    }

    return (
        <form className={'bf' + (inline ? ' bf--screen' : '')} method="POST" action="/contact" noValidate onSubmit={submit}>
            <header className="bf-head">
                {book
                    ? <div><h2 id="pkTitle">Book this package</h2><p>Tell us how to reach you. We call back within 30 minutes.</p></div>
                    : <div><h2>Tell us about your project</h2><p>Two minutes. We read every brief ourselves.</p></div>}
                <span className="bf-pct" aria-hidden="true">{pct}%</span>
                <span className="bf-meter" aria-hidden="true"><i style={{ width: pct + '%' }}></i></span>
            </header>

            {/* Honeypot: hidden from people, filled by bots */}
            <div className="ct-hp" aria-hidden="true" hidden><label>Website <input type="text" name="website" tabIndex="-1" autoComplete="off" value={d.website} onChange={(e) => form.setData('website', e.target.value)} /></label></div>

            <div className="bf-body">
            {!book && d.plan_id && plan ? (
                <p className="bf-plan"><Icon name="check" size="14" /><span>Package: <b>{plan.label}</b></span>
                    <button type="button" onClick={() => form.setData('plan_id', '')}>Remove</button></p>
            ) : null}
            {hasErrors || netErr ? <p className="bf-alert" role="alert">{netErr || 'Please check the highlighted fields.'}</p> : null}

            <div className="bf-grid">
                <label className={'bf-f req' + (errors.name || nameBad ? ' bad' : '')}><span>Full name</span>
                    <input ref={nameRef} type="text" name="name" value={d.name} required maxLength="120" autoComplete="name" placeholder={inline ? 'Full name *' : undefined}
                        onChange={(e) => { form.setData('name', e.target.value); if (e.target.value.trim()) setNameBad(false); }} />
                    {errors.name ? <em>{errors.name}</em> : null}
                </label>
                <label className={'bf-f req' + (phoneError ? ' bad' : '')}><span>Phone number</span>
                    <input ref={phoneRef} type="tel" name="phone" value={d.phone} required inputMode="numeric" maxLength="20" pattern="01[3-9][0-9]{8}" placeholder={inline ? 'Phone number * (01XXXXXXXXX)' : '01XXXXXXXXX'} autoComplete="tel"
                        onChange={(e) => { const v = tidyPhone(e.target.value); form.setData('phone', v); checkPhone(v, false); }}
                        onBlur={() => { if (d.phone) checkPhone(d.phone, true); }} />
                    {phoneError ? <em className="ct-phone-msg">{phoneError}</em> : null}
                </label>
                <label className={'bf-f' + (errors.email ? ' bad' : '')}><span>Email <small>optional</small></span>
                    <input type="email" name="email" value={d.email} maxLength="190" placeholder="name@company.com" autoComplete="email" onChange={(e) => form.setData('email', e.target.value)} />
                    {errors.email ? <em>{errors.email}</em> : null}
                </label>
                <label className="bf-f"><span>Company <small>optional</small></span>
                    <input type="text" name="company" value={d.company} maxLength="160" placeholder="Company or brand" autoComplete="organization" onChange={(e) => form.setData('company', e.target.value)} />
                </label>
            </div>

            {book ? (
                <fieldset className="bf-set">
                    <legend>Your package</legend>
                    <div className="bf-pkg">
                        <div className="bf-pkg-top">
                            <span className="bf-pkg-ico" aria-hidden="true"><Icon name="check" size="16" /></span>
                            <div className="bf-pkg-name"><small>{book.group}</small><b>{book.name}</b></div>
                            <div className="bf-pkg-price"><strong>{book.priceLabel}</strong>{book.note ? <small>{book.note}</small> : null}</div>
                        </div>
                        {book.services.length ? <div className="bf-pkg-svc">{book.services.map((s) => <i key={s}>{s}</i>)}</div> : null}
                        {book.points.length ? <ul className="bf-pkg-pts">{book.points.map((pt, i) => <li key={i}><Icon name="check" size="12" /><span>{pt}</span></li>)}</ul> : null}
                    </div>
                </fieldset>
            ) : (
            <fieldset className="bf-set">
                <legend>What do you need? <small>Pick all that fit</small></legend>
                <div className="bf-chips">
                    {serviceTitles.map((t) => (
                        <label className="bf-chip" key={t}>
                            <input type="checkbox" name="services[]" value={t} checked={d.services.includes(t)} onChange={() => toggleService(t)} />
                            <span><Icon name="check" size="12" />{t}</span>
                        </label>
                    ))}
                </div>
            </fieldset>
            )}

            <fieldset className="bf-set">
                <legend>When do you want to start?</legend>
                <div className="bf-chips">
                    {timelines.map((tl) => (
                        <label className="bf-chip" key={tl}>
                            <input type="radio" name="timeline" value={tl} checked={d.timeline === tl} onChange={() => form.setData('timeline', tl)} />
                            <span><Icon name="check" size="12" />{tl}</span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <label className={'bf-f' + (errors.message ? ' bad' : '')}><span>Project details <small>optional</small></span>
                <textarea name="message" rows="3" maxLength="3000" placeholder={inline ? 'Project details (optional)' : 'What should it do, who is it for, and what do you already have? Links are welcome.'} value={d.message} onChange={(e) => form.setData('message', e.target.value)}></textarea>
                {errors.message ? <em>{errors.message}</em> : null}
            </label>

            </div>

            <footer className="bf-foot">
                <small>We reply within 30 minutes during working hours.</small>
                {tel ? <a className="bf-call" href={'tel:' + tel}><Icon name="phone" size="15" /> Instant call</a> : null}
                <button className="bf-send" type="submit" disabled={form.processing || sending}>{book ? 'Book now' : 'Submit'} <Icon name="arrow-right" size="15" /></button>
            </footer>
        </form>
    );
}
