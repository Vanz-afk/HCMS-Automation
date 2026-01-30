import { test, expect } from '@playwright/test';

test('Applying for a Sign permit', async ({ page }) => {
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');

  //Project Information
  await page.getByText('Record New Entry').click();
  await page.getByText('Enter Permit Application').click();
  await page.getByText('Continue to apply for the permit ').click();

  const today = new Date().toLocaleDateString('en-CA');
  await page.locator('#CoverPage_DateReceived').fill(today);
  await page.locator('#CoverPage_DateAcknowledged').fill(today);

  await page.locator('#partAY').click();
  await page.locator('#partBY').click();
  await page.locator('#partCY').click();
  await page.locator('#partDY').click();
  await page.locator('#partEY').click();
  await page.locator('#partFY').click();
  await page.locator('#partGN').click();
  await page.locator('#partHN').click();
  await page.locator('#partIN').click();
  await page.locator('#partKN').click();

  await page.getByRole('button', { name: 'Next' }).click();

  
  //Work Location
  await page.locator('#Location_LocationAddress_Address_NearestHighwayNumber').fill('410'); 
  await page.locator('#Location_LocationAddress_Address_AddressSearch').fill('London, ON, Canada');
  await page.locator('#id-LocateOnMap').click();
  await page.locator('#id-startPointButton').click();
    await Promise.all([
    page.waitForResponse(res => {
        const url = res.url().toLowerCase(); //avoid case issues with URL
        return url.includes('/lookuplotsection') && res.status() === 200; 
    }),
    page.locator('#id-LocateOnMap').click(),
    ]);

  //waits for the coordinates below map to register
    await page.getByRole('button', { name: 'Next' }).click();
  

//Registered Property Owner Page
  await page.locator('#OrganizationIndicatorNo').click();
  await page.locator('#RegisteredPropertyOwner_ContactInfo_ContactIndividual_GivenName').fill('TEST');
  await page.locator('#RegisteredPropertyOwner_ContactInfo_ContactIndividual_LastName').fill('test');

  await page.locator('#RegisteredPropertyOwner_ContactInfo_TelephoneNumber_AreaCode').fill('123');
  await page.locator('#RegisteredPropertyOwner_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('5555555');
  await page.locator('#RegisteredPropertyOwner_ContactInfo_EmailAddress_EmailAddressText').fill('Hardik.Syal@ontario.ca');
  await page.locator('#ConfirmEmail').fill('Hardik.Syal@ontario.ca');

  await page.locator('#RegisteredPropertyOwner_ContactInfo_CommunicationPreferenceCode_1').click();
  await page.locator('#RegisteredPropertyOwner_LocationAddress_AttemptedPostalCode').fill('L2V0C4');

  await page.getByRole('button', { name: 'FIND YOUR ADDRESS' }).click();
  await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('/lookuplotsection') && res.status() === 200; 
  }),
  page.locator('#id-LocateOnMap').click(),
]);
  await page.getByRole('button', { name: 'Next' }).click();
 
  

  //Tenant Page

  await page.locator('#OrganizationIndicatorNo').click();
  await page.locator('#TenantRole_ContactInfo_ContactIndividual_GivenName').fill('TEST');
  await page.locator('#TenantRole_ContactInfo_ContactIndividual_LastName').fill('test');

  await page.locator('#TenantRole_ContactInfo_TelephoneNumber_AreaCode').fill('123');
  await page.locator('#TenantRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('5555555');
  await page.locator('#TenantRole_ContactInfo_EmailAddress_EmailAddressText').fill('Hardik.Syal@ontario.ca');
  await page.locator('#ConfirmEmail').fill('Hardik.Syal@ontario.ca');

  await page.locator('#TenantRole_ContactInfo_CommunicationPreferenceCode_1').click();
  await page.locator('#TenantRole_LocationAddress_AttemptedPostalCode').fill('L2V0C4');

  await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('/lookuplotsection') && res.status() === 200; 
  }),
  page.locator('#id-LocateOnMap').click(),
]);
  
  await page.getByRole('button', { name: 'FIND YOUR ADDRESS' }).click();
  
  await page.getByRole('button', { name: 'Next' }).click();
 



  //Authorized Agent
  await page.locator('#OrganizationIndicatorNo').click();
  await page.locator('#AgentRole_ContactInfo_ContactIndividual_GivenName').fill('TEST');
  await page.locator('#AgentRole_ContactInfo_ContactIndividual_LastName').fill('test');

  await page.locator('#AgentRole_ContactInfo_TelephoneNumber_AreaCode').fill('123');
  await page.locator('#AgentRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('5555555');
  await page.locator('#AgentRole_ContactInfo_EmailAddress_EmailAddressText').fill('Hardik.Syal@ontario.ca');
  await page.locator('#ConfirmEmail').fill('Hardik.Syal@ontario.ca');

  await page.locator('#AgentRole_ContactInfo_CommunicationPreferenceCode_1').click();
  await page.locator('#AgentRole_LocationAddress_AttemptedPostalCode').fill('L2V0C4');

  
  
  await page.getByRole('button', { name: 'FIND YOUR ADDRESS' }).click();
 
  await page.getByRole('button', { name: 'Next' }).click();
 


//Signs on private property

  await page.locator('#SignPPLoc').click();
  await page.locator('#ChangeableMessage_Yes').click();
  await page.locator('#SignPP_DescriptionOfActivity_ApplicationPurposeCodeList_0__CodeId' ).click();
  await page.locator('#SignPP_DescriptionOfActivity_ApplicationPurposeCodeList_1__CodeId' ).click();
  await page.locator('#zoning1').click();
  await page.locator('#noPrev').click();
  await page.locator('#noExSign').fill('2');
  await page.locator('#areaExSign').fill('110');
  await page.locator('#noNewSign').fill('1');
  await page.locator('#areaNewSign').fill('200');
  await page.locator('#noAlterSign').fill('1');
  await page.locator('#areaBeforeAlter').fill('110');
  await page.locator('#areaAfterAlter').fill('100');
  await page.locator('#areaExDist').fill('50');
  await page.locator('#termsDesc').fill('testing123231@#$#@');

  await Promise.all([
  page.waitForResponse(res => {
    const url = res.url().toLowerCase(); //avoid case issues with URL
    return url.includes('/lookuplotsection') && res.status() === 200; 
  }),
  page.locator('#id-LocateOnMap').click(),
]);

  await page.getByRole('button', { name: 'Next' }).click();
  

  //grab the permit numbers from backend and throw them back in an array for the frontend.
  
  
});

