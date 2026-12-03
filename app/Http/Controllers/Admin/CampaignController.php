<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Support\ImageOptimizer;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/** Admin > Campaigns: the pop-ups shown in the middle of the home page. */
class CampaignController extends Controller
{
    public function index()
    {
        return view('admin.campaigns.index', ['campaigns' => Campaign::orderBy('sort_order')->orderByDesc('id')->get()]);
    }

    public function create()
    {
        return view('admin.campaigns.form', ['campaign' => new Campaign(['is_active' => true, 'delay_seconds' => 2, 'frequency' => 'daily', 'sort_order' => (int) Campaign::max('sort_order') + 1])]);
    }

    public function store(Request $request)
    {
        Campaign::create($this->data($request));

        return redirect()->route('admin.campaigns.index')->with('ok', 'Campaign added. It shows on the home page while it is Live.');
    }

    public function edit(Campaign $campaign)
    {
        return view('admin.campaigns.form', compact('campaign'));
    }

    public function update(Request $request, Campaign $campaign)
    {
        $campaign->update($this->data($request, $campaign));

        return redirect()->route('admin.campaigns.index')->with('ok', 'Campaign saved.');
    }

    public function toggle(Campaign $campaign)
    {
        $campaign->update(['is_active' => !$campaign->is_active]);

        return back()->with('ok', $campaign->title . ($campaign->is_active ? ' is switched on.' : ' is switched off.'));
    }

    public function destroy(Campaign $campaign)
    {
        $this->deleteImage($campaign->image);
        $campaign->delete();

        return redirect()->route('admin.campaigns.index')->with('ok', 'Campaign deleted.');
    }

    private function data(Request $request, ?Campaign $campaign = null): array
    {
        $d = $request->validate([
            'title' => 'required|string|max:160',
            'title_bn' => 'nullable|string|max:255',
            'body' => 'nullable|string|max:1500',
            'body_bn' => 'nullable|string|max:1500',
            'image' => 'nullable|image|max:4096',
            'remove_image' => 'nullable|boolean',
            'button_text' => 'nullable|string|max:60',
            'button_text_bn' => 'nullable|string|max:120',
            // only normal links: a web address, a page of this site, a section, a phone call or an email
            'button_url' => ['nullable', 'string', 'max:500', 'regex:~^(https?://|/|#|tel:|mailto:)~i'],
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date|after:starts_at',
            'delay_seconds' => 'nullable|integer|min:0|max:120',
            'frequency' => 'required|in:' . implode(',', array_keys(Campaign::FREQUENCIES)),
            'sort_order' => 'nullable|integer|min:0|max:65535',
        ], ['button_url.regex' => 'The link must start with https://, / (a page of this site), #, tel: or mailto:.',
            'ends_at.after' => 'The end must be after the start.', 'image.max' => 'The picture must be smaller than 4 MB.']);

        $attrs = [
            'title' => $d['title'],
            'title_bn' => $d['title_bn'] ?? null,
            'body' => $d['body'] ?? null,
            'body_bn' => $d['body_bn'] ?? null,
            'button_text' => $d['button_text'] ?? null,
            'button_text_bn' => $d['button_text_bn'] ?? null,
            'button_url' => $d['button_url'] ?? null,
            // typed in Bangladesh time, kept in UTC
            'starts_at' => $this->utc($d['starts_at'] ?? null),
            'ends_at' => $this->utc($d['ends_at'] ?? null),
            'delay_seconds' => $d['delay_seconds'] ?? 2,
            'frequency' => $d['frequency'],
            'sort_order' => $d['sort_order'] ?? 0,
            'is_active' => $request->boolean('is_active'),
        ];

        if ($request->hasFile('image')) {
            $this->deleteImage($campaign?->image);
            $attrs['image'] = ImageOptimizer::store($request->file('image'), 'campaigns', 1400);
        } elseif ($request->boolean('remove_image')) {
            $this->deleteImage($campaign?->image);
            $attrs['image'] = null;
        }

        return $attrs;
    }

    private function utc(?string $local): ?Carbon
    {
        return $local ? Carbon::parse($local, Campaign::TZ)->utc() : null;
    }

    /** Only pictures uploaded through this panel (under campaigns/) are removed. */
    private function deleteImage(?string $path): void
    {
        if ($path && str_starts_with($path, 'campaigns/')) {
            Storage::disk('public')->delete($path);
        }
    }
}
