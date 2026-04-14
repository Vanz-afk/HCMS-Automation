// backend/modules/tenant.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Add all of the tenant related things

// SHARED MODULE: this can be used by both public and employee side scripts


// TODO: Actually implement the if statement for public vs employee

module.exports = async function tenant(page, record, contacts) {
    if (record["Contacts"]["TenantIsRPO"]) { // Is the Tenant the RPO?
        if (record["Contacts"]["RPOIsADiffPerson"]){ // If yes, but the RPO isnt the applicant
            var first_name = contacts["rpo"]["firstName"]; // Use the RPO's info
            var last_name = contacts["rpo"]["lastName"];
            var email = contacts["rpo"]["email"];
        } else { // Otherwise use the applicants info (the applicant *IS* the RPO)
            var first_name = contacts["test"]["firstName"];
            var last_name = contacts["test"]["lastName"];
            var email = contacts["test"]["email"];
        }
    } else if (record["Contacts"]["TenantIsADiffPerson"]) { // If the tenant isnt the RPO, but is a different person
        var first_name = contacts["tenant"]["firstName"]; // Use that info
        var last_name = contacts["tenant"]["lastName"];
        var email = contacts["tenant"]["email"];
    } else { // Otherwise, the tenant must be the applicant
        var first_name = contacts["test"]["firstName"];
        var last_name = contacts["test"]["lastName"];
        var email = contacts["test"]["email"];
    }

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


