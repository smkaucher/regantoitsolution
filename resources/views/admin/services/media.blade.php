@extends('admin.layout')
@section('title', 'Page gallery · ' . $item->title)
@section('content')
@php
    $kb = fn ($b) => $b >= 1048576 ? round($b / 1048576, 1) . ' MB' : max(1, round($b / 1024)) . ' KB';
@endphp
<p class="ad-bar">
    <a class="ad-btn ghost" href="{{ route('admin.services.edit', $service) }}">← Back to {{ $service->title }}</a>
    <a class="ad-btn ghost" href="{{ url('/services/' . $service->slug . '/' . $item->slug) }}#designs" target="_blank" rel="noopener">View page ↗</a>
</p>

@if($errors->any())<div class="ad-err">@foreach($errors->all() as $e){{ $e }} @endforeach</div>@endif

<section class="ad-panel">
    <h2>Add pictures and videos to “{{ $item->title }}”</h2>
    <form class="ad-form" method="POST" enctype="multipart/form-data" action="{{ route('admin.services.media.store', [$service, $item]) }}">
        @csrf
        <div class="ad-grid">
            <label>Files (you can choose many)
                <input type="file" name="files[]" multiple required accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm">
            </label>
            <label>Category (shown as a tab on the page)
                <input type="text" name="category" list="mcats" maxlength="80" placeholder="e.g. Medical (empty = no tab)">
                <datalist id="mcats">@foreach($categories as $c)<option value="{{ $c }}">@endforeach</datalist>
            </label>
        </div>
        <p class="ad-hint">
            Upload the original, high-resolution file. Pictures become WebP in 3 sizes (phones get the small one, “Full quality” opens the big one).
            @if($ffmpeg)
                Videos become 720p and 1080p MP4 with a poster picture, so they start fast on a slow connection.
            @else
                <b>ffmpeg isn't installed on this server, so videos are stored as uploaded (not compressed).</b> Install ffmpeg (or set FFMPEG_PATH in .env) and videos will compress automatically; until then, compress a video before uploading it.
            @endif
            Largest file the server accepts: {{ $limit }}. Compressing a video can take a few minutes, so keep the page open.
        </p>
        <button class="ad-btn" type="submit">Upload</button>
    </form>
</section>

<section class="ad-panel">
    <h2>On the page now ({{ $media->count() }})</h2>
    @if($media->isEmpty())
        <p class="ad-hint">Nothing yet. The “Designs we build” section stays hidden until you add something.</p>
    @else
    <table class="ad-table">
        <thead><tr><th>Order</th><th>Preview</th><th>Category</th><th>Size</th><th></th></tr></thead>
        <tbody>
        @foreach($media as $m)
            <tr>
                <td><input form="mu{{ $m->id }}" type="number" name="sort_order" min="0" value="{{ $m->sort_order }}" style="width:4.5rem"></td>
                <td>
                    @if($m->type === 'video')
                        <span class="ad-badge">Video{{ $m->compressed ? '' : ' · not compressed' }}</span><br>
                        @if($m->thumb)<img class="ad-thumb" src="{{ \App\Support\Media::url($m->thumb) }}" alt="">@else<a href="{{ \App\Support\Media::url($m->path) }}" target="_blank" rel="noopener">Open video</a>@endif
                    @else
                        <img class="ad-thumb" src="{{ \App\Support\Media::url($m->thumb ?: $m->path) }}" alt="" loading="lazy" style="max-height:5rem">
                    @endif
                </td>
                <td><input form="mu{{ $m->id }}" type="text" name="category" list="mcats" maxlength="80" value="{{ $m->category }}" placeholder="No tab"></td>
                <td><small>{{ $m->original_size ? 'Uploaded ' . $kb($m->original_size) : '' }}<br>Stored {{ $kb($m->stored_size) }}@if($m->width) · {{ $m->width }}×{{ $m->height }}@endif</small></td>
                <td class="ad-actions">
                    <button form="mu{{ $m->id }}" class="ad-btn ghost" type="submit">Save</button>
                    <form method="POST" action="{{ route('admin.services.media.destroy', [$service, $item, $m]) }}" data-confirm-title="Remove this {{ $m->type }}?" data-confirm="It is taken off the website page and its uploaded files are deleted. This can't be undone.">@csrf @method('DELETE')<button class="ad-link-danger" type="submit">Delete</button></form>
                </td>
            </tr>
        @endforeach
        </tbody>
    </table>
    @foreach($media as $m)<form id="mu{{ $m->id }}" method="POST" action="{{ route('admin.services.media.update', [$service, $item, $m]) }}">@csrf @method('PATCH')</form>@endforeach
    <p class="ad-hint">Items are shown in order (smallest number first). “Category” tabs appear when there are two or more categories.</p>
    @endif
</section>
@endsection
