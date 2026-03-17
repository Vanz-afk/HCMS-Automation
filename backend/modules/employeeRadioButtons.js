// backend/modules/employeeRadioButtons.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Press the radio buttons to input a specified permit type

// SHARED MODULE: this can be used by all permit types

// TODO: add the rest of the permits lol

module.exports = async function employeeRadioButtons(page, record) {
  if (record.SubType == "Sign") {
    //Radio button combinations to get a Sign permit
    await page.locator('#partAY').click(); // Project Info
    await page.locator('#partBY').click(); // Work Location
    await page.locator('#partCY').click(); // Registered Property Owner
    await page.locator('#partDY').click(); // Tenant
    if (record["Contacts"]["AuthAgentIsSet"]){await page.locator('#partEY').click();} // Authorized Agent hacked to work without
    await page.locator('#partFY').click(); // Signs on Private Property
    await page.locator('#partGN').click(); // Entrance onto Provincial Highway
    await page.locator('#partHN').click(); // Buildings, Structures, and Land Use
    await page.locator('#partIN').click(); // Encroachment
    await page.locator('#partKN').click(); // Upload Supporting Documents
  }

  await page.getByRole('button', { name: 'Next' }).click();
}

