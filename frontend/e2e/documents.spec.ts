import { expect, expectAccessible, signIn, test } from './support/fixtures';
import { myDocuments, reviewDocument } from './support/api';

// Journey 4: upload a document (AI check by the stand-in, file kept in
// memory, never Azure), the admin approves it, the user sees it verified.
test('Document upload, AI check, admin approval', async ({ page, data }) => {
  const user = await data.user();
  await signIn(page, user);

  await page.goto('/account/documents');
  await expectAccessible(page);
  await page.getByRole('textbox', { name: 'Document name' }).fill('My passport');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'passport.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n% e2e test document\n'),
  });
  await page.getByRole('button', { name: 'Upload document' }).click();
  await expect(page.getByText('My passport')).toBeVisible();

  const [document] = await myDocuments(user);
  expect(document.aiVerificationStatus).toBe('Completed');

  await reviewDocument(user.id, document.id, 'Approved');
  await page.reload();
  await expect(page.getByText(/approved|verified/i).first()).toBeVisible();
  await expectAccessible(page);
});
