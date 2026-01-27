import { test, expect, defineConfig } from '@playwright/test'; 


test('login', async ({ page }) => {
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');
  await page.waitForTimeout(8000);
  
  //Fill in login fields
  await page.getByTitle('Record New Entry').click();
 // await page.get('listitem', { name: 'ENTER PERMIT APPLICATION' });
  await page.locator(".nav nav-stacked").nth(3).click();
  await page.waitForTimeout(""); 
  
  
});

