@extends('admin.layout')
@section('title', $group->exists ? 'Edit category' : 'Add category')
@section('content')
<form class="ad-form" method="POST" action="{{ $group->exists ? route('admin.pricing.groups.update', $group) : route('admin.pricing.groups.store') }}">
    @csrf
    @if($group->exists) @method('PUT') @endif
    @if($errors->any())<div class="ad-err">Please fix the highlighted fields below.</div>@endif
    <section class="ad-panel">
        <div class="ad-grid">
            <label>Title *<input type="text" name="title" value="{{ old('title', $group->title) }}" placeholder="Website, or Combo packages">@error('title')<em>{{ $message }}</em>@enderror</label>
            <label>Display order<input type="number" name="sort_order" min="0" value="{{ old('sort_order', $group->sort_order) }}">@error('sort_order')<em>{{ $message }}</em>@enderror</label>
        </div>
        <div class="ad-grid one" style="margin-top:1rem">
            <label>Short line under the title<input type="text" name="subtitle" value="{{ old('subtitle', $group->subtitle) }}" placeholder="One price for the whole service. Pick the size that fits.">@error('subtitle')<em>{{ $message }}</em>@enderror</label>
            <label class="ad-check"><input type="checkbox" name="is_active" value="1" @checked(old('is_active', $group->is_active))> Visible on the website</label>
        </div>
    </section>
    <div class="ad-bar">
        <button class="ad-btn" type="submit">{{ $group->exists ? 'Save category' : 'Add category' }}</button>
        <a href="{{ route('admin.pricing.index') }}">Cancel</a>
    </div>
</form>
@endsection
