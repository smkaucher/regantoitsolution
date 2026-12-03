<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A pricing category, e.g. "Website" or "Combo packages". */
class PricingGroup extends Model
{
    protected $guarded = [];

    protected $casts = ['is_active' => 'boolean'];

    /** A text in the visitor's language: the Bangla one on the Bangla site when it is filled in, else the English one. */
    public function t(string $field): ?string
    {
        $bn = app()->getLocale() === 'bn' ? trim((string) ($this->{$field . '_bn'} ?? '')) : '';

        return $bn !== '' ? $bn : $this->{$field};
    }

    public function plans(): HasMany
    {
        return $this->hasMany(PricingPlan::class)->orderBy('sort_order')->orderBy('id');
    }

    public function scopeActive($q)
    {
        return $q->where('is_active', true)->orderBy('sort_order')->orderBy('id');
    }
}
