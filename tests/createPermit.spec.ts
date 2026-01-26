import { test, expect } from '@playwright/test';

test('Applying for a Encroachment Permit', async ({ page }) => {
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');

  await page.getByText('Record New Entry').click();
  await page.getByText('Enter Permit Application').click();
  await page.getByText('Continue to apply for the permit ').click();

  const today = new Date().toLocaleDateString('en-CA');
  await page.locator('#CoverPage_DateReceived').fill(today);
  await page.locator('#CoverPage_DateAcknowledged').fill(today);

  await page.locator('#partAY').click();
  await page.locator('#partBY').click();
  await page.locator('#partCN').click();
  await page.locator('#partDY').click();
  await page.locator('#partEN').click();
  await page.locator('#partFN').click();
  await page.locator('#partGN').click();
  await page.locator('#partHN').click();
  await page.locator('#partIY').click();
  await page.locator('#partKN').click();

  await page.getByRole('button', { name: 'Next' }).click();

  await page.pause();
});
