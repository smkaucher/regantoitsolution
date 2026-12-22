<?php

namespace App\Http\Controllers;

use App\Models\SiteVisit;
use App\Support\TrafficSource;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Counts visits for Admin > Site traffic. The browser calls this on every page (partials/visit.blade.php) because
 * the service worker often shows a stored copy of a page, which the server would not see as a page view.
 */
class VisitController extends Controller
{
    public function store(Request $request)
    {
        $ua = (string) $request->userAgent();
        // Search robots and our own team (signed in to the admin) are not visitors.
        if (TrafficSource::isBot($ua) || $request->user()?->is_admin) {
            return response()->noContent();
        }

        $text = fn (string $k, int $max) => is_string($v = $request->input($k)) ? mb_substr(mb_scrub($v), 0, $max) : '';
        $path = '/' . ltrim($text('path', 190), '/');

        $cookie = $request->cookie(SiteVisit::COOKIE);
        $visitor = is_string($cookie) && Str::isUuid($cookie) ? $cookie : (string) Str::uuid();

        // Only the first page of a page load says where the visitor came from; later clicks stay on this site.
        $from = $request->boolean('entry')
            ? TrafficSource::detect($text('query', 2000), $text('ref', 500), $request->getHost(), $ua)
            : null;

        $visit = SiteVisit::where('visitor_id', $visitor)
            ->where('last_seen_at', '>=', now()->subMinutes(SiteVisit::GAP_MINUTES))
            ->latest('last_seen_at')->latest('id')->first();

        // Coming back through another door (an ad after a direct visit) is a visit of its own, even within the 30 minutes.
        if ($visit && $from && $from['source'] !== 'direct'
            && [$from['source'], $from['referrer'], $from['campaign'], $from['ad']] !== [$visit->source, $visit->referrer, $visit->campaign, $visit->ad]) {
            $visit = null;
        }

        if ($visit) {
            $pages = $visit->pages ?? [];
            if (count($pages) < SiteVisit::MAX_PAGES && end($pages) !== $path) {
                $pages[] = $path;
            }
            $visit->update(['pages' => $pages, 'page_views' => $visit->page_views + 1, 'last_seen_at' => now()]);
        } else {
            SiteVisit::create(($from ?? ['source' => 'direct']) + [
                'visitor_id' => $visitor,
                'is_new' => !SiteVisit::where('visitor_id', $visitor)->exists(),
                'pages' => [$path],
                'device' => mb_substr(TrafficSource::device($ua), 0, 60),
                'ip' => $request->ip(),
                'last_seen_at' => now(),
            ]);
        }

        return response()->noContent()->withCookie(cookie(SiteVisit::COOKIE, $visitor, 60 * 24 * 365));
    }
}
