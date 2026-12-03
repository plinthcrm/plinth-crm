  // ── فلتر الكامبين / آخر N يوم + ترتيب القائمة ──
  const recvTs=l=>{if(l.receivedDate){const tm=/^\d{1,2}:\d{2}/.test(l.receivedTime||"")?String(l.receivedTime).slice(0,5).padStart(5,"0"):"00:00";const v=Date.parse(l.receivedDate+"T"+tm);if(!isNaN(v))return v;}return l.createdAt||0;};
  function leadSorter(k){
    const key={updated:l=>l.updatedAt||0,recv_desc:recvTs,recv_asc:recvTs,created:l=>l.createdAt||0,outreach:l=>l.lastOutreachAt||0,touch_old:l=>lastTouch(l)||l.createdAt||0,
      followup:l=>l.nextFollowUp?new Date(l.nextFollowUp+"T00:00:00").getTime():9e15}[k]||(l=>l.updatedAt||0);
    if(k==="name")return(a,b)=>(a.name||"").localeCompare(b.name||"");
    const asc=["recv_asc","touch_old","followup"].includes(k);
    return(a,b)=>asc?key(a)-key(b):key(b)-key(a);}
  let leadBarLang=null;
  function ensureLeadBar(){
    const en=isEn(),bar=document.getElementById("leadExtraBar");if(!bar)return;
    const sig=en+"|"+campaigns.length+"|"+leads.length;
    if(leadBarLang===sig)return;
    const keep={f:(document.getElementById("rgFrom")||{}).value||"",t:(document.getElementById("rgTo")||{}).value||"",c:(document.getElementById("campFilter")||{}).value||"",d:(document.getElementById("regDays")||{}).value||"",s:(document.getElementById("sortSel")||{}).value||"updated"};
    leadBarLang=sig;
    const ids=[...new Set(leads.map(l=>l.campaignId).filter(Boolean))];
    const sortOpts=[["updated","آخر تحديث","Last updated"],["recv_desc","تاريخ الإرسال: الأحدث ← الأقدم","Sent date: newest → oldest"],["recv_asc","تاريخ الإرسال: الأقدم ← الأحدث","Sent date: oldest → newest"],["created","تاريخ التسجيل في السيستم","Date added to CRM"],["outreach","آخر رسالة مبعوتة","Last message sent"],["touch_old","الأقدم تواصلاً","Longest without contact"],["followup","أقرب موعد متابعة","Nearest follow-up"],["name","الاسم (أ ← ي)","Name (A → Z)"]];
    bar.innerHTML=`<select class="filter" id="campFilter"><option value="">${en?"All campaigns":"كل الكامبينات"}</option><option value="__none__">${en?"No campaign":"بدون كامبين"}</option>${ids.map(i=>`<option value="${esc(i)}">${esc(campLabel(i))}</option>`).join("")}</select>
      <span style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--ink-soft)">${en?"Registered in last":"سجّلوا في آخر"}<input type="number" id="regDays" min="1" placeholder="—" style="width:64px;padding:7px 8px">${en?"days":"يوم"}</span>
      <span style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--ink-soft)">${en?"or from":"أو من"}<input type="date" id="rgFrom" style="width:auto;padding:6px 8px">${en?"to":"إلى"}<input type="date" id="rgTo" style="width:auto;padding:6px 8px"></span>
      <button class="icon-btn" data-rd="1">${en?"Today":"النهارده"}</button><button class="icon-btn" data-rd="7">7</button><button class="icon-btn" data-rd="14">14</button><button class="icon-btn" data-rd="30">30</button><button class="icon-btn" data-rd="">✕</button>
      <select class="filter" id="sortSel" title="${en?"Sort":"ترتيب"}">${sortOpts.map(o=>`<option value="${o[0]}">↕ ${en?o[2]:o[1]}</option>`).join("")}</select>
      <span id="metaChip" class="chip" style="display:none;background:#E7F0FB;color:#1F5FA8;gap:6px;align-items:center"></span><span id="leadsInfo" class="muted num" style="font-size:12.5px"></span>`;
    try{renderMetaChip();}catch(e){}
    document.getElementById("campFilter").value=keep.c;document.getElementById("regDays").value=keep.d;document.getElementById("rgFrom").value=keep.f;document.getElementById("rgTo").value=keep.t;
    document.getElementById("rgFrom").onchange=renderLeads;document.getElementById("rgTo").onchange=renderLeads;document.getElementById("sortSel").value=keep.s;
    document.getElementById("campFilter").onchange=renderLeads;document.getElementById("sortSel").onchange=renderLeads;document.getElementById("regDays").oninput=renderLeads;
    bar.querySelectorAll("[data-rd]").forEach(b=>b.onclick=()=>{document.getElementById("regDays").value=b.dataset.rd;if(b.dataset.rd===""){document.getElementById("rgFrom").value="";document.getElementById("rgTo").value="";}renderLeads();});}
  function renderLeads(){
    ensureLeadBar();
    const obBtn=document.getElementById("outreachBtn");if(obBtn)obBtn.style.display=canAddNotes()?"":"none";
    const q=$("#searchInput").value.trim().toLowerCase();
    const sf=$("#statusFilter").value, of=$("#ownerFilter").value, srcf=$("#sourceFilter").value, qf=$("#qualityFilter").value, bf=$("#budgetFilter")?.value||"";
    const cf=(document.getElementById("campFilter")||{}).value||"",rd=parseInt((document.getElementById("regDays")||{}).value,10)||0,sortK=(document.getElementById("sortSel")||{}).value||"updated";
    let rdFrom=rd>0?ymdLocal(Date.now()-(rd-1)*864e5):"";
    const gF=(document.getElementById("rgFrom")||{}).value||"",gT=(document.getElementById("rgTo")||{}).value||"";
    if(gF&&gF>rdFrom)rdFrom=gF;
    const hideTerminal=document.getElementById("hideTerminalCheck")?.checked;
    const lookalike=document.getElementById("lookalikeCheck")?.checked;
    const LOOKALIKE_POOL=["contacted","qualified","site_visit","pricing","quoted","negotiation","won"]; // مراحل تدل على اهتمام حقيقي
    // chip
    const chip=$("#quickChip");
    const chipParts=[];
    if(quickFilter)chipParts.push(`<span class="chip" style="background:var(--clay);color:#fff;font-size:13px;padding:7px 12px;cursor:pointer" onclick="applyQuick(null)">✕ ${quickLabel(quickFilter)}</span>`);
    if(drill)chipParts.push(`<span class="chip" style="background:var(--sage);color:#fff;font-size:13px;padding:7px 12px;cursor:pointer" onclick="clearDrill()">✕ ${esc(drill.label)}</span>`);
    chip.style.display=chipParts.length?"block":"none";chip.innerHTML=chipParts.join(" ");
    let list=leads.filter(l=>{
      if(!passQuick(l))return false;
      if(!passDrill(l))return false;
      if(bf&&!passBudget(l,bf))return false;
      {const pf=($("#projFilter")||{}).value||"";if(pf){const st=l.projectSubtype||"",ar=String(l.area||""),an=/^\d{3,4}$/.test(ar)?parseInt(ar,10):0;const hv=["فيلا","تاون هاوس","توين هاوس"].includes(st)||ar==="250–380"||ar==="380+"||an>250;if(pf==="__hv"?!hv:st!==pf)return false;}}
      // hide terminal (cancelled/lost) unless specifically filtered
      if(hideTerminal&&!sf&&!drill&&bf!=="budget_reason"&&TERMINAL.includes(l.status)&&l.status!=="won")return false;
      // lookalike pool
      if(lookalike&&(l.status==="dead_pool"||!(LOOKALIKE_POOL.includes(normStatus(l.status))||qPositive(l))))return false;
      if(sf&&l.status!==sf)return false; if(of&&l.owner!==of)return false; if(srcf&&l.source!==srcf)return false;
      if(qf&&!qHas(l,qf))return false;
      if(cf==="__none__"){if(l.campaignId)return false;}else if(cf&&l.campaignId!==cf)return false;
      if(rdFrom||gT){const dd=l.receivedDate||ymdLocal(l.createdAt);if(rdFrom&&dd<rdFrom)return false;if(gT&&dd>gT)return false;}
      if(q&&!((l.name||"").toLowerCase().includes(q)||(l.phone||"").includes(q)||(l.compound||"").toLowerCase().includes(q)||(l.extId||"").toLowerCase().includes(q)||(l.notes||[]).some(n=>String((n&&n.text)||"").toLowerCase().includes(q))))return false;
      return true;
    }).sort(leadSorter(sortK));
    const li=document.getElementById("leadsInfo");if(li)li.textContent=list.length+(isEn()?" clients":" عميل")+((rdFrom||gT)?(isEn()?" · from ":" · من ")+(rdFrom||"…")+(isEn()?" to ":" إلى ")+(gT||(isEn()?"today":"النهارده")):"");
    const el=$("#leadList");
    if(!leads.length){el.innerHTML=`<div class="empty"><div class="big">📋</div><p>ابدأ بتسجيل أول عميل، أو ارفع شيت إكسيل.</p><button class="btn btn-primary" style="margin-top:16px" onclick="openForm()">＋ عميل جديد</button></div>`;return;}
    if(!list.length){el.innerHTML='<div class="empty"><div class="big">🔍</div><p>مفيش نتائج.</p></div>';return;}
    el.innerHTML=list.map(l=>{const s=stById(l.status),di=dueInfo(l.nextFollowUp),src=srcById(l.source),ql=qById(l.quality);
      const proj=[l.projectCategory?catLabel(l.projectCategory):null,l.projectSubtype?subLabel(l.projectSubtype):null].filter(Boolean).join(" · ");
      const ov=stageOverdue(l);
      return `<div class="lead" style="border-inline-start-color:${s.c}" onclick="openDetail('${l.id}')">
        <div class="l-top"><div><div class="l-name">${esc(l.name)}</div>
          <div class="l-meta">${l.phone?`<span>📞 ${esc(l.phone)}${l.phoneVerified?' ✓':''}</span>`:""}${l.email?`<span>✉</span>`:""}${src?`<span>${src.i} ${esc(L(src))}</span>`:""}${l.compound?`<span>🏛 ${esc(l.compound)}</span>`:""}${l.metaLeadgenId?`<span class="chip" style="background:#E7F0FB;color:#1F5FA8;font-size:10px;padding:1px 6px">Meta</span>`:""}</div></div>
          <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">
            <span class="chip" style="background:${s.c}1A;color:${s.c}">${L(s)}</span>
            ${ov?`<span class="chip chip-overdue" style="font-size:10.5px" title="${esc(ov.hint||"")}">⏳ ${t("rotting")} ${ov.over}${isEn()?"d":"ي"}</span>`:""}
            ${qChips(l,"chip","10.5px")}</div></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">
          ${proj?`<span class="tag">${esc(proj)}</span>`:""}${l.area?`<span class="tag">${esc(l.area)} ${esc(l.areaUnit||"م²")}</span>`:""}
          ${(l.services||[]).slice(0,2).map(s=>`<span class="tag">${esc(svcDisplayByKey(s))}</span>`).join("")}${(l.services||[]).length>2?`<span class="tag">+${l.services.length-2}</span>`:""}</div>
        <div class="l-foot"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="l-val num">${canSeeValue()?(l.value?fmt(l.value)+" "+l.currency:"—"):""}</span>
          ${l.owner?`<span class="muted" style="font-size:12.5px">👤 ${esc(ownerLabel(l.owner))}</span>`:""}
          ${l.driveLink?`<span class="muted" style="font-size:12.5px">🔗</span>`:""}
          ${(l.notes||[]).length?`<span class="muted" style="font-size:12.5px">💬 ${l.notes.length}</span>`:""}</div>
          ${di?`<span class="due-flag ${di.cls}">${di.txt}</span>`:""}</div></div>`;}).join("");
  }

  // ---- form ----
  function fillSel(el,arr,sel){el.innerHTML=arr.map(o=>`<option ${o===sel?"selected":""}>${o}</option>`).join("");}
  function renderServices(sel){formServices=sel.slice();$("#f-services").innerHTML=SERVICES.map(s=>`<span class="pill ${formServices.includes(s.k)?"on":""}" data-s="${esc(s.k)}">${esc(svcLabel(s))}</span>`).join("");
    $$("#f-services .pill").forEach(p=>p.onclick=()=>{const v=p.dataset.s;if(formServices.includes(v))formServices=formServices.filter(x=>x!==v);else formServices.push(v);renderServices(formServices);});}
  function renderCats(cat,sub){
    $("#f-cat").innerHTML=`<option value="">${t("chooseSub")}</option>`+Object.entries(CATS).map(([k,v])=>`<option value="${k}" ${k===cat?"selected":""}>${catLabel(k)}</option>`).join("");
    renderSubs(cat,sub);
    $("#f-cat").onchange=()=>renderSubs($("#f-cat").value,"");
  }
  function renderSubs(cat,sub){const subs=CATS[cat]?CATS[cat].subs:[];
    $("#f-sub").innerHTML=subs.length?`<option value="">${t("chooseSub")}</option>`+subs.map(s=>`<option value="${esc(s)}" ${s===sub?"selected":""}>${esc(subLabel(s))}</option>`).join(""):`<option value="">${t("pickCatFirst")}</option>`;}
  function renderCampaignSel(sel){
    const opts=campaigns.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?"selected":""}>[${c.platform}] #${esc(c.id)}${c.name?" — "+esc(c.name):""}</option>`).join("");
    $("#f-campaign").innerHTML=opts+`<option value="__new" ${sel==="__new"?"selected":""}>${t("newCampaign")}</option>`;
    if(!campaigns.length&&sel!=="__new")$("#f-campaign").value="__new";
    toggleCampAdd();
  }
  function toggleCampAdd(){$("#campAdd").style.display=$("#f-campaign").value==="__new"?"block":"none";}
  function setStatus(active){$("#f-status").value=active;
    $("#f-status-pills").innerHTML=STATUSES.map(s=>`<span class="pill status ${s.k===active?"on":""}" style="${s.k===active?`background:${s.c}`:""}" data-st="${s.k}">${L(s)}</span>`).join("");
    $$("#f-status-pills .pill").forEach(p=>p.onclick=()=>setStatus(p.dataset.st));
    const wrap=$("#cancelReasonWrap");if(wrap)wrap.style.display=active==="cancelled"?"block":"none";
    const lwrap=$("#lostReasonWrap");if(lwrap)lwrap.style.display=active==="lost"?"block":"none";
    const mwrap=$("#meetingTypeWrap");if(mwrap)mwrap.style.display=active==="site_visit"?"block":"none";}
  function setMeetingType(active){$("#f-meetingtype").value=active||"";
    $("#f-meetingtype-pills").innerHTML=MEETING_TYPES.map(m=>`<span class="pill ${m.k===active?"on":""}" style="${m.k===active?"background:#6B8E5A":""}" data-mt="${m.k}">${m.i} ${L(m)}</span>`).join("");
    $$("#f-meetingtype-pills .pill").forEach(p=>p.onclick=()=>setMeetingType(p.dataset.mt));}
  function setQuality(arr){arr=Array.isArray(arr)?arr:(arr?[arr]:[]);$("#f-quality").value=arr.join(",");
    $("#f-quality-pills").innerHTML=QUALITY.map(q=>{const on=arr.includes(q.k);return `<span class="pill ${on?"on":""}" style="${on?`background:${q.c}`:""}" data-q="${q.k}">${L(q)}</span>`;}).join("");
    $$("#f-quality-pills .pill").forEach(p=>p.onclick=()=>{const k=p.dataset.q;let n=arr.includes(k)?arr.filter(x=>x!==k):arr.concat(k);
      if(!arr.includes(k)){ if(POS_Q.includes(k))n=n.filter(x=>!NEG_Q.includes(x)); else if(NEG_Q.includes(k))n=n.filter(x=>!POS_Q.includes(x)); }
      setQuality(n);});}

  window.openForm=function(id){
    if(!canEdit()){toast("التعديل للـ Admin بس");return;}
    const ed=!!id, l=ed?leads.find(x=>x.id===id):{};
    $("#formTitle").textContent=ed?t("editLeadData"):t("newLeadTitle");
    $("#f-id").value=ed?id:"";
    $("#f-name").value=l.name||"";$("#f-phone").value=l.phone||"";
    $("#f-phone2").value=l.phone2||"";
    $("#f-verified").checked=!!l.phoneVerified;$("#f-email").value=l.email||"";
    $("#f-rdate").value=l.receivedDate||(ed?"":todayStr());
    $("#f-rtime").value=l.receivedTime||(ed?"":nowHM());
    $("#f-owner").innerHTML=OWNERS.map(o=>`<option value="${esc(o)}" ${o===(l.owner||OWNERS[0])?"selected":""}>${esc(ownerLabel(o))}</option>`).join("");
    $("#f-source").innerHTML=SOURCES.map(s=>`<option value="${s.k}" ${s.k===l.source?"selected":""}>${s.i} ${L(s)}</option>`).join("");
    $("#f-source").onchange=onSourceChange;
    renderServices(l.services||[]);
    renderCats(l.projectCategory||"",l.projectSubtype||"");
    $("#f-area").value=l.area||"";if($("#f-area-unit"))$("#f-area-unit").value=l.areaUnit||"م²";$("#f-location").value=l.location||"";$("#f-district").value=l.district||"";$("#f-compound").value=l.compound||"";
    $("#f-value").value=l.value||"";$("#f-currency").value=l.currency||"EGP";
    const vw=document.getElementById("valueFieldsWrap");if(vw)vw.style.display=canSeeValue()?"":"none";
    $("#f-followup").value=l.nextFollowUp||"";
    $("#f-quotestart").value=l.quoteStartDate||"";$("#f-quotesubmit").value=l.quoteSubmitDate||"";
    $("#f-drive").value=l.driveLink||"";$("#f-pain").value=l.painPoints||"";$("#f-plus").value=l.ourPlus||"";
    $("#f-adname").value=l.adName||"";$("#f-adset").value=l.adsetName||"";
    $("#f-note").value="";$("#firstNoteWrap").style.display=ed?"none":"block";
    setStatus(l.status||"new");setQuality(qTags(l));setMeetingType(l.meetingType||"");
    const bfEl=$("#f-budgetFit");if(bfEl)bfEl.value=l.budgetFit||"unknown";
    const jbEl=$("#f-job");if(jbEl)jbEl.value=l.job||"";
    const rsEl=$("#f-residence");if(rsEl)rsEl.value=l.residence||"";
    const crEl=$("#f-cancelReason");if(crEl)crEl.value=LEGACY_CANCEL_REASON[l.cancelReason]||l.cancelReason||"";
    const lrEl=$("#f-lostReason");if(lrEl)lrEl.value=LEGACY_LOST_REASON[l.lostReason]||l.lostReason||"";
    onSourceChange(); if(ed&&l.campaignId)renderCampaignSel(l.campaignId);
    $("#deleteLeadBtn").style.display=ed?"inline-flex":"none";
    $("#formOverlay").classList.add("show");$(".modal-b").scrollTop=0;
  };
  function onSourceChange(){const s=srcById($("#f-source").value);
    if(s&&s.camp){$("#campaignWrap").style.display="block";$("#adWrap").style.display="grid";renderCampaignSel($("#f-campaign").value||(campaigns[0]?campaigns[0].id:"__new"));}
    else {$("#campaignWrap").style.display="none";$("#adWrap").style.display="none";}}
  $("#f-campaign").onchange=toggleCampAdd;
  $("#ncAddBtn").onclick=async()=>{
    const idv=$("#nc-id").value.trim();if(!idv){toast("اكتب Campaign ID");return;}
    if(campaigns.length>=10){toast("الحد 10 كامبينات");return;}
    if(campaigns.find(c=>c.id===idv)){toast("الـ ID موجود قبل كده");return;}
    await putCampaign({id:idv,platform:$("#nc-platform").value,name:$("#nc-name").value.trim()});
    $("#nc-id").value="";$("#nc-name").value="";renderCampaignSel(idv);toast("تمت إضافة الكامبين");
  };

  $("#saveLeadBtn").onclick=async function(){
    const name=$("#f-name").value.trim();if(!name){toast("اكتب اسم العميل");$("#f-name").focus();return;}
    const id=$("#f-id").value, src=$("#f-source").value;
    let campId=null;
    if(srcById(src)&&srcById(src).camp){const cv=$("#f-campaign").value;campId=cv==="__new"?null:cv;}
    const data={name,phone:$("#f-phone").value.trim(),phone2:$("#f-phone2").value.trim()||null,phoneVerified:$("#f-verified").checked,email:$("#f-email").value.trim(),
      receivedDate:$("#f-rdate").value||null,receivedTime:$("#f-rtime").value||null,
      owner:$("#f-owner").value,source:src,campaignId:campId,
      services:formServices.slice(),projectCategory:$("#f-cat").value,projectSubtype:$("#f-sub").value,
      area:$("#f-area").value,areaUnit:$("#f-area-unit").value||"م²",location:$("#f-location").value.trim(),district:$("#f-district").value.trim(),compound:$("#f-compound").value.trim(),
      value:$("#f-value").value,currency:$("#f-currency").value,status:$("#f-status").value,nextFollowUp:$("#f-followup").value||null,
      driveLink:$("#f-drive").value.trim(),painPoints:$("#f-pain").value.trim(),ourPlus:$("#f-plus").value.trim(),
      cancelReason:$("#f-status").value==="cancelled"?($("#f-cancelReason").value||null):null,
      lostReason:$("#f-status").value==="lost"?($("#f-lostReason").value||null):null,
      adName:$("#f-adname").value.trim(),adsetName:$("#f-adset").value.trim(),
      quality:qPrimary(($("#f-quality").value||"").split(",").filter(Boolean)),qualityTags:($("#f-quality").value||"").split(",").filter(Boolean),meetingType:$("#f-status").value==="site_visit"?($("#f-meetingtype").value||null):null,quoteStartDate:$("#f-quotestart").value||null,quoteSubmitDate:$("#f-quotesubmit").value||null,
      budgetFit:$("#f-budgetFit")?.value||"unknown",job:$("#f-job")?.value.trim()||null,residence:$("#f-residence")?.value.trim()||null,
      updatedAt:Date.now()};
    // تتبع وقت دخول المرحلة (للـ SLA)
    {const prev=id?leads.find(x=>x.id===id):null;
     if(!prev||normStatus(prev.status)!==normStatus(data.status))data.stageChangedAt=Date.now();
     else data.stageChangedAt=prev.stageChangedAt||prev.updatedAt||Date.now();}
    {const prevL=id?leads.find(x=>x.id===id):null;
     const changed=!prevL||dupKeys(prevL).join("|")!==dupKeys(data).join("|");
     if(changed){const d=findDups(data,id);
       if(d.strong.length||d.weak.length){
         const msg=(d.strong.length?"⚠ العميل ده مكرر على الأغلب (نفس الرقم/الإيميل):\n"+d.strong.slice(0,5).map(dupLine).join("\n"):"")+
           (d.weak.length?(d.strong.length?"\n\n":"")+"ℹ في عميل بنفس الاسم برقم مختلف:\n"+d.weak.slice(0,5).map(dupLine).join("\n"):"")+
           "\n\nOK = احفظ برضه كعميل منفصل\nCancel = ارجع وافتح العميل الموجود (أو استخدم زر دمج)";
         if(!confirm(msg)){const f=(d.strong[0]||d.weak[0]);toast("لم يتم الحفظ — العميل الموجود: "+(f.name||""));return;}}}}
    let target;
    if(id){
      const existing=leads.find(x=>x.id===id);
      const prevSnapshot=existing?JSON.parse(JSON.stringify(existing)):null; // نسخة منفصلة قبل التعديل، عشان putLead تقدر تقارن القديم بالجديد صح
      target=Object.assign(existing,data);
      target.__prevSnapshot=prevSnapshot;
    }
    else{const note=$("#f-note").value.trim();target={id:uid(),createdAt:Date.now(),notes:note?[{id:uid(),ts:Date.now(),kind:"note",text:note}]:[],...data};}
    await putLead(target);
    $("#formOverlay").classList.remove("show"); // close edit form only
    if(id&&currentDetailId===id){renderDetail();} // return to the detail screen behind it
    else{$("#detailOverlay").classList.remove("show");}
    renderAll();toast(id?"تم التحديث":"تم تسجيل العميل");
  };
  $("#deleteLeadBtn").onclick=async function(){
    if(!canDelete()){toast("الحذف للـ Admin بس");return;}
    const id=$("#f-id").value;if(!confirm("حذف العميل نهائيًا؟"))return;
    await removeLead(id);closeAll();renderAll();toast("تم الحذف");};
