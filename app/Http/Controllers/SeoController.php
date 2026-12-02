<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Service;

class SeoController extends Controller
{
    public function sitemap()
    {
        $urls = [];
        foreach (['/', '/about', '/services', '/projects', '/team', '/pricing', '/privacy-policy', '/terms-and-conditions', '/contact'] as $path) {
            $urls[] = [url($path), null];
        }
        foreach (Service::active()->with('items:id,service_id,slug,updated_at')->get(['id', 'slug', 'updated_at']) as $s) {
            $urls[] = [url('/services/' . $s->slug), $s->updated_at];
            foreach ($s->items as $i) {
                if ($i->slug) {
                    $urls[] = [url('/services/' . $s->slug . '/' . $i->slug), $i->updated_at];
                }
            }
        }
        foreach (Project::active()->get(['slug', 'updated_at']) as $p) {
            $urls[] = [url('/projects/' . $p->slug), $p->updated_at];
        }

        return response()->view('sitemap', ['urls' => $urls])->header('Content-Type', 'application/xml; charset=UTF-8');
    }

    public function robots()
    {
        $body = "User-agent: *\nDisallow: /admin\nDisallow: /admin/\n\nSitemap: " . url('/sitemap.xml') . "\n";

        return response($body, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }
}
