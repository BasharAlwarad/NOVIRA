import type { Page } from '@playwright/test';
import { expect } from './fixtures';

// The 14 assessment answers of a welder aiming for an Ausbildung
// (signup.spec.ts, mvp-journey.spec.ts).
const ANSWERS: { step: string; answer: string }[] = [
  { step: 'Where do you currently live?', answer: 'Egypt' },
  { step: 'How old are you?', answer: '18–24' },
  { step: 'What is your highest education?', answer: 'High School' },
  { step: 'What field is your education or work experience in?', answer: 'Welding' },
  { step: 'How many years of relevant work experience do you have?', answer: 'Less than 2 years' },
  { step: 'Which pathway interests you most?', answer: 'Ausbildung' },
  { step: 'What is your German language level?', answer: 'B1' },
  { step: 'What is your English language level?', answer: 'Intermediate' },
  { step: 'Do you hold a certified language exam result?', answer: 'Not yet' },
  { step: 'Do you currently hold a valid passport?', answer: 'Yes' },
  { step: 'Do you have any personal connection to Germany?', answer: "I don't have any connection to Germany" },
  { step: 'What funds do you currently have available for your move?', answer: 'Not Sure' },
  { step: 'When would you like to start your journey to Germany?', answer: 'As soon as possible' },
  { step: 'Are you open to living in any region of Germany?', answer: 'Open to any region' },
];

export async function answerAssessment(page: Page) {
  for (const [index, { step, answer }] of ANSWERS.entries()) {
    await expect(page.getByRole('heading', { name: step })).toBeVisible();
    if (answer === 'Welding') {
      await page.getByRole('combobox', { name: step }).fill('Weld');
      await page.getByRole('option', { name: /^Welding/ }).click();
    } else {
      await page.getByRole('button', { name: new RegExp(`^${answer}`) }).first().click();
    }
    const last = index === ANSWERS.length - 1;
    await page.getByRole('button', { name: last ? 'See my result' : 'Next', exact: true }).click();
  }
  await expect(page).toHaveURL(/\/assessment\/result/);
}
