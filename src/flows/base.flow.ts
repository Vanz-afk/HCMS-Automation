// src/flows/base.flow.ts
import { Page } from '@playwright/test';

export abstract class BaseFlow {
  constructor(protected page: Page) {}

  async startApplication() {
    await this.page.goto('https://intra.stage.hcms.mto.gov.on.ca/');
    await this.page.getByText('Record New Entry').click();
    await this.page.getByText('Enter Permit Application').click();
    await this.page.getByText('Continue to apply for the permit ').click();
  }

  async fillProjectInfo(radioClicks: string[]) {
    const today = new Date().toLocaleDateString('en-CA');
    await this.page.locator('#CoverPage_DateReceived').fill(today);
    await this.page.locator('#CoverPage_DateAcknowledged').fill(today);

    for (const id of radioClicks) {
      await this.page.locator(`#${id}`).click();
    }

    await this.page.getByRole('button', { name: 'Next' }).click();
  }

  // You will keep adding shared steps here:
  // workLocation()
  // registeredOwner()
  // tenant()
}
