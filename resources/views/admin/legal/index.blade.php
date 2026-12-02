@extends('admin.layout')
@section('title', 'Legal pages')
@section('content')
<p class="ad-hint">These pages are linked in the website footer, next to “© Reganto IT Solution. All rights reserved.”. Hiding a page removes the page <b>and</b> its footer link.</p>
<section class="ad-panel">
    <table class="ad-table">
        <thead><tr><th>Page</th><th>Address</th><th>Last edited</th><th>Status</th><th></th></tr></thead>
        <tbody>
        @foreach($pages as $p)
            <tr>
                <td><a href="{{ route('admin.legal.edit', $p) }}"><b>{{ $p->title }}</b></a></td>
                <td><a href="{{ url('/' . $p->slug) }}" target="_blank" rel="noreferrer">/{{ $p->slug }} ↗</a></td>
                <td>{{ $p->updated_at?->timezone('Asia/Dhaka')->format('M j, Y g:i A') }}</td>
                <td>
                    <form method="POST" action="{{ route('admin.legal.toggle', $p) }}">@csrf @method('PATCH')
                        <button class="ad-badge {{ $p->is_active ? 'closed' : 'contacted' }}" type="submit" title="Click to toggle">{{ $p->is_active ? 'Visible' : 'Hidden' }}</button>
                    </form>
                </td>
                <td class="ad-actions"><a href="{{ route('admin.legal.edit', $p) }}">Edit</a></td>
            </tr>
        @endforeach
        </tbody>
    </table>
</section>
@endsection
