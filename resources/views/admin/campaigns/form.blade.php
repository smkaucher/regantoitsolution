@extends('admin.layout')
@section('title', $campaign->exists ? 'Edit campaign' : 'Add campaign')
@section('content')
@php $img = \App\Support\Media::url($campaign->image); @endphp
<form class="ad-form" method="POST" enctype="multipart/form-data" action="{{ $campaign->exists ? route('admin.campaigns.update', $campaign) : route('admin.campaigns.store') }}">
    @csrf
    @if($campaign->exists) @method('PUT') @endif
    @if($errors->any())<div class="ad-err">Please fix the highlighted fields below.</div>@endif

    <section class="ad-panel">
        <h2>What visitors see</h2>
        <div class="ad-grid">
            <label>Title *<input type="text" name="title" value="{{ old('title', $campaign->title) }}" placeholder="Eid offer: 20% off every package">@error('title')<em>{{ $message }}</em>@enderror</label>
            <label>Title in Bangla (বাংলা)<input type="text" name="title_bn" value="{{ old('title_bn', $campaign->title_bn) }}" placeholder="ঈদ অফার: সব প্যাকেজে ২০% ছাড়">@error('title_bn')<em>{{ $message }}</em>@enderror</label>
            <label>Message<textarea name="body" rows="4" placeholder="Book before 30 December and get 20% off. Limited slots.">{{ old('body', $campaign->body) }}</textarea>@error('body')<em>{{ $message }}</em>@enderror</label>
            <label>Message in Bangla (বাংলা)<textarea name="body_bn" rows="4" placeholder="৩০ ডিসেম্বরের আগে বুক করলে ২০% ছাড়। সীমিত স্লট।">{{ old('body_bn', $campaign->body_bn) }}</textarea>@error('body_bn')<em>{{ $message }}</em>@enderror</label>
            <label>Button text<input type="text" name="button_text" value="{{ old('button_text', $campaign->button_text) }}" placeholder="See the packages">@error('button_text')<em>{{ $message }}</em>@enderror</label>
            <label>Button text in Bangla (বাংলা)<input type="text" name="button_text_bn" value="{{ old('button_text_bn', $campaign->button_text_bn) }}" placeholder="প্যাকেজগুলো দেখুন">@error('button_text_bn')<em>{{ $message }}</em>@enderror</label>
        </div>
        <div class="ad-grid one" style="margin-top:1rem">
            <label>Button link<input type="text" name="button_url" value="{{ old('button_url', $campaign->button_url) }}" placeholder="/pricing   or   /contact#brief   or   https://wa.me/8801332507522">
                <small class="ad-sub">A page of this site (starts with /), a full web address, tel: or mailto:. The button shows only when both the text and the link are filled in.</small>@error('button_url')<em>{{ $message }}</em>@enderror</label>
            <div class="ad-file">
                <span>Picture (optional)</span>
                @if($img)<img src="{{ $img }}" alt="" class="ad-thumb big">@endif
                <input type="file" name="image" accept="image/*">@error('image')<em>{{ $message }}</em>@enderror
                <small class="ad-sub">Shown at the top of the pop-up. A wide picture (about 1200 × 600) looks best.</small>
                @if($img)<label class="ad-check"><input type="checkbox" name="remove_image" value="1" data-confirm-title="Remove this picture?" data-confirm="The picture is deleted when you save." data-confirm-ok="Remove"> Remove picture</label>@endif
            </div>
            <p class="ad-hint" style="margin:0">Bangla fields show when a visitor switches the site to Bangla. Leave one empty to show the English text.</p>
        </div>
    </section>

    <section class="ad-panel">
        <h2>When it shows</h2>
        <div class="ad-grid">
            <label>Show from (Bangladesh time)<input type="datetime-local" name="starts_at" value="{{ old('starts_at', $campaign->local('starts_at')) }}">
                <small class="ad-sub">Leave empty to start right away.</small>@error('starts_at')<em>{{ $message }}</em>@enderror</label>
            <label>Show until (Bangladesh time)<input type="datetime-local" name="ends_at" value="{{ old('ends_at', $campaign->local('ends_at')) }}">
                <small class="ad-sub">Leave empty to keep it until you switch it off.</small>@error('ends_at')<em>{{ $message }}</em>@enderror</label>
            <label>How often does a visitor see it?
                <select name="frequency">@foreach(\App\Models\Campaign::FREQUENCIES as $k => $label)<option value="{{ $k }}" @selected(old('frequency', $campaign->frequency) === $k)>{{ $label }}</option>@endforeach</select>@error('frequency')<em>{{ $message }}</em>@enderror</label>
            <label>Show after (seconds)<input type="number" name="delay_seconds" min="0" max="120" value="{{ old('delay_seconds', $campaign->delay_seconds) }}">
                <small class="ad-sub">0 = as soon as the page opens.</small>@error('delay_seconds')<em>{{ $message }}</em>@enderror</label>
            <label>Display order<input type="number" name="sort_order" min="0" value="{{ old('sort_order', $campaign->sort_order) }}">
                <small class="ad-sub">If two campaigns are Live together, the lower number shows.</small>@error('sort_order')<em>{{ $message }}</em>@enderror</label>
            <label class="ad-check"><input type="checkbox" name="is_active" value="1" @checked(old('is_active', $campaign->is_active))> Switched on</label>
        </div>
    </section>

    <div class="ad-bar">
        <button class="ad-btn" type="submit">{{ $campaign->exists ? 'Save campaign' : 'Add campaign' }}</button>
        <a href="{{ route('admin.campaigns.index') }}">Cancel</a>
    </div>
</form>
@endsection
