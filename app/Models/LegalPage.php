<?php

namespace App\Models;

use App\Support\LegalDefaults;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

/** Privacy Policy / Terms & Conditions. Edited in Admin > Legal pages; the footer links come from the active ones. */
class LegalPage extends Model
{
    protected $guarded = [];

    protected $casts = ['is_active' => 'boolean'];

    protected static function booted(): void
    {
        static::saved(fn () => Cache::forget('nav.legal'));
        static::deleted(fn () => Cache::forget('nav.legal'));
    }

    public function scopeActive($q)
    {
        return $q->where('is_active', true)->orderBy('sort_order');
    }

    /** Make sure both pages exist (first visit, or a fresh database), filled with the original text. */
    public static function ensureDefaults(): void
    {
        foreach (LegalDefaults::all() as $slug => $d) {
            static::firstOrCreate(['slug' => $slug], [
                'title' => $d['title'], 'lead' => $d['lead'], 'body' => LegalDefaults::html($slug), 'is_active' => true, 'sort_order' => $d['order'],
            ]);
        }
    }

    /** [{title, url}] of the visible pages, for the footer. */
    public static function footerLinks(): array
    {
        return Cache::rememberForever('nav.legal', function () {
            static::ensureDefaults();

            return static::active()->get(['slug', 'title'])->map(fn ($p) => ['title' => $p->title, 'url' => '/' . $p->slug])->values()->all();
        });
    }
}
