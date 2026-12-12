// Data for /guides/ausbildung-from-egypt. Every figure is read from the
// existing sourced modules (career-outlook.ts, my-plan.ts), never copied,
// so a yearly update there updates the guide too.
import { CAREER_OUTLOOK } from '@/lib/career-outlook';
import { occupationFieldLabel } from '@/lib/occupation-field-label';

export interface TrainingPayRow {
  field: string;
  label: string;
  germanTitle: string;
  training: string | null;
  // € gross per month in training year 1: one value, or [min, max] when
  // BIBB lists the occupation under more than one area.
  year1: number | [number, number];
  areas: string[];
}

export function trainingPayRows(): TrainingPayRow[] {
  return Object.entries(CAREER_OUTLOOK)
    .filter(([, o]) => o.pay && o.pay.length > 0)
    .map(([field, o]) => {
      const firsts = o.pay!.map((p) => p.perYear[0]);
      const min = Math.min(...firsts);
      const max = Math.max(...firsts);
      return {
        field,
        label: occupationFieldLabel(field),
        germanTitle: o.germanTitle,
        training: o.training,
        year1: min === max ? min : ([min, max] as [number, number]),
        areas: o.pay!.map((p) => p.area),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'en'));
}

export function formatEur(value: number | [number, number]): string {
  const f = (n: number) => `€${n.toLocaleString('en')}`;
  return Array.isArray(value) ? `${f(value[0])}–${f(value[1])}` : f(value);
}
