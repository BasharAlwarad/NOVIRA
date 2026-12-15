'use client';

import { useRouter } from 'next/navigation';
import { track } from '@/lib/analytics';
import { useMemo, useState, useEffect } from 'react';
import { AssessmentHeader } from '@/components/assessment/AssessmentHeader';
import {
  AssessmentStep,
  type AssessmentStepOption,
  type AssessmentStepQuestion,
} from '@/components/assessment/AssessmentStep';
import { EstimatedTime } from '@/components/assessment/EstimatedTime';
import { NavigationButtons } from '@/components/assessment/NavigationButtons';
import { ProgressBar } from '@/components/assessment/ProgressBar';
import { StepIndicator } from '@/components/assessment/StepIndicator';
import { useAssessment } from '@/hooks/useAssessment';
import type { Lang } from '@/lib/i18n';
import { englishPath, localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import {
  WIZARD_MESSAGES,
  localizedQuestionDefinitions,
  localizedStepDefinitions,
} from '@/lib/i18n/messages/assessment';
import {
  type AssessmentQuestionDefinition,
  type AssessmentQuestionId,
  type AssessmentSnapshot,
} from '@/types/assessment';

interface AssessmentWizardProps {
  // May return a Promise — handleNext awaits it before navigating away, so
  // an async completion action (e.g. syncing to the backend) is guaranteed
  // to finish before redirectTo loads, closing a real race that would
  // otherwise exist (added alongside self-service profile editing,
  // 2026-08-30): without awaiting, the destination page could fetch fresh
  // data before the sync it depends on had actually landed.
  onComplete?: (assessment: AssessmentSnapshot) => void | Promise<void>;
  // Where completion navigates to — defaults to the normal funnel's result
  // page. Self-service profile editing (/assessment/edit, added
  // 2026-08-30) overrides this to '/account' instead, since an existing
  // signed-in user correcting an answer has no reason to see the
  // save-result/opportunity-count/signup funnel content again.
  redirectTo?: string;
  // Label on the final step's Next button — defaults to the normal
  // funnel's "See my result". Edit mode passes "Save changes" instead.
  finalStepLabel?: string;
}

function toStepQuestion(
  question: AssessmentQuestionDefinition<AssessmentQuestionId>
): AssessmentStepQuestion {
  return {
    id: question.id,
    answerId: question.id,
    prompt: question.prompt,
    helpText: question.helpText,
    kind: question.kind as AssessmentStepQuestion['kind'],
    options: question.options as ReadonlyArray<AssessmentStepOption> | undefined,
    placeholder: question.placeholder,
    searchable: question.searchable,
    multiSelect: question.multiSelect,
    maxSelections: question.maxSelections,
  };
}

// One main question per step; any further questions on the same step are
// optional follow-ups shown under it (study §10).
// One entry per step, in the page's language (§1.7: the text comes from
// lib/i18n/messages/assessment.ts on Arabic pages; ids and values never change).
function buildWizardQuestions(lang: Lang): ReadonlyArray<AssessmentStepQuestion> {
  const questionDefinitions = localizedQuestionDefinitions(lang);
  return localizedStepDefinitions(lang).map((step) => {
    const stepQuestions = questionDefinitions.filter(
      (candidate) => candidate.stepId === step.id
    ) as ReadonlyArray<AssessmentQuestionDefinition<AssessmentQuestionId>>;
    const question = stepQuestions[0];

    if (!question) {
      throw new Error(`No question definition found for step "${step.id}".`);
    }

    return {
      followUps: stepQuestions.slice(1).map(toStepQuestion),
      id: question.id,
      answerId: question.id,
      prompt: question.prompt,
      helpText: question.helpText,
      kind: question.kind as AssessmentStepQuestion['kind'],
      options: question.options as
        | ReadonlyArray<AssessmentStepOption>
        | undefined,
      placeholder: question.placeholder,
      textareaRows: question.textareaRows,
      searchable: question.searchable,
      multiSelect: question.multiSelect,
      exclusiveOptionValue: question.exclusiveOptionValue as
        | string
        | undefined,
    };
  });
}

const WIZARD_QUESTIONS_BY_LANG: Record<Lang, ReadonlyArray<AssessmentStepQuestion>> = {
  en: buildWizardQuestions('en'),
  ar: buildWizardQuestions('ar'),
};

const STEP_TITLES_BY_LANG: Record<Lang, ReadonlyArray<{ title: string }>> = {
  en: localizedStepDefinitions('en').map((step) => ({ title: step.title })),
  ar: localizedStepDefinitions('ar').map((step) => ({ title: step.title })),
};

function getCurrentStepConfig(questions: ReadonlyArray<AssessmentStepQuestion>, currentStepIndex: number) {
  return questions[Math.min(Math.max(currentStepIndex, 0), questions.length - 1)];
}

export function AssessmentWizard({
  onComplete,
  redirectTo: redirectToProp,
  finalStepLabel: finalStepLabelProp,
}: AssessmentWizardProps) {
  const router = useRouter();
  const lang = useLang();
  const m = WIZARD_MESSAGES[lang];
  const WIZARD_QUESTIONS = WIZARD_QUESTIONS_BY_LANG[lang];
  const redirectTo = redirectToProp ?? localizedHref('/assessment/result', lang);
  const finalStepLabel = finalStepLabelProp ?? m.seeResult;
  const [saving, setSaving] = useState(false);
  const {
    assessment,
    updateAnswer,
    nextStep,
    previousStep,
    goToStep,
    isStepValid,
    save,
  } = useAssessment();

  const currentStepConfig = useMemo(
    () => getCurrentStepConfig(WIZARD_QUESTIONS, assessment.currentStepIndex),
    [WIZARD_QUESTIONS, assessment.currentStepIndex]
  );

  const answeredCount = useMemo(() => {
    return WIZARD_QUESTIONS.reduce((count, question) => {
      const answer = assessment.answers[question.answerId];

      if (typeof answer === 'string') {
        return answer.trim().length > 0 ? count + 1 : count;
      }

      if (Array.isArray(answer)) {
        return answer.length > 0 ? count + 1 : count;
      }

      return answer != null ? count + 1 : count;
    }, 0);
  }, [WIZARD_QUESTIONS, assessment.answers]);

  // Funnel analytics (docs/product/App-Review.md E4): which step people reach. Only
  // the real funnel, not /assessment/edit (signed-in profile edits).
  const isFunnel = englishPath(redirectTo) === '/assessment/result';
  useEffect(() => {
    if (isFunnel) track('Assessment step', { step: assessment.currentStepIndex + 1 });
  }, [isFunnel, assessment.currentStepIndex]);

  const currentAnswer = assessment.answers[currentStepConfig.answerId];
  const canGoBack = assessment.currentStepIndex > 0;
  const canGoNext = isStepValid(assessment.currentStepIndex);
  const isFinalStep =
    assessment.currentStepIndex === WIZARD_QUESTIONS.length - 1;

  const handleNext = async () => {
    if (!canGoNext || saving) {
      return;
    }

    if (isFinalStep) {
      save();
      setSaving(true);
      try {
        await onComplete?.(assessment);
      } catch {
        // Stay on the page rather than navigate away as if this
        // succeeded — the caller's onComplete is responsible for
        // whatever user-facing error messaging it needs; this just
        // makes sure a failure doesn't silently look like a success.
        setSaving(false);
        return;
      }
      setSaving(false);
      if (isFunnel) track('Assessment completed');
      router.push(redirectTo);
      return;
    }

    nextStep();
  };

  const handleStepJump = (stepIndex: number) => {
    goToStep(stepIndex);
  };

  return (
    <section className="relative overflow-hidden rounded-[2.5rem] border border-slate-200/80 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.10),transparent_40%),linear-gradient(180deg,rgba(255,255,255,0.98),rgba(248,250,252,0.96))] p-4 shadow-[0_24px_120px_rgba(15,23,42,0.12)] sm:p-6 lg:p-8">
      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-300/60 to-transparent" />

      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 lg:gap-8">
        <AssessmentHeader />

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <ProgressBar
            answeredCount={answeredCount}
            totalQuestions={WIZARD_QUESTIONS.length}
          />
          <EstimatedTime
            currentStep={assessment.currentStepIndex + 1}
            totalSteps={WIZARD_QUESTIONS.length}
          />
        </div>

        <StepIndicator
          currentStepIndex={assessment.currentStepIndex}
          steps={STEP_TITLES_BY_LANG[lang]}
          onStepSelect={handleStepJump}
        />

        <AssessmentStep
          stepIndex={assessment.currentStepIndex}
          totalSteps={WIZARD_QUESTIONS.length}
          question={currentStepConfig}
          answer={currentAnswer}
          answers={assessment.answers}
          onAnswerChange={updateAnswer}
        />

        <div className="rounded-4xl border border-slate-200 bg-white/80 px-5 py-4 shadow-sm shadow-slate-200/50 backdrop-blur">
          <NavigationButtons
            canGoBack={canGoBack && !saving}
            canGoNext={canGoNext && !saving}
            isFinalStep={isFinalStep}
            onPrevious={previousStep}
            onNext={handleNext}
            nextLabel={isFinalStep ? (saving ? m.saving : finalStepLabel) : m.next}
          />
        </div>
      </div>
    </section>
  );
}
