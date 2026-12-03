(function(){
"use strict";
const C=window.__crm; if(!C)return;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const X=(a,e)=>C.isEn()?e:a, esc=C.esc, toast=C.toast;
const TODAY=()=>new Date().toISOString().slice(0,10);
const O={
 country:[["EG","مصر","Egypt"],["SA","السعودية","Saudi Arabia"],["AE","الإمارات","UAE"]],
 services:[["design","تصميم","Design"],["fitout","تنفيذ","Fit-out"],["furniture","أثاث","Furniture"],["landscape","لاند سكيب","Landscape"]],
 price:[["low","اقتصادي","Budget"],["mid","متوسط","Mid-range"],["high","مرتفع","High"],["lux","فاخر","Luxury"]],
 platform:[["instagram","إنستجرام","Instagram"],["facebook","فيسبوك","Facebook"],["google","جوجل","Google"],["tiktok","تيك توك","TikTok"],["linkedin","لينكدإن","LinkedIn"],["youtube","يوتيوب","YouTube"],["other","أخرى","Other"]],
 format:[["image","صورة","Image"],["video","فيديو","Video"],["carousel","كاروسيل","Carousel"],["reel","ريلز","Reel"],["story","ستوري","Story"],["other","أخرى","Other"]],
 cat:[["compound","كمبوند / منطقة مستهدفة","Target compound / area"],["developer","مطوّر","Developer"],["price","إشارة سعرية","Price signal"],["opp","فرصة","Opportunity"]],
 status:[["planned","مخطّط","Planned"],["running","شغّال","Running"],["done","منتهي","Done"],["stopped","متوقف","Stopped"]],
 decision:[["adopt","اعتماد","Adopt"],["iterate","تعديل وإعادة","Iterate"],["drop","إيقاف","Drop"],["pending","معلّق","Pending"]]
};
const T=(a,e)=>[a,e];
const S={
 competitors:{col:"mk_competitors",t:T("منافس","Competitor"),req:"name",F:[
  {k:"name",l:T("الاسم","Name"),t:"text"},{k:"instagram",l:T("إنستجرام","Instagram"),t:"text"},{k:"facebook",l:T("فيسبوك","Facebook"),t:"text"},{k:"linkedin",l:T("لينكدإن","LinkedIn"),t:"text"},{k:"website",l:T("الموقع","Website"),t:"text"},
  {k:"services",l:T("الخدمات","Services"),t:"multi",o:O.services},{k:"countries",l:T("مناطق الخدمة","Areas served"),t:"multi",o:O.country},{k:"price",l:T("مستوى السعر","Price level"),t:"select",o:O.price},
  {k:"positioning",l:T("التموضع","Positioning"),t:"area"},{k:"strengths",l:T("نقاط القوة","Strengths"),t:"area"},{k:"weaknesses",l:T("نقاط الضعف","Weaknesses"),t:"area"},{k:"notes",l:T("ملاحظات","Notes"),t:"area"}]},
 snapshots:{col:"mk_snapshots",t:T("لقطة شهرية","Monthly snapshot"),req:"month",F:[
  {k:"competitorId",t:"hidden"},{k:"month",l:T("الشهر","Month"),t:"month"},{k:"ig",l:T("متابعو إنستجرام","Instagram followers"),t:"num"},{k:"fb",l:T("متابعو فيسبوك","Facebook followers"),t:"num"},{k:"li",l:T("متابعو لينكدإن","LinkedIn followers"),t:"num"},
  {k:"posts",l:T("عدد البوستات في الشهر","Posts per month"),t:"num"},{k:"eng",l:T("متوسط التفاعل (%)","Average engagement (%)"),t:"num"},{k:"notes",l:T("ملاحظات","Notes"),t:"area",rows:2}]},
 ads:{col:"mk_ads",t:T("إعلان","Ad"),req:"firstSeen",F:[
  {k:"competitorId",t:"hidden"},{k:"firstSeen",l:T("تاريخ أول ظهور","Date first seen"),t:"date"},{k:"platform",l:T("المنصة","Platform"),t:"select",o:O.platform},{k:"format",l:T("الشكل","Format"),t:"select",o:O.format},
  {k:"message",l:T("الرسالة","Message"),t:"area"},{k:"offer",l:T("العرض","Offer"),t:"text"},{k:"cta",l:T("الـ CTA","Call to action"),t:"text"},{k:"link",l:T("رابط الإعلان","Ad link"),t:"text"},
  {k:"running",l:T("لسه شغّال","Still running"),t:"bool"},{k:"shots",l:T("سكرين شوت (حتى 3)","Screenshots (up to 3)"),t:"shots"}]},
 research:{col:"mk_research",t:T("دراسة","Study"),req:"title",F:[
  {k:"title",l:T("العنوان","Title"),t:"text"},{k:"date",l:T("التاريخ","Date"),t:"date",def:TODAY},{k:"author",l:T("الباحث","Author"),t:"text",def:()=>C.user().name||""},
  {k:"question",l:T("السؤال","Question"),t:"area"},{k:"sources",l:T("المصادر","Sources"),t:"area"},{k:"findings",l:T("النتائج","Findings"),t:"area",rows:6},{k:"recommendations",l:T("التوصيات","Recommendations"),t:"area",rows:4},
  {k:"tags",l:T("وسوم (بفاصلة)","Tags (comma-separated)"),t:"tags"},{k:"shots",l:T("مرفقات صور (حتى 3)","Image attachments (up to 3)"),t:"shots"}]},
 notes:{col:"mk_notes",t:T("ملاحظة سوق","Market note"),req:"title",F:[
  {k:"title",l:T("العنوان","Title"),t:"text"},{k:"cat",l:T("النوع","Type"),t:"select",o:O.cat},{k:"countries",l:T("الدولة","Country"),t:"multi",o:O.country},{k:"date",l:T("التاريخ","Date"),t:"date",def:TODAY},
  {k:"areas",l:T("الكمبوند / المنطقة / المطوّر","Compound / area / developer"),t:"text"},{k:"body",l:T("التفاصيل","Details"),t:"area",rows:5},{k:"tags",l:T("وسوم (بفاصلة)","Tags (comma-separated)"),t:"tags"}]},
 experiments:{col:"mk_experiments",t:T("تجربة / قرار","Experiment / decision"),req:"title",F:[
  {k:"title",l:T("العنوان","Title"),t:"text"},{k:"status",l:T("الحالة","Status"),t:"select",o:O.status},{k:"hypothesis",l:T("الفرضية","Hypothesis"),t:"area"},{k:"audience",l:T("الجمهور","Audience"),t:"text"},{k:"creative",l:T("الكرييتف","Creative"),t:"text"},
  {k:"budget",l:T("الميزانية","Budget"),t:"num"},{k:"currency",l:T("العملة","Currency"),t:"select",o:[["EGP","EGP","EGP"],["SAR","SAR","SAR"],["USD","USD","USD"]]},{k:"start",l:T("من","Start"),t:"date"},{k:"end",l:T("إلى","End"),t:"date"},
  {k:"result",l:T("النتيجة","Result"),t:"area"},{k:"lesson",l:T("الدرس المستفاد","Lesson learned"),t:"area"},{k:"decision",l:T("القرار","Decision"),t:"area"},{k:"tags",l:T("وسوم (بفاصلة)","Tags (comma-separated)"),t:"tags"}]}
};
const L=f=>X(f.l[0],f.l[1]);
const optL=(o,v)=>{const r=(o||[]).find(x=>x[0]===v);return r?X(r[1],r[2]):(v||"");};
const D={competitors:[],snapshots:[],ads:[],research:[],notes:[],experiments:[]};
const role=()=>C.role();
// مفتوحة حالياً للـ Super Admin فقط — لفتحها لباقي الأدوار أضف أدوارهم هنا
const MK_OPEN=()=>["super_admin"].includes(C.actualRole());
const canEdit=()=>["super_admin","admin","marketing"].includes(role());
const canDel=()=>["super_admin","admin"].includes(role());
const VIEWS=()=>{const r=role();const v=[["competitors","🏁",X("المنافسون","Competitors")]];
  if(r!=="sales")v.push(["research","🔬",X("سجل الأبحاث","Research log")]);
  v.push(["notes","🗺",X("ملاحظات السوق","Market notes")]);
  if(r!=="sales")v.push(["experiments","🧪",X("التجارب والقرارات","Experiments")],["analytics","📊",X("التحليلات","Analytics")]);
  return v;};
const colsFor=()=>role()==="sales"?["competitors","snapshots","ads","notes"]:Object.keys(D);
let st={view:"competitors",q:"",cty:"",cid:null,started:false,denied:false};
let unsubs=[];
function start(){
  unsubs.forEach(u=>u());unsubs=[];st.denied=false;
  colsFor().forEach(k=>{
    unsubs.push(C.db().collection(S[k].col).onSnapshot(s=>{D[k]=s.docs.map(d=>Object.assign({id:d.id},d.data()));if(mode==="mk")render();},
      e=>{if(e&&e.code==="permission-denied"){st.denied=true;if(mode==="mk")render();}}));
  });
  st.started=true;
}
let mode="launcher";
function setMode(m){
  if(m!=="crm"&&!MK_OPEN())m="crm";
  mode=m;try{sessionStorage.setItem("crm:mode",m);}catch(e){}
  document.body.classList.remove("mode-launcher","mode-mk","mode-crm");document.body.classList.add("mode-"+m);
  $("#app").style.display=m==="crm"?"block":"none";
  const nv=document.querySelector("nav.tabs");if(nv)nv.style.display=m==="crm"?"":"none";
  $("#launcher").style.display=m==="launcher"?"block":"none";
  $("#mkApp").style.display=m==="mk"?"block":"none";
  if(m==="launcher")renderLauncher();
  if(m==="mk"){if(!st.started)start();if(!VIEWS().some(v=>v[0]===st.view))st.view="competitors";render();}
  window.scrollTo(0,0);
}
window.mkHome=()=>setMode("launcher");
window.mkOnShow=function(){
  ["importBtn","backupBtn","restoreBtn","exportBtn","resetBtn","viewAsSelect"].forEach(id=>{const e=document.getElementById(id);if(e)e.classList.add("crm-only");});
  let m="launcher";try{m=sessionStorage.getItem("crm:mode")||"launcher";}catch(e){}
  const h=document.getElementById("homeBtn");if(h)h.style.display=MK_OPEN()?"":"none";
  setMode(MK_OPEN()?m:"crm");
};
window.mkOnLogin=function(){try{sessionStorage.removeItem("crm:mode");}catch(e){}unsubs.forEach(u=>u());unsubs=[];st.started=false;mode="launcher";
  ["launcher","mkApp"].forEach(id=>{const e=document.getElementById(id);if(e)e.style.display="none";});};
window.mkRoleChanged=function(){if(mode!=="mk")return;st.started=false;setMode("mk");};
function renderLauncher(){
  $("#launcher").innerHTML=`<div class="lc-wrap"><h1>${esc(X("أهلاً، "+(C.user().name||""),"Welcome, "+(C.user().name||"")))}</h1><p class="lc-sub">${esc(X("اختار القسم اللي عايز تفتحه","Choose where you want to go"))}</p>
  <div class="lc-grid"><button class="lc-tile" data-mk="go:crm"><span class="lc-ic">🏢</span><b>CRM</b><small>${esc(X("متابعة العملاء المحتملين والمبيعات","Leads and sales follow-up"))}</small></button>
  ${MK_OPEN()?`<button class="lc-tile" data-mk="go:mk"><span class="lc-ic">📈</span><b>${esc(X("التسويق","Marketing"))}</b><small>${esc(X("المنافسون، الأبحاث، ملاحظات السوق، التجارب","Competitors, research, market notes, experiments"))}</small></button>`:""}</div></div>`;
}
// ---------- helpers ----------
const hay=d=>JSON.stringify(Object.assign({},d,{shots:0})).toLowerCase();
const fmtN=n=>(n==null||n==="")?"—":Number(n).toLocaleString("en-US");
const tagsH=a=>(a||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join(" ");
const ctyH=a=>(a||[]).map(c=>`<span class="tag">${esc(optL(O.country,c))}</span>`).join(" ");
const byName=id=>(D.competitors.find(c=>c.id===id)||{}).name||"";
function matches(d){const q=st.q.trim().toLowerCase();if(q&&!hay(d).includes(q))return false;if(st.cty&&!((d.countries||[]).includes(st.cty)))return false;return true;}
function shotsH(a){return (a&&a.length)?`<div class="mk-th">${a.map((s,i)=>`<img src="${s}" data-mk="img:${i}" data-src="1" alt="">`).join("")}</div>`:"";}
// ---------- render ----------
function render(){
  const el=$("#mkApp");if(!el)return;
  const tabs=VIEWS().map(v=>`<button class="${st.view===v[0]?"active":""}" data-mk="view:${v[0]}">${v[1]} ${esc(v[2])}</button>`).join("");
  const addable=canEdit()&&["competitors","research","notes","experiments"].includes(st.view)&&!st.cid;
  const showTools=["competitors","research","notes","experiments"].includes(st.view)&&!st.cid;
  const ctyBar=(st.view==="competitors"||st.view==="notes")&&!st.cid?`<select data-mk-cty>${[["",X("كل الدول","All countries")]].concat(O.country.map(c=>[c[0],X(c[1],c[2])])).map(o=>`<option value="${o[0]}"${st.cty===o[0]?" selected":""}>${esc(o[1])}</option>`).join("")}</select>`:"";
  el.innerHTML=`<div class="mk-in"><nav class="mk-nav">${tabs}</nav>
  ${st.denied?`<div class="mk-warn">${esc(X("⚠ مفيش صلاحية قراءة على بيانات التسويق. انشر ملف firestore.rules المحدّث من Firebase Console.","⚠ No read permission on marketing data. Publish the updated firestore.rules from the Firebase Console."))}</div>`:""}
  ${showTools?`<div class="mk-tools"><input type="search" id="mkQ" value="${esc(st.q)}" placeholder="${esc(X("بحث…","Search…"))}">${ctyBar}<span class="head-spacer" style="flex:1"></span>
   ${canEdit()?`<button class="btn" data-mk="bulk">{ } ${esc(X("إدخال JSON","Paste JSON"))}</button>`:""}${addable?`<button class="btn btn-primary" data-mk="add:${st.view}">＋ ${esc(X("إضافة","Add"))}</button>`:""}</div>`:""}
  <div id="mkBody"></div></div>`;
  const q=$("#mkQ");if(q){q.oninput=()=>{st.q=q.value;renderBody();};}
  const cs=el.querySelector("[data-mk-cty]");if(cs)cs.onchange=()=>{st.cty=cs.value;renderBody();};
  renderBody();
}
function renderBody(){
  const b=$("#mkBody");if(!b)return;
  if(st.view==="competitors")b.innerHTML=st.cid?compPage(st.cid):listComp();
  else if(st.view==="research")b.innerHTML=listGeneric("research",d=>`<b>${esc(d.title)}</b><div class="mk-meta">${esc(d.date||"")} · ${esc(d.author||"")}</div><p>${esc((d.findings||d.question||"").slice(0,200))}</p>${tagsH(d.tags)}`,(a,b)=>(b.date||"").localeCompare(a.date||""));
  else if(st.view==="notes")b.innerHTML=listGeneric("notes",d=>`<b>${esc(d.title)}</b><div class="mk-meta">${esc(optL(O.cat,d.cat))} ${d.areas?"· "+esc(d.areas):""} · ${esc(d.date||"")}</div><p>${esc((d.body||"").slice(0,200))}</p>${ctyH(d.countries)} ${tagsH(d.tags)}`,(a,b)=>(b.date||"").localeCompare(a.date||""));
  else if(st.view==="experiments")b.innerHTML=listGeneric("experiments",d=>`<b>${esc(d.title)}</b> <span class="tag">${esc(optL(O.status,d.status))}</span><div class="mk-meta">${esc(d.start||"")}${d.end?" → "+esc(d.end):""}${d.budget?" · "+fmtN(d.budget)+" "+esc(d.currency||""):""}</div><p>${esc((d.decision||d.result||d.hypothesis||"").slice(0,200))}</p>${tagsH(d.tags)}`,(a,b)=>(b.start||b.createdAt+"").localeCompare(a.start||a.createdAt+""));
  else b.innerHTML=analytics();
}
function listGeneric(key,inner,sorter){
  const rows=D[key].filter(matches).sort(sorter);
  if(!rows.length)return `<div class="empty"><div class="big">📝</div>${esc(X("لا توجد سجلات بعد","No entries yet"))}</div>`;
  return `<div class="mk-grid">${rows.map(d=>`<div class="mk-card" data-mk="view-doc:${key}:${d.id}">${inner(d)}</div>`).join("")}</div>`;
}
function listComp(){
  const rows=D.competitors.filter(matches).sort((a,b)=>(a.name||"").localeCompare(b.name||""));
  if(!rows.length)return `<div class="empty"><div class="big">🏁</div>${esc(X("لا يوجد منافسون بعد","No competitors yet"))}</div>`;
  return `<div class="mk-grid">${rows.map(c=>{const sn=D.snapshots.filter(s=>s.competitorId===c.id).sort((a,b)=>(b.month||"").localeCompare(a.month||""))[0];const ads=D.ads.filter(a=>a.competitorId===c.id).length;
   return `<div class="mk-card" data-mk="comp:${c.id}"><b>${esc(c.name)}</b> ${c.price?`<span class="tag">${esc(optL(O.price,c.price))}</span>`:""}
   <div class="mk-meta">${(c.services||[]).map(s=>esc(optL(O.services,s))).join(" · ")}</div><p>${esc((c.positioning||"").slice(0,140))}</p>${ctyH(c.countries)}
   <div class="mk-meta" style="margin-top:8px">${sn?`IG ${fmtN(sn.ig)} · FB ${fmtN(sn.fb)} · ${esc(sn.month)} · `:""}${ads} ${esc(X("إعلان","ads"))}</div></div>`;}).join("")}</div>`;
}
function link(v,pre){if(!v)return "—";const u=/^https?:/.test(v)?v:pre+v.replace(/^@/,"");return `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(v)}</a>`;}
function compPage(id){
  const c=D.competitors.find(x=>x.id===id);if(!c)return `<div class="empty">—</div>`;
  const sn=D.snapshots.filter(s=>s.competitorId===id).sort((a,b)=>(b.month||"").localeCompare(a.month||""));
  const ads=D.ads.filter(a=>a.competitorId===id).sort((a,b)=>(b.firstSeen||"").localeCompare(a.firstSeen||""));
  const kv=(k,v)=>v?`<div class="mk-kv"><span>${esc(k)}</span><div>${v}</div></div>`:"";
  return `<button class="btn" data-mk="back">‹ ${esc(X("رجوع","Back"))}</button>
  <div class="card mk-pad"><div class="mk-h"><h2>${esc(c.name)}</h2><span style="flex:1"></span>${canEdit()?`<button class="btn" data-mk="edit:competitors:${c.id}">✎ ${esc(X("تعديل","Edit"))}</button>`:""}${canDel()?`<button class="btn" data-mk="del:competitors:${c.id}">🗑</button>`:""}</div>
   ${kv("Instagram",link(c.instagram,"https://instagram.com/"))}${kv("Facebook",link(c.facebook,"https://facebook.com/"))}${kv("LinkedIn",link(c.linkedin,"https://linkedin.com/company/"))}${kv(X("الموقع","Website"),link(c.website,"https://"))}
   ${kv(X("الخدمات","Services"),(c.services||[]).map(s=>esc(optL(O.services,s))).join("، "))}${kv(X("المناطق","Areas"),ctyH(c.countries))}${kv(X("مستوى السعر","Price level"),esc(optL(O.price,c.price)))}
   ${kv(X("التموضع","Positioning"),esc(c.positioning||"").replace(/\n/g,"<br>"))}${kv(X("نقاط القوة","Strengths"),esc(c.strengths||"").replace(/\n/g,"<br>"))}${kv(X("نقاط الضعف","Weaknesses"),esc(c.weaknesses||"").replace(/\n/g,"<br>"))}${kv(X("ملاحظات","Notes"),esc(c.notes||"").replace(/\n/g,"<br>"))}</div>
  <div class="card mk-pad"><div class="mk-h"><h3>${esc(X("اللقطات الشهرية","Monthly snapshots"))}</h3><span style="flex:1"></span>${canEdit()?`<button class="btn" data-mk="addsub:snapshots:${id}">＋</button>`:""}</div>
   ${sn.length?`<div style="overflow-x:auto"><table class="mk-tb"><tr><th>${esc(X("الشهر","Month"))}</th><th>IG</th><th>FB</th><th>LI</th><th>${esc(X("بوستات","Posts"))}</th><th>${esc(X("تفاعل %","Eng. %"))}</th><th></th></tr>
   ${sn.map((s,i)=>{const p=sn[i+1];const d=(k)=>(p&&p[k]!=null&&p[k]!==""&&s[k]!=null&&s[k]!=="")?` <small class="${s[k]-p[k]>=0?"up":"dn"}">${s[k]-p[k]>=0?"+":""}${fmtN(s[k]-p[k])}</small>`:"";
   return `<tr><td>${esc(s.month)}</td><td>${fmtN(s.ig)}${d("ig")}</td><td>${fmtN(s.fb)}${d("fb")}</td><td>${fmtN(s.li)}${d("li")}</td><td>${fmtN(s.posts)}</td><td>${fmtN(s.eng)}</td><td>${canEdit()?`<a data-mk="edit:snapshots:${s.id}">✎</a> `:""}${canDel()?`<a data-mk="del:snapshots:${s.id}">✕</a>`:""}</td></tr>`;}).join("")}</table></div>`:`<div class="mk-meta">${esc(X("لا توجد لقطات بعد","No snapshots yet"))}</div>`}</div>
  <div class="card mk-pad"><div class="mk-h"><h3>${esc(X("سجل الإعلانات","Ad log"))}</h3><span style="flex:1"></span>${canEdit()?`<button class="btn" data-mk="addsub:ads:${id}">＋</button>`:""}</div>
   ${ads.length?`<div class="mk-grid">${ads.map(a=>`<div class="mk-card" data-mk="view-doc:ads:${a.id}"><b>${esc(optL(O.platform,a.platform))}</b> · ${esc(optL(O.format,a.format))} <span class="tag">${a.running?esc(X("شغّال","Running")):esc(X("متوقف","Stopped"))}</span>
   <div class="mk-meta">${esc(a.firstSeen||"")}</div><p>${esc((a.message||"").slice(0,160))}</p>${a.offer?`<div class="mk-meta">${esc(X("العرض","Offer"))}: ${esc(a.offer)}</div>`:""}${shotsH((a.shots||[]).slice(0,1))}</div>`).join("")}</div>`:`<div class="mk-meta">${esc(X("لا توجد إعلانات مسجّلة","No ads logged"))}</div>`}</div>`;
}
function analytics(){
  const rows=[["Leads, Plinth, March, All","45,266","98","40%","1,161"],["Leads, Plinth, Custom, LL","45,088","76","39%","1,503"],["LAL, Dyar","33,788","71","31%","1,536"],["LAL, Emaar ("+X("موقوفة","paused")+")","15,442","30","57%","908"],["LAL, Best Audiences ("+X("موقوفة","paused")+")","6,067","23","26%","1,011"]];
  return `<div class="card mk-pad"><h3>${esc(X("المرحلة الثانية — قريباً","Phase 2 — coming next"))}</h3><p class="mk-meta">${esc(X("النظرة العامة، الإعلانات المدفوعة، المحتوى العضوي، والـ Funnel (بيانات من الـ CRM + استيراد CSV). الأرقام التالية خط أساس مرجعي فقط.","Overview, paid ads, organic content and funnel (from CRM data + CSV import). The figures below are a reference baseline only."))}</p>
  <h4>${esc(X("Meta — 28 أغسطس إلى 26 نوفمبر 2026 (EGP)","Meta — Aug 28 to Nov 26, 2026 (EGP)"))}</h4><div style="overflow-x:auto"><table class="mk-tb"><tr><th>${esc(X("الحملة","Campaign"))}</th><th>${esc(X("الإنفاق","Spend"))}</th><th>${esc(X("ليدز","Leads"))}</th><th>${esc(X("عالي القيمة","High-value"))}</th><th>${esc(X("تكلفة الليد عالي القيمة","Cost / high-value lead"))}</th></tr>
  ${rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td>${r[4]}</td></tr>`).join("")}<tr style="font-weight:700"><td>${esc(X("الإجمالي","Total"))}</td><td>145,652</td><td>298</td><td>38%</td><td>1,278</td></tr></table></div>
  <p class="mk-meta">${esc(X("عضوي (30 نوفمبر 2026): إنستجرام 6,862 متابع، حوالي بوستين أسبوعياً، وصول 300–600 للبوست. فيسبوك 7,341 متابع (+114 خلال 90 يوم).","Organic (Nov 30, 2026): Instagram 6,862 followers, ~2 posts/week, reach 300–600 per post. Facebook 7,341 followers (+114 in 90 days)."))}</p>
  <p class="mk-meta">${esc(X("عميل عالي القيمة = فيلا أو تاون هاوس أو توين هاوس، أو أي عقار أكبر من 250 م². تكلفة العميل = الإنفاق ÷ الليدز بحالة Won.","High-value lead = villa, townhouse or twin house, or any property over 250 sqm. Cost per client = spend ÷ leads marked Won."))}</p></div>`;
}
// ---------- form ----------
let cur=null, shots=[];
function inputH(f,v){
  const id="mkf_"+f.k;
  switch(f.t){
   case "area":return `<textarea id="${id}" rows="${f.rows||3}">${esc(v||"")}</textarea>`;
   case "select":return `<select id="${id}"><option value=""></option>${f.o.map(o=>`<option value="${o[0]}"${v===o[0]?" selected":""}>${esc(X(o[1],o[2]))}</option>`).join("")}</select>`;
   case "multi":return `<div class="mk-multi" id="${id}">${f.o.map(o=>`<label><input type="checkbox" value="${o[0]}"${(v||[]).includes(o[0])?" checked":""}> ${esc(X(o[1],o[2]))}</label>`).join("")}</div>`;
   case "bool":return `<label class="mk-multi"><input type="checkbox" id="${id}"${v?" checked":""}> ${esc(X("نعم","Yes"))}</label>`;
   case "tags":return `<input id="${id}" value="${esc((v||[]).join(", "))}">`;
   case "shots":return `<div id="mkShots" class="mk-th"></div><input type="file" id="mkShotIn" accept="image/*" multiple>`;
   case "date":return `<input type="date" id="${id}" value="${esc(v||"")}">`;
   case "month":return `<input type="month" id="${id}" value="${esc(v||"")}">`;
   case "num":return `<input type="number" step="any" id="${id}" value="${v==null?"":esc(v)}">`;
   default:return `<input id="${id}" value="${esc(v||"")}">`;
  }
}
function drawShots(){const e=$("#mkShots");if(!e)return;e.innerHTML=shots.map((s,i)=>`<span class="mk-sh"><img src="${s}" alt=""><a data-mk="rmshot:${i}">✕</a></span>`).join("");}
function compress(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=rej;fr.onload=()=>{const im=new Image();im.onerror=rej;im.onload=()=>{
  const go=(mx,q)=>{const r=Math.min(1,mx/Math.max(im.width,im.height));const cv=document.createElement("canvas");cv.width=Math.round(im.width*r);cv.height=Math.round(im.height*r);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL("image/jpeg",q);};
  let o=go(1000,.7);if(o.length>230000)o=go(760,.6);res(o);};im.src=fr.result;};fr.readAsDataURL(file);});}
function openForm(key,doc,preset){
  const s=S[key];cur={key,doc,preset:preset||{}};shots=(doc&&doc.shots)?doc.shots.slice():[];
  const body=s.F.filter(f=>f.t!=="hidden").map(f=>{let v=doc?doc[f.k]:(f.def?f.def():undefined);if(!doc&&key==="ads"&&f.k==="running")v=true;
    return `<div class="field"><label>${esc(L(f))}${s.req===f.k?" *":""}</label>${inputH(f,v)}</div>`;}).join("");
  $("#mkFormTitle").textContent=(doc?X("تعديل: ","Edit: "):X("إضافة: ","Add: "))+X(s.t[0],s.t[1]);
  $("#mkFormBody").innerHTML=body+`<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="btn" data-mk="closeform">${esc(X("إلغاء","Cancel"))}</button><button class="btn btn-primary" data-mk="save">${esc(X("حفظ","Save"))}</button></div>`;
  $("#mkFormOv").classList.add("show");drawShots();
  const fi=$("#mkShotIn");if(fi)fi.onchange=async()=>{for(const f of [...fi.files]){if(shots.length>=3){toast(X("الحد الأقصى 3 صور","Max 3 images"));break;}try{shots.push(await compress(f));}catch(e){toast(X("تعذّر قراءة الصورة","Could not read image"));}}fi.value="";drawShots();};
}
function collect(s){const o={};s.F.forEach(f=>{if(f.t==="hidden")return;const e=document.getElementById("mkf_"+f.k);
  if(f.t==="shots"){o.shots=shots.slice();return;}if(!e)return;
  if(f.t==="multi")o[f.k]=[...e.querySelectorAll("input:checked")].map(x=>x.value);
  else if(f.t==="bool")o[f.k]=e.checked;
  else if(f.t==="tags")o[f.k]=e.value.split(/[,،]/).map(x=>x.trim()).filter(Boolean);
  else if(f.t==="num")o[f.k]=e.value===""?null:parseFloat(e.value);
  else o[f.k]=e.value.trim();});return o;}
async function save(){
  if(!canEdit()){toast(X("مفيش صلاحية","No permission"));return;}
  const s=S[cur.key],o=collect(s);if(s.req&&!o[s.req]){toast(X("أكمل الحقل المطلوب *","Fill the required field *"));return;}
  const col=C.db().collection(s.col),id=cur.doc?cur.doc.id:col.doc().id,u=C.user().name||"",now=Date.now();
  const data=Object.assign({},cur.doc||{},cur.preset,o,{id,updatedAt:now,updatedBy:u});if(!cur.doc){data.createdAt=now;data.createdBy=u;}
  if(JSON.stringify(data).length>900000){toast(X("الحجم كبير — قلّل الصور","Too large — remove some images"));return;}
  try{await col.doc(id).set(data);$("#mkFormOv").classList.remove("show");toast(X("تم الحفظ","Saved"));}catch(e){toast(X("تعذّر الحفظ: ","Save failed: ")+(e.code||e.message));}
}
function viewDoc(key,id){
  const d=D[key].find(x=>x.id===id);if(!d)return;const s=S[key];
  const rows=s.F.filter(f=>f.t!=="hidden"&&f.t!=="shots"&&d[f.k]!=null&&d[f.k]!==""&&!(Array.isArray(d[f.k])&&!d[f.k].length)).map(f=>{
    let v=d[f.k];if(f.t==="multi")v=(f.o===O.country?ctyH(v):v.map(x=>esc(optL(f.o,x))).join("، "));else if(f.t==="tags")v=tagsH(v);else if(f.t==="select")v=esc(optL(f.o,v));else if(f.t==="bool")v=v?"✓":"✗";else v=esc(String(v)).replace(/\n/g,"<br>");
    return `<div class="mk-kv"><span>${esc(L(f))}</span><div>${v}</div></div>`;}).join("");
  $("#mkFormTitle").textContent=key==="ads"?X("إعلان — ","Ad — ")+byName(d.competitorId):(d.title||d.name||"");
  $("#mkFormBody").innerHTML=rows+shotsH(d.shots)+`<div class="mk-meta" style="margin-top:10px">${esc(d.createdBy||"")} ${d.createdAt?"· "+new Date(d.createdAt).toISOString().slice(0,10):""}</div>
  <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px">${canDel()?`<button class="btn" data-mk="del:${key}:${id}">🗑 ${esc(X("حذف","Delete"))}</button>`:""}${canEdit()?`<button class="btn btn-primary" data-mk="edit:${key}:${id}">✎ ${esc(X("تعديل","Edit"))}</button>`:""}</div>`;
  $("#mkFormOv").classList.add("show");
  $("#mkFormBody").querySelectorAll("img[data-src]").forEach(im=>im.onclick=()=>{$("#mkImg").src=im.src;$("#mkImgOv").classList.add("show");});
}
async function del(key,id){
  if(!canDel())return;
  const extra=key==="competitors"?D.snapshots.filter(x=>x.competitorId===id).map(x=>["snapshots",x.id]).concat(D.ads.filter(x=>x.competitorId===id).map(x=>["ads",x.id])):[];
  if(!confirm(X("حذف نهائي؟ لا يمكن التراجع.","Delete permanently? This cannot be undone.")+(extra.length?X(`\n(سيُحذف معه ${extra.length} سجل مرتبط)`,`\n(${extra.length} linked records will also be deleted)`):"")))return;
  try{const b=C.db().batch();b.delete(C.db().collection(S[key].col).doc(id));extra.forEach(x=>b.delete(C.db().collection(S[x[0]].col).doc(x[1])));await b.commit();
    $("#mkFormOv").classList.remove("show");if(key==="competitors")st.cid=null;toast(X("تم الحذف","Deleted"));render();}catch(e){toast(X("تعذّر الحذف","Delete failed"));}
}
// ---------- bulk JSON ----------
let bulkPlan=null;
function openBulk(){bulkPlan=null;$("#mkFormTitle").textContent=X("إدخال JSON دفعة واحدة","Bulk entry (JSON)");
  $("#mkFormBody").innerHTML=`<p class="mk-meta">${esc(X('الصق JSON بالشكل: {"competitors":[…],"snapshots":[…],"ads":[…],"research":[…],"notes":[…],"experiments":[…]}. في snapshots وads استخدم "competitor":"اسم المنافس". السجلات المكرّرة بتتخطّى تلقائياً.','Paste JSON as: {"competitors":[…],"snapshots":[…],"ads":[…],"research":[…],"notes":[…],"experiments":[…]}. In snapshots and ads use "competitor":"name". Duplicates are skipped automatically.'))}</p>
  <textarea id="mkBulkTx" rows="12" style="width:100%;font-family:IBM Plex Mono,monospace;font-size:12px;direction:ltr"></textarea><div id="mkBulkOut" class="mk-meta" style="margin:8px 0"></div>
  <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-mk="bulkprev">${esc(X("معاينة","Preview"))}</button><button class="btn btn-primary" id="mkBulkGo" data-mk="bulkgo" disabled>${esc(X("استيراد","Import"))}</button></div>`;
  $("#mkFormOv").classList.add("show");}
const norm=(s)=>String(s||"").trim().toLowerCase();
function bulkPreview(){
  const out=$("#mkBulkOut"),go=$("#mkBulkGo");go.disabled=true;bulkPlan=null;let j;
  try{j=JSON.parse($("#mkBulkTx").value);}catch(e){out.textContent=X("JSON غير صالح: ","Invalid JSON: ")+e.message;return;}
  if(Array.isArray(j)){const g={};j.forEach(x=>{const k=x.type||x._type;if(k){(g[k]=g[k]||[]).push(x);}});j=g;}
  const plan=[],rep=[],idByName={};D.competitors.forEach(c=>idByName[norm(c.name)]=c.id);const newComp={};
  const clean=(key,it)=>{const s=S[key],o={};s.F.forEach(f=>{if(f.t==="hidden"||f.t==="shots")return;let v=it[f.k];if(v==null)return;
    if(f.t==="multi"||f.t==="tags"){if(typeof v==="string")v=v.split(/[,،]/).map(x=>x.trim()).filter(Boolean);if(!Array.isArray(v))return;}
    else if(f.t==="num"){v=parseFloat(v);if(isNaN(v))return;}else if(f.t==="bool"){v=v===true||/^(true|yes|1|نعم)$/i.test(String(v));}else v=String(v);o[f.k]=v;});return o;};
  const dupKey={research:d=>norm(d.title)+"|"+(d.date||""),notes:d=>norm(d.title)+"|"+(d.date||""),experiments:d=>norm(d.title),competitors:d=>norm(d.name),
    snapshots:d=>d.competitorId+"|"+d.month,ads:d=>d.competitorId+"|"+d.firstSeen+"|"+norm(d.message).slice(0,40)};
  const seen={};Object.keys(dupKey).forEach(k=>{seen[k]=new Set(D[k].map(dupKey[k]));});
  ["competitors","snapshots","ads","research","notes","experiments"].forEach(key=>{let add=0,skip=0,bad=0;(j[key]||[]).forEach(it=>{
    const o=clean(key,it||{});const s=S[key];if(!o||!o[s.req]){bad++;return;}
    if(key==="snapshots"||key==="ads"){const nm=norm(it.competitor);let id=idByName[nm]||newComp[nm];if(!id){bad++;return;}o.competitorId=id;}
    const dk=dupKey[key](o);if(seen[key].has(dk)){skip++;return;}seen[key].add(dk);
    if(key==="competitors"){const id=C.db().collection(s.col).doc().id;newComp[norm(o.name)]=id;o.id=id;}
    plan.push({key,o});add++;});
    if(add+skip+bad)rep.push(`${X(s_t(key),s_te(key))}: +${add}${skip?` · ${X("متخطّى","skipped")} ${skip}`:""}${bad?` · ${X("غير صالح","invalid")} ${bad}`:""}`);});
  out.innerHTML=rep.length?rep.map(esc).join("<br>"):esc(X("لا يوجد سجلات","No records"));
  if(plan.length){bulkPlan=plan;go.disabled=false;}
}
const s_t=k=>({competitors:"المنافسون",snapshots:"اللقطات",ads:"الإعلانات",research:"الأبحاث",notes:"ملاحظات السوق",experiments:"التجارب"})[k];
const s_te=k=>({competitors:"Competitors",snapshots:"Snapshots",ads:"Ads",research:"Research",notes:"Market notes",experiments:"Experiments"})[k];
async function bulkGo(){
  if(!bulkPlan||!canEdit())return;const u=C.user().name||"",now=Date.now();
  try{for(let i=0;i<bulkPlan.length;i+=400){const b=C.db().batch();bulkPlan.slice(i,i+400).forEach(p=>{const col=C.db().collection(S[p.key].col);const id=p.o.id||col.doc().id;b.set(col.doc(id),Object.assign({},p.o,{id,createdAt:now,createdBy:u,updatedAt:now,updatedBy:u}));});await b.commit();}
    toast(X("تم استيراد ","Imported ")+bulkPlan.length);bulkPlan=null;$("#mkFormOv").classList.remove("show");}catch(e){toast(X("تعذّر الاستيراد: ","Import failed: ")+(e.code||e.message));}
}
// ---------- events ----------
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-mk]");if(!a)return;const p=a.dataset.mk.split(":"),act=p[0];
  if(act==="go"){setMode(p[1]);}
  else if(act==="view"){st.view=p[1];st.cid=null;st.q="";render();}
  else if(act==="comp"){st.cid=p[1];renderBody();window.scrollTo(0,0);}
  else if(act==="back"){st.cid=null;render();}
  else if(act==="add"){openForm(p[1],null);}
  else if(act==="addsub"){openForm(p[1],null,{competitorId:p[2]});}
  else if(act==="edit"){const d=D[p[1]].find(x=>x.id===p[2]);if(d)openForm(p[1],d);}
  else if(act==="view-doc"){viewDoc(p[1],p[2]);}
  else if(act==="del"){del(p[1],p[2]);}
  else if(act==="save"){save();}
  else if(act==="closeform"){$("#mkFormOv").classList.remove("show");}
  else if(act==="rmshot"){shots.splice(+p[1],1);drawShots();}
  else if(act==="bulk"){openBulk();}
  else if(act==="bulkprev"){bulkPreview();}
  else if(act==="bulkgo"){bulkGo();}
  else if(act==="img"){$("#mkImg").src=a.src;$("#mkImgOv").classList.add("show");}
});
})();