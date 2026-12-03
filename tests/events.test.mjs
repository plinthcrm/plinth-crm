import test from "node:test";
import assert from "node:assert/strict";
import {load} from "./helpers.mjs";
const qTags=l=>Array.isArray(l.qualityTags)?l.qualityTags:(l.quality?[l.quality]:[]);
const E=load(["core/06-events.js"],["evSnap","evDiff","buildMigrationEvents","evStr"],{qTags});

test("إنشاء ليد جديد = حدث created", ()=>{
  const d=E.evDiff({id:"a",status:"new",source:"campaign"},undefined);
  assert.equal(d.length,1);assert.equal(d[0].type,"created");
});
test("تغيير المرحلة بيطلع حدث stage بالقديم والجديد", ()=>{
  const l={id:"a",status:"new",notes:[],stageChangedAt:Date.now()-2*864e5};
  const s=E.evSnap(l);l.status="contacted";
  const d=E.evDiff(l,s);
  assert.equal(d.length,1);assert.deepEqual([d[0].type,d[0].data.from,d[0].data.to],["stage","new","contacted"]);
  assert.ok(d[0].data.daysInPrev>=1.9);
});
test("تغيير الجودة (Interested) بيطلع حدث quality", ()=>{
  const l={id:"a",status:"new",qualityTags:[]};const s=E.evSnap(l);l.qualityTags=["interested"];
  const d=E.evDiff(l,s);assert.equal(d[0].type,"quality");assert.deepEqual(d[0].data.to,["interested"]);
});
test("تغيير القيمة والمسؤول والملاحظات الجديدة بس", ()=>{
  const l={id:"a",status:"new",value:0,owner:"عمرو",notes:[{id:"n1",kind:"note",text:"قديمة"}]};
  const s=E.evSnap(l);
  l.value=3500000;l.currency="EGP";l.owner="سارة";
  l.notes.push({id:"n2",kind:"call",outcome:"answered",text:"كلمته"});
  const d=E.evDiff(l,s);
  const types=d.map(x=>x.type).sort();
  assert.deepEqual(types,["assign","call","field"]);
  assert.equal(d.filter(x=>x.type==="call").length,1);
});
test("بدون تغيير = بدون أحداث", ()=>{
  const l={id:"a",status:"won",value:5,currency:"EGP",notes:[{id:"n1",text:"x"}],qualityTags:["interested","potential"]};
  assert.equal(E.evDiff(l,E.evSnap(l)).length,0);
});
test("التسجيل الصوتي مبيخزنش نصه في الحدث", ()=>{
  const l={id:"a",status:"new",notes:[]};const s=E.evSnap(l);
  l.notes.push({id:"v1",kind:"voice",text:"BASE64..."});
  assert.equal(E.evDiff(l,s)[0].data.text,"");
});
test("ترحيل: أحداث بأرقام ثابتة (مفيش تكرار لو اتشغل تاني)", ()=>{
  const l={id:"x1",name:"Test",createdAt:1000,source:"campaign",stageHistory:[{from:"new",to:"contacted",ts:2000,by:"عمرو",uid:"u1"}],notes:[{id:"n1",ts:3000,kind:"call",text:"hi"}]};
  const a=E.buildMigrationEvents(l),b=E.buildMigrationEvents(l);
  assert.deepEqual(a.map(e=>e.id),b.map(e=>e.id));
  assert.equal(new Set(a.map(e=>e.id)).size,a.length);
  assert.deepEqual(a.map(e=>e.type).sort(),["call","created","stage"]);
  assert.ok(a.every(e=>e.ts>0));
});
