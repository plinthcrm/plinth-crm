import test from "node:test";
import assert from "node:assert/strict";
import {fromFields,makeFirestore,makeVerifyToken} from "../src/adapters.js";

test("fromFields بيفك أنواع Firestore", ()=>{
  const o=fromFields({a:{stringValue:"x"},n:{integerValue:"5"},d:{doubleValue:1.5},b:{booleanValue:true},z:{nullValue:null},
    arr:{arrayValue:{values:[{stringValue:"p"}]}},m:{mapValue:{fields:{k:{integerValue:"2"}}}},t:{timestampValue:"2026-12-03T16:03:43Z"}});
  assert.deepEqual(o,{a:"x",n:5,d:1.5,b:true,z:null,arr:["p"],m:{k:2},t:"2026-12-03T16:03:43Z"});
});
const resp=(status,body)=>({status,ok:status>=200&&status<300,json:async()=>body});
test("getDoc: 404 = null، وغير كده بيرجع id وحقول", async()=>{
  const f=makeFirestore({projectId:"p",getToken:async()=>"T",fetchFn:async u=>u.endsWith("/leads/no")?resp(404,{}):resp(200,{name:"projects/p/databases/(default)/documents/leads/a",fields:{name:{stringValue:"A"}}})});
  assert.equal(await f.getDoc("leads/no"),null);
  assert.deepEqual(await f.getDoc("leads/a"),{id:"a",name:"A"});
});
test("listCollection بيكمل الصفحات", async()=>{
  let n=0;const f=makeFirestore({projectId:"p",getToken:async()=>"T",fetchFn:async u=>{n++;return n===1?resp(200,{documents:[{name:"x/documents/leads/1",fields:{}}],nextPageToken:"nx"}):resp(200,{documents:[{name:"x/documents/leads/2",fields:{}}]});}});
  assert.deepEqual((await f.listCollection("leads")).map(d=>d.id),["1","2"]);
});
test("query: بيرتب تنازليًا بالـ ts (أرقام وتواريخ مختلطة) ويقصّ بالـ limit", async()=>{
  const mk=(id,ts)=>({document:{name:"x/documents/events/"+id,fields:{ts}}});
  const f=makeFirestore({projectId:"p",getToken:async()=>"T",fetchFn:async(u,o)=>{
    assert.ok(JSON.parse(o.body).structuredQuery.where.fieldFilter.value.stringValue==="L1");
    return resp(200,[mk("old",{integerValue:"1000"}),mk("new",{timestampValue:"2026-12-03T16:03:43Z"}),{readTime:"x"},mk("mid",{integerValue:"1796312795202"})]);}});
  const r=await f.query("events",{where:[["leadId","==","L1"]],orderBy:["ts","desc"],limit:2});
  assert.deepEqual(r.map(x=>x.id),["new","mid"]);
});
test("verifyToken: لازم توكن صالح + role في users", async()=>{
  const fsx={getDoc:async p=>p==="users/u1"?{role:"sales",name:"Sara"}:null};
  const v=(tok)=>makeVerifyToken({verifyIdToken:async t=>t==="ok"?{uid:"u1",email:"e"}:(t==="nodoc"?{uid:"u2"}:null),firestore:fsx,projectId:"p"})(new Request("https://w/",{headers:{Authorization:"Bearer "+tok}}));
  assert.deepEqual(await v("ok"),{uid:"u1",role:"sales",name:"Sara"});
  await assert.rejects(()=>v("bad"));await assert.rejects(()=>v("nodoc"));
});
