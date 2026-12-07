namespace Novira.Backend.Services;

// Groups of occupation fields close enough that a listing in one is worth
// showing to someone from another — docs/engineering/studies/Matching-Algorithm-Study.md §9
// (decided 2026-12-06). Hand-made and deliberately small: most of the 110
// fields have no neighbours. Checked against the official German
// classification of occupations (KldB 2010) and real training overlap, but
// not copied from it — KldB puts elderly care and nursing in different
// groups, while since 2020 they are one generalist training
// (Pflegefachfrau/-mann, Pflegeberufegesetz).
//
// Relation is symmetric within a group. A related match is always shown
// below every exact-field match, labelled, and never above "Possible fit"
// (MatchingService). University programmes that need a prior degree
// (master's) only ever match the exact field: their admission usually asks
// for a closely related bachelor's, and "related" could read as a promise.
public static class RelatedOccupationFields
{
    private static readonly string[][] Groups =
    [
        // Nursing — one generalist training since 2020.
        ["nursing", "elderly-care", "pediatric-nursing"],
        // Electrical trades.
        ["electrician", "electronics-technician", "mechatronics-technician"],
        // Metal and mechanics.
        ["industrial-mechanic", "toolmaking-precision-mechanic", "welding"],
        // IT.
        ["software-development", "data-cybersecurity", "it-support-networking", "digitalization-management"],
        // Hotel.
        ["hotel-management", "hotel-front-office", "housekeeping-management"],
        // Kitchen and service.
        ["culinary-arts", "restaurant-food-service"],
        // Office and commercial.
        ["office-administration", "industrial-clerk", "human-resources"],
        // Finance.
        ["accounting-finance", "banking", "insurance-finance", "tax-legal-administration"],
        // Engineering degree ↔ the closest trades (founder decision
        // 2026-12-07, MVP G1): many Egyptian engineering graduates take
        // the Ausbildung route. Written as pairs, not one group, so the
        // trades don't become related to each other through the degree
        // (industrial mechanic ↔ mechatronics was not decided).
        ["mechanical-engineering", "industrial-mechanic"],
        ["mechanical-engineering", "mechatronics-technician"],
        ["electrical-engineering", "electrician"],
        ["electrical-engineering", "electronics-technician"],
    ];

    private static readonly Dictionary<string, HashSet<string>> Neighbours = BuildNeighbours();

    private static Dictionary<string, HashSet<string>> BuildNeighbours()
    {
        var map = new Dictionary<string, HashSet<string>>(StringComparer.OrdinalIgnoreCase);
        foreach (var group in Groups)
        {
            foreach (var field in group)
            {
                if (!map.TryGetValue(field, out var set))
                {
                    set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    map[field] = set;
                }
                foreach (var other in group)
                {
                    if (!string.Equals(other, field, StringComparison.OrdinalIgnoreCase))
                    {
                        set.Add(other);
                    }
                }
            }
        }
        return map;
    }

    public static bool AreRelated(string? a, string? b) =>
        a is not null && b is not null && Neighbours.TryGetValue(a, out var set) && set.Contains(b);

    public static IEnumerable<string> All => Groups.SelectMany(g => g);
}
