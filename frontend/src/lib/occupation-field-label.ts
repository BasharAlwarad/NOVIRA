import { getAssessmentQuestionDefinition } from '@/types/assessment';

// The assessment's own label for an occupation field key (e.g.
// 'pediatric-nursing' → 'Pediatric Nursing'), so related-field notes use
// the same wording the user picked from.
export function occupationFieldLabel(value: string): string {
  const options = getAssessmentQuestionDefinition('occupationField')?.options ?? [];
  const option = options.find((o) => o.value === value);
  return option?.label ?? value.replace(/-/g, ' ');
}
