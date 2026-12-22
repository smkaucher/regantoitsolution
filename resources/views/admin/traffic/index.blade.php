@extends('admin.layout')
@section('title', 'Site traffic')
@section('content')
@php
    $isToday = $day->equalTo($today);
    $link = fn (array $p) => route('admin.traffic.index', array_filter($p + ['date' => $isToday ? null : $day->format('Y-m-d'), 'source' => $source]));
    $peak = max(1, (int) $week->max('n'));
    $most = max(1, (int) $sources->max('visitors'));
    $people = fn ($n) => $n . ' ' . \Illuminate\Support\Str::plural('visitor', (int) $n);
    $adVisitors = (int) ($sources['fb_ad']->visitors ?? 0);
@endphp

<section class="db-hero">
    <div class="db-hello">
        <h2>{{ $people($totals->visitors) }} {{ $isToday ? 'today' : 'on ' . $day->format('j M Y') }}</h2>
        <p>{{ $adVisitors }} came from a Facebook ad. {{ $totals->fresh }} visited for the first time.</p>
        <form class="db-quick tr-day" method="GET" action="{{ route('admin.traffic.index') }}">
            @if($source)<input type="hidden" name="source" value="{{ $source }}">@endif
            <a class="ad-btn{{ $isToday ? '' : ' ghost' }}" href="{{ $link(['date' => null]) }}">Today</a>
            <a class="ad-btn{{ $day->equalTo($today->subDay()) ? '' : ' ghost' }}" href="{{ $link(['date' => $today->subDay()->format('Y-m-d')]) }}">Yesterday</a>
            <input type="date" name="date" aria-label="Pick a day" value="{{ $day->format('Y-m-d') }}" max="{{ $today->format('Y-m-d') }}" required>
            <button class="ad-btn ghost" type="submit">Show day</button>
        </form>
    </div>
    <div class="db-week" aria-label="Visitors per day, 7 days">
        <div class="db-week-h"><span>Visitors per day</span></div>
        <div class="db-bars">
            @foreach($week as $d)
                <a class="db-bar{{ $loop->last ? ' today' : '' }}" href="{{ $link(['date' => $d['day']->format('Y-m-d')]) }}" title="{{ $d['day']->format('j M') }}: {{ $people($d['n']) }}">
                    <i style="--h:{{ round($d['n'] / $peak * 100) }}%"></i>
                    <small>{{ $d['day']->format('D') }}</small>
                    <em>{{ $d['n'] }}</em>
                </a>
            @endforeach
        </div>
    </div>
</section>

<section class="ad-stats tr-stats">
    <div class="ad-stat tr-stat"><b>{{ $totals->visitors }}</b><span>Visitors</span></div>
    <div class="ad-stat tr-stat"><b>{{ $adVisitors }}</b><span>From a Facebook ad</span></div>
    <div class="ad-stat tr-stat"><b>{{ $totals->visits }}</b><span>Visits</span></div>
    <div class="ad-stat tr-stat"><b>{{ $totals->views }}</b><span>Pages opened</span></div>
</section>

<div class="db-cols">
    <section class="ad-panel">
        <h2>Where they came from</h2>
        @foreach(\App\Models\SiteVisit::SOURCES as $key => [$label, $about])
            @php $n = (int) ($sources[$key]->visitors ?? 0); @endphp
            <a class="tr-src{{ $source === $key ? ' on' : '' }}" href="{{ $link(['source' => $key]) }}#visits">
                <span><b>{{ $label }}</b><small>{{ $about }}</small></span>
                <em>{{ $n }}</em>
                <i style="--w:{{ round($n / $most * 100) }}%"></i>
            </a>
        @endforeach
        <p class="ad-hint">Someone who came two ways in one day counts in both rows.</p>
    </section>

    <section class="ad-panel">
        <h2>Ad campaigns</h2>
        @if($campaigns->isNotEmpty())
            <table class="ad-table">
                <thead><tr><th>Campaign</th><th>Ad</th><th>Visitors</th></tr></thead>
                <tbody>
                @foreach($campaigns as $c)
                    <tr><td><b>{{ $c->campaign ?: 'No name' }}</b></td><td>{{ $c->ad ?: '—' }}</td><td>{{ $c->visitors }}</td></tr>
                @endforeach
                </tbody>
            </table>
        @else
            <p class="ad-empty">No visitors from a marked ad on this day.</p>
        @endif
        <details class="tr-help" @if($campaigns->isEmpty()) open @endif>
            <summary>Mark your Facebook ads so they are counted here</summary>
            <p>Facebook does not tell a website whether a click came from an ad or a normal post. In Ads Manager, open the ad, go to Tracking, and paste this into "URL parameters":</p>
            <code>@verbatim utm_source={{site_source_name}}&amp;utm_medium=paid&amp;utm_campaign={{campaign.name}}&amp;utm_content={{ad.name}} @endverbatim</code>
            <p>Do this for every ad. Until then its clicks show as "Facebook, not marked as ad".</p>
        </details>
    </section>
</div>

<section class="ad-panel tr-visits" id="visits">
    <h2>Who visited @if($source)<span class="ad-badge">{{ \App\Models\SiteVisit::SOURCES[$source][0] }}</span><a class="ad-more" href="{{ $link(['source' => null]) }}#visits">Show all</a>@endif</h2>
    <table class="ad-table">
        <thead><tr><th>Time</th><th>Visitor</th><th>Came from</th><th>Pages opened</th><th>Device</th></tr></thead>
        <tbody>
        @forelse($visits as $v)
            @php $who = $names[$v->visitor_id] ?? null; $pages = $v->pages ?? []; @endphp
            <tr>
                <td class="tr-time">{{ $v->created_at->timezone('Asia/Dhaka')->format('g:i A') }}</td>
                <td>
                    @if($who)<a href="{{ route('admin.requests.show', $who) }}"><b>{{ $who->name }}</b></a><br><span class="ad-sub">{{ $who->phone }}</span>
                    @else<b>Visitor {{ strtoupper(substr($v->visitor_id, 0, 6)) }}</b><br><span class="ad-sub">{{ $v->ip }}</span>@endif
                    <span class="ad-badge {{ $v->is_new ? 'new' : 'spam' }}">{{ $v->is_new ? 'First visit' : 'Returning' }}</span>
                </td>
                <td>
                    <span class="ad-badge {{ $v->source === 'fb_ad' ? 'closed' : '' }}">{{ $v->sourceLabel() }}</span>
                    @if($v->campaign || $v->referrer)<br><span class="ad-sub">{{ implode(' / ', array_filter([$v->campaign, $v->ad])) ?: $v->referrer }}</span>@endif
                </td>
                <td class="tr-pages">
                    @if(count($pages) > 1)
                        <details><summary>{{ $v->page_views }} pages, from {{ $pages[0] }}</summary><ol>@foreach($pages as $p)<li>{{ $p }}</li>@endforeach</ol></details>
                    @else{{ $pages[0] ?? '—' }}@endif
                </td>
                <td>{{ $v->device }}</td>
            </tr>
        @empty
            <tr><td colspan="5" class="ad-empty">No visits {{ $source ? 'from this source ' : '' }}{{ $isToday ? 'yet today' : 'on this day' }}.</td></tr>
        @endforelse
        </tbody>
    </table>
    <p class="ad-hint">A visitor is one browser on one device. A name shows once they have sent a project request. Search robots and signed-in admins are not counted.</p>
</section>
{{ $visits->links('admin.pagination') }}
@endsection
