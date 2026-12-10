using Novira.Backend.Models;
using Novira.Backend.Services;

namespace Novira.Backend.Tests;

// MatchingService's hard filters and soft scoring (testing track Stage 5,
// docs/engineering/studies/Matching-Algorithm-Study.md). Field relations,
// fields to move into, start dates and language gaps have their own files.
public class MatchingRulesTests
{
    private static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.UtcNow);

    private static User Profile(Action<User>? setup = null)
    {
        var user = new User { Email = "test@example.com", OccupationField = "nursing" };
        setup?.Invoke(user);
        return user;
    }

    private static Opportunity Listing(Action<Opportunity>? setup = null, string title = "Listing")
    {
        var listing = new Opportunity
        {
            Title = title,
            Provider = "Test GmbH",
            Path = OpportunityPath.Ausbildung,
            OccupationField = "nursing",
            Status = OpportunityStatus.Approved,
        };
        setup?.Invoke(listing);
        return listing;
    }

    private static MatchResult Single(User profile, Opportunity listing) =>
        Assert.Single(MatchingService.Match(profile, [listing]));

    private static List<string> Labels(MatchResult match) => match.Factors.Select(f => f.Label).ToList();

    // ---- hard filters ---------------------------------------------------

    [Fact]
    public void A_passed_deadline_excludes_the_listing_but_today_does_not()
    {
        Assert.Empty(MatchingService.Match(Profile(), [Listing(o => o.ApplicationDeadline = Today.AddDays(-1))]));
        Single(Profile(), Listing(o => o.ApplicationDeadline = Today));
    }

    [Fact]
    public void Education_below_the_minimum_excludes_the_listing()
    {
        var listing = Listing(o => o.MinEducationLevel = EducationLevel.Bachelors);
        Assert.Empty(MatchingService.Match(Profile(u => u.HighestEducation = EducationLevel.TechnicalDiploma), [listing]));
        Single(Profile(u => u.HighestEducation = EducationLevel.Bachelors), listing);
    }

    [Fact]
    public void Unknown_education_does_not_pass_a_minimum() =>
        Assert.Empty(MatchingService.Match(Profile(), [Listing(o => o.MinEducationLevel = EducationLevel.HighSchool)]));

    [Fact]
    public void Verified_education_wins_over_the_self_reported_one()
    {
        var listing = Listing(o => o.MinEducationLevel = EducationLevel.Bachelors);
        var profile = Profile(u =>
        {
            u.HighestEducation = EducationLevel.Masters;
            u.VerifiedHighestEducation = EducationLevel.HighSchool;
        });
        Assert.Empty(MatchingService.Match(profile, [listing]));
    }

    // ---- soft factors and fit labels -------------------------------------

    [Fact]
    public void Own_field_alone_is_a_possible_fit()
    {
        var match = Single(Profile(), Listing());
        Assert.Equal("Possible fit", match.FitLabel);
        Assert.Equal(["Matches your chosen occupation field"], Labels(match));
    }

    [Fact]
    public void Meeting_the_language_level_makes_a_strong_fit_and_says_when_it_is_verified()
    {
        var listing = Listing(o => o.RequiredGermanLevel = LanguageLevel.B1);

        var selfReported = Single(Profile(u => u.GermanLevel = LanguageLevel.B2), listing);
        Assert.Equal("Strong fit", selfReported.FitLabel);
        Assert.Contains("Meets the required German level (B1)", Labels(selfReported));

        var verified = Single(Profile(u => u.VerifiedGermanLevel = LanguageLevel.B1), listing);
        Assert.Contains("Meets the required German level (B1) — verified", Labels(verified));
    }

    [Fact]
    public void A_language_gap_lowers_the_fit_but_never_excludes()
    {
        var listing = Listing(o =>
        {
            o.RequiredGermanLevel = LanguageLevel.B2;
            o.RequiredEnglishLevel = LanguageLevel.B2;
            o.RequiresCertifiedLanguageProof = true;
        });
        var match = Single(Profile(u => u.GermanLevel = LanguageLevel.A2), listing);
        // +2 field, -1 German, -1 English, -1 no certificate = -1.
        Assert.Equal("Limited fit", match.FitLabel);
        Assert.Equal(3, match.Factors.Count(f => !f.Positive));
    }

    [Fact]
    public void A_certificate_from_the_assessment_or_a_verified_document_counts()
    {
        var listing = Listing(o => o.RequiresCertifiedLanguageProof = true);
        Assert.Contains("Already holds a certified language exam result",
            Labels(Single(Profile(u => u.LanguageCertificate = LanguageCertificateStatus.CertifiedGerman), listing)));
        Assert.Contains("Already holds a certified language exam result",
            Labels(Single(Profile(u => u.VerifiedHasCertifiedLanguageProof = true), listing)));
        Assert.Contains("A certified language exam result will be needed before applying",
            Labels(Single(Profile(), listing)));
    }

    [Fact]
    public void An_experienced_graduate_sees_Ausbildung_lower_but_still_sees_it()
    {
        var profile = Profile(u =>
        {
            u.HighestEducation = EducationLevel.Bachelors;
            u.WorkExperience = WorkExperience.MoreThanFiveYears;
        });
        var match = Single(profile, Listing());
        Assert.Equal("Limited fit", match.FitLabel); // +2 field, -3 overqualified
        Assert.Contains(match.Factors, f => !f.Positive && f.Label.StartsWith("Your education and work experience level"));
    }

    [Fact]
    public void Good_Ausbildung_pay_counts_only_when_money_is_tight()
    {
        var listing = Listing(o => o.MonthlyCompensationEur = 1000);
        Assert.Contains("Pays €1000/month, which helps close the financial gap",
            Labels(Single(Profile(u => u.FinancialSituation = FinancialSituation.LessThan5000), listing)));
        Assert.DoesNotContain(Labels(Single(Profile(u => u.FinancialSituation = FinancialSituation.MoreThan12000), listing)),
            l => l.StartsWith("Pays"));
        Assert.DoesNotContain(Labels(Single(Profile(u => u.FinancialSituation = FinancialSituation.Unsure),
            Listing(o => o.MonthlyCompensationEur = 800))), l => l.StartsWith("Pays"));
    }

    [Fact]
    public void A_tuition_free_university_programme_says_so()
    {
        var listing = Listing(o =>
        {
            o.Path = OpportunityPath.University;
            o.TuitionFeeEur = 0;
        });
        Assert.Contains("Tuition-free", Labels(Single(Profile(), listing)));
    }

    [Fact]
    public void A_major_city_counts_only_for_someone_who_wants_one()
    {
        var listing = Listing(o => o.Location = "Berlin");
        Assert.Contains(Labels(Single(Profile(u => u.RegionFlexibility = RegionFlexibility.MajorCitiesOnly), listing)),
            l => l.StartsWith("Located in Berlin"));
        Assert.DoesNotContain(Labels(Single(Profile(u => u.RegionFlexibility = RegionFlexibility.OpenToAnyRegion), listing)),
            l => l.StartsWith("Located in"));
    }

    // ---- order -----------------------------------------------------------

    [Fact]
    public void Higher_scores_come_first_within_the_own_field()
    {
        var profile = Profile(u => u.GermanLevel = LanguageLevel.B2);
        var matches = MatchingService.Match(profile, [
            Listing(o => o.RequiredGermanLevel = LanguageLevel.C1, "Below level"),
            Listing(null, "Plain"),
            Listing(o => o.RequiredGermanLevel = LanguageLevel.B1, "Meets level"),
        ]);
        Assert.Equal(["Meets level", "Plain", "Below level"], matches.Select(m => m.Title));
    }

    [Fact]
    public void Ties_keep_the_same_order_on_every_call()
    {
        var listings = Enumerable.Range(0, 8).Select(i => Listing(null, $"Tie {i}")).ToList();
        var first = MatchingService.Match(Profile(), listings).Select(m => m.Title).ToList();
        listings.Reverse();
        var second = MatchingService.Match(Profile(), listings).Select(m => m.Title).ToList();
        Assert.Equal(first, second);
    }

    [Fact]
    public void A_Bundesagentur_listing_without_a_link_points_to_its_public_page()
    {
        var match = Single(Profile(), Listing(o =>
        {
            o.Source = OpportunitySource.Bundesagentur;
            o.SourceRef = "10001-1234567890-S";
        }));
        Assert.Equal("https://www.arbeitsagentur.de/jobsuche/jobdetail/10001-1234567890-S", match.SourceUrl);
    }
}
