import { describe, expect, it } from 'vitest';
import {
  addMonths,
  buildPlan,
  defaultStartMonth,
  enteredCosts,
  fixedCosts,
  hasB1,
  isPast,
  monthLabel,
  planToIcs,
  totalRange,
  yearOnePay,
  type PlanInput,
} from './my-plan';

const today = new Date(2026, 11, 9); // 9 December 2026

const ausbildung: PlanInput = {
  path: 'ausbildung',
  startMonth: '2027-08',
  germanLevel: 'A1',
  schoolCertificateOnly: true,
  occupationField: 'electrician',
};

describe('months', () => {
  it('adds months across years', () => {
    expect(addMonths('2027-02', -3)).toBe('2026-11');
    expect(addMonths('2026-11', 3)).toBe('2027-02');
  });

  it('labels a month in English', () => {
    expect(monthLabel('2027-08')).toBe('August 2027');
  });
});

describe('defaultStartMonth', () => {
  it('picks the next August for Ausbildung after the lead time', () => {
    expect(defaultStartMonth('ausbildung', 'AsSoonAsPossible', today)).toBe('2027-08');
    expect(defaultStartMonth('ausbildung', 'MoreThanAYear', today)).toBe('2028-08');
  });

  it('picks the next April or October for university', () => {
    expect(defaultStartMonth('university', 'AsSoonAsPossible', today)).toBe('2027-10');
    expect(defaultStartMonth('university', null, today)).toBe('2028-04');
  });
});

describe('hasB1', () => {
  it('reads both the CEFR and the casual scale', () => {
    expect(hasB1('A2')).toBe(false);
    expect(hasB1('B1')).toBe(true);
    expect(hasB1('Intermediate')).toBe(true);
    expect(hasB1(null)).toBe(false);
  });
});

describe('buildPlan, Ausbildung', () => {
  const steps = buildPlan(ausbildung);
  const ids = steps.map((s) => s.id);

  it('lists the steps in order and ends with travel', () => {
    expect(ids).toEqual(['german', 'documents', 'training-place', 'visa', 'travel']);
  });

  it('writes amounts with a thousands separator', () => {
    expect(steps.find((s) => s.id === 'training-place')!.detail.join(' ')).toContain('€1,048');
  });

  it('opens the visa application 3 months before the start', () => {
    expect(steps.find((s) => s.id === 'visa')!.startBy).toBe('2027-05');
  });

  it('gives no made-up lead time where no source states one', () => {
    expect(steps.find((s) => s.id === 'training-place')!.startBy).toBeNull();
    expect(steps.find((s) => s.id === 'documents')!.startBy).toBeNull();
  });

  it('drops the German step at B1 or above', () => {
    expect(buildPlan({ ...ausbildung, germanLevel: 'B2' }).map((s) => s.id)).not.toContain('german');
  });

  it('adds recognition 4 months before the visa for a regulated field with a qualification', () => {
    const plan = buildPlan({ ...ausbildung, occupationField: 'nursing', schoolCertificateOnly: false });
    const recognition = plan.find((s) => s.id === 'recognition')!;
    expect(recognition.startBy).toBe('2027-01');
  });
});

describe('buildPlan, university', () => {
  const steps = buildPlan({ ...ausbildung, path: 'university', startMonth: '2027-10' });

  it('starts with the Studienkolleg note for school-certificate holders', () => {
    expect(steps[0].id).toBe('studienkolleg');
  });

  it('places the uni-assist submission 2 months before a July deadline', () => {
    const apply = steps.find((s) => s.id === 'apply')!;
    expect(apply.doneBy).toBe('2027-07');
    expect(apply.startBy).toBe('2027-05');
  });

  it('includes the blocked account', () => {
    expect(steps.map((s) => s.id)).toContain('blocked-account');
  });
});

describe('isPast', () => {
  it('flags a step whose month is already behind us', () => {
    const plan = buildPlan({ ...ausbildung, startMonth: '2027-02' });
    expect(isPast(plan.find((s) => s.id === 'visa')!, today)).toBe(true);
    expect(isPast(buildPlan(ausbildung).find((s) => s.id === 'visa')!, today)).toBe(false);
  });
});

describe('costs', () => {
  it('totals the official fixed costs', () => {
    const fixed = fixedCosts('ausbildung', { documents: 2, universityApplications: 0 });
    expect(totalRange(fixed, {})).toEqual({ min: 75 + 72 + 100, max: 75 + 72 + 100 });
  });

  it('adds uni-assist and the semester contribution range for university', () => {
    const fixed = fixedCosts('university', { documents: 1, universityApplications: 3 });
    expect(fixed.find((c) => c.id === 'uni-assist')!.min).toBe(75 + 30 + 30);
    expect(totalRange(fixed, {})).toEqual({ min: 75 + 36 + 100 + 135 + 70, max: 75 + 36 + 100 + 135 + 430 });
  });

  it('adds only positive entered amounts', () => {
    const fixed = fixedCosts('ausbildung', { documents: 0, universityApplications: 0 });
    expect(totalRange(fixed, { flight: 200, course: null, exam: -5 }).min).toBe(175 + 200);
  });

  it('asks for a recognition fee only for a regulated field', () => {
    expect(enteredCosts('ausbildung', 'nursing').map((c) => c.id)).toContain('recognition');
    expect(enteredCosts('ausbildung', 'electrician').map((c) => c.id)).not.toContain('recognition');
  });

  it('reads year-1 pay from the career outlook, or null', () => {
    expect(yearOnePay('electrician')).toBe(979);
    expect(yearOnePay('elderly-care')).toBeNull();
    expect(yearOnePay(null)).toBeNull();
  });
});

describe('planToIcs', () => {
  it('writes one event per dated step', () => {
    const ics = planToIcs(buildPlan(ausbildung), new Date(Date.UTC(2026, 11, 9, 12)));
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(5); // every Ausbildung step has a start or due month
    expect(ics).toContain('DTSTART;VALUE=DATE:20270501');
  });
});
