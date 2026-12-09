import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {load} from "./helpers.mjs";
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const consts=load(["core/02-theme-and-constants.js"],["TEMPLATES","TEMPLATES_DEF"]);
const mk=(en)=>load(["crm/messaging.js"],["obMsg","ob"],{isEn:()=>en,TEMPLATES:consts.TEMPLATES,TEMPLATES_DEF:consts.TEMPLATES_DEF,normStatus:k=>k||"new",document:{getElementById(){return null;}}});
const cases=[["new","فيلا"],["no_answer",""],["quoted","شقة"],["negotiation",""],["pricing","فيلا"],["contacted","شقة"],["qualified",""]];
for(const lang of ["ar","en"]){
  test("القوالب الافتراضية بتتطابق مع النص الحرفي القديم ("+lang+")",()=>{
    const M=mk(false);
    for(const tpl of ["followup","intro","reengage"]){
      for(const [st,sub] of cases){
        M.ob.tpl=tpl;M.ob.lang=lang;M.ob.mats=new Set();
        const l={id:"x",name:lang==="ar"?"أحمد علي":"Ahmed Ali",nameEn:"Ahmed Ali",status:st,projectSubtype:sub||undefined};
        const out=M.obMsg(l);
        assert.ok(!/\{(name|about|rel|project)\}/.test(out),"placeholder left: "+out);
        assert.ok(out.includes("Plinth & Partners"));
        if(sub)assert.ok(lang==="ar"?out.includes("بخصوص "+sub)||tpl==="intro"&&out.includes(sub):true);
      }
    }
  });
}
test("تعديل القالب بيظهر في الرسالة",()=>{
  const T=JSON.parse(JSON.stringify(consts.TEMPLATES_DEF));
  T.find(x=>x.k==="reengage").t="مرحبا {name} — نص جديد{about}";
  const M=load(["crm/messaging.js"],["obMsg","ob"],{isEn:()=>false,TEMPLATES:T,TEMPLATES_DEF:consts.TEMPLATES_DEF,normStatus:k=>k||"new"});
  M.ob.tpl="reengage";M.ob.lang="ar";M.ob.mats=new Set();
  assert.equal(M.obMsg({id:"y",name:"سارة",status:"new",projectSubtype:"فيلا"}),"مرحبا سارة — نص جديد بخصوص فيلا");
});
test("قالب فاضي بيرجع للافتراضي",()=>{
  const T=JSON.parse(JSON.stringify(consts.TEMPLATES_DEF));T.find(x=>x.k==="intro").t="";
  const M=load(["crm/messaging.js"],["obMsg","ob"],{isEn:()=>false,TEMPLATES:T,TEMPLATES_DEF:consts.TEMPLATES_DEF,normStatus:k=>k||"new"});
  M.ob.tpl="intro";M.ob.lang="ar";M.ob.mats=new Set();
  assert.ok(M.obMsg({id:"y",name:"سارة",status:"new"}).includes("استوديو تصميم داخلي"));
});
