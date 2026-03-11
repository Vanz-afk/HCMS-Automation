// backend/modules/authorizedAgent.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Add all of the authorized Agent related things

// SHARED MODULE: this can be used by both public and employee side scripts


// TODO: Actually implement the if statement for public vs employee

module.exports = async function authorizedAgent(page, record) { 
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
}
