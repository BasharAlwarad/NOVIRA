using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record MatchFactor(string Label, bool Positive);

public record MatchResult(
    Guid OpportunityId,
    string Title,
    string Provider,
    string? Location,
    OpportunityPath Path,
    string FitLabel,
    List<MatchFactor> Factors,
    // Real Opportunity fields that already existed but weren't exposed here
    // — added 2026-09-29 so the one free (unblurred) match on /matches can
    // show enough concrete detail to actually be worth unlocking the rest
    // for, not just a title/provider/fit label. No new data, no incremental
    // leak risk: this one match is already fully de-anonymized by its
    // title+provider, so surfacing its other already-real fields doesn't
    // change what a Free-tier user could already piece together.
    string? Description,
    string? SourceUrl,
    int? MonthlyCompensationEur,
    int? TuitionFeeEur,
    DateOnly? StartDate,
    DateOnly? ApplicationDeadline,
    // When this opportunity became visible to users (admin-Approved it),
    // not when it was first synced/entered — added 2026-10-04 for the
    // /matches "new" highlight (point 12 of the UI/UX hardening pass).
    // ReviewedAt, not CreatedAt: a row can sit Pending for a while before
    // approval, and "new to you" should mean "recently became visible,"
    // not "recently scraped."
    DateTime? ReviewedAt,
    // Set only on /matches, by MatchPreferenceRanker, when the user's own
    // "Not interested" reasons moved this match lower — says why.
    string? RankingNote = null,
    // Set when this listing is in a field related to the user's, not the
    // same one (docs/engineering/studies/Matching-Algorithm-Study.md §9): the listing's own field
    // key, so the card can say "Close to your field: …". Null = exact.
    string? RelatedOccupationField = null,
    // Set when this listing is in one of the fields the user would like to
    // move into (docs/engineering/studies/Matching-Algorithm-Study.md §10): that field's key.
    string? TargetOccupationField = null,
    // A dual-study programme (bachelor's + paid company training), §11.
    bool IsDualStudy = false,
    // G2 language path (2026-12-09, docs/research/Language-Path-Study.md):
    // each language this listing asks for that the user's level (verified
    // first) doesn't reach. Empty when nothing is missing or nothing is asked.
    List<LanguageGap>? LanguageGaps = null);

// One language a listing asks for that the user hasn't reached yet. YourLevel
// is null when the user gave no level for that language.
public record LanguageGap(string Language, LanguageLevel Required, LanguageLevel? YourLevel);

// How a listing's occupation field relates to the user (§9/§10). The order
// is also the display order on /matches.
public enum FieldMatch
{
    Background = 0, // the user's own field (verified first)
    Target = 1,     // a field they'd like to move into
    Related = 2,    // close to either of those
    None = 3,
}

/// <summary>
/// Rule-based matching against real, verified (Approved-only) Opportunity
/// data — no LLM in this pass, per docs/product/Plan.md §8 ("starts rule-based... LLM
/// only for fuzzy explanation/summarization" comes later, once this shape
/// is proven). Every claim in the output factors is traceable to a real
/// Opportunity field, never free-generated.
///
/// Two kinds of gate, deliberately not conflated (same principle as the
/// requirements-based eligibility check in eligibility-check.ts /
/// docs/engineering/studies/Matching-Algorithm-Study.md §7):
/// - Hard filters exclude an opportunity entirely — reserved for things
///   that are either genuinely non-negotiable (wrong occupation field,
///   education below the minimum) or simply stale (an expired application
///   deadline). Excluding, not down-ranking, is correct here because
///   recommending these would be actively wrong, not just a weaker fit.
/// - Soft factors score and explain what survives the filters — language
///   level, certified proof, financial fit — because these are realistically
///   closeable gaps, not permanent disqualifiers. Never used to exclude.
/// </summary>
public static class MatchingService
{
    public static List<MatchResult> Match(User profile, IEnumerable<Opportunity> approvedOpportunities)
    {
        var results = new List<(Opportunity Opportunity, int Score, List<MatchFactor> Factors)>();

        foreach (var opportunity in approvedOpportunities)
        {
            if (!PassesHardFilters(profile, opportunity))
            {
                continue;
            }

            var (score, factors) = ScoreSoftFactors(profile, opportunity);
            results.Add((opportunity, score, factors));
        }

        bool IsRelated(Opportunity o) => ClassifyField(profile, o) == FieldMatch.Related;
        bool IsTarget(Opportunity o) => ClassifyField(profile, o) == FieldMatch.Target;

        // Tie-break key (added 2026-11-06) — found live: with so many
        // synced Ausbildung rows sharing the same score (23 tied at 0, 4
        // more tied at 1 for one real test profile), the old plain
        // OrderByDescending(Score) left ties in whatever order the DB
        // happened to return them in, which never depends on anything
        // about the user. The result: for any occupation field with no
        // opportunities actually tagged to it (most of them, today), the
        // exact same opportunity won every tie, regardless of which field
        // the user picked — indistinguishable from the app just ignoring
        // the input entirely. This key is a deterministic hash of the
        // opportunity's id plus the user's occupation field, so reloading
        // with the SAME profile always reproduces the SAME order (no
        // flicker), but changing occupation field reliably reshuffles which
        // tied opportunity comes out on top — a real, visible response to
        // the one input most users will actually change while testing.
        // SHA256, not string.GetHashCode() — .NET randomizes string hash
        // codes per process by default, which would make this change on
        // every restart even with nothing else different.
        var tieBreakSeed = profile.VerifiedOccupationField ?? profile.OccupationField ?? "";

        // Own field first, then fields they'd like to move into (§10), then
        // related fields (§9) — whatever the score.
        return results
            .OrderBy(r => (int)ClassifyField(profile, r.Opportunity))
            .ThenByDescending(r => r.Score)
            .ThenBy(r => TieBreakKey(r.Opportunity.Id, tieBreakSeed))
            .Select(r => new MatchResult(
                r.Opportunity.Id,
                r.Opportunity.Title,
                r.Opportunity.Provider,
                r.Opportunity.Location,
                r.Opportunity.Path,
                // A related-field match is never labelled "Strong fit".
                IsRelated(r.Opportunity) && r.Score >= 3 ? "Possible fit" : BucketLabel(r.Score),
                r.Factors,
                r.Opportunity.Description,
                ResolveSourceUrl(r.Opportunity),
                r.Opportunity.MonthlyCompensationEur,
                r.Opportunity.TuitionFeeEur,
                r.Opportunity.StartDate,
                r.Opportunity.ApplicationDeadline,
                r.Opportunity.ReviewedAt,
                RelatedOccupationField: IsRelated(r.Opportunity) ? r.Opportunity.OccupationField : null,
                TargetOccupationField: IsTarget(r.Opportunity) ? r.Opportunity.OccupationField : null,
                IsDualStudy: r.Opportunity.IsDualStudy,
                LanguageGaps: LanguageGapsFor(profile, r.Opportunity)))
            .ToList();
    }

    // Same comparison as ScoreSoftFactors' language factors (verified level
    // first; LanguageLevel's int order is meaningful, see its comment).
    public static List<LanguageGap> LanguageGapsFor(User profile, Opportunity opportunity)
    {
        var gaps = new List<LanguageGap>();
        var german = profile.VerifiedGermanLevel ?? profile.GermanLevel;
        var english = profile.VerifiedEnglishLevel ?? profile.EnglishLevel;

        if (opportunity.RequiredGermanLevel is { } requiredGerman && !(german is { } g && g >= requiredGerman))
        {
            gaps.Add(new LanguageGap("German", requiredGerman, german));
        }
        if (opportunity.RequiredEnglishLevel is { } requiredEnglish && !(english is { } e && e >= requiredEnglish))
        {
            gaps.Add(new LanguageGap("English", requiredEnglish, english));
        }
        return gaps;
    }

    // See the comment above Match()'s call site — a stable, deterministic
    // integer derived from (opportunityId, occupationField) so ties break
    // the same way every time for a given profile, but differently when
    // the user's occupation field changes.
    private static int TieBreakKey(Guid opportunityId, string tieBreakSeed)
    {
        var bytes = System.Security.Cryptography.SHA256.HashData(
            System.Text.Encoding.UTF8.GetBytes(opportunityId.ToString() + "|" + tieBreakSeed));
        return BitConverter.ToInt32(bytes, 0);
    }

    // Bundesagentur's search API doesn't reliably populate externeURL —
    // confirmed live 2026-09-29 against real data: 0 of 54 synced Approved
    // Ausbildung rows had a SourceUrl, despite OpportunitySyncService
    // correctly mapping it when the API does provide one. Rather than leave
    // every synced listing without a link, fall back to Bundesagentur's own
    // public job-detail page, which resolves from the SourceRef
    // (referenznummer) every synced row already has — a real, confirmed URL
    // pattern (github.com/bundesAPI/jobsuche-api), not a guess.
    private static string? ResolveSourceUrl(Opportunity opportunity)
    {
        if (!string.IsNullOrWhiteSpace(opportunity.SourceUrl))
        {
            return opportunity.SourceUrl;
        }

        if (opportunity.Source == OpportunitySource.Bundesagentur && !string.IsNullOrWhiteSpace(opportunity.SourceRef))
        {
            return $"https://www.arbeitsagentur.de/jobsuche/jobdetail/{Uri.EscapeDataString(opportunity.SourceRef)}";
        }

        return null;
    }

    private static bool PassesHardFilters(User profile, Opportunity opportunity)
    {
        // Stale — recommending an opportunity whose deadline already passed
        // would be actively wrong, not just a weaker fit.
        if (opportunity.ApplicationDeadline is { } deadline
            && deadline < DateOnly.FromDateTime(DateTime.UtcNow))
        {
            return false;
        }

        // Occupation relevance — recommending an unrelated field undermines
        // trust, so this excludes rather than down-ranks. Prefers the
        // Level-3 verified value (set only once an admin approves an
        // education certificate whose field of study the AI could
        // confidently map to one of the 110 canonical categories) over the
        // Level-1 self-report when both exist — added 2026-09-11, closing a
        // real gap: every other hard/soft factor already preferred verified
        // data when present, but this one (the single most consequential
        // filter here) had no verified counterpart at all until now — see
        // User.VerifiedOccupationField's own comment.
        //
        // A listing with NO occupation field matches nobody (changed
        // 2026-12-06). Before, an untagged listing passed this filter for
        // every user: 27 of 54 live Ausbildung listings had no field (the
        // sync's keyword mapper missed them, and review had no way to tag
        // them), so every user — whatever field they picked — was shown
        // the same florist, insurance and chemistry places. Approving now
        // requires a field (OpportunitiesAdminEndpoints).
        //
        // Related fields pass too (§9, added 2026-12-06) — e.g. pediatric
        // nursing ↔ nursing — see RelatedOccupationFields. Not for
        // university programmes that need a prior degree (master's): those
        // usually require a closely related bachelor's, so only the exact
        // field matches.
        //
        // Fields the user would like to move into pass too (§10, added
        // 2026-12-06) — same rules as the background field, and never
        // overridden by a verified document (they're a wish, not a fact).
        if (ClassifyField(profile, opportunity) == FieldMatch.None)
        {
            return false;
        }

        // Education minimum — not closeable on any realistic timeline,
        // unlike the soft factors below. Prefers the Level-3 verified value
        // (set only once an admin approves an education certificate) over
        // the Level-1 self-report when both exist — see User.cs.
        var highestEducation = profile.VerifiedHighestEducation ?? profile.HighestEducation;
        if (opportunity.MinEducationLevel is { } minEducation
            && (highestEducation is not { } userEducation || userEducation < minEducation))
        {
            return false;
        }

        return true;
    }

    private static (int Score, List<MatchFactor> Factors) ScoreSoftFactors(User profile, Opportunity opportunity)
    {
        var score = 0;
        var factors = new List<MatchFactor>();

        // Occupation-field match boost (added 2026-11-01) — occupation field
        // was previously pure hard-filter (in PassesHardFilters above): it
        // could exclude an opportunity, but passing it had zero effect on
        // ranking. Found live: an opportunity with no occupation tag at all
        // passes the filter for every user and can permanently outrank a
        // real opportunity specifically tagged to whatever field the user
        // actually picked, because nothing in scoring ever rewarded the tag
        // actually matching — changing occupation field could look like it
        // did nothing. A small additive boost (not a large one — a big
        // swing would just override every other factor below) now rewards
        // an exact tag match instead, the same "boost, don't just filter"
        // pattern production recommender systems use for exact-attribute
        // matches (e.g. Google's media-recommendations boost/bury model).
        // Same verified-over-self-reported preference as PassesHardFilters.
        switch (ClassifyField(profile, opportunity))
        {
            case FieldMatch.Background:
                score += 2;
                factors.Add(new MatchFactor("Matches your chosen occupation field", true));
                break;
            case FieldMatch.Target:
                // Same boost: an Ausbildung or bachelor's is where a field
                // change starts, so wanting it counts as much as having it.
                score += 2;
                factors.Add(new MatchFactor("In a field you'd like to move into", true));
                break;
        }

        // Same verified-over-self-reported preference as the education
        // filter above — set only once an admin approves a language
        // certificate.
        var germanLevel = profile.VerifiedGermanLevel ?? profile.GermanLevel;
        var isGermanVerified = profile.VerifiedGermanLevel is not null;
        var englishLevel = profile.VerifiedEnglishLevel ?? profile.EnglishLevel;
        var isEnglishVerified = profile.VerifiedEnglishLevel is not null;

        if (opportunity.RequiredGermanLevel is { } requiredGerman)
        {
            var verifiedSuffix = isGermanVerified ? " — verified" : "";
            if (germanLevel is { } userGerman && userGerman >= requiredGerman)
            {
                score += 2;
                factors.Add(new MatchFactor($"Meets the required German level ({requiredGerman}){verifiedSuffix}", true));
            }
            else
            {
                score -= 1;
                factors.Add(new MatchFactor(
                    $"German level is below what's typically required ({requiredGerman}) — closeable with study{verifiedSuffix}", false));
            }
        }

        if (opportunity.RequiredEnglishLevel is { } requiredEnglish)
        {
            var verifiedSuffix = isEnglishVerified ? " — verified" : "";
            if (englishLevel is { } userEnglish && userEnglish >= requiredEnglish)
            {
                score += 2;
                factors.Add(new MatchFactor($"Meets the required English level ({requiredEnglish}){verifiedSuffix}", true));
            }
            else
            {
                score -= 1;
                factors.Add(new MatchFactor(
                    $"English level is below what's typically required ({requiredEnglish}) — closeable with study{verifiedSuffix}", false));
            }
        }

        if (opportunity.RequiresCertifiedLanguageProof)
        {
            // Additive with the self-report, not a replacement (added
            // 2026-09-11) — an approved LanguageCertificate document is
            // direct, unambiguous proof of exactly this, but a verified
            // "yes" should only ever add confidence, never make a
            // self-reported "yes" go away if a document somehow wasn't
            // (yet) uploaded for it.
            var hasCertificate = profile.LanguageCertificate
                is LanguageCertificateStatus.CertifiedGerman
                or LanguageCertificateStatus.CertifiedEnglish
                or LanguageCertificateStatus.CertifiedBoth
                || profile.VerifiedHasCertifiedLanguageProof;

            if (hasCertificate)
            {
                score += 1;
                factors.Add(new MatchFactor("Already holds a certified language exam result", true));
            }
            else
            {
                score -= 1;
                factors.Add(new MatchFactor("A certified language exam result will be needed before applying", false));
            }
        }

        // Overqualification adjustment (added 2026-09-11) — a real gap
        // identified in docs/engineering/studies/Matching-Algorithm-Study.md §6's own research: a
        // synthetic senior-professional profile (Bachelor's+, 5+ years'
        // experience) scored "Strong fit" for Ausbildung in testing, when
        // in reality someone that experienced would rarely want to restart
        // as an entry-level apprentice. That finding was specifically about
        // the separate Tier 1 verdict engine (assessment-verdict.ts,
        // pre-signup, no real opportunity involved); this closes the same
        // conceptual gap here, where it actually matters more — a real
        // "Strong fit" label on a real opportunity. A soft down-rank, not a
        // hard exclusion: Ausbildung isn't wrong for an overqualified
        // profile, just usually not their best fit, so the listing still
        // surfaces with an honest explanation rather than being hidden.
        // Same Verified-over-self-report preference as every other factor
        // here (education filter above, language levels below).
        if (opportunity.Path == OpportunityPath.Ausbildung)
        {
            var highestEducation = profile.VerifiedHighestEducation ?? profile.HighestEducation;
            var isHighlyEducated = highestEducation is { } education && education >= EducationLevel.Bachelors;
            var isExperienced = profile.WorkExperience is WorkExperience.TwoToFiveYears or WorkExperience.MoreThanFiveYears;

            if (isHighlyEducated && isExperienced)
            {
                score -= 3;
                factors.Add(new MatchFactor(
                    "Your education and work experience level typically fit University or direct employment better than an entry-level Ausbildung", false));
            }
        }

        if (opportunity.Path == OpportunityPath.Ausbildung && opportunity.MonthlyCompensationEur is { } compensation)
        {
            var tightFinances = profile.FinancialSituation
                is FinancialSituation.LessThan5000
                or FinancialSituation.Unsure;

            if (tightFinances && compensation >= 900)
            {
                score += 1;
                factors.Add(new MatchFactor($"Pays €{compensation}/month, which helps close the financial gap", true));
            }
        }
        else if (opportunity.Path == OpportunityPath.University && opportunity.TuitionFeeEur == 0)
        {
            score += 1;
            factors.Add(new MatchFactor("Tuition-free", true));
        }

        // Start timeline (added 2026-09-11) — a real gap: StartTimeline was
        // collected in the assessment and StartDate exists on Opportunity
        // (populated for many synced Ausbildung listings), but neither was
        // ever compared against the other anywhere in matching. Skipped
        // entirely when either side has nothing to compare (no StartDate on
        // this listing, or the user selected "still exploring" — genuinely
        // undecided, not a preference to score against). Deliberately
        // additive-only, no penalty for a mismatch: unlike the education/
        // language/overqualification factors above (real capability or
        // suitability gaps), a start date that doesn't line up with a
        // stated preference is a scheduling detail, not a fit problem —
        // penalizing it would unfairly tank an otherwise strong match over
        // something this soft. Same "approximate windows, not exact-day
        // math" precision as everywhere else timelines get compared in
        // this app.
        if (opportunity.StartDate is { } startDate && profile.StartTimeline is { } timeline
            && timeline != StartTimeline.StillExploring)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var matchesTimeline = timeline switch
            {
                // G9 (2026-12-10): a start date that has already passed never
                // "matches your preferred timeline" — the card flags it instead.
                StartTimeline.AsSoonAsPossible => startDate >= today && startDate <= today.AddMonths(6),
                StartTimeline.SixToTwelveMonths => startDate > today.AddMonths(5) && startDate <= today.AddMonths(13),
                StartTimeline.MoreThanAYear => startDate > today.AddMonths(12),
                _ => false,
            };

            if (matchesTimeline)
            {
                score += 1;
                factors.Add(new MatchFactor($"Starts {startDate:MMM yyyy}, matching your preferred timeline", true));
            }
        }

        // Region flexibility (added 2026-09-11, same session) — a third
        // real gap: RegionFlexibility was collected but never compared
        // against anything. Only the MajorCitiesOnly case has anything
        // meaningful to check — OpenToAnyRegion/NotSureYet mean every
        // location already fits that preference, so there's nothing a
        // per-opportunity factor could usefully say (same reasoning
        // StillExploring is skipped for StartTimeline above). Opportunity
        // has no structured region/city-tier field, only a free-text
        // Location, so this leans on a small curated city list
        // (MajorGermanCities.cs) rather than guessing.
        //
        // Deliberately additive-only, same reasoning as StartTimeline above
        // but doubly so here: MajorGermanCities is explicitly non-
        // exhaustive, so a "miss" could just as easily be an undetected
        // real major city as a genuine mismatch — penalizing on a signal
        // this unreliable would tank real good matches over a curated
        // list's own incompleteness, not the opportunity's actual fit.
        if (profile.RegionFlexibility == RegionFlexibility.MajorCitiesOnly
            && opportunity.Location is { } location
            && MajorGermanCities.All.Any(city => location.Contains(city, StringComparison.OrdinalIgnoreCase)))
        {
            score += 1;
            factors.Add(new MatchFactor($"Located in {location}, a major city — matches your location preference", true));
        }

        return (score, factors);
    }

    // §9/§10. University programmes that need a prior degree (master's)
    // only ever match the background field exactly: admission usually asks
    // for a closely related bachelor's, so neither a related field nor a
    // field the user wants to move into may open them.
    public static FieldMatch ClassifyField(User profile, Opportunity opportunity)
    {
        var listingField = opportunity.OccupationField;
        if (listingField is null)
        {
            return FieldMatch.None;
        }

        var background = profile.VerifiedOccupationField ?? profile.OccupationField;
        if (string.Equals(listingField, background, StringComparison.OrdinalIgnoreCase))
        {
            return FieldMatch.Background;
        }

        var needsPriorDegree = opportunity.Path == OpportunityPath.University
            && opportunity.MinEducationLevel is { } minLevel && minLevel >= EducationLevel.Bachelors;
        if (needsPriorDegree)
        {
            return FieldMatch.None;
        }

        var targets = profile.TargetOccupationFields ?? [];
        if (targets.Any(t => string.Equals(t, listingField, StringComparison.OrdinalIgnoreCase)))
        {
            return FieldMatch.Target;
        }

        if (RelatedOccupationFields.AreRelated(background, listingField)
            || targets.Any(t => RelatedOccupationFields.AreRelated(t, listingField)))
        {
            return FieldMatch.Related;
        }

        return FieldMatch.None;
    }

    private static string BucketLabel(int score) => score switch
    {
        >= 3 => "Strong fit",
        >= 0 => "Possible fit",
        _ => "Limited fit",
    };
}
