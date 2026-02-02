import { test, expect } from '@playwright/test';

test('Applying for a Encroachment Permit', async ({ page }) => {
  await page.goto('https://intra.stage.hcms.mto.gov.on.ca/');

  // navigate to permit application section

  await page.getByText('Record New Entry').click();
  await page.getByText('Enter Permit Application').click();
  await page.getByText('Continue to apply for the permit ').click();

  // Inputting data in the Encroachment Permit Application Form
  // Part 1: Pick permit type and enter basic details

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

  await page.pause();

  await page.getByRole('button', { name: 'Next' }).click();

  // Part 2: Work Location Details

  await page.locator('#Location_LocationAddress_Address_NearestHighwayNumber').fill('12');
  await page.locator('#Location_LocationAddress_Address_AddressSearch').fill('1151 Richmond Street');
  await page.getByRole('button', { name: 'Get GPS coordinates' }).click();
  
  await page.pause();
  
  await page.getByRole('button', { name: 'Next' }).click();

  // Part 3: Tenant Details

  await page.locator('#OrganizationIndicatorNo').click();
  await page.locator('#TenantRole_ContactInfo_ContactIndividual_GivenName').fill('John');
  await page.locator('#TenantRole_ContactInfo_ContactIndividual_LastName').fill('Doe');
  await page.locator('#TenantRole_ContactInfo_TelephoneNumber_AreaCode').fill('416');
  await page.locator('#TenantRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('5555555');
  await page.locator('#TenantRole_ContactInfo_EmailAddress_EmailAddressText').fill('vansh.sharma@Ontario.ca');
  await page.locator('#ConfirmEmail').fill('vansh.sharma@Ontario.ca');
  await page.locator('#TenantRole_ContactInfo_CommunicationPreferenceCode_1').click();
  await page.locator('#TenantRole_LocationAddress_CountryCode_Canada').click();
  await page.locator('#TenantRole_LocationAddress_AddressFormat_Street').click();
  await page.locator('#TenantRole_LocationAddress_AttemptedPostalCode').fill('N6A 3K7');
  await page.getByRole('button', { name: 'Find your address' }).click();
  await page.locator('#TenantRole_LocationAddress_PhysicalAddress_CivicNumber').fill('1151');
  
  await page.pause();

  await page.getByRole('button', { name: 'Next' }).click();

  // part 4: Encroachment Details

  await page.locator('#SignsTypeCode_Loc').click();
  await page.locator('#PurposeOfSignApplication_New').click();
  await page.locator('#HwyDirection_Northbound').click();
  await page.locator('#SignPlacement_Mainline').click();
  await page.locator('#noPrev').click();
  await page.locator('#signHeight').fill('10');
  await page.locator('#areaNewAlt').fill('5');
  await page.locator('#VisibleSignDoubleSided_No').click();
  await page.locator('#briefProjectDescription').fill('Test project description');
  await page.locator('#HasBuilderContractorInfo_No').click();

  await page.pause();

  await page.getByRole('button', { name: 'Next' }).click();

  // Part 5: Review and Submit

  await page.getByRole('radio', { name: 'I am the Applicant/Tenant' }).check();

  await page.pause();

  await page.getByRole('button', { name: 'Submit this application' }).click();

  // Confirmation Page
  //await expect(page.getByText('Permit application created. Please note that a confirmation email has not been sent to the client.')).toBeVisible();
  
  await page.pause();
  
});
