using System.Text.Json;
using System.Text.Json.Serialization;

namespace Novira.Backend.Services;

public record JobsucheSearchResponse([property: JsonPropertyName("ergebnisliste")] List<JobsucheListing>? Ergebnisliste);

public record JobsucheListing(
    [property: JsonPropertyName("referenznummer")] string? Referenznummer,
    [property: JsonPropertyName("stellenangebotsTitel")] string? StellenangebotsTitel,
    [property: JsonPropertyName("firma")] string? Firma,
    [property: JsonPropertyName("hauptberuf")] string? Hauptberuf,
    [property: JsonPropertyName("eintrittszeitraum")] JobsucheZeitraum? Eintrittszeitraum,
    [property: JsonPropertyName("stellenlokationen")] List<JobsucheLokation>? Stellenlokationen,
    [property: JsonPropertyName("externeURL")] string? ExterneUrl,
    // "AUSBILDUNG" or "DUALES_STUDIUM" (a bachelor's combined with company
    // training) — both come back for angebotsart=4. Added 2026-12-06.
    [property: JsonPropertyName("ausbildungsart")] string? Ausbildungsart = null);

// The few jobdetails fields we use (pc/v4/jobdetails/{base64 refnr}).
public record JobsucheDetails(
    [property: JsonPropertyName("referenznummer")] string? Referenznummer,
    [property: JsonPropertyName("ausbildungsart")] string? Ausbildungsart);

public enum JobDetailsStatus { Live, NotFound, Error }

public record JobDetailsResult(JobDetailsStatus Status, JobsucheDetails? Details);

public record JobsucheZeitraum([property: JsonPropertyName("von")] string? Von);

public record JobsucheLokation([property: JsonPropertyName("adresse")] JobsucheAdresse? Adresse);

public record JobsucheAdresse([property: JsonPropertyName("ort")] string? Ort);

/// <summary>
/// Thin wrapper around the Bundesagentur für Arbeit "Jobsuche" API —
/// unofficial/community-documented (bundesAPI/jobsuche-api on GitHub), not a
/// published government API. Verified live 2026-08-09: the search endpoint
/// is v6 (`pc/v6/jobs`), NOT v4 as several secondary sources (including
/// earlier research this session) claimed — v4 search now returns 403.
/// v4 still works for the jobdetails endpoint, if that's ever added.
/// No formal ToS/rate limit stated; treat as prototype-grade per
/// CLAUDE.md/Plan.md §8 — revisit before depending on it at real scale.
/// </summary>
public class BundesagenturJobsucheClient(HttpClient httpClient)
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    // angebotsart=4 = Ausbildung/duales Studium (confirmed live, returns
    // stellenangebotsart: "AUSBILDUNG"). Nationwide search (no "wo" param)
    // confirmed working — the API just returns its largest, most recent page.
    // searchTerm is the API's "was" (job title) filter, added 2026-12-07 for
    // the per-field sync: confirmed live that e.g. "Industriemechaniker"
    // returns only Industriemechaniker/in listings (3,555 nationwide).
    public async Task<List<JobsucheListing>> SearchAusbildungAsync(
        int size = 25,
        string? searchTerm = null,
        CancellationToken cancellationToken = default)
    {
        var was = string.IsNullOrWhiteSpace(searchTerm) ? "" : $"&was={Uri.EscapeDataString(searchTerm)}";
        var response = await httpClient.GetAsync(
            $"jobboerse/jobsuche-service/pc/v6/jobs?angebotsart=4&page=1&size={size}{was}",
            cancellationToken);

        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        var parsed = JsonSerializer.Deserialize<JobsucheSearchResponse>(body, JsonOptions);

        return parsed?.Ergebnisliste ?? [];
    }

    // One listing by its reference number (added 2026-12-06, replacing the
    // employer-name search the stale check used — that search only looks at
    // the first page of an employer's postings, so for a large employer it
    // couldn't tell "gone" from "not on page one"). Confirmed live: 200 for
    // a live listing, 404 with code STELLENANGEBOT_NICHT_GEFUNDEN once it's
    // gone. Anything else (timeout, 5xx, other 4xx) is an Error, never
    // treated as gone.
    public async Task<JobDetailsResult> GetJobDetailsAsync(
        string referenznummer,
        CancellationToken cancellationToken = default)
    {
        var id = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(referenznummer));
        try
        {
            using var response = await httpClient.GetAsync(
                $"jobboerse/jobsuche-service/pc/v4/jobdetails/{Uri.EscapeDataString(id)}", cancellationToken);
            var body = await response.Content.ReadAsStringAsync(cancellationToken);

            if (response.IsSuccessStatusCode)
            {
                return new(JobDetailsStatus.Live, JsonSerializer.Deserialize<JobsucheDetails>(body, JsonOptions));
            }

            return response.StatusCode == System.Net.HttpStatusCode.NotFound
                && body.Contains("STELLENANGEBOT_NICHT_GEFUNDEN", StringComparison.Ordinal)
                ? new(JobDetailsStatus.NotFound, null)
                : new(JobDetailsStatus.Error, null);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            return new(JobDetailsStatus.Error, null);
        }
    }
}
