// backend/modules/authorizedAgent.js
// Fills the Authorized Agent section, or skips if no agent is configured.
// PLACEHOLDER: phone and postal code are test fixtures — not production values.

module.exports = async function authorizedAgent(page, record, contacts) {
    if (!record.Contacts.AuthAgentIsSet) return null

    const { firstName: first_name, lastName: last_name, email } = contacts.agent


    // I'm an individual
    await page.locator('#OrganizationIndicatorNo').click();



    //Tentant Holder Name
    await page.locator('#AgentRole_ContactInfo_ContactIndividual_GivenName').fill(first_name);
    await page.locator('#AgentRole_ContactInfo_ContactIndividual_LastName').fill(last_name);

    //Business Number
    await page.getByRole('checkbox', { name: 'I declare I do not' }).check();

    //Telephone number
    await page.locator('#AgentRole_ContactInfo_TelephoneNumber_AreaCode').fill('666');
    await page.locator('#AgentRole_ContactInfo_TelephoneNumber_LocalNumberWithHyphen').fill('6666666');

    //Email Address
    await page.locator('#AgentRole_ContactInfo_EmailAddress_EmailAddressText').fill(email);
    await page.locator('#ConfirmEmail').fill(email);
    await page.locator('#AgentRole_ContactInfo_CommunicationPreferenceCode_1').click();

    //Postal Code
    await page.locator('#AgentRole_LocationAddress_AttemptedPostalCode').fill('L2T4E4'),

    await Promise.all([
    page.waitForResponse(res => {
        const url = res.url().toLowerCase(); //avoid case issues with URL
        return url.includes('lookuppostalcode') && res.status() === 200; //Check if the status contains the numbers we need and if it's OK
    }),
    page.getByRole('button', { name: 'Find your address' }).click(),
    
    ]);

    //await page.locator('#TenantRole_LocationAddress_PhysicalAddress_CivicNumber').fill('42');
    await page.getByRole('button', { name: 'Next' }).click();
}


