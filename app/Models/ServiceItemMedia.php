<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceItemMedia extends Model
{
    protected $table = 'service_item_media';

    protected $guarded = [];

    protected $casts = ['compressed' => 'boolean'];

    public function item(): BelongsTo
    {
        return $this->belongsTo(ServiceItem::class, 'service_item_id');
    }

    /** The files uploaded through the panel (under services/); the built-in pictures in assets/ are never deleted. */
    public function uploadedFiles(): array
    {
        return array_values(array_filter(array_unique([$this->path, $this->thumb, $this->full]), fn ($p) => $p && str_starts_with($p, 'services/')));
    }
}
