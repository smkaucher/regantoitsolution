/* Privacy Policy and Terms & Conditions: one page component for every page of Admin > Legal pages. The slim hero,
   then a sticky "On this page" list on the left and the numbered sections on the right. The text is the admin's
   (each <h2> starts a section); the contact cards use the site's own details (Admin > Site settings). */
import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

const HIGHLIGHTS = {
    'privacy-policy': [['shield', 'We never sell your data'], ['lock', 'Only what we need'], ['mail', 'Delete it on request']],
    'terms-and-conditions': [['check', 'Clear quote before we start'], ['gear', 'Fair revision rules'], ['shield', 'You own the final work']],
};

const slug = (s, i) => (s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part') + '-' + i;

export default function Legal({ slug: pageSlug, title, lead, updated, sections = [], others = [] }) {
    const { site = {} } = usePage().props;
    const tel = (site.phone || '').replace(/[^\d+]/g, '');
    const heads = sections.map((s, i) => ({ ...s, id: slug(s.h, i) })).filter((s) => s.h);
    const [active, setActive] = useState(heads[0]?.id);
    const hl = HIGHLIGHTS[pageSlug] || [];
    usePageBehaviors([initAnimations]);

    // highlight the section being read in the "On this page" list
    useEffect(() => {
        if (!window.IntersectionObserver) return undefined;
        const io = new IntersectionObserver((es) => {
            const seen = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
            if (seen) setActive(seen.target.id);
        }, { rootMargin: '-20% 0px -65% 0px' });
        document.querySelectorAll('.lg-sec[id]').forEach((el) => io.observe(el));
        return () => io.disconnect();
    }, [pageSlug]);

    let n = 0;
    return (
        <>
            <Seo />
            <PageHero compact plain crumb={title} title={title} lead={lead}
                cta={others[0] ? <a className="h2-ghost" href={others[0].url}>{'Read our ' + others[0].title}</a> : null} />
            <section className="block hm ph-sec lg">
                <div className="lg-top">
                    <p className="lg-date"><Icon name="check" size="14" /> Last updated {updated}</p>
                    {hl.length ? <ul className="lg-hl">{hl.map(([ic, t]) => <li key={t}><Icon name={ic} size="16" /><span>{t}</span></li>)}</ul> : null}
                </div>
                <div className="lg-wrap">
                    {heads.length ? (
                        <aside className="lg-toc" aria-label="On this page">
                            <b>On this page</b>
                            <ol>{heads.map((s) => <li key={s.id}><a href={'#' + s.id} className={active === s.id ? 'on' : ''}>{s.h}</a></li>)}</ol>
                        </aside>
                    ) : null}
                    <div className={'lg-body' + (heads.length ? '' : ' lg-solo')}>
                        {sections.map((s, i) => {
                            const num = s.h ? String(++n).padStart(2, '0') : null;
                            return (
                                <article className={'lg-sec' + (num ? '' : ' lg-plain')} id={s.h ? slug(s.h, i) : undefined} key={i}>
                                    {num ? <span className="lg-n">{num}</span> : null}
                                    <div>
                                        {s.h ? <h2>{s.h}</h2> : null}
                                        <div className="lg-html" dangerouslySetInnerHTML={{ __html: s.html }} />
                                    </div>
                                </article>
                            );
                        })}
                        <aside className="lg-contact">
                            <h2>Questions? Talk to us.</h2>
                            <p>We are happy to explain anything on this page.</p>
                            <div className="lg-cards">
                                {site.email ? <a href={'mailto:' + site.email}><Icon name="mail" size="18" /><span><small>Email</small>{site.email}</span></a> : null}
                                {site.phone ? <a href={'tel:' + tel}><Icon name="phone" size="18" /><span><small>Contact number</small>{site.phone}</span></a> : null}
                                {(site.address || site.address_fallback) ? <a href={site.map_url || '#'} target="_blank" rel="noreferrer"><Icon name="pin" size="18" /><span><small>Address</small>{site.address || site.address_fallback}</span></a> : null}
                            </div>
                        </aside>
                    </div>
                </div>
            </section>
        </>
    );
}
