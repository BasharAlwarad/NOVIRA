import { computeVerdict, type VerdictOutcome } from '@/lib/assessment-verdict';
import { enteredCosts, type Month, type PlanPath } from '@/lib/my-plan';
import type { AssessmentAnswers } from '@/types/assessment';
import type { Lang } from '@/lib/i18n';
import type { FamilyEvaluablePath, FamilyFit, FamilyShareSnapshot } from '@/lib/contracts/family-share';

// G14: what a family link carries. Built from the plan choices on /my-plan
// and, if this browser has the assessment, the path-fit labels from the
// result page. Never the user's name, email, documents or free text.
export interface FamilySharePlan {
  path: PlanPath;
  startMonth: Month;
  germanLevel: string | null;
  schoolCertificateOnly: boolean;
  occupationField: string | null;
  documents: number;
  applications: number;
  entered: Record<string, number | null>;
}

function highlightedPath(verdict: VerdictOutcome): FamilyEvaluablePath | null {
  switch (verdict.kind) {
    case 'confirmed':
      return verdict.path as FamilyEvaluablePath;
    case 'suggested':
    case 'alternative':
      return verdict.suggestedPath as FamilyEvaluablePath;
    default:
      return null;
  }
}

const clampCount = (n: number) => Math.min(20, Math.max(0, Math.round(n)));

export function buildFamilySnapshot(plan: FamilySharePlan, answers: AssessmentAnswers | null): FamilyShareSnapshot {
  // Only costs that belong to this path and were filled in.
  const entered: Record<string, number> = {};
  for (const line of enteredCosts(plan.path, plan.occupationField)) {
    const value = plan.entered[line.id];
    if (value != null && Number.isFinite(value) && value > 0) entered[line.id] = Math.min(100_000, value);
  }

  let verdictKind: FamilyShareSnapshot['verdictKind'] = null;
  let highlighted: FamilyEvaluablePath | null = null;
  let fit: FamilyShareSnapshot['fit'] = null;
  if (answers) {
    const verdict = computeVerdict(answers);
    verdictKind = verdict.kind;
    highlighted = highlightedPath(verdict);
    fit = Object.fromEntries(verdict.scores.map((s) => [s.path, s.fit])) as Partial<Record<FamilyEvaluablePath, FamilyFit>>;
  }

  return {
    path: plan.path,
    startMonth: plan.startMonth,
    germanLevel: plan.germanLevel,
    schoolCertificateOnly: plan.schoolCertificateOnly,
    occupationField: plan.occupationField,
    documents: clampCount(plan.documents),
    applications: clampCount(plan.applications),
    entered: Object.keys(entered).length > 0 ? entered : null,
    verdictKind,
    highlightedPath: highlighted,
    fit,
  };
}

// A link made on the Arabic plan opens the Arabic family page (same token;
// the page has a switch to English).
export function familyLinkUrl(origin: string, token: string, lang: Lang = 'en'): string {
  return `${origin}${lang === 'ar' ? '/ar' : ''}/family/${encodeURIComponent(token)}`;
}
