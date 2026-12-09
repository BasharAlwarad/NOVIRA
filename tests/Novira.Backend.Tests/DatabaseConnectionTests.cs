using Microsoft.Extensions.Configuration;
using Novira.Backend.Data;

namespace Novira.Backend.Tests;

// The test-database guard (MVP plan §1.5 item 1, 2026-12-07).
public class DatabaseConnectionTests
{
    private const string Real = "Host=example.postgres.database.azure.com;Database=postgres;Username=u;Password=p";
    private const string Local = "Host=localhost;Port=5432;Database=novira_test;Username=novira_test;Password=p";

    private static IConfiguration Config(string? testMode, string? test = Local, string? real = Real) =>
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["NOVIRA_TEST_DB"] = testMode,
            ["ConnectionStrings:TestDatabase"] = test,
            ["ConnectionStrings:DefaultConnection"] = real,
        }).Build();

    [Fact]
    public void Without_test_mode_the_default_connection_is_used() =>
        Assert.Equal(Real, DatabaseConnection.Resolve(Config(testMode: null)));

    [Fact]
    public void Test_mode_uses_the_test_database() =>
        Assert.Equal(Local, DatabaseConnection.Resolve(Config(testMode: "1")));

    [Fact]
    public void Test_mode_without_a_test_database_refuses_to_start() =>
        Assert.Throws<InvalidOperationException>(() => DatabaseConnection.Resolve(Config(testMode: "1", test: null)));

    [Theory]
    [InlineData("Host=example.postgres.database.azure.com;Database=novira_test;Username=u;Password=p")]
    [InlineData("Host=localhost,example.postgres.database.azure.com;Database=x;Username=u;Password=p")]
    [InlineData("Host=10.0.0.5;Database=x;Username=u;Password=p")]
    [InlineData("Host=localhost.example.com;Database=x;Username=u;Password=p")]
    public void Test_mode_refuses_a_database_that_is_not_local(string test) =>
        Assert.Throws<InvalidOperationException>(() => DatabaseConnection.Resolve(Config(testMode: "1", test: test)));

    [Theory]
    [InlineData("Host=127.0.0.1;Database=x;Username=u;Password=p")]
    [InlineData("Host=::1;Database=x;Username=u;Password=p")]
    [InlineData("Host=localhost:5433;Database=x;Username=u;Password=p")]
    public void Test_mode_accepts_local_hosts(string test) =>
        DatabaseConnection.EnsureLocal(test);
}
