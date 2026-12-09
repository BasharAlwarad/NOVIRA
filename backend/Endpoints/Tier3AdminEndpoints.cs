using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Novira.Backend.Data;
using Novira.Backend.Hubs;
using Novira.Backend.Models;
using Novira.Backend.Resources;
using Novira.Backend.Services;

namespace Novira.Backend.Endpoints;

public record AdminTier3CaseResponse(
    Guid Id,
    Guid UserId,
    string UserEmail,
    Tier3CaseStatus Status,
    bool IsPaymentOverdue,
    DesiredPath? Path,
    Guid? TargetOpportunityId,
    string? TargetOpportunityTitle,
    string? TargetOpportunityProvider,
    string? AdminNotes,
    DateTime? AgreementSentAt,
    int? MonthlyAmountEur,
    DateTime? SignedAt,
    DateTime? SuccessFeeRequestedAt,
    DateTime? SuccessFeePaidAt,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public record UpdateTier3CaseRequest(Tier3CaseStatus? Status, string? AdminNotes, Guid? TargetOpportunityId);

// The founder-facing queue for Tier 3 requests — the admin counterpart to
// Tier3Endpoints.cs. Covers status tracking, case notes, and — as of
// 2026-10-23 — sending the signed agreement (step 3 of the build order, see
// docs/engineering/architecture/README.md's "Tier 3 agreement + payment" section). Payment itself
// stays in PurchasesEndpoints.cs, same pattern Tier1/2 already use.
public static class Tier3AdminEndpoints
{
    public static void MapTier3AdminEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/admin/tier3-cases").AddEndpointFilter<AdminAuthFilter>();

        group.MapGet("/", async (AppDbContext db) =>
        {
            var cases = await db.Tier3Cases.OrderByDescending(c => c.CreatedAt).ToListAsync();
            var userIds = cases.Select(c => c.UserId).Distinct().ToList();
            var emails = await db.Users
                .Where(u => userIds.Contains(u.Id))
                .ToDictionaryAsync(u => u.Id, u => u.Email);

            // One bulk query for the whole list rather than one per card —
            // Phase 4's IsPaymentOverdue needs to know, per user, whether an
            // active Tier3 purchase exists.
            var now = DateTime.UtcNow;
            var usersWithActiveTier3 = (await db.Purchases
                .Where(p => userIds.Contains(p.UserId) && p.Tier == PurchaseTier.Tier3 && p.Status == PurchaseStatus.Paid
                    && (p.ExpiresAt == null || p.ExpiresAt > now))
                .Select(p => p.UserId)
                .Distinct()
                .ToListAsync())
                .ToHashSet();

            return Results.Ok(cases.Select(c => ToResponse(
                c,
                emails.GetValueOrDefault(c.UserId, "(deleted user)"),
                Tier3PricingCalculator.IsPaymentOverdue(c.Status, c.SignedAt is not null, usersWithActiveTier3.Contains(c.UserId)))));
        });

        // Status, AdminNotes, and TargetOpportunityId update together, same
        // "whatever the admin sends, apply it" shape as
        // OpportunitiesAdminEndpoints' archive reason — all optional so a
        // note-only edit doesn't require resending the others. Setting a
        // target opportunity snapshots its Title/Provider at set time
        // (Tier3Case.cs's own comment on why: "a historical record must
        // never change out from under you") rather than storing a live join
        // — archiving the underlying Opportunity later must not corrupt
        // what this case is actually about.
        group.MapPatch("/{id:guid}", async (
            Guid id, UpdateTier3CaseRequest request, AppDbContext db, IHubContext<MessagesHub> hub) =>
        {
            var tier3Case = await db.Tier3Cases.FindAsync(id);
            if (tier3Case is null)
            {
                return Results.NotFound();
            }

            var previousStatus = tier3Case.Status;

            if (request.Status is { } status)
            {
                // Found live 2026-12-03: the dropdown let a case jump to
                // AgreementSigned with no agreement ever sent or signed —
                // which then showed the user an "overdue, pay EUR 50"
                // prompt, and payment verification (rightly) rejected the
                // resulting real Stripe charge. Every status from
                // AgreementSigned onward (except Refunded, which can close
                // a case at any point) now needs a real signature first;
                // the first payment itself is what normally advances a
                // case to AgreementSigned (PurchasesEndpoints.cs).
                if (Tier3PricingCalculator.RequiresSignedAgreement(status) && tier3Case.SignedAt is null)
                {
                    return Results.BadRequest(new
                    {
                        message = "This case has no signed agreement yet. Send the agreement and wait for the user to sign and pay first.",
                    });
                }
                tier3Case.Status = status;
            }
            if (request.AdminNotes is not null)
            {
                tier3Case.AdminNotes = request.AdminNotes;
            }
            if (request.TargetOpportunityId is { } targetOpportunityId)
            {
                var opportunity = await db.Opportunities.FindAsync(targetOpportunityId);
                if (opportunity is null)
                {
                    return Results.BadRequest(new { message = "That opportunity could not be found." });
                }
                tier3Case.TargetOpportunityId = opportunity.Id;
                tier3Case.TargetOpportunityTitle = opportunity.Title;
                tier3Case.TargetOpportunityProvider = opportunity.Provider;
            }
            tier3Case.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            // Automated case-progress messages (docs/engineering/studies/Automated-Messages-Study.md
            // H2/H3/H4/H7) — only on a real status change, so re-saving the
            // same status (or just editing notes) never re-sends. University
            // "Secured" is deliberately silent here: that path already has
            // its own success-fee request message.
            if (tier3Case.Status != previousStatus)
            {
                var title = tier3Case.TargetOpportunityTitle;
                var provider = tier3Case.TargetOpportunityProvider;
                MessageText? text = tier3Case.Status switch
                {
                    Tier3CaseStatus.ActiveSearch => MessageTemplates.Tier3ActiveSearch(tier3Case.Path, title, provider),
                    Tier3CaseStatus.ApplicationSubmitted => MessageTemplates.Tier3ApplicationSubmitted(title, provider),
                    Tier3CaseStatus.Secured when tier3Case.Path != DesiredPath.University =>
                        MessageTemplates.Tier3SecuredNoFee(tier3Case.Path, title, provider),
                    Tier3CaseStatus.Refunded => MessageTemplates.Tier3Refunded(),
                    _ => null,
                };
                if (text is not null)
                {
                    await MessagesEndpoints.CreateAdminMessageAsync(db, hub, tier3Case.UserId, text);
                }
            }

            var user = await db.Users.FindAsync(tier3Case.UserId);
            return Results.Ok(await BuildResponseAsync(db, tier3Case, user?.Email ?? "(deleted user)"));
        });

        // Computes the carry-up-adjusted upfront amount, renders and
        // freezes the agreement text onto the case, and messages the user.
        // Deliberately only callable once consultation has happened — the
        // real gate is the founder's own decision to click this, not any
        // status check beyond "a case exists." FounderFullName/BusinessStatus
        // come from config (Tier3Agreement:*, user-secrets), never a
        // hardcoded placeholder — a real signed agreement can't go out
        // naming nobody in particular.
        group.MapPost("/{id:guid}/send-agreement", async (
            Guid id, AppDbContext db, IConfiguration configuration, IWebHostEnvironment environment, IHubContext<MessagesHub> hub) =>
        {
            if (!Tier3Payments.Enabled(configuration))
            {
                return Tier3Payments.Off();
            }

            var tier3Case = await db.Tier3Cases.FindAsync(id);
            if (tier3Case is null)
            {
                return Results.NotFound();
            }

            var user = await db.Users.FindAsync(tier3Case.UserId);
            if (user is null)
            {
                return Results.BadRequest(new { message = "This case's user account no longer exists." });
            }

            var founderFullName = configuration["Tier3Agreement:FounderFullName"];
            var businessStatus = configuration["Tier3Agreement:BusinessStatus"];
            // Local dev only: with the real secrets missing, fall back to
            // Tier3AgreementTemplate.RenderDevTest's short, explicitly
            // non-binding placeholder so the whole flow stays testable.
            // Outside Development this still refuses, exactly as before.
            var useDevTestAgreement = environment.IsDevelopment()
                && (string.IsNullOrWhiteSpace(founderFullName) || string.IsNullOrWhiteSpace(businessStatus));
            if (!useDevTestAgreement && (string.IsNullOrWhiteSpace(founderFullName) || string.IsNullOrWhiteSpace(businessStatus)))
            {
                return Results.Problem(
                    "Tier3Agreement:FounderFullName and Tier3Agreement:BusinessStatus must be configured " +
                    "(user-secrets, never committed) before an agreement naming a real party can be sent.",
                    statusCode: StatusCodes.Status500InternalServerError);
            }

            var existingPurchases = await db.Purchases.Where(p => p.UserId == user.Id).ToListAsync();
            var monthlyAmountEur = Tier3PricingCalculator.GetMonthlyAmountEur(existingPurchases);
            var creditAmountEur = Tier3PricingCalculator.FullGoldMonthlyEur - monthlyAmountEur;
            var creditFromTier = existingPurchases.Any(p => p.Tier == PurchaseTier.Tier2 && p.Status == PurchaseStatus.Paid)
                ? "Tier 2"
                : existingPurchases.Any(p => p.Tier == PurchaseTier.Tier1 && p.Status == PurchaseStatus.Paid)
                    ? "Tier 1"
                    : null;

            // Frozen now, not read live later — see Tier3Case.cs's own
            // comment on Path for why (the fee structure a user agreed to
            // must not change out from under them if they edit their
            // profile's desired path afterward).
            tier3Case.Path = user.DesiredPath;

            var pathText = user.DesiredPath switch
            {
                Models.DesiredPath.University => "a university program",
                Models.DesiredPath.Ausbildung => "an Ausbildung (vocational training) position",
                _ => "an educational or training opportunity",
            };

            var agreementText = useDevTestAgreement
                ? Tier3AgreementTemplate.RenderDevTest(user.FullName ?? user.Email, DateTime.UtcNow, monthlyAmountEur)
                : Tier3AgreementTemplate.Render(
                founderFullName!,
                businessStatus!,
                user.FullName ?? user.Email,
                DateTime.UtcNow,
                tier3Case.Path,
                pathText,
                tier3Case.TargetOpportunityTitle,
                tier3Case.TargetOpportunityProvider,
                monthlyAmountEur,
                creditAmountEur > 0 ? creditAmountEur : null,
                creditFromTier);

            tier3Case.AgreementSentAt = DateTime.UtcNow;
            tier3Case.AgreementText = agreementText;
            tier3Case.MonthlyAmountEur = monthlyAmountEur;
            tier3Case.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.Tier3AgreementReady(monthlyAmountEur));

            var overdue = Tier3PricingCalculator.IsPaymentOverdue(
                tier3Case.Status, tier3Case.SignedAt is not null, Tier3PricingCalculator.HasActiveTier3Purchase(existingPurchases));
            return Results.Ok(ToResponse(tier3Case, user.Email, overdue));
        });

        // Build order step 5. No new agreement/signature needed here — the
        // already-signed agreement's own Section 3/4 already states the
        // success fee (University-only, EUR 2,000) and what "success" means
        // for that path; this just starts the payment. Only callable once
        // the founder has actually marked the case Secured, only for a
        // University case (Ausbildung has none — see
        // Tier3PricingCalculator.UniversitySuccessFeeApplies), and only once
        // (no duplicate requests).
        group.MapPost("/{id:guid}/request-success-fee", async (
            Guid id, AppDbContext db, IConfiguration configuration, IHubContext<MessagesHub> hub) =>
        {
            if (!Tier3Payments.Enabled(configuration))
            {
                return Tier3Payments.Off();
            }

            var tier3Case = await db.Tier3Cases.FindAsync(id);
            if (tier3Case is null)
            {
                return Results.NotFound();
            }

            if (tier3Case.Status != Tier3CaseStatus.Secured)
            {
                return Results.BadRequest(new { message = "The case must be marked Secured before requesting the success fee." });
            }

            if (!Tier3PricingCalculator.UniversitySuccessFeeApplies(tier3Case.Path))
            {
                return Results.BadRequest(new { message = "No success fee applies to this case's path — only University carries one under the current pricing model." });
            }

            if (tier3Case.SuccessFeeRequestedAt is not null)
            {
                return Results.BadRequest(new { message = "The success fee has already been requested for this case." });
            }

            var user = await db.Users.FindAsync(tier3Case.UserId);
            if (user is null)
            {
                return Results.BadRequest(new { message = "This case's user account no longer exists." });
            }

            tier3Case.SuccessFeeRequestedAt = DateTime.UtcNow;
            tier3Case.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync();

            await MessagesEndpoints.CreateAdminMessageAsync(db, hub, user.Id, MessageTemplates.Tier3UniversitySecured());

            return Results.Ok(await BuildResponseAsync(db, tier3Case, user.Email));
        });
    }

    private static async Task<AdminTier3CaseResponse> BuildResponseAsync(AppDbContext db, Tier3Case c, string userEmail)
    {
        var purchases = await db.Purchases.Where(p => p.UserId == c.UserId && p.Tier == PurchaseTier.Tier3).ToListAsync();
        var overdue = Tier3PricingCalculator.IsPaymentOverdue(c.Status, c.SignedAt is not null, Tier3PricingCalculator.HasActiveTier3Purchase(purchases));
        return ToResponse(c, userEmail, overdue);
    }

    private static AdminTier3CaseResponse ToResponse(Tier3Case c, string userEmail, bool isPaymentOverdue) => new(
        c.Id, c.UserId, userEmail, c.Status, isPaymentOverdue, c.Path, c.TargetOpportunityId, c.TargetOpportunityTitle,
        c.TargetOpportunityProvider, c.AdminNotes, c.AgreementSentAt, c.MonthlyAmountEur, c.SignedAt,
        c.SuccessFeeRequestedAt, c.SuccessFeePaidAt, c.CreatedAt, c.UpdatedAt);
}

// M1 (decided 2026-12-07, built 2026-12-09): in the MVP, Gold is "Request a
// call" only. The two steps that lead to a Gold payment — sending the
// agreement (then the first month's fee) and requesting the success fee —
// refuse unless Tier3:PaymentsEnabled is "true". Off by default; turn on
// only after the lawyer has answered the Gold questions
// (docs/product/MVP-Launch-Plan.md §2.3). Requests, calls and case status
// updates keep working.
public static class Tier3Payments
{
    public static bool Enabled(IConfiguration configuration) =>
        string.Equals(configuration["Tier3:PaymentsEnabled"], "true", StringComparison.OrdinalIgnoreCase);

    public static IResult Off() => Results.Json(
        new { message = "Gold payments are switched off for the MVP (Tier3:PaymentsEnabled). Requests and calls still work." },
        statusCode: StatusCodes.Status409Conflict);
}
