import { describe, expect, it } from 'vitest';
import { validateStep } from '@/lib/assessment-validation';
import { assessmentAnswersFromProfileSnapshot, buildProfileSnapshot } from '@/lib/profile-snapshot';
import { makeAnswers } from '@/lib/test-answers';
import {
  AssessmentStepId,
  OccupationField,
  createDefaultAssessmentState,
} from '@/types/assessment';

// "Fields you'd like to move into" (docs/engineering/studies/Matching-Algorithm-Study.md §10).
function stateWith(targets: OccupationField[]) {
  const state = createDefaultAssessmentState();
  state.answers = makeAnswers({ targetOccupationFields: targets });
  return state;
}

describe('fields to move into', () => {
  it('is optional', () => {
    expect(validateStep(stateWith([]), AssessmentStepId.OccupationField).valid).toBe(true);
  });

  it('allows up to 3 and no more', () => {
    const three = [OccupationField.Nursing, OccupationField.Banking, OccupationField.Welding];
    expect(validateStep(stateWith(three), AssessmentStepId.OccupationField).valid).toBe(true);
    expect(
      validateStep(stateWith([...three, OccupationField.Baking]), AssessmentStepId.OccupationField).valid
    ).toBe(false);
  });

  it('does not offer "Other"', () => {
    const state = stateWith([OccupationField.Other]);
    expect(validateStep(state, AssessmentStepId.OccupationField).valid).toBe(false);
  });

  it('survives the profile round trip', () => {
    const answers = makeAnswers({ targetOccupationFields: [OccupationField.Nursing] });
    const snapshot = buildProfileSnapshot(answers);
    expect(snapshot.targetOccupationFields).toEqual(['nursing']);
    expect(assessmentAnswersFromProfileSnapshot(snapshot).targetOccupationFields).toEqual(['nursing']);
  });

  it('defaults to an empty list for an older saved profile', () => {
    const snapshot = buildProfileSnapshot(makeAnswers());
    delete snapshot.targetOccupationFields;
    expect(assessmentAnswersFromProfileSnapshot(snapshot).targetOccupationFields).toEqual([]);
  });
});
