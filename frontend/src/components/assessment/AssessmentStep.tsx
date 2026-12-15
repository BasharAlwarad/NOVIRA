'use client';

import { useLang } from '@/lib/i18n/lang-context';
import { WIZARD_MESSAGES } from '@/lib/i18n/messages/assessment';
import { OptionCard } from '@/components/assessment/OptionCard';
import { QuestionCard } from '@/components/assessment/QuestionCard';
import { QuestionTransition } from '@/components/assessment/QuestionTransition';
import { SearchableSelect } from '@/components/assessment/SearchableSelect';
import { FieldMultiPicker } from '@/components/assessment/FieldMultiPicker';
import type { AssessmentAnswerValue } from '@/types/assessment';

export interface AssessmentStepOption {
  label: string;
  value: string;
  description?: string;
  // Extra search words (the English name on Arabic pages).
  keywords?: string;
}

export interface AssessmentStepQuestion {
  id: string;
  answerId: string;
  prompt: string;
  description?: string;
  helpText?: string;
  kind: 'select' | 'textarea';
  options?: ReadonlyArray<AssessmentStepOption>;
  placeholder?: string;
  textareaRows?: number;
  searchable?: boolean;
  multiSelect?: boolean;
  exclusiveOptionValue?: string;
  maxSelections?: number;
  // Optional questions shown under the main one on the same step (added
  // 2026-12-06 for "fields you'd like to move into", study §10). Only
  // searchable multi-selects are supported here.
  followUps?: ReadonlyArray<AssessmentStepQuestion>;
}

interface AssessmentStepProps {
  stepIndex: number;
  totalSteps: number;
  question: AssessmentStepQuestion;
  answer: AssessmentAnswerValue;
  // All answers, for follow-up questions.
  answers?: Record<string, AssessmentAnswerValue>;
  onAnswerChange: (questionId: string, value: AssessmentAnswerValue) => void;
}

export function AssessmentStep({
  stepIndex,
  totalSteps,
  question,
  answer,
  answers = {},
  onAnswerChange,
}: AssessmentStepProps) {
  const isTextarea = question.kind === 'textarea';
  const m = WIZARD_MESSAGES[useLang()];

  return (
    <QuestionTransition transitionKey={`${question.id}-${stepIndex}`}>
      <QuestionCard
        eyebrow={m.question(stepIndex + 1, totalSteps)}
        title={question.prompt}
        description={question.description ?? question.helpText}
      >
        {isTextarea ? (
          <label className="block space-y-3">
            <span className="sr-only">{question.prompt}</span>
            <textarea
              value={typeof answer === 'string' ? answer : ''}
              onChange={(event) =>
                onAnswerChange(question.answerId, event.target.value)
              }
              placeholder={question.placeholder}
              rows={question.textareaRows ?? 5}
              className="min-h-40 w-full rounded-3xl border border-slate-200 bg-slate-50 px-5 py-4 text-base text-slate-900 shadow-sm shadow-slate-200/50 transition-all duration-200 placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
            />
          </label>
        ) : question.searchable ? (
          <SearchableSelect
            options={question.options ?? []}
            value={typeof answer === 'string' ? answer : null}
            onChange={(value) => onAnswerChange(question.answerId, value)}
            placeholder={question.placeholder}
            label={question.prompt}
          />
        ) : (
          <div
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
            role={question.multiSelect ? 'group' : 'radiogroup'}
            aria-label={question.prompt}
          >
            {question.options?.map((option) => {
              const selectedValues = Array.isArray(answer) ? answer : [];
              const selected = question.multiSelect
                ? selectedValues.includes(option.value)
                : answer === option.value;

              const handleClick = () => {
                if (question.multiSelect) {
                  const exclusiveValue = question.exclusiveOptionValue;
                  const isExclusiveOption = option.value === exclusiveValue;

                  let nextValues: string[];
                  if (isExclusiveOption) {
                    // Picking the "none of these" option clears every other
                    // selection; picking it again just clears the answer.
                    nextValues = selected ? [] : [option.value];
                  } else if (selected) {
                    nextValues = selectedValues.filter(
                      (value) => value !== option.value
                    );
                  } else {
                    // Picking any real option clears "none of these" if set.
                    nextValues = [
                      ...selectedValues.filter(
                        (value) => value !== exclusiveValue
                      ),
                      option.value,
                    ];
                  }

                  onAnswerChange(question.answerId, nextValues);
                  return;
                }

                onAnswerChange(question.answerId, option.value);
              };

              return (
                <OptionCard
                  key={option.value}
                  label={option.label}
                  description={option.description}
                  selected={selected}
                  aria-pressed={selected}
                  onClick={handleClick}
                />
              );
            })}
          </div>
        )}

        {question.followUps?.map((followUp) => {
          const followUpAnswer = answers[followUp.answerId];
          return (
            <div key={followUp.id} className="mt-8 border-t border-slate-100 pt-6">
              <h3 className="text-lg font-semibold text-slate-900">{followUp.prompt}</h3>
              {followUp.helpText && (
                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">{followUp.helpText}</p>
              )}
              <div className="mt-4">
                <FieldMultiPicker
                  options={followUp.options ?? []}
                  // The background field can't also be a field to move into.
                  value={(Array.isArray(followUpAnswer) ? followUpAnswer : []).filter((v) => v !== answer)}
                  onChange={(next) => onAnswerChange(followUp.answerId, next)}
                  max={followUp.maxSelections ?? 3}
                  label={followUp.prompt}
                  placeholder={followUp.placeholder}
                  exclude={typeof answer === 'string' ? [answer] : []}
                />
              </div>
            </div>
          );
        })}
      </QuestionCard>
    </QuestionTransition>
  );
}
