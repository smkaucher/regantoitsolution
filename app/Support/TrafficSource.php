<?php

namespace App\Support;

/** Works out where a visit came from, using the address it landed on, the referring site and the browser. */
class TrafficSource
{
    private const PAID = '/^(paid|cpc|ppc|cpm|ads?|paid[-_ ]?social|social[-_ ]?paid)$/i';

    private const META_NAMES = '/^(fb|ig|msg|an|th|meta|facebook|instagram|messenger|threads)([-_ ]?ads?)?$/i';

    private const META_HOSTS = '/(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|messenger\.com|m\.me|threads\.(net|com)|com\.facebook\.\w+|com\.instagram\.\w+)$/i';

    private const SEARCH_HOSTS = '/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|yandex\.[a-z.]+|ecosia\.org|baidu\.com|com\.google\.android\.googlequicksearchbox)$/i';

    /**
     * Facebook adds "fbclid" to every link clicked on it, posts as well as ads, so fbclid alone never counts as an
     * ad. An ad is known by its URL parameters (utm_medium=paid), which are set in Ads Manager.
     *
     * @return array{source: string, referrer: ?string, campaign: ?string, ad: ?string}
     */
    public static function detect(string $query, string $referrer, string $ownHost, string $userAgent = ''): array
    {
        parse_str(ltrim($query, '?'), $q);
        $get = fn (string $k) => isset($q[$k]) && is_string($q[$k]) && trim($q[$k]) !== '' ? mb_substr(mb_scrub(trim($q[$k])), 0, 190) : null;

        $bare = fn (string $h) => preg_replace('/^www\./', '', strtolower($h));
        $host = $bare((string) parse_url($referrer, PHP_URL_HOST));
        if ($host === $bare($ownHost)) {
            $host = '';
        }

        $utm = (string) $get('utm_source');
        $paid = preg_match(self::PAID, (string) $get('utm_medium')) === 1;
        $meta = preg_match(self::META_NAMES, $utm) === 1;
        $inMetaApp = preg_match('/FBAN|FBAV|FB_IAB|Instagram/', $userAgent) === 1;

        $source = match (true) {
            $paid && ($meta || ($utm === '' && $get('fbclid') !== null)) => 'fb_ad',
            $paid, $get('gclid') !== null => 'other_ad',
            $meta, $get('fbclid') !== null, preg_match(self::META_HOSTS, $host) === 1 => 'facebook',
            preg_match(self::SEARCH_HOSTS, $host) === 1 => 'search',
            $host !== '', $utm !== '' => 'link',
            $inMetaApp => 'facebook',
            default => 'direct',
        };

        return [
            'source' => $source,
            'referrer' => mb_substr($host ?: $utm, 0, 190) ?: null,
            'campaign' => $get('utm_campaign'),
            'ad' => $get('utm_content'),
        ];
    }

    public static function isBot(string $userAgent): bool
    {
        return $userAgent === '' || preg_match('/bot\b|bot\/|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|headless|lighthouse|pagespeed|preview|curl|wget|python|monitor/i', $userAgent) === 1;
    }

    /** "Mobile, Chrome, Android" */
    public static function device(string $ua): string
    {
        $pick = function (array $list) use ($ua) {
            foreach ($list as $pattern => $name) {
                if (preg_match($pattern, $ua)) {
                    return $name;
                }
            }

            return null;
        };

        return implode(', ', array_filter([
            $pick(['/iPad|Tablet|Android(?!.*Mobile)/' => 'Tablet', '/Mobi|iPhone|Android/' => 'Mobile', '/./' => 'Computer']),
            $pick(['/Instagram/' => 'Instagram app', '/FBAN|FBAV|FB_IAB/' => 'Facebook app', '/Edg/' => 'Edge', '/OPR|Opera/' => 'Opera',
                '/SamsungBrowser/' => 'Samsung Internet', '/Firefox|FxiOS/' => 'Firefox', '/Chrome|CriOS/' => 'Chrome', '/Safari/' => 'Safari']),
            $pick(['/Android/' => 'Android', '/iPhone|iPad/' => 'iOS', '/Windows/' => 'Windows', '/Mac OS X/' => 'Mac', '/Linux/' => 'Linux']),
        ]));
    }
}
