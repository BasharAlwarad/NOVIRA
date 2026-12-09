namespace Novira.Backend.Models;

// G14 "Share with family" (2026-12-09): a read-only link to a summary of the
// user's result, plan and costs. Only the token's hash is stored (like
// Session/MagicLinkToken). Snapshot holds validated values only, never
// free text (FamilyShareSnapshot); the family page builds every sentence
// from NOVIRA's own code. One active link per user: creating a new one
// revokes the old. Deleted with the account (cascade).
public class FamilyShare
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required string TokenHash { get; set; }
    // JSON of a validated FamilyShareSnapshot.
    public required string Snapshot { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public required DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
}
