  // ---- cloud storage ----
  function initCloud(){
    if(typeof firebase==="undefined"||!window.FIREBASE_CONFIG)throw new Error("no-firebase");
    firebase.initializeApp(window.FIREBASE_CONFIG);
    db=firebase.firestore(); auth=firebase.auth();
    // login button
    const loginBtn=$("#loginBtn");
    if(loginBtn) loginBtn.onclick=async()=>{
      const email=$("#loginEmail").value.trim(), pass=$("#loginPass").value;
      const errEl=$("#loginErr"); errEl.style.display="none";
      const lockedSecs=checkLoginLock(email);
      if(lockedSecs){
        errEl.textContent=t("loginLocked").replace("{s}",lockedSecs>60?Math.ceil(lockedSecs/60)+" "+t("minutesWord"):lockedSecs+" "+t("secondsWord"));
        errEl.style.display="block";
        return;
      }
      loginBtn.textContent="جاري الدخول…"; loginBtn.disabled=true;
      try{ await auth.signInWithEmailAndPassword(email,pass); clearLoginAttempts(email); }
      catch(e){
        const isBadCred=e.code==="auth/invalid-credential"||e.code==="auth/wrong-password"||e.code==="auth/user-not-found";
        if(isBadCred){
          const rec=recordFailedLogin(email);
          if(rec.lockedUntil){
            const secs=Math.ceil((rec.lockedUntil-Date.now())/1000);
            errEl.textContent=t("loginLocked").replace("{s}",secs>60?Math.ceil(secs/60)+" "+t("minutesWord"):secs+" "+t("secondsWord"));
          } else {
            errEl.textContent=t("wrongCreds")+" ("+(5-rec.count)+" "+t("attemptsLeft")+")";
          }
        } else { errEl.textContent="خطأ: "+e.message; }
        errEl.style.display="block"; loginBtn.textContent="دخول"; loginBtn.disabled=false;
      }
    };
    // allow login on Enter
    ["loginEmail","loginPass"].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener("keydown",e=>{if(e.key==="Enter")loginBtn&&loginBtn.click();});});
    // auth state
    auth.onAuthStateChanged(async user=>{
      if(!user){ showLogin(); return; }
      currentUser=user;
      // load role from Firestore
      try{
        const snap=await db.collection("users").doc(user.uid).get();
        if(snap.exists){ const d=snap.data(); currentRole=d.role; currentUserName=d.name||user.email; }
        else{
          // first user ever → make admin
          const allUsers=await db.collection("users").get();
          currentRole=allUsers.empty?"super_admin":"viewer";
          currentUserName=user.email.split("@")[0];
          await db.collection("users").doc(user.uid).set({name:currentUserName,email:user.email,role:currentRole,createdAt:Date.now()});
        }
      }catch(e){ currentRole="viewer"; currentUserName=user.email; }
      actualRole=currentRole; // احفظ الدور الحقيقي قبل أي "View As"
      // استرجع وضع "عرض كـ..." المحفوظ محلياً (Super Admin بس)
      if(actualRole==="super_admin"){
        try{
          const saved=sessionStorage.getItem("crm:viewAs");
          if(saved && saved!=="super_admin") currentRole=saved;
        }catch(e){}
      }
      showApp();
      startListeners();
    });
  }
  function showLogin(){
    $("#loginScreen").style.display="flex";
    $("#loginBtn").textContent="دخول"; $("#loginBtn").disabled=false;
    document.querySelector("header").style.display="none";
    document.getElementById("app").style.display="none";
    document.getElementById("addFab").style.display="none";
    window.mkOnLogin&&window.mkOnLogin();
  }
  function showApp(){
    $("#loginScreen").style.display="none";
    document.querySelector("header").style.display="block";
    document.getElementById("app").style.display="block";
    // show user chip
    const chip=$("#userChip"); chip.style.display="flex";
    $("#userChipName").textContent=currentUserName;
    $("#userChipRole").textContent=ROLES[currentRole]||currentRole;
    // role-based UI
    applyRoleUI();
    updateViewAsBanner();
    window.mkOnShow&&window.mkOnShow();
  }
  window.setViewAs=function(role){
    if(actualRole!=="super_admin")return; // حماية إضافية
    currentRole=role;
    try{ sessionStorage.setItem("crm:viewAs",role); }catch(e){}
    applyRoleUI();
    updateViewAsBanner();
    renderAll();
    window.mkRoleChanged&&window.mkRoleChanged();
    if(document.getElementById("tab-pipeline")?.classList.contains("active"))renderKanban();
    toast(role==="super_admin"?(isEn()?"Back to your own view":"رجعت لعرضك الأصلي"):(isEn()?"Now viewing as "+ROLES[role]:"دلوقتي بتشوف كـ "+ROLES[role]));
  };
  function updateViewAsBanner(){
    let bar=document.getElementById("viewAsBanner");
    const active=actualRole==="super_admin" && currentRole!=="super_admin";
    if(active){
      if(!bar){
        bar=document.createElement("div"); bar.id="viewAsBanner";
        bar.style.cssText="position:sticky;top:0;z-index:40;background:var(--gold);color:#3A2E14;text-align:center;font-size:12.5px;font-weight:700;padding:6px 10px";
        document.body.insertBefore(bar, document.body.firstChild);
      }
      bar.innerHTML=(isEn()?`👁 Viewing as ${ROLES[currentRole]} — `:`👁 عرض كـ ${ROLES[currentRole]} — `)+
        `<a href="#" onclick="setViewAs('super_admin');return false" style="color:#3A2E14;text-decoration:underline">${isEn()?"exit":"رجوع"}</a>`;
    } else if(bar) bar.remove();
  }
  function applyRoleUI(){
    // admin-only elements — تعتمد على الدور الحقيقي (actualRole) عشان View As متفتحش ثغرة صلاحيات
    const trueIsAdmin=()=>actualRole==="super_admin"||actualRole==="admin";
    const trueIsSuper=()=>actualRole==="super_admin";
    const adminOnly=["usersTabBtn"];
    adminOnly.forEach(id=>{const el=document.getElementById(id);if(el)el.style.display=trueIsAdmin()?"":"none";});
    // طبقة عرض الصلاحيات (settings/permissions): تابات بتتخبّى عن أدوار معينة. بتتبع الدور الحالي (View As بيعاينها). تابات الأدمن ما بتتخبّاش.
    [["pipeline","#pipeTabBtn"],["report",'nav.tabs button[data-tab="report"]']].forEach(([tab,sel])=>{
      const b=document.querySelector(sel);if(!b)return;
      const hide=permTabHidden(tab,currentRole);
      b.style.display=hide?"none":"";
      if(hide){const v=document.getElementById("tab-"+tab);if(v&&v.classList.contains("active")){const d=document.querySelector('nav.tabs button[data-tab="dash"]');if(d)d.click();}}
    });
    const superOnly=["resetBtn","settingsTabBtn"];
    superOnly.forEach(id=>{const el=document.getElementById(id);if(el)el.style.display=trueIsSuper()?"":"none";});
    // super-admin badge
    const chip=$("#userChip"); if(trueIsSuper()&&chip)chip.style.outline="2px solid var(--clay)";
    // View As selector — يظهر بس للـ Super Admin الحقيقي
    const vas=document.getElementById("viewAsSelect");
    if(vas){
      if(trueIsSuper()){
        vas.style.display="inline-block";
        if(!vas.dataset.filled){
          vas.innerHTML=`<option value="super_admin">👁 ${isEn()?"View as: Myself":"عرض كـ: نفسي"}</option>`+
            ["admin","sales","marketing","viewer"].map(r=>`<option value="${r}">👁 ${isEn()?"View as":"عرض كـ"}: ${ROLES[r]}</option>`).join("");
          vas.dataset.filled="1";
          vas.value=currentRole; // يعكس أي View As محفوظ من قبل
          vas.onchange=()=>window.setViewAs(vas.value);
        } else { vas.value=currentRole; }
      } else vas.style.display="none";
    }
    // write-only elements (import: sales/marketing can upload only)
    const canImport=()=>currentRole==="super_admin"||currentRole==="admin"||currentRole==="sales"||currentRole==="marketing";
    // addFab (manual add): sales+ only, not marketing
    const fabEl=document.getElementById("addFab");
    if(fabEl)fabEl.style.display=(canWrite()&&currentRole!=="marketing")?"":"none";
    // importBtn: sales + marketing can upload Excel
    const impEl=document.getElementById("importBtn");
    if(impEl)impEl.style.display=canImport()?"":"none";
    // backup/export: admin+ only — الدور الحقيقي فقط (View As متسمحش بعمل Backup باسم دور تاني)
    const adminTools=["backupBtn","restoreBtn","exportBtn"];
    // mktExportBtn متاح للتسويق والأدمن (مفيهوش أرقام مالية)
    adminTools.forEach(id=>{const el=document.getElementById(id);if(el)el.style.display=trueIsAdmin()?"":"none";});
    // marketing: can see all tabs but with restricted data
    // (no longer redirect to report-only)
  }
  window.doLogout=async function(){ try{await auth.signOut();}catch(e){} };
  let autoBackupChecked=false;
  function startListeners(){
    db.collection("leads").onSnapshot(snap=>{
      leads=snap.docs.map(d=>d.data());
      // sales & marketing cannot see referral leads
      if(!canSeeReferral()) leads=leads.filter(l=>l.source!=="referral");
      // اللقطة المرجعية للأحداث: منحدّثهاش من كتابة محلية لسه معلّقة (evAfterSave هي اللي بتحدّثها بعد الحفظ)، وإلا الفرق يطلع فاضي
      snap.docs.forEach(d=>{const l=d.data();if(!d.metadata.hasPendingWrites&&(canSeeReferral()||l.source!=="referral"))evShadow[l.id]=evSnap(l);});
      ready=true; $("#loadingState").style.display="none";
      renderAll();
      if($("#detailOverlay").classList.contains("show")&&currentDetailId)renderDetail();
      if(!autoBackupChecked){autoBackupChecked=true;runAutoBackupIfDue();}
    },err=>{$("#loadingState").innerHTML='<div style="padding:30px">⚠ تعذّر الاتصال — تأكد من صلاحيات Firestore.</div>';});
    db.collection("campaigns").onSnapshot(snap=>{campaigns=snap.docs.map(d=>d.data());},()=>{});
    loadSettings();
    if(ENV==="production")metaStart();
    try{db.collection("settings").doc("analysis").get().then(d=>{if(d&&d.exists&&d.data().from&&/^\d{4}-\d{2}-\d{2}$/.test(d.data().from)){analysisFrom=d.data().from;try{localStorage.setItem("crm:analysisFrom",analysisFrom);}catch(e){}if(ready)renderAll();}}).catch(()=>{});}catch(e){}
    try{db.collection("settings").doc("materials").get().then(d=>{if(d&&d.exists&&Array.isArray(d.data().items)){MATS=d.data();try{localStorage.setItem("crm:materials",JSON.stringify(MATS));}catch(e){}}}).catch(()=>{});}catch(e){}
    if(isAdmin()) loadUsersTab();
    loadReportTemplates();
  }

  // ---- audit log ----
  // ترجمة نص الـ action المحفوظ في Audit Log (يغطي السجلات القديمة اللي اتسجلت بنص عربي خام قبل الترجمة)
  const AUDIT_ACTION_MAP={
    "تعديل بيانات":"auditEditData","إضافة عميل جديد":"auditNewLead","تغيير مرحلة":"auditStageChange","تغيير مرحلة (تجاوز)":"auditStageForced",
    "حذف عميل":"auditDeleteLead","إضافة Job":"auditAddJob","حذف Job":"auditDeleteJob","طلب نقل مسؤولية":"auditTransferReq",
    "موافقة نقل مسؤولية":"auditTransferApp","رفض نقل مسؤولية":"auditTransferRej","تغيير دور مستخدم":"roleChangeAction",
    "حذف مستخدم":"auditDeleteUser","إضافة مستخدم":"auditAddUser","تحميل Pipeline":"auditExport","إعادة ضبط SLA":"auditSlaReset","تحميل قائمة إعادة التواصل":"auditReeng"};
  function auditActionLabel(action){ const k=AUDIT_ACTION_MAP[action]; return k?t(k):action; }
  async function logAudit(action, leadId, leadName, detail=""){
    if(!db||!currentUser)return;
    try{ await db.collection("audit").add({uid:currentUser.uid,userName:currentUserName,action,leadId:leadId||"",leadName:leadName||"",detail,ts:Date.now()}); }
    catch(e){}
  }

  // ---- Stage transition: log + sequence rules (Lead Life Cycle) ----
  // ترتيب المراحل الطبيعي (بدون النهائيات) — يُستخدم للتحقق من التسلسل المنطقي
  const STAGE_ORDER=["new","no_answer","contacted","qualified","site_visit","pricing","quoted","negotiation"];
  function stageRank(k){const i=STAGE_ORDER.indexOf(normStatus(k));return i<0?999:i;}
  // هل الانتقال ده منطقي بدون تجاوز؟ (تقدر تتقدم لأي مرحلة قدامك، أو ترجع خطوة واحدة للخلف، أو تدخل/تخرج من on_hold والنهائيات في أي وقت)
  function isSequential(from,to){
    const tn=normStatus(to);
    if(TERMINAL.includes(tn)||tn==="on_hold")return true; // النهائي والتأجيل مسموحين من أي مرحلة
    const rf=stageRank(from), rt=stageRank(to);
    if(rf===999||rt===999)return true; // حالة قديمة غير معروفة — منسمحش
    return rt<=rf+1; // تقدّم بحد أقصى مرحلة واحدة قدام، أو أي رجوع للخلف
  }
  function transitionStage(l, newStatus, opts={}){
    const from=l.status, to=newStatus;
    if(normStatus(from)===normStatus(to))return l;
    const seq=isSequential(from,to);
    const forced=!seq && isAdmin(); // الأدمن يقدر يتجاوز، لكن يتسجل كـ "تجاوز يدوي"
    if(!seq && !isAdmin()){
      toast(isEn()?"Cannot skip stages — move sequentially or ask an Admin":"مينفعش تقفز مراحل — انتقل بالترتيب أو اطلب من الأدمن");
      return null;
    }
    l.stageHistory=l.stageHistory||[];
    l.stageHistory.push({
      from: from||null, to, ts: Date.now(),
      by: currentUserName||"—", uid: currentUser?currentUser.uid:null,
      forced: !!forced
    });
    l.stageChangedAt=Date.now();
    l.status=to;
    logAudit(forced?t("auditStageForced"):t("auditStageChange"), l.id, l.name,
      L(stById(from||"new"))+" ← "+L(stById(to))+(forced?" [تجاوز ترتيب]":""));
    return l;
  }

