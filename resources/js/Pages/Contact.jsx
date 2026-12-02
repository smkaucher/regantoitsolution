/* Contact: the slim hero (the laptop goes through the ways to reach us), the project brief as four short steps with a
   progress bar, a ticket on the side for people who would rather talk, and the office map.
   The brief (components/BriefForm.jsx, also drawn on the home page laptop's screen) is saved to Admin > Project
   requests by ContactController@store. */
import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import Seo from '../Components/Seo';
import PageHero from '../Components/PageHero';
import Icon from '../Components/Icon';
import { BriefForm } from '../Components/BriefForm';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

function DhakaClock() {
    const [now, setNow] = useState('--:--');
    useEffect(() => {
        const tick = () => setNow(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' }));
        tick();
        const id = setInterval(tick, 15000);
        return () => clearInterval(id);
    }, []);
    return <b className="ct-clock">{now}</b>;
}

export default function Contact({ serviceTitles, preselect, timelines, sent, plan, address, mapQuery }) {
    usePageBehaviors([initAnimations]);
    const site = usePage().props.site || {};
    const mail = site.email || null;
    const tel = site.phone ? site.phone.replace(/[^\d+]/g, '') : null;
    const wa = site.whatsapp || null;

    // the ways to reach us, going round the hero's glass screens and the laptop
    const cards = [
        wa && { title: 'WhatsApp', text: 'Chat with us now', icon: 'whatsapp', href: wa, cta: 'WhatsApp' },
        mail && { title: 'Email', text: mail, icon: 'mail', href: 'mailto:' + mail, cta: 'Email' },
        tel && { title: 'Call', text: site.phone, icon: 'phone', href: 'tel:' + tel, cta: 'Call' },
        { title: 'Visit', text: address, icon: 'rocket', href: site.map_url || '#brief', cta: 'Get directions' },
    ].filter(Boolean);

    return (
        <>
            <Seo />
            <PageHero compact crumb="Contact" title="Start a project" lead="Tell us what you want to build. We read every brief and reply within 30 minutes."
                cards={cards}
                cta={<a className="hm-btn" href="#brief">Send the brief <span><Icon name="arrow-right" size="14" /></span></a>} />

            <section className="block hm ph-sec ct2" id="brief" data-replay data-threshold="0.05">
                <BriefForm serviceTitles={serviceTitles} preselect={preselect} timelines={timelines} sent={sent} plan={plan} />

                {/* For people who would rather talk: the same ticket as on the service pages */}
                <aside className="svx-book ct-ticket">
                    <div className="svx-top">
                        <span className="svx-glyph" aria-hidden="true"><Icon name="phone" size={120} /></span>
                        <div className="svx-status">
                            <span className="svx-live">Available: 24/7</span>
                            <span className="svx-ring" aria-hidden="true">
                                <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" /><circle className="fg" cx="32" cy="32" r="27" /></svg>
                                <b>30</b><small>min reply</small>
                            </span>
                        </div>
                        <h3>Prefer to talk?</h3>
                        <p>Message or call us and we will get back within 30 minutes.</p>
                        <div className="ct-time"><DhakaClock /><small>Dhaka time</small></div>
                    </div>
                    <div className="svx-act">
                        <div className="svx-ways">
                            {wa ? <a className="wa" href={wa} target="_blank" rel="noreferrer"><i><Icon name="whatsapp" size="18" /></i><span><b>WhatsApp</b><small>Chat with us now</small></span><Icon name="arrow-right" size="15" /></a> : null}
                            {mail ? <a className="em" href={'mailto:' + mail}><i><Icon name="mail" size="18" /></i><span><b>Email</b><small>{mail}</small></span><Icon name="arrow-right" size="15" /></a> : null}
                            {tel ? <a className="ph" href={'tel:' + tel}><i><Icon name="phone" size="18" /></i><span><b>Phone call</b><small>{site.phone}</small></span><Icon name="arrow-right" size="15" /></a> : null}
                        </div>
                        <div className="ct-next">
                            <h4>What happens next</h4>
                            <ol>
                                <li><b>We reply within 30 minutes</b><span>We read your brief and ask the questions that matter.</span></li>
                                <li><b>A free 15-minute strategy call</b><span>We talk through what you need and what to build first.</span></li>
                                <li><b>A clear quote</b><span>Scope, timeline and price in writing before any work starts.</span></li>
                            </ol>
                        </div>
                    </div>
                </aside>
            </section>

            <section className="block">
                <div className="map-card">
                    <div className="map-info">
                        <span className="map-pin"><Icon name="rocket" size="22" /></span>
                        <h3>Visit our office</h3>
                        <p>{address}</p>
                        <a className="hm-btn" href={site.map_url} target="_blank" rel="noreferrer">Get directions <span><Icon name="arrow-right" size="14" /></span></a>
                    </div>
                    <div className="map-frame">
                        <iframe title="Reganto IT Solution on the map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
                            src={'https://maps.google.com/maps?q=' + encodeURIComponent(mapQuery) + '&z=16&output=embed'}></iframe>
                    </div>
                </div>
            </section>
        </>
    );
}
