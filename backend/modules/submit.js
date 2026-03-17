// backend/modules/submit.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// submit the application

// SHARED MODULE: this can be used by both public and employee side scripts


// TODO: Actually implement the if statement for public vs employee

module.exports = async function submit(page, record) { 
    await page.getByRole('group', { name: /who should we contact/i }).getByLabel('Applicant/Tenant').check();
    await page.getByRole('group', { name: /Who will receive the billing statement for the permit/i }).getByLabel('Applicant/Tenant').check();
    await page.getByRole('group', { name: /name of person submitting application/i }).getByLabel('I am the Applicant/Tenant').check();
    await page.getByText('SUBMIT THIS APPLICATION').click();
}
