/* Projects page: the home hero (the laptop goes through recent projects), then filter tabs and project cards; a card
   opens the project in a pop-up with its photos, details and more work. /projects?open={slug} opens with that
   project shown. */
import { useEffect, useMemo, useRef, useState } from 'react';
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { SecHead } from '../Components/PageParts';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

function ProjectModal({ project, all, onPick, onClose, closing }) {
    const [image, setImage] = useState(project.images[0] || '');
    const [shown, setShown] = useState(false);
    const scroll = useRef(null);
    useEffect(() => { setImage(project.images[0] || ''); if (scroll.current) scroll.current.scrollTop = 0; }, [project]);
    useEffect(() => {
        const id = requestAnimationFrame(() => setShown(true));
        document.body.style.overflow = 'hidden';
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => { cancelAnimationFrame(id); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); };
    }, [onClose]);

    // More work: projects sharing a tag first
    const more = useMemo(() => all.filter((x) => x.slug !== project.slug)
        .map((x, i) => ({ x, i, s: x.tags.some((t) => project.tags.includes(t)) ? 0 : 1 }))
        .sort((a, b) => a.s - b.s || a.i - b.i).slice(0, 6).map((o) => o.x), [all, project]);

    return (
        <div className={'pm' + (shown && !closing ? ' on' : '')} id="pm">
            <div className="pm-back" onClick={onClose}></div>
            <div className="pm-box" role="dialog" aria-modal="true" aria-labelledby="pmTitle">
                <button type="button" className="pm-x" aria-label="Close" onClick={onClose}>×</button>
                <div className="pm-scroll" ref={scroll}>
                    <div className="pm-top">
                        <div className="pm-gal">
                            <img id="pmMain" src={image} alt={project.title} />
                            <div className="pm-thumbs" id="pmThumbs">
                                {project.images.length > 1 ? project.images.map((s) => (
                                    <button type="button" key={s} className={s === image ? 'on' : ''} onClick={() => setImage(s)}><img src={s} alt="" loading="lazy" /></button>
                                )) : null}
                            </div>
                        </div>
                        <div className="pm-info">
                            <small id="pmCat">{project.category || ''}</small>
                            <h2 id="pmTitle">{project.title}</h2>
                            <p className="pm-sum" id="pmSum">{project.summary || ''}</p>
                            <div className="pm-desc" id="pmDesc" dangerouslySetInnerHTML={{ __html: project.description || '' }} />
                            <ul className="pm-meta" id="pmMeta">
                                {project.client ? <li><b>Client</b><span>{project.client}</span></li> : null}
                                {project.category ? <li><b>Category</b><span>{project.category}</span></li> : null}
                            </ul>
                            <a className="btn btn-sm" id="pmVisit" target="_blank" rel="noreferrer" href={project.url || undefined} hidden={!project.url}>Visit site ↗</a>
                        </div>
                    </div>
                    <div className="pm-more">
                        <h3>More work</h3>
                        <div className="pm-more-grid" id="pmMore">
                            {more.map((o) => (
                                <a key={o.slug} href={'/projects/' + o.slug} onClick={(e) => { e.preventDefault(); onPick(o.slug); }}>
                                    {o.images[0] ? <img src={o.images[0]} alt="" loading="lazy" /> : <span className="pg-ph">{o.title}</span>}
                                    <b>{o.title}</b>
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Projects({ tabs, projects }) {
    usePageBehaviors([initAnimations]);
    const [tab, setTab] = useState('All');
    const [openSlug, setOpenSlug] = useState(() => new URLSearchParams(window.location.search).get('open'));
    const [closing, setClosing] = useState(false);
    const bySlug = useMemo(() => Object.fromEntries(projects.map((p) => [p.slug, p])), [projects]);
    const current = openSlug ? bySlug[openSlug] : null;

    const close = useMemo(() => () => {
        setClosing(true);
        setTimeout(() => { setOpenSlug(null); setClosing(false); }, 200);
    }, []);

    const cards = projects.filter((p) => p.cover).slice(0, 5).map((p) => ({ title: p.title, text: p.category, image: p.cover, icon: 'layers', href: '/projects/' + p.slug, cta: 'View project' }));
    return (
        <>
            <Seo />
            <PageHero crumb="Projects" title="Our Projects" lead="Recent UI/UX, web, software, graphics and branding work. Click any project to see the details."
                cards={cards}
                facts={projects.length ? [[projects.length, 'Projects']] : null}
                cta={<>
                    <a className="hm-btn" href="/contact#brief">Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <a className="h2-ghost" href="#pgFilter">Explore our work</a>
                </>} />
            <section className="block hm ph-sec" id="pgFilter" data-replay data-threshold="0.08">
                <SecHead label="OUR WORK" title="All projects" />
                <div className="wk2-tabs" role="tablist">
                    {['All', ...tabs].map((t) => <button key={t} type="button" role="tab" className={t === tab ? 'on' : ''} aria-selected={t === tab ? 'true' : 'false'} data-cat={t} onClick={() => setTab(t)}>{t}</button>)}
                </div>
                <div className="pg-cards pg-proj">
                    {projects.length ? projects.map((p) => (
                        <a key={p.slug} className="pg-card" data-slug={p.slug} href={'/projects/' + p.slug}
                            hidden={tab !== 'All' && !p.tags.includes(tab)}
                            onClick={(e) => { e.preventDefault(); setOpenSlug(p.slug); }}>
                            {p.cover ? <img src={p.cover} alt={p.title} loading="lazy" /> : <div className="pg-ph">{p.title}</div>}
                            <small>{p.category}</small><h3>{p.title}</h3>
                        </a>
                    )) : <p className="sub">No projects yet.</p>}
                </div>
            </section>
            {current ? <ProjectModal project={current} all={projects} onPick={setOpenSlug} onClose={close} closing={closing} /> : null}
        </>
    );
}
