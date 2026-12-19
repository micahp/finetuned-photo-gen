const {test}=require("node:test");
const assert=require("node:assert/strict");
const {detailRows}=require("../details.js");
test("details preserve zero-valued generation metadata",()=>{
 const rows=Object.fromEntries(detailRows({generationParams:{model:"FLUX",seed:0,steps:4},creditsUsed:0,width:1280,height:720,generationDuration:1200}));
 assert.equal(rows.Seed,0);assert.equal(rows["Credits used"],0);assert.equal(rows.Dimensions,"1280 × 720 px");assert.equal(rows["Generation time"],"1.2s");
});
test("legacy incomplete records do not invent metadata",()=>{
 assert.deepEqual(detailRows({prompt:"old",generationParams:null}),[]);
});
