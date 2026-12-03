  // ── Backup تلقائي يومي: بيتحفظ في Firestore بصمت، بدون تدخل بشري ──
  // يشتغل مرة كل 24 ساعة، بواسطة أي Admin/Super Admin بيفتح التطبيق (أول واحد يفتحه بعد مرور اليوم)
  const AUTO_BACKUP_KEEP=14; // الاحتفاظ بآخر 14 نسخة بس، لتفادي تضخم القاعدة
  async function runAutoBackupIfDue(){
    if(!isAdmin())return;
    try{
      const metaRef=db.collection("backups").doc("_meta");
      const metaSnap=await metaRef.get();
      const lastAt=metaSnap.exists?(metaSnap.data().lastAutoBackupAt||0):0;
      if(Date.now()-lastAt<24*60*60*1000)return; // لسه ما فاتش يوم كامل
      const stamp=new Date().toISOString().slice(0,10);
      const payload={app:"plinth-leads",v:2,auto:true,exportedAt:new Date().toISOString(),by:currentUserName||"—",leads:JSON.parse(JSON.stringify(leads)),campaigns:JSON.parse(JSON.stringify(campaigns))};
      await db.collection("backups").doc("auto-"+stamp).set(payload);
      await metaRef.set({lastAutoBackupAt:Date.now(),lastAutoBackupBy:currentUserName||"—"},{merge:true});
      // تنظيف النسخ الأقدم من AUTO_BACKUP_KEEP يوم — تفادي تضخم القاعدة مع الوقت
      const cutoff=new Date(Date.now()-AUTO_BACKUP_KEEP*24*60*60*1000).toISOString().slice(0,10);
      const oldSnap=await db.collection("backups").get();
      oldSnap.forEach(doc=>{
        if(doc.id.startsWith("auto-")){
          const dateStr=doc.id.replace("auto-","");
          if(dateStr<cutoff)doc.ref.delete().catch(()=>{});
        }
      });
    }catch(e){/* الفشل هنا صامت — النسخ التلقائي إضافي، مش لازم يعطّل التطبيق */}
  }
  async function restore(file){
    try{const txt=await file.text();const o=JSON.parse(txt);
      if(!o||!Array.isArray(o.leads)){toast("الملف مش نسخة صحيحة");return;}
      if(!confirm("هيضيف/يحدّث "+o.leads.length+" عميل على السحابة. تمام؟"))return;
      let batch=db.batch(),n=0;
      o.leads.forEach(l=>{batch.set(db.collection("leads").doc(l.id),JSON.parse(JSON.stringify(l)));n++;if(n%450===0){batch.commit();batch=db.batch();}});
      (o.campaigns||[]).forEach(c=>batch.set(db.collection("campaigns").doc(String(c.id)),c));
      await batch.commit();toast("تم استرجاع "+o.leads.length+" عميل");
    }catch(e){toast("تعذّر استرجاع الملف");}
  }

  let toastT;
  window.__crm={isEn:()=>isEn(),esc:esc,toast:m=>toast(m),role:()=>currentRole,actualRole:()=>actualRole,db:()=>db,user:()=>({uid:currentUser&&currentUser.uid,name:currentUserName})};
  function toast(m){const el=$("#toast");el.textContent=m;el.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("show"),2400);}

  // ---- helpers ----
  function dueInfo(d){if(!d)return null;const diff=Math.round((new Date(d)-new Date(todayStr()))/864e5);
    if(diff<0)return{cls:"due-over",txt:t("dueOverPrefix")+Math.abs(diff)+(isEn()?"d":"ي")};
    if(diff===0)return{cls:"due-today",txt:t("dueTodayLbl")};
    if(diff<=3)return{cls:"due-soon",txt:t("dueSoonPrefix")+diff+(isEn()?"d":"ي")};
    return{cls:"due-soon",txt:new Date(d).toLocaleDateString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"short"})};}
  function lastTs(l){const n=(l.notes||[]);return n.length?Math.max(...n.map(x=>x.ts)):0;}
  const lastTouch=l=>Math.max(lastTs(l),l.slaResetAt||0); // آخر تواصل أو آخر إعادة ضبط SLA
  function firstTs(l){const n=(l.notes||[]);return n.length?Math.min(...n.map(x=>x.ts)):0;}
  function normVal(l){const v=Number(l.value)||0;return v*(l.currency==="USD"?50:l.currency==="SAR"?13:1);}
  // ══════════ نطاق التحليل: من بداية استخدام الـ CRM أو الإجمالي ══════════
  let analysisFrom=(function(){try{return localStorage.getItem("crm:analysisFrom")||"2026-06-12";}catch(e){return"2026-06-12";}})();
  let analysisMode=(function(){try{return localStorage.getItem("crm:scopeMode")==="all"?"all":"crm";}catch(e){return"crm";}})();
  const inScope=l=>analysisMode==="all"||(l.createdAt||0)>=new Date(analysisFrom+"T00:00:00").getTime();
  const scoped=arr=>analysisMode==="all"?arr:arr.filter(inScope);
  function scopeFromTxt(){return new Date(analysisFrom+"T00:00:00").toLocaleDateString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"long",year:"numeric"});}
  function scopeBarHtml(){
    const pool=canSeeReferral()?leads:leads.filter(l=>l.source!=="referral");
    const inN=pool.filter(l=>(l.createdAt||0)>=new Date(analysisFrom+"T00:00:00").getTime()).length;
    const en=isEn(), crm=analysisMode==="crm";
    const b=(on)=>on?"background:var(--clay);color:#fff;border-color:var(--clay)":"";
    const sa=(actualRole==="super_admin"&&currentRole==="super_admin")?`<button class="icon-btn" onclick="changeAnalysisFrom()" title="${en?"Change start date":"تغيير تاريخ البداية"}">⚙</button>`:"";
    return `<div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px">
      <button class="icon-btn" style="${b(crm)}" onclick="setScopeMode('crm')">📅 ${en?"Since CRM start":"من بداية الـ CRM"} (${scopeFromTxt()})</button>
      <button class="icon-btn" style="${b(!crm)}" onclick="setScopeMode('all')">${en?"All leads (total)":"الإجمالي كله"}</button>
      <span class="muted num" style="font-size:12px">${crm?inN+(en?" of ":" من ")+pool.length:pool.length}</span>${sa}</div>`;}
  window.setScopeMode=function(m){analysisMode=m==="all"?"all":"crm";try{localStorage.setItem("crm:scopeMode",analysisMode);}catch(e){}renderAll();};
  window.changeAnalysisFrom=async function(){
    if(!(actualRole==="super_admin"&&currentRole==="super_admin"))return;
    const pool=canSeeReferral()?leads:leads.filter(l=>l.source!=="referral");
    const msg=isEn()?"Analysis start date (YYYY-MM-DD). Leads created before it are excluded from analysis/reports (current: "+analysisFrom+"):":"تاريخ بداية التحليل (YYYY-MM-DD). الليدز المسجلة قبله هتتشال من التحليل والتقارير (الحالي: "+analysisFrom+"):";
    const v=window.prompt(msg,analysisFrom);
    if(!v)return;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||isNaN(new Date(v+"T00:00:00").getTime())){toast(isEn()?"Invalid date":"تاريخ غير صحيح");return;}
    const before=pool.filter(l=>(l.createdAt||0)<new Date(v+"T00:00:00").getTime()).length;
    if(!window.confirm((isEn()?"Leads before ":"عدد الليدز قبل ")+v+": "+before+(isEn()?". Continue?":" . تكمل؟")))return;
    const old=analysisFrom;analysisFrom=v;try{localStorage.setItem("crm:analysisFrom",v);}catch(e){}
    try{await db.collection("settings").doc("analysis").set({from:v,by:currentUser.uid,ts:Date.now()});}catch(e){toast(isEn()?"Saved locally only (check Firestore rules)":"اتحفظ محلياً بس (راجع قواعد Firestore)");}
    logAudit("analysis_start",null,"",old+" → "+v);
    renderAll();
  };
  function totalsByCurrency(fn){
    const visibleLeads=scoped(canSeeReferral()?leads:leads.filter(l=>l.source!=="referral"));
    const t={EGP:0,SAR:0,USD:0};
    visibleLeads.filter(fn).forEach(l=>t[l.currency]=(t[l.currency]||0)+(Number(l.value)||0));
    return Object.entries(t).filter(([,v])=>v>0).map(([c,v])=>fmt(v)+" "+c).join(" · ")||"—";}
  function campLabel(id){if(!id)return"";const c=campaigns.find(x=>x.id===id);return c?`[${c.platform}] #${c.id}${c.name?" — "+c.name:""}`:"#"+id;}
  function srcLabel(l){const s=srcById(l.source);if(!s)return l.source||"—";return s.camp&&l.campaignId?L(s)+" · "+campLabel(l.campaignId):L(s);}
