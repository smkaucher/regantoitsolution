<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ServiceItem extends Model
{
    protected $guarded = [];

    protected $casts = ['points' => 'array'];

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    public function media(): HasMany
    {
        return $this->hasMany(ServiceItemMedia::class)->orderBy('sort_order')->orderBy('id');
    }
}
