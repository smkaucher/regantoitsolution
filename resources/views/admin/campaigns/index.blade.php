@extends('admin.layout')
@section('title', 'Campaigns')
@section('content')
<p class="ad-bar">
    <a class="ad-btn" href="{{ route('admin.campaigns.create') }}">+ Add campaign</a>
    <a class="ad-btn ghost" href="{{ url('/') }}" target="_blank" rel="noreferrer">View home page ↗</a>
</p>
<p class="ad-hint">A <b>campaign</b> is a pop-up shown in the middle of the home page: an offer, an event or a notice, with an optional picture and button. Only one pop-up shows at a time: the first <b>Live</b> one in display order. Use <b>Preview</b> to see it on the home page without waiting for its dates.</p>
<section class="ad-panel">
    <table class="ad-table">
        <thead><tr><th>Order</th><th>Campaign</th><th>Shows</th><th>How often</th><th>Status</th><th></th></tr></thead>
        <tbody>
        @forelse($campaigns as $c)
            @php $st = $c->statusLabel(); @endphp
            <tr>
                <td>{{ $c->sort_order }}</td>
                <td>
                    <a href="{{ route('admin.campaigns.edit', $c) }}"><b>{{ $c->title }}</b></a>
                    @if($c->body)<br><small>{{ \Illuminate\Support\Str::limit($c->body, 80) }}</small>@endif
                </td>
                <td><small>
                    @if($c->starts_at || $c->ends_at)
                        {{ $c->local('starts_at', 'j M Y, g:i A') ?? 'Now' }} → {{ $c->local('ends_at', 'j M Y, g:i A') ?? 'No end' }}
                    @else
                        No dates: always
                    @endif
                </small></td>
                <td><small>{{ \App\Models\Campaign::FREQUENCIES[$c->frequency] ?? $c->frequency }}</small></td>
                <td>
                    <form method="POST" action="{{ route('admin.campaigns.toggle', $c) }}">@csrf @method('PATCH')
                        <button class="ad-badge {{ $st === 'Live' ? 'closed' : ($st === 'Scheduled' ? 'contacted' : 'spam') }}" type="submit" title="Click to switch {{ $c->is_active ? 'off' : 'on' }}">{{ $st }}</button>
                    </form>
                </td>
                <td class="ad-actions">
                    <a href="{{ url('/') }}?campaign_preview={{ $c->id }}" target="_blank" rel="noreferrer">Preview ↗</a>
                    <a href="{{ route('admin.campaigns.edit', $c) }}">Edit</a>
                    <form method="POST" action="{{ route('admin.campaigns.destroy', $c) }}" data-confirm-title="Delete this campaign?" data-confirm="“{{ $c->title }}” is removed from the website. This can't be undone.">@csrf @method('DELETE')<button class="ad-link-danger" type="submit">Delete</button></form>
                </td>
            </tr>
        @empty
            <tr><td colspan="6" class="ad-empty">No campaigns yet. Add one and it shows on the home page.</td></tr>
        @endforelse
        </tbody>
    </table>
</section>
@endsection
