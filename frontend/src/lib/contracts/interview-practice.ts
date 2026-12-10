// Mirrors backend/Endpoints/InterviewPracticeEndpoints.cs (G15).
export interface InterviewPracticeStatus {
  allowed: boolean;
  reason: string | null;
  usedToday: number;
  dailyLimit: number;
}

export interface InterviewCorrection {
  original: string;
  corrected: string;
  why: string;
}

export interface InterviewFeedback {
  onTopic: boolean;
  strengths: string[];
  toAdd: string[];
  corrections: InterviewCorrection[];
  improvedAnswer: string;
}

export interface InterviewFeedbackResponse {
  feedback: InterviewFeedback;
  usedToday: number;
  dailyLimit: number;
}

// Must match InterviewPromptBuilder.MaxAnswerLength.
export const MAX_ANSWER_LENGTH = 1500;
