/* Team page: a slim hero (the photo and the words), then one section per team group; each fades in as it scrolls
   into view. */
import Seo from '../Components/Seo';
import Icon from '../Components/Icon';
import PageHero from '../Components/PageHero';
import { SecHead, TeamCards } from '../Components/PageParts';
import { usePageBehaviors } from '../lib/useBehaviors';
import { initAnimations, initTeamGroups } from '../lib/behaviors';

export default function Team({ groups }) {
    usePageBehaviors([initAnimations, initTeamGroups]);
    return (
        <>
            <Seo />
            <PageHero compact plain crumb="Team" title="Our IT Team" lead="The designers and engineers behind every project."
                cta={<>
                    <a className="hm-btn" href="/contact#brief">Start a project <span><Icon name="arrow-right" size="14" /></span></a>
                    <a className="h2-ghost" href="#members">Meet the team</a>
                </>} />
            <div id="members" className="ph-anchor"></div>
            {groups.length ? groups.map((g) => (
                <section className="block hm ph-sec tm-group" key={g.name}>
                    {g.name ? <SecHead label="Team" title={g.name} /> : null}
                    <TeamCards team={g.members} cover={g.cover} />
                </section>
            )) : (
                <section className="block hm ph-sec"><p className="sub">Team members will appear here soon.</p></section>
            )}
        </>
    );
}
