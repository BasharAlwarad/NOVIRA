using Microsoft.EntityFrameworkCore;
using Novira.Backend.Models;

namespace Novira.Backend.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Opportunity> Opportunities => Set<Opportunity>();
    public DbSet<MagicLinkToken> MagicLinkTokens => Set<MagicLinkToken>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<UserDocument> UserDocuments => Set<UserDocument>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Purchase> Purchases => Set<Purchase>();
    public DbSet<IntakeProfile> IntakeProfiles => Set<IntakeProfile>();
    public DbSet<CvRequest> CvRequests => Set<CvRequest>();
    public DbSet<CvReferenceSettings> CvReferenceSettings => Set<CvReferenceSettings>();
    public DbSet<MatchActivity> MatchActivities => Set<MatchActivity>();
    public DbSet<MatchEvent> MatchEvents => Set<MatchEvent>();
    public DbSet<MatchInteraction> MatchInteractions => Set<MatchInteraction>();
    public DbSet<AccountDeletionToken> AccountDeletionTokens => Set<AccountDeletionToken>();
    public DbSet<AccountDeletionLog> AccountDeletionLogs => Set<AccountDeletionLog>();
    public DbSet<Tier3Case> Tier3Cases => Set<Tier3Case>();
    public DbSet<UnrecordedPayment> UnrecordedPayments => Set<UnrecordedPayment>();
    public DbSet<SentReminder> SentReminders => Set<SentReminder>();
    public DbSet<FundingReminder> FundingReminders => Set<FundingReminder>();
    public DbSet<FamilyShare> FamilyShares => Set<FamilyShare>();
    public DbSet<InterviewPracticeUsage> InterviewPracticeUsages => Set<InterviewPracticeUsage>();
    // Billing records kept after account deletion (Models/BillingArchive.cs).
    // No FK to User on purpose.
    public DbSet<ArchivedPurchase> ArchivedPurchases => Set<ArchivedPurchase>();
    public DbSet<ArchivedTier3Agreement> ArchivedTier3Agreements => Set<ArchivedTier3Agreement>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>().HasIndex(u => u.Email).IsUnique();

        // Deliberately no navigation properties on User for either of these
        // (kept minimal, same as Opportunity/User having no nav properties
        // between them today) — a real FK constraint via Fluent API is still
        // configured for referential integrity, just without traversal.
        modelBuilder.Entity<MagicLinkToken>(entity =>
        {
            entity.HasIndex(t => t.TokenHash).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Session>(entity =>
        {
            entity.HasIndex(s => s.TokenHash).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserDocument>(entity =>
        {
            entity.HasIndex(d => d.UserId);
            entity.HasOne<User>().WithMany().HasForeignKey(d => d.UserId).OnDelete(DeleteBehavior.Cascade);
            // Self-referencing, optional — Restrict (not Cascade/SetNull):
            // a superseded document is a historical record and must never
            // silently disappear or get unlinked as a side effect of
            // something else changing. No document-delete endpoint exists
            // today anyway, so this is a safety default more than a path
            // that's actually exercised yet.
            entity.HasOne<UserDocument>().WithMany().HasForeignKey(d => d.SupersedesDocumentId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Message>(entity =>
        {
            entity.HasIndex(m => m.UserId);
            entity.HasOne<User>().WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Purchase>(entity =>
        {
            entity.HasIndex(p => p.UserId);
            entity.HasIndex(p => p.StripeSessionId).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // One row per Stripe session — a refreshed redirect page re-runs
        // verify-session, which must not log the same charge twice.
        modelBuilder.Entity<UnrecordedPayment>(entity =>
        {
            entity.HasIndex(p => p.StripeSessionId).IsUnique();
        });

        modelBuilder.Entity<SentReminder>(entity =>
        {
            entity.HasIndex(r => new { r.UserId, r.Kind, r.DueAt }).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // G15: counted per user over the last 24 hours on every practice answer.
        modelBuilder.Entity<InterviewPracticeUsage>(entity =>
        {
            entity.HasIndex(u => new { u.UserId, u.CreatedAt });
            entity.Property(u => u.QuestionId).HasMaxLength(40);
            entity.Property(u => u.EstimatedCostUsd).HasPrecision(10, 6);
            entity.HasOne<User>().WithMany().HasForeignKey(u => u.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // G14: looked up by token hash on every family-page view.
        modelBuilder.Entity<FamilyShare>(entity =>
        {
            entity.HasIndex(s => s.TokenHash).IsUnique();
            entity.HasIndex(s => s.UserId);
            entity.Property(s => s.TokenHash).HasMaxLength(64);
            entity.Property(s => s.Snapshot).HasMaxLength(4000);
            entity.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // G16: one row per (user, funding option) — a second "Remind me" is a no-op.
        modelBuilder.Entity<FundingReminder>(entity =>
        {
            entity.HasIndex(r => new { r.UserId, r.FundingId }).IsUnique();
            entity.Property(r => r.FundingId).HasMaxLength(64);
            entity.HasOne<User>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // One row per user — enforced by a unique index, not just app-level
        // convention, since GET/PUT /intake both assume FirstOrDefault finds
        // at most one.
        modelBuilder.Entity<IntakeProfile>(entity =>
        {
            entity.HasIndex(p => p.UserId).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CvRequest>(entity =>
        {
            entity.HasIndex(r => r.UserId);
            entity.HasOne<User>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
            // Restrict, not Cascade — there's no delete endpoint for
            // Opportunity today, but a CvRequest is a historical record of
            // what was asked for and should never be silently removed as a
            // side effect of something else.
            entity.HasOne<Opportunity>().WithMany().HasForeignKey(r => r.OpportunityId).OnDelete(DeleteBehavior.Restrict);
        });

        // One row per (user, opportunity) they've marked applied — enforced
        // by a unique index so POST /matches/{id}/applied can safely
        // "create or return existing" without a race producing duplicates.
        modelBuilder.Entity<MatchActivity>(entity =>
        {
            entity.HasIndex(a => new { a.UserId, a.OpportunityId }).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(a => a.UserId).OnDelete(DeleteBehavior.Cascade);
            // Restrict, same reasoning as CvRequest's FK above — no delete
            // endpoint for Opportunity today, but this shouldn't silently
            // vanish as a side effect of something else.
            entity.HasOne<Opportunity>().WithMany().HasForeignKey(a => a.OpportunityId).OnDelete(DeleteBehavior.Restrict);
            // Existing rows (all "I applied" markers) are backfilled to Applied
            // by the AddMatchStatusAndEvents migration, not by an EF default:
            // a HasDefaultValue here would make EF skip writing Saved (the CLR
            // default, 0) on insert and silently store Applied instead.
            entity.Property(a => a.Status).HasConversion<string>().HasMaxLength(32);
            entity.Property(a => a.Reason).HasMaxLength(32);
            entity.Property(a => a.ReasonNote).HasMaxLength(200);
        });

        // Append-only history (MatchActivity.cs). Cascade with the user, so
        // account deletion removes it; Restrict on Opportunity, same as above.
        modelBuilder.Entity<MatchEvent>(entity =>
        {
            entity.HasIndex(e => new { e.UserId, e.OccurredAt });
            entity.HasIndex(e => e.OpportunityId);
            entity.HasOne<User>().WithMany().HasForeignKey(e => e.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Opportunity>().WithMany().HasForeignKey(e => e.OpportunityId).OnDelete(DeleteBehavior.Restrict);
            entity.Property(e => e.FromStatus).HasConversion<string>().HasMaxLength(32);
            entity.Property(e => e.ToStatus).HasConversion<string>().HasMaxLength(32);
            entity.Property(e => e.Reason).HasMaxLength(32);
            entity.Property(e => e.ReasonNote).HasMaxLength(200);
            entity.Property(e => e.FitLabel).HasMaxLength(32);
        });

        // Passive signals (MatchInteraction.cs) — one row per (user,
        // opportunity), enforced so concurrent /matches loads can't duplicate.
        modelBuilder.Entity<MatchInteraction>(entity =>
        {
            entity.HasIndex(i => new { i.UserId, i.OpportunityId }).IsUnique();
            entity.HasIndex(i => i.OpportunityId);
            entity.HasOne<User>().WithMany().HasForeignKey(i => i.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Opportunity>().WithMany().HasForeignKey(i => i.OpportunityId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<AccountDeletionToken>(entity =>
        {
            entity.HasIndex(t => t.TokenHash).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // No FK to User — AccountDeletionLog is deliberately independent,
        // see its own comment for why (it must outlive the row it's about).

        // One row per user — enforced by a unique index, same "at most one"
        // assumption IntakeProfile's own unique index already encodes (Tier
        // 3 is a single ongoing case per user, not a per-opportunity action).
        modelBuilder.Entity<Tier3Case>(entity =>
        {
            entity.HasIndex(c => c.UserId).IsUnique();
            entity.HasOne<User>().WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
            // Restrict, same reasoning as CvRequest/MatchActivity's FKs
            // above — no delete endpoint for Opportunity today, but a case's
            // record of what it's actually pursuing shouldn't silently
            // vanish as a side effect of something else.
            entity.HasOne<Opportunity>().WithMany().HasForeignKey(c => c.TargetOpportunityId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
