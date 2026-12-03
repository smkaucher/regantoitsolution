{{--
    The home page campaign pop-up (Admin > Campaigns). It sits on every React page, because Inertia changes pages
    without a reload: campaign.js shows it only while the visitor is on "/" and removes it when they leave.
    No campaign (or the table missing) = nothing is printed except an empty marker, and the files are not loaded.
--}}
@php $campaign = \App\Models\Campaign::forPopup(request()->integer('campaign_preview') ?: null); @endphp
@if($campaign)
<link rel="stylesheet" href="{{ asset('assets/css/campaign.css') }}?v={{ filemtime(public_path('assets/css/campaign.css')) }}">
<script type="application/json" id="campaign-data">{!! json_encode($campaign, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) !!}</script>
<script src="{{ asset('assets/js/campaign.js') }}?v={{ filemtime(public_path('assets/js/campaign.js')) }}" defer></script>
@endif
