import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./helpers.mjs";
const D=load(["crm/import-export.js"],["dupKeys","dupPh","findDups"],{leads:[]},["// ---- كشف التكرار","// ---- import excel"]);

test("نفس الرقم بصيغ مختلفة = نفس المفتاح", ()=>{
  const a=D.dupKeys({phone:"+201001234567"}),b=D.dupKeys({phone:"01001234567"}),c=D.dupKeys({phone:"0100 123 4567"});
  assert.deepEqual(a,b);assert.deepEqual(a,c);
});
test("الإيميل والرقم التاني بيدخلوا في المفاتيح", ()=>{
  const k=D.dupKeys({phone:"01001234567",phone2:"01112223334",email:"A@b.com"});
  assert.equal(k.length,3);
});
