/* Parts shared by the inner pages: the section heading in the home page's style, and the team cards. */
import { usePage } from '@inertiajs/react';
import Icon from './Icon';

/* A section heading as on the home page: "[ LABEL ]", the headline and an optional line under it. The brackets are
   their own text, so the label itself is found in the Bangla word list. */
export function SecHead({ label, title, sub }) {
    return (
        <div className="hm-head">
            <p className="hm-eb"><i></i><span>{label}</span></p>
            <h2 className="hm-h2">{title}</h2>
            {sub ? <p className="hm-sub">{sub}</p> : null}
        </div>
    );
}

/* One team card (photo, name, role, skills; the details slide up on hover). cover: the group's cover picture. */
export function TeamCard({ m, i = 0, cover, tabIndex = 0, ...rest }) {
    const siteName = usePage().props.site?.site_name || 'Reganto IT Solution';
    const links = Object.entries(m.links || {});
    const style = { '--i': i };
    if (cover) style['--cover'] = `url('${cover}')`;
    return (
        <article className="tm-card" tabIndex={tabIndex} style={style} {...rest}>
            <div className="tm-main">
                <div className="tm-photo">
                    {m.photo ? <img src={m.photo} alt={m.name} loading="lazy" /> : <div className="pg-avatar">{m.name.charAt(0)}</div>}
                </div>
                <h3>{m.name}</h3>
                <small className="tm-role">{m.designation}</small>
                <div className="tm-company">{siteName}</div>
                {m.experience ? <div className="tm-badge">{m.experience + ' experience'}</div> : null}
                {m.skills.length ? <div className="tm-skills">{m.skills.map((sk) => <i key={sk}>{sk}</i>)}</div> : null}
            </div>
            <div className="tm-hover">
                <b>{m.name}</b><small>{m.designation}</small>
                <p>{m.bio || 'Part of the ' + siteName + ' team.'}</p>
                {m.experience ? <div className="tm-exp"><span>Experience</span>{m.experience}</div> : null}
                <div className="tm-links">
                    {links.length
                        ? links.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noreferrer">{label + ' ↗'}</a>)
                        : <span className="tm-nolink">Links coming soon</span>}
                </div>
            </div>
        </article>
    );
}

export function TeamCards({ team, cover }) {
    return (
        <div className="pg-team">
            {team.map((m, i) => <TeamCard m={m} i={i} cover={cover} key={m.name + i} />)}
        </div>
    );
}

/* The closing band: a ticket in the logo's teal with the ask on the left and the action torn off on the right.
   href: where "Contact us" goes (a service page sends the service along). */
export function CtaBand({ href = '/contact#brief' }) {
    const site = usePage().props.site || {};
    return (
        <section className="block cta2">
            <div className="cta2-in">
                <div className="cta2-copy">
                    <h2>Have an idea? Let's talk.</h2>
                    <p>Tell us what you need. We reply within 30 minutes.</p>
                </div>
                <div className="cta2-act">
                    <a className="cta2-go" href={href}>Contact us <span><Icon name="arrow-right" size="16" /></span></a>
                    {site.whatsapp ? <a className="cta2-alt" href={site.whatsapp} target="_blank" rel="noreferrer"><Icon name="whatsapp" size="16" /> WhatsApp</a> : null}
                </div>
            </div>
        </section>
    );
}
