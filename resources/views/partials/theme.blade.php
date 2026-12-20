{{-- The chosen website theme's stylesheet (Admin > Site settings > Website theme). Nothing for Basic. --}}
@php $themeCss = \App\Support\Theme::stylesheet($theme ?? \App\Support\Theme::current()); @endphp
@if($themeCss)<link rel="stylesheet" id="site-theme-css" href="{{ $themeCss }}">@endif
