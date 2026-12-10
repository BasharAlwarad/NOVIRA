using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Novira.Backend.Services;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Tests;

// Testing track stage 1 (2026-12-10): stand-ins for the outside services may
// only ever run in Development against the local test database, and when
// they do, no real service may be left registered.
public class TestingModeTests
{
    private sealed class Env(string name) : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = name;
        public string ApplicationName { get; set; } = "Novira.Backend";
        public string ContentRootPath { get; set; } = AppContext.BaseDirectory;
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }

    private static IConfiguration Config(bool fakes, bool testDb) => new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            [TestingMode.Setting] = fakes ? "true" : null,
            ["NOVIRA_TEST_DB"] = testDb ? "1" : null,
        })
        .Build();

    [Fact]
    public void Off_unless_asked_for() =>
        Assert.False(TestingMode.UseFakes(Config(fakes: false, testDb: true), new Env(Environments.Development)));

    [Fact]
    public void On_in_development_with_the_test_database() =>
        Assert.True(TestingMode.UseFakes(Config(fakes: true, testDb: true), new Env(Environments.Development)));

    [Fact]
    public void Refuses_to_start_without_the_test_database() =>
        Assert.Throws<InvalidOperationException>(() =>
            TestingMode.UseFakes(Config(fakes: true, testDb: false), new Env(Environments.Development)));

    [Fact]
    public void Refuses_to_start_outside_development() =>
        Assert.Throws<InvalidOperationException>(() =>
            TestingMode.UseFakes(Config(fakes: true, testDb: true), new Env(Environments.Production)));

    private static readonly Type[] ExternalServices =
    [
        typeof(IEmailSender), typeof(IDocumentStorage), typeof(IStripeClient), typeof(IDocumentVerifier),
        typeof(ICvGenerator), typeof(IProfileSummaryGenerator), typeof(IInterviewFeedbackGenerator),
    ];

    private static Dictionary<Type, Type> Registrations(bool useFakes)
    {
        var services = new ServiceCollection();
        services.AddExternalServices(useFakes);
        return services
            .Where(d => ExternalServices.Contains(d.ServiceType))
            .ToDictionary(d => d.ServiceType, d => d.ImplementationType!);
    }

    [Fact]
    public void With_stand_ins_every_outside_service_is_a_stand_in()
    {
        var registered = Registrations(useFakes: true);
        Assert.Equal(ExternalServices.Length, registered.Count);
        Assert.All(registered.Values, impl => Assert.Equal("Novira.Backend.Services.Fakes", impl.Namespace));
    }

    [Fact]
    public void Without_stand_ins_no_stand_in_is_registered()
    {
        var registered = Registrations(useFakes: false);
        Assert.Equal(ExternalServices.Length, registered.Count);
        Assert.All(registered.Values, impl => Assert.DoesNotContain("Fake", impl.Name));
    }
}
