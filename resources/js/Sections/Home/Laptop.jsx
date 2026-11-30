/* The travelling laptop (#dv) of the home page, markup from home2.blade.php.
   laptopTravel.js moves #dv between the slots on the page (hero, Services, dock) and the 3D module moves it into
   its own layer, so #dv must not be a node React places itself: React renders the laptop's inside through a
   portal into a plain <div id="dv"> made here, and laptopTravel.js decides where that div lives. */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '../../Components/Icon';
import { kindOf, pad } from './serviceArt';
import { WinTaskbar, WinWallpaper } from '../../Components/WinScreen';
import { BriefForm } from '../../Components/BriefForm';

export function useLaptopElement() {
    const [el] = useState(() => {
        const d = document.createElement('div');
        d.className = 'dv';
        d.id = 'dv';
        d.setAttribute('aria-hidden', 'true');
        return d;
    });
    return el;
}

function Inside({ heroServices, services, brief }) {
    return (
        <div className="dv-3d">
            <div className="dv-lid">
                <div className="dv-bezel">
                    <i className="dv-cam"></i>
                    <div className="dv-screen">
                        {/* 1. Hero: the desktop wallpaper goes through the services (the glass screens show the ones around it) */}
                        <WinWallpaper cards={heroServices.map((s) => ({ title: s.title, text: s.short, chips: s.items, kind: kindOf(s.slug), cta: 'View service' }))} />
                        {/* 2. Services: one panel per category, switched in step with the pinned section */}
                        <div className="dv-scr" data-scr="svc">
                            <div className="sv-bar"><i></i><i></i><i></i><span>Our services</span><b data-sv-count>01 / {pad(services.length)}</b></div>
                            {services.map((s, i) => (
                                <article className={'sv-panel' + (i === 0 ? ' on' : '')} data-dv-panel key={s.slug}>
                                    <span className="sv-num">{pad(i + 1)}</span>
                                    <h3>{s.title}</h3>
                                    {s.short ? <p>{s.short}</p> : null}
                                    <ul>{s.items.map((it) => <li key={it}>{it}</li>)}</ul>
                                    <span className="sv-foot"><b>{s.items_count}+</b> services in this category</span>
                                </article>
                            ))}
                            <div className="sv-progress"><i data-sv-progress></i></div>
                        </div>
                        {/* 3. On the way down: the section being read */}
                        <div className="dv-scr" data-scr="mini">
                            <span className="mi-k">You're viewing</span>
                            <strong data-mini-label>Our work</strong>
                            <span className="mi-bar"><i data-mini-progress></i></span>
                            {/* While the Services section is being read (phones): the service in view, changing as you scroll */}
                            <div className="mi-svc">
                                <span className="mi-k">Our services</span>
                                <div className="mi-stack">
                                    {services.map((s, i) => (
                                        <div className={'mi-item' + (i === 0 ? ' on' : '')} data-mi-item key={s.slug}>
                                            <b>{pad(i + 1)}</b>
                                            <strong>{s.title}</strong>
                                        </div>
                                    ))}
                                </div>
                                <span className="mi-dots">{services.map((s, i) => <i key={s.slug} className={i === 0 ? 'on' : ''} data-mi-dot></i>)}</span>
                            </div>
                        </div>
                        {/* 4. Landed: the project brief, live (you can fill it in and submit it right on the laptop) */}
                        <div className="dv-scr" data-scr="cta">
                            <BriefForm inline serviceTitles={services.map((s) => s.title)} preselect={[]} timelines={brief.timelines} />
                        </div>
                        <WinTaskbar />
                    </div>
                </div>
            </div>
            <div className="dv-base"><div className="dv-deck"><span className="dv-keys"></span><span className="dv-pad"></span></div><div className="dv-lip"><i></i></div></div>
        </div>
    );
}

export default function Laptop({ el, heroServices, services, brief }) {
    return createPortal(<Inside heroServices={heroServices} services={services} brief={brief} />, el);
}
