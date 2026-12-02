@extends('admin.layout')
@section('title', 'Dashboard')
@section('content')
@php
    $hour = (int) now('Asia/Dhaka')->format('G');
    $hello = $hour < 12 ? 'Good morning' : ($hour < 17 ? 'Good afternoon' : 'Good evening');
    $first = explode(' ', trim(auth()->user()->name))[0];
    $newCount = $counts[0][1];
    $peak = max(1, (int) $week->max('n'));
    $ago = function (int $m) {
        if ($m < 1) return 'just now';
        if ($m < 60) return $m . ' min';
        if ($m < 1440) return intdiv($m, 60) . ' h ' . ($m % 60 ? ($m % 60) . ' min' : '');
        return intdiv($m, 1440) . ' d';
    };
@endphp

<section class="db-hero">
    <div class="db-hello">
        <h2>{{ $hello }}, {{ $first }}.</h2>
        <p>
            @if($newCount > 0)
                {{ $newCount }} new {{ \Illuminate\Support\Str::plural('request', $newCount) }} {{ $newCount === 1 ? 'is' : 'are' }} waiting for a reply. The Contact page promises an answer within 30 minutes.
            @else
                No one is waiting for a reply. New project requests will show up here the moment they arrive.
            @endif
        </p>
        <div class="db-quick">
            <a class="ad-btn" href="{{ route('admin.requests.index', ['status' => 'new']) }}">Open new requests</a>
            <a class="ad-btn ghost" href="{{ route('admin.services.index') }}">Edit services</a>
            <a class="ad-btn ghost" href="{{ route('admin.pricing.index') }}">Edit pricing</a>
            <a class="ad-btn ghost" href="{{ url('/') }}" target="_blank" rel="noreferrer">View site ↗</a>
        </div>
    </div>
    <div class="db-week" aria-label="Project requests in the last 7 days">
        <div class="db-week-h"><b>{{ $weekTotal }}</b><span>{{ \Illuminate\Support\Str::plural('request', $weekTotal) }} in the last 7 days</span></div>
        <div class="db-bars">
            @foreach($week as $d)
                <div class="db-bar{{ $loop->last ? ' today' : '' }}" title="{{ $d['date'] }}: {{ $d['n'] }}">
                    <i style="--h:{{ round($d['n'] / $peak * 100) }}%"></i>
                    <small>{{ $d['label'] }}</small>
                    <em>{{ $d['n'] }}</em>
                </div>
            @endforeach
        </div>
    </div>
</section>

<section class="ad-stats">
    @foreach($counts as [$label, $n, $url, $icon])
        <a class="ad-stat" href="{{ $url }}">
            <svg class="ad-ico" viewBox="0 0 24 24" aria-hidden="true">{!! [
                'inbox' => '<path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z"/>',
                'star' => '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9-4.3-4.1 5.9-.8z"/>',
                'grid' => '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
                'folder' => '<path d="M3 6.5h6l2 2.5h10V19H3z"/>',
            ][$icon] !!}</svg>
            <b>{{ $n }}</b><span>{{ $label }}</span>
        </a>
    @endforeach
</section>

<div class="db-cols">
    <section class="ad-panel db-queue">
        <h2>Waiting for a reply <a class="ad-more" href="{{ route('admin.requests.index', ['status' => 'new']) }}">See all</a></h2>
        @forelse($waiting as $r)
            @php $m = (int) $r->created_at->diffInMinutes(now()); $state = $m >= 30 ? 'late' : ($m >= 15 ? 'warn' : 'ok'); @endphp
            <a class="db-req" href="{{ route('admin.requests.show', $r) }}">
                <span class="db-av">{{ mb_strtoupper(mb_substr($r->name, 0, 1)) }}</span>
                <span class="db-req-t"><b>{{ $r->name }}</b><small>{{ $r->services ? implode(', ', array_slice($r->services, 0, 2)) : ($r->package ?: 'No service picked') }}</small></span>
                <span class="db-wait {{ $state }}">{{ $ago($m) }}</span>
            </a>
        @empty
            <p class="ad-empty">All caught up. Nothing is waiting.</p>
        @endforelse
    </section>

    <section class="ad-panel db-recent">
        <h2>Latest requests <a class="ad-more" href="{{ route('admin.requests.index') }}">See all</a></h2>
        <table class="ad-table">
            <tbody>
            @forelse($recent as $r)
                <tr>
                    <td><a href="{{ route('admin.requests.show', $r) }}"><b>{{ $r->name }}</b></a>@if($r->company)<br><small>{{ $r->company }}</small>@endif</td>
                    <td>{{ $r->created_at->timezone('Asia/Dhaka')->format('M j, g:i A') }}</td>
                    <td><span class="ad-badge {{ $r->status }}">{{ \App\Models\ProjectRequest::STATUSES[$r->status] ?? $r->status }}</span></td>
                </tr>
            @empty
                <tr><td class="ad-empty">No project requests yet.</td></tr>
            @endforelse
            </tbody>
        </table>
    </section>
</div>

<section class="ad-panel">
    <h2>Bookings</h2>
    <p class="ad-empty">Service booking is done by WhatsApp, email or phone call. Update those details in <a href="{{ route('admin.settings') }}">Site settings</a>.</p>
</section>
@endsection
