// backend/modules/tenant.js
// Fills the Tenant section.
// PLACEHOLDER: phone and postal code are test fixtures — not production values.

module.exports = async function tenant(page, record, contacts) {
    // Resolve which contact record to use for the tenant slot:
    //   TenantIsRPO       → same contact as RPO (which may itself resolve to applicant)
    //   TenantIsADiffPerson → dedicated tenant contact
    //   otherwise           → applicant contact (test)
    let contactSource
    if (record.Contacts.TenantIsRPO) {
        contactSource = record.Contacts.RPOIsADiffPerson ? contacts.rpo : contacts.test
    } else if (record.Contacts.TenantIsADiffPerson) {
        contactSource = contacts.tenant
    } else {
        contactSource = contacts.test
    }
    const { firstName: first_name, lastName: last_name, email } = contactSource

    //I'm an individual
    await page.locator('#OrganizationIndicatorNo').click();

    //RPA Holder Name
    await page.locator('#TenantRole_ContactInfo_ContactIndividual_GivenName').fill(first_name);
    await page.locator('#TenantRole_ContactInfo_ContactIndividual_LastName').fill(last_name);

    //Business Number
    await page.getByRole('checkbox', { name: 'I declare I do not' }).check();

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
    page.getByRole('button', { name: 'Find your address' }).click(),
    ]);
    // await page.locator('#RegisteredPropertyOwner_LocationAddress_PhysicalAddress_CivicNumber').fill('42');
    await page.getByRole('button', { name: 'Next' }).click();
}


