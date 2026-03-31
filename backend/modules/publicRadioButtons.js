// backend/modules/publicRadioButtons.js
// Written by Xander Dutfield

// Press the radio buttons to input a specified permit type

// SHARED MODULE: this can be used by all permit types

// TODO: add the rest of the permits lol

module.exports = async function publicRadioButtons(page, record) {
  if (record.SubType == "Sign") {
    //Radio button combinations to get a Sign permit
    await page.locator('#optionradio_SignPP').check();
    await page.getByRole('link', { name: 'more information about SignPP' }).click();
    await page.locator('#Radio_SignPermitOption').check();
    await page.locator('a[onclick="ApplicationProcessSignPermits();"]').click();
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('link', { name: 'Continue' }).click();
  }

  await page.getByRole('button', { name: 'Next' }).click();
}