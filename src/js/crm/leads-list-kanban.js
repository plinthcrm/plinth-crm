  // ---- Drill-down من التقرير للعملاء ----
  let drill=null;
  const DRILL_FN={
    cancel:(l,v)=>l.status==="cancelled"&&cancelReasonDisplay(l.cancelReason)===v,
    lost:(l,v)=>l.status==="lost"&&lostReasonDisplay(l.lostReason)===v,
    quality:(l,v)=>qHas(l,v),
    cat:(l,v)=>!!l.projectCategory&&catLabel(l.projectCategory)===v,
    svc:(l,v)=>(l.services||[]).some(x=>svcDisplayByKey(x)===v),
    src:(l,v)=>(srcById(l.source)?L(srcById(l.source)):(isEn()?"Unspecified":"غير محدد"))===v,
    camp:(l,v)=>l.campaignId===v,
    owner:(l,v)=>l.owner===v};
  const DRILL_TITLE={cancel:"cancelReasons",lost:"lostReasons",quality:"leadQuality",cat:"projectClassification",svc:"servicesRequested",src:"leadSources",camp:"campaign",owner:"responsible"};
  function passDrill(l){return !drill||(DRILL_FN[drill.kind](l,drill.val)&&(drill.kind==='tier'||filterByReportScope(l)));}
  window.goDrill=function(kind,val){
    if(!DRILL_FN[kind])return;
    const shown=kind==="tier"?(()=>{const z=TIERS.find(q=>q.k===val);return z?(isEn()?z.e:z.t):val;})():kind==="quality"?(qById(val)?L(qById(val)):val):kind==="camp"?campLabel(val):kind==="owner"?ownerLabel(val):val;
    drill={kind,val,label:String(kind==="tier"?(isEn()?"Re-engagement":"إعادة التواصل"):(t(DRILL_TITLE[kind])||"")).replace(/\s*\(.*\)$/,"")+": "+shown};
    quickFilter=null;
    ["searchInput","statusFilter","ownerFilter","sourceFilter","qualityFilter","budgetFilter","projFilter","campFilter","regDays","rgFrom","rgTo"].forEach(id=>{const e=document.getElementById(id);if(e)e.value="";});
    const htc=document.getElementById("hideTerminalCheck");if(htc)htc.checked=false;
    const lac=document.getElementById("lookalikeCheck");if(lac)lac.checked=false;
    $$('nav.tabs button').forEach(x=>x.classList.remove("active"));document.querySelector('nav.tabs button[data-tab="leads"]')?.classList.add("active");
    $$('.view').forEach(v=>v.classList.remove("active"));$("#tab-leads")?.classList.add("active");window.scrollTo(0,0);
    renderLeads();
  };
  window.clearDrill=function(){drill=null;const htc=document.getElementById("hideTerminalCheck");if(htc)htc.checked=true;renderLeads();};
  const NO_RESP_REASONS=["متابعة طويلة دون رد","مفيش رد بعد محاولات متكررة","مذكور في الملاحظات","أخرى","أخرى — مذكورة في الملاحظات"];
  const isClosedLost=l=>["lost","cancelled"].includes(l.status);
  const TIERS=[
    {k:"A",ic:"🔥",t:"مراحل متقدمة",e:"Advanced stages",d:"مؤهل ← تفاوض / مؤجّل",de:"Qualified → negotiation / on hold",a:"مكالمة شخصية من المسؤول هذا الأسبوع",ae:"Personal call by the owner this week",live:true,
      fn:l=>isActive(l)&&["qualified","site_visit","pricing","quoted","negotiation","on_hold"].includes(normStatus(l.status))},
    {k:"B",ic:"💬",t:"تم التعارف",e:"Contacted",d:"اتعرفنا عليهم ومفيش تقدم",de:"Contacted, no progress",a:"رسالة واتساب ثم مكالمة",ae:"WhatsApp message, then a call",live:true,
      fn:l=>isActive(l)&&normStatus(l.status)==="contacted"},
    {k:"C",ic:"📞",t:"جديد / مردّش",e:"New / No answer",d:"محتاجين أول تواصل أو محاولات تانية",de:"Need first contact or retries",a:"واتساب + محاولتين في أفضل الأوقات",ae:"WhatsApp + 2 attempts at best times",live:true,
      fn:l=>isActive(l)&&["new","no_answer"].includes(normStatus(l.status))},
    {k:"D",ic:"♻",t:"إلغاء قابل للاسترجاع",e:"Recoverable cancelled",d:"اتلغوا بسبب عدم الرد وأقل من 3 محاولات",de:"Cancelled for no response, under 3 attempts",a:"رسالة إعادة تنشيط واحدة",ae:"One reactivation message",
      fn:l=>l.status==="cancelled"&&(!l.cancelReason||NO_RESP_REASONS.includes(l.cancelReason)||LEGACY_CANCEL_REASON[l.cancelReason]&&NO_RESP_REASONS.includes(LEGACY_CANCEL_REASON[l.cancelReason]))&&(l.notes||[]).filter(n=>n.kind==="call").length<3},
    {k:"E",ic:"💰",t:"ميزانية / سعر",e:"Budget / price",d:"اتلغوا أو خسروا بسبب الميزانية أو السعر",de:"Cancelled or lost over budget/price",a:"عرض خدمة أخف (3D / استشارة)",ae:"Offer a lighter service (3D / consultation)",
      fn:l=>isClosedLost(l)&&passBudget(l,"budget_reason")},
    {k:"F",ic:"🎯",t:"Look-alike (مهتم/محتمل ومقفول)",e:"Look-alike (interested/potential, closed)",d:"قاعدة Custom Audience على Meta",de:"Custom Audience base for Meta",a:"تنزيل وتحميل على Meta Ads",ae:"Download and upload to Meta Ads",
      fn:l=>isClosedLost(l)&&qPositive(l)}];
  DRILL_FN.tier=(l,v)=>{const t0=TIERS.find(x=>x.k===v);return !!t0&&t0.fn(l);};
  DRILL_TITLE.tier="reengTitle";
  const waNumber=p=>{let d=String(p||"").replace(/\D/g,"");if(/^01\d{9}$/.test(d))d="2"+d;return d;};
  const daysSince=l=>Math.floor((Date.now()-(lastTouch(l)||l.createdAt||0))/864e5);
  function renderReengage(){
    const card=document.getElementById("reengageCard"),body=document.getElementById("reengBody");if(!card||!body)return;
    if(!(actualRole==="super_admin"||actualRole==="admin")){card.style.display="none";return;}
    card.style.display="";const en=isEn();
    const ttl=document.getElementById("reengTitleEl");if(ttl)ttl.textContent=en?"📣 Re-engagement plan":"📣 خطة إعادة التواصل";
    const rows=TIERS.map(x=>{const ls=leads.filter(x.fn),od=x.live?ls.filter(l=>daysSince(l)>7).length:0;
      return `<div class="rg-row"><div class="rg-n num">${ls.length}${od?`<small>${od} ${en?"stale":"راكد"}</small>`:""}</div>
        <div class="rg-main"><div class="rg-t">${x.ic} ${en?x.e:x.t}</div><div class="rg-d">${en?x.de:x.d} — <b>${en?x.ae:x.a}</b></div></div>
        <div class="rg-acts"><button class="btn btn-ghost btn-sm" onclick="goDrill('tier','${x.k}')">${en?"View":"عرض"}</button>
        <button class="btn btn-ghost btn-sm" onclick="tierDownload('${x.k}')">⬇ Excel</button></div></div>`;}).join("");
    const canReset=actualRole==="super_admin"&&currentRole==="super_admin";
    body.innerHTML=rows+(canReset?`<div style="margin-top:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="slaReset()">${en?"⏱ Reset SLA + schedule follow-ups":"⏱ إعادة ضبط الـ SLA + جدولة المتابعات"}</button><span class="muted" style="font-size:12px">${en?"Tiers A–C that are stale or overdue":"الشرائح A–C الراكدة أو المتأخرة"}</span></div>`:"");
  }
  // تنزيل شريحة إعادة التواصل (اسم + تليفون + رابط واتساب + رسالة مقترحة) — للأدمن فقط
  window.tierDownload=function(k){
    if(!(actualRole==="super_admin"||actualRole==="admin")){toast(isEn()?"Admins only":"للأدمن بس");return;}
    if(typeof XLSX==="undefined"){toast(isEn()?"Excel library not loaded":"مكتبة الإكسيل لم تُحمّل");return;}
    const x=TIERS.find(z=>z.k===k);if(!x)return;const en=isEn(),H=(a,e)=>en?e:a;
    const ls=leads.filter(x.fn).sort((a,b)=>(qPositive(b)?1:0)-(qPositive(a)?1:0)||daysSince(b)-daysSince(a));
    if(!ls.length){toast(t("kbDlEmpty"));return;}
    const camp=id=>campaigns.find(c=>c.id===id);
    const rows=ls.map(l=>{const wn=waNumber(l.phone),msg=waText(l);return{
      [H("الاسم","Name")]:l.name||"",[H("التليفون","Phone")]:l.phone||"",
      [H("رابط واتساب","WhatsApp link")]:wn?"https://wa.me/"+wn+"?text="+encodeURIComponent(msg):"",
      [H("الرسالة المقترحة","Suggested message")]:msg,
      [H("المرحلة","Stage")]:L(stById(l.status)),
      [H("التقييم","Quality")]:qTags(l).map(q=>qById(q)?L(qById(q)):q).join(" + "),
      [H("المصدر","Source")]:srcById(l.source)?L(srcById(l.source)):"",
      [H("اسم الكامبين","Campaign")]:(camp(l.campaignId)||{}).name||"",[H("اسم الإعلان","Ad")]:l.adName||"",
      [H("تاريخ الاستلام","Received")]:l.receivedDate||"",
      [H("أيام بدون تواصل","Days since contact")]:daysSince(l),
      [H("عدد المكالمات","Calls")]:(l.notes||[]).filter(n=>n.kind==="call").length,
      [H("المسؤول","Owner")]:l.owner?ownerLabel(l.owner):"",
      [H("سبب الإلغاء","Cancel reason")]:cancelReasonDisplay(l.cancelReason),[H("سبب الخسارة","Lost reason")]:lostReasonDisplay(l.lostReason)};});
    const ws=XLSX.utils.json_to_sheet(rows);ws["!cols"]=[24,16,30,60,16,18,14,22,20,12,12,10,12,24,24].map(w=>({wch:w}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,x.k+" - "+(en?x.e:x.t).replace(/[\\\/\?\*\[\]:]/g,"-").slice(0,22));
    if(!en)wb.Workbook={Views:[{RTL:true}]};
    XLSX.writeFile(wb,`plinth-reengage-${x.k}-${todayStr()}.xlsx`);
    logAudit("تحميل قائمة إعادة التواصل","","",x.k+" · "+ls.length+" leads");
    toast(t("kbDlDone")+" ("+ls.length+")");
  };
  // إعادة ضبط ساعة المرحلة + توزيع المتابعات على أيام العمل (Super Admin فقط)
  window.slaReset=async function(){
    if(!(actualRole==="super_admin"&&currentRole==="super_admin")){toast(isEn()?"Super Admin only":"للسوبر أدمن بس");return;}
    const en=isEn();
    const targets=leads.filter(l=>["A","B","C"].some(k=>TIERS.find(z=>z.k===k).fn(l))&&(daysSince(l)>7||stageOverdue(l)));
    if(!targets.length){toast(en?"Nothing stale or overdue":"مفيش ليدز راكدة أو متأخرة");return;}
    const askDays=window.prompt(en?`Spread follow-ups for ${targets.length} leads over how many working days?`:`هتوزّع متابعات ${targets.length} ليد على كام يوم عمل؟`,"10");
    if(askDays===null)return;
    const days=Math.max(1,Math.min(30,parseInt(askDays,10)||10));
    if(!window.confirm(en?`Reset the stage clock and schedule ${targets.length} leads over ${days} working days (Fri/Sat skipped)? Stage history is not changed.`:`هيتم إعادة ضبط ساعة المرحلة وجدولة ${targets.length} ليد على ${days} يوم عمل (من غير الجمعة والسبت). سجل المراحل مش هيتغير. تكمل؟`))return;
    const rank=l=>["new","no_answer","contacted","qualified","site_visit","pricing","quoted","negotiation","on_hold"].indexOf(normStatus(l.status));
    const pq=l=>qTags(l).includes("opportunity")?3:qTags(l).includes("potential")?2:qTags(l).includes("interested")?1:0;
    targets.sort((a,b)=>pq(b)-pq(a)||rank(b)-rank(a)||(a.name||"").localeCompare(b.name||""));
    const per=Math.ceil(targets.length/days),now=Date.now();
    const slots=[];let d=new Date();d.setHours(12,0,0,0);
    while(slots.length<days){const wd=d.getDay();if(wd!==5&&wd!==6)slots.push(ymdLocal(d.getTime()));d=new Date(d.getTime()+864e5);}
    targets.forEach((l,i)=>{l.stageChangedAt=now;l.slaResetAt=now;l.updatedAt=now;l.nextFollowUp=slots[Math.min(slots.length-1,Math.floor(i/per))];});
    try{
      let batch=db.batch(),n=0;
      for(const l of targets){batch.set(db.collection("leads").doc(l.id),JSON.parse(JSON.stringify(l)));n++;if(n%450===0){await batch.commit();batch=db.batch();}}
      await batch.commit();
      logAudit("إعادة ضبط SLA","","",targets.length+" leads · "+days+" days");
      toast(en?`Done — ${targets.length} leads rescheduled`:`تم — اتجدول ${targets.length} ليد`);
    }catch(e){toast((en?"Save failed — ":"تعذّر الحفظ — ")+errAr(e));}
    renderLeadsAndDash();
  };
  const dr=(kind,val,label,count)=>`<tr class="drill-row" data-v="${esc(val)}" title="${t("clickToFilter")}" onclick="goDrill('${kind}',this.dataset.v)"><td>${esc(label)}</td><td class="num" style="text-align:end;font-weight:600">${count} ›</td></tr>`;
  window.applyQuick=function(f){quickFilter=f;
    // jump to leads tab
    $$('nav.tabs button').forEach(x=>x.classList.remove("active"));document.querySelector('nav.tabs button[data-tab="leads"]').classList.add("active");
    $$('.view').forEach(v=>v.classList.remove("active"));$("#tab-leads").classList.add("active");window.scrollTo(0,0);
    renderLeads();
  };
  window.goFilterStatus=function(statusKey){
    // switch to leads tab
    $$('nav.tabs button').forEach(x=>x.classList.remove("active"));
    document.querySelector('nav.tabs button[data-tab="leads"]')?.classList.add("active");
    $$('.view').forEach(v=>v.classList.remove("active"));
    $("#tab-leads")?.classList.add("active");
    window.scrollTo(0,0);
    // set status filter
    const sf=$("#statusFilter"); if(sf){sf.value=statusKey;}
    // uncheck hide terminal if selecting terminal status
    if(TERMINAL.includes(statusKey)){
      const htc=document.getElementById("hideTerminalCheck");if(htc)htc.checked=false;
    }
    renderLeads();
  };
  function quickLabel(f){
    if(f==="scope")return isEn()?"Since CRM start":"من بداية الـ CRM";
    if(f==="active")return t("qfActive");if(f==="won")return t("qfWon");if(f==="due")return t("qfDue");
    if(f==="today")return t("qfToday");
    if(f==="lost_month")return t("qfLostMonth");
    if(f==="stale")return t("qfStale");
    if(f==="overdue_stage")return t("qfOverdue");
    if(f&&f.indexOf("st:")===0)return t("qfStatus")+": "+L(stById(f.slice(3)));return"";}
  function passQuick(l){
    if(!quickFilter)return true;
    if(!inScope(l))return false;
    if(quickFilter==="scope")return true;
    if(quickFilter==="active")return isActive(l);
    if(quickFilter==="won")return l.status==="won";
    if(quickFilter==="due"){const d=dueInfo(l.nextFollowUp);return d&&(d.cls==="due-over"||d.cls==="due-today");}
    if(quickFilter==="today"){const d=dueInfo(l.nextFollowUp);return d&&d.cls==="due-today";}
    if(quickFilter==="lost_month"){const now=new Date(),ms=new Date(now.getFullYear(),now.getMonth(),1).getTime();return["cancelled","lost"].includes(l.status)&&(l.updatedAt||0)>=ms;}
    if(quickFilter==="stale"){if(!isActive(l))return false;const lt=lastTouch(l)||l.createdAt;return Math.floor((Date.now()-lt)/864e5)>7;}
    if(quickFilter==="overdue_stage")return !!stageOverdue(l);
    if(quickFilter.indexOf("st:")===0)return l.status===quickFilter.slice(3);
    return true;}
  // ══════════ KANBAN (Odoo-style pipeline board) ══════════
  let kbDragId=null;
  function stageColor(k){return stById(k).c;} // اللون ثابت من تعريف المرحلة
  function kbFolded(){try{return JSON.parse(localStorage.getItem("crm:kbFold")||"{}");}catch(e){return {};}}
  function kbSetFold(k,v){const f=kbFolded();f[k]=v;try{localStorage.setItem("crm:kbFold",JSON.stringify(f));}catch(e){}}
  window.kbToggleFold=function(k){const f=kbFolded();kbSetFold(k,!f[k]);renderKanban();};

  window.kbSetPriority=function(ev,id,p){
    ev.stopPropagation();
    const l=leads.find(x=>x.id===id); if(!l||!canWrite())return;
    l.priority=(l.priority===p)?0:p;
    putLead(l).then(()=>{renderKanban();renderLeads();});
  };

  // ---- فلتر التاريخ في الـ Pipeline ----
  const ymdLocal=ts=>{if(!ts)return"";const d=new Date(ts);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
  function kbLeadDate(l,mode){
    if(mode==="updated") return ymdLocal(l.updatedAt||l.createdAt);
    if(mode==="received") return l.receivedDate||ymdLocal(l.createdAt);
    return ymdLocal(l.stageChangedAt||lastTs(l)||l.updatedAt||l.createdAt); // دخول المرحلة (نفس منطق الـ SLA)
  }
  function kbDateRange(){
    const pre=document.getElementById("kbDatePreset")?.value||"";
    const now=new Date(), day=n=>ymdLocal(new Date(now.getFullYear(),now.getMonth(),now.getDate()-n).getTime());
    if(pre==="today")return[day(0),day(0)];
    if(pre==="yesterday")return[day(1),day(1)];
    if(pre==="7")return[day(6),day(0)];
    if(pre==="30")return[day(29),day(0)];
    if(pre==="month")return[ymdLocal(new Date(now.getFullYear(),now.getMonth(),1).getTime()),day(0)];
    if(pre==="custom")return[document.getElementById("kbDateFrom")?.value||"",document.getElementById("kbDateTo")?.value||""];
    return["",""];
  }
  function kbPassDate(l){
    const[from,to]=kbDateRange(); if(!from&&!to)return true;
    const d=kbLeadDate(l,document.getElementById("kbDateMode")?.value||"stage");
    if(!d)return false;
    return(!from||d>=from)&&(!to||d<=to);
  }
  function kbDateFilterOn(){const[a,b]=kbDateRange();return !!(a||b);}

  function renderKanban(){
    const board=document.getElementById("kbBoard"); if(!board)return;
    const showClosed=document.getElementById("kbShowClosed")?.checked;
    const ownerF=document.getElementById("kbOwner")?.value||"";
    const priorityF=document.getElementById("kbPriority")?.value||"";
    const folded=kbFolded();
    const cols=STATUSES.filter(st=>showClosed?true:!st.fold);
    const pool=leads.filter(l=>(!ownerF||l.owner===ownerF)&&(!priorityF||(l.priority||0)===Number(priorityF))&&kbPassDate(l)&&passBudget(l,document.getElementById("kbBudget")?.value||""));

    board.innerHTML=cols.map(st=>{
      const items=pool.filter(l=>normStatus(l.status)===st.k)
        .sort((a,b)=>(b.priority||0)-(a.priority||0)||(b.updatedAt||0)-(a.updatedAt||0));
      const rot=items.filter(l=>stageOverdue(l)).length;
      const isFold=!!folded[st.k];
      // مجموع القيمة لكل عملة في العمود
      let sumTxt="";
      if(canSeeValue()){
        const tot={};
        items.forEach(l=>{const c=l.currency||"EGP";tot[c]=(tot[c]||0)+(Number(l.value)||0);});
        sumTxt=Object.entries(tot).filter(([,v])=>v>0).map(([c,v])=>fmt(v)+" "+c).join(" · ");
      }
      const cards=items.length?items.map(l=>{
        const ov=stageOverdue(l), src=srcById(l.source), ql=qById(l.quality);
        const pr=l.priority||0;
        const stars=[1,2,3].map(n=>`<span onclick="kbSetPriority(event,'${l.id}',${n})" style="color:${n<=pr?'#D9A441':'#D8D0C6'}">★</span>`).join("");
        const di=dueInfo(l.nextFollowUp);
        return `<div class="kb-card ${ov?"rotting":""}" style="border-inline-start-color:${stageColor(st.k)}"
            draggable="${canWrite()?"true":"false"}" data-id="${l.id}" onclick="openDetail('${l.id}')">
          <div class="kb-n">${esc(l.name)}</div>
          <div class="kb-m">
            ${l.phone?`<span>📞 ${esc(l.phone)}</span>`:""}
            ${src?`<span>${src.i} ${esc(L(src))}</span>`:""}
            ${l.compound?`<span>🏛 ${esc(l.compound)}</span>`:""}
          </div>
          <div class="kb-f">
            <span class="kb-star" title="${t("starsHint")}">${canWrite()?stars:""}</span>
            ${canSeeValue()&&l.value?`<span class="kb-v">${fmt(l.value)} ${esc(l.currency||"EGP")}</span>`:""}
          </div>
          <div class="kb-f" style="margin-top:6px">
            ${ov?`<span class="kb-badge kb-badge-overdue">⏳ ${ov.over}${isEn()?"d":"ي"}</span>`:""}
            ${di?`<span class="kb-badge ${di.cls}" style="background:transparent;border:1px solid currentColor">${esc(di.txt)}</span>`:""}
            ${(l.status==="site_visit"&&l.meetingType&&mtById(l.meetingType))?`<span class="kb-badge" style="background:#EAF1E5;color:#5C7355">${mtById(l.meetingType).i} ${esc(L(mtById(l.meetingType)))}</span>`:""}
            ${qChips(l,"kb-badge")}
            ${l.owner?`<span class="kb-badge" style="background:var(--ivory);color:var(--ink-soft)">${esc(ownerLabel(l.owner))}</span>`:""}
          </div>
        </div>`;
      }).join(""):`<div class="kb-empty">—</div>`;

      return `<div class="kb-col ${isFold?"folded":""}" data-stage="${st.k}">
        <div class="kb-strip" style="background:${stageColor(st.k)}"></div>
        <div class="kb-head" style="background:${stageColor(st.k)}22" onclick="kbToggleFold('${st.k}')">
          <div class="kb-ttl"><span class="kb-dot" style="background:${stageColor(st.k)}"></span>${esc(L(st))}</div>
          <div style="display:flex;gap:5px;align-items:center;flex:0 0 auto">
            ${rot?`<span class="kb-rot">${rot} ${t("rotting")}</span>`:""}
            <button class="kb-dl" title="${t("kbDlStage")}" onclick="event.stopPropagation();kbDownload('${st.k}')">⬇</button>
            <span class="kb-cnt">${items.length}</span>
          </div>
        </div>
        ${sumTxt?`<div class="kb-sum"><span>${sumTxt}</span>${st.prob?`<span>${st.prob}%</span>`:""}</div>`:""}
        <div class="kb-body">${cards}</div>
      </div>`;
    }).join("");

    if(canWrite()) kbBindDnD();
  }

  function kbBindDnD(){
    document.querySelectorAll(".kb-card[draggable='true']").forEach(c=>{
      c.addEventListener("dragstart",e=>{kbDragId=c.dataset.id;c.classList.add("dragging");e.dataTransfer.effectAllowed="move";});
      c.addEventListener("dragend",()=>{c.classList.remove("dragging");kbDragId=null;
        document.querySelectorAll(".kb-col").forEach(x=>x.classList.remove("drag-over"));});
    });
    document.querySelectorAll(".kb-col").forEach(col=>{
      col.addEventListener("dragover",e=>{e.preventDefault();e.dataTransfer.dropEffect="move";col.classList.add("drag-over");});
      col.addEventListener("dragleave",()=>col.classList.remove("drag-over"));
      col.addEventListener("drop",async e=>{
        e.preventDefault(); col.classList.remove("drag-over");
        const id=kbDragId, ns=col.dataset.stage; if(!id||!ns)return;
        const l=leads.find(x=>x.id===id); if(!l||normStatus(l.status)===ns)return;
        // الحالات النهائية بتتغير من صفحة العميل عشان السبب الإلزامي
        if(ns==="dead_pool"){
          if(!window.confirm(isEn()?"Move to Dead Pool? (never in look-alike or messaging)":"نقله لـ Dead Pool؟ (مش هيظهر في أي Look-alike ولا رسائل)")){renderKanban();return;}
          const okd=transitionStage(l,ns);if(!okd){renderKanban();return;}
          l.nextFollowUp="";l.notes=l.notes||[];l.notes.push({id:uid(),ts:Date.now(),kind:"note",text:"☠ نُقل إلى Dead Pool"});
          await putLead(l);renderKanban();renderLeadsAndDash();return;
        }
        if(TERMINAL.includes(ns)){ openDetail(id); toast(isEn()?"Set the reason from the lead page":"حدد السبب من صفحة العميل"); return; }
        const ok=transitionStage(l, ns);
        if(!ok){ renderKanban(); return; } // فشل التحقق (قفزة مراحل) — أعد رسم البورد بدون تغيير
        l.updatedAt=Date.now();
        await putLead(l);
        renderKanban(); renderLeadsAndDash();
        toast(isEn()?("Moved to "+L(stById(ns))):("اتنقل لـ "+L(stById(ns))));
      });
    });
  }

  // رسالة واتساب جاهزة حسب مرحلة الليد (تتعدل قبل الإرسال)
  function waText(l){
    const nm=(l.name||"").split(" ")[0]||"";
    const st=normStatus(l.status), en=isEn();
    const proj=l.projectSubtype?(en?" about your "+l.projectSubtype:" بخصوص "+l.projectSubtype):"";
    if(en){
      if(["quoted","negotiation","pricing"].includes(st))return `Hello ${nm}, this is Plinth & Partners. I wanted to check that our proposal${proj} reached you and answer any questions. Would a quick call today or tomorrow work?`;
      if(["new","no_answer"].includes(st))return `Hello ${nm}, this is Plinth & Partners. We received your inquiry${proj}. When is a good time for a quick 5-minute call?`;
      return `Hello ${nm}, this is Plinth & Partners. Following up on our earlier conversation${proj} — are you still planning to move forward? Happy to arrange the next step (site visit / proposal).`;
    }
    if(["quoted","negotiation","pricing"].includes(st))return `أهلاً ${nm}، معاك فريق Plinth & Partners. حبيت أتأكد إن عرض السعر${proj} وصلك وأجاوب على أي استفسار. تحب نتكلم مكالمة سريعة النهارده أو بكرة؟`;
    if(["new","no_answer"].includes(st))return `أهلاً ${nm}، معاك فريق Plinth & Partners. وصلنا طلبك${proj}. إمتى يناسبك نتكلم ٥ دقايق نفهم احتياجك؟`;
    return `أهلاً ${nm}، معاك فريق Plinth & Partners. كنا اتكلمنا قبل كده${proj} وحبيت أطمّن لو لسه مهتم نكمل. أرتّب لك الخطوة الجاية (معاينة / عرض سعر)؟`;
  }

