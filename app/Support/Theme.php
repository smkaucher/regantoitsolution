<?php

namespace App\Support;

use App\Models\Setting;

/**
 * The website theme picked in Admin > Site settings > Website theme.
 * "basic" is the original look (no extra stylesheet). Any other theme adds data-theme="<key>" to <html> and loads
 * public/build/theme-<key>.css (built by scripts/build-theme.mjs) on top of the normal stylesheets, so switching
 * back to Basic always shows the site exactly as before.
 */
class Theme
{
    public const THEMES = [
        'basic' => 'Basic',
        'doomsday' => 'Doomsday',
    ];

    public static function current(): string
    {
        try {
            $theme = Setting::get('theme', 'basic');
        } catch (\Throwable $e) {
            return 'basic'; // DB not ready
        }

        return isset(self::THEMES[$theme]) ? $theme : 'basic';
    }

    /** URL of the theme's stylesheet, or null for Basic. Falls back to the hand-written file before `npm run build`. */
    public static function stylesheet(string $theme): ?string
    {
        if ($theme === 'basic') {
            return null;
        }
        foreach (["build/theme-{$theme}.css", "assets/css/{$theme}.css"] as $file) {
            if (file_exists(public_path($file))) {
                return asset($file) . '?v=' . filemtime(public_path($file));
            }
        }

        return null;
    }
}
