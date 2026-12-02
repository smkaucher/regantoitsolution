<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Stat extends Model
{
    protected $guarded = [];

    protected $casts = ['is_active' => 'boolean'];

    /** What the home page hero's four numbers show: Admin > Home page content > Stats (the first four visible), else the built-in four. */
    public static function forHome(): array
    {
        $rows = self::active()->take(4)->get()->map(fn ($s) => [
            (float) $s->value, (string) $s->suffix, floor($s->value) == $s->value ? 0 : 1, $s->label,
        ])->all();

        return $rows ?: [[80, '+', 0, 'Projects Delivered'], [40, '+', 0, 'Happy Clients'], [4.9, '★', 1, 'Client Rating'], [24, '/7', 0, 'Digital Support']];
    }

    public function scopeActive($q)
    {
        return $q->where('is_active', true)->orderBy('sort_order');
    }
}
