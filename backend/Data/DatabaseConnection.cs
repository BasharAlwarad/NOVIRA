using Npgsql;

namespace Novira.Backend.Data;

/// <summary>
/// Picks the database connection string (added 2026-12-07, MVP plan §1.5
/// item 1). Normally that's ConnectionStrings:DefaultConnection, the real
/// Azure database. With NOVIRA_TEST_DB=1 it's ConnectionStrings:TestDatabase
/// instead, and the backend refuses to start unless that database is on this
/// machine — so a test run can never write to the real data by mistake
/// (a wrong secret, a copy-pasted connection string).
/// </summary>
public static class DatabaseConnection
{
    public const string TestModeVariable = "NOVIRA_TEST_DB";

    private static readonly string[] LocalHosts = ["localhost", "127.0.0.1", "::1"];

    public static string Resolve(IConfiguration configuration)
    {
        var testMode = configuration[TestModeVariable] == "1";
        if (!testMode)
        {
            return configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("ConnectionStrings:DefaultConnection is not set.");
        }

        var connectionString = configuration.GetConnectionString("TestDatabase")
            ?? throw new InvalidOperationException(
                $"{TestModeVariable}=1 but ConnectionStrings:TestDatabase is not set (see scripts/create-test-db.ps1).");
        EnsureLocal(connectionString);
        return connectionString;
    }

    public static void EnsureLocal(string connectionString)
    {
        var host = new NpgsqlConnectionStringBuilder(connectionString).Host ?? "";
        // Host can be a comma-separated list, each entry optionally "host:port";
        // every entry must be local. "::1" (two colons) is kept as is.
        var hosts = host.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(h => h.Count(c => c == ':') == 1 ? h[..h.IndexOf(':')] : h)
            .ToList();
        if (hosts.Count == 0 || hosts.Any(h => !LocalHosts.Contains(h, StringComparer.OrdinalIgnoreCase)))
        {
            throw new InvalidOperationException(
                $"{TestModeVariable}=1 but the test database host is not local. Refusing to start.");
        }
    }
}
