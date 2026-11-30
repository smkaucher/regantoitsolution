/* The taskbar clock on the hero laptop shows the visitor's real time and date ([data-win-clock] inside the laptop).
   startWinClock(dv) -> cleanup. */
export function startWinClock(dv) {
    const clocks = dv.querySelectorAll('[data-win-clock]');
    if (!clocks.length) return () => {};
    const pad = (n) => (n < 10 ? '0' : '') + n;
    const tick = () => {
        const now = new Date();
        const h = now.getHours() % 12 === 0 ? 12 : now.getHours() % 12;
        const time = h + ':' + pad(now.getMinutes()) + (now.getHours() < 12 ? ' AM' : ' PM');
        const date = pad(now.getDate()) + '/' + pad(now.getMonth() + 1) + '/' + now.getFullYear();
        clocks.forEach((c) => { c.querySelector('b').textContent = time; c.querySelector('small').textContent = date; });
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
}
