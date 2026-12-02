<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One price (Basic / Medium / Advance, or a combo package) inside a pricing category. */
class PricingPlan extends Model
{
    protected $guarded = [];

    protected $casts = ['points' => 'array', 'service_item_ids' => 'array', 'is_active' => 'boolean', 'is_featured' => 'boolean'];

    public function group(): BelongsTo
    {
        return $this->belongsTo(PricingGroup::class, 'pricing_group_id');
    }

    public function scopeActive($q)
    {
        return $q->where('is_active', true)->orderBy('sort_order')->orderBy('id');
    }

    /** "৳5,000", or "Custom quote" when no price is set. */
    public function priceLabel(): string
    {
        return $this->price !== null ? '৳' . number_format($this->price) : 'Custom quote';
    }

    /** The text saved on a project request: "Website – Medium (৳10,000)". */
    public function requestLabel(): string
    {
        return trim(($this->group?->title ? $this->group->title . ' – ' : '') . $this->name . ' (' . $this->priceLabel() . ')');
    }
}
