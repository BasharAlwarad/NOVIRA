namespace Novira.Backend.Services;

/// <summary>
/// Settings the backend must have before it serves real users (MVP plan
/// §2.4 T3/T4, built 2026-12-21). Outside Development the app refuses to
/// start while any is missing, instead of starting with a dev value: CORS
/// for localhost only, the "123" admin key, or no proxy secret (then every
/// visitor through the frontend shares one rate-limit bucket again).
/// </summary>
public static class ProductionSettings
{
    public const int MinSecretLength = 32;
    public static readonly string[] DevelopmentOrigins = ["http://localhost:3000"];

    /// <summary>Cors:AllowedOrigins (an array, or one comma-separated value).</summary>
    public static string[] AllowedOrigins(IConfiguration configuration, bool isDevelopment)
    {
        var section = configuration.GetSection("Cors:AllowedOrigins");
        var origins = section.GetChildren().Select(c => c.Value).ToList();
        if (origins.Count == 0 && section.Value is { } single) origins.AddRange(single.Split(','));
        var cleaned = origins
            .Select(o => o?.Trim().TrimEnd('/'))
            .Where(o => !string.IsNullOrEmpty(o))
            .Select(o => o!)
            .Distinct()
            .ToArray();
        return cleaned.Length > 0 ? cleaned : isDevelopment ? DevelopmentOrigins : [];
    }

    /// <summary>The problems, empty when the settings are ready for production.</summary>
    public static List<string> Problems(IConfiguration configuration)
    {
        var problems = new List<string>();

        var origins = AllowedOrigins(configuration, isDevelopment: false);
        if (origins.Length == 0)
        {
            problems.Add("Cors:AllowedOrigins is not set (the frontend's real address, e.g. https://novira.example).");
        }
        else if (origins.Any(o => !o.StartsWith("https://", StringComparison.OrdinalIgnoreCase)))
        {
            problems.Add("Cors:AllowedOrigins must be https:// addresses.");
        }

        if ((configuration["Admin:Key"] ?? "").Length < MinSecretLength)
        {
            problems.Add($"Admin:Key must be a random value of at least {MinSecretLength} characters.");
        }

        if ((configuration["Proxy:SharedSecret"] ?? "").Length < MinSecretLength)
        {
            problems.Add($"Proxy:SharedSecret must be a random value of at least {MinSecretLength} characters (the same as the frontend's PROXY_SHARED_SECRET).");
        }

        return problems;
    }
}
