using Novira.Backend.Data;

namespace Novira.Backend.Services.Fakes;

// Decides whether the outside services are replaced by stand-ins (MVP plan
// §1.5, testing track stage 1, 2026-12-10). Only all three together turn
// them on:
//   - the Development environment;
//   - NOVIRA_TEST_DB=1, which also makes DatabaseConnection refuse any
//     database that isn't local;
//   - Testing:FakeExternalServices=true.
// Asking for stand-ins without the first two is a setup mistake, so the app
// refuses to start rather than quietly calling the real services.
public static class TestingMode
{
    public const string Setting = "Testing:FakeExternalServices";

    public static bool UseFakes(IConfiguration configuration, IHostEnvironment environment)
    {
        if (!configuration.GetValue<bool>(Setting))
        {
            return false;
        }

        var isTestDatabase = configuration[DatabaseConnection.TestModeVariable] == "1";
        if (!environment.IsDevelopment() || !isTestDatabase)
        {
            throw new InvalidOperationException(
                $"{Setting}=true is only allowed in Development with {DatabaseConnection.TestModeVariable}=1 (the local test database). Refusing to start.");
        }

        return true;
    }

    public static void AddExternalServices(this IServiceCollection services, bool useFakes)
    {
        if (useFakes)
        {
            services.AddSingleton<FakeEmailOutbox>();
            services.AddScoped<IEmailSender, FakeEmailSender>();
            services.AddScoped<IDocumentStorage, FakeDocumentStorage>();
            services.AddScoped<IStripeClient, FakeStripeClient>();
            services.AddScoped<IDocumentVerifier, FakeDocumentVerifier>();
            services.AddScoped<ICvGenerator, FakeCvGenerator>();
            services.AddScoped<IProfileSummaryGenerator, FakeProfileSummaryGenerator>();
            services.AddScoped<IInterviewFeedbackGenerator, FakeInterviewFeedbackGenerator>();
            return;
        }

        services.AddScoped<IEmailSender, ResendEmailService>();
        services.AddScoped<IDocumentStorage, AzureBlobStorageService>();
        services.AddScoped<IStripeClient, StripeCheckoutClient>();
        services.AddScoped<IDocumentVerifier, DocumentVerificationService>();
        services.AddScoped<ICvGenerator, CvGenerationService>();
        services.AddScoped<IProfileSummaryGenerator, ProfileSummaryGenerationService>();
        services.AddScoped<IInterviewFeedbackGenerator, AnthropicInterviewFeedbackGenerator>();
    }
}
