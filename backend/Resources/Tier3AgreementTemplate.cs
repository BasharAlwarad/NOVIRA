using Novira.Backend.Models;

namespace Novira.Backend.Resources;

// The Tier 3 "full-service" signed agreement — the Vollmacht-equivalent
// document docs/legal/Legal.md §3 identifies as the one thing in this feature that has
// to be genuinely enforceable, not just UX. First drafted 2026-10-23, ran
// through the novira-legal-check skill before being written, grounded
// directly in docs/legal/Legal.md §3/§4 and docs/product/Monetization-Strategy.md §4.2a rather than
// invented fresh — see docs/engineering/architecture/README.md's "Tier 3 agreement + payment"
// section for the full reasoning behind every clause.
//
// THIS IS A FIRST-PASS DRAFT, NOT FINAL LEGAL TEXT — it must go to a real
// lawyer before being relied on, same caveat every section of docs/legal/Legal.md
// already carries. Two things it deliberately leaves open rather than
// guessing (marked [OPEN] below): the governing-law/cross-border-consumer-
// protection clause (docs/legal/Legal.md §3 already calls this "genuinely uncertain"),
// and the §296a SGB III Ausbildung-fee question (docs/legal/Legal.md §4, an already
// knowingly accepted risk — this template doesn't try to re-litigate it).
//
// One important distinction from the rest of the app's copy: docs/legal/Legal.md
// §1/§3's wording discipline ("help you apply," never "apply on your
// behalf") governs marketing/UI copy, to stay clear of RDG-restricted
// advice in casual language. This document is different — it IS the
// Vollmacht, so its entire legal function depends on clearly and
// specifically stating what's being authorized (see Section 2). Softening
// this text the same way the UI copy is softened would defeat its purpose.
//
// PATH-SPLIT RESTRUCTURE (2026-12-01) — docs/product/Monetization-Strategy.md §4.2e,
// docs/legal/Legal.md §4's "second follow-up": Ausbildung no longer has a success fee
// at all. Section 3 now branches by path — Ausbildung gets a "Monthly
// Document & Profile Support Fee" (docs/legal/Legal.md §4's recommended name,
// deliberately avoiding any word suggesting placement/application/
// matching) with an explicit statement that application submission and
// employer communication are free, under the existing Section 2
// authorization; University keeps a recurring monthly fee plus the
// enrollment-triggered success fee, unchanged in shape from the original
// draft (just a new amount — EUR 2,000, up from EUR 1,000 — and now billed
// monthly rather than a single upfront payment, see Tier3PricingCalculator
// for why). Section 4 ("what counts as success") now only renders for
// University, since Ausbildung has nothing success-contingent to define.
public static class Tier3AgreementTemplate
{
    private const string Template = """
        Full-Service Agreement

        Between: {FounderName}, operating as {BusinessStatus}, referred to as "the Provider"
        And: {UserFullName}, referred to as "the Client"
        Date: {Date}

        1. What this agreement covers
        The Provider will help the Client prepare, complete, and submit an application for {Path} in Germany{TargetOpportunityClause}. This includes gathering and organizing the Client's documents, preparing application materials, and — under the authorization in Section 2 — communicating and corresponding with the relevant institution or employer on the Client's behalf for this specific application.{MediationCostNote}

        This service is not legal advice. The Provider does not assess, confirm, or advise on the Client's visa or residence-permit eligibility, and will not do so under this agreement. Any question that touches visa or residence-permit status will be referred to a licensed immigration lawyer, not answered by the Provider.

        No outcome is guaranteed. The Provider will make a genuine, good-faith effort, but cannot promise admission, placement, or any specific result — the decision always belongs to the institution or employer, not the Provider.

        2. Authorization (power of attorney)
        By signing below, the Client authorizes the Provider to act on their behalf specifically for the application described in Section 1 — including submitting application materials, and corresponding with the institution or employer about that application's status — for the duration of this agreement. This authorization is limited to this one application process; it does not extend to any other matter, and the Client may withdraw it in writing at any time (see Section 7).

        3. Fees
        {FeesSection}

        4. What counts as "success"
        {SuccessDefinitionSection}

        5. Refunds
        If the application is not submitted, or is submitted but does not succeed through no fault of the Client, the Client may request a refund of the most recent monthly fee by contacting the Provider directly (through NOVIRA's messaging system) — this is handled as a real conversation, not an automatic or self-service process. [OPEN — governing law / cross-border consumer-protection terms for this section pending real legal review; do not finalize without it.]

        6. Liability
        The Provider's liability under this agreement is limited to the fees actually paid, except where German law does not permit such a limit (for example, death, personal injury, or willful misconduct/gross negligence, which are never limited). This is a narrow, specific limitation — not a blanket "no liability" clause, which would not be enforceable against a consumer under German law (§309 BGB).

        7. Ending this agreement
        Either party may end this agreement in writing at any time, which stops future monthly fees from being charged. If the Client ends it before the application is submitted, the Provider will refund the unused portion of the most recent monthly fee. If the Client ends it after submission, Section 5's refund terms apply instead.

        8. Data processing and transfer
        The Client's personal data and documents (identity documents, education records, contact information) will be processed by the Provider in Germany to carry out this agreement, which involves this data leaving the Client's home country and being transferred to and processed in Germany. By signing, the Client specifically consents to this transfer, separate from and in addition to any general privacy notice elsewhere on the NOVIRA platform.

        9. Electronic signature
        The Client agrees that typing their full legal name and clicking "I agree" constitutes their legally binding signature on this agreement, with the same effect as a handwritten signature, given both parties' explicit consent to transact electronically.

        10. Governing law
        [OPEN — pending real legal review per docs/legal/Legal.md §3's open note on whether EU/German consumer-protection rules extend to a customer outside the EU. Do not finalize this section without that input.]
        """;

    // Local-dev-only stand-in (added 2026-12-03, founder's own ask) so the
    // full send → sign → pay flow can be exercised end to end without the
    // real Tier3Agreement:* secrets configured. Only ever used when
    // send-agreement runs under IsDevelopment() AND those secrets are
    // missing — production still refuses outright (see
    // Tier3AdminEndpoints.cs), so this can never reach a real customer.
    // Marked non-binding on its face for the same reason. Carries the real
    // computed amount, since that's exactly what the payment step checks.
    public static string RenderDevTest(string userFullName, DateTime date, int monthlyAmountEur)
    {
        return $"""
            TEST AGREEMENT — NOT BINDING (local development only)

            Client: {userFullName}
            Date: {date:yyyy-MM-dd}

            1. This is a placeholder used only to test NOVIRA's Tier 3 sign-and-pay flow.
            2. First month's fee for this test: EUR {monthlyAmountEur}.
            3. No real service, authorization, or payment obligation is created by signing this.
            """;
    }

    public static string Render(
        string founderName,
        string businessStatus,
        string userFullName,
        DateTime date,
        DesiredPath? path,
        string pathDescription,
        string? targetOpportunityTitle,
        string? targetOpportunityProvider,
        int monthlyAmountEur,
        int? creditAmountEur,
        string? creditFromTier)
    {
        var targetOpportunityClause = string.IsNullOrWhiteSpace(targetOpportunityTitle)
            ? string.Empty
            : $", specifically: {targetOpportunityTitle}" +
              (string.IsNullOrWhiteSpace(targetOpportunityProvider) ? string.Empty : $" — {targetOpportunityProvider}");

        var creditNote = creditAmountEur is { } credit && credit > 0
            ? $" This reflects a EUR {credit} credit for the Client's prior payment toward {creditFromTier}."
            : string.Empty;

        var isUniversity = Services.Tier3PricingCalculator.UniversitySuccessFeeApplies(path);

        string feesSection;
        string successSection;
        string mediationCostNote;

        if (isUniversity)
        {
            feesSection = $"- Monthly Document & Profile Support Fee: EUR {monthlyAmountEur} for the first month, due before work begins.{creditNote} EUR {Services.Tier3PricingCalculator.FullGoldMonthlyEur} for each month after that, for as long as this agreement remains active.\n" +
                          $"- Success fee: EUR {Services.Tier3PricingCalculator.UniversitySuccessFeeEur}, due only if the application succeeds (see Section 4 for what \"success\" means for this path).";
            successSection = "University applications: success means the Client actually enrolls in the program — not merely receiving an offer or admission letter. The success fee is not due on an offer alone.";
            mediationCostNote = string.Empty;
        }
        else
        {
            feesSection = $"- Monthly Document & Profile Support Fee: EUR {monthlyAmountEur} for the first month, due before work begins.{creditNote} EUR {Services.Tier3PricingCalculator.FullGoldMonthlyEur} for each month after that, for as long as this agreement remains active. This fee covers document organization, translation coordination, and CV/profile maintenance — it does not cover, and no additional fee is charged for, submitting the Client's application or corresponding with the employer on the Client's behalf (see Section 2), which the Provider does at no extra cost.\n" +
                          "- No success fee applies to this path.";
            successSection = "Not applicable — no success fee applies under this agreement (see Section 3).";
            mediationCostNote = " Submitting this application and corresponding with the employer about it, under the authorization in Section 2, is covered by the Monthly Document & Profile Support Fee in Section 3 — there is no separate or additional charge for it.";
        }

        return Template
            .Replace("{FounderName}", founderName)
            .Replace("{BusinessStatus}", businessStatus)
            .Replace("{UserFullName}", userFullName)
            .Replace("{Date}", date.ToString("yyyy-MM-dd"))
            .Replace("{Path}", pathDescription)
            .Replace("{TargetOpportunityClause}", targetOpportunityClause)
            .Replace("{FeesSection}", feesSection)
            .Replace("{SuccessDefinitionSection}", successSection)
            .Replace("{MediationCostNote}", mediationCostNote);
    }
}
