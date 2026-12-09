using Novira.Backend.Models;

namespace Novira.Backend.Services;

// G16 funding finder (2026-12-09). Every entry comes from a confirmed row of
// docs/research/Funding-Finder-Study.md (notes: docs/research/notes/Funding
// finder/). Unknown amounts, German levels and deadlines stay null and the
// page says "see the official page": nothing here is estimated. Review in
// June and December: move passed deadlines on to the next announced round
// (or leave the list empty), then update Checked.
//
// Not listed on purpose (see the study): the foundations tied to EU or
// BAföG status (lawyer question), Triple Win and Hand in Hand (no Egypt),
// GERSS/GERLS (no call since 2018), private company scholarships.

public enum FundingPath { Study, Research, Ausbildung }

public enum FundingLevel { Bachelor, Master, PhD, Ausbildung, SkilledWork }

// Can someone still living in Egypt apply?
public enum FundingFromAbroad { Yes, AfterArrival, PartnerUniversityOnly, Unclear }

public record FundingOption(
    string Id,
    string Name,
    string Provider,
    FundingPath Path,
    IReadOnlyList<FundingLevel> Levels,
    // Display text as the official page states it, or null when not confirmed.
    string? Amount,
    string WhoApplies,
    FundingFromAbroad FromAbroad,
    // German level the official page asks for, as text ("B2"), or null.
    string? German,
    int? MinWorkYears,
    // Occupation-field slugs the option is limited to; null = any field.
    // An option limited to a field with no slug (architecture, music) gets
    // an empty list, so it's listed but never offered as "may fit".
    IReadOnlyList<string>? Fields,
    // The option's own stated condition worth showing up front, or null.
    string? Condition,
    // Known upcoming deadlines; the page shows the first one not yet passed.
    IReadOnlyList<DateOnly> Deadlines,
    // Shown when there's no upcoming date (or next to it).
    string? DeadlineNote,
    string Url);

public static class FundingCatalog
{
    public const string Checked = "December 2026";

    private static readonly IReadOnlyList<DateOnly> None = [];

    private static string DaadEgypt(string id, int page = 1) =>
        $"https://www.daad-egypt.org/en/find-funding/scholarship-database/?type=a&q=&status=0&subject=0&onlydaad=0&detail_to_show=0&target=2&origin=2&pg={page}&tab=&intention=&detail_to_show={id}";

    private const string DaadEgyptDatabase = "https://www.daad-egypt.org/en/find-funding/scholarship-database/";
    private const string DaadPhdRound = "The Egypt round for 2027 closed on 31 August 2026. The next call isn't published yet.";

    private static readonly string[] DesignFields = ["graphic-media-design", "photography", "film-video-editing", "tailoring-fashion-design"];

    // THAMM Plus trades: electrical, automotive mechatronics, construction, metal (ZAV page).
    private static readonly string[] ThammFields =
    [
        "electrician", "electronics-technician", "mechatronics-technician", "automotive-mechatronics",
        "industrial-mechanic", "welding", "toolmaking-precision-mechanic", "bricklaying-masonry",
        "concrete-construction", "road-construction", "scaffolding", "roofing", "plastering-drywall",
    ];

    public static readonly IReadOnlyList<FundingOption> All =
    [
        // ---- Research (DAAD) ----
        new("daad-doctoral", "DAAD Research Grants: Doctoral Programmes in Germany", "DAAD", FundingPath.Research,
            [FundingLevel.PhD], "€1,400 a month, plus €460 a year for research costs, up to 4 years", "You",
            FundingFromAbroad.Yes, null, null, null, null, None, DaadPhdRound, DaadEgypt("57135739")),
        new("daad-research-grants", "DAAD Research Grants: one-year and short-term", "DAAD", FundingPath.Research,
            [FundingLevel.PhD], "€1,400 a month, 2 to 12 months", "You",
            FundingFromAbroad.Yes, null, null, null, null, None, DaadPhdRound, DaadEgypt("57742121")),
        new("daad-binational", "DAAD Bi-nationally Supervised Doctorates (cotutelle / sandwich)", "DAAD", FundingPath.Research,
            [FundingLevel.PhD], "€1,400 a month while in Germany, 7 to 24 months", "You",
            FundingFromAbroad.Yes, null, null, null, "For a doctorate supervised in Egypt and in Germany.", None, DaadPhdRound, DaadEgypt("57507783")),

        // ---- Study (DAAD) ----
        new("daad-epos", "DAAD EPOS: development-related postgraduate courses", "DAAD", FundingPath.Study,
            [FundingLevel.Master], "€992 a month, plus insurance and travel", "You, directly to up to 3 of the listed courses",
            FundingFromAbroad.Yes, null, 2, null, "Needs at least 2 years of work experience after your degree.", None,
            "Each course has its own deadline, mostly between August and October.",
            "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=50076777"),
        new("daad-architecture", "DAAD Study Scholarships: postgraduate studies in architecture", "DAAD", FundingPath.Study,
            [FundingLevel.Master], "€992 a month; tuition fees not covered", "You",
            FundingFromAbroad.Yes, null, null, [], "For architecture graduates.", None,
            "The 2026 round closed on 23 September 2026. The next call isn't published yet.", DaadEgypt("57135744", 2)),
        new("daad-arts-design-film", "DAAD Study Scholarships: fine art, design, visual communication and film", "DAAD", FundingPath.Study,
            [FundingLevel.Master], null, "You",
            FundingFromAbroad.Yes, null, null, DesignFields, null, None,
            "Closed for 2026. The next call isn't published yet.", DaadEgyptDatabase),
        new("daad-music-performing", "DAAD Study Scholarships: music and performing arts", "DAAD", FundingPath.Study,
            [FundingLevel.Master], null, "You",
            FundingFromAbroad.Yes, null, null, [], null, None,
            "Closed for 2026. The next call isn't published yet.", DaadEgyptDatabase),
        new("daad-summer-courses", "DAAD University Summer Courses in Germany", "DAAD", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master], "Course and accommodation paid, plus €475", "You",
            FundingFromAbroad.Yes, null, null, null, "A 4-week German language course, not a degree.",
            [new DateOnly(2027, 10, 30)], "Applications usually open on 1 September.", DaadEgypt("50035295")),
        new("daad-helmut-schmidt", "DAAD Helmut-Schmidt-Programme (public policy and good governance)", "DAAD", FundingPath.Study,
            [FundingLevel.Master], null, "You",
            FundingFromAbroad.Yes, null, null, null, "Master's courses in public policy, law, economics and related fields.", None, null,
            "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=50026397"),

        // ---- Study (foundations, Deutschlandstipendium) ----
        new("kas", "Konrad-Adenauer-Stiftung: international scholarships", "Konrad-Adenauer-Stiftung", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master, FundingLevel.PhD], "Up to €992 a month (€1,400 for a doctorate)", "You",
            FundingFromAbroad.Yes, "B2", null, null, "Master's applicants don't need to be enrolled yet.",
            [new DateOnly(2027, 7, 15)], null,
            "https://www.kas.de/en/web/begabtenfoerderung-und-kultur/international-talent-development"),
        new("fes", "Friedrich-Ebert-Stiftung: scholarships for international students", "Friedrich-Ebert-Stiftung", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master], "€992 a month", "You",
            FundingFromAbroad.Unclear, "B2", null, null, null, None, null,
            "https://www.fes.de/studienfoerderung/grundfoerderung-fuer-auslaender-innen"),
        new("boell", "Heinrich-Böll-Stiftung: scholarships for international students", "Heinrich-Böll-Stiftung", FundingPath.Study,
            [FundingLevel.Master, FundingLevel.PhD], null, "You",
            FundingFromAbroad.Yes, "B2", null, null, "For Master's degrees of at least 4 semesters, and doctorates.",
            [new DateOnly(2027, 3, 1), new DateOnly(2027, 9, 1)], null,
            "https://www.boell.de/de/faq-bewerbungsverfahren"),
        new("rls", "Rosa-Luxemburg-Stiftung: scholarships", "Rosa-Luxemburg-Stiftung", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master, FundingLevel.PhD], null, "You",
            FundingFromAbroad.Yes, "B2", null, null, null,
            [new DateOnly(2027, 10, 1)], null,
            "https://www.rosalux.de/stipendienbewerbung/faq-studierende"),
        new("avicenna-international", "Avicenna-Studienwerk: international scholarship programme", "Avicenna-Studienwerk", FundingPath.Study,
            [FundingLevel.Master, FundingLevel.PhD], "€844 a month (€1,275 for a doctorate)", "You",
            FundingFromAbroad.Yes, null, null, null, "The programme is for Muslim students (its own rule).", None, null,
            "https://www.avicenna-studienwerk.de/internationales-stipendienprogramm/"),
        new("hss-international", "Hanns-Seidel-Stiftung: international scholarship programme", "Hanns-Seidel-Stiftung", FundingPath.Study,
            [FundingLevel.Master, FundingLevel.PhD], null, "You, through the foundation's office in your home country",
            FundingFromAbroad.Yes, "B2", null, null, null, None, null,
            "https://www.hss.de/stipendium/wen-suchen-wir/"),
        new("naumann", "Friedrich-Naumann-Stiftung: scholarships for students from non-EU countries", "Friedrich-Naumann-Stiftung", FundingPath.Study,
            [FundingLevel.Master], null, "You",
            FundingFromAbroad.Unclear, null, null, null, null, None, null,
            "https://www.freiheit.org/scholarships-foreign-students-non-eu-countries-1"),
        new("deutschlandstipendium", "Deutschlandstipendium", "German government and private sponsors, through each university", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master], "€300 a month", "You, through your university",
            FundingFromAbroad.AfterArrival, null, null, null, "Open to students of all nationalities once admitted or enrolled. Not for doctorates.", None,
            "Each university sets its own deadline.",
            "https://www.deutschlandstipendium.de/deutschlandstipendium/de/studierende/haeufig-gestellte-fragen/haeufig-gestellte-fragen_node.html"),

        // ---- Study (EU and universities) ----
        new("erasmus-mundus", "Erasmus Mundus Joint Masters scholarships", "European Union, through each programme's universities", FundingPath.Study,
            [FundingLevel.Master], "€1,400 a month for the whole programme, covering travel, visa and living costs", "You, to the programme's university group",
            FundingFromAbroad.Yes, null, null, null, "Joint Master's programmes taught at several European universities.", None,
            "Each programme sets its own deadline, usually between October and January.",
            "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en"),
        new("erasmus-exchange", "Erasmus+ exchange semester (international credit mobility)", "European Union, through your Egyptian university", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master, FundingLevel.PhD], "e.g. €900 a month at Heidelberg University", "You, through your Egyptian university",
            FundingFromAbroad.PartnerUniversityOnly, null, null, null, "Only for students of an Egyptian university with a German partner; an exchange, not a full degree.", None, null,
            "https://www.uni-heidelberg.de/en/international-affairs/erasmus/partner-countries"),
        new("tum-waiver", "TUM tuition waiver scholarships for new Master's students", "Technical University of Munich", FundingPath.Study,
            [FundingLevel.Master], "TUM's tuition fee waived (merit or need based)", "You, with your TUM application",
            FundingFromAbroad.Yes, null, null, null, null,
            [new DateOnly(2027, 5, 31)], "For the winter intake: 1 January to 31 May.",
            "https://tum.de/en/studies/fees/tuition/scholarships-and-waivers"),
        new("stibet-completion", "Completion grants for international students (STIBET)", "Many universities, e.g. RWTH Aachen, TU Dresden, Universität Hamburg, LMU", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master, FundingLevel.PhD], "About €200 to €855 a month for a few months, depending on the university", "You, at your university",
            FundingFromAbroad.AfterArrival, null, null, null, "For enrolled students in the final phase of their degree.", None,
            "Each university sets its own deadline.",
            "https://www.uni-hamburg.de/en/internationales/studierende/incoming/studium-mit-abschluss/waehrend-des-studiums/finanzierung/examensstipendien.html"),
        new("tum-international", "TUM scholarship for international students", "Technical University of Munich", FundingPath.Study,
            [FundingLevel.Bachelor, FundingLevel.Master], "€500 to €1,800 a semester", "You, at TUM",
            FundingFromAbroad.AfterArrival, null, null, null, "For students already enrolled at TUM.", None, null,
            "https://www.tum.de/en/studies/fees-and-financial-aid/scholarships/tum-scholarships/scholarship-for-international-students-of-tum"),

        // ---- Ausbildung and work ----
        new("thamm-plus", "THAMM Plus", "GIZ and the Federal Employment Agency (ZAV), EU-funded", FundingPath.Ausbildung,
            [FundingLevel.Ausbildung, FundingLevel.SkilledWork], "Free German to B1 in Egypt, matching with employers, help with the visa", "You; selection in Egypt runs through the Egyptian Ministry of Foreign Affairs",
            FundingFromAbroad.Yes, null, null, ThammFields, "For electrical, automotive mechatronics, construction and metal trades.", None, null,
            "https://www.arbeitsagentur.de/vor-ort/zav/projects-programs/crafts-technology-construction/thamm-plus/technik"),
        new("bamf-azubi-german", "Free job-related German courses for trainees (BAMF)", "Federal Office for Migration and Refugees", FundingPath.Ausbildung,
            [FundingLevel.Ausbildung], "Free", "You, the trainee",
            FundingFromAbroad.Yes, null, null, null, "Once you have a signed training contract; there's a form for people still abroad.", None, null,
            "https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/AzubiBSK/azubi-bsk-node.html"),
        new("asa-flex", "AsA flex: free support during the Ausbildung", "Federal Employment Agency", FundingPath.Ausbildung,
            [FundingLevel.Ausbildung], "Free tutoring, exam preparation and support", "You or your training company, through the local employment agency",
            FundingFromAbroad.AfterArrival, null, null, null, "Ask the employment agency whether it applies to your residence permit.", None, null,
            "https://www.arbeitsagentur.de/vor-ort/datei/asaflex_ba242117.pdf"),
        new("recognition-grant", "Recognition grant (Anerkennungszuschuss)", "Federal research ministry", FundingPath.Ausbildung,
            [FundingLevel.SkilledWork], "€100 to €600 for recognition fees; more for extra training; income limits apply", "You",
            FundingFromAbroad.AfterArrival, null, null, null, "Only for people living in Germany; apply before the recognition application.", None, null,
            "https://www.anerkennung-in-deutschland.de/html/de/pro/anerkennungszuschuss.php"),
        new("bab", "Vocational training allowance (Berufsausbildungsbeihilfe, BAB)", "Federal Employment Agency", FundingPath.Ausbildung,
            [FundingLevel.Ausbildung], null, "You, the trainee",
            FundingFromAbroad.AfterArrival, null, null, null, "Whether it applies to your residence permit is decided by the employment agency: ask them.", None, null,
            "https://www.gesetze-im-internet.de/sgb_3/__60.html"),
    ];

    private static readonly Dictionary<string, FundingOption> ById = All.ToDictionary(o => o.Id);

    public static FundingOption? Find(string id) => ById.GetValueOrDefault(id);

    // A stored reminder on these would hint at the user's religion (special
    // category data, GDPR Art. 9), so they can't be reminded about at all.
    private static readonly HashSet<string> NoReminderIds = ["avicenna-international"];

    public static bool CanRemind(FundingOption option, DateOnly today) =>
        !NoReminderIds.Contains(option.Id) && NextDeadline(option, today) is not null;

    // First known deadline on or after today; null when none is announced.
    public static DateOnly? NextDeadline(FundingOption option, DateOnly today) =>
        option.Deadlines.Where(d => d >= today).Order().Cast<DateOnly?>().FirstOrDefault();
}
