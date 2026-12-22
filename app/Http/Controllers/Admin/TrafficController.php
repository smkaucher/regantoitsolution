<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteVisit;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;

/** Admin > Site traffic: who visited on a day (Bangladesh time) and where they came from. */
class TrafficController extends Controller
{
    private const TZ = 'Asia/Dhaka';

    public function index(Request $request)
    {
        $today = CarbonImmutable::now(self::TZ)->startOfDay();
        $day = $this->day($request->query('date'), $today);
        $source = $request->query('source');
        $source = is_string($source) && isset(SiteVisit::SOURCES[$source]) ? $source : null;

        $on = fn (CarbonImmutable $d) => SiteVisit::whereBetween('created_at', [$d->utc(), $d->endOfDay()->utc()]);

        $totals = $on($day)->selectRaw('count(*) as visits, count(distinct visitor_id) as visitors, coalesce(sum(page_views), 0) as views, count(distinct case when is_new = 1 then visitor_id end) as fresh')->first();
        $sources = $on($day)->selectRaw('source, count(distinct visitor_id) as visitors, count(*) as visits')->groupBy('source')->get()->keyBy('source');
        $campaigns = $on($day)->whereIn('source', ['fb_ad', 'other_ad'])
            ->selectRaw('campaign, ad, count(distinct visitor_id) as visitors')->groupBy('campaign', 'ad')->orderByDesc('visitors')->limit(20)->get();

        $visits = $on($day)->when($source, fn ($q) => $q->where('source', $source))
            ->latest()->latest('id')->paginate(50)->withQueryString();

        // A visitor has a name once they have sent a brief, in this visit or any other.
        $names = SiteVisit::with('projectRequest')->whereNotNull('project_request_id')
            ->whereIn('visitor_id', $visits->pluck('visitor_id')->unique())->orderBy('id')->get()
            ->pluck('projectRequest', 'visitor_id')->filter();

        $week = collect(range(6, 0))->map(function ($ago) use ($day, $on) {
            $d = $day->subDays($ago);

            return ['day' => $d, 'n' => $on($d)->distinct()->count('visitor_id')];
        });

        return view('admin.traffic.index', compact('day', 'today', 'source', 'totals', 'sources', 'campaigns', 'visits', 'names', 'week'));
    }

    /** The day from ?date=YYYY-MM-DD; anything else, or a day still to come, is today. */
    private function day(mixed $date, CarbonImmutable $today): CarbonImmutable
    {
        if (!is_string($date) || !preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $date, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1]) || (int) $m[1] < 2020) {
            return $today;
        }

        return CarbonImmutable::parse($date, self::TZ)->startOfDay()->min($today);
    }
}
