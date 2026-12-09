import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./helpers.mjs";
const S=load(["core/07-settings.js"],["permSanitize","permTabHidden"]);
test("الافتراضي: كله ظاهر",()=>{
  assert.equal(S.permTabHidden("report","sales"),false);
});
test("التنظيف بيقبل false بس وعلى تابات وأدوار معروفة",()=>{
  const o=S.permSanitize({tabs:{report:{sales:false,admin:false,marketing:true},evil:{sales:false},pipeline:{viewer:"no"}}});
  assert.deepEqual(o.tabs.report,{sales:false});
  assert.deepEqual(o.tabs.pipeline,{});
  assert.equal(o.tabs.evil,undefined);
});
test("الأدمن مبيتخبّاش مهما كانت الإعدادات",()=>{
  assert.equal(S.permTabHidden("report","admin"),false);
  assert.equal(S.permTabHidden("report","super_admin"),false);
});
