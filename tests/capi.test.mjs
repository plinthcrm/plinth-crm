import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./helpers.mjs";
const qTags=l=>Array.isArray(l.qualityTags)?l.qualityTags:(l.quality?[l.quality]:[]);
const M=load(["crm/meta-integration.js"],["capiEvents","CAPI_MAP"],{qTags});

test("ربط المراحل بأحداث ميتا", ()=>{
  const m=M.CAPI_MAP;
  assert.equal(m.new,"Lead");
  ["qualified","site_visit","pricing"].forEach(s=>assert.equal(m[s],"QualifiedLead"));
  ["quoted","negotiation"].forEach(s=>assert.equal(m[s],"Opportunity"));
  assert.equal(m.won,"Converted");
  ["dead_pool","lost","cancelled"].forEach(s=>assert.equal(m[s],"Disqualified"));
  assert.equal(m.contacted,undefined);
});
test("Interested / Potential = QualifiedLead", ()=>{
  assert.deepEqual(M.capiEvents({status:"contacted",qualityTags:["interested"]}),["QualifiedLead"]);
  assert.deepEqual(M.capiEvents({status:"contacted",qualityTags:["potential"]}),["QualifiedLead"]);
});
test("جودة سلبية = Disqualified", ()=>{
  ["not_interested","unsuitable","invalid"].forEach(q=>assert.deepEqual(M.capiEvents({status:"contacted",qualityTags:[q]}),["Disqualified"]));
});
test("حالة وجودة بنفس الحدث = حدث واحد بس", ()=>{
  assert.deepEqual(M.capiEvents({status:"lost",qualityTags:["not_interested"]}),["Disqualified"]);
  assert.deepEqual(M.capiEvents({status:"qualified",qualityTags:["interested","potential"]}),["QualifiedLead"]);
});
test("مرحلة بدون حدث (contacted) ومن غير جودة = لا شيء", ()=>{
  assert.deepEqual(M.capiEvents({status:"contacted",qualityTags:[]}),[]);
});
