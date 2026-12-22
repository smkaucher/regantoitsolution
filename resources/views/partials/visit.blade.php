{{-- Counts the visit for Admin > Site traffic (VisitController). Runs on the first load and on every page change without
     a reload. One request at a time, so the visitor cookie from the first one is there for the next. --}}
<script>
(function () {
    var last = null, first = true, queue = Promise.resolve();
    function send() {
        var path = location.pathname;
        if (path === last) return;
        last = path;
        var body = { path: path };
        if (first) { body.entry = 1; body.query = location.search; body.ref = document.referrer; first = false; }
        queue = queue.then(function () {
            return fetch(@json(route('visit', [], false)), {
                method: 'POST', credentials: 'same-origin', keepalive: true,
                headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
            });
        }).catch(function () {});
    }
    send();
    document.addEventListener('inertia:navigate', send);
})();
</script>
