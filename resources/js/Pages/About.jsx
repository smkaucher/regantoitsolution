/* About page: the home hero (still: the laptop shows what we do), who we are with the 360-degree ring, what we do
   as a bento of ten areas, how we work as a four-step line, the numbers and the closing band. */
import { usePage } from '@inertiajs/react';
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { CtaBand, SecHead } from '../Components/PageParts';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

const AREAS = [
    ['layers', 'Web & App Development', 'Websites, web apps and mobile apps built fast and built to last.'],
    ['sparkle', 'UI/UX Design', 'Simple, beautiful screens that people love to use.'],
    ['hex', 'Graphics & Branding', 'Logos, posters, banners and a look that people remember.'],
    ['chart', 'Digital Marketing', 'Social media, ads and content that bring you customers.'],
    ['rocket', 'SEO', 'Show up on Google and get found by the right people.'],
    ['shield', 'Cyber Security', 'Keep your data, website and business safe from attacks.'],
    ['cloud', 'Cloud & Hosting', 'Fast, safe servers, domains and email set up for you.'],
    ['gear', 'IT Support', 'Fixes, updates and help whenever something goes wrong.'],
    ['ring', 'E-commerce', 'Online shops with easy payment, delivery and order tools.'],
    ['wave', 'Software & Automation', 'Custom tools that save your time and remove manual work.'],
];
const STEPS = [
    ['01', 'Talk', 'Tell us your idea or problem. We listen first.'],
    ['02', 'Plan', 'We make a clear plan with a fair price and timeline.'],
    ['03', 'Build', 'We design and build it, and show you progress often.'],
    ['04', 'Launch & Support', 'We go live together, then we stay to help you grow.'],
];
const ORBIT = ['layers', 'sparkle', 'chart', 'shield', 'cloud', 'rocket']; // the ring around "360"

export default function About({ stats }) {
    const name = usePage().props.site?.site_name || 'Reganto IT Solution';
    usePageBehaviors([initAnimations]);
    const cards = AREAS.slice(0, 5).map(([icon, title, text]) => ({ title, text, icon, href: '/services' }));
    return (
        <>
            <Seo />
            <PageHero crumb="About Us" title="About Us" lead="One team for everything digital, from the first idea to launch and beyond."
                cards={cards}
                cta={<>
                    <a className="hm-btn" href="/contact#brief">Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <a className="h2-ghost" href="#who">See what we do</a>
                </>} />

            <section className="block hm ph-sec ab2-intro" id="who" data-replay data-threshold="0.2">
                <div className="ab2-copy">
                    <p className="hm-eb" data-a="up"><i></i><span>WHO WE ARE</span></p>
                    <h2 data-a="up" style={{ '--d': '.1s' }}>Design. Develop. <em>Grow.</em></h2>
                    <p data-a="up" style={{ '--d': '.2s' }}>{name + ' is a full-service digital studio. We give you a '}<b>360° service</b>: whatever your business needs in the digital world, our team can do it.</p>
                    <p data-a="up" style={{ '--d': '.3s' }}>We build websites and apps, design your brand, run your marketing and SEO, protect you from cyber threats, and support your IT every day. One team, one place, no hand-offs.</p>
                    <a className="hm-btn" href="/contact" data-a="up" style={{ '--d': '.4s' }}>Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                </div>
                <div className="ab2-orbit" data-a="up" style={{ '--d': '.2s' }} aria-hidden="true">
                    <div className="ab2-core"><strong>360°</strong><span>Digital service</span></div>
                    {ORBIT.map((icon, i) => <i key={icon} style={{ '--a': (i * 60) + 'deg' }}><Icon name={icon} size="22" /></i>)}
                </div>
            </section>

            <section className="block hm ph-sec" data-replay data-threshold="0.08">
                <SecHead label="WHAT WE DO" title="Everything you need, in one place" />
                <div className="ab2-grid">
                    {AREAS.map(([icon, title, text], i) => (
                        <article key={title} className={'ab2-card' + (i < 2 ? ' big' : '')} data-a="up" style={{ '--d': ((i % 4) * 0.07) + 's' }}>
                            <span className="ab2-ico"><Icon name={icon} size={i < 2 ? 26 : 22} /></span>
                            <h3>{title}</h3>
                            <p>{text}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="block hm ph-sec" data-replay data-threshold="0.12">
                <SecHead label="HOW WE WORK" title="Simple steps, clear results" />
                <ol className="ab2-steps">
                    {STEPS.map(([n, title, text], i) => (
                        <li key={n} data-a="up" style={{ '--d': (i * 0.1) + 's' }}><span>{n}</span><h3>{title}</h3><p>{text}</p></li>
                    ))}
                </ol>
            </section>

            {stats.length ? (
                <section className="block ph-sec">
                    <div className="ab2-stats">
                        {stats.map((s, i) => <div key={i}><b>{s.value}</b><span>{s.label}</span></div>)}
                    </div>
                </section>
            ) : null}

            <CtaBand href="/contact#brief" />
        </>
    );
}
