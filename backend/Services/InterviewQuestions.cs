namespace Novira.Backend.Services;

public record InterviewQuestion(string Id, string German, string English);

// G15: the questions users can practise. Must match INTERVIEW_QUESTIONS in
// frontend/src/lib/interview-guide.ts (InterviewPracticeTests checks this);
// the wording comes from the IHK (docs/research/Interview-Guide-Study.md §1).
public static class InterviewQuestions
{
    public static readonly IReadOnlyList<InterviewQuestion> All =
    [
        new("about-you", "Erzählen Sie doch einmal etwas über sich.", "Tell us a little about yourself."),
        new("why-occupation", "Warum haben Sie sich für diesen Beruf entschieden?", "Why did you choose this occupation?"),
        new("why-company", "Warum möchten Sie die Ausbildung bei uns machen?", "Why do you want to do your training with us?"),
        new("strengths", "Was sind Ihre Stärken?", "What are your strengths?"),
        new("school", "Was macht Ihnen in der Schule besonders Spaß?", "What do you particularly enjoy at school?"),
        new("experience", "Welche Erfahrungen haben Sie bereits gesammelt?", "What experience have you gained so far?"),
    ];

    public static InterviewQuestion? Find(string? id) => All.FirstOrDefault(q => q.Id == id);
}
