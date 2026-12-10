import type { InterviewFeedbackResponse, InterviewPracticeStatus } from '@/lib/contracts/interview-practice';

async function readError(response: Response, fallback: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return new Error(body?.message ?? fallback);
}

// null when signed out.
export async function fetchInterviewPracticeStatus(): Promise<InterviewPracticeStatus | null> {
  const response = await fetch('/api/interview-practice/status');
  if (response.status === 401) return null;
  if (!response.ok) throw await readError(response, 'Could not load interview practice.');
  return (await response.json()) as InterviewPracticeStatus;
}

export async function requestInterviewFeedback(questionId: string, answer: string): Promise<InterviewFeedbackResponse> {
  const response = await fetch('/api/interview-practice/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, answer }),
  });
  if (!response.ok) throw await readError(response, 'The feedback couldn’t be created. Please try again.');
  return (await response.json()) as InterviewFeedbackResponse;
}
