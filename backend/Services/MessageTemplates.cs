using System.Globalization;
using Novira.Backend.Models;

namespace Novira.Backend.Services;

public record MessageText(string Subject, string Body);

// G6 (2026-12-21): the short email sent alongside an important in-app
// message. Deliberately without details (no match titles, amounts or CV
// names): the full message stays in the app, less personal data goes to the
// email provider, and a plain email is harder for scammers to imitate.
public record EmailText(string Subject, string Line, string ButtonLabel, string Path);

// Every automated in-app message's wording, in one place (2026-12-03 —
// docs/engineering/studies/Automated-Messages-Study.md §4, Phase 1). Before this, each message's
// text was written inline at its own call site across 7 files; keeping
// them here makes the copy reviewable and legal-checkable in one pass
// (novira-legal-check: "help you apply", never promised outcomes, no
// visa/residence advice) and translatable in one place once the Arabic
// localisation pass happens.
//
// Two rules every template here follows (study §3):
// - Never say "reply here" to someone below Tier 2 — Free/Bronze can't
//   send messages back (MessagesEndpoints.cs's POST /). Templates that can
//   reach any tier take a canReply flag.
// - Messages are plain text (the frontend renders them as-is, no links),
//   so "next steps" name the place in the app rather than linking to it.
//
// The IDs in comments (A1, B1, …) refer to the study's catalogue (§5).
public static class MessageTemplates
{
    private static string FormatDate(DateTime date) =>
        date.ToString("d MMM yyyy", CultureInfo.InvariantCulture);

    private static string MatchLine(int? matchCount) => matchCount switch
    {
        null => "Complete your profile (the Profile tab on your account) to see which opportunities fit you — every one of them will be unlocked.",
        0 => "You don't have any matches yet — as new opportunities are added for your profile, they'll all be unlocked for you.",
        1 => "Your 1 match is now fully unlocked.",
        _ => $"All {matchCount} of your matches are now unlocked.",
    };

    // ---- G6. Notification emails (EmailNotifier.cs) ------------------------
    // Facts only, no upgrade pitch: the weekly digest is the one recurring
    // email, and German law (UWG §7) treats promotion by email strictly.

    public static EmailText EmailAccessEndingSoon() => new(
        "Your NOVIRA plan ends soon",
        "Your plan ends in a few days. Sign in to see the date and what stays on your account.",
        "Open my plan", "/account");

    public static EmailText EmailAccessEnded() => new(
        "Your NOVIRA plan has ended",
        "Your plan has ended. Nothing on your account was deleted. Sign in to see the details.",
        "Open my plan", "/account");

    public static EmailText EmailPaymentProblem() => new(
        "About your NOVIRA payment",
        "There's a message about your payment in your NOVIRA account. Please sign in to read it.",
        "Read the message", "/account/messages");

    public static EmailText EmailCvDelivered() => new(
        "Your document from NOVIRA is ready",
        "A document you asked for is ready. Sign in to download it from your messages.",
        "Open my messages", "/account/messages");

    public static EmailText EmailWeeklyDigest(int newMatchCount) => new(
        newMatchCount == 1 ? "1 new match on NOVIRA this week" : $"{newMatchCount} new matches on NOVIRA this week",
        newMatchCount == 1
            ? "1 new opportunity that fits your profile was added this week."
            : $"{newMatchCount} new opportunities that fit your profile were added this week.",
        "See my matches", "/matches");

    // ---- A. Account -------------------------------------------------------

    // A1 — first successful sign-in (AuthEndpoints.cs).
    public static MessageText Welcome(bool canReply) => new(
        "Welcome to NOVIRA 👋",
        "Your account is ready. Here's how to get the most out of it:\n\n" +
        "• Complete your profile, so your matches are as accurate as possible.\n" +
        "• Upload your documents (passport, certificates, language certificates) to get them verified.\n" +
        "• Check My matches for opportunities that fit you." +
        (canReply ? "\n\nQuestions? Reply here anytime." : ""));

    // A2 — deletion cancelled during the 7-day window.
    public static MessageText DeletionCancelled() => new(
        "Your account is safe",
        "You cancelled your account deletion — nothing was removed, and everything works exactly as before.");

    // ---- B/C. Bronze & Silver purchases ------------------------------------

    // B1/B2 — Bronze bought, first time or after it lapsed.
    public static MessageText BronzeWelcome(int? matchCount, DateTime accessUntil, bool isReturning) => new(
        isReturning ? "Welcome back — your matches are unlocked again" : "Welcome to Bronze — all your matches are unlocked",
        (isReturning ? "Welcome back! " : "") +
        "Your payment is confirmed.\n\n" +
        $"{MatchLine(matchCount)} You can see every opportunity's full details, and how your profile compares against each one's real requirements.\n\n" +
        $"Your access runs until {FormatDate(accessUntil)}. It doesn't renew automatically — we'll remind you before it ends.\n\n" +
        "Next: open My matches from the top menu.");

    // C1/C2/C3 — Silver bought from Free, as an upgrade from Bronze, or
    // again after it lapsed. Silver users can always reply, so this one
    // says so (it's one of the things they just paid for).
    public static MessageText SilverWelcome(int? matchCount, DateTime accessUntil, int? bronzeCreditEur, bool isReturning)
    {
        var subject = isReturning
            ? "Welcome back to Silver"
            : bronzeCreditEur is not null ? "You're now on Silver" : "Welcome to Silver";

        var opening = (isReturning ? "Welcome back! " : "") + "Your payment is confirmed." +
            (bronzeCreditEur is { } credit ? $" Your €{credit} Bronze payment was credited, so you only paid the difference." : "");

        var matches = bronzeCreditEur is not null
            ? "• Your matches stay fully unlocked, as before."
            : $"• {MatchLine(matchCount)} You can see every opportunity's full details and how you compare against its requirements.";

        return new MessageText(
            subject,
            $"{opening}\n\n" +
            "Here's what you now have:\n" +
            $"{matches}\n" +
            "• A CV and cover letter for any match — press \"Request a CV\" on a match and we'll prepare them for that application.\n" +
            "• Direct messaging with our team — you can now reply to us right here.\n\n" +
            $"Your access runs until {FormatDate(accessUntil)}. It doesn't renew automatically — we'll remind you before it ends.\n\n" +
            "Next: fill in your CV details once (the Profile tab on your account), so every CV we prepare starts from them.");
    }

    // ---- D. Gold (Tier 3) ---------------------------------------------------

    // D1
    public static MessageText Tier3Requested() => new(
        "We've received your Tier 3 request",
        "Thanks for your interest in full-service help. We'll reach out here to schedule a real conversation before anything else happens — no payment or commitment yet.");

    // D2
    public static MessageText Tier3AgreementReady(int monthlyAmountEur) => new(
        "Your Tier 3 agreement is ready",
        $"We've sent over the full-service agreement for your Tier 3 case — the first month's fee is €{monthlyAmountEur}. Review and sign it on your account page whenever you're ready.");

    private static string PathPhrase(DesiredPath? path) => path switch
    {
        DesiredPath.University => "university program",
        DesiredPath.Ausbildung => "Ausbildung position",
        _ => "opportunity",
    };

    // D3 — first monthly payment (improved 2026-12-03: what happens now,
    // and when the next fee is due).
    public static MessageText Tier3Started(DesiredPath? path, DateTime nextFeeDue) => new(
        "Welcome to Gold — we're starting on your case",
        "Your agreement is signed and your first month is paid — your case is now active.\n\n" +
        $"What happens now: we start looking for the right {PathPhrase(path)} for you, and we'll message you here at every step.\n\n" +
        "What you can do: make sure your documents are uploaded (the Documents tab on your account) — they're what we work from.\n\n" +
        $"Your next monthly fee (€{Tier3PricingCalculator.FullGoldMonthlyEur}) is due on {FormatDate(nextFeeDue)}.");

    // D4 — monthly renewal (improved: adds the next due date).
    public static MessageText Tier3MonthlyFeeReceived(DateTime nextFeeDue) => new(
        "Tier 3 monthly fee received",
        "Thanks — this month's Document & Profile Support Fee is confirmed. Your case continues as before.\n\n" +
        $"Your next monthly fee is due on {FormatDate(nextFeeDue)}.");

    // D6 — Stripe charged, verify-session couldn't record it.
    public static MessageText PaymentUnrecorded() => new(
        "We received your payment — we're sorting it out",
        "Your payment went through, but we couldn't match it to your account automatically. " +
        "We've been notified and will either activate your access or refund you in full — " +
        "there's nothing you need to do, and please don't pay again.");

    // ---- F. Documents -------------------------------------------------------

    // F2
    public static MessageText DocumentApproved(string documentName) => new(
        "Your document was approved",
        $"Document: {documentName}\n\n" +
        "Good news — we've reviewed this document and approved it. The details it confirms now count as " +
        "verified on your profile and are used for your matches.");

    // F3 — Denied / FlaggedRed.
    public static MessageText DocumentDecision(string documentName, DocumentReviewStatus status, string? note)
    {
        var subject = status == DocumentReviewStatus.FlaggedRed
            ? "We need more information about a document you submitted"
            : "Your document needs another look";
        var intro = status == DocumentReviewStatus.FlaggedRed
            ? "One of the documents you submitted couldn't be verified and has been flagged for manual review. Please get in touch so we can resolve it together."
            : "We reviewed the document you submitted and it doesn't currently meet what we need. Please see the note below, then go to your account and use \"Upload a corrected version\" on this document to send us a fixed one.";

        var body = $"Document: {documentName}\n\n{intro}";
        if (!string.IsNullOrWhiteSpace(note))
        {
            body += $"\n\nNote from our team:\n{note}";
        }

        return new MessageText(subject, body);
    }

    // F4
    public static MessageText UploadsUnblocked() => new(
        "You can upload documents again",
        "On review, the issue with your document has been cleared. You're welcome to upload documents again.");

    // F5 — one-time milestone: identity (passport) and education both
    // confirmed from approved documents.
    public static MessageText ProfileVerified() => new(
        "Your profile is now verified",
        "Your identity and your education are now both confirmed from your approved documents. " +
        "A verified profile is what we use for CVs and applications, and it makes your matches more accurate.");

    // ---- G. CVs -------------------------------------------------------------

    // G1 — CV details submitted for review (Tier 2+ only, so replying is fine).
    public static MessageText IntakeSubmitted() => new(
        "We've got your CV details",
        "Thanks — we'll review your CV details and get back to you here. You can keep editing them in the meantime.");

    // G2
    public static MessageText CvRequestReceived(string opportunityTitle, string opportunityProvider) => new(
        "CV request received",
        $"We've received your request for a CV/cover letter for \"{opportunityTitle}\" at {opportunityProvider}. We'll review your profile and be in touch.");

    // G3
    public static MessageText CvReady(string opportunityTitle, string opportunityProvider) => new(
        "Your CV is ready",
        $"Your CV for \"{opportunityTitle}\" at {opportunityProvider} is ready — download it below. Reply here if you'd like any changes.");

    public static MessageText CoverLetterReady(string opportunityTitle, string opportunityProvider) => new(
        "Your cover letter is ready",
        $"Your cover letter for \"{opportunityTitle}\" at {opportunityProvider} is ready — download it below.");

    // ---- H. Tier 3 case progress -------------------------------------------

    private static string TargetPhrase(string? title, string? provider) =>
        string.IsNullOrWhiteSpace(title)
            ? "the right opportunity"
            : string.IsNullOrWhiteSpace(provider) ? $"\"{title}\"" : $"\"{title}\" at {provider}";

    // H2
    public static MessageText Tier3ActiveSearch(DesiredPath? path, string? targetTitle, string? targetProvider) => new(
        "We're now searching for you",
        string.IsNullOrWhiteSpace(targetTitle)
            ? $"We've started actively looking for the right {PathPhrase(path)} for you. We'll message you here as soon as there's something concrete."
            : $"We've started actively working on {TargetPhrase(targetTitle, targetProvider)} for you. We'll message you here as soon as there's something concrete.");

    // H3 — docs/legal/Legal.md §3: this is the one place the authorization IS the
    // point, so saying it was submitted under it is accurate, not the
    // marketing-copy "apply on your behalf" the wording rule guards against.
    public static MessageText Tier3ApplicationSubmitted(string? targetTitle, string? targetProvider) => new(
        "Your application has been submitted",
        (string.IsNullOrWhiteSpace(targetTitle)
            ? "We've submitted your application, under your signed authorization. "
            : $"We've submitted your application for {TargetPhrase(targetTitle, targetProvider)}, under your signed authorization. ") +
        "The decision is theirs to make — we'll tell you here as soon as we hear anything.");

    // H4 — Secured, any path other than University (University instead
    // gets the success-fee request, H5). No visa/residence advice
    // (docs/legal/Legal.md) — refer out, same as every other tier.
    public static MessageText Tier3SecuredNoFee(DesiredPath? path, string? targetTitle, string? targetProvider) => new(
        "Congratulations — your place is secured!",
        $"Great news: your {PathPhrase(path)}" +
        (string.IsNullOrWhiteSpace(targetTitle) ? "" : $" ({TargetPhrase(targetTitle, targetProvider)})") +
        " is confirmed." +
        (path == DesiredPath.Ausbildung ? " There's no success fee for an Ausbildung." : "") +
        "\n\nWe'll message you here about anything still to do on our side. For any visa or residence-permit question, " +
        "we'll refer you to a licensed immigration lawyer — that's outside what we can advise on.");

    // H5
    public static MessageText Tier3UniversitySecured() => new(
        "Your opportunity is secured — one last step",
        $"Congratulations — your application succeeded. The final success fee (€{Tier3PricingCalculator.UniversitySuccessFeeEur}) is now due, as agreed in your signed agreement. Pay it on your account page whenever you're ready.");

    // H6
    public static MessageText Tier3Complete() => new(
        "Your Tier 3 case is complete",
        "Your success fee payment is confirmed — thank you for working with us. Congratulations again on securing your opportunity!");

    // H7 — set by the founder after refunding in Stripe (refunds stay a
    // manual, human-conversation process — no amount is tracked on the case).
    public static MessageText Tier3Refunded() => new(
        "Your refund has been processed",
        "We've processed your refund. It can take 5–10 business days to show up on your statement, depending on your bank.");

    // ---- E. Bronze/Silver access ending (ReminderService, daily job) -------
    // In-app only, by the founder's decision (2026-12-03): email stays
    // reserved for the few genuinely critical messages.

    private static string TierName(PurchaseTier tier) => tier == PurchaseTier.Tier2 ? "Silver" : "Bronze";

    private static string WhatChanges(PurchaseTier tier) =>
        "your matches go back to preview-only" +
        (tier == PurchaseTier.Tier2 ? ", and you'll no longer be able to request CVs or reply to messages" : "");

    private static string WhatStays(PurchaseTier tier) =>
        tier == PurchaseTier.Tier2 ? "your profile, documents and any CVs we've delivered" : "your profile and documents";

    private static string RenewLine(PurchaseTier tier) =>
        $"To keep going, renew for another month (€{TierPricing.GetExpectedAmountEur(tier)}) from the Plan tab on your account.";

    // E1 — up to 7 days before the end.
    public static MessageText AccessEndingSoon(PurchaseTier tier, DateTime endsAt) => new(
        $"Your {TierName(tier)} access ends on {FormatDate(endsAt)}",
        $"Your {TierName(tier)} access ends on {FormatDate(endsAt)}. After that, {WhatChanges(tier)}. " +
        $"Everything else — {WhatStays(tier)} — stays on your account either way.\n\n" +
        RenewLine(tier));

    // E2 — the last day.
    public static MessageText AccessLastDay(PurchaseTier tier) => new(
        $"Last day of your {TierName(tier)} access",
        $"Your {TierName(tier)} access ends within the next day. After that, {WhatChanges(tier)}.\n\n" +
        RenewLine(tier));

    // Early renewal (2026-12-04): the new month is stacked onto the end of
    // the current one, so the date here is the new, later end date.
    public static MessageText AccessRenewed(PurchaseTier tier, DateTime newEndsAt) => new(
        $"Your {TierName(tier)} access is renewed",
        $"Your payment is confirmed. Your {TierName(tier)} access now runs until {FormatDate(newEndsAt)} — " +
        "the new month starts when your current one ends, so you don't lose any days.\n\n" +
        "It doesn't renew automatically — we'll remind you before it ends.");

    // E3 — just ended.
    public static MessageText AccessEnded(PurchaseTier tier) => new(
        $"Your {TierName(tier)} access has ended",
        $"Your matches are back to preview-only. Nothing was deleted — {WhatStays(tier)} are all still here, " +
        "and renewing unlocks everything again straight away (the Plan tab on your account).");

    // ---- Nudges (ReminderService, Phase 3) -------------------------------
    // Capped: at most one per user per 7 days, none in a week with a payment.

    // A3 — signed in 3+ days ago, profile still empty. Sent once.
    public static MessageText ProfileReminder() => new(
        "Finish your profile to see your matches",
        "Your matches are based on your profile, and yours isn't filled in yet. It takes about 5 minutes — " +
        "start from Assessment in the top menu, and your matching opportunities will appear under My matches.");

    // I1 — weekly digest of newly approved opportunities that fit the
    // user's profile. Paid tiers see titles; Free sees the count only,
    // matching what /matches shows them (details are locked on Free).
    public static MessageText WeeklyNewMatches(IReadOnlyList<(string Title, string Provider)> newMatches, bool detailsUnlocked)
    {
        var count = newMatches.Count;
        var subject = count == 1 ? "1 new match for you this week" : $"{count} new matches for you this week";

        if (!detailsUnlocked)
        {
            return new(subject,
                $"{(count == 1 ? "A new opportunity that fits" : $"{count} new opportunities that fit")} your profile " +
                $"{(count == 1 ? "was added this week. You can see it" : "were added this week. You can see them")} under My matches — " +
                $"the full details unlock with Bronze (€{TierPricing.GetExpectedAmountEur(PurchaseTier.Tier1)}/month, the Plan tab on your account).");
        }

        const int shown = 3;
        var lines = string.Join("\n", newMatches.Take(shown).Select(m => $"• {m.Title} — {m.Provider}"));
        var more = count > shown ? $"\n…and {count - shown} more." : "";
        return new(subject,
            $"New opportunities that fit your profile were added this week:\n\n{lines}{more}\n\nSee the full details under My matches.");
    }

    // E4 — 14 days after Bronze/Silver ended, only if something real is new.
    public static MessageText WinBack(int newMatchCount) => new(
        "Your matches have changed since you left",
        $"{(newMatchCount == 1 ? "There's 1 new match" : $"There are {newMatchCount} new matches")} for your profile since your access ended. " +
        "You can see them under My matches, and renewing (the Plan tab on your account) unlocks the full details again.");

    // D5 — Gold monthly fee overdue. Never threatens to stop the case:
    // the founder decides that in conversation, not an automated message.
    public static MessageText Tier3FeeOverdue(DateTime dueSince) => new(
        "Your monthly payment is overdue",
        $"We're continuing your case as normal. Your monthly fee (€{Tier3PricingCalculator.FullGoldMonthlyEur}) was due on {FormatDate(dueSince)} " +
        "and hasn't come through yet — you can pay it from the Plan tab on your account.");

    // ---- Match follow-ups (docs/engineering/studies/Match-Activity-Study.md §4, step 3) ----
    // Each names up to 3 of the user's own matches (titles they've already
    // seen, so nothing locked is revealed) and asks them to update the
    // status themselves — never sets one on their behalf, and never implies
    // NOVIRA knows the outcome.

    private static string MatchList(IReadOnlyList<(string Title, string Provider)> matches) =>
        string.Join("\n", matches.Select(m => $"• {m.Title} — {m.Provider}"));

    // 14 days after "Applied" with no update since.
    public static MessageText MatchAnyNews(IReadOnlyList<(string Title, string Provider)> matches) => matches.Count == 1
        ? new($"Any news from {matches[0].Provider}?",
            $"It's been two weeks since you marked {matches[0].Title} at {matches[0].Provider} as applied. " +
            "If you've heard back, you can update it under My matches — an interview or test, a rejection, or an offer. " +
            "Keeping it up to date helps us show you what's working.")
        : new("Any news on your applications?",
            $"It's been two weeks since you marked these as applied:\n\n{MatchList(matches)}\n\n" +
            "If you've heard back on any of them, you can update them under My matches (Show: Applied — waiting). " +
            "Keeping them up to date helps us show you what's working.");

    // About 6 weeks after "Applied" with still no update. Suggests "No
    // response" but leaves it to the user — some answers do come late.
    public static MessageText MatchNoResponse(IReadOnlyList<(string Title, string Provider)> matches) => matches.Count == 1
        ? new($"Still no answer from {matches[0].Provider}?",
            $"You applied to {matches[0].Title} about six weeks ago. Many employers and universities in Germany never send a final answer, " +
            "so this happens a lot and doesn't say anything about you. If you still haven't heard, you can mark it \"No response\" " +
            "under My matches — or update it if you did hear back.")
        : new("Still no answer on some applications?",
            $"You applied to these about six weeks ago:\n\n{MatchList(matches)}\n\n" +
            "Many employers and universities in Germany never send a final answer, so this happens a lot and doesn't say anything about you. " +
            "If you still haven't heard, you can mark them \"No response\" under My matches — or update any you did hear back on.");

    // The user opened the official page a few days ago but set no status.
    public static MessageText MatchDidYouApply(IReadOnlyList<(string Title, string Provider)> matches) => matches.Count == 1
        ? new($"Did you apply to {matches[0].Title}?",
            $"You opened the official page for {matches[0].Title} at {matches[0].Provider} recently. If you applied, mark it as applied " +
            "under My matches so we can check in with you later — or choose \"Not interested\" if it wasn't right for you.")
        : new("Did you apply to any of these?",
            $"You opened the official pages for these recently:\n\n{MatchList(matches)}\n\n" +
            "If you applied, mark them as applied under My matches so we can check in with you later — " +
            "or choose \"Not interested\" for any that weren't right for you.");

    // A saved match's application deadline is within 7 days.
    public static MessageText MatchDeadline(IReadOnlyList<(string Title, string Provider, DateOnly Deadline)> matches) => matches.Count == 1
        ? new($"Deadline coming up: {matches[0].Title}",
            $"You saved {matches[0].Title} at {matches[0].Provider}. Applications close on " +
            $"{FormatDate(matches[0].Deadline.ToDateTime(TimeOnly.MinValue))}. If you're planning to apply, now's the time — " +
            "the official page is linked on the match under My matches.")
        : new("Deadlines coming up for your saved matches",
            "Applications close soon for matches you saved:\n\n" +
            string.Join("\n", matches.Select(m => $"• {m.Title} — {m.Provider}: closes {FormatDate(m.Deadline.ToDateTime(TimeOnly.MinValue))}")) +
            "\n\nIf you're planning to apply, now's the time — the official pages are linked under My matches.");

    // G16: the user asked to be reminded about this funding option.
    public static MessageText FundingDeadline(string optionName, DateOnly deadline) => new(
        $"Funding deadline coming up: {optionName}",
        $"You asked us to remind you about {optionName}. The next deadline we know of is " +
        $"{FormatDate(deadline.ToDateTime(TimeOnly.MinValue))}. Deadlines can change, so please check the official " +
        "page (linked under Funding) before you apply.");
}
