'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LanguagePath } from '@/components/language-path';
import { RecognitionNote } from '@/components/recognition-note';
import { CareerOutlookCard } from '@/components/career-outlook';
import { careerOutlookFor } from '@/lib/career-outlook';
import { regulatedField } from '@/lib/recognition';
import { GUIDES_INDEX, guidesForProfile } from '@/lib/guides';
import { resultPageLanguageGaps } from '@/lib/language-path';
import { DocumentChecklist } from '@/components/assessment/DocumentChecklist';
import { EligibilityChecklist } from '@/components/assessment/EligibilityChecklist';
import { PathFitChart } from '@/components/assessment/PathFitChart';
import { OpportunityCounts } from '@/components/assessment/OpportunityCounts';
import { ProfileImprovementAdvice } from '@/components/assessment/ProfileImprovementAdvice';
import { SignupPrompt } from '@/components/assessment/SignupPrompt';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import {
  computeVerdict,
  getImprovementAdvice,
  type EvaluablePath,
  type PathScore,
  type VerdictOutcome,
} from '@/lib/assessment-verdict';
import { loadAssessment } from '@/lib/assessment-storage';
import { checkEligibility } from '@/lib/eligibility-check';
import { buildProfileSnapshot } from '@/lib/profile-snapshot';
import {
  FIT_LABELS,
  FIT_WIDTH,
  PATH_NAMES,
  getDocumentChecklistItems,
} from '@/lib/result-display';
import { DesiredPath, type AssessmentAnswers } from '@/types/assessment';

const PATH_LABELS: Record<EvaluablePath, string> = {
  [DesiredPath.University]: 'studying at a university',
  [DesiredPath.Ausbildung]: 'an Ausbildung (vocational training)',
  [DesiredPath.Employment]: 'direct employment',
};

function getHighlightedPath(verdict: VerdictOutcome): EvaluablePath | null {
  switch (verdict.kind) {
    case 'confirmed':
      return verdict.path;
    case 'suggested':
    case 'alternative':
      return verdict.suggestedPath;
    case 'unclear':
    default:
      return null;
  }
}

function getRelevantScore(verdict: VerdictOutcome): PathScore {
  const highlightedPath = getHighlightedPath(verdict);

  if (highlightedPath) {
    return verdict.scores.find((score) => score.path === highlightedPath)!;
  }

  // Unclear — no single path stands out, so fall back to whichever scored
  // highest so there's still something constructive to offer advice on.
  return verdict.scores.reduce((best, current) =>
    current.ratio > best.ratio ? current : best
  );
}

function describeVerdict(verdict: VerdictOutcome): {
  heading: string;
  body: string;
} {
  switch (verdict.kind) {
    case 'confirmed':
      return {
        heading: 'Good sign — your chosen path looks like a strong fit',
        body: `Based on your answers, ${PATH_LABELS[verdict.path]} looks like a strong fit for your profile.`,
      };
    case 'suggested':
      return {
        heading: 'Here is what stands out in your profile',
        body: `You weren't sure which path to choose — based on your answers, ${PATH_LABELS[verdict.suggestedPath]} looks like the strongest fit for your profile right now.`,
      };
    case 'alternative':
      return {
        heading: 'Worth considering a different path',
        body: `You're interested in ${PATH_LABELS[verdict.statedPath]}, but based on your answers, ${PATH_LABELS[verdict.suggestedPath]} may actually be a better fit for your profile right now.`,
      };
    case 'unclear':
    default:
      return {
        heading: "It's not clear yet — and that's okay",
        body: "Your answers don't clearly point to one path yet. That's common, and it just means your case is worth a closer, personal look.",
      };
  }
}

interface LoadedAnswers {
  answers: AssessmentAnswers | null;
}

export default function AssessmentResultPage() {
  const [loaded, setLoaded] = useState<LoadedAnswers | null>(null);
  const [fieldListingCount, setFieldListingCount] = useState<number | null | undefined>(undefined);

  useEffect(() => {
    // One-time sync from localStorage (an external, client-only source) on
    // mount — required to avoid an SSR/client hydration mismatch, since
    // `window` isn't available during the server render.
    const stored = loadAssessment();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoaded({ answers: stored?.answers ?? null });
  }, []);

  if (!loaded) {
    return null;
  }

  const { answers } = loaded;

  if (!answers) {
    return (
      // flex flex-col + flex-1 on the content section (found live 2026-11-09):
      // this empty state's content is short, and body's own global
      // min-height:100vh (globals.css) left a large blank band below the
      // footer instead of the footer sitting at the bottom. This pins it
      // there properly (sticky footer), same fix as signin/auth-verify/
      // account-delete/confirm-delete. The non-empty branch below keeps
      // plain min-h-screen since real results routinely fill the viewport
      // on their own.
      <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <SiteNav />
        <section className="mx-auto w-full max-w-2xl flex-1 px-4 py-16 text-center sm:px-6">
          <h1 className="text-2xl font-semibold text-slate-950">
            We couldn&apos;t find a saved assessment
          </h1>
          <p className="mt-3 text-slate-600">
            Looks like you haven&apos;t completed the assessment yet, or your
            answers aren&apos;t saved on this device.
          </p>
          <Link
            href="/assessment"
            className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-emerald-400 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
          >
            Start the assessment
          </Link>
          <p className="mt-4 text-sm text-slate-500">
            Already have an account?{' '}
            <Link href="/signin" className="font-semibold text-emerald-700 underline underline-offset-2">
              Sign in
            </Link>
          </p>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const verdict = computeVerdict(answers);
  const { heading, body } = describeVerdict(verdict);
  const highlightedPath = getHighlightedPath(verdict);
  const relevantScore = getRelevantScore(verdict);
  const advice = getImprovementAdvice(relevantScore);
  const pathFit = [...verdict.scores]
    .sort((a, b) => b.ratio - a.ratio)
    .map((score) => ({
      pathLabel: PATH_NAMES[score.path],
      fitLabel: FIT_LABELS[score.fit],
      barPercent: FIT_WIDTH[score.fit],
      highlighted: score.path === highlightedPath,
    }));
  const documentChecklist = [
    ...getDocumentChecklistItems(highlightedPath, answers.country || null),
  ];
  const profile = buildProfileSnapshot(answers);
  const evaluatedPath = highlightedPath ?? relevantScore.path;
  const eligibilityChecks = checkEligibility(answers, evaluatedPath);
  const languageGaps = resultPageLanguageGaps(answers, evaluatedPath);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-4xl border border-slate-200 bg-white p-8 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
            Your result
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-950 sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-600">{body}</p>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <p className="mb-4 text-sm font-semibold text-slate-900">
              How you compare across paths
            </p>
            <PathFitChart
              scores={verdict.scores}
              highlightedPath={highlightedPath}
            />
          </div>

          {eligibilityChecks && (
            <div className="mt-8 border-t border-slate-100 pt-6">
              <EligibilityChecklist checks={eligibilityChecks} />
              {languageGaps.length > 0 && (
                <div className="mt-4">
                  <LanguagePath
                    context={evaluatedPath === DesiredPath.University ? 'university' : 'ausbildung'}
                    gaps={languageGaps}
                    defaultOpen
                  />
                </div>
              )}
            </div>
          )}

          {regulatedField(answers.occupationField) && (
            <div className="mt-8 border-t border-slate-100 pt-6">
              <RecognitionNote occupationField={answers.occupationField} defaultOpen />
            </div>
          )}

          {careerOutlookFor(answers.occupationField) && (
            <div className="mt-8 border-t border-slate-100 pt-6">
              <CareerOutlookCard
                occupationField={answers.occupationField}
                listingCount={fieldListingCount}
                defaultOpen
              />
            </div>
          )}

          <div className="mt-8 border-t border-slate-100 pt-6" data-testid="my-plan-link">
            <p className="text-sm font-semibold text-slate-900">Your plan and costs</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              See the usual steps worked back from the month you want to start, the official fees, and the money
              the embassy asks you to show.
            </p>
            <Link
              href="/my-plan"
              className="mt-3 inline-flex h-10 items-center justify-center rounded-full border border-emerald-500 px-4 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              Open my plan to Germany
            </Link>
            <p className="mt-3 text-sm text-slate-600">
              Looking for money?{' '}
              <Link href="/funding" className="font-semibold text-emerald-700 underline underline-offset-2" data-testid="funding-link">
                See scholarships and funding for Egyptians
              </Link>
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Invited to an interview?{' '}
              <Link href="/interview-guide" className="font-semibold text-emerald-700 underline underline-offset-2" data-testid="interview-guide-link">
                Read the interview guide
              </Link>
            </p>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6" data-testid="result-guides">
            <p className="text-sm font-semibold text-slate-900">Guides for your path</p>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-slate-600">
              {guidesForProfile(evaluatedPath, regulatedField(answers.occupationField) !== null).map((g) => (
                <li key={g.path}>
                  <Link href={g.path} className="font-semibold text-emerald-700 underline underline-offset-2">
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm">
              <Link href={GUIDES_INDEX.path} className="font-semibold text-emerald-700 underline underline-offset-2">
                All guides
              </Link>
            </p>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <ProfileImprovementAdvice score={relevantScore} />
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <DocumentChecklist
              highlightedPath={highlightedPath}
              country={answers.country || null}
            />
          </div>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <OpportunityCounts profile={profile} onLoaded={(counts) => setFieldListingCount(counts.fieldListingCount)} />
          </div>

          {/* Merged with the old standalone SaveResultPrompt 2026-11-29
            (founder's own call) — one shared email input now feeds both
            the real signup action and a secondary "just email me the
            result" action, instead of two separate email boxes stacked on
            this one screen. See SignupPrompt.tsx's own comment for the
            full reasoning. */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <SignupPrompt
              profile={profile}
              verdictHeading={heading}
              verdictBody={body}
              adviceFactorLabel={advice?.factorLabel ?? null}
              adviceText={advice?.advice ?? null}
              pathFit={pathFit}
              documentChecklist={documentChecklist}
              eligibilityChecks={eligibilityChecks ?? []}
            />
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
