using Novira.Backend.Models;

namespace Novira.Backend.Services;

// What a user can actually see/unlock right now — distinct from PurchaseTier
// (what a single purchase was for), since a user's overall level is derived
// from their whole purchase history, not one row. Free means the blur-then-
// unlock default on /matches; Tier1/2/3 mirror docs/product/Monetization-Strategy.md
// §4.1's tiers.
public enum EffectiveTier
{
    Free,
    Tier1,
    Tier2,
    Tier3,
}

// Deliberately stateless and recomputed from the Purchase ledger every time,
// never cached on User — same "recompute from source of truth" discipline
// DocumentsAdminEndpoints.cs's RecomputeVerifiedData already uses for the
// Verified* profile fields, for the same reason: a stored flag can drift
// out of sync with what was actually paid, a recomputation from the real
// records can't.
public static class EffectiveTierCalculator
{
    // A purchase still grants access if it's Paid and either has no
    // expiry (NULL — a legacy, pre-monthly-model purchase, grandfathered
    // permanent per Purchase.ExpiresAt's own comment) or hasn't reached
    // its expiry yet. This one check is what makes the monthly-access
    // restructure (docs/product/Monetization-Strategy.md §4.2e) actually take effect —
    // every tier check below reads through it.
    private static bool GrantsAccess(Purchase p, PurchaseTier tier, DateTime now) =>
        p.Tier == tier && p.Status == PurchaseStatus.Paid && (p.ExpiresAt is null || p.ExpiresAt > now);

    public static EffectiveTier Compute(IEnumerable<Purchase> purchases)
    {
        var list = purchases as IReadOnlyCollection<Purchase> ?? purchases.ToList();
        var now = DateTime.UtcNow;

        if (list.Any(p => GrantsAccess(p, PurchaseTier.Tier3, now)))
        {
            return EffectiveTier.Tier3;
        }

        if (list.Any(p => GrantsAccess(p, PurchaseTier.Tier2, now)))
        {
            return EffectiveTier.Tier2;
        }

        // A refunded Tier 3 purchase grants Tier 1-level access, not zero —
        // per docs/product/Monetization-Strategy.md §4.1 item 5's "drops back to Tier 1,
        // not the free blurred view" rule, since Tier 1 is the effective
        // floor once any payment has been made. Deliberately independent of
        // expiry — this is a permanent goodwill floor tied to Status ==
        // Refunded, not an access window, and isn't revisited by the
        // monthly-access restructure.
        var hasTier1Access = list.Any(p => GrantsAccess(p, PurchaseTier.Tier1, now))
            || list.Any(p => p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Refunded);

        return hasTier1Access ? EffectiveTier.Tier1 : EffectiveTier.Free;
    }

    // B3 free trial (2026-12-09). What the user can SEE: their paid tier, or
    // Bronze (Tier1) while the trial runs. Use this only to decide what
    // Bronze content is shown (/matches, the weekly new-matches message).
    // Never send it to the frontend as "effectiveTier": pages feed that into
    // upgrade options and carry-up prices, so it must stay paid-only
    // (Compute). The trial travels to the frontend as TrialEndsAt instead.
    public const int TrialDays = 14;

    public static bool IsTrialActive(DateTime? trialEndsAt, DateTime now) => trialEndsAt is { } end && end > now;

    public static EffectiveTier ComputeWithTrial(IEnumerable<Purchase> purchases, DateTime? trialEndsAt)
    {
        var paid = Compute(purchases);
        return paid == EffectiveTier.Free && IsTrialActive(trialEndsAt, DateTime.UtcNow) ? EffectiveTier.Tier1 : paid;
    }

    // When does the user's CURRENT effective tier actually run out — for
    // display (remaining-days, renewal prompts), not for gating anything.
    // Returns null when access is permanent (a legacy NULL-expiry purchase,
    // the Tier3-refund floor, or Free itself, which has nothing to expire).
    // Picks the latest still-active expiry among matching purchases, since
    // a user could in principle hold more than one Paid row at the same
    // tier (e.g. renewed early is blocked, but a past duplicate-purchase
    // edge case is still possible from before that guard existed).
    public static DateTime? ComputeExpiresAt(IEnumerable<Purchase> purchases, EffectiveTier effectiveTier)
    {
        var tier = effectiveTier switch
        {
            EffectiveTier.Tier1 => PurchaseTier.Tier1,
            EffectiveTier.Tier2 => PurchaseTier.Tier2,
            EffectiveTier.Tier3 => PurchaseTier.Tier3,
            _ => (PurchaseTier?)null,
        };
        if (tier is null) return null;

        var now = DateTime.UtcNow;
        var activeExpiries = purchases
            .Where(p => GrantsAccess(p, tier.Value, now) && p.ExpiresAt is not null)
            .Select(p => p.ExpiresAt!.Value)
            .ToList();

        return activeExpiries.Count > 0 ? activeExpiries.Max() : null;
    }

    // Phase 5 (docs/product/Monetization-Strategy.md §4.2e's in-app expiry reminder) —
    // a real gap found while building it: ComputeExpiresAt only ever
    // reports the CURRENT effective tier's own expiry, but the moment a
    // Tier1/2 purchase actually lapses, Compute() already drops the user
    // to Free (assuming nothing else covers them) — so by the time access
    // has genuinely "just expired," TierExpiresAt has already gone back to
    // null and there is nothing left to tell the frontend a lapse even
    // happened. This reports the most recently lapsed Tier1/2 purchase
    // instead, but only while effectiveTier is Free (if the user still
    // holds a higher tier, there's nothing "lapsed just below" worth
    // mentioning) and only within a generous recency cutoff — a user who
    // lapsed long ago and never came back shouldn't see permanently stale
    // "your access expired" copy; TierUpgradeOptions already covers "you're
    // Free, here's what you can buy" fine from that point on. Tier2
    // preferred over Tier1 if both lapsed (the higher one is what actually
    // mattered to the user).
    private static readonly TimeSpan LapsedRecencyCutoff = TimeSpan.FromDays(30);

    public static (PurchaseTier Tier, DateTime ExpiresAt)? ComputeLapsedTier(
        IEnumerable<Purchase> purchases, EffectiveTier effectiveTier)
    {
        if (effectiveTier != EffectiveTier.Free) return null;

        var now = DateTime.UtcNow;
        (PurchaseTier Tier, DateTime ExpiresAt)? LatestLapsed(PurchaseTier tier)
        {
            var lapsedExpiries = purchases
                .Where(p => p.Tier == tier && p.Status == PurchaseStatus.Paid && p.ExpiresAt is not null && p.ExpiresAt <= now)
                .Select(p => p.ExpiresAt!.Value)
                .ToList();
            return lapsedExpiries.Count > 0 ? (tier, lapsedExpiries.Max()) : null;
        }

        var lapsed = LatestLapsed(PurchaseTier.Tier2) ?? LatestLapsed(PurchaseTier.Tier1);
        if (lapsed is null || now - lapsed.Value.ExpiresAt > LapsedRecencyCutoff) return null;

        return lapsed;
    }
}
