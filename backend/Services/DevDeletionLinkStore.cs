namespace Novira.Backend.Services;

public record DevDeletionLinkEntry(string Email, string ConfirmUrl, DateTime CreatedAt);

// Same shape and same reason as DevMagicLinkStore.cs, for the account-
// deletion confirm link instead of the sign-in link (found live 2026-11-26,
// full-app QA pass: unlike magic links, there was no dev-mode way to reach
// this token at all — real email is Resend's sandbox tier, which still only
// delivers to the account owner's exact address, see CLAUDE.md's
// pre-deployment blockers). AccountEndpoints.cs's /account/delete-request
// already logs the raw link to the console in Development for exactly this
// reason; this store captures the same thing so it's browsable instead of
// needing to scroll a terminal mid-test.
//
// Singleton (not scoped) — same reasoning as DevMagicLinkStore/
// LiveMessagingTicketStore: its whole job is holding state across separate
// HTTP requests. Never persisted to the database (AccountDeletionToken only
// stores a hash) — lost on restart, which is fine for a dev convenience.
public class DevDeletionLinkStore
{
    private const int MaxEntries = 25;
    private readonly object _lock = new();
    private readonly LinkedList<DevDeletionLinkEntry> _entries = new();

    public void Record(string email, string confirmUrl)
    {
        lock (_lock)
        {
            _entries.AddFirst(new DevDeletionLinkEntry(email, confirmUrl, DateTime.UtcNow));
            while (_entries.Count > MaxEntries)
            {
                _entries.RemoveLast();
            }
        }
    }

    public IReadOnlyList<DevDeletionLinkEntry> GetRecent()
    {
        lock (_lock)
        {
            return _entries.ToList();
        }
    }
}
