<?php

namespace App\Support;

/** The original text of the two legal pages. Used to create them the first time and by "Restore original text" in the admin. */
class LegalDefaults
{
    public static function all(): array
    {
        return [
            'privacy-policy' => [
                'title' => 'Privacy Policy', 'lead' => 'What we collect, why we collect it, and how we keep it safe. Short and in plain words.', 'order' => 1,
                'sections' => [
                    ['Who we are', ['{site} ("we", "us") is an IT company in Bangladesh. We build websites, apps and software, and do design, branding, digital marketing and cyber security. This policy explains how we handle information when you use our website or ask us for a project.']],
                    ['What we collect', ['When you send a project brief or contact us: your name, phone number, email (optional), company (optional), the services you pick, your budget or timeline, and the message you write.', 'When you use our AI chat: the questions you type, so it can answer you.', 'Automatically: your IP address, browser and device type, the pages you open, and your language choice. We use this to keep the site safe and working well.']],
                    ['How we use it', ['To call or message you about your project and send a clear quote.', 'To deliver and support the work you hire us for.', 'To block spam and abuse, and to understand which pages help visitors so we can improve them.', 'To show our adverts to people who visited our website (see Cookies and tracking).']],
                    ['Cookies and tracking', ['We use a small number of cookies: one that remembers your language, and one that keeps forms safe from forgery. We also use the Meta (Facebook) Pixel, which helps us measure our adverts and show them to people who visited us. You can block it in your browser or with a tracker blocker, and the site will still work.']],
                    ['Who we share it with', ['We do not sell your information. We share it only with service providers that help us run the website (hosting, messaging and analytics), and when the law requires it. These providers may process data outside Bangladesh.']],
                    ['How long we keep it', ['Project briefs and messages are kept while we are working with you and for a reasonable time after, so we can support you. You can ask us to delete yours at any time.']],
                    ['How we protect it', ['Our site uses HTTPS, our admin area is behind a login, and only our team can read project briefs. No system is perfectly secure, but we take care and fix problems quickly.']],
                    ['Your choices', ['You can ask to see, correct or delete the information we hold about you, or ask us to stop contacting you. Write to us using the details below and we will reply within a few working days.']],
                    ['Children', ['Our services are for businesses and adults. We do not knowingly collect information from children.']],
                    ['Changes to this policy', ['We may update this page. The date at the top shows the latest version. Big changes will be noticeable on the page.']],
                ],
            ],
            'terms-and-conditions' => [
                'title' => 'Terms & Conditions', 'lead' => 'The simple rules for using our website and for hiring us. Clear terms keep every project smooth.', 'order' => 2,
                'sections' => [
                    ['About these terms', ['By using this website or hiring {site}, you agree to these terms. If you do not agree, please do not use the site or our services.']],
                    ['Our services', ['We provide web and software development, design and branding, digital marketing, cyber security and social media management. What is included in each project is written in our quote or agreement, and that document comes first if it differs from this page.']],
                    ['Quotes and pricing', ['Prices on our Pricing page are starting points for the described plan. The final price is confirmed in a written quote after we understand your needs. A quote is valid for 15 days unless it says otherwise.', 'Extra work that is not in the quote is priced and agreed with you before we do it.']],
                    ['Payments', ['Most projects start with an advance payment, and the rest is paid in the stages written in the quote. Work on the next stage begins after the previous payment. Monthly services (such as marketing or social media management) are paid in advance each month.', 'Advance payments are non-refundable once work has started, except where we are unable to deliver what we agreed.']],
                    ['Your part', ['We need your content, logos, access and feedback on time. Delays on your side can move the delivery date. You confirm that anything you give us (text, images, brand assets) is yours to use.']],
                    ['Revisions', ['Each plan includes the revisions written in the quote. More changes, or changes that go beyond the agreed scope, may be charged.']],
                    ['Ownership', ['After full payment, you own the final deliverables made for you. We keep the right to show the project in our portfolio and case studies, unless you ask us in writing not to. Our own tools, code libraries and templates stay ours.']],
                    ['Third-party services', ['Domains, hosting, ad budgets, paid plugins and similar third-party costs are separate from our fee unless the quote says they are included. Their own terms apply.']],
                    ['Support and warranty', ['We fix bugs in our work for the support period written in your plan. Support does not cover changes made by others to the site, or problems caused by third-party services.']],
                    ['Limits of liability', ['We work with care, but we cannot promise specific business results such as rankings, sales or followers. To the extent the law allows, our liability is limited to the amount you paid us for the work in question.']],
                    ['Ending a project', ['Either side can end a project in writing. You pay for the work done up to that point, and we hand over what has been completed and paid for.']],
                    ['Using this website', ['Please do not misuse the site, try to break it, or copy our content or designs without permission. Our name, logo and content belong to {site}.']],
                    ['Governing law', ['These terms follow the laws of Bangladesh. We will always try to settle any disagreement by talking first.']],
                    ['Changes to these terms', ['We may update these terms. The date at the top shows the latest version. Work already agreed stays under the terms that applied when you agreed.']],
                ],
            ],
        ];
    }

    /** The page body as HTML: one <h2> and its paragraphs per section. */
    public static function html(string $slug): string
    {
        $out = '';
        foreach (self::all()[$slug]['sections'] ?? [] as [$h, $paras]) {
            $out .= '<h2>' . e($h) . "</h2>
";
            foreach ($paras as $p) {
                $out .= '<p>' . e($p) . "</p>
";
            }
        }

        return $out;
    }
}
