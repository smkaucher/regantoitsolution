<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectRequest;
use App\Models\Service;

class DashboardController extends Controller
{
    public function index()
    {
        $tz = 'Asia/Dhaka';
        $days = collect(range(6, 0))->map(function ($ago) use ($tz) {
            $d = now($tz)->subDays($ago)->startOfDay();

            return [
                'label' => $d->format('D'),
                'date' => $d->format('j M'),
                'n' => ProjectRequest::where('status', '!=', 'spam')
                    ->whereBetween('created_at', [$d->copy()->utc(), $d->copy()->endOfDay()->utc()])->count(),
            ];
        });

        return view('admin.dashboard', [
            'counts' => [
                ['New project requests', ProjectRequest::where('status', 'new')->count(), route('admin.requests.index', ['status' => 'new']), 'inbox'],
                ['Reviews waiting to be checked', \App\Models\Testimonial::waiting()->count(), route('admin.content.index', 'testimonials'), 'star'],
                ['Services', Service::count(), route('admin.services.index'), 'grid'],
                ['Projects', Project::count(), route('admin.projects.index'), 'folder'],
            ],
            'waiting' => ProjectRequest::where('status', 'new')->orderBy('created_at')->limit(6)->get(),
            'recent' => ProjectRequest::where('status', '!=', 'spam')->latest()->limit(6)->get(),
            'week' => $days,
            'weekTotal' => $days->sum('n'),
        ]);
    }
}
