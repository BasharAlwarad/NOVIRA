using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace Novira.Backend.Services;

/// <summary>
/// Which visitor a request is for, as the partition key of the backend's
/// rate limits (MVP plan §2.4 T2, built 2026-12-21). Before this every limit
/// used the connection address, which for traffic through the Next.js proxy
/// is that one server: everyone shared a bucket, and 21 sign-ins in a minute
/// would have refused everybody.
///
/// 1. A call from our own frontend carries X-Novira-Proxy-Key (the shared
///    secret Proxy:SharedSecret) and X-Novira-Client-Address (the visitor,
///    as frontend/src/lib/client-address.ts read it). Only with the right
///    secret is that address believed.
/// 2. Anything else (the backend is public: the browser reaches it directly
///    for live messaging) is keyed by its own address: X-Forwarded-For read
///    from the right, skipping Proxy:TrustedHops proxies of the host, or the
///    connection address when that setting is 0 (local, the default).
/// </summary>
public static partial class ClientAddress
{
    public const string ProxyKeyHeader = "X-Novira-Proxy-Key";
    public const string ClientAddressHeader = "X-Novira-Client-Address";

    // A server-side render with no visitor behind it (or a proxy call that
    // didn't say whom it is for) shares one bucket, as all calls did before.
    public const string FrontendServer = "frontend-server";
    private const int MaxAddressLength = 64;

    public static string For(HttpContext context, string? sharedSecret, int trustedHops)
    {
        var headers = context.Request.Headers;
        if (!string.IsNullOrEmpty(sharedSecret) && SecretMatches(headers[ProxyKeyHeader].ToString(), sharedSecret))
        {
            var forwarded = headers[ClientAddressHeader].ToString().Trim();
            return forwarded.Length is > 0 and <= MaxAddressLength ? $"visitor:{forwarded}" : FrontendServer;
        }

        if (trustedHops > 0)
        {
            var entries = headers["X-Forwarded-For"].ToString()
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (entries.Length >= trustedHops)
            {
                return $"direct:{WithoutPort(entries[^trustedHops])}";
            }
        }

        return $"direct:{context.Connection.RemoteIpAddress?.ToString() ?? "unknown"}";
    }

    // Same length either way (hashes), so the comparison takes the same time
    // whatever the guess.
    private static bool SecretMatches(string presented, string secret) =>
        presented.Length > 0
        && CryptographicOperations.FixedTimeEquals(
            SHA256.HashData(Encoding.UTF8.GetBytes(presented)),
            SHA256.HashData(Encoding.UTF8.GetBytes(secret)));

    // "1.2.3.4:5678" and "[::1]:5678" → the address alone; bare IPv6 stays.
    public static string WithoutPort(string entry)
    {
        var bracketed = BracketedRegex().Match(entry);
        if (bracketed.Success) return bracketed.Groups[1].Value;
        var v4 = V4WithPortRegex().Match(entry);
        return v4.Success ? v4.Groups[1].Value : entry;
    }

    [GeneratedRegex(@"^\[([^\]]+)\](?::\d+)?$")]
    private static partial Regex BracketedRegex();

    [GeneratedRegex(@"^(\d{1,3}(?:\.\d{1,3}){3}):\d+$")]
    private static partial Regex V4WithPortRegex();
}
