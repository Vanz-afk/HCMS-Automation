import { test, expect } from '@playwright/test';
import 'dotenv/config';
import { ref } from 'node:process';

let email = process.env.TEST_EMAIL!;




console.log("Using test email:", email);

test('Applying for a Building and Land Use Permit', async ({ page }) => {
test.setTimeout(180000);

await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');

await page.getByText('Record New Entry').click();
await page.getByText('Record Pre-Consultation').click();

const conceptPlanOption = page.getByText('Concept Plan');
await expect(conceptPlanOption).toBeVisible();
await conceptPlanOption.click();
await page.getByText('Concept Plan').isVisible(); 

await page.getByRole('group', { name: /What is the purpose of your pre-consultation with MTO/i }).getByLabel('Land Development Planning').click();
await page.locator('#termsDesc').fill('You\'d never guess this was written by a robot!');


});
