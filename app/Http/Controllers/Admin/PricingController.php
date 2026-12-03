<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PricingGroup;
use App\Models\PricingPlan;
use App\Models\Service;
use App\Models\ServiceItem;
use Illuminate\Http\Request;

/** Admin > Pricing: the categories and the plans (prices) on the public /pricing page. */
class PricingController extends Controller
{
    public function index()
    {
        return view('admin.pricing.index', ['groups' => PricingGroup::with('plans')->orderBy('sort_order')->orderBy('id')->get()]);
    }

    // ---------- categories ----------
    public function createGroup()
    {
        return view('admin.pricing.group', ['group' => new PricingGroup(['is_active' => true, 'sort_order' => (int) PricingGroup::max('sort_order') + 1])]);
    }

    public function storeGroup(Request $request)
    {
        PricingGroup::create($this->groupData($request));

        return redirect()->route('admin.pricing.index')->with('ok', 'Category added. Now add its prices.');
    }

    public function editGroup(PricingGroup $group)
    {
        return view('admin.pricing.group', compact('group'));
    }

    public function updateGroup(Request $request, PricingGroup $group)
    {
        $group->update($this->groupData($request));

        return redirect()->route('admin.pricing.index')->with('ok', 'Category saved.');
    }

    public function toggleGroup(PricingGroup $group)
    {
        $group->update(['is_active' => !$group->is_active]);

        return back()->with('ok', $group->title . ($group->is_active ? ' is now visible.' : ' is now hidden.'));
    }

    public function destroyGroup(PricingGroup $group)
    {
        $group->delete(); // its plans cascade

        return redirect()->route('admin.pricing.index')->with('ok', 'Category deleted.');
    }

    private function groupData(Request $request): array
    {
        $d = $request->validate([
            'title' => 'required|string|max:120',
            'subtitle' => 'nullable|string|max:300',
            'title_bn' => 'nullable|string|max:120',
            'subtitle_bn' => 'nullable|string|max:300',
            'sort_order' => 'nullable|integer|min:0|max:65535',
        ]);

        return $d + ['sort_order' => $d['sort_order'] ?? 0, 'is_active' => $request->boolean('is_active')];
    }

    // ---------- plans (prices) ----------
    public function createPlan(Request $request)
    {
        $plan = new PricingPlan(['is_active' => true, 'pricing_group_id' => (int) $request->query('group'), 'sort_order' => (int) PricingPlan::max('sort_order') + 1]);

        return view('admin.pricing.plan', $this->planView($plan));
    }

    public function storePlan(Request $request)
    {
        PricingPlan::create($this->planData($request));

        return redirect()->route('admin.pricing.index')->with('ok', 'Price added.');
    }

    public function editPlan(PricingPlan $plan)
    {
        return view('admin.pricing.plan', $this->planView($plan));
    }

    public function updatePlan(Request $request, PricingPlan $plan)
    {
        $plan->update($this->planData($request));

        return redirect()->route('admin.pricing.index')->with('ok', 'Price saved.');
    }

    public function togglePlan(PricingPlan $plan)
    {
        $plan->update(['is_active' => !$plan->is_active]);

        return back()->with('ok', $plan->name . ($plan->is_active ? ' is now visible.' : ' is now hidden.'));
    }

    public function destroyPlan(PricingPlan $plan)
    {
        $plan->delete();

        return redirect()->route('admin.pricing.index')->with('ok', 'Price deleted.');
    }

    private function planView(PricingPlan $plan): array
    {
        return [
            'plan' => $plan,
            'groups' => PricingGroup::orderBy('sort_order')->orderBy('id')->get(),
            'services' => Service::with('items:id,service_id,title')->orderBy('sort_order')->get(),
        ];
    }

    private function planData(Request $request): array
    {
        $d = $request->validate([
            'pricing_group_id' => 'required|exists:pricing_groups,id',
            'name' => 'required|string|max:120',
            'tagline' => 'nullable|string|max:300',
            'price' => 'nullable|integer|min:0|max:100000000',
            'price_note' => 'nullable|string|max:60',
            'points' => 'nullable|string|max:6000',
            'service_item_ids' => 'nullable|array',
            'service_item_ids.*' => 'integer',
            'badge' => 'nullable|string|max:40',
            'name_bn' => 'nullable|string|max:120',
            'tagline_bn' => 'nullable|string|max:300',
            'price_note_bn' => 'nullable|string|max:60',
            'points_bn' => 'nullable|string|max:6000',
            'badge_bn' => 'nullable|string|max:40',
            'sort_order' => 'nullable|integer|min:0|max:65535',
        ], ['price.integer' => 'Price must be a whole number of taka, like 5000. Leave it empty for "Custom quote".']);

        $points = array_values(array_filter(array_map('trim', preg_split('/\R/u', (string) ($d['points'] ?? '')))));

        return [
            'pricing_group_id' => $d['pricing_group_id'],
            'name' => $d['name'],
            'tagline' => $d['tagline'] ?? null,
            'price' => isset($d['price']) && $d['price'] !== '' ? (int) $d['price'] : null,
            'price_note' => $d['price_note'] ?? null,
            'points' => $points,
            'name_bn' => $d['name_bn'] ?? null,
            'tagline_bn' => $d['tagline_bn'] ?? null,
            'price_note_bn' => $d['price_note_bn'] ?? null,
            'badge_bn' => $d['badge_bn'] ?? null,
            'points_bn' => array_values(array_filter(array_map('trim', preg_split('/\R/u', (string) ($d['points_bn'] ?? ''))))),
            'service_item_ids' => ServiceItem::whereIn('id', $d['service_item_ids'] ?? [])->pluck('id')->all(),
            'badge' => $d['badge'] ?? null,
            'sort_order' => $d['sort_order'] ?? 0,
            'is_featured' => $request->boolean('is_featured'),
            'is_active' => $request->boolean('is_active'),
        ];
    }
}
