using Microsoft.Extensions.Configuration;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// §2.4 T3 (2026-12-21): Services/ProductionSettings.cs.
public class ProductionSettingsTests
{
    private static readonly string Secret = new('x', ProductionSettings.MinSecretLength);

    private static IConfiguration Config(params (string Key, string? Value)[] values) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(values.Select(v => new KeyValuePair<string, string?>(v.Key, v.Value)))
            .Build();

    private static IConfiguration Ready() => Config(
        ("Cors:AllowedOrigins:0", "https://novira.example/"),
        ("Admin:Key", Secret),
        ("Proxy:SharedSecret", Secret));

    [Fact]
    public void Ready_settings_have_no_problems() =>
        Assert.Empty(ProductionSettings.Problems(Ready()));

    [Fact]
    public void Origins_are_read_as_an_array_or_a_comma_separated_value_without_trailing_slash()
    {
        Assert.Equal(["https://novira.example"], ProductionSettings.AllowedOrigins(Ready(), isDevelopment: false));
        var commas = Config(("Cors:AllowedOrigins", " https://a.example/ , https://b.example "));
        Assert.Equal(["https://a.example", "https://b.example"], ProductionSettings.AllowedOrigins(commas, isDevelopment: false));
    }

    [Fact]
    public void Localhost_is_the_fallback_only_in_development()
    {
        Assert.Equal(ProductionSettings.DevelopmentOrigins, ProductionSettings.AllowedOrigins(Config(), isDevelopment: true));
        Assert.Empty(ProductionSettings.AllowedOrigins(Config(), isDevelopment: false));
    }

    [Fact]
    public void Missing_or_weak_settings_are_each_named()
    {
        var problems = ProductionSettings.Problems(Config(("Admin:Key", "123")));
        Assert.Equal(3, problems.Count);
        Assert.Contains(problems, p => p.StartsWith("Cors:AllowedOrigins"));
        Assert.Contains(problems, p => p.StartsWith("Admin:Key"));
        Assert.Contains(problems, p => p.StartsWith("Proxy:SharedSecret"));
    }

    [Fact]
    public void A_plain_http_origin_is_refused()
    {
        var config = Config(("Cors:AllowedOrigins", "http://novira.example"), ("Admin:Key", Secret), ("Proxy:SharedSecret", Secret));
        Assert.Single(ProductionSettings.Problems(config), p => p.Contains("https://"));
    }
}
