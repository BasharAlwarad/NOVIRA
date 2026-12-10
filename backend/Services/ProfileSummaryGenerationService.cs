using System.Text.Json;
using System.Text.Json.Serialization;
using Anthropic;
using Anthropic.Models.Messages;

namespace Novira.Backend.Services;

// [JsonPropertyName] required on every field — System.Text.Json's default
// deserialization is case-SENSITIVE, so without it a lowercase "summary"
// key from the model's structured JSON output silently deserializes to a
// null C# Summary property with no error at all (the exact same real bug
// already found and fixed once in CvDraftContent.cs — see that model's own
// comment). Confirmed live: a first real generation call without this
// attribute returned HTTP 200 with summary: null.
public record ProfileSummaryResult([property: JsonPropertyName("summary")] string Summary);

public record ProfileSummaryOutcome(ProfileSummaryResult? Result, string? Error);

// The self-service "AI summary" draft button on /account (built 2026-11-29)
// — distinct from CvGenerationService, which drafts a full CV/cover letter
// tailored to one specific target opportunity and is admin-triggered. This
// is simpler and opportunity-agnostic: a short, general "about me" CV
// summary paragraph from the account's own already-trusted data, directly
// self-triggered by the user. No conversation/revision support (unlike
// CvGenerationService) — this is a single draft the user then hand-edits,
// not an iterative admin-reviewed pipeline.
public class ProfileSummaryGenerationService : IProfileSummaryGenerator
{
    private readonly AnthropicClient _client;
    private readonly ILogger<ProfileSummaryGenerationService> _logger;

    // Same Sonnet 5 pricing constants/reasoning as CvGenerationService and
    // UniversityResearchService — this is a bounded drafting task from data
    // we already have, not open-ended reasoning, so it doesn't need
    // Opus-tier capability.
    private const decimal InputCostPerMillionUsd = 2.0m;
    private const decimal OutputCostPerMillionUsd = 10.0m;

    public ProfileSummaryGenerationService(IConfiguration configuration, ILogger<ProfileSummaryGenerationService> logger)
    {
        var apiKey = configuration["Anthropic:ApiKey"];
        _client = string.IsNullOrWhiteSpace(apiKey) ? new AnthropicClient() : new AnthropicClient { ApiKey = apiKey };
        _logger = logger;
    }

    public async Task<ProfileSummaryOutcome> GenerateAsync(string promptText, CancellationToken cancellationToken = default)
    {
        var parameters = new MessageCreateParams
        {
            Model = "claude-sonnet-5",
            MaxTokens = 1000,
            OutputConfig = new OutputConfig
            {
                Format = new JsonOutputFormat { Schema = BuildSchema() },
                Effort = Effort.Medium,
            },
            Messages = new List<MessageParam>
            {
                new()
                {
                    Role = Role.User,
                    Content = new List<ContentBlockParam> { new TextBlockParam { Text = promptText } },
                },
            },
        };

        long inputTokens;
        long outputTokens;
        string? stopReason;
        TextBlock? textBlock;
        try
        {
            var response = await _client.Messages.Create(parameters, cancellationToken: cancellationToken);
            inputTokens = response.Usage.InputTokens;
            outputTokens = response.Usage.OutputTokens;
            stopReason = response.StopReason!;
            textBlock = response.Content.Select(b => b.Value).OfType<TextBlock>().FirstOrDefault();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Profile summary generation API call failed.");
            return new ProfileSummaryOutcome(null, "The generation call failed — try again.");
        }

        var estimatedCostUsd = (inputTokens / 1_000_000m * InputCostPerMillionUsd)
            + (outputTokens / 1_000_000m * OutputCostPerMillionUsd);
        _logger.LogInformation(
            "Profile summary generation: {InputTokens} input tokens, {OutputTokens} output tokens, ~${EstimatedCostUsd} estimated.",
            inputTokens, outputTokens, estimatedCostUsd);

        if (stopReason == "refusal")
        {
            _logger.LogWarning("Profile summary generation declined by safety classifiers.");
            return new ProfileSummaryOutcome(null, "The model declined to generate this — try updating your profile and generating again.");
        }

        if (textBlock is null)
        {
            return new ProfileSummaryOutcome(null, "The response contained no usable content.");
        }

        ProfileSummaryResult? result;
        try
        {
            result = JsonSerializer.Deserialize<ProfileSummaryResult>(textBlock.Text);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "Failed to parse profile summary generation JSON.");
            return new ProfileSummaryOutcome(null, "Failed to parse the generated content.");
        }

        return new ProfileSummaryOutcome(result, null);
    }

    private static Dictionary<string, JsonElement> BuildSchema() => new()
    {
        ["type"] = JsonSerializer.SerializeToElement("object"),
        ["properties"] = JsonSerializer.SerializeToElement(new
        {
            summary = new
            {
                type = "string",
                description = "2-4 sentences, first-person-implied CV summary style (e.g. 'Motivated nursing graduate with...'), not written in third person or as a cover letter.",
            },
        }),
        ["required"] = JsonSerializer.SerializeToElement(new[] { "summary" }),
        ["additionalProperties"] = JsonSerializer.SerializeToElement(false),
    };
}
