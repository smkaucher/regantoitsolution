<?php

namespace App\Models;

use App\Support\Media;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

/** A pop-up shown in the middle of the home page (Admin > Campaigns). */
class Campaign extends Model
{
    public const FREQUENCIES = [
        'always' => 'Every time the home page opens',
        'session' => 'Once per visit (until the browser is closed)',
        'daily' => 'Once a day for each visitor',
        'once' => 'Only once for each visitor',
    ];

    /** The admin types and reads times in Bangladesh time; the database keeps UTC. */
    public const TZ = 'Asia/Dhaka';

    protected $guarded = [];

    protected $casts = ['is_active' => 'boolean', 'starts_at' => 'datetime', 'ends_at' => 'datetime'];

    protected static function booted(): void
    {
        static::saved(fn () => Cache::forget('campaign.active'));
        static::deleted(fn () => Cache::forget('campaign.active'));
    }

    /** Is it switched on and inside its dates right now? */
    public function isLive(): bool
    {
        $now = now();

        return $this->is_active && (!$this->starts_at || $this->starts_at <= $now) && (!$this->ends_at || $this->ends_at > $now);
    }

    /** "Live", "Scheduled", "Ended" or "Off", for the admin list. */
    public function statusLabel(): string
    {
        if (!$this->is_active) {
            return 'Off';
        }
        if ($this->ends_at && $this->ends_at <= now()) {
            return 'Ended';
        }

        return $this->starts_at && $this->starts_at > now() ? 'Scheduled' : 'Live';
    }

    /** A date as the admin sees it (Bangladesh time). */
    public function local(string $field, string $format = 'Y-m-d\TH:i'): ?string
    {
        return $this->{$field}?->copy()->timezone(self::TZ)->format($format);
    }

    /** A text in the visitor's language: Bangla on the Bangla site when it is filled in, else English. */
    public function t(string $field): ?string
    {
        $bn = app()->getLocale() === 'bn' ? trim((string) ($this->{$field . '_bn'} ?? '')) : '';

        return $bn !== '' ? $bn : $this->{$field};
    }

    /** What the browser needs to show the pop-up. */
    public function payload(bool $preview = false): array
    {
        $hasButton = filled($this->t('button_text')) && filled($this->button_url);

        return [
            'id' => $this->id,
            'v' => $this->updated_at?->timestamp ?? 0, // an edit makes everyone see it again
            'title' => $this->t('title'),
            'body' => $this->t('body'),
            'image' => Media::url($this->image),
            'button' => $hasButton ? ['text' => $this->t('button_text'), 'url' => $this->button_url] : null,
            'delay' => (int) $this->delay_seconds,
            'frequency' => $this->frequency,
            'preview' => $preview,
        ];
    }

    /**
     * The pop-up to show now: the first live campaign (by display order), or, for a signed-in admin opening
     * /?campaign_preview=ID, that campaign whatever its dates. Never throws: a missing table just means no pop-up.
     */
    public static function forPopup(?int $previewId = null): ?array
    {
        try {
            if ($previewId && auth()->check()) {
                return static::find($previewId)?->payload(true);
            }
            $active = Cache::rememberForever('campaign.active', fn () => static::where('is_active', true)->orderBy('sort_order')->orderBy('id')->get());

            return $active->first(fn (Campaign $c) => $c->isLive())?->payload();
        } catch (\Throwable $e) {
            return null;
        }
    }
}
