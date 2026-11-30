/* One service category: a slim hero (the 3D laptop goes through this category's services), the services as cards
   that show what is included (each opens that service's own page, /services/{category}/{service}, see ServiceItem.jsx),
   the booking card with the other categories, the category's recent work, and a closing call to action. */
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { CtaBand, SecHead } from '../Components/PageParts';
import { kindOf } from '../Sections/Home/serviceArt';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

const GROW = [2, 1, 1.4, 1.6, 1, 2, 1.5, 1.1]; // varied widths, every row still fills the full width

export default function Service({ service, others, work, contact, team = [] }) {
    usePageBehaviors([initAnimations], [service.slug]);

    const kind = kindOf(service.slug);
    const start = '/contact?service=' + encodeURIComponent(service.title) + '#brief';
    const cards = service.items.slice(0, 5).map((i) => ({
        title: i.title, text: i.text, chips: i.chips, kind, image: i.image,
        href: '/services/' + service.slug + '/' + i.slug, cta: 'View service',
    }));
    const tall = work.length > 0 && work.every((p) => ['Graphics Design', 'Branding'].includes(p.category));
    return (
        <>
            <Seo />
            <PageHero compact key={service.slug} crumb={'Services / ' + service.title} title={service.title} lead={service.short}
                cards={cards}
                cta={<>
                    <a className="hm-btn" href={start}>Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <a className="h2-ghost" href="#service-list">Explore the service</a>
                </>} />

            <section className="block hm ph-sec svx" id="service-list" data-replay data-threshold="0.08">
                <div className="svx-main">
                    <SecHead label="OUR SERVICES" title="Choose a service to see what is included" />
                    {service.items.length ? (
                        <ul className="svx-cards">
                            {service.items.map((i) => (
                                <li key={i.slug}>
                                    <a className="svx-card" href={'/services/' + service.slug + '/' + i.slug}>
                                        <span className={'svx-shot' + (i.image ? '' : ' is-plain')}>
                                            {i.image ? <img src={i.image} alt="" loading="lazy" width="960" height="600" decoding="async" /> : <Icon name={service.icon} size="34" />}
                                        </span>
                                        <span className="svx-body">
                                            <b>{i.title}</b>
                                            {i.chips && i.chips.length ? <span className="svx-chips">{i.chips.map((c) => <i key={c}>{c}</i>)}</span> : null}
                                            <small>{i.points ? i.points + ' things included' : 'View service'}<Icon name="arrow-right" size="14" /></small>
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </div>

                {/* "Talk to us about ...": a ticket. The navy half says who we are and how fast we reply; the tear line
                    separates it from the half that does the work (start a project, or pick a way to reach us). */}
                <aside className="svx-book">
                    <div className="svx-top">
                        <span className="svx-glyph" aria-hidden="true"><Icon name={service.icon} size={120} /></span>
                        <div className="svx-status">
                            <span className="svx-live">Available: 24/7</span>
                            <span className="svx-ring" aria-hidden="true">
                                <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" /><circle className="fg" cx="32" cy="32" r="27" /></svg>
                                <b>30</b><small>min reply</small>
                            </span>
                        </div>
                        <h3>{'Talk to us about ' + service.title}</h3>
                        <p>Message or call us and we will get back within 30 minutes.</p>
                        {team.length ? (
                            <div className="svx-team">
                                <span className="svx-faces">
                                    {team.map((m) => (
                                        <i key={m.name} title={m.name}>{m.photo ? <img src={m.photo} alt={m.name} width="40" height="40" loading="lazy" decoding="async" /> : m.name.charAt(0)}</i>
                                    ))}
                                </span>
                                <small>The team behind your project</small>
                            </div>
                        ) : null}
                    </div>
                    <div className="svx-act">
                        <a className="svx-go" href={start}>Start a project <span><Icon name="arrow-right" size="16" /></span></a>
                        <div className="svx-ways">
                            {contact.whatsapp ? <a className="wa" href={contact.whatsapp} target="_blank" rel="noreferrer"><i><Icon name="whatsapp" size="18" /></i><span><b>WhatsApp</b><small>Chat with us now</small></span><Icon name="arrow-right" size="15" /></a> : null}
                            {contact.mailto ? <a className="em" href={contact.mailto}><i><Icon name="mail" size="18" /></i><span><b>Email</b><small>{contact.email}</small></span><Icon name="arrow-right" size="15" /></a> : null}
                            {contact.tel ? <a className="ph" href={'tel:' + contact.tel}><i><Icon name="phone" size="18" /></i><span><b>Phone call</b><small>{contact.phone}</small></span><Icon name="arrow-right" size="15" /></a> : null}
                        </div>
                        {others.length ? (
                            <div className="svx-others">
                                <h4>Other services</h4>
                                <div>{others.map((o) => <a key={o.slug} href={'/services/' + o.slug}>{o.title}</a>)}</div>
                            </div>
                        ) : null}
                    </div>
                </aside>
            </section>

            {work.length ? (
                <section className="block wk2 hm hm-work ph-sec sw" data-replay data-threshold="0.12">
                    <div className="hm-head">
                        <p className="hm-eb"><i></i><span>OUR WORK</span></p>
                        <h2 className="hm-h2">{'Recent Work in ' + service.title}</h2>
                    </div>
                    <div className={'wk2-grid' + (tall ? ' is-brand' : '')}>
                        {work.map((p, n) => (
                            <a key={p.slug} href={'/projects?open=' + p.slug} className={'wk2-card' + (p.category === 'Graphics Design' ? ' is-portrait' : '')} style={{ '--g': GROW[n % GROW.length], '--n': Math.min(n, 10) }}>
                                <span className="wk2-shot"><img src={p.cover} alt={p.title} loading="lazy" draggable="false" /></span>
                                <span className="wk2-cap"><small>{p.category}</small><b>{p.title}</b></span>
                                <span className="wk2-go"><Icon name="arrow-right" size="16" /></span>
                            </a>
                        ))}
                    </div>
                </section>
            ) : null}

            <CtaBand href={start} />
        </>
    );
}
