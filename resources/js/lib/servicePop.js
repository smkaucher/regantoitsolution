/* The service pop-up's state (rendered by Components/ServicePop.jsx). Pages register the details of their services
   (registerServicePop), so a click on any service link opens the pop-up at once, with nothing to fetch.
   The pop-up puts the service's address in the address bar; going Back closes it. Its own Back is handled before
   Inertia's (capture listener), so Inertia never reloads the page underneath. */
import { router } from '@inertiajs/react';

const listeners = new Set();
let registry = {};
let openKey = null;
let pushed = false;      // we added a history entry for the pop-up
let pageUrl = null;      // the address of the page underneath (where Back / closing returns to)
let lastFocus = null;

const emit = () => listeners.forEach((f) => f());
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const getOpenKey = () => openKey;
export const getServiceItem = (key) => registry[key];

/** Add services: { "category-slug/service-slug": { title, category, icon, lead, image, points } } */
export function registerServicePop(items) {
    if (items) registry = { ...registry, ...items };
}

function show(key) {
    openKey = key;
    document.documentElement.classList.add('sp-lock');
    emit();
}
function hide() {
    if (openKey === null) return;
    openKey = null;
    pushed = false;
    document.documentElement.classList.remove('sp-lock');
    emit();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
}

/** Open a service. initial: the page was loaded on this service's address (nothing to push; base = the category page). */
export function openServicePop(key, url, { initial = false, base = null } = {}) {
    if (!registry[key]) return false;
    lastFocus = document.activeElement;
    if (initial) pageUrl = base;
    else if (!pushed) {
        pageUrl = window.location.pathname + window.location.search;
        window.history.pushState({ ...(window.history.state || {}), sp: 1 }, '', url);
        pushed = true;
    }
    show(key);
    return true;
}

export function closeServicePop() {
    if (openKey === null) return;
    if (pushed) { window.history.back(); return; } // the popstate handler hides it
    hide();
    // opened from a direct link: the address goes back to the category page
    if (pageUrl) { window.history.replaceState(window.history.state, '', pageUrl); pageUrl = null; }
}

/** Leave for another page (e.g. "Start a project"): the pop-up's history entry becomes the page's own again first,
 *  so Back from the next page returns to a page that matches its address. */
export function leaveServicePop(href) {
    if (pushed || pageUrl) {
        const { sp, ...rest } = window.history.state || {};
        window.history.replaceState(rest, '', pageUrl || window.location.pathname);
    }
    pageUrl = null;
    hide();
    router.visit(href);
}

/* The browser's Back button. This is registered as soon as the script loads, i.e. before Inertia starts and adds its
   own popstate listener, so ours runs first and can keep Inertia from rebuilding the page under the pop-up. */
if (typeof window !== 'undefined') {
    window.addEventListener('popstate', (e) => {
        if (pushed || openKey !== null) {
            hide();
            e.stopImmediatePropagation(); // ours, not a page change: Inertia must not handle it
        }
    }, true);
}

/** Clicks on service links. Returns a cleanup. */
export function initServicePop() {
    const onClick = (e) => {
        const a = e.target.closest && e.target.closest('a[data-svc-pop]');
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const url = new URL(a.href, window.location.href);
        const m = url.pathname.match(/^\/services\/([^/]+)\/([^/]+)$/);
        e.preventDefault();
        e.stopPropagation();
        if (m && openServicePop(m[1] + '/' + m[2], url.pathname)) return;
        router.visit(url.pathname); // the details are not here yet: the category page opens it
    };
    document.addEventListener('click', onClick, true);
    return () => {
        document.removeEventListener('click', onClick, true);
        hide();
    };
}
