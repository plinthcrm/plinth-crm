import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./helpers.mjs";
const qTags=l=>Array.isArray(l.qualityTags)?l.qualityTags:(l.quality?[l.quality]:[]);
const STATUSES=[{k:"new"},{k:"contacted"},{k:"lost"},{k:"qualified"}];
const QUALITY=[{k:"interested"},{k:"potential"},{k:"not_interested"}];
const M=load(["crm/meta-integration.js"],["capiEvents","CAPI_MAP"],{qTags,STATUSES,QUALITY});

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

test("ربط مخصّص من الإعدادات (ev) بيغلب الافتراضي", ()=>{
  STATUSES.find(x=>x.k==="contacted").ev="Opportunity";
  QUALITY.find(x=>x.k==="interested").ev="";          // فاضي = مفيش إرسال
  QUALITY.find(x=>x.k==="potential").ev="Converted";
  assert.deepEqual(M.capiEvents({status:"contacted",qualityTags:["interested"]}),["Opportunity"]);
  assert.deepEqual(M.capiEvents({status:"contacted",qualityTags:["potential"]}),["Opportunity","Converted"]);
  delete STATUSES.find(x=>x.k==="contacted").ev;QUALITY.forEach(q=>delete q.ev);
});
test("حدث مش في القايمة المسموحة بيتتجاهل", ()=>{
  STATUSES.find(x=>x.k==="new").ev="Purchase";
  assert.deepEqual(M.capiEvents({status:"new",qualityTags:[]}),[]);
  delete STATUSES.find(x=>x.k==="new").ev;
});
