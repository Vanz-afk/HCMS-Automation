// Offshoot of createEncroachmentOtherPermit.spec.ts
// and createBluPermit.spec.ts
// Xander 2026-02-24

import { test, expect } from '@playwright/test';
import 'dotenv/config';
import { futimes } from 'node:fs';
import { execArgv, ref } from 'node:process';

let email = process.env.TEST_EMAIL!;
let password = process.env.TEST_PASSWORD!;




console.log("Using test email:", email);

test('Applying for a Sign (On private property) Permit', async ({ page }) => {
test.setTimeout(180000);

  // Load page
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');
  // Wait for it to finish
  await page.waitForLoadState('networkidle');

  // Check if we need to be signed in
  if (await page.getByText('Record New Entry').isVisible({timeout: 30000})) {
    // For whatever reason,
    // ;
    // broke, so instead ive just included a filler line:
    page.getByText('Record New Entry');
  } else {
    // Log in with microsoft
    await page.locator('#i0116').fill(email); // What are the odds this gets nuked later
    await page.getByRole('button', { name: 'Next' }).click();
    await page.locator('#i0118').fill(password);  
    await page.getByRole('button', { name: 'Sign in' }).click();
  };

  // Page is properly loaded, do the rest
  await page.getByText('Record New Entry').click();
  await page.getByText('Enter Permit Application').click();
  await page.getByText('Continue to apply for the permit ').click();

/*
                                                                            ###PROJECT INFORMATION PAGE###
*/

  //Grab today's date and fill in the date fields
  const today = new Date().toLocaleDateString('en-CA');
  await page.locator('#CoverPage_DateReceived').fill(today);
  await page.locator('#CoverPage_DateAcknowledged').fill(today);

  //Radio button combinations to get a BLU permit
  await page.locator('#partAY').click(); // Project Info
  await page.locator('#partBY').click(); // Work Location
  await page.locator('#partCY').click(); // Registered Property Owner
  await page.locator('#partDY').click(); // Tenant
  await page.locator('#partEY').click(); // Authorized Agent
  await page.locator('#partFY').click(); // Signs on Private Property
  await page.locator('#partGN').click(); // Entrance onto Provincial Highway
  await page.locator('#partHN').click(); // Buildings, Structures, and Land Use
  await page.locator('#partIN').click(); // Encroachment
  await page.locator('#partKN').click(); // Upload Supporting Documents

  await page.getByRole('button', { name: 'Next' }).click();
  test.setTimeout(180000);

/*
                                                                            ###WORK LOCATION PAGE PAGE###
*/

//Provincial highway dropdown
await page.locator('#Location_LocationAddress_Address_NearestHighwayNumber').fill('1');

//Location
await page.locator('#Location_LocationAddress_Address_AddressSearch')
.fill('100 Regina Street South, Waterloo, ON, Canada');

/*
This prevents a race condition. There's an odd behaviour regarding the locate on map button:
    You can't simply click next cause the back-end needs a second to send the information.
    We therefore ensure that both listeners are concurrently active. The script will only continue
    when the long and lat fields are filled
*/
await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('/lookuplotsection') && res.status() === 200; //Check if the status contains the numbers we need and if it's OK
  }),
  page.locator('#id-LocateOnMap').click(),
]);

await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);

/*
                                                                            ###REGISTERED PROPERTY OWNER PAGE###
*/
//I'm an individual
await page.locator('#OrganizationIndicatorNo').click();

//RPA Holder Name
await page.locator('#RegisteredPropertyOwner_ContactInfo_ContactIndividual_GivenName').fill('Robot');
await page.locator('#RegisteredPropertyOwner_ContactInfo_ContactIndividual_LastName').fill('NotA');

//Telephone number
await page.locator('#RegisteredPropertyOwner_ContactInfo_TelephoneNumber_AreaCode').fill('112');
await page.locator('#RegisteredPropertyOwner_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('3456789');

//Email Address
await page.locator('#RegisteredPropertyOwner_ContactInfo_EmailAddress_EmailAddressText').fill(email);
await page.locator('#ConfirmEmail').fill(email);
await page.locator('#RegisteredPropertyOwner_ContactInfo_CommunicationPreferenceCode_1').click();

//Postal Code
await page.locator('#RegisteredPropertyOwner_LocationAddress_AttemptedPostalCode').fill('L2T4E4'),

await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('lookuppostalcode') && res.status() === 200; //Check if the status contains the numbers we need and if it's OK
  }),
  page.getByTitle('A button to find address by postcode').click(),
]);
await page.locator('#RegisteredPropertyOwner_LocationAddress_PhysicalAddress_CivicNumber').fill('42');
await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);

/*
                                                                            ###TENANT PAGE###
*/
//I'm an individual
await page.locator('#OrganizationIndicatorNo').click();

//RPA Holder Name
await page.locator('#TenantRole_ContactInfo_ContactIndividual_GivenName').fill('Human');
await page.locator('#TenantRole_ContactInfo_ContactIndividual_LastName').fill('Certifiable');

//Business Number
// await page.getByRole('checkbox', { name: 'TenantRole.ContactInfo.IsUnknownBusinessNumberConfirmed' }).check();

//Telephone number
await page.locator('#TenantRole_ContactInfo_TelephoneNumber_AreaCode').fill('112');
await page.locator('#TenantRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('3581321');

//Email Address
await page.locator('#TenantRole_ContactInfo_EmailAddress_EmailAddressText').fill(email);
await page.locator('#ConfirmEmail').fill(email);
await page.locator('#TenantRole_ContactInfo_CommunicationPreferenceCode_1').click();

//Postal Code
await page.locator('#TenantRole_LocationAddress_AttemptedPostalCode').fill('L2T4E4'),

await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('lookuppostalcode') && res.status() === 200; //Check if the status contains the numbers we need and if it's OK
  }),
  page.getByTitle('A button to find address by postcode').click(),
]);
// await page.locator('#RegisteredPropertyOwner_LocationAddress_PhysicalAddress_CivicNumber').fill('42');
await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);

/*
                                                                            ###AUTHORIZED AGENT PAGE###
*/

// I'm an individual
await page.locator('#OrganizationIndicatorNo').click();



//Tentant Holder Name
await page.locator('#AgentRole_ContactInfo_ContactIndividual_GivenName').fill('Human');
await page.locator('#AgentRole_ContactInfo_ContactIndividual_LastName').fill('Inconspicuous');

//Business Number
// await page.getByRole('checkbox', { name: 'TenantRole.ContactInfo.IsUnknownBusinessNumberConfirmed' }).click();

//Telephone number
await page.locator('#AgentRole_ContactInfo_TelephoneNumber_AreaCode').fill('666');
await page.locator('#AgentRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('6666666');

//Email Address
await page.locator('#AgentRole_ContactInfo_EmailAddress_EmailAddressText').fill('aa@bb.ca');
await page.locator('#ConfirmEmail').fill('aa@bb.ca');
await page.locator('#AgentRole_ContactInfo_CommunicationPreferenceCode_1').click();

//Postal Code
await page.locator('#AgentRole_LocationAddress_AttemptedPostalCode').fill('L2T4E4'),

await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('lookuppostalcode') && res.status() === 200; //Check if the status contains the numbers we need and if it's OK
  }),
  page.getByTitle('A button to find address by postcode').click(),
  
]);

//await page.locator('#TenantRole_LocationAddress_PhysicalAddress_CivicNumber').fill('42');
await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);
console.log('1');

/*
                                                                            ###SIGNS ON PRIVATE PROPERTY PAGE###
*/

await page.locator('#SignPPTem').click();
await page.locator('#ChangeableMessage_Yes').click();
await page.locator('#newSign').click();
await page.locator('#altSign').click();
await page.locator('#zoning1').click();
await page.locator('#noPrev').click();
await page.locator('#noExSign').fill('5');
await page.locator('#areaExSign').fill('67');
await page.locator('#noNewSign').fill('27');
await page.locator('#areaNewSign').fill('2700');
await page.locator('#noAlterSign').fill('3');
await page.locator('#areaBeforeAlter').fill('30');
await page.locator('#areaAfterAlter').fill('60');
await page.locator('#areaExDist').fill('20');
await page.locator('#termsDesc').fill('I will flood the highways with signs');


await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);


/*
                                                                            ###SUBMIT APPLICATION PAGE###
*/
await page.getByRole('group', { name: /who should we contact/i }).getByLabel('Authorized agent').check();
await page.getByRole('group', { name: /Who will receive the billing statement for the permit/i }).getByLabel('Authorized agent').check();
await page.getByRole('group', { name: /name of person submitting application/i }).getByLabel('I am the Authorized agent').check();
await page.getByText('SUBMIT THIS APPLICATION').click();


/*
                                                                            ###DETAILS PAGE###
*/

//wait for page to load/for the system to submit the application
const appNumberLocator = page.locator('dt:has-text("Application number") + dd');
await expect(appNumberLocator).toBeVisible({ timeout: 60000 });

//Grab the application number
const appNumber = (await appNumberLocator.textContent())?.trim();

console.log('Application number:', appNumber);
});

