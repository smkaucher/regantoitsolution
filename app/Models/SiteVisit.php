<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** One visit to the public site: the pages a browser opens until it is quiet for 30 minutes. */
class SiteVisit extends Model
{
    /** Cookie that remembers a browser between visits. */
    public const COOKIE = 'visitor';

    /** A pause longer than this starts a new visit. */
    public const GAP_MINUTES = 30;

    public const MAX_PAGES = 30;

    /** source => [label, short explanation] */
    public const SOURCES = [
        'fb_ad' => ['Facebook ad', 'Clicked one of your ads (Facebook, Instagram or Messenger)'],
        'facebook' => ['Facebook, not marked as ad', 'A post, page or message, or an ad without the URL parameters'],
        'search' => ['Search', 'Google, Bing and other search engines'],
        'other_ad' => ['Other ad', 'A paid link from somewhere else, like Google Ads'],
        'link' => ['Link on another site', 'Clicked a link on another website or app'],
        'direct' => ['Direct link', 'Typed the address, or opened it from a chat or bookmark'],
    ];

    protected $guarded = [];

    protected $casts = ['is_new' => 'boolean', 'pages' => 'array', 'last_seen_at' => 'datetime'];

    public function projectRequest()
    {
        return $this->belongsTo(ProjectRequest::class);
    }

    public function sourceLabel(): string
    {
        return self::SOURCES[$this->source][0] ?? $this->source;
    }
}
