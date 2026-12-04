using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

// Keeps billing records apart from the account (see Models/BillingArchive.cs).
public static class BillingArchiveService
{
    public const int RetentionYears = 8;

    // Retained to the end of the 8th calendar year after the record's year
    // (the German retention period starts at the end of the year the record
    // was created in).
    public static DateTime RetainUntil(DateTime recordDate) =>
        new(recordDate.Year + RetentionYears, 12, 31, 23, 59, 59, DateTimeKind.Utc);

    // Adds archive rows for the user's purchases and signed Tier 3 agreement
    // to the context — not saved here, so they're written in the same
    // SaveChanges as the account deletion (all or nothing).
    public static async Task ArchiveForDeletionAsync(AppDbContext db, User user, DateTime now)
    {
        var purchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
        foreach (var p in purchases)
        {
            var recordDate = p.RefundedAt is { } refunded && refunded > p.CreatedAt ? refunded : p.CreatedAt;
            db.ArchivedPurchases.Add(new ArchivedPurchase
            {
                FormerUserId = user.Id,
                Email = user.Email,
                PurchaseId = p.Id,
                Tier = p.Tier,
                AmountEur = p.AmountEur,
                StripeSessionId = p.StripeSessionId,
                StripeInvoiceId = p.StripeInvoiceId,
                Status = p.Status,
                PaidAt = p.CreatedAt,
                RefundedAt = p.RefundedAt,
                ArchivedAt = now,
                RetainUntil = RetainUntil(recordDate),
            });
        }

        var tier3Case = await db.Tier3Cases.FirstOrDefaultAsync(c => c.UserId == user.Id);
        if (tier3Case is { SignedAt: { } signedAt, AgreementText: { } text })
        {
            db.ArchivedTier3Agreements.Add(new ArchivedTier3Agreement
            {
                FormerUserId = user.Id,
                Email = user.Email,
                Tier3CaseId = tier3Case.Id,
                Path = tier3Case.Path,
                MonthlyAmountEur = tier3Case.MonthlyAmountEur,
                AgreementText = text,
                AgreementSentAt = tier3Case.AgreementSentAt,
                SignedAt = signedAt,
                SignedFullName = tier3Case.SignedFullName,
                SignerIp = tier3Case.SignerIp,
                SuccessFeePaidAt = tier3Case.SuccessFeePaidAt,
                FinalStatus = tier3Case.Status,
                ArchivedAt = now,
                // The contract relationship ends with the account at the
                // latest, so its period runs from now.
                RetainUntil = RetainUntil(now),
            });
        }
    }

    // Hourly-job cleanup once the retention period is over.
    public static async Task<int> PurgeExpiredAsync(AppDbContext db, DateTime now)
    {
        var purchases = await db.ArchivedPurchases.Where(a => a.RetainUntil < now).ExecuteDeleteAsync();
        var agreements = await db.ArchivedTier3Agreements.Where(a => a.RetainUntil < now).ExecuteDeleteAsync();
        return purchases + agreements;
    }
}
