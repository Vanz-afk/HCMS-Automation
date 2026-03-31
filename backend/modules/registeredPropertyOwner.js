// backend/modules/registeredPropertyOwner.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Add all of the registered property owner things

// SHARED MODULE: this can be used by both public and employee side scripts


// TODO: Actually implement the if statement for public vs employee

module.exports = async function registeredPropertyOwner(page, record, contacts) {
    if (record.Site == "Employee") {
        if (record["Contacts"]["RPOIsADiffPerson"]){ // Is the RPO a different person?
            var first_name = contacts["rpo"]["firstName"];
            var last_name = contacts["rpo"]["lastName"];
            var email = contacts["rpo"]["email"];
        } else { // If not, use the applicant data
            var first_name = contacts["test"]["firstName"];
            var last_name = contacts["test"]["lastName"];
            var email = contacts["test"]["email"];
        }
    } else {
        if (record["Contacts"]["RPOIsADiffPerson"]){ // Is the RPO a different person?
            var first_name = contacts["rpo"]["firstName"];
            var last_name = contacts["rpo"]["lastName"];
            var email = contacts["rpo"]["email"];
            await page.locator('#copyinforadiolistfalse').check();
        } else { // If not, use the applicant data
            await page.locator('#copyinforadiolisttrue').check();
            // Skip everything by proceeding and returning
            await page.getByRole('button', { name: 'Next' }).click();
            return null;
        }
    }

    
    //I'm an individual
    await page.locator('#OrganizationIndicatorNo').click();

    //RPA Holder Name
    await page.locator('#RegisteredPropertyOwner_ContactInfo_ContactIndividual_GivenName').fill(first_name);
    await page.locator('#RegisteredPropertyOwner_ContactInfo_ContactIndividual_LastName').fill(last_name);

    //Business Number
    await page.getByRole('checkbox', { name: 'I declare I do not' }).check();
    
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
}


