@extends('admin.layout')
@section('title', 'Pricing')
@section('content')
<p class="ad-bar">
    <a class="ad-btn" href="{{ route('admin.pricing.groups.create') }}">+ Add category</a>
    <a class="ad-btn ghost" href="{{ url('/pricing') }}" target="_blank" rel="noreferrer">View pricing page ↗</a>
</p>
<p class="ad-hint">A <b>category</b> is a group of prices on the Pricing page, like “Website” (Basic / Medium / Advance) or “Combo packages” (Website + Banner + Marketing). Each <b>price</b> can bundle services from Services and shows a “Book this package” button, so bookings arrive in Project requests with the package named.</p>
@forelse($groups as $g)
<section class="ad-panel pr-group">
    <header class="pr-ghead">
        <div>
            <h2>{{ $g->title }}</h2>
            @if($g->subtitle)<small class="ad-sub">{{ $g->subtitle }}</small>@endif
        </div>
        <div class="ad-actions">
            <form method="POST" action="{{ route('admin.pricing.groups.toggle', $g) }}">@csrf @method('PATCH')
                <button class="ad-badge {{ $g->is_active ? 'closed' : 'contacted' }}" type="submit" title="Click to toggle">{{ $g->is_active ? 'Visible' : 'Hidden' }}</button>
            </form>
            <a class="ad-btn" href="{{ route('admin.pricing.plans.create', ['group' => $g->id]) }}">+ Add price</a>
            <a href="{{ route('admin.pricing.groups.edit', $g) }}">Edit category</a>
            <form method="POST" action="{{ route('admin.pricing.groups.destroy', $g) }}" data-confirm-title="Delete this category?" data-confirm="“{{ $g->title }}” and all {{ $g->plans->count() }} prices inside it will be removed from the website. This can't be undone.">@csrf @method('DELETE')<button class="ad-link-danger" type="submit">Delete</button></form>
        </div>
    </header>
    <table class="ad-table">
        <thead><tr><th>Order</th><th>Name</th><th>Price</th><th>Includes</th><th>Status</th><th></th></tr></thead>
        <tbody>
        @forelse($g->plans as $p)
            <tr>
                <td>{{ $p->sort_order }}</td>
                <td><a href="{{ route('admin.pricing.plans.edit', $p) }}"><b>{{ $p->name }}</b></a>@if($p->is_featured) <span class="ad-badge contacted">Featured</span>@endif<br><small>{{ $p->tagline }}</small></td>
                <td><b>{{ $p->priceLabel() }}</b>@if($p->price_note)<br><small>{{ $p->price_note }}</small>@endif</td>
                <td>{{ count($p->points ?? []) }} points · {{ count($p->service_item_ids ?? []) }} services</td>
                <td>
                    <form method="POST" action="{{ route('admin.pricing.plans.toggle', $p) }}">@csrf @method('PATCH')
                        <button class="ad-badge {{ $p->is_active ? 'closed' : 'contacted' }}" type="submit" title="Click to toggle">{{ $p->is_active ? 'Visible' : 'Hidden' }}</button>
                    </form>
                </td>
                <td class="ad-actions">
                    <a href="{{ route('admin.pricing.plans.edit', $p) }}">Edit</a>
                    <form method="POST" action="{{ route('admin.pricing.plans.destroy', $p) }}" data-confirm-title="Delete this price?" data-confirm="“{{ $p->name }}” is removed from the Pricing page. This can't be undone.">@csrf @method('DELETE')<button class="ad-link-danger" type="submit">Delete</button></form>
                </td>
            </tr>
        @empty
            <tr><td colspan="6" class="ad-empty">No prices in this category yet.</td></tr>
        @endforelse
        </tbody>
    </table>
</section>
@empty
<section class="ad-panel"><p class="ad-empty">No pricing yet. Add a category first, like “Website”, then add its prices.</p></section>
@endforelse
@endsection
