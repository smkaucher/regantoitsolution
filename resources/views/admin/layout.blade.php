<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex,nofollow">
    <title>@yield('title', 'Dashboard') – Admin</title>
    @include('partials.favicons')
    <link rel="stylesheet" href="{{ asset('assets/css/admin.css') }}?v={{ filemtime(public_path('assets/css/admin.css')) }}">
</head>
<body class="ad">
<input type="checkbox" id="adMenu" class="ad-menu-chk" aria-hidden="true" tabindex="-1">
<label class="ad-scrim" for="adMenu" aria-hidden="true"></label>
@php
    $nav = [
        ['Dashboard', 'admin.dashboard', 'admin', 'home'],
        ['Site traffic', 'admin.traffic.*', 'traffic', 'chart'],
        ['Project requests', 'admin.requests.*', 'requests', 'inbox'],
        ['Services', 'admin.services.*', 'services', 'grid'],
        ['Pricing', 'admin.pricing.*', 'pricing', 'tag'],
        ['Campaigns', 'admin.campaigns.*', 'campaigns', 'mega'],
        ['Projects', 'admin.projects.*', 'projects', 'folder'],
        ['Team', 'admin.team.*', 'team', 'users'],
    ];
    // Small line icons for the sidebar (24x24, drawn with the current text colour).
    $ico = [
        'home' => '<path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10"/>',
        'inbox' => '<path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z"/>',
        'chart' => '<path d="M4 4v16h16M8 16v-4M12.5 16V8M17 16v-6"/>',
        'cog' => '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.1-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.1.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.1.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.1-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.1.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.1-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.1-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.1.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
        'grid' => '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
        'tag' => '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
        'mega' => '<path d="M3 10v4a1 1 0 0 0 1 1h2.5l5.5 4V5L6.5 9H4a1 1 0 0 0-1 1zM15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
        'doc' => '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
        'folder' => '<path d="M3 6.5h6l2 2.5h10V19H3z"/>',
        'users' => '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c.4-3.4 3-5.5 6-5.5s5.6 2.1 6 5.5M16 5.6a3 3 0 0 1 0 5.8M18 14.8c1.7.7 2.8 2.3 3 4.7"/>',
        'star' => '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9-4.3-4.1 5.9-.8z"/>',
        'page' => '<path d="M4 5h16v14H4zM4 9h16M8 13h5"/>',
        'out' => '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
        'eye' => '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
        'user' => '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.5-3.6 3.4-6 7-6s6.5 2.4 7 6"/>',
    ];
    $svg = fn ($k) => '<svg class="ad-ico" viewBox="0 0 24 24" aria-hidden="true">' . ($ico[$k] ?? $ico['page']) . '</svg>';
    $initials = collect(preg_split('/\s+/', trim(auth()->user()->name)))->filter()->take(2)->map(fn ($w) => mb_strtoupper(mb_substr($w, 0, 1)))->implode('');
@endphp
<aside class="ad-side">
    <a class="ad-brand" href="{{ route('admin.dashboard') }}"><img src="{{ asset('assets/img/logo.svg') }}" alt="Reganto IT Solution" width="1232" height="232"><small>Admin</small></a>
    <nav>
        @foreach($nav as [$label, $route, $match, $icon])
            <a href="{{ route(str_ends_with($route, '.*') ? str_replace('.*', '.index', $route) : $route) }}" class="{{ request()->routeIs($route) ? 'on' : '' }}">{!! $svg($icon) !!}<span class="ad-nl">{{ $label }}</span>@if($match === 'requests' && ($newReq = \App\Models\ProjectRequest::where('status', 'new')->count())) <span class="ad-badge">{{ $newReq }}</span>@endif</a>
        @endforeach
        <span class="ad-group">Home page content</span>
        @foreach(\App\Support\ContentTypes::all() as $key => $c)
            <a href="{{ route('admin.content.index', $key) }}" class="{{ request()->route('type') === $key ? 'on' : '' }}">{!! $svg('page') !!}<span class="ad-nl">{{ $c['label'] }}</span>@if($key === 'testimonials' && ($waitingReviews = \App\Models\Testimonial::waiting()->count())) <span class="ad-badge">{{ $waitingReviews }}</span>@endif</a>
        @endforeach
        <a href="{{ route('admin.legal.index') }}" class="{{ request()->routeIs('admin.legal.*') ? 'on' : '' }}">{!! $svg('doc') !!}<span class="ad-nl">Legal pages</span></a>
    </nav>
    <div class="ad-foot">
        <a href="{{ route('admin.profile') }}" class="{{ request()->routeIs('admin.profile') ? 'on' : '' }}">{!! $svg('user') !!}Profile</a>
        <a href="{{ route('admin.settings') }}" class="{{ request()->routeIs('admin.settings') ? 'on' : '' }}">{!! $svg('cog') !!}Site settings</a>
        <a href="{{ url('/') }}" target="_blank" rel="noreferrer">{!! $svg('eye') !!}View site ↗</a>
        <form method="POST" action="{{ route('admin.logout') }}">@csrf<button type="submit">{!! $svg('out') !!}Log out</button></form>
    </div>
</aside>
<main class="ad-main">
    <header class="ad-top">
        <label class="ad-burger" for="adMenu" title="Menu"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="sr-only">Menu</span></label>
        <h1>@yield('title', 'Dashboard')</h1>
        <div class="ad-top-r">
            <span class="ad-date">{{ now('Asia/Dhaka')->format('D, j M Y') }}</span>
            <a class="ad-me" href="{{ route('admin.profile') }}" title="Change your name, email or password"><i>{{ $initials }}</i><span>{{ auth()->user()->name }}</span></a>
        </div>
    </header>
    @if(session('ok'))<div class="ad-ok" role="status"><span>{{ session('ok') }}</span><button type="button" class="ad-x" aria-label="Dismiss" onclick="this.parentNode.remove()">×</button></div>@endif
    @if(in_array(session('expired'), ['saved_nothing', 'restored'], true))
        <div class="ad-err">The session had timed out, so that save didn't go through. What you typed is back in the form below: check it and save again. Photos have to be picked again.</div>
    @endif
    @if(request()->boolean('upload_error'))<div class="ad-err">Nothing was saved: the photos were too large to send together. Up to {{ ini_get('post_max_size') }} and {{ ini_get('max_file_uploads') }} files can go in one save. Add fewer or smaller photos, save, then add the rest.</div>@endif
    @yield('content')
</main>

{{-- One "Are you sure?" dialog for the whole admin. Any form, button or checkbox with data-confirm="message" asks
     here first (optional data-confirm-title and data-confirm-ok for the heading and the red button's label). --}}
<dialog class="ad-confirm" id="adConfirm" aria-labelledby="adConfirmTitle" aria-describedby="adConfirmMsg">
    <div class="ad-confirm-box">
        <span class="ad-confirm-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <h2 id="adConfirmTitle" data-c-title>Are you sure?</h2>
        <p id="adConfirmMsg" data-c-msg></p>
        <div class="ad-confirm-btns">
            <button type="button" class="ad-confirm-no" data-c-no>Cancel</button>
            <button type="button" class="ad-confirm-yes" data-c-ok>Delete</button>
        </div>
    </div>
</dialog>
<script>
// Keep the session alive while an admin page is open, so a long edit doesn't time out before it is saved.
document.querySelectorAll('.ad-side a').forEach(function (a) { a.addEventListener('click', function () { var c = document.getElementById('adMenu'); if (c) c.checked = false; }); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var c = document.getElementById('adMenu'); if (c) c.checked = false; } });
(function () { var ok = document.querySelector('.ad-ok'); if (ok) setTimeout(function () { ok.classList.add('gone'); setTimeout(function () { ok.remove(); }, 400); }, 6000); })();
setInterval(function () { fetch('{{ route('admin.ping') }}', { credentials: 'same-origin', cache: 'no-store' }).catch(function () {}); }, 10 * 60 * 1000);
(function () {
  var dlg = document.getElementById('adConfirm');
  if (!dlg || !dlg.showModal) return; // very old browsers: the action simply runs
  var title = dlg.querySelector('[data-c-title]'), msg = dlg.querySelector('[data-c-msg]');
  var ok = dlg.querySelector('[data-c-ok]'), no = dlg.querySelector('[data-c-no]'), pending = null;

  function ask(el, run) {
    title.textContent = el.dataset.confirmTitle || 'Are you sure?';
    msg.textContent = el.dataset.confirm;
    ok.textContent = el.dataset.confirmOk || 'Delete';
    pending = run;
    dlg.showModal();
    no.focus(); // the safe choice has focus, so Enter does not delete by accident
  }
  function cancel() { pending = null; if (dlg.open) dlg.close(); }

  ok.addEventListener('click', function () { var run = pending; pending = null; dlg.close(); if (run) run(); });
  no.addEventListener('click', cancel);
  dlg.addEventListener('cancel', function () { pending = null; }); // Esc
  dlg.addEventListener('click', function (e) { if (e.target === dlg) cancel(); }); // click on the dark backdrop

  // Forms (Delete buttons that post to the server)
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f.dataset.confirm || f.dataset.confirmed) return;
    e.preventDefault();
    var by = e.submitter;
    ask(f, function () {
      f.dataset.confirmed = '1';
      if (f.requestSubmit) f.requestSubmit(by || undefined); else f.submit();
    });
  }, true);

  // Photo uploads: check the server's limits before sending, so a too-big save never loses what was typed.
  var maxBytes = {{ (function ($v) { $n = (int) $v; $u = strtoupper(substr(trim($v), -1)); return $n * ($u === 'G' ? 1073741824 : ($u === 'M' ? 1048576 : ($u === 'K' ? 1024 : 1))); })(ini_get('post_max_size')) }};
  var maxFiles = {{ (int) ini_get('max_file_uploads') }};
  document.addEventListener('submit', function (e) {
    var f = e.target, bytes = 0, files = 0;
    if (f.enctype !== 'multipart/form-data') return;
    f.querySelectorAll('input[type=file]').forEach(function (i) { Array.prototype.forEach.call(i.files || [], function (x) { bytes += x.size; files++; }); });
    if (bytes < maxBytes * 0.95 && files <= maxFiles) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var box = f.querySelector('.ad-err.ad-upload') || f.insertBefore(document.createElement('div'), f.firstChild);
    box.className = 'ad-err ad-upload';
    box.textContent = 'Too many photos for one save: ' + files + ' files, ' + (bytes / 1048576).toFixed(1) + ' MB. One save can take up to '
      + maxFiles + ' files and ' + Math.floor(maxBytes / 1048576) + ' MB. Remove some, save, then add the rest.';
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, true);

  // Buttons that act in the page (Remove an item row) and "Remove image" checkboxes
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('button[data-confirm], input[data-confirm]');
    if (!el || el.dataset.confirmed) return;
    if (el.type === 'checkbox') {
      if (!el.checked) return; // un-ticking never needs asking
      e.preventDefault();      // keeps it un-ticked until confirmed
      ask(el, function () { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); });
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    ask(el, function () { el.dataset.confirmed = '1'; el.click(); delete el.dataset.confirmed; });
  }, true);
})();
</script>
</body>
</html>
