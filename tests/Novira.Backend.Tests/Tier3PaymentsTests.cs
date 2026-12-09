using Microsoft.Extensions.Configuration;
using Novira.Backend.Endpoints;

namespace Novira.Backend.Tests;

// M1 (2026-12-09): Gold is "Request a call" only; payment steps stay off
// unless Tier3:PaymentsEnabled is explicitly "true".
public class Tier3PaymentsTests
{
    private static IConfiguration Config(string? value) =>
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Tier3:PaymentsEnabled"] = value,
        }).Build();

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("false")]
    [InlineData("yes")]
    public void Off_unless_explicitly_true(string? value) =>
        Assert.False(Tier3Payments.Enabled(Config(value)));

    [Theory]
    [InlineData("true")]
    [InlineData("True")]
    public void On_when_true(string value) =>
        Assert.True(Tier3Payments.Enabled(Config(value)));
}
