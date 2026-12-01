using Novira.Backend.Models;

namespace Novira.Backend.Services;

// Gold's monthly fee, carry-up adjusted — Monetization-Strategy.md §4.2e
// (2026-11-30 restructure, superseding the old one-time €500 upfront
// model). Stateless and recomputed from the Purchase ledger, same
// "recompute from source of truth" discipline EffectiveTierCalculator and
// Tier2PricingCalculator already follow, and the same one-time-credit rule:
// this only matters for the FIRST Tier3 payment — PurchasesEndpoints.cs
// charges the full FullGoldMonthlyEur for every renewal after that, the
// same way Tier2 never re-discounts once Tier1 is left to lapse. The
// result of this specific call gets frozen onto
// Tier3Case.MonthlyAmountEur at send-agreement time (that first payment
// only) so a purchase made after the agreement was sent can't
// retroactively change what was already agreed to.
//
// Path-split (Monetization-Strategy.md §4.2e, Legal.md §4's "second
// follow-up"): the monthly fee itself is the same for both paths — what
// differs is the success fee. Ausbildung has NONE at all (the monthly fee
// is explicitly scoped to non-mediation casework only — see
// Tier3AgreementTemplate.cs — so there's nothing success-contingent to
// charge, which is the whole point of that restructure). University keeps
// a flat, no-carry-up success fee on actual enrollment, same shape as
// before just a different amount.
public static class Tier3PricingCalculator
{
    public const int FullGoldMonthlyEur = 50;

    // University-only — see UniversitySuccessFeeApplies below. Flat, no
    // carry-up (same reasoning as the old model's success fee): charged
    // once regardless of prior tier, since it's compensation for a specific
    // milestone (enrollment), not an access grant. Raised from the old
    // model's €1,000 to €2,000 per the founder's own restructure proposal —
    // this app's SuccessFeeEur name is kept distinct from
    // FullGoldMonthlyEur specifically so neither constant is ever confused
    // for the other at a call site.
    public const int UniversitySuccessFeeEur = 2000;

    public static bool UniversitySuccessFeeApplies(DesiredPath? path) => path == DesiredPath.University;

    public static int GetMonthlyAmountEur(IEnumerable<Purchase> purchases)
    {
        var now = DateTime.UtcNow;
        bool IsActive(Purchase p, PurchaseTier tier) =>
            p.Tier == tier && p.Status == PurchaseStatus.Paid && (p.ExpiresAt is null || p.ExpiresAt > now);

        var activeTier2 = purchases.Where(p => IsActive(p, PurchaseTier.Tier2)).ToList();
        if (activeTier2.Count > 0)
        {
            return Math.Max(FullGoldMonthlyEur - activeTier2.Max(p => p.AmountEur), 0);
        }

        var activeTier1 = purchases.Where(p => IsActive(p, PurchaseTier.Tier1)).ToList();
        if (activeTier1.Count > 0)
        {
            return Math.Max(FullGoldMonthlyEur - activeTier1.Max(p => p.AmountEur), 0);
        }

        return FullGoldMonthlyEur;
    }

    // Phase 4 (Monetization-Strategy.md §4.2e's "Gold mid-case handling"):
    // once a case is genuinely underway, a lapsed monthly payment doesn't
    // interrupt it — the founder keeps working — but the user still needs
    // to see that their account is behind. "In progress" deliberately
    // excludes Requested/ConsultationScheduled (no payment has happened yet
    // at those stages, so there's nothing to be overdue on) and
    // Complete/Refunded (the case is finished either way, a lapsed renewal
    // after that point is meaningless).
    private static readonly HashSet<Tier3CaseStatus> InProgressStatuses = new()
    {
        Tier3CaseStatus.AgreementSigned,
        Tier3CaseStatus.ActiveSearch,
        Tier3CaseStatus.ApplicationSubmitted,
        Tier3CaseStatus.Secured,
    };

    public static bool HasActiveTier3Purchase(IEnumerable<Purchase> purchases)
    {
        var now = DateTime.UtcNow;
        return purchases.Any(p =>
            p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Paid && (p.ExpiresAt is null || p.ExpiresAt > now));
    }

    public static bool IsPaymentOverdue(Tier3CaseStatus status, bool hasActiveTier3Purchase) =>
        InProgressStatuses.Contains(status) && !hasActiveTier3Purchase;
}
