// backend/modules/signsOnPrivateProperty.js
// Written by Xander Dutfield / extracted from createSignPermit.spec.ts

// Add all of the signs On Private Property things

// SHARED MODULE: this can be used by both public and employee side scripts


// TODO: Actually implement the if statement for public vs employee

module.exports = async function signsOnPrivateProperty(page, record) { 
    await page.locator('#SignPPTem').click();
    await page.locator('#ChangeableMessage_Yes').click();
    await page.locator('#newSign').click();
    await page.locator('#altSign').click();
    await page.locator('#zoning1').click();
    await page.locator('#noPrev').click();
    await page.locator('#noExSign').fill('5');
    await page.locator('#areaExSign').fill('67');
    await page.locator('#noNewSign').fill('27');
    await page.locator('#areaNewSign').fill('2700');
    await page.locator('#noAlterSign').fill('3');
    await page.locator('#areaBeforeAlter').fill('30');
    await page.locator('#areaAfterAlter').fill('60');
    await page.locator('#areaExDist').fill('20');
    await page.locator('#termsDesc').fill('I will flood the highways with signs');


    await page.getByRole('button', { name: 'Next' }).click();
}
