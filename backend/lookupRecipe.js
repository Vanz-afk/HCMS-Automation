//This is just a tree walk, nothing too fancy :)
// Written by Jackson Rawes, 2026-03-09

/* ================================================================================================================
Each request from the frontend will contain a record of the form:

Site: 
Type:
SubType:
Status:
Amount:

we want to treat each level of the decision tree as a key to look up the next level, 
and at the end we should have a "recipe" that tells us exactly what to do for that record 
(e.g. which playwright script to run, and with what parameters)
================================================================================================================*/

const tree = require('./tree.json')
if (!tree) {console.error('Error loading tree.json, make sure the file exists and is valid JSON')}

function lookupRecipe(record){
    //Walk down the tree one level at a time using the record's properties as keys

    //This should never be null 
    //For GI and PC status is N/A which is NOT null (its a string that says "N/A") so we have to check for that as well
    const level1 = tree.root[record.Site]; if (!level1) return null 
    const level2 = level1[record.Type]; if (!level2) return null 
    const level3 = level2[record.SubType]; if (!level3) return null 
    const level4 = level3[record.Status]; if (!level4) return null 

    //recipe is the final level of the tree, it should contain all the information we need to construct and execute our playwright script
    return level4
}

//We want to use this in server.js 
module.exports = {lookupRecipe}