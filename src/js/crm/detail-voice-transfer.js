  // ---- detail ----
  window.openDetail=function(id){currentDetailId=id;detailTab="timeline";detailOpenSections={};renderDetail();$("#detailOverlay").classList.add("show");$("#detailOverlay .modal-b").scrollTop=0;};
  window.toggleAcc=function(key){
    const el=document.querySelector('[data-acc="'+key+'"]');
    if(!el)return;
    const nowOpen=!el.classList.contains("open");
    el.classList.toggle("open",nowOpen);
    detailOpenSections[key]=nowOpen;
  };
  window.openEdit=function(id){$("#detailOverlay").classList.remove("show");setTimeout(()=>openForm(id),80);};
  function renderDetail(){
    const l=leads.find(x=>x.id===currentDetailId);if(!l)return;
    const s=stById(l.status),di=dueInfo(l.nextFollowUp),notes=(l.notes||[]).slice().sort((a,b)=>b.ts-a.ts);
    const proj=[l.projectCategory?catLabel(l.projectCategory):null,l.projectSubtype?subLabel(l.projectSubtype):null].filter(Boolean).join(" · ");
    const fT=firstTs(l),lT=lastTs(l);
    const fmtD=s=>{if(!s)return"";const d=new Date(s);return isNaN(d.getTime())?String(s):d.toLocaleDateString(isEn()?"en-GB":"ar-EG");};
    const recv=(l.receivedDate?(fmtD(l.receivedDate)+(l.receivedTime?" — "+l.receivedTime:"")):(l.createdAt?fmtD(new Date(l.createdAt).toISOString().slice(0,10)):""));
    const sug=suggestContact(l);
    const ql=qById(l.quality);
    const telNum=(l.phone||"").replace(/[^\d+]/g,"");
    const waNum=(l.phone||"").replace(/[^\d]/g,"");
    let priceDur="";
    if(l.quoteStartDate&&l.quoteSubmitDate){const d=Math.round((new Date(l.quoteSubmitDate)-new Date(l.quoteStartDate))/864e5);if(d>=0)priceDur=d+" "+t("dayWord");}
    else if(l.quoteStartDate&&!l.quoteSubmitDate){const d=Math.round((Date.now()-new Date(l.quoteStartDate))/864e5);if(d>=0)priceDur=t("inProgress")+" — "+d+" "+t("dayWord");}
    const info=(lab,val)=>val?`<div class="info-box"><div class="ib-l">${lab}</div><div class="ib-v">${esc(val)}</div></div>`:"";
    const ov=stageOverdue(l);
    const acc=(key,title,count,body,defOpen)=>{
      const isOpen=(detailOpenSections[key]!==undefined)?detailOpenSections[key]:defOpen;
      return `<div class="acc ${isOpen?"open":""}" data-acc="${key}">
        <div class="acc-h" onclick="toggleAcc('${key}')"><div class="acc-t">${title}${count?`<span class="acc-c">${count}</span>`:""}</div><div class="acc-x">▾</div></div>
        <div class="acc-b">${body}</div></div>`;
    };
    $("#detailBody").innerHTML=`
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
        <div><div style="font-size:19px;font-weight:700">${esc(l.name)} ${l.metaLeadgenId?'<span class="chip" style="background:#E7F0FB;color:#1F5FA8;font-size:10.5px">Meta</span>':''} ${l.phoneVerified?'<span class="chip" style="background:var(--sage-soft);color:var(--sage);font-size:10.5px">✓ Verified</span>':''}</div>
          <div class="detail-sub" style="margin-top:6px">${l.email?`<span>✉ ${esc(l.email)}</span>`:""}${srcById(l.source)?`<span>${srcById(l.source).i} ${esc(srcLabel(l))}</span>`:""}</div></div>
        <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">
          <span class="chip" style="background:${s.c}1A;color:${s.c}">${L(s)}${(l.status==="site_visit"&&l.meetingType&&mtById(l.meetingType))?" · "+mtById(l.meetingType).i+" "+L(mtById(l.meetingType)):""}</span>
          ${qChips(l,"chip","10.5px")}</div></div>
      ${l.phone?`<div style="display:flex;gap:8px;margin:12px 0;flex-wrap:wrap">
        <a href="tel:${esc(telNum)}" class="btn btn-primary btn-sm" style="flex:1;justify-content:center">${t("call")} ${esc(l.phone)}</a>
        ${canAddNotes()?`<button class="btn btn-ghost btn-sm" style="justify-content:center;color:#1FA855;border-color:#9FD9B4" onclick="openWa('${esc(l.id)}')">💬 ${t("whatsapp")}</button>`:`<a href="https://wa.me/${esc(waNum)}?text=${encodeURIComponent(waText(l))}" target="_blank" class="btn btn-ghost btn-sm" style="justify-content:center;color:#1FA855;border-color:#9FD9B4">${t("whatsapp")}</a>`}
        ${l.phone2?`<a href="tel:${esc((l.phone2||"").replace(/[^\d+]/g,""))}" class="btn btn-ghost btn-sm" style="justify-content:center">📞 ${esc(l.phone2)}</a>`:""}</div>`:""}
      ${(l.services||[]).length?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">${l.services.map(x=>`<span class="tag" style="background:var(--surface2);border-color:var(--clay);color:var(--clay)">${esc(svcDisplayByKey(x))}</span>`).join("")}</div>`:""}
      ${sug?`<div class="info-box" style="margin-bottom:12px;border-color:${sug.good?'var(--sage)':'var(--gold)'};background:${sug.good?'var(--sage-soft)':'#FCF6EA'}"><div class="ib-l">${t("bestContactTime")}</div><div style="font-size:13.5px;font-weight:600">${esc(sug.txt)}</div></div>`:""}
      ${(function(){const a=stallAdvice(l);return a?`<div class="info-box" style="margin-bottom:12px;border-color:var(--sage);background:var(--sage-soft)"><div class="ib-l">💡 ${isEn()?"Suggested action":"الإجراء المقترح"}</div><div style="font-size:13.5px;font-weight:600">${esc(a)}</div></div>`:"";})()}
       ${ov?`<div class="sla-warn"><div class="sw-t">${t("overdueInStage").replace("{over}",ov.over)} "${ov.stage}"</div><div class="sw-s">${t("overdueDetail").replace("{days}",ov.days).replace("{sla}",ov.sla)} ${esc(ov.hint||"")}</div></div>`
        :(isActive(l)?`<div class="stage-ok">✓ ${t("onTime")} "${L(stById(l.status))}"${stById(l.status).sla?` (${t("slaOf")} ${stById(l.status).sla} ${t("days")})`:""}</div>`:"")}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center">
        ${di?`<span class="due-flag ${di.cls}">${t("nextFollowup")} ${di.txt}</span>`:`<span class="muted" style="font-size:13px">${t("noFollowup")}</span>`}
        ${l.driveLink?`<a href="${esc(l.driveLink)}" target="_blank" class="btn btn-ghost btn-sm">🔗 ملفات Drive</a>`:""}
        ${canAddNotes()&&isActive(l)?`<button class="btn btn-ghost btn-sm" onclick="obReply('${l.id}')">↩ ${isEn()?"Log client reply":"سجّل رد العميل"}</button>`:""}
      </div>
      ${l.status==="cancelled"&&l.cancelReason?`<div class="info-box" style="margin-bottom:10px;border-color:var(--rose)"><div class="ib-l" style="color:var(--rose)">${t("cancelReasons")}</div><div class="ib-v">${esc(cancelReasonDisplay(l.cancelReason))}</div></div>`:""}
      ${l.status==="lost"&&l.lostReason?`<div class="info-box" style="margin-bottom:10px;border-color:var(--rose)"><div class="ib-l" style="color:var(--rose)">${t("lostReasons")}</div><div class="ib-v">${esc(lostReasonDisplay(l.lostReason))}</div></div>`:""}

      ${acc("proj",t("projectData"),[proj,l.area,l.location,l.compound].filter(Boolean).length+" "+t("fieldCount"),`<div class="info-grid">
        ${info(t("fieldProject"),proj)}${info(t("fieldArea"),l.area?(l.area+" "+(l.areaUnit||"م²")):"")}
        ${info(t("fieldLocation"),[l.location,l.district].filter(Boolean).join(" / "))}${info(t("fieldCompound"),l.compound)}
        ${canSeeValue()?info(t("fieldValue2"),l.value?fmt(l.value)+" "+l.currency:""):""}${info(t("fieldOwner2"),l.owner)}
      </div>`,true)}

      ${acc("client",t("clientData"),"",`<div class="info-grid">
        ${info(t("fieldJob"),l.job)}${info(t("fieldResidence"),l.residence)}
        ${info(t("fieldEmail"),l.email)}${info(t("fieldSource2"),srcById(l.source)?srcLabel(l):"")}
        ${info(t("fieldBudgetFit"),bfById(l.budgetFit)?L(bfById(l.budgetFit)):"")}
        ${info(t("fieldAdName"),l.adName)}${info(t("fieldAdsetName"),l.adsetName)}
      </div>`,false)}

      ${acc("dates",t("datesData"),"",`<div class="info-grid">
        ${info(t("fieldReceivedDate"),recv)}
        <div class="info-box"><div class="ib-l">${t("firstContact")}</div><div class="ib-v">${fT?new Date(fT).toLocaleString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):t("logFirstCall")}</div></div>
        ${info(t("fieldLastContact"),lT?new Date(lT).toLocaleDateString(isEn()?"en-GB":"ar-EG"):"")}
        ${info(t("fieldPricingDuration"),priceDur)}
      </div>`,false)}

      ${acc("lifecycle",isEn()?"🔄 Lead Life Cycle":"🔄 رحلة العميل (Life Cycle)",(l.stageHistory||[]).length||"",(function(){
        const hist=(l.stageHistory||[]).slice().reverse();
        if(!hist.length)return `<div class="muted" style="font-size:12.5px;padding:6px 0">${isEn()?"No stage changes recorded yet.":"مفيش تغييرات مراحل متسجلة لحد دلوقتي."}</div>`;
        return `<div style="position:relative;padding-inline-start:18px">
          <div style="position:absolute;inset-inline-start:5px;top:4px;bottom:4px;width:2px;background:var(--line)"></div>
          ${hist.map(h=>{
            const fromSt=h.from?stById(h.from):null, toSt=stById(h.to);
            const dt=new Date(h.ts).toLocaleString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
            return `<div style="position:relative;padding-inline-start:14px;margin-bottom:12px">
              <div style="position:absolute;inset-inline-start:-15px;top:3px;width:9px;height:9px;border-radius:50%;background:${toSt.c};border:2px solid var(--paper)"></div>
              <div style="font-size:12.5px;font-weight:700">${fromSt?(L(fromSt)+" → "):""}${L(toSt)}${h.forced?` <span style="color:var(--rose);font-weight:600">(${isEn()?"override":"تجاوز"})</span>`:""}</div>
              <div style="font-size:11px;color:var(--ink-soft);margin-top:2px">${dt} · ${esc(h.by||"—")}</div>
            </div>`;
          }).join("")}
        </div>`;
      })(),false)}

      ${canSeeValue()?acc("jobs",t("jobsTitle"),jobsOf(l).length||"",(function(){
        const jobs=jobsOf(l);
        const rows=jobs.map(j=>{
          const approved=isApprovedJob(j);
          const badge=approved
            ? `<span class="chip" style="background:var(--sage-soft);color:var(--sage);font-size:10px;font-weight:700">${t("jobApproved")}</span>`
            : `<span class="chip" style="background:#FCF3E8;color:#8A6D3B;font-size:10px;font-weight:700">${t("jobPending")} ${jobProbability(j)}%</span>`;
          return `<div class="info-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
          <div><div style="font-weight:600;font-size:13.5px;display:flex;align-items:center;gap:7px">${esc(j.title)}${badge}</div><div class="muted" style="font-size:11.5px;margin-top:2px">${esc(j.date||"")}</div></div>
          <div style="display:flex;align-items:center;gap:10px">
            <div class="num" style="font-weight:700;color:var(--clay)">${fmt(j.value)} ${esc(j.currency||"EGP")}</div>
            ${canWrite()?`<button class="tl-del" style="color:var(--clay);border-color:var(--clay)" onclick="editJob('${l.id}','${j.id}')">${t("editBtn").replace("✎ ","")}</button>`:""}
            ${canDelete()?`<button class="tl-del" onclick="deleteJob('${l.id}','${j.id}')">${t("del")}</button>`:""}
          </div></div>`;}).join("");
        const approvedTxt=totalsTextFrom(approvedJobsTotals(x=>x.id===l.id));
        return `${rows||`<div class="muted" style="font-size:12.5px;padding:6px 0 12px">${t("noJobs")}</div>`}
          ${approvedTxt!=="—"?`<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:var(--sage-soft);border-radius:11px;margin-bottom:12px"><span style="font-weight:700;font-size:13px;color:var(--sage)">${t("jobsApprovedTotal")}</span><span class="num" style="font-weight:700;color:var(--sage)">${approvedTxt}</span></div>`:""}
          ${canWrite()?`<div class="add-job-card">
            <div class="add-job-hdr" id="addJobHdr-${l.id}">${t("addJob")}</div>
            <input type="hidden" id="editJobId">
            <div class="add-job-grid">
              <div class="field" style="margin:0"><label style="font-size:11.5px">${t("jobTitle")}</label><input id="newJobTitle" placeholder="${t("jobTitlePlaceholder")}"></div>
              <div class="field" style="margin:0"><label style="font-size:11.5px">${t("jobValue")}</label><input id="newJobValue" type="number" placeholder="0"></div>
              <div class="field" style="margin:0"><label style="font-size:11.5px">${t("jobCurrency")}</label><select id="newJobCurrency"><option>EGP</option><option>SAR</option><option>USD</option></select></div>
              <div class="field" style="margin:0"><label style="font-size:11.5px">${t("jobDate")}</label><input id="newJobDate" type="date" value="${todayStr()}"></div>
              <button class="btn btn-primary btn-sm add-job-btn" id="addJobBtn-${l.id}" onclick="addJob('${l.id}')">${t("addJob")}</button>
            </div>
            <div class="add-job-grid" style="margin-top:10px;grid-template-columns:1fr 1fr">
              <div class="field" style="margin:0"><label style="font-size:11.5px">${t("jobStatusLbl")}</label>
                <select id="newJobStatus" onchange="document.getElementById('jobProbWrap').style.display=this.value==='pending'?'block':'none'">
                  <option value="approved">${t("jobApproved")} = ${t("approvedQuotation")}</option>
                  <option value="pending">${t("jobPending")}</option>
                </select>
              </div>
              <div class="field" id="jobProbWrap" style="margin:0;display:none">
                <label style="font-size:11.5px">${t("jobProbLbl")}</label>
                <input id="newJobProb" type="number" min="0" max="100" placeholder="90" value="50">
              </div>
            </div>
          </div>`:""}`;
      })(),true):""}

      ${(l.painPoints||l.ourPlus)?acc("notes2",t("salesNotes"),"",`
        ${l.painPoints?`<div class="info-box" style="margin-bottom:8px"><div class="ib-l" style="color:var(--rose)">⚠ Pain Points</div><div style="font-size:13.5px;white-space:pre-wrap">${esc(l.painPoints)}</div></div>`:""}
        ${l.ourPlus?`<div class="info-box"><div class="ib-l" style="color:var(--sage)">${t("ourPlusLbl")}</div><div style="font-size:13.5px;white-space:pre-wrap">${esc(l.ourPlus)}</div></div>`:""}`,false):""}
      ${canAddNotesTo(l)?`<div class="seg"><button class="${detailTab==='timeline'?'on':''}" data-dt="timeline">${t("timeline")} (${(l.notes||[]).length})</button><button class="${detailTab==='log'?'on':''}" data-dt="log">${t("logCall")}</button></div>`
        :`<div style="font-weight:700;font-size:13px;margin-bottom:8px">${t("timeline")} (${(l.notes||[]).length})</div>`}
      <div id="detailPane"></div>
      ${canWrite()&&canModifyLead(l)?`<div style="display:flex;gap:10px;margin-top:18px;border-top:1px solid var(--line-soft);padding-top:14px">
      ${canModifyLead(l)?`<button class="btn btn-ghost btn-sm" onclick="openEdit('${l.id}')" style="flex:1">${t("editBtn")}</button>`:""}
        <select class="filter" id="quickStatus" style="flex:1">${STATUSES.map(st=>`<option value="${st.k}" ${st.k===l.status?"selected":""}>${t("changeToLbl")}: ${L(st)}</option>`).join("")}</select>
      </div>
      <div id="quickReasonWrap" style="display:none;margin-top:8px;background:var(--ivory);border:1px solid var(--line);border-radius:11px;padding:10px">
        <div id="quickReasonLabel" style="font-size:12.5px;font-weight:600;margin-bottom:6px;color:var(--rose)">${t("chooseReason")}</div>
        <select class="filter" id="quickReasonSel" style="width:100%;margin-bottom:8px"></select>
        <textarea id="quickReasonNote" placeholder="ملاحظة إلزامية — تفاصيل السبب…" style="width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;min-height:60px;resize:vertical;margin-bottom:8px;background:var(--surface2)"></textarea>
        <button class="btn btn-primary btn-sm" id="quickReasonSave" style="width:100%">${t("saveAndContinue")}</button>
      </div>
      <div id="quickWonWrap" class="won-box" style="display:none;margin-top:8px;border-radius:11px;padding:10px">
        <div style="font-size:12.5px;font-weight:600;margin-bottom:6px;color:var(--sage)">${t("confirmContractValue")}</div>
        <div style="display:flex;gap:8px;margin-bottom:8px">
          <input id="quickWonValue" type="number" placeholder="القيمة الفعلية" style="flex:1;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font-family:inherit;font-size:14px;background:var(--surface2)">
          <select id="quickWonCurrency" style="border:1px solid var(--line);border-radius:10px;padding:0 10px;font-family:inherit;font-size:13px;background:var(--surface2)"><option>EGP</option><option>SAR</option><option>USD</option></select>
        </div>
        <button class="btn btn-primary btn-sm" id="quickWonSave" style="width:100%;background:var(--sage)">${t("confirmContractBtn")}</button>
      </div>
      <div style="margin-top:8px"><button class="btn btn-ghost btn-sm" onclick="openMerge('${l.id}')" style="width:100%;color:var(--ink-soft)">${t("mergeDuplicate")}</button></div>`
        :(canWrite()&&l.owner&&!isAdmin()?`<div style="margin-top:18px;border-top:1px solid var(--line-soft);padding-top:14px">
        <div class="info-box gold-box" style="border-color:var(--gold);margin-bottom:10px">
          <div class="ib-l" style="color:#8A6D3B">${t("notYourLead")}</div>
          <div style="font-size:12.5px;color:var(--ink-soft);margin-top:4px">${t("notYourLeadHint").replace("{owner}",esc(ownerLabel(l.owner)))}</div>
        </div>
        ${(l.transferRequest&&l.transferRequest.status==="pending"&&l.transferRequest.requestedBy===currentUserName)
          ?`<div class="muted" style="font-size:12.5px">${t("transferPending")}</div>`
          :`<button class="btn btn-primary btn-sm" onclick="requestTransfer('${l.id}')" style="width:100%">${t("requestTransfer")}</button>`}
      </div>`:"")}`;
    if(canAddNotesTo(l)){
      const CANCEL_OPTS=CANCEL_REASONS;
      const LOST_OPTS=LOST_REASONS;
      const qr=$("#quickReasonWrap"), qrs=$("#quickReasonSel"), qrl=$("#quickReasonLabel");
      const saveReason=async()=>{
        const v=qrs&&qrs.value;
        const noteEl=$("#quickReasonNote");
        const noteVal=noteEl?noteEl.value.trim():"";
        if(!noteVal){toast("اكتب ملاحظة إلزامية قبل الحفظ");noteEl&&noteEl.focus();return;}
        const st=l.status;
        if(st==="cancelled")l.cancelReason=v||null;else if(st==="lost")l.lostReason=v||null;
        l.notes=l.notes||[];
        l.notes.push({id:uid(),ts:Date.now(),kind:"note",text:(st==="cancelled"?"[إلغاء] ":"[خسارة] ")+noteVal});
        await putLead(l);renderDetail();renderLeadsAndDash();toast("تم الحفظ");
      };
      if($("#quickReasonSave"))$("#quickReasonSave").onclick=saveReason;
      const wonSaveBtn=document.getElementById("quickWonSave");
      if(wonSaveBtn)wonSaveBtn.onclick=async()=>{
        const wv=document.getElementById("quickWonValue"),wc=document.getElementById("quickWonCurrency");
        if(wv&&wv.value){l.value=wv.value;l.currency=wc?wc.value:l.currency;}
        await putLead(l);renderDetail();renderLeadsAndDash();toast("🎉 تم تسجيل الإغلاق!");
      };
      $("#quickStatus")&&($("#quickStatus").onchange=async e=>{
      const newStatus=e.target.value;
      const qw=$("#quickWonWrap");
      if(newStatus==="cancelled"){
        if(qr){qr.style.display="block";qrl.textContent=t("cancelReasons").replace(/\s*\(.*\)$/,"")||"سبب الإلغاء";qrs.innerHTML=`<option value="">${t("chooseReasonOpt")}</option>`+CANCEL_OPTS.map(r=>`<option value="${esc(r.k)}">${esc(reasonLabel(r))}</option>`).join("");}
        if(qw)qw.style.display="none";
      } else if(newStatus==="lost"){
        if(qr){qr.style.display="block";qrl.textContent=t("lostReasons")||"سبب الخسارة";qrs.innerHTML=`<option value="">${t("chooseReasonOpt")}</option>`+LOST_OPTS.map(r=>`<option value="${esc(r.k)}">${esc(reasonLabel(r))}</option>`).join("");}
        if(qw)qw.style.display="none";
      } else if(newStatus==="won"){
        if(qr)qr.style.display="none";
        if(qw){qw.style.display="block";const wv=document.getElementById("quickWonValue");if(wv&&l.value)wv.value=l.value;const wc=document.getElementById("quickWonCurrency");if(wc&&l.currency)wc.value=l.currency;}
      } else { if(qr)qr.style.display="none"; if(qw)qw.style.display="none"; }
      if(normStatus(l.status)!==normStatus(newStatus)){
        const ok=transitionStage(l, newStatus);
        if(!ok){ e.target.value=l.status; return; } // فشل التحقق — رجّع القيمة القديمة في الـ select
      }
      if(TERMINAL.includes(newStatus)) l.nextFollowUp=null;
      await putLead(l);renderDetail();renderLeadsAndDash();toast("تم تحديث الحالة");});}
    if(!canAddNotes())detailTab="timeline";
    $$("#detailBody .seg button").forEach(b=>b.onclick=()=>{detailTab=b.dataset.dt;renderDetail();});
    renderPane(l,notes);
  }
  function renderPane(l,notes){
    const pane=$("#detailPane");
    if(detailTab==="log"){
      const now=new Date(),pad=x=>String(x).padStart(2,"0");
      const dNow=now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
      // default to PM: use current time if it's PM, else 14:00
      const tNow=now.getHours()>=12?(pad(now.getHours())+":"+pad(now.getMinutes())):"14:00";
      pane.innerHTML=`
        <div class="field" style="margin-top:6px"><label>${t("entryTypeLbl")}</label>
          <div class="pills" id="kindPills">
            <span class="pill on" style="background:var(--clay)" data-k="call">${t("kindCall")}</span>
            <span class="pill" data-k="note">${t("kindNote")}</span>
            <span class="pill" data-k="meeting">${t("kindMeeting")}</span>
            <span class="pill" data-k="message">${t("kindMessage")}</span>
          </div><input type="hidden" id="logKind" value="call"></div>
        <div class="field" id="outcomeWrap"><label>${t("callOutcomeLbl")}</label>
          <div class="pills" id="outPills">
            <span class="pill" data-o="answered">${t("outAnswered")}</span>
            <span class="pill" data-o="no_answer">${t("outNoAnswer")}</span>
            <span class="pill" data-o="busy">${t("outBusy")}</span>
            <span class="pill" data-o="off">${t("outOff")}</span>
          </div><input type="hidden" id="logOutcome" value=""></div>
        <div class="grid2">
          <div class="field"><label>${t("contactDateLbl")}</label><input id="logDate" type="date" value="${dNow}"></div>
          <div class="field"><label>${t("timeLbl")}</label><input id="logTime" type="time" value="${tNow}"></div>
        </div>
        <div id="contentWrap">
        <div class="field"><label>${t("detailsLbl")}</label><textarea id="logText" placeholder="${t("detailsPh")}"></textarea></div>
        <div class="field"><label>${t("voiceNoteLbl")}</label>
          <div class="rec-row" id="recRow"><button class="btn btn-ghost btn-sm" id="recBtn" type="button">${t("startRecBtn")}</button><span id="recStatus" class="muted" style="font-size:12.5px"></span></div>
          <audio id="recPreview" controls style="display:none"></audio></div>
        </div>
        <div class="field"><label>${t("updateNextFollowup")}</label><input id="logFollow" type="date" value="${l.nextFollowUp||""}"></div>
        <button class="btn btn-primary" id="addLogBtn" style="width:100%">${t("saveLogBtn")}</button>`;
      wireLog(l);
    }else{
      pane.innerHTML=notes.length?`<div class="timeline">`+notes.map(n=>{
        const k=n.kind==="call"?{i:"📞",t:t("kindCall").replace("📞 ",""),c:"var(--clay)"}:n.kind==="meeting"?{i:"🤝",t:t("kindMeeting").replace("🤝 ",""),c:"var(--teal)"}:n.kind==="message"?{i:"💬",t:t("kindMessage").replace("💬 ",""),c:"var(--slate)"}:n.kind==="voice"?{i:"🎙",t:t("tlVoiceNote"),c:"var(--slate)"}:{i:"📝",t:t("kindNote").replace("📝 ",""),c:"var(--gold)"};
        const OUT={answered:[t("outAnswered"),"var(--sage)"],no_answer:[t("outNoAnswer"),"var(--rose)"],busy:[t("outBusy"),"var(--gold)"],off:[t("outOff"),"var(--slate)"]};
        const ob=n.outcome&&OUT[n.outcome]?`<span class="chip" style="background:${OUT[n.outcome][1]}1A;color:${OUT[n.outcome][1]};margin-inline-start:6px">${OUT[n.outcome][0]}</span>`:"";
        return `<div class="tl-item"><div class="tl-top"><span class="tl-kind" style="color:${k.c}">${k.i} ${k.t}${ob}</span>
          <div style="display:flex;align-items:center;gap:10px"><span class="tl-time">${new Date(n.ts).toLocaleString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</span>
          ${canWrite()?`<button class="tl-del" onclick="delNote('${l.id}','${n.id}',${n.kind==='voice'})">${t("del")}</button><button class="tl-del" style="color:var(--clay);border-color:var(--clay)" onclick="editNote('${l.id}','${n.id}')">${t("editBtn").replace("✎ ","")}</button>`:''}</div></div>
          ${n.text?`<div class="tl-text">${esc(n.text)}</div>`:""}${n.kind==="voice"?`<audio controls data-voice="${n.id}"></audio>`:""}</div>`;}).join("")+`</div>`
        :`<p class="muted" style="padding:14px 0;text-align:center">${t("noContactYet")}</p>`;
      $$('#detailPane audio[data-voice]').forEach(async a=>{const b=await getVoice(a.dataset.voice);if(b)a.src=b;else a.insertAdjacentHTML("afterend",'<span class="muted" style="font-size:12px">⚠ التسجيل غير متاح</span>');});
    }
  }

  // ---- voice ----
  let mediaRec=null,chunks=[],recB64=null,recTimer=null;
  function wireLog(l){
    const toggleOut=()=>{$("#outcomeWrap").style.display=$("#logKind").value==="call"?"block":"none";};
    $$('#kindPills .pill').forEach(p=>p.onclick=()=>{$$('#kindPills .pill').forEach(x=>{x.classList.remove("on");x.style.background="";});p.classList.add("on");p.style.background="var(--clay)";$("#logKind").value=p.dataset.k;toggleOut();});
    $$('#outPills .pill').forEach(p=>p.onclick=()=>{
      $$('#outPills .pill').forEach(x=>{x.classList.remove("on");x.style.background="";});
      p.classList.add("on");p.style.background="var(--clay)";$("#logOutcome").value=p.dataset.o;
      // collapse text/voice when no answer
      const noContent=["no_answer","busy","off"].includes(p.dataset.o);
      $("#contentWrap").style.display=noContent?"none":"block";
      if(noContent){$("#logText").value="";};
    });
    toggleOut();
    const rb=$("#recBtn");
    rb.onclick=async()=>{
      if(mediaRec&&mediaRec.state==="recording"){mediaRec.stop();return;}
      if(!navigator.mediaDevices||!window.MediaRecorder){toast("التسجيل غير مدعوم هنا");return;}
      try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});mediaRec=new MediaRecorder(stream);chunks=[];
        mediaRec.ondataavailable=e=>chunks.push(e.data);
        mediaRec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(recTimer);
          const blob=new Blob(chunks,{type:mediaRec.mimeType||"audio/webm"}),r=new FileReader();
          r.onload=()=>{recB64=r.result;const p=$("#recPreview");p.src=recB64;p.style.display="block";$("#recStatus").textContent="تم التسجيل ("+Math.round(recB64.length/1024)+" ك.ب)";};
          r.readAsDataURL(blob);rb.textContent="🎙 تسجيل جديد";};
        let sec=0;mediaRec.start();rb.innerHTML='<span class="rec-dot"></span> إيقاف';$("#recStatus").textContent="بيسجّل… 0:00";
        recTimer=setInterval(()=>{sec++;$("#recStatus").textContent="بيسجّل… "+Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");if(sec>=120){mediaRec.stop();toast("أقصى مدة دقيقتين");}},1000);
      }catch(e){toast("لازم تسمح باستخدام المايك");}
    };
    $("#addLogBtn").onclick=async()=>{const text=$("#logText").value.trim(),kind=$("#logKind").value,follow=$("#logFollow").value,outcome=$("#logOutcome").value;
      if(!text&&!recB64&&!outcome){toast("اكتب ملاحظة أو سجّل نتيجة المكالمة");return;}
      const d=$("#logDate").value,t=$("#logTime").value;
      const ts=d?new Date(d+"T"+(t||"12:00")).getTime():Date.now();
      l.notes=l.notes||[];
      if(recB64){if(recB64.length>900000){toast("التسجيل كبير للسحابة — سجّل أقصر");return;}const v=uid();if(await saveVoice(v,recB64))l.notes.push({id:v,ts,kind:"voice",text,outcome:kind==="call"?outcome:undefined});recB64=null;}
      else{l.notes.push({id:uid(),ts,kind,text,outcome:kind==="call"?outcome:undefined});}
      if(follow)l.nextFollowUp=follow;
      await putLead(l);detailTab="timeline";renderDetail();renderLeadsAndDash();toast("تم الحفظ");};
  }
  window.addJob=async function(lid){
    if(!canWrite())return;
    const l=leads.find(x=>x.id===lid); if(!l)return;
    const titleEl=document.getElementById("newJobTitle"), valueEl=document.getElementById("newJobValue"),
      dateEl=document.getElementById("newJobDate"), currEl=document.getElementById("newJobCurrency"),
      statusEl=document.getElementById("newJobStatus"), probEl=document.getElementById("newJobProb"),
      editIdEl=document.getElementById("editJobId");
    const title=titleEl?titleEl.value.trim():"", value=valueEl?Number(valueEl.value):0,
      date=dateEl?dateEl.value:todayStr(), currency=currEl?currEl.value:(l.currency||"EGP"),
      status=statusEl?statusEl.value:"approved",
      probability=status==="pending"?Math.max(0,Math.min(100,Number(probEl?.value)||50)):100;
    if(!title||!value){toast(isEn()?"Enter a job title and value":"اكتب عنوان الـ Job والقيمة");return;}
    l.jobs=jobsOf(l).slice();
    const editId=editIdEl?editIdEl.value:"";
    if(editId){
      const idx=l.jobs.findIndex(j=>j.id===editId);
      if(idx>=0){
        const oldJob=l.jobs[idx];
        const oldTxt=fmt(oldJob.value)+" "+(oldJob.currency||"EGP"), newTxt=fmt(value)+" "+currency;
        const statusChanged=jobStatus(oldJob)!==status;
        l.jobs[idx]={...oldJob,title,value,currency,date,status,probability,editedBy:currentUserName||"—",editedAt:Date.now()};
        await putLead(l);
        let detail=title+": "+oldTxt+" ← "+newTxt;
        if(statusChanged)detail+=" · "+t("jobStatusLbl")+": "+(status==="approved"?t("jobApproved"):t("jobPending")+" "+probability+"%");
        logAudit(t("auditEditJob"),l.id,l.name,detail);
        renderDetail();renderLeadsAndDash();
        toast(t("jobUpdated"));
        return;
      }
    }
    l.jobs.push({id:uid(),title,value,currency,date,status,probability,addedBy:currentUserName||"—",ts:Date.now()});
    await putLead(l);
    logAudit(t("auditAddJob"),l.id,l.name,title+" — "+fmt(value)+" "+currency+" ("+(status==="approved"?t("jobApproved"):t("jobPending")+" "+probability+"%")+")");
    renderDetail();renderLeadsAndDash();
    toast(t("jobAdded"));
  };
  window.editJob=function(lid,jid){
    const l=leads.find(x=>x.id===lid); if(!l)return;
    const j=jobsOf(l).find(x=>x.id===jid); if(!j)return;
    const titleEl=document.getElementById("newJobTitle"), valueEl=document.getElementById("newJobValue"),
      dateEl=document.getElementById("newJobDate"), currEl=document.getElementById("newJobCurrency"),
      statusEl=document.getElementById("newJobStatus"), probEl=document.getElementById("newJobProb"), probWrapEl=document.getElementById("jobProbWrap"),
      editIdEl=document.getElementById("editJobId"), hdrEl=document.getElementById("addJobHdr-"+lid),
      btnEl=document.getElementById("addJobBtn-"+lid);
    if(titleEl)titleEl.value=j.title;
    if(valueEl)valueEl.value=j.value;
    if(dateEl)dateEl.value=j.date||todayStr();
    if(currEl)currEl.value=j.currency||"EGP";
    if(statusEl)statusEl.value=jobStatus(j);
    if(probEl)probEl.value=jobProbability(j);
    if(probWrapEl)probWrapEl.style.display=jobStatus(j)==="pending"?"block":"none";
    if(editIdEl)editIdEl.value=jid;
    if(hdrEl)hdrEl.textContent=t("editJobTitle");
    if(btnEl)btnEl.textContent=t("save");
    titleEl&&titleEl.scrollIntoView&&titleEl.scrollIntoView({behavior:"smooth",block:"center"});
  };
  window.deleteJob=async function(lid,jid){
    if(!canDelete())return;
    if(!confirm(t("jobDeleteConfirm")))return;
    const l=leads.find(x=>x.id===lid); if(!l)return;
    l.jobs=jobsOf(l).filter(j=>j.id!==jid);
    await putLead(l);
    logAudit(t("auditDeleteJob"),l.id,l.name,"");
    renderDetail();renderLeadsAndDash();
    toast(t("jobDeleted"));
  };
  // ── نظام طلبات نقل المسؤولية ──
  window.requestTransfer=async function(lid){
    const l=leads.find(x=>x.id===lid); if(!l||!canWrite())return;
    l.transferRequest={status:"pending",requestedBy:currentUserName,requestedByUid:currentUser?currentUser.uid:null,fromOwner:l.owner||null,ts:Date.now()};
    await putLead(l);
    logAudit(t("auditTransferReq"),l.id,l.name,t("transferFrom")+": "+(l.owner?ownerLabel(l.owner):"—"));
    renderDetail();renderLeadsAndDash();
    toast(t("transferRequested"));
  };
  window.approveTransfer=async function(lid){
    if(!isAdmin())return;
    const l=leads.find(x=>x.id===lid); if(!l||!l.transferRequest||l.transferRequest.status!=="pending")return;
    // نلاقي الـ owner key المطابق لاسم طالب النقل
    const req=l.transferRequest;
    const meta=OWNERS_META.find(o=>o.k===req.requestedBy||o.e===req.requestedBy);
    l.owner=meta?meta.k:req.requestedBy;
    l.transferRequest={...req,status:"approved",resolvedBy:currentUserName,resolvedAt:Date.now()};
    await putLead(l);
    logAudit(t("auditTransferApp"),l.id,l.name,t("transferTo")+": "+ownerLabel(l.owner));
    renderDetail();renderLeadsAndDash();
    if(document.getElementById("tab-users")?.classList.contains("active"))loadUsersTab();
    toast(t("transferApproved"));
  };
  window.rejectTransfer=async function(lid){
    if(!isAdmin())return;
    const l=leads.find(x=>x.id===lid); if(!l||!l.transferRequest||l.transferRequest.status!=="pending")return;
    l.transferRequest={...l.transferRequest,status:"rejected",resolvedBy:currentUserName,resolvedAt:Date.now()};
    await putLead(l);
    logAudit(t("auditTransferRej"),l.id,l.name,"");
    renderDetail();renderLeadsAndDash();
    if(document.getElementById("tab-users")?.classList.contains("active"))loadUsersTab();
    toast(t("transferRejected"));
  };
  window.delNote=async function(lid,nid,isV){if(!confirm("حذف التسجيل ده؟"))return;const l=leads.find(x=>x.id===lid);l.notes=l.notes.filter(n=>n.id!==nid);if(isV)delVoice(nid);await putLead(l);renderDetail();renderLeadsAndDash();};
  window.editNote=function(lid,nid){
    const l=leads.find(x=>x.id===lid);if(!l)return;
    const n=l.notes.find(x=>x.id===nid);if(!n||n.kind==="voice")return;
    const newText=prompt("تعديل النص:",n.text||"");
    if(newText===null)return;
    n.text=newText.trim();
    putLead(l).then(()=>{renderDetail();renderLeadsAndDash();toast("تم التعديل");});
  };
