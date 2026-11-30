/* Services page: the home hero (the laptop goes through the service categories), then the category tabs;
   "All" shows one card per category, a category tab shows its services (they open in the service pop-up). */
import { useEffect } from 'react';
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { CtaBand, SecHead } from '../Components/PageParts';
import { kindOf } from '../Sections/Home/serviceArt';
import { registerServicePop } from '../lib/servicePop';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations, initServiceTabs } from '../lib/behaviors';

export default function Services({ services, popItems }) {
    usePageBehaviors([initAnimations, initServiceTabs]);
    // the service details arrive right after the page (deferred); until then a click opens the category page
    useEffect(() => { registerServicePop(popItems); }, [popItems]);
    const cards = services.slice(0, 5).map((s) => ({ title: s.title, text: s.short, kind: kindOf(s.slug), chips: s.items.slice(0, 3).map((i) => i.title), href: '/services/' + s.slug, cta: 'View service' }));
    return (
        <>
            <Seo />
            <PageHero compact crumb="Services" title="Our Services" lead="Development, design, marketing, security and social media. One team, one point of contact."
                cards={cards}
                cta={<>
                    <a className="hm-btn" href="/contact#brief">Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <a className="h2-ghost" href="#all-services">See what we do</a>
                </>} />
            <section className="block hm ph-sec wk2 sv2" id="all-services" data-sv2 data-replay data-threshold="0.1">
                <SecHead label="OUR SERVICES" title="Find the service you need" />
                <div className="wk2-tabs" role="tablist" aria-label="Service categories">
                    <button type="button" role="tab" className="on" data-tag="all" aria-selected="true">All</button>
                    {services.map((s) => <button key={s.slug} type="button" role="tab" data-tag={s.slug} aria-selected="false">{s.title}</button>)}
                </div>
                <div className="wk2-grid sv2-grid" id="sv2Grid">
                    {services.map((s) => (
                        <a key={s.slug} href={'/services/' + s.slug} className="sv2-card is-cat" data-tag="all" hidden>
                            <span className="sv2-ico"><Icon name={s.icon} size="20" /></span>
                            <span className="sv2-cap">
                                <small>{s.items_count + ' services'}</small>
                                <b>{s.title}</b>
                                <em>{s.short}</em>
                            </span>
                            <span className="wk2-go"><Icon name="arrow-right" size="16" /></span>
                        </a>
                    ))}
                    {services.flatMap((s) => s.items.map((i) => (
                        <a key={s.slug + '/' + i.slug} href={'/services/' + s.slug + '/' + i.slug} data-svc-pop className="sv2-card" data-tag={s.slug} hidden>
                            <span className="sv2-ico"><Icon name={s.icon} size="20" /></span>
                            <span className="sv2-cap">
                                <small>{s.title}</small>
                                <b>{i.title}</b>
                            </span>
                            <span className="wk2-go"><Icon name="arrow-right" size="16" /></span>
                        </a>
                    )))}
                </div>
            </section>

            <CtaBand />
        </>
    );
}
