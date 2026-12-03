import test from "node:test";
import assert from "node:assert/strict";
import {handleToolRequest} from "../src/tools/registry.js";

const docs={"leads/a":{id:"a",name:"Ahmed",phone:"+201001112223",status:"new",source:"campaign"},"leads/r":{id:"r",name:"Ref",source:"referral",status:"new"},"settings/list_sources":{items:[{k:"x"}]}};
const fs={getDoc:async p=>docs[p]||null,
  listCollection:async c=>Object.entries(docs).filter(([k])=>k.startsWith(c+"/")).map(([,v])=>v),
  query:async()=>[{type:"stage"}]};
const mk=(role)=>({firestore:fs,verifyToken:async req=>{if(req.headers.get("authorization")!=="Bearer ok")throw new Error("no");return {uid:"u",role};}});
const call=(tool,body,role="admin",tok="Bearer ok")=>handleToolRequest(new Request("https://w.dev/tool/"+tool,{method:"POST",headers:{authorization:tok},body:JSON.stringify(body)}),mk(role));

test("بدون توكن صح = 401", async()=>assert.equal((await call("get_lead",{id:"a"},"admin","Bearer bad")).status,401));
test("أداة مش موجودة = 404", async()=>assert.equal((await call("nope",{})).status,404));
test("مسار غير الأدوات = null (الـ Worker يكمل بالباقي)", async()=>assert.equal(await handleToolRequest(new Request("https://w.dev/capi",{method:"POST"}),mk("admin")),null));
test("get_lead بيرجع العميل", async()=>{const r=await (await call("get_lead",{id:"a"})).json();assert.equal(r.found,true);assert.equal(r.lead.name,"Ahmed");});
test("مبيعات مبتشوفش عميل Referral", async()=>{
  assert.equal((await (await call("get_lead",{id:"r"},"sales")).json()).found,false);
  assert.equal((await (await call("get_lead",{id:"r"},"admin")).json()).found,true);
});
test("البحث بالرقم", async()=>{const r=await (await call("search_leads",{q:"0100 111 2223"})).json();assert.equal(r.total,1);});
test("البحث للمبيعات مبيطلعش Referral", async()=>{const r=await (await call("search_leads",{q:""},"sales")).json();assert.ok(r.leads.every(l=>l.source!=="referral"));});
test("settings_get بيرفض أسماء غريبة", async()=>{const r=await (await call("settings_get",{name:"../x"})).json();assert.equal(r.items,null);});
