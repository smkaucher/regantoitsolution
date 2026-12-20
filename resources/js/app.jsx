/* The React public pages (Inertia). Each page in Pages/ is rendered inside the shared SiteLayout. */
import { createInertiaApp, router } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import SiteLayout from './Layouts/SiteLayout';
import './lib/translate';

/* The website theme (Admin > Site settings). The page HTML already carries it, but the service worker may show a
   stored copy of the page from before the admin switched themes: every page change brings fresh page data, so the
   current theme is put in place on the first click instead of waiting for the next full visit. */
function applyTheme(theme) {
    if (!theme || !theme.key) return;
    const html = document.documentElement;
    let link = document.getElementById('site-theme-css');
    if (html.dataset.theme === theme.key && (theme.css ? link : !link)) return;
    html.dataset.theme = theme.key;
    if (!theme.css) { if (link) link.remove(); return; }
    if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.id = 'site-theme-css'; document.head.appendChild(link); }
    if (link.getAttribute('href') !== theme.css) link.setAttribute('href', theme.css);
}

createInertiaApp({
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.jsx');
        return pages[`./Pages/${name}.jsx`]().then((module) => {
            const page = module.default;
            page.layout = page.layout || ((p) => <SiteLayout>{p}</SiteLayout>);
            return page;
        });
    },
    setup({ el, App, props }) {
        applyTheme(props.initialPage.props.theme);
        router.on('navigate', (e) => applyTheme(e.detail.page.props.theme)); // page data from a click is always fresh
        createRoot(el).render(<App {...props} />);
    },
    progress: { color: '#0d9488', showSpinner: false },
});
