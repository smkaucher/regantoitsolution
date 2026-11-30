/* One project: the home hero (the laptop shows this project, then more of our work), then the cover, description,
   gallery and project info, and more projects. */
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { SecHead } from '../Components/PageParts';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations } from '../lib/behaviors';

export default function Project({ project, related }) {
    usePageBehaviors([initAnimations], [project.title]);
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // this project first, then more of our work
    const cards = [project, ...related].filter((p) => p.cover).slice(0, 5)
        .map((p) => ({ title: p.title, text: p.category, image: p.cover, icon: 'layers', href: '/projects/' + p.slug, cta: 'View project' }));
    return (
        <>
            <Seo />
            <PageHero key={project.slug} crumb={'Projects / ' + project.title} title={project.title} lead={project.summary}
                cards={cards}
                cta={<>
                    <a className="hm-btn" href="/contact#brief">Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    {project.url ? <a className="h2-ghost" href={project.url} target="_blank" rel="noreferrer">Visit site ↗</a> : null}
                </>} />
            <section className="block hm ph-sec pg-split" data-replay data-threshold="0.08">
                <div>
                    {project.cover ? <img className="pg-cover" src={project.cover} alt={project.title} /> : null}
                    <div className="pg-prose" dangerouslySetInnerHTML={{ __html: project.description || '<p>' + esc(project.summary) + '</p>' }} />
                    {project.images.length ? <div className="pg-gallery">{project.images.map((src) => <img key={src} src={src} alt="" loading="lazy" />)}</div> : null}
                </div>
                <aside className="pg-side">
                    <h4>Project info</h4>
                    <ul>
                        {project.client ? <li><b>Client</b><span>{project.client}</span></li> : null}
                        {project.category ? <li><b>Category</b><span>{project.category}</span></li> : null}
                    </ul>
                    {project.url ? <a className="hm-btn" href={project.url} target="_blank" rel="noreferrer">Visit site ↗</a> : null}
                </aside>
            </section>
            {related.length ? (
                <section className="block hm ph-sec" data-replay data-threshold="0.1">
                    <SecHead label="OUR WORK" title="More projects" />
                    <div className="pg-cards pg-proj">
                        {related.map((p) => (
                            <a key={p.slug} className="pg-card" href={'/projects/' + p.slug}>
                                {p.cover ? <img src={p.cover} alt="" /> : <div className="pg-ph">{p.title}</div>}
                                <small>{p.category}</small><h3>{p.title}</h3>
                            </a>
                        ))}
                    </div>
                </section>
            ) : null}
        </>
    );
}
