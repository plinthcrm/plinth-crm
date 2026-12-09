  // ---- nav ----
  function renderAll(){renderDash();renderLeads();renderReport();}
  function renderLeadsAndDash(){renderDash();renderLeads();renderKanban();updatePendingTransferBadge();}
  function updatePendingTransferBadge(){
    if(!isAdmin())return;
    const badge=document.getElementById("pendingTransferBadge");
    if(!badge)return;
    const pending=leads.filter(l=>l.transferRequest&&l.transferRequest.status==="pending");
    if(pending.length){badge.textContent=pending.length;badge.style.display="inline-block";}
    else badge.style.display="none";
  }
  function closeAll(){$("#formOverlay").classList.remove("show");$("#detailOverlay").classList.remove("show");}
  $$('nav.tabs button').forEach(b=>b.onclick=()=>{$$('nav.tabs button').forEach(x=>x.classList.remove("active"));b.classList.add("active");$$('.view').forEach(v=>v.classList.remove("active"));$("#tab-"+b.dataset.tab).classList.add("active");window.scrollTo(0,0);
    if(b.dataset.tab==="pipeline")renderKanban();
    if(b.dataset.tab==="settings")renderSettingsPanel();
    if(b.dataset.tab==="leads"){
      // تصفير الفلاتر عند الدخول المباشر لتبويب العملاء (مش عبر KPI/quick filter)
      quickFilter=null;
      $("#searchInput").value="";$("#statusFilter").value="";$("#ownerFilter").value="";$("#sourceFilter").value="";$("#qualityFilter").value="";if($("#projFilter"))$("#projFilter").value="";const bfe=document.getElementById("budgetFilter");if(bfe)bfe.value="";["campFilter","regDays","rgFrom","rgTo"].forEach(i=>{const e=document.getElementById(i);if(e)e.value="";});drill=null;
      const htc=document.getElementById("hideTerminalCheck");if(htc)htc.checked=true;
      const lac=document.getElementById("lookalikeCheck");if(lac)lac.checked=false;
      renderLeads();
    }
  });
  $("#addFab").onclick=()=>openForm();
  $("#searchInput").oninput=renderLeads;$("#statusFilter").onchange=renderLeads;$("#ownerFilter").onchange=renderLeads;$("#sourceFilter").onchange=renderLeads;$("#qualityFilter").onchange=renderLeads;$("#budgetFilter").onchange=renderLeads;$("#projFilter").onchange=renderLeads;
  document.getElementById("hideTerminalCheck")?.addEventListener("change",renderLeads);
  document.getElementById("lookalikeCheck")?.addEventListener("change",e=>{
    // lookalike: uncheck hideTerminal to show won, and clear status filter
    if(e.target.checked){
      const htc=document.getElementById("hideTerminalCheck");if(htc)htc.checked=false;
      const sf=$("#statusFilter");if(sf)sf.value="";
    }
    renderLeads();
  });
  $$('[data-close]').forEach(b=>b.onclick=closeAll);$$('[data-close-detail]').forEach(b=>b.onclick=()=>$("#detailOverlay").classList.remove("show"));$$('[data-close-import]').forEach(b=>b.onclick=()=>$("#importOverlay").classList.remove("show"));
  $$('.overlay').forEach(o=>o.onclick=e=>{if(e.target===o)o.classList.remove("show");});
  // ESC key: close topmost open overlay
  document.addEventListener("keydown",e=>{
    if(e.key!=="Escape")return;
    const order=["addUserOverlay","mergeOverlay","importOverlay","formOverlay","detailOverlay"];
    for(const id of order){const el=document.getElementById(id);if(el&&el.classList.contains("show")){el.classList.remove("show");break;}}
  });
  // Body scroll lock: prevent background scroll when modal is open
  const overlayIds=["formOverlay","detailOverlay","importOverlay","addUserOverlay","mergeOverlay"];
  let savedScrollY=0;
  function updateBodyLock(){
    const anyOpen=overlayIds.some(id=>document.getElementById(id)?.classList.contains("show"));
    const wasOpen=document.body.classList.contains("modal-open");
    if(anyOpen&&!wasOpen){
      // قفل: احفظ مكان الـ scroll وثبّت الصفحة عنده
      savedScrollY=window.scrollY||window.pageYOffset||0;
      document.body.style.top=(-savedScrollY)+"px";
      document.body.classList.add("modal-open");
    } else if(!anyOpen&&wasOpen){
      // فتح: ارجع لنفس مكان الـ scroll
      document.body.classList.remove("modal-open");
      document.body.style.top="";
      window.scrollTo(0,savedScrollY);
    }
  }
  // Patch classList.add/remove on overlays to trigger lock
  overlayIds.forEach(id=>{
    const el=document.getElementById(id); if(!el)return;
    const orig={add:el.classList.add.bind(el.classList),remove:el.classList.remove.bind(el.classList)};
    el.classList.add=(...args)=>{orig.add(...args);if(args.includes("show"))updateBodyLock();};
    el.classList.remove=(...args)=>{orig.remove(...args);if(args.includes("show"))updateBodyLock();};
  });

  $("#statusFilter").innerHTML='<option value="">'+t("allStatuses")+'</option>'+STATUSES.map(s=>`<option value="${s.k}">${L(s)}</option>`).join("");
  $("#f-cancelReason").innerHTML='<option value="">'+t("chooseReasonOpt")+'</option>'+CANCEL_REASONS.map(r=>`<option value="${esc(r.k)}">${esc(reasonLabel(r))}</option>`).join("");
  $("#f-lostReason").innerHTML='<option value="">'+t("chooseReasonOpt")+'</option>'+LOST_REASONS.map(r=>`<option value="${esc(r.k)}">${esc(reasonLabel(r))}</option>`).join("");
  $("#f-budgetFit").innerHTML=BUDGET_FIT.map(b=>`<option value="${b.k}">${L(b)}</option>`).join("");
  $("#qualityFilter").innerHTML='<option value="">'+t("allQuality")+'</option>'+QUALITY.map(q=>`<option value="${q.k}">${L(q)}</option>`).join("");
  $("#budgetFilter").innerHTML=budgetOptsHtml();
  $("#projFilter").innerHTML=`<option value="">${X("كل أنواع المشاريع","All project types")}</option><option value="__hv">${X("⭐ عالي القيمة (فيلا/تاون/توين أو +250م²)","⭐ High-value (villa/town/twin or 250+ sqm)")}</option>`+[["فيلا","Villa"],["تاون هاوس","Townhouse"],["توين هاوس","Twin house"],["دوبلكس","Duplex"],["شقة","Apartment"]].map(p=>`<option value="${p[0]}">${X(p[0],p[1])}</option>`).join("");
  const kbBudgetEl=document.getElementById("kbBudget");if(kbBudgetEl){kbBudgetEl.innerHTML=budgetOptsHtml();kbBudgetEl.addEventListener("change",renderKanban);}
  $("#ownerFilter").innerHTML='<option value="">'+t("allOwners")+'</option>'+OWNERS.map(o=>`<option value="${esc(o)}">${esc(ownerLabel(o))}</option>`).join("");
  const kbOwnerEl=document.getElementById("kbOwner");
  if(kbOwnerEl) kbOwnerEl.innerHTML='<option value="">'+t("allOwners")+'</option>'+OWNERS.map(o=>`<option value="${esc(o)}">${esc(ownerLabel(o))}</option>`).join("");
  kbOwnerEl&&kbOwnerEl.addEventListener("change",renderKanban);
  const kbPriorityEl=document.getElementById("kbPriority");
  if(kbPriorityEl) kbPriorityEl.innerHTML=`<option value="">${t("allPriorities")}</option><option value="3">★★★</option><option value="2">★★</option><option value="1">★</option>`;
  kbPriorityEl&&kbPriorityEl.addEventListener("change",renderKanban);

  // طي/فتح كروت لوحة المتابعة بسهم (والحالة بتتحفظ على الجهاز)
  (function(){let st={};try{st=JSON.parse(localStorage.getItem("crm:collapsed2")||"{}");}catch(e){}
    const DEF_CLOSED=["prio","stale","reeng"];
    document.querySelectorAll(".collapsible").forEach(c=>{const id=c.dataset.cid;if(st[id]===undefined?DEF_CLOSED.includes(id):st[id])c.classList.add("closed");
      const h=c.querySelector(".card-h");if(h)h.addEventListener("click",()=>{c.classList.toggle("closed");st[id]=c.classList.contains("closed");try{localStorage.setItem("crm:collapsed2",JSON.stringify(st));}catch(e){}});});})();
  const kbDM=document.getElementById("kbDateMode"),kbDP=document.getElementById("kbDatePreset");
  if(kbDM){kbDM.innerHTML=`<option value="stage">${t("kdStage")}</option><option value="updated">${t("kdUpdated")}</option><option value="received">${t("kdReceived")}</option>`;kbDM.title=t("kdHint");
    kbDP.innerHTML=`<option value="">${t("kdAll")}</option><option value="today">${t("kdToday")}</option><option value="yesterday">${t("kdYesterday")}</option><option value="7">${t("kd7")}</option><option value="30">${t("kd30")}</option><option value="month">${t("kdMonth")}</option><option value="custom">${t("kdCustom")}</option>`;
    const syncKd=()=>{document.getElementById("kbDateCustom").style.display=kbDP.value==="custom"?"inline-flex":"none";kbDP.style.borderColor=kbDP.value?"var(--gold)":"";renderKanban();};
    kbDM.addEventListener("change",renderKanban);kbDP.addEventListener("change",syncKd);
    ["kbDateFrom","kbDateTo"].forEach(id=>document.getElementById(id).addEventListener("change",renderKanban));}

  document.getElementById("kbShowClosed")?.addEventListener("change",renderKanban);
  $("#sourceFilter").innerHTML='<option value="">'+t("allSources")+'</option>'+SOURCES.map(s=>`<option value="${s.k}">${L(s)}</option>`).join("");

  // ---- user management (admin only) ----
  async function loadUsersTab(){
    if(!isAdmin())return;
    // عرض حالة النسخ الاحتياطي التلقائي
    (async()=>{
      const el=document.getElementById("autoBackupStatus");
      if(!el)return;
      try{
        const metaSnap=await db.collection("backups").doc("_meta").get();
        if(metaSnap.exists){
          const d=metaSnap.data();
          const dt=new Date(d.lastAutoBackupAt).toLocaleString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
          el.innerHTML=`<div class="muted" style="font-size:12.5px">${t("lastAutoBackup")}: <b style="color:var(--ink)">${dt}</b> · ${t("byUser")} ${esc(d.lastAutoBackupBy||"—")}</div>`;
        } else {
          el.innerHTML=`<div class="muted" style="font-size:12.5px">${t("noAutoBackupYet")}</div>`;
        }
      }catch(e){ el.innerHTML=`<div class="muted" style="font-size:12.5px">${t("noAutoBackupYet")}</div>`; }
    })();
    try{
      const snap=await db.collection("users").get();
      const users=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.name||"").localeCompare(b.name||""));
      // رتبة كل دور — الأعلى رقماً هو الأقوى. Admin يقدر يغيّر بس اللي رتبته أقل منه، محدش يقدر يغيّر Super Admin أو نفسه
      const RANK={super_admin:4,admin:3,sales:2,marketing:2,viewer:1};
      const myRank=RANK[actualRole]||0;
      $("#usersList").innerHTML=users.length?`<table class="perf"><thead><tr><th>${t("nameCol")}</th><th>${t("emailCol")}</th><th>${t("roleCol")}</th><th></th></tr></thead><tbody>`+
        users.map(u=>{
          const isSelf=u.id===currentUser.uid;
          const targetRank=RANK[u.role]||0;
          // يقدر يغيّر لو مش نفسه، ومش super_admin، ورتبته أقل من رتبتي
          const canChangeThis=isSuperAdmin() ? (!isSelf && u.role!=="super_admin") : (!isSelf && targetRank<myRank);
          const roleCell=canChangeThis
            ? `<select data-uid="${esc(u.id)}" class="roleSelect" style="border:1px solid var(--line);border-radius:8px;padding:5px 8px;font-family:inherit;font-size:12.5px;background:var(--paper)">
                ${Object.entries(ROLES).filter(([k])=>isSuperAdmin()||RANK[k]<myRank).map(([k,tx])=>`<option value="${k}" ${k===u.role?"selected":""}>${tx}</option>`).join("")}
              </select>`
            : `<span style="font-size:12.5px;font-weight:600">${esc(ROLES[u.role]||u.role)}</span>`;
          return `<tr>
          <td style="font-weight:600">${esc(u.name||"")}</td>
          <td style="font-size:12.5px">${esc(u.email||"")}</td>
          <td>${roleCell}</td>
          <td>${isSelf?`<span class="muted" style="font-size:12px">${t("you")}</span>`:(canDelete()&&canChangeThis?`<button class="btn btn-danger btn-sm" onclick="deleteUser('${esc(u.id)}','${esc(u.name||u.email)}')">${t("del")}</button>`:"")}</td>
        </tr>`;}).join("")+`</tbody></table>`
      :`<p class="muted" style="padding:12px 0">${t("noUsers")}</p>`;
      // role change handler
      $$(".roleSelect").forEach(sel=>sel.onchange=async e=>{
        const uid=sel.dataset.uid, newRole=e.target.value;
        await db.collection("users").doc(uid).update({role:newRole});
        logAudit(t("roleChangeAction"),uid,sel.closest("tr").querySelector("td").textContent,"→ "+ROLES[newRole]);
        toast(t("roleUpdated"));
        loadUsersTab();
      });
      // pending ownership transfer requests — من كل الـ leads اللي عندها transferRequest.status==='pending'
      const pending=leads.filter(l=>l.transferRequest&&l.transferRequest.status==="pending");
      const badge=document.getElementById("pendingTransferBadge");
      if(badge){ if(pending.length){badge.textContent=pending.length;badge.style.display="inline-block";} else badge.style.display="none"; }
      const ptList=document.getElementById("pendingTransfersList");
      if(ptList){
        ptList.innerHTML=pending.length?pending.map(l=>`<div class="info-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
          <div><div style="font-weight:600;font-size:13.5px">${esc(l.name)}</div>
          <div class="muted" style="font-size:11.5px;margin-top:2px">${t("transferFrom")} ${l.transferRequest.fromOwner?esc(ownerLabel(l.transferRequest.fromOwner)):"—"} ${t("transferTo")} ${esc(l.transferRequest.requestedBy)}</div></div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-primary btn-sm" onclick="approveTransfer('${l.id}')">${t("approve")}</button>
            <button class="btn btn-danger btn-sm" onclick="rejectTransfer('${l.id}')">${t("reject")}</button>
          </div></div>`).join("") : `<p class="muted" style="padding:8px 0">${t("noPendingTransfers")}</p>`;
      }
      // load audit
      const aSnap=await db.collection("audit").orderBy("ts","desc").limit(50).get();
      const rows=aSnap.docs.map(d=>d.data());
      $("#auditLog").innerHTML=rows.length?`<table class="perf"><thead><tr><th>${t("userCol")}</th><th>${t("actionCol")}</th><th>${t("client")}</th><th>${t("timeCol")}</th></tr></thead><tbody>`+
        rows.map(r=>`<tr><td style="font-weight:600">${esc(r.userName||"")}</td><td>${esc(auditActionLabel(r.action))}</td><td style="font-size:12.5px">${esc(r.leadName||r.detail||"")}</td><td class="muted" style="font-size:11.5px">${new Date(r.ts).toLocaleString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</td></tr>`).join("")+`</tbody></table>`
      :`<p class="muted" style="padding:12px 0">${t("auditEmpty")}</p>`;
    }catch(e){$("#usersList").innerHTML=`<p class="muted">${t("usersLoadErr")}</p>`;}
  }
  function openAddUser(){if(!isAdmin())return; document.getElementById("addUserOverlay").classList.add("show");}
  window.openAddUser=openAddUser;
  window.deleteUser=async function(uid,name){
    if(!confirm("حذف مستخدم "+name+" ؟ هيتحذف من قاعدة البيانات بس — مش هيتحذف من Firebase Auth."))return;
    await db.collection("users").doc(uid).delete();
    logAudit(t("auditDeleteUser"),uid,name);
    toast("تم حذفه من الصلاحيات");
    loadUsersTab();
  };
  // create user using secondary app instance (doesn't log out current admin)
  document.getElementById("auSaveBtn").onclick=async function(){
    const name=$("#au-name").value.trim(), email=$("#au-email").value.trim();
    const pass=$("#au-pass").value, role=$("#au-role").value;
    const errEl=$("#auErr"); errEl.style.display="none";
    if(!name||!email||!pass){errEl.textContent="أكمل كل الحقول";errEl.style.display="block";return;}
    if(pass.length<6){errEl.textContent="كلمة المرور 6 أحرف على الأقل";errEl.style.display="block";return;}
    this.textContent="جاري الإنشاء…"; this.disabled=true;
    try{
      const sec=firebase.initializeApp(window.FIREBASE_CONFIG,"secondary_"+uid());
      const cred=await sec.auth().createUserWithEmailAndPassword(email,pass);
      const newUid=cred.user.uid;
      await sec.auth().signOut(); await sec.delete();
      await db.collection("users").doc(newUid).set({name,email,role,createdAt:Date.now(),createdBy:currentUser.uid});
      logAudit(t("auditAddUser"),newUid,name,t("auditRoleLbl")+": "+ROLES[role]);
      document.getElementById("addUserOverlay").classList.remove("show");
      $("#au-name").value=""; $("#au-email").value=""; $("#au-pass").value="";
      toast("تم إنشاء المستخدم ✓");
      loadUsersTab();
    }catch(e){errEl.textContent=e.code==="auth/email-already-in-use"?"البريد مسجّل مسبقًا":"خطأ: "+e.message;errEl.style.display="block";}
    this.textContent="إنشاء المستخدم"; this.disabled=false;
  };

  // ---- view-only mode ----
  function applyViewMode(){
    if(!VIEW)return;
    ["addFab","importBtn","backupBtn","restoreBtn","resetBtn","exportBtn"].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display="none";});
    const b=document.querySelector(".brand span");if(b)b.innerHTML='👁 وضع العرض فقط · للاطّلاع فقط';
  }

  (function init(){
    applyLang();
    applyTheme();
    // ترجمة عناصر الواجهة الثابتة
    (function localizeChrome(){
      const set=(sel,val)=>{const el=document.querySelector(sel);if(el)el.textContent=val;};
      set('nav.tabs button[data-tab="dash"]',t("dash"));
      set('nav.tabs button[data-tab="pipeline"]',t("pipeline"));
      set('nav.tabs button[data-tab="leads"]',t("leads"));
      set('nav.tabs button[data-tab="report"]',t("report"));
      set('#usersTabBtn',t("users"));
      set('#settingsTabBtn',isEn()?"⚙ Settings":"⚙ الإعدادات");
      set('#settingsTitle',isEn()?"⚙ Admin panel — Settings":"⚙ لوحة الإدارة — الإعدادات");
      set('#langBtn', isEn()?"EN":"AR");
      set('#kbTitle',t("pipeline"));
      set('#kbShowClosedLbl',t("showClosed"));
      set('#kbHint',t("dragHint"));set('#kbDlAll',t("kbDlAllLbl"));
      // العنوانين دول فيهم <span> عداد جوه — نحدّث النص بس ونسيب الـ span
      const setPrefix=(sel,val,span)=>{const el=document.querySelector(sel);if(el){const s=el.querySelector(span);el.textContent=val+" ";if(s)el.appendChild(s);}};
      setPrefix('#prioTitleEl',t("prioTitle"),'#prioCount');
      setPrefix('#staleTitleEl',t("staleTitle"),'#staleCountEl');
      set('#pipelineStagesTitle',t("pipelineStages"));
      setPrefix('#ownerPerfTitleEl',t("ownerPerf")+" ",'#ownerPerfSub');
      const opSub=document.getElementById("ownerPerfSub"); if(opSub)opSub.textContent=t("teamPerfSub");
      set('#perfReportTitle',t("perfReport"));
      set('#rptFromLbl',t("fromDate"));
      set('#rptToLbl',t("toDate"));
      set('#rptMonthLbl',t("orPickMonth"));
      set('#rptApply',t("apply"));
      set('#rptClear',t("allPeriods"));
      // بناء قائمة الشهور ديناميكياً باللغة الحالية
      const rptMonthSel=document.getElementById("rptMonth");
      if(rptMonthSel){
        let opts=`<option value="">${t("allPeriods")}</option>`;
        const yr=new Date().getFullYear();
        for(let m=1;m<=12;m++){
          const d=new Date(yr,m-1,1);
          const label=d.toLocaleDateString(isEn()?"en-GB":"ar-EG",{month:"long",year:"numeric"});
          const val=yr+"-"+String(m).padStart(2,"0");
          opts+=`<option value="${val}">${label}</option>`;
        }
        rptMonthSel.innerHTML=opts;
      }
      set('#rptOwnerLbl',t("flOwner"));
      set('#rptSourceLbl',t("flSource"));
      const rptOwnerSel=document.getElementById("rptOwner");
      if(rptOwnerSel){const cur=rptOwnerSel.value;rptOwnerSel.innerHTML=`<option value="">${t("allOwners")}</option>`+OWNERS.map(o=>`<option value="${esc(o)}">${esc(ownerLabel(o))}</option>`).join("");rptOwnerSel.value=cur;}
      const rptSourceSel=document.getElementById("rptSource");
      if(rptSourceSel){const cur=rptSourceSel.value;rptSourceSel.innerHTML=`<option value="">${t("allSources")}</option><option value="__social__">${t("socialMediaOnly")}</option>`+SOURCES.map(s=>`<option value="${esc(s.k)}">${esc(L(s))}</option>`).join("");rptSourceSel.value=cur;}
      set('#rptCustomizeLbl',t("customizeReport"));
      set('#rptApplyTemplateLbl',t("apply"));
      set('#rptSaveTemplateLbl',t("saveAsTemplate"));
      const rptTplName=document.getElementById("rptTemplateName"); if(rptTplName)rptTplName.placeholder=t("templateNamePh");
      if(document.getElementById("rptWidgetPicker")&&document.getElementById("rptWidgetPicker").innerHTML)renderWidgetPicker();
      set('#hideTerminalLbl',t("hideTerminal"));
      set('#lookalikeLbl',t("lookalike"));
      set('#outreachBtnLbl',isEn()?"Follow-up / intro messages":"رسائل متابعة / تعريف");
      set('#usersMgmtTitle',t("users").replace(/^👤\s*/,""));
      set('#newUserBtn',"＋ "+t("newUser"));
      set('#addUserModalTitle',t("newUser"));
      set('#auditLogTitle',t("auditLogTitle"));
      set('#pendingTransfersTitle',"⏳ "+t("pendingTransfers"));
      set('#autoBackupTitle',"💾 "+t("lastAutoBackup"));
      set('#importBtn',t("importExcel"));
      set('#backupBtn',t("backupBtn"));
      set('#restoreBtn',t("restoreBtnLbl"));
      set('#exportBtn',t("exportCsv"));
      set('#logoutBtn',t("logout"));
      set('#fFollowupLbl',t("nextFollowupField"));
      set('#firstNoteLblEl',t("firstNoteLbl"));
      const fNote=document.getElementById("f-note"); if(fNote)fNote.placeholder=t("firstNotePh");
      set('#mergeModalTitle',t("mergeDuplicateTitle"));
      set('#detailModalTitle',t("detailModalTitle"));
      set('#fh-basic',t("fhBasic"));set('#fl-name',t("flName"));set('#fl-phone',t("flPhone"));
      set('#fl-verified',t("flVerified"));set('#fl-phone2',t("flPhone2"));set('#fl-email',t("flEmail"));
      set('#fl-owner',t("flOwner"));set('#fl-rdate',t("flRdate"));set('#fl-rtime',t("flRtime"));
      set('#fh-source',t("fhSource"));set('#fl-source',t("flSource"));set('#fl-campaign',t("flCampaign"));
      set('#fl-platform',t("flPlatform"));set('#fl-campname',t("flCampname"));
      set('#fl-adname',t("flAdname"));set('#fl-adset',t("flAdset"));
      set('#fh-service',t("fhService"));set('#fl-servicetype',t("flServicetype"));
      set('#fh-project',t("fhProject"));set('#fl-cat',t("flCat"));set('#fl-sub',t("flSub"));set('#fl-area',t("flArea"));
      set('#fl-location',t("flLocation"));set('#fl-district',t("flDistrict"));set('#fl-compound',t("flCompound"));
      set('#fh-value',t("fhValue"));set('#fl-value',t("flValue"));set('#fl-currency',t("flCurrency"));set('#fl-status',t("flStatus"));
      set('#fl-meetingtype',t("flMeetingtype"));set('#fl-quality',t("flQuality"));set('#fl-budgetfit',t("flBudgetfit"));
      set('#fl-job',t("flJob"));set('#fl-residence',t("flResidence"));
      set('#fl-cancelreason',t("flCancelreason"));set('#fl-lostreason',t("flLostreason"));
      set('#fl-quotestart',t("flQuotestart"));set('#fl-quotesubmit',t("flQuotesubmit"));
      set('#fh-notes',t("fhNotes"));set('#fl-drive',t("flDrive"));set('#fl-pain',t("flPain"));set('#fl-plus',t("flPlus"));
      const phMap={"f-job":"phJob","f-residence":"phResidence","f-pain":"phPain","f-plus":"phPlus"};
      Object.entries(phMap).forEach(([id,key])=>{const el=document.getElementById(id);if(el)el.placeholder=t(key);});
      set('#saveLeadBtn',t("save"));set('#deleteLeadBtn',t("del"));set('#ncAddBtn',isEn()?"Add Campaign":"إضافة الكامبين");
      // وحدات المساحة: القيمة المحفوظة عربي ثابت (توافق مع بيانات قديمة)، العرض بس بيتترجم
      const auEl=document.getElementById("f-area-unit");
      if(auEl){
        const cur=auEl.value;
        auEl.innerHTML=`<option value="م²">${t("unitSqm")}</option><option value="فدان">${t("unitFeddan")}</option><option value="متر طولي">${t("unitLinear")}</option><option value="قيراط">${t("unitQirat")}</option>`;
        if(cur)auEl.value=cur;
      }
      set('#formTitle',t("newLeadTitle"));
      set('#addFab',t("newLead"));
      const si=document.getElementById("searchInput"); if(si)si.placeholder=t("search");
      if(isEn()){
        const br=document.querySelector(".brand span"); if(br)br.textContent="Leads & Inquiries · Sales Pipeline";
        set('#mktExportBtn',t("mktExport"));
        set('#printBtn',t("print"));
      }
    })();
    applyViewMode();
    $("#loadingState").innerHTML='<div class="spinner"></div>جاري تحميل…';
    try{ initCloud(); }
    catch(e){ $("#loadingState").innerHTML='<div style="padding:30px;line-height:1.8">⚠ التطبيق محتاج يفتح من اللينك المستضاف.<br>تأكد من الاتصال بالنت.</div>'; }
    // users tab nav
    const usersTabBtn=document.getElementById("usersTabBtn");
    if(usersTabBtn) usersTabBtn.onclick=()=>{
      $$('nav.tabs button').forEach(x=>x.classList.remove("active")); usersTabBtn.classList.add("active");
      $$('.view').forEach(v=>v.classList.remove("active")); $("#tab-users").classList.add("active");
      loadUsersTab(); window.scrollTo(0,0);
    };
    $("#tab-dash").classList.add("active");
  })();