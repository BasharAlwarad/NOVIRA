using System.Text;
using Novira.Backend.Models;
using Novira.Backend.Services.Fakes;

namespace Novira.Backend.Tests;

// The stand-in document check (testing track): a passport by default; a test
// file says what it is with NOVIRA-TEST-* lines (the seed command uses these).
public class FakeDocumentVerifierTests
{
    private static Task<Novira.Backend.Services.DocumentVerificationResult> Check(string text, string? name = "Test Person") =>
        new FakeDocumentVerifier().VerifyAsync(name, Encoding.UTF8.GetBytes(text), "application/pdf");

    [Fact]
    public async Task A_file_without_markers_reads_as_a_passport()
    {
        var result = await Check("%PDF-1.4 anything");
        Assert.Equal(nameof(DocumentType.Passport), result.DocumentTypeCategory);
        Assert.Equal("Test Person", result.ExtractedFullName);
        Assert.True(result.NameMatchesProfile);
        Assert.Empty(result.Concerns);
    }

    [Fact]
    public async Task An_education_certificate_carries_its_level_and_field()
    {
        var result = await Check("%PDF\nNOVIRA-TEST-TYPE: EducationCertificate\nNOVIRA-TEST-EDUCATION: Bachelors\nNOVIRA-TEST-FIELD: nursing\n");
        Assert.Equal(nameof(DocumentType.EducationCertificate), result.DocumentTypeCategory);
        Assert.Equal("Bachelors", result.HighestEducationLevel);
        Assert.Equal("nursing", result.OccupationField);
        Assert.Equal("", result.Nationality); // passport-only data stays empty
    }

    [Fact]
    public async Task A_language_certificate_carries_language_and_level()
    {
        var result = await Check("NOVIRA-TEST-TYPE: LanguageCertificate\r\nNOVIRA-TEST-LANGUAGE: German B1\r\n");
        Assert.Equal(nameof(DocumentType.LanguageCertificate), result.DocumentTypeCategory);
        Assert.Equal("German", result.CertifiedLanguage);
        Assert.Equal("B1", result.CertifiedLevel);
        Assert.Equal("", result.OccupationField);
    }

    [Fact]
    public async Task Concerns_are_listed_and_no_profile_name_means_no_match()
    {
        var result = await Check("NOVIRA-TEST-CONCERN: Passport expired\nNOVIRA-TEST-CONCERN: Blurry photo\n", name: null);
        Assert.Equal(["Passport expired", "Blurry photo"], result.Concerns);
        Assert.False(result.NameMatchesProfile);
    }
}
