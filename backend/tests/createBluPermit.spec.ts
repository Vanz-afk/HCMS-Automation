import { test, expect } from '@playwright/test';
import 'dotenv/config';
import { ref } from 'node:process';

let email = process.env.TEST_EMAIL!;




console.log("Using test email:", email);

test('Applying for a Building and Land Use Permit', async ({ page }) => {
test.setTimeout(180000);

  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');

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
  await page.locator('#partAY').click();
  await page.locator('#partBY').click();
  await page.locator('#partCY').click();
  await page.locator('#partDY').click();
  await page.locator('#partEN').click();
  await page.locator('#partFN').click();
  await page.locator('#partGN').click();
  await page.locator('#partHY').click();
  await page.locator('#partIN').click();
  await page.locator('#partKN').click();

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
                                                                            ###AUTHORIZED AGENT PAGE###
*/

// I'm an individual
await page.locator('#OrganizationIndicatorNo').click();



//Tentant Holder Name
await page.locator('#TenantRole_ContactInfo_ContactIndividual_GivenName').fill('Script');
await page.locator('#TenantRole_ContactInfo_ContactIndividual_LastName').fill('NotA');

//Telephone number
await page.locator('#TenantRole_ContactInfo_TelephoneNumber_AreaCode').fill('555');
await page.locator('#TenantRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('5555555');

//Email Address
await page.locator('#TenantRole_ContactInfo_EmailAddress_EmailAddressText').fill('xx@yy.ca');
await page.locator('#ConfirmEmail').fill('xx@yy.ca');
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

//await page.locator('#TenantRole_LocationAddress_PhysicalAddress_CivicNumber').fill('42');
await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);
console.log('1');

/*
                                                                            ###BUILDINGS, STRUCTURES, AND LAND USE PAGE###
*/

await page.getByRole('group', { name: 'Use of facility*' }).getByLabel('Residential').click();
await page.locator('#chk_New').check();
await page.locator('#chk_Building').check();
await page.locator('#zoning1').click();
await page.locator('#noPrev').click();
await page.locator('#termsDesc').fill('42 is the answer to life, the universe and everything.');
await page.getByRole('button', { name: 'Next' }).click();
test.setTimeout(180000);


/*
                                                                            ###SUBMIT APPLICATION PAGE###
*/
await page.getByRole('group', { name: /who should we contact/i }).getByLabel('Registered property owner').check();
await page.getByRole('group', { name: /Who will receive the billing statement for the permit/i }).getByLabel('Registered property owner').check();
await page.getByRole('group', { name: /name of person submitting application/i }).getByLabel('I am the Registered property owner').check();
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

