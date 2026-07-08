// backend/modules/workLocation.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Add all of the work location things

// SHARED MODULE: this can be used by both public and employee side scripts


// TODO: Actually implement the if statement for public vs employee

module.exports = async function workLocation(page, record) {
    //Provincial highway dropdown
    await page.getByRole('combobox', { name: 'Provincial highway *' }).fill('11')
    //await page.locator('#Location_LocationAddress_Address_NearestHighwayNumber').fill('1');
    //await page.locator('#Location_LocationAddress_Address_NearestHighwayNumber').fill('121');
    await page.keyboard.press('Tab');

    //Location
    await page.getByRole('combobox', { name: 'Search For a Place' }).fill('100 Regina Street South, Waterloo, ON, Canada')
    //Location — gmp-place-autocomplete uses a closed shadow root; chain the locator to pierce it
    //await page.locator('gmp-place-autocomplete').locator('input[part="input"]').fill('100 Regina Street South, Waterloo, ON, Canada')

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
}
