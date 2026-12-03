<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Stat;
use App\Models\TeamGroup;
use App\Support\Media;
use App\Support\PointIcon;
use App\Support\SafeHtml;
use Illuminate\Support\Str;
use Inertia\Inertia;

/**
 * The public pages, built in React (resources/js/Pages). Each page gets only plain data; the markup is in React.
 * The service cards of one category (/_/services/{slug}) stay Blade; the old Blade home reference page uses them.
 */
class PageController extends Controller
{
    private function siteName(): string
    {
        return Setting::allSettings()['site_name'] ?? 'Reganto IT Solution';
    }

    /** The SEO tags of one page (see resources/views/inertia.blade.php). */
    private function meta(string $title, ?string $description, ?string $image = null, string $type = 'website'): array
    {
        return array_filter([
            'title' => $title . ' – ' . $this->siteName(),
            'description' => $description,
            'image' => $image,
            'type' => $type,
        ]);
    }

    /** A team member for the cards (pages/_team.blade.php). */
    private static function member(array $m): array
    {
        return [
            'name' => $m['name'],
            'designation' => $m['designation'] ?? '',
            'skills' => array_values(array_filter(array_map('trim', explode(',', (string) ($m['skills'] ?? ''))))),
            'photo' => Media::url($m['photo'] ?? null),
            'bio' => $m['bio'] ?? null,
            'experience' => $m['experience'] ?? null,
            'links' => array_filter([
                'Portfolio' => $m['portfolio_url'] ?? null, 'LinkedIn' => $m['linkedin_url'] ?? null,
                'Facebook' => $m['facebook_url'] ?? null, 'GitHub' => $m['github_url'] ?? null,
            ]),
        ];
    }

    /**
     * Everything the service pop-up shows, for each service of the given categories, keyed "category-slug/service-slug".
     * It travels with the page, so the pop-up opens at once with nothing to fetch (resources/js/Components/ServicePop.jsx).
     */
    private function popItems($services): array
    {
        $out = [];
        foreach ($services as $s) {
            foreach ($s->items as $i) {
                $out[$s->slug . '/' . $i->slug] = [
                    'title' => $i->title,
                    'category' => $s->title,
                    'icon' => $s->icon ?: 'rocket',
                    'lead' => $i->description ?: ($i->title . ' from the Reganto IT Solution team. Everything that is included is listed below.'),
                    // the service's own picture, else its category's; the icon only when neither has one
                    'image' => Media::url($i->image ?: $s->image),
                    'points' => array_map(fn ($p) => ['text' => $p, 'icon' => PointIcon::for($p)], $i->points ?? []),
                ];
            }
        }

        return $out;
    }

    /**
     * The people to show on a service's booking card: the team whose name matches the service (Development shows the
     * software engineers, and so on), filled up from the rest of the team, those with a photo first. Up to four.
     */
    /**
     * The people behind a service, for the "Talk to us about ..." card: only the members of that service's own team
     * section (Software Engineer for Development, Marketing & Designer for Marketing, ...). Nobody else is added to
     * fill the row, the CEO is never shown, and a service with no team section of its own shows nobody.
     */
    private function teamFor(string $slug): array
    {
        $groups = TeamGroup::forSite()['groups'];
        $want = match (true) {
            str_contains($slug, 'develop') => 'software',
            str_contains($slug, 'market'), str_contains($slug, 'social') => 'market',
            str_contains($slug, 'secur') => 'secur',
            str_contains($slug, 'design'), str_contains($slug, 'brand') => 'design',
            default => '',
        };
        if ($want === '') {
            return [];
        }

        return collect($groups)
            ->filter(fn ($m, $name) => str_contains(strtolower($name), $want))
            ->flatten(1)
            ->reject(fn ($m) => preg_match('/(ceo|chief executive)/i', (string) ($m['designation'] ?? '')))
            ->unique('name')
            ->take(4)
            ->map(fn ($m) => ['name' => $m['name'], 'photo' => Media::url($m['photo'] ?? null)])
            ->values()
            ->all();
    }

    public function about()
    {
        return Inertia::render('About', [
            'meta' => $this->meta('About Us', 'One team for everything digital: websites, apps, design, marketing, SEO, cyber security and IT support. 360 degree service from idea to launch and beyond.'),
            'stats' => Stat::active()->take(4)->get()->map(fn ($s) => [
                'value' => rtrim(rtrim(number_format($s->value, 1), '0'), '.') . $s->suffix,
                'label' => $s->label,
            ])->values(),
        ]);
    }

    public function services()
    {
        $services = Service::active()->with('items')->withCount('items')->get();

        return Inertia::render('Services', [
            'meta' => $this->meta('Services', 'Development, design and branding, digital marketing, cyber security and social media management, all from one team.'),
            // the pop-up details follow the page right away (a click before they arrive just opens the category page)
            'popItems' => Inertia::defer(fn () => $this->popItems($services), 'pop'),
            'services' => $services->map(fn ($s) => [
                'title' => $s->title,
                'slug' => $s->slug,
                'icon' => $s->icon ?: 'rocket',
                'short' => $s->short_description,
                'items_count' => $s->items_count,
                'items' => $s->items->map(fn ($i) => ['title' => $i->title, 'slug' => $i->slug])->values(),
            ])->values(),
        ]);
    }

    public function service(string $slug)
    {
        return $this->servicePage($slug);
    }

    /** The service cards of one category, fetched when its tab is opened on the Services tabs (Blade pages). */
    public function serviceCards(string $slug)
    {
        $service = Service::active()->with('items')->where('slug', $slug)->firstOrFail();

        return response(view('partials.service-cards', ['service' => $service]))->header('Cache-Control', 'public, max-age=300');
    }

    /**
     * One service (an item of a category) on a page of its own: what it includes as cards (each opens a small window
     * with related points and "Start a project"), and, where we have them, the designs we build (resources/js/Pages/ServiceItem.jsx).
     */
    public function serviceItem(string $slug, string $item)
    {
        $service = Service::active()->with('items')->where('slug', $slug)->firstOrFail();
        $it = $service->items->firstWhere('slug', $item);
        abort_if(!$it, 404);
        $site = Setting::allSettings();

        return Inertia::render('ServiceItem', [
            'meta' => $this->meta($it->title . ' · ' . $service->title, $it->description ?: ($it->title . ' by the Reganto IT Solution team. See everything that is included.'), Media::url($it->image ?: $service->image)),
            'service' => ['title' => $service->title, 'slug' => $service->slug, 'icon' => $service->icon ?: 'rocket'],
            'item' => [
                'title' => $it->title,
                'slug' => $it->slug,
                'lead' => $it->description ?: ($it->title . ' from the Reganto IT Solution team. Everything that is included is listed below.'),
                'image' => Media::url($it->image ?: $service->image),
                'points' => array_map(fn ($p) => ['text' => $p, 'icon' => PointIcon::for($p)], $it->points ?? []),
            ],
            'siblings' => $service->items->where('id', '!=', $it->id)->map(fn ($i) => [
                'title' => $i->title, 'slug' => $i->slug, 'image' => Media::url($i->image),
            ])->values(),
            'designs' => $this->designsFor($it),
            'team' => $this->teamFor($service->slug),
            'contact' => $this->contactLinks($site, $it->title),
        ]);
    }

    /** The pictures and videos of a service page, managed in Admin > Services > "Page gallery": its categories (chips) and every file. */
    private function designsFor(\App\Models\ServiceItem $item): ?array
    {
        $rows = $item->media()->get();
        $cats = [];
        $items = [];
        foreach ($rows as $m) {
            $key = $m->category ? Str::slug($m->category) : 'other';
            if ($m->category) {
                $cats[$key] ??= ['key' => $key, 'label' => $m->category, 'count' => 0];
                $cats[$key]['count']++;
            }
            $items[] = [
                'cat' => $m->category ? $key : '',
                'label' => $m->category ?: '',
                'type' => $m->type,
                'src' => Media::url($m->path),
                'thumb' => $m->thumb ? Media::url($m->thumb) : null,
                'full' => $m->full ? Media::url($m->full) : null,
                'w' => $m->width,
            ];
        }

        return $items ? ['categories' => array_values($cats), 'items' => $items] : null;
    }

    /** The booking links of contact-actions.blade.php, for one service. */
    private function contactLinks(array $site, string $title): array
    {
        return [
            'whatsapp' => !empty($site['whatsapp'])
                ? $site['whatsapp'] . (str_contains($site['whatsapp'], '?') ? '&' : '?') . 'text=' . rawurlencode("Hi, I'd like to book: " . $title)
                : null,
            'email' => $site['email'] ?? null,
            'mailto' => !empty($site['email']) ? 'mailto:' . $site['email'] . '?subject=' . rawurlencode('Booking: ' . $title) : null,
            'phone' => $site['phone'] ?? null,
            'tel' => !empty($site['phone']) ? preg_replace('/[^\d+]/', '', $site['phone']) : null,
        ];
    }

    private function servicePage(string $slug)
    {
        $service = Service::active()->with('items')->where('slug', $slug)->firstOrFail();

        $categories = config('service_work.' . $service->slug, []);
        $work = $categories ? Project::active()->whereIn('category', $categories)->get() : collect();
        $work = $work->filter(fn ($p) => Media::url($p->cover_image))->values();
        $site = Setting::allSettings();

        return Inertia::render('Service', [
            'meta' => $this->meta($service->title, $service->short_description, Media::url($service->image)),
            'service' => [
                'title' => $service->title,
                'slug' => $service->slug,
                'icon' => $service->icon ?: 'rocket',
                'short' => $service->short_description,
                'image' => Media::url($service->image),
                'items' => $service->items->map(fn ($i) => [
                    'title' => $i->title,
                    'slug' => $i->slug,
                    'image' => Media::url($i->image),
                    'points' => count($i->points ?? []),
                    // shown on the hero laptop's screen
                    'chips' => array_slice($i->points ?? [], 0, 3),
                    'text' => $i->description ? Str::limit(strip_tags($i->description), 110) : null,
                ])->values(),
            ],
            'team' => $this->teamFor($service->slug),
            'others' => Service::active()->where('id', '!=', $service->id)->get(['title', 'slug']),
            'work' => $work->map(fn ($p) => [
                'slug' => $p->slug,
                'title' => $p->title,
                'category' => $p->category,
                'cover' => Media::url($p->cover_image),
            ])->values(),
            'contact' => $this->contactLinks($site, $service->title),
        ]);
    }

    public function projects()
    {
        $projects = Project::active()->with('images')->get();
        $tabs = collect(['Web Development', 'UI/UX Design', 'Software', 'Graphics & Branding'])
            ->filter(fn ($t) => $projects->contains(fn ($p) => in_array($t, $p->tags(), true)))->values();

        return Inertia::render('Projects', [
            'meta' => $this->meta('Projects', 'Recent UI/UX, web, software, graphics and branding work focused on speed, clarity and conversion.'),
            'tabs' => $tabs,
            // The pop-up is built in React from this data; for a Bangla visitor it is translated in the browser.
            'projects' => $projects->map(fn ($p) => [
                'slug' => $p->slug,
                'title' => $p->title,
                'category' => $p->category,
                'tags' => array_values($p->tags()),
                'client' => $p->client,
                'url' => $p->url,
                'summary' => $p->short_description,
                'description' => SafeHtml::clean($p->description),
                'cover' => Media::url($p->cover_image),
                'images' => collect([$p->cover_image])->merge($p->images->pluck('path'))->filter()
                    ->map(fn ($i) => Media::url($i))->unique()->values(),
            ])->values(),
        ]);
    }

    public function project(string $slug)
    {
        $project = Project::active()->with('images')->where('slug', $slug)->firstOrFail();

        return Inertia::render('Project', [
            'meta' => $this->meta($project->title, $project->short_description, Media::url($project->cover_image), 'article'),
            'project' => [
                'slug' => $project->slug,
                'title' => $project->title,
                'summary' => $project->short_description,
                'cover' => Media::url($project->cover_image),
                'description' => SafeHtml::clean($project->description),
                'images' => $project->images->map(fn ($i) => Media::url($i->path))->values(),
                'client' => $project->client,
                'category' => $project->category,
                'url' => $project->url,
            ],
            'related' => Project::active()->where('id', '!=', $project->id)->take(4)->get()->map(fn ($p) => [
                'slug' => $p->slug, 'title' => $p->title, 'category' => $p->category, 'cover' => Media::url($p->cover_image),
            ])->values(),
        ]);
    }

    public function team()
    {
        $team = TeamGroup::forSite();
        $groups = collect($team['groups'])->map(fn ($members, $name) => [
            'name' => $name,
            'cover' => Media::url($team['covers'][$name] ?? null),
            'members' => collect($members)->map(fn ($m) => self::member($m))->values(),
        ])->values();

        return Inertia::render('Team', [
            'meta' => $this->meta('Our Team', 'Meet the designers and engineers behind every project.'),
            'groups' => $groups,
        ]);
    }

    /** Privacy Policy and Terms & Conditions: edited in Admin > Legal pages. */
    public function privacy()
    {
        return $this->legal('privacy-policy');
    }

    public function terms()
    {
        return $this->legal('terms-and-conditions');
    }

    private function legal(string $slug)
    {
        \App\Models\LegalPage::ensureDefaults();
        $page = \App\Models\LegalPage::active()->where('slug', $slug)->firstOrFail();
        $name = $this->siteName();
        // every <h2> starts a section; anything before the first one is an unnumbered opening
        $parts = preg_split('/(?=<h2[\s>])/i', \App\Support\SafeHtml::clean(str_replace('{site}', e($name), (string) $page->body)), -1, PREG_SPLIT_NO_EMPTY);
        $sections = collect($parts)->map(function ($html) {
            $h = '';
            if (preg_match('/^<h2[^>]*>(.*?)<\/h2>/is', $html, $m)) {
                $h = trim(html_entity_decode(strip_tags($m[1])));
                $html = substr($html, strlen($m[0]));
            }

            return ['h' => $h, 'html' => trim($html)];
        })->filter(fn ($s) => $s['h'] !== '' || $s['html'] !== '')->values();

        return Inertia::render('Legal', [
            'meta' => $this->meta($page->title, $page->lead),
            'slug' => $page->slug,
            'title' => $page->title,
            'lead' => $page->lead,
            'updated' => $page->updated_at->timezone('Asia/Dhaka')->format('j F Y'),
            'sections' => $sections,
            'others' => \App\Models\LegalPage::active()->where('id', '!=', $page->id)->get(['slug', 'title'])
                ->map(fn ($o) => ['url' => '/' . $o->slug, 'title' => $o->title])->values(),
        ]);
    }

    /** The Pricing page: every visible category with its visible prices (Admin > Pricing). */
    public function pricing()
    {
        $items = \App\Models\ServiceItem::whereHas('service', fn ($q) => $q->where('is_active', true))->pluck('title', 'id');
        $groups = \App\Models\PricingGroup::active()->with(['plans' => fn ($q) => $q->where('is_active', true)])->get()
            ->filter(fn ($g) => $g->plans->isNotEmpty())->values();

        return Inertia::render('Pricing', [
            'meta' => $this->meta('Pricing', 'Clear prices for websites, design and marketing, or one combo package for all of it. Pick a plan and book it in two minutes.'),
            'timelines' => \App\Models\ProjectRequest::TIMELINES,
            'groups' => $groups->map(fn ($g) => [
                'id' => $g->id,
                'title' => $g->t('title'),
                'subtitle' => $g->t('subtitle'),
                'plans' => $g->plans->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->t('name'),
                    'tagline' => $p->t('tagline'),
                    'price' => $p->price,
                    'priceLabel' => $p->priceLabel(),
                    'note' => $p->t('price_note'),
                    'badge' => $p->t('badge'),
                    'featured' => $p->is_featured,
                    'points' => $p->pointsT(),
                    'services' => collect($p->service_item_ids ?? [])->map(fn ($id) => $items[$id] ?? null)->filter()->values(),
                    // the service categories of those items: what the brief form records under "What do you need?"
                    'categories' => \App\Models\Service::active()->whereHas('items', fn ($q) => $q->whereIn('id', $p->service_item_ids ?? []))->pluck('title')->values(),
                ])->values(),
            ])->values(),
        ]);
    }

    public function contact()
    {
        $site = Setting::allSettings();
        $plan = \App\Models\PricingPlan::active()->with('group')->find((int) request('plan'));

        return Inertia::render('Contact', [
            'meta' => $this->meta('Start a Project', 'Tell us what you want to build. Send a project brief, or reach us on WhatsApp, email or phone. We reply within 30 minutes.'),
            'serviceTitles' => $titles = Service::active()->pluck('title'),
            // "Start a project" from a service's pop-up arrives as /contact?service=Development
            'preselect' => $plan
                ? \App\Models\Service::active()->whereHas('items', fn ($q) => $q->whereIn('id', $plan->service_item_ids ?? []))->pluck('title')->all()
                : ($titles->contains(request('service')) ? [request('service')] : []),
            // "Book this package" from the Pricing page arrives as /contact?plan=ID
            'plan' => $plan && $plan->group?->is_active ? ['id' => $plan->id, 'label' => $plan->requestLabel()] : null,
            'budgets' => ProjectRequest::BUDGETS,
            'timelines' => ProjectRequest::TIMELINES,
            'sent' => (bool) session('brief_sent'),
            'address' => ($site['address'] ?? null) ?: config('site.address'),
            'mapQuery' => config('site.map_query'),
        ]);
    }
}