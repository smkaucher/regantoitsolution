<?php

namespace App\Http\Controllers;

use App\Models\ProjectRequest;
use App\Models\Service;
use App\Models\SiteVisit;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ContactController extends Controller
{
    /** Save a "Start a project" brief. The phone must be an 11-digit Bangladeshi mobile number. */
    public function store(Request $request)
    {
        $request->merge(['phone' => ProjectRequest::normalisePhone($request->input('phone'))]);

        // Bots fill the hidden "website" field. A brief that has it is still kept, under "Spam" in the admin,
        // so a real visitor whose browser filled it by mistake is never lost.
        if (filled($request->input('website'))) {
            ProjectRequest::create([
                'name' => mb_substr((string) $request->input('name'), 0, 120) ?: '(no name)',
                'phone' => mb_substr((string) $request->input('phone'), 0, 11),
                'email' => mb_substr((string) $request->input('email'), 0, 190) ?: null,
                'company' => mb_substr((string) $request->input('company'), 0, 160) ?: null,
                'message' => mb_substr((string) $request->input('message'), 0, 3000) ?: null,
                'status' => 'spam',
                'ip' => $request->ip(),
            ]);

            return $request->expectsJson() ? response()->json(['ok' => true]) : redirect()->to(route('contact') . '#brief')->with('brief_sent', true);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'regex:' . ProjectRequest::PHONE_RULE],
            'email' => ['nullable', 'email', 'max:190'],
            'company' => ['nullable', 'string', 'max:160'],
            'services' => ['nullable', 'array'],
            'services.*' => [Rule::in(Service::active()->pluck('title')->all())],
            'budget' => ['nullable', Rule::in(ProjectRequest::BUDGETS)],
            'timeline' => ['nullable', Rule::in(ProjectRequest::TIMELINES)],
            'message' => ['nullable', 'string', 'max:3000'],
            'plan_id' => ['nullable', 'integer'],
        ], [
            'name.required' => 'Please enter your name.',
            'phone.required' => 'Please enter your phone number.',
            'email.email' => 'Please enter a valid email address.',
            'phone.regex' => 'Enter an 11-digit Bangladeshi mobile number, like 01712345678.',
        ]);

        $plan = isset($data['plan_id']) ? \App\Models\PricingPlan::with('group')->find($data['plan_id']) : null;
        unset($data['plan_id']);

        // a booked package fills the Budget column with the package's own price ("৳30,000", or "Custom quote")
        $brief = ProjectRequest::create(($plan ? ['budget' => $plan->priceLabel()] : []) + $data + ['package' => $plan?->requestLabel(), 'status' => 'new', 'ip' => $request->ip()]);
        $this->nameVisit($request, $brief);

        // the home page laptop sends the brief with fetch and stays on the page
        return $request->expectsJson() ? response()->json(['ok' => true]) : redirect()->to(route('contact') . '#brief')->with('brief_sent', true);
    }

    /** Tie the brief to the visit it was sent in, so Admin > Site traffic can show the visitor's name. */
    private function nameVisit(Request $request, ProjectRequest $brief): void
    {
        try {
            if (is_string($visitor = $request->cookie(SiteVisit::COOKIE))) {
                SiteVisit::where('visitor_id', $visitor)->latest('last_seen_at')->latest('id')->first()?->update(['project_request_id' => $brief->id]);
            }
        } catch (\Throwable $e) {
            report($e); // the brief is saved: a traffic problem must never show the visitor an error
        }
    }
}
