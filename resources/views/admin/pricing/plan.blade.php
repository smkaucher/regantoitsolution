@extends('admin.layout')
@section('title', $plan->exists ? 'Edit price' : 'Add price')
@section('content')
@php $picked = collect(old('service_item_ids', $plan->service_item_ids ?? []))->map(fn ($i) => (int) $i)->all(); @endphp
<form class="ad-form" method="POST" action="{{ $plan->exists ? route('admin.pricing.plans.update', $plan) : route('admin.pricing.plans.store') }}">
    @csrf
    @if($plan->exists) @method('PUT') @endif
    @if($errors->any())<div class="ad-err">Please fix the highlighted fields below.</div>@endif

    <section class="ad-panel">
        <h2>Price</h2>
        <div class="ad-grid">
            <label>Category *
                <select name="pricing_group_id">
                    @foreach($groups as $g)<option value="{{ $g->id }}" @selected((int) old('pricing_group_id', $plan->pricing_group_id) === $g->id)>{{ $g->title }}</option>@endforeach
                </select>@error('pricing_group_id')<em>{{ $message }}</em>@enderror
            </label>
            <label>Display order<input type="number" name="sort_order" min="0" value="{{ old('sort_order', $plan->sort_order) }}">@error('sort_order')<em>{{ $message }}</em>@enderror</label>
            <label>Name *<input type="text" name="name" value="{{ old('name', $plan->name) }}" placeholder="Basic, Medium, Advance, or Website + Banner + Marketing">@error('name')<em>{{ $message }}</em>@enderror</label>
            <label>Name in Bangla (বাংলা)<input type="text" name="name_bn" value="{{ old('name_bn', $plan->name_bn) }}" placeholder="বেসিক, মিডিয়াম, অ্যাডভান্স">@error('name_bn')<em>{{ $message }}</em>@enderror</label>
            <label>Price (৳, numbers only)<input type="number" name="price" min="0" step="1" value="{{ old('price', $plan->price) }}" placeholder="5000">
                <small class="ad-sub">Leave empty to show “Custom quote”.</small>@error('price')<em>{{ $message }}</em>@enderror</label>
            <div></div>
            <label>Price note<input type="text" name="price_note" value="{{ old('price_note', $plan->price_note) }}" placeholder="one-time, starting from, per month">@error('price_note')<em>{{ $message }}</em>@enderror</label>
            <label>Price note in Bangla (বাংলা)<input type="text" name="price_note_bn" value="{{ old('price_note_bn', $plan->price_note_bn) }}" placeholder="এককালীন, শুরু, প্রতি মাসে">@error('price_note_bn')<em>{{ $message }}</em>@enderror</label>
            <label>Badge<input type="text" name="badge" value="{{ old('badge', $plan->badge) }}" placeholder="Most popular">@error('badge')<em>{{ $message }}</em>@enderror</label>
            <label>Badge in Bangla (বাংলা)<input type="text" name="badge_bn" value="{{ old('badge_bn', $plan->badge_bn) }}" placeholder="সবচেয়ে জনপ্রিয়">@error('badge_bn')<em>{{ $message }}</em>@enderror</label>
            <label>Short line<input type="text" name="tagline" value="{{ old('tagline', $plan->tagline) }}" placeholder="Best for a small business that needs a clean online home.">@error('tagline')<em>{{ $message }}</em>@enderror</label>
            <label>Short line in Bangla (বাংলা)<input type="text" name="tagline_bn" value="{{ old('tagline_bn', $plan->tagline_bn) }}" placeholder="ছোট ব্যবসার জন্য সহজ অনলাইন ঠিকানা।">@error('tagline_bn')<em>{{ $message }}</em>@enderror</label>
            <label>What is included (one point per line)<textarea name="points" rows="7" placeholder="5 pages&#10;Mobile friendly&#10;Contact form">{{ old('points', implode("\n", $plan->points ?? [])) }}</textarea>@error('points')<em>{{ $message }}</em>@enderror</label>
            <label>What is included in Bangla (বাংলা, one point per line)<textarea name="points_bn" rows="7" placeholder="৫টি পেজ&#10;মোবাইল ফ্রেন্ডলি&#10;কন্টাক্ট ফর্ম">{{ old('points_bn', implode("\n", $plan->points_bn ?? [])) }}</textarea>@error('points_bn')<em>{{ $message }}</em>@enderror</label>
        </div>
        <p class="ad-hint" style="margin-top:.5rem">The Bangla fields show when a visitor switches the site to Bangla. Leave one empty to show the English text.</p>
        <div class="ad-grid one" style="margin-top:1rem">
            <label class="ad-check"><input type="checkbox" name="is_featured" value="1" @checked(old('is_featured', $plan->is_featured))> Highlight this price (shown bigger, with the accent colour)</label>
            <label class="ad-check"><input type="checkbox" name="is_active" value="1" @checked(old('is_active', $plan->is_active))> Visible on the website</label>
        </div>
    </section>

    <section class="ad-panel">
        <h2>Services in this package</h2>
        <p class="ad-hint">Tick the services this price covers. They show as chips on the card, so a combo like Website + Banner + Marketing is just three ticks.</p>
        @foreach($services as $s)
            @if($s->items->count())
            <fieldset class="pr-pick">
                <legend>{{ $s->title }}</legend>
                @foreach($s->items as $it)
                    <label class="ad-check"><input type="checkbox" name="service_item_ids[]" value="{{ $it->id }}" @checked(in_array($it->id, $picked, true))> {{ $it->title }}</label>
                @endforeach
            </fieldset>
            @endif
        @endforeach
    </section>

    <div class="ad-bar">
        <button class="ad-btn" type="submit">{{ $plan->exists ? 'Save price' : 'Add price' }}</button>
        <a href="{{ route('admin.pricing.index') }}">Cancel</a>
    </div>
</form>
@endsection
