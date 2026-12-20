/* The hero laptop's screen as a Windows desktop: the wallpaper slides through the page's cards (the services, the
   projects, the team...), desktop icons down the left, and the taskbar along the bottom (start button, search, pinned
   apps, wifi and a live clock). Used by the home hero (Sections/Home/Laptop.jsx) and the inner pages
   (Components/PageHero.jsx). The slides are driven by lib/heroCarousel.js, the clock by lib/winClock.js.
   card: { title, text, chips, kind | icon, image, cta } */
import Icon from './Icon';
import { ICONS, pad } from '../Sections/Home/serviceArt';

/* a card's little symbol: a named site icon, or one of the home's drawn ones */
export function Glyph({ card, className, size = 24 }) {
    if (card.icon) return <Icon name={card.icon} size={size} className={className} aria-hidden="true" />;
    return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[card.kind || 'chart'] }} />;
}

/* The wallpaper: one slide per card. A card with a photo uses it as the wallpaper; the others get the Windows blue
   with a big symbol. */
export function WinWallpaper({ cards, active = -1 }) {
    // active: the slide shown from the start, for a still screen; -1 leaves it to the carousel
    return (
        <div className={'dv-scr' + (active >= 0 ? ' on' : '')} data-scr="site" data-sl-track="0">
            {cards.map((c, i) => (
                <article className={'wp' + (i === active ? ' on' : '')} data-sl-card key={i}>
                    {c.image ? <img className="wp-img" src={c.image} alt="" decoding="async" /> : <span className="wp-glyph"><Glyph card={c} size={60} /></span>}
                    <div className="wp-in">
                        {cards.length > 1 ? <span className="wp-num">{pad(i + 1) + ' / ' + pad(cards.length)}</span> : null}
                        <h3>{c.title}</h3>
                        {c.text ? <p>{c.text}</p> : null}
                        {c.chips && c.chips.length ? <ul>{c.chips.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul> : null}
                        <span className="wp-go">{c.cta || 'View'} <Icon name="arrow-right" size="12" /></span>
                    </div>
                </article>
            ))}
            <div className="win-icons" aria-hidden="true">
                <span className="win-dico"><i className="win-app-ico pc"></i>This PC</span>
                <span className="win-dico"><i className="win-app-ico files"></i>Projects</span>
                <span className="win-dico"><i className="win-logo"><img src="/assets/img/logo.svg" alt="" width="1232" height="232" decoding="async" /></i>Reganto</span>
                <span className="win-dico"><i className="win-app-ico web"></i>Browser</span>
                <span className="win-dico"><i className="win-app-ico bin"></i>Recycle Bin</span>
            </div>
            <DoomHud />
            {cards.length > 1 && active < 0 ? <div className="wp-dots">{cards.map((c, i) => <i data-sl-dot key={i}></i>)}</div> : null}
        </div>
    );
}

/* Doomsday theme only: the screen as a dark control panel, with readouts round the card (a logo block, a ring, a bar
   chart, a line chart, small panels). `hidden` keeps it out of the Basic theme; doomsday.css shows it. */
const HUD_BARS = [34, 52, 41, 66, 48, 72, 58, 84, 63, 90, 76, 96];
function DoomHud() {
    return (
        <div className="dd-hud" hidden aria-hidden="true">
            <div className="hud-tl"><img src="/assets/img/logo.svg" alt="" width="1232" height="232" decoding="async" /><b></b><b></b><b></b></div>
            <div className="hud-ring"><i></i><i></i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><circle cx="12" cy="12" r="3" /></svg></div>
            <div className="hud-bars">{HUD_BARS.map((h, i) => <i key={i} style={{ height: h + '%' }}></i>)}</div>
            <div className="hud-tr"><span><i></i><b></b></span><span><i></i><b></b></span><span><i></i><b></b></span></div>
            <div className="hud-mini"><span><b>98%</b><small>UPTIME</small></span><span><b>24/7</b><small>ONLINE</small></span></div>
            <svg className="hud-line" viewBox="0 0 120 50" preserveAspectRatio="none">
                <path className="a" d="M0 44 L12 38 L24 40 L36 30 L48 33 L60 22 L72 26 L84 15 L96 18 L108 8 L120 4 L120 50 L0 50Z" />
                <path className="l" d="M0 44 L12 38 L24 40 L36 30 L48 33 L60 22 L72 26 L84 15 L96 18 L108 8 L120 4" />
            </svg>
        </div>
    );
}

/* The taskbar, along the bottom of every screen of the laptop */
export function WinTaskbar() {
    return (
        <div className="win-task" aria-hidden="true">
            <span className="win-apps">
                <i className="win-start"><b></b><b></b><b></b><b></b></i>
                <i className="win-search"></i>
                <i className="win-app-ico files"></i>
                <i className="win-app-ico web on"></i>
                <i className="win-app-ico store"></i>
                <i className="win-app-ico mail"></i>
            </span>
            <span className="win-tray"><i className="win-wifi"></i><span className="win-clock" data-win-clock><b>10:00 AM</b><small>01/01/2026</small></span></span>
        </div>
    );
}
