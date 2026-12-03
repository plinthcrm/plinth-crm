// طبقة الأدوات: كل أداة = {name, description, roles, input, handler(ctx,args)}.
// الواجهة والوكلاء وMCP (لاحقًا) بيستخدموا نفس الأدوات. المرحلة 1: قراءة فقط.
const ALL=["super_admin","admin","sales","marketing","viewer"];
const hideReferral=(ctx,lead)=>!(lead&&lead.source==="referral"&&["sales","marketing"].includes(ctx.user.role));
const clip=(l)=>({id:l.id,name:l.name,phone:l.phone,email:l.email,status:l.status,quality:l.qualityTags||(l.quality?[l.quality]:[]),source:l.source,
  campaignId:l.campaignId||null,adName:l.adName||null,projectSubtype:l.projectSubtype||null,area:l.area||null,location:l.location||null,
  value:l.value||null,currency:l.currency||null,owner:l.owner||null,metaLeadgenId:l.metaLeadgenId||null,updatedAt:l.updatedAt||null});

export const tools={
  get_lead:{description:"عميل واحد بالـ id",roles:ALL,input:{id:"string"},
    async handler(ctx,{id}){const l=await ctx.fs.getDoc("leads/"+id);if(!l||!hideReferral(ctx,l))return {found:false};return {found:true,lead:{...clip(l),notes:(l.notes||[]).filter(n=>n.kind!=="voice").slice(-30)}};}},
  search_leads:{description:"بحث بالاسم/الرقم/الإيميل مع فلتر مرحلة",roles:ALL,input:{q:"string?",status:"string?",limit:"number?"},
    async handler(ctx,{q="",status="",limit=20}){
      const rows=await ctx.fs.listCollection("leads");const s=String(q).toLowerCase().replace(/\s+/g,"");const d=s.replace(/\D/g,"");
      const hit=rows.filter(l=>hideReferral(ctx,l)&&(!status||l.status===status)&&(!s||(l.name||"").toLowerCase().includes(s)||(l.email||"").toLowerCase().includes(s)||(d.length>=6&&String(l.phone||"").replace(/\D/g,"").includes(d))));
      return {total:hit.length,leads:hit.slice(0,Math.min(Number(limit)||20,50)).map(clip)};}},
  get_timeline:{description:"سجل أحداث العميل (الأحدث أولًا)",roles:ALL,input:{leadId:"string",limit:"number?"},
    async handler(ctx,{leadId,limit=100}){
      const l=await ctx.fs.getDoc("leads/"+leadId);if(!l||!hideReferral(ctx,l))return {events:[]};
      const ev=await ctx.fs.query("events",{where:[["leadId","==",leadId]],orderBy:["ts","desc"],limit:Math.min(Number(limit)||100,300)});
      return {events:ev};}},
  settings_get:{description:"قائمة إعدادات (stages, sources, …)",roles:ALL,input:{name:"string"},
    async handler(ctx,{name}){if(!/^[a-zA-Z]+$/.test(name||""))return {items:null};const d=await ctx.fs.getDoc("settings/list_"+name);return {items:d?d.items:null};}},
};

export async function handleToolRequest(request,deps){
  const url=new URL(request.url);const m=/^\/tool\/([a-z_]+)$/.exec(url.pathname);
  const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json"}});
  if(!m)return null;
  if(request.method!=="POST")return json({error:"POST only"},405);
  const t=tools[m[1]];if(!t)return json({error:"unknown tool"},404);
  let user;try{user=await deps.verifyToken(request);}catch(e){return json({error:"unauthorized"},401);}
  if(!user||!t.roles.includes(user.role))return json({error:"forbidden"},403);
  let args={};try{args=await request.json();}catch(e){}
  try{const out=await t.handler({user,fs:deps.firestore},args||{});
    if(deps.audit)await deps.audit({tool:m[1],user,args,via:"tool"});
    return json(out);}catch(e){return json({error:"tool failed"},500);}
}
