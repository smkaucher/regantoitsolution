@extends('admin.layout')
@section('title', 'Edit ' . $page->title)
@section('content')
<form class="ad-form" method="POST" action="{{ route('admin.legal.update', $page) }}">
    @csrf @method('PUT')
    @if($errors->any())<div class="ad-err">Please fix the highlighted fields below.</div>@endif
    <section class="ad-panel">
        <div class="ad-grid one">
            <label>Page title * <small class="ad-sub">Also the footer link text. Address: /{{ $page->slug }}</small>
                <input type="text" name="title" value="{{ old('title', $page->title) }}">@error('title')<em>{{ $message }}</em>@enderror</label>
            <label>Line under the title
                <input type="text" name="lead" value="{{ old('lead', $page->lead) }}">@error('lead')<em>{{ $message }}</em>@enderror</label>
            <label>Text (HTML)
                <textarea name="body" rows="26" style="font-family:ui-monospace,Consolas,monospace;font-size:.85rem;line-height:1.5">{{ old('body', $page->body) }}</textarea>
                @error('body')<em>{{ $message }}</em>@enderror</label>
            <p class="ad-hint">Every <code>&lt;h2&gt;Heading&lt;/h2&gt;</code> starts a new numbered card and appears in the “On this page” list. Under it write <code>&lt;p&gt;paragraphs&lt;/p&gt;</code>, <code>&lt;ul&gt;&lt;li&gt;lists&lt;/li&gt;&lt;/ul&gt;</code>, <code>&lt;strong&gt;bold&lt;/strong&gt;</code> and <code>&lt;a href="…"&gt;links&lt;/a&gt;</code>. Write <code>{site}</code> where the company name should go. Scripts and styles are removed automatically.</p>
            <label class="ad-check"><input type="checkbox" name="is_active" value="1" @checked(old('is_active', $page->is_active))> Visible on the website (page and footer link)</label>
        </div>
    </section>
    <div class="ad-bar">
        <button class="ad-btn" type="submit">Save</button>
        <a class="ad-btn ghost" href="{{ url('/' . $page->slug) }}" target="_blank" rel="noreferrer">View page ↗</a>
        <a href="{{ route('admin.legal.index') }}">Cancel</a>
        <button class="ad-link-danger" type="submit" form="legalReset" style="margin-left:auto">Restore original text</button>
    </div>
</form>
<form id="legalReset" method="POST" action="{{ route('admin.legal.reset', $page) }}" data-confirm-title="Restore the original text?" data-confirm-ok="Restore" data-confirm="Everything you wrote on “{{ $page->title }}” is replaced by the original text. This can't be undone.">@csrf</form>
@endsection
