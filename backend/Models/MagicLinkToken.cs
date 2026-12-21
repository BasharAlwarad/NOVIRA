namespace Novira.Backend.Models;

// Proves "this browser owns this email address" — short-lived and single-use,
// distinct from Session (which proves "this browser is logged in" over a much
// longer window). Never stores the raw token, only its hash, per OWASP's
// Forgot Password Cheat Sheet guidance (the same discipline applies to any
// bearer secret sent via an email link, not just password resets) — a DB
// read alone should never hand out a working link.
public class MagicLinkToken
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required Guid UserId { get; set; }
    public required string TokenHash { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? UsedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // The profile snapshot from /auth/request-link, held here — not written
    // onto the User row — until the token is actually consumed at
    // /auth/verify. This is the fix for a real vulnerability (found in code
    // review 2026-08-28): applying it at request time let anyone who merely
    // knows a victim's email silently overwrite their stored profile
    // without ever proving they own that inbox. JSON-serialized ProfileSnapshot.
    public string? PendingProfileJson { get; set; }

    // True when the request came from the standalone /signin page (added
    // 2026-12-21): /auth/verify then applies PendingProfileJson only if the
    // account has no profile yet. See KeepExistingProfile on
    // RequestLinkRequest (AuthEndpoints.cs).
    public bool PendingProfileOnlyIfMissing { get; set; }

    // The 6-digit code sent in the same email (added 2026-12-06,
    // docs/product/App-Review.md A4): typed on the page where sign-in started, so it
    // works when the link opens in a different browser (in-app browsers of
    // Instagram, Facebook, Gmail). Same token, so using the link or the
    // code uses up both. Stored as SignInCode.Hash(Id, code). A million
    // possible codes is little, so what protects it is CodeAttempts: after
    // SignInCode.MaxAttempts wrong guesses the code stops working (the
    // link still works) and the user asks for a new email. Null on tokens
    // from before this existed.
    public string? CodeHash { get; set; }
    public int CodeAttempts { get; set; }
}
