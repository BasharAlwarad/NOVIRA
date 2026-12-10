import { describe, expect, it } from 'vitest';
import { INTERVIEW_PHASES, INTERVIEW_QUESTIONS, NOT_ALLOWED_QUESTIONS, SOURCES, VIDEO_CHECKLIST } from './interview-guide';

describe('interview guide data', () => {
  it('every source is an https link', () => {
    for (const s of Object.values(SOURCES)) expect(s.url).toMatch(/^https:\/\//);
  });

  it('every question has German and English and a unique id', () => {
    const ids = new Set(INTERVIEW_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(INTERVIEW_QUESTIONS.length);
    for (const q of INTERVIEW_QUESTIONS) {
      expect(q.german.length).toBeGreaterThan(5);
      expect(q.english.length).toBeGreaterThan(5);
      expect(q.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  it('has the five BA phases, the video checklist and the ADS examples', () => {
    expect(INTERVIEW_PHASES).toHaveLength(5);
    expect(VIDEO_CHECKLIST.length).toBeGreaterThan(3);
    expect(NOT_ALLOWED_QUESTIONS.map((q) => q.german)).toContain('Sind Sie Muslima?');
  });

  it('never promises an outcome', () => {
    const text = JSON.stringify({ INTERVIEW_PHASES, INTERVIEW_QUESTIONS, VIDEO_CHECKLIST }).toLowerCase();
    expect(text).not.toMatch(/guarantee|you will get|you qualify|your chances/);
  });
});
