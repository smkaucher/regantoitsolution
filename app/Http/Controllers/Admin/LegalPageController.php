<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LegalPage;
use App\Support\LegalDefaults;
use Illuminate\Http\Request;

/** Admin > Legal pages: edit the Privacy Policy and Terms & Conditions, switch them on or off (page and footer link). */
class LegalPageController extends Controller
{
    public function index()
    {
        LegalPage::ensureDefaults();

        return view('admin.legal.index', ['pages' => LegalPage::orderBy('sort_order')->get()]);
    }

    public function edit(LegalPage $page)
    {
        return view('admin.legal.edit', compact('page'));
    }

    public function update(Request $request, LegalPage $page)
    {
        $data = $request->validate([
            'title' => 'required|string|max:150',
            'lead' => 'nullable|string|max:300',
            'body' => 'nullable|string|max:100000',
        ]);
        $page->update($data + ['is_active' => $request->boolean('is_active')]);

        return redirect()->route('admin.legal.edit', $page)->with('ok', 'Saved. The page and the footer link are updated.');
    }

    public function toggle(LegalPage $page)
    {
        $page->update(['is_active' => !$page->is_active]);

        return back()->with('ok', $page->title . ($page->is_active ? ' is now visible (page and footer link).' : ' is now hidden (page and footer link).'));
    }

    public function reset(LegalPage $page)
    {
        $d = LegalDefaults::all()[$page->slug] ?? null;
        abort_unless($d, 404);
        $page->update(['title' => $d['title'], 'lead' => $d['lead'], 'body' => LegalDefaults::html($page->slug)]);

        return redirect()->route('admin.legal.edit', $page)->with('ok', 'The original text is back.');
    }
}
