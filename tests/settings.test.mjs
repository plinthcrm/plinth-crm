import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./helpers.mjs";
const S=load(["core/07-settings.js"],["cfgMerge"]);

test("الدمج بيعدّل ويضيف ومبيمسحش أي مفتاح افتراضي", ()=>{
  const arr=[{k:"a",t:"أ",c:"#111"},{k:"b",t:"ب"}];
  S.cfgMerge(arr,[{k:"b",t:"ب معدّل"},{k:"z",t:"جديد"}]);
  assert.deepEqual(arr.map(x=>x.k),["b","z","a"]);
  assert.equal(arr.find(x=>x.k==="b").t,"ب معدّل");
  assert.equal(arr.find(x=>x.k==="a").c,"#111");
});
test("عناصر بايظة أو مكررة بتتجاهل", ()=>{
  const arr=[{k:"a"}];
  S.cfgMerge(arr,[null,{t:"بدون k"},{k:"a",t:"x"},{k:"a",t:"y"}]);
  assert.equal(arr.length,1);assert.equal(arr[0].t,"x");
});
test("قيمة مش مصفوفة = تتجاهل", ()=>{
  const arr=[{k:"a"}];assert.equal(S.cfgMerge(arr,"oops"),false);assert.equal(arr.length,1);
});
test("الحفاظ على نفس المرجع (الكود بيشاور على نفس المصفوفة)", ()=>{
  const arr=[{k:"a"}];const ref=arr;S.cfgMerge(arr,[{k:"b"}]);assert.equal(ref,arr);assert.equal(ref.length,2);
});
