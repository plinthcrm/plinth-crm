  // ══════════ رسائل المتابعة / التعريف الجماعية (WhatsApp) ══════════
  const X=(a,e)=>isEn()?e:a;
  const AR_NAMES={"محمد":"Mohamed","احمد":"Ahmed","أحمد":"Ahmed","عمرو":"Amr","عمر":"Omar","علي":"Ali","على":"Ali","محمود":"Mahmoud","مصطفى":"Mostafa","مصطفي":"Mostafa","خالد":"Khaled","كريم":"Karim","هاجر":"Hagar","سارة":"Sara","ساره":"Sara","منى":"Mona","مني":"Mona","نور":"Nour","هبة":"Heba","هبه":"Heba","ياسر":"Yasser","طارق":"Tarek","وائل":"Wael","هشام":"Hesham","اسلام":"Islam","إسلام":"Islam","تامر":"Tamer","شريف":"Sherif","حسام":"Hossam","عبدالله":"Abdullah","عبد الله":"Abdullah","عبد الرحمن":"Abdelrahman","عبدالرحمن":"Abdelrahman","عبد العزيز":"Abdelaziz","عبد الفتاح":"Abdelfattah","ابراهيم":"Ibrahim","إبراهيم":"Ibrahim","يوسف":"Youssef","امير":"Amir","أمير":"Amir","ماجد":"Maged","هيثم":"Haitham","وليد":"Walid","سامح":"Sameh","ايمن":"Ayman","أيمن":"Ayman","دعاء":"Doaa","رنا":"Rana","داليا":"Dalia","نادين":"Nadine","مريم":"Mariam","فاطمة":"Fatma","ايمان":"Eman","إيمان":"Eman","اسامة":"Osama","أسامة":"Osama","باسم":"Bassem","ناصر":"Nasser","سعود":"Saud","فهد":"Fahad","سلمان":"Salman","سلطان":"Sultan","تركي":"Turki","احمد":"Ahmed","حسن":"Hassan","حسين":"Hussein","سعيد":"Saeed","ميرنا":"Mirna","ريم":"Reem","سلمى":"Salma","ندى":"Nada","شادي":"Shady","كمال":"Kamal","جمال":"Gamal","مجدي":"Magdy","رامي":"Ramy","اشرف":"Ashraf","أشرف":"Ashraf","ايهاب":"Ihab","إيهاب":"Ihab","صلاح":"Salah"};
  const AR_LET={"ا":"a","أ":"a","إ":"e","آ":"a","ب":"b","ت":"t","ث":"th","ج":"g","ح":"h","خ":"kh","د":"d","ذ":"z","ر":"r","ز":"z","س":"s","ش":"sh","ص":"s","ض":"d","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h","ة":"a","ى":"a","ي":"y","و":"o","ء":"","ئ":"e","ؤ":"o"," ":" "};
  const hasAr=s=>/[؀-ۿ]/.test(s||"");
  function firstName(n){const p=String(n||"").replace(/["“”'|]/g," ").trim().split(/\s+/);if(!p[0])return"";if(/^(عبد|ابو|أبو|ام|أم)$/.test(p[0])&&p[1])return p[0]+" "+p[1];return p[0];}
  function arToEn(n){
    const s=n.replace(/[ً-ْـ]/g,"").trim();
    if(AR_NAMES[s])return{v:AR_NAMES[s],auto:false};
    let o="",prevC=false;
    for(const ch of s){const m=AR_LET[ch];const x=(m===undefined?ch:m);const isC=/[bcdfghjklmnpqrstvwxyz]/i.test(x.slice(-1));if(isC&&prevC)o+="a";o+=x;prevC=isC;}
    o=o.replace(/(^|\s)\w/g,c=>c.toUpperCase());
    return{v:o,auto:true};}
  let MATS={items:[]};
  try{const x=JSON.parse(localStorage.getItem("crm:materials")||"null");if(x&&Array.isArray(x.items))MATS=x;}catch(e){}
  async function saveMats(){try{localStorage.setItem("crm:materials",JSON.stringify(MATS));}catch(e){}
    try{await db.collection("settings").doc("materials").set(MATS);}catch(e){toast(X("اتحفظ محلياً بس (راجع قواعد Firestore)","Saved locally only (check Firestore rules)"));}}
  const ob={sel:new Set(),sent:new Set(),lang:"auto",tpl:"followup",stages:new Set(),basis:"touch",minD:"",maxD:"",owner:"",q:"",closed:false,hideSent:0,mats:new Set(),names:{},rowLang:{},file:null,cAr:"",cEn:"",followDays:5,oldDays:7};
  const obLang=l=>ob.rowLang[l.id]||(ob.lang==="auto"?(hasAr(l.name)?"ar":"en"):ob.lang);
  function obName(l,lang){
    const k=l.id+"|"+lang;
    if(ob.names[k]!=null)return{v:ob.names[k],auto:false};
    const fn=firstName(l.name);
    if(lang==="en"){if(l.nameEn)return{v:firstName(l.nameEn),auto:false};if(hasAr(fn))return arToEn(fn);}
    return{v:fn,auto:false};}
  function obProj(l,lang){const sub=l.projectSubtype;if(!sub)return"";
    if(lang==="en"){const e=SUB_EN[sub]||sub;return hasAr(e)?"":" about your "+e.toLowerCase();}
    return " بخصوص "+sub;}
  function obMsg(l){
    const lang=obLang(l),en=lang==="en",nm=obName(l,lang).v,st=normStatus(l.status),pr=obProj(l,lang);
    let body;
    if(ob.tpl==="custom"){
      const t=(en?ob.cEn:ob.cAr)||"";
      body=t.replace(/\{name\}/g,nm).replace(/\{project\}/g,pr.replace(/^ (about your|بخصوص) /,""));
    }else if(ob.tpl==="intro"){
      body=en?`Hello ${nm}, this is Plinth & Partners — an interior design, fit-out and landscape studio with offices in Cairo and Riyadh. We'd love to share our work${pr.replace('about your','relevant to your')}.`
             :`أهلاً ${nm}، معاك فريق Plinth & Partners — استوديو تصميم داخلي وتنفيذ وتنسيق مواقع في القاهرة والرياض. حبينا نعرّفك بأعمالنا${pr}.`;
    }else if(ob.tpl==="reengage"){
      body=en?`Hello ${nm}, this is Plinth & Partners. You reached out to us earlier${pr}. Are you still interested? We'd be happy to share our latest work and arrange the next step.`
             :`أهلاً ${nm}، معاك فريق Plinth & Partners. كنت تواصلت معانا قبل كده${pr}. لسه مهتم؟ يسعدنا نعرض عليك آخر أعمالنا ونرتّب الخطوة الجاية.`;
    }else{
      if(["quoted","negotiation","pricing"].includes(st))body=en?`Hello ${nm}, this is Plinth & Partners. I wanted to check that our proposal${pr} reached you and answer any questions. Would a quick call today or tomorrow work?`
        :`أهلاً ${nm}، معاك فريق Plinth & Partners. حبيت أتأكد إن عرض السعر${pr} وصلك وأجاوب على أي استفسار. تحب نتكلم مكالمة سريعة النهارده أو بكرة؟`;
      else if(["new","no_answer"].includes(st))body=en?`Hello ${nm}, this is Plinth & Partners. We received your inquiry${pr}. When is a good time for a quick 5-minute call?`
        :`أهلاً ${nm}، معاك فريق Plinth & Partners. وصلنا طلبك${pr}. إمتى يناسبك نتكلم ٥ دقايق نفهم احتياجك؟`;
      else body=en?`Hello ${nm}, this is Plinth & Partners. Following up on our earlier conversation${pr} — are you still planning to move forward? Happy to arrange the next step (site visit / proposal).`
        :`أهلاً ${nm}، معاك فريق Plinth & Partners. كنا اتكلمنا قبل كده${pr} وحبيت أطمّن لو لسه مهتم نكمل. أرتّب لك الخطوة الجاية (معاينة / عرض سعر)؟`;
    }
    const ms=MATS.items.filter(m=>ob.mats.has(m.id)&&m.url);
    if(ms.length)body+="\n\n"+(en?"Our work:":"نماذج من أعمالنا:")+"\n"+ms.map(m=>"• "+(en?(m.titleEn||m.title):m.title)+": "+m.url).join("\n");
    return body;}
  function obDays(l){
    if(ob.basis==="over"){const o=stageOverdue(l);return o?o.over:0;}
    if(ob.basis==="stage"){const s=l.stageChangedAt||lastTs(l)||l.updatedAt||l.createdAt||0;return s?Math.floor((Date.now()-s)/864e5):0;}
    return daysSince(l);}
  function obCands(){
    const q=ob.q.trim().toLowerCase();
    return leads.filter(l=>{
      if(!waNumber(l.phone)||l.status==="dead_pool")return false;
      if(!ob.closed&&!isActive(l))return false;
      if(ob.stages.size&&!ob.stages.has(normStatus(l.status)))return false;
      if(ob.owner&&l.owner!==ob.owner)return false;
      if(q&&!((l.name||"").toLowerCase().includes(q)||String(l.phone||"").includes(q)))return false;
      if(ob.hideSent&&l.lastOutreachAt&&(Date.now()-l.lastOutreachAt)<ob.hideSent*864e5)return false;
      if(ob.minD!==""||ob.maxD!==""){const d=obDays(l);if(ob.minD!==""&&d<+ob.minD)return false;if(ob.maxD!==""&&d>+ob.maxD)return false;}
      return true;}).sort((a,b)=>obDays(b)-obDays(a));}
  const obMatIcon=u=>/youtu/i.test(u)?"🎬":/drive\.google|dropbox|onedrive/i.test(u)?"📁":/instagram/i.test(u)?"📸":/\.pdf(\?|$)/i.test(u)?"📄":"🌐";
  window.openOutreach=function(){
    if(!canAddNotes()){toast(X("مش متاح لصلاحيتك","Not available for your role"));return;}
    const en=isEn(),st=STATUSES.filter(s=>!TERMINAL.includes(s.k));
    $("#obTitle").textContent="📣 "+X("رسائل متابعة / تعريف","Follow-up / intro messages");
    const fld=(lbl,inner)=>`<div class="field" style="margin:0;flex:1;min-width:120px"><label style="font-size:12px;font-weight:600">${lbl}</label>${inner}</div>`;
    $("#obBody").innerHTML=`
      <div class="muted" style="font-size:12px;margin-bottom:10px">${X("واتساب بيفتح محادثة واحدة في المرة (مفيش إرسال تلقائي للكل) — دوس 💬 على كل عميل وابعت.","WhatsApp opens one chat at a time (no automatic mass-send) — tap 💬 per client and send.")}</div>
      <div class="section-title" style="font-size:14px;margin:6px 0">1) ${X("اختار العملاء","Choose clients")}</div>
      <div id="obChips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        ${fld(X("حساب الأيام على","Days based on"),`<select class="filter" style="width:100%" onchange="obSet('basis',this.value)"><option value="touch">${X("آخر تواصل","Last contact")}</option><option value="over">${X("التأخير عن الـ SLA","Days overdue (SLA)")}</option><option value="stage">${X("الأيام في المرحلة","Days in stage")}</option></select>`)}
        ${fld(X("من (يوم)","From (days)"),`<input type="number" min="0" oninput="obSet('minD',this.value)">`)}
        ${fld(X("إلى (يوم)","To (days)"),`<input type="number" min="0" oninput="obSet('maxD',this.value)">`)}
        ${fld(X("المسؤول","Owner"),`<select class="filter" style="width:100%" onchange="obSet('owner',this.value)"><option value="">${X("الكل","All")}</option>${OWNERS.map(o=>`<option value="${esc(o)}">${esc(ownerLabel(o))}</option>`).join("")}</select>`)}
        ${fld(X("إخفاء اللي اتبعتلهم","Hide recently messaged"),`<select class="filter" style="width:100%" onchange="obSet('hideSent',+this.value)"><option value="0">${X("لا","No")}</option><option value="3">${X("آخر 3 أيام","Last 3 days")}</option><option value="7">${X("آخر 7 أيام","Last 7 days")}</option><option value="14">${X("آخر 14 يوم","Last 14 days")}</option></select>`)}
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
        <input type="text" placeholder="${X("ابحث باسم أو رقم لاختيار عملاء بعينهم…","Search a name/phone…")}" oninput="obSet('q',this.value)" style="flex:1;min-width:160px">
        <label style="font-size:12.5px;display:flex;gap:5px;align-items:center;cursor:pointer"><input type="checkbox" style="width:auto;margin:0" onchange="obSet('closed',this.checked)">${X("يشمل المقفول/الملغي","Include closed")}</label>
      </div>
      <div class="section-title" style="font-size:14px;margin:6px 0">2) ${X("الرسالة","Message")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        ${fld(X("اللغة","Language"),`<select class="filter" style="width:100%" onchange="obSet('lang',this.value)"><option value="auto">${X("تلقائي (حسب اسم العميل)","Auto (by client name)")}</option><option value="ar">${X("عربي للكل","Arabic for all")}</option><option value="en">${X("إنجليزي للكل","English for all")}</option></select>`)}
        ${fld(X("نوع الرسالة","Template"),`<select class="filter" style="width:100%" onchange="obSet('tpl',this.value)"><option value="followup">${X("متابعة (حسب المرحلة)","Follow-up (by stage)")}</option><option value="intro">${X("تعريف بالشركة","Company intro")}</option><option value="reengage">${X("إعادة تواصل لعميل قديم","Re-engage old inquiry")}</option><option value="custom">${X("نص مخصص","Custom text")}</option></select>`)}
      </div>
      <div id="obCustom" style="display:none;margin-bottom:10px">
        <textarea rows="3" placeholder="${X("النص العربي — استخدم {name} و {project}","Arabic text — use {name} {project}")}" oninput="obSet('cAr',this.value)" style="margin-bottom:6px"></textarea>
        <textarea rows="3" placeholder="English text — use {name} {project}" oninput="obSet('cEn',this.value)"></textarea>
      </div>
      <div style="font-size:12.5px;font-weight:600;margin:4px 0">${X("خامات تتبعت مع الرسالة (لينكات)","Materials to attach (links)")}</div>
      <div id="obMats" style="margin-bottom:10px"></div>
      <div style="margin-bottom:12px"><label style="font-size:12.5px;font-weight:600">${X("📎 ملف PDF/صورة للمشاركة المباشرة (موبايل بس)","📎 PDF/image for direct share (mobile only)")}</label>
        <input type="file" accept="application/pdf,image/*" onchange="obFile(this.files[0])" style="margin-top:4px">
        <div class="muted" style="font-size:11.5px;margin-top:3px">${X("بيفتح قائمة المشاركة في موبايلك → اختار واتساب والعميل. للإرسال الجماعي الأسهل: ارفع الـ PDF على Drive/موقعك وضيفه كخامة (لينك).","Opens your phone's share sheet → pick WhatsApp + client. For bulk, easiest is to host the PDF (Drive/website) and add it as a link material.")}</div></div>
      <div class="info-box" style="margin-bottom:12px;font-size:12.5px">
        <div style="font-weight:600;margin-bottom:6px">${X("بعد كل إرسال: بيتسجل في اللوج بالتوقيت + بيتحدد موعد متابعة","After each send: logged with exact time + a follow-up date is set")}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <span>${X("متابعة بعد","Follow-up in")}</span><select class="filter" onchange="obSet('followDays',+this.value)"><option>3</option><option selected>5</option><option>7</option><option>10</option><option>14</option></select><span>${X("يوم","days")}</span>
          <span style="margin-inline-start:10px">${X("للعميل القديم (بدون تواصل +90 يوم): نقطة قرار بعد","Old client (90+ days no contact): decision point in")}</span><select class="filter" onchange="obSet('oldDays',+this.value)"><option>3</option><option selected>7</option><option>14</option><option>30</option></select><span>${X("يوم","days")}</span>
        </div>
        <div class="muted" style="margin-top:6px">${X("متخطي الجمعة والسبت. لو العميل رد: دوس ↩ وسجّل (متابعة بتاريخ / إلغاء / أرشفة).","Fri/Sat skipped. If the client replied: tap ↩ and log (follow-up date / cancel / archive).")}</div>
        <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <button class="icon-btn" id="obRepairBtn" onclick="obRepair()">🔧 ${X("سجّل الرسائل المبعوتة من غير لوج","Log sent messages missing from the log")} (<span id="obRepairN">0</span>)</button>
          <span>${X("بعتّ قبل كده من غير تسجيل؟ وقت الإرسال:","Already sent without logging? Sent at:")}</span><input type="datetime-local" id="obWhen" style="width:auto">
          <button class="icon-btn" onclick="obBulk()">✓ ${X("سجّل المحدد كمُرسَل (بدون فتح واتساب)","Log selected as sent (no WhatsApp)")}</button></div>
      </div>
      <div class="section-title" style="font-size:14px;margin:6px 0">3) ${X("معاينة","Preview")}</div>
      <div id="obPrev" class="info-box" style="white-space:pre-wrap;font-size:13px;margin-bottom:12px"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
        <b id="obCount"></b>
        <button class="icon-btn" onclick="obAll(true)">${X("تحديد كل المعروض","Select all shown")}</button>
        <button class="icon-btn" onclick="obAll(false)">${X("إلغاء التحديد","Clear")}</button>
        <button class="btn btn-sm" style="background:var(--sage);color:#fff" onclick="obNext()">▶ ${X("ابعت للتالي","Send to next")}</button>
      </div>
      <div class="prio" id="obList" style="max-height:46dvh;overflow-y:auto"></div>`;
    $("#outreachOverlay").classList.add("show");
    const w=document.getElementById("obWhen");if(w){const n=new Date();n.setMinutes(n.getMinutes()-n.getTimezoneOffset());w.value=n.toISOString().slice(0,16);}
    obRefresh();};
  window.obSet=function(k,v){ob[k]=v;if(k==="tpl"){const c=document.getElementById("obCustom");if(c)c.style.display=v==="custom"?"":"none";}obRefresh();};
  window.obFile=function(f){ob.file=f||null;obRefresh();};
  window.obToggleStage=function(k){ob.stages.has(k)?ob.stages.delete(k):ob.stages.add(k);obRefresh();};
  window.obToggleMat=function(id){ob.mats.has(id)?ob.mats.delete(id):ob.mats.add(id);obRefresh();};
  window.obTog=function(id,on){on?ob.sel.add(id):ob.sel.delete(id);obRefresh(true);};
  window.obAll=function(on){obCands().forEach(l=>on?ob.sel.add(l.id):ob.sel.delete(l.id));obRefresh();};
  window.obNm=function(id,v){const l=leads.find(x=>x.id===id);if(!l)return;ob.names[id+"|"+obLang(l)]=v.trim();obRefresh(true);};
  window.obRow=function(id){const l=leads.find(x=>x.id===id);if(!l)return;ob.rowLang[id]=obLang(l)==="ar"?"en":"ar";obRefresh();};
  window.obCopy=function(id){const l=leads.find(x=>x.id===id);if(!l)return;try{navigator.clipboard.writeText(obMsg(l));toast(X("اتنسخت","Copied"));}catch(e){toast(X("مش قادر ينسخ","Copy failed"));}};
  const obYmd=(ts,days)=>{let d=new Date(ts+days*864e5);d.setHours(12,0,0,0);while(d.getDay()===5||d.getDay()===6)d=new Date(d.getTime()+864e5);return ymdLocal(d.getTime());};
  // تسجيل رسالة في اللوج + تحديد موعد متابعة جديد (القديم أوي = نقطة قرار)
  function obApply(l,ts,rec){
    const idle=daysSince(l),old=idle>90;
    const fu=obYmd(Math.max(ts,Date.now()),old?ob.oldDays:ob.followDays);
    const cur=l.nextFollowUp;
    if(!(!old&&cur&&cur>ymdLocal(Date.now())&&cur<fu))l.nextFollowUp=fu;
    const tpl=rec?rec.tpl:ob.tpl,lg=rec?(rec.lang||"ar"):obLang(l);
    const tn={followup:"متابعة",intro:"تعريف",reengage:"إعادة تواصل",custom:"مخصص"}[tpl]||tpl||"";
    const mats=rec?[]:MATS.items.filter(m=>ob.mats.has(m.id)).map(m=>m.title);
    l.notes=l.notes||[];
    l.notes.push({id:uid(),ts,kind:"note",text:"📣 رسالة واتساب ("+tn+" · "+lg.toUpperCase()+")"+(mats.length?" + "+mats.join("، "):"")+" — المتابعة الجاية: "+l.nextFollowUp+(old?" · نقطة قرار (بدون تواصل "+idle+" يوم): متابعة / إلغاء / أرشفة":"")});
    if(!rec)l.outreach=(l.outreach||[]).concat([{ts,lang:lg,tpl,by:currentUserName||""}]).slice(-10);
    l.lastOutreachAt=ts;}
  // رسائل اتبعتت (lastOutreachAt موجود) بس مالهاش سطر في اللوج
  const obUnlogged=()=>leads.filter(l=>l.lastOutreachAt&&!(l.notes||[]).some(n=>String(n.text||"").indexOf("📣")===0&&n.ts>=l.lastOutreachAt-5000));
  window.obRepair=async function(){
    if(!canAddNotes())return;
    const list=obUnlogged();
    if(!list.length){toast(X("كل الرسائل المتبعتة متسجلة","All sent messages are already logged"));return;}
    if(!window.confirm(X("هسجّل في اللوج + موعد متابعة لـ ","Log + schedule follow-up for ")+list.length+X(" عميل (بوقت إرسالهم الأصلي) ؟"," clients (at their original send time)?")))return;
    list.forEach(l=>{const rec=(l.outreach||[]).slice(-1)[0]||{};obApply(l,l.lastOutreachAt,rec);l.updatedAt=Date.now();});
    try{let b=db.batch(),n=0;for(const l of list){b.set(db.collection("leads").doc(l.id),JSON.parse(JSON.stringify(l)));n++;if(n%450===0){await b.commit();b=db.batch();}}await b.commit();
      toast(X("تم تسجيل ","Logged ")+list.length);}catch(e){toast(X("تعذّر الحفظ — ","Save failed — ")+errAr(e));}
    obRefresh();renderLeadsAndDash();};
  function obMark(l){
    ob.sent.add(l.id);
    if(canAddNotes()){obApply(l,Date.now());putLead(l).then(()=>renderLeadsAndDash()).catch(()=>{});}
    obRefresh(true);}
  window.obBulk=async function(){
    if(!canAddNotes())return;
    const el=document.getElementById("obWhen"),ts=el&&el.value?new Date(el.value).getTime():Date.now();
    const list=obCands().filter(l=>ob.sel.has(l.id)&&!ob.sent.has(l.id));
    if(!list.length){toast(X("حدد عملاء الأول","Select clients first"));return;}
    if(!window.confirm(X("هسجّل رسالة + موعد متابعة لـ ","Log a message + follow-up for ")+list.length+X(" عميل بتوقيت "," clients at ")+new Date(ts).toLocaleString(isEn()?"en-GB":"ar-EG")+" ؟"))return;
    list.forEach(l=>{obApply(l,ts);l.updatedAt=Date.now();ob.sent.add(l.id);});
    try{let b=db.batch(),n=0;for(const l of list){b.set(db.collection("leads").doc(l.id),JSON.parse(JSON.stringify(l)));n++;if(n%450===0){await b.commit();b=db.batch();}}await b.commit();
      toast(X("تم تسجيل ","Logged ")+list.length);}catch(e){toast(X("تعذّر الحفظ — ","Save failed — ")+errAr(e));}
    obRefresh();renderLeadsAndDash();};
  // ── تسجيل رد العميل: متابعة بتاريخ / إلغاء / أرشفة ──
  window.obRepKind=function(k){["f","c","a"].forEach(x=>{const e=document.getElementById("obRep_"+x);if(e)e.style.display=x===k?"":"none";});};
  window.obReply=function(id){
    const l=leads.find(x=>x.id===id);if(!l||!canAddNotes())return;
    const st=normStatus(l.status),canMove=st==="no_answer"||(st==="new"&&isAdmin());
    document.getElementById("obRepBody").innerHTML=`
      <input type="hidden" id="obRepId" value="${esc(id)}">
      <div style="font-weight:700;margin-bottom:8px">${esc(l.name)} <span class="muted" style="font-weight:400;font-size:12px">${esc(L(stById(l.status)))}</span></div>
      <div class="field"><label style="font-size:12px;font-weight:600">${X("ملخص رد العميل (إجباري)","Client reply summary (required)")}</label><textarea id="obRepTxt" rows="3"></textarea></div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
        <label style="cursor:pointer;font-size:13.5px"><input type="radio" name="obRepK" value="f" checked style="width:auto;margin:0 6px" onchange="obRepKind('f')">${X("📅 متابعة بتاريخ","📅 Follow up on a date")}</label>
        <div id="obRep_f" style="padding:0 22px"><input type="date" id="obRepDate" value="${obYmd(Date.now(),3)}">
          ${canMove?`<label style="display:block;margin-top:6px;font-size:12.5px;cursor:pointer"><input type="checkbox" id="obRepMove" checked style="width:auto;margin:0 6px">${X("حرّكه لمرحلة «تم التعارف»","Move to “Contacted”")}</label>`:""}</div>
        <label style="cursor:pointer;font-size:13.5px"><input type="radio" name="obRepK" value="c" style="width:auto;margin:0 6px" onchange="obRepKind('c')">${X("✕ إلغاء","✕ Cancel")}</label>
        <div id="obRep_c" style="padding:0 22px;display:none"><select id="obRepReason" class="filter" style="width:100%"><option value="">${X("اختار السبب","Choose a reason")}</option>${CANCEL_REASONS.map(r=>`<option value="${esc(r.k)}">${esc(reasonLabel(r))}</option>`).join("")}</select></div>
        <label style="cursor:pointer;font-size:13.5px"><input type="radio" name="obRepK" value="a" style="width:auto;margin:0 6px" onchange="obRepKind('a')">${X("🗄 أرشفة (مؤجّل مؤقتاً) + مراجعة لاحقاً","🗄 Archive (On Hold) + review later")}</label>
        <div id="obRep_a" style="padding:0 22px;display:none"><select id="obRepDays" class="filter"><option value="30">${X("بعد 30 يوم","In 30 days")}</option><option value="60">${X("بعد 60 يوم","In 60 days")}</option><option value="90" selected>${X("بعد 90 يوم","In 90 days")}</option></select></div>
      </div>
      <button class="btn btn-primary" style="width:100%" onclick="obRepSave()">${X("حفظ","Save")}</button>`;
    const rh=document.querySelector("#obReplyOverlay .modal-h h2");if(rh)rh.textContent="↩ "+X("رد العميل","Client reply");
    document.getElementById("obReplyOverlay").classList.add("show");};
  window.obRepSave=async function(){
    const l=leads.find(x=>x.id===document.getElementById("obRepId").value);if(!l)return;
    const kind=document.querySelector('input[name=obRepK]:checked').value,txt=document.getElementById("obRepTxt").value.trim(),ts=Date.now();
    if(!txt){toast(X("اكتب ملخص الرد","Write the reply summary"));return;}
    l.notes=l.notes||[];
    if(kind==="f"){
      const d=document.getElementById("obRepDate").value;if(!d){toast(X("اختار تاريخ","Pick a date"));return;}
      const mv=document.getElementById("obRepMove");if(mv&&mv.checked&&transitionStage(l,"contacted")===null)return;
      l.nextFollowUp=d;l.notes.push({id:uid(),ts,kind:"note",text:"↩ رد العميل: "+txt+" — متابعة "+d});
    }else if(kind==="c"){
      const rs=document.getElementById("obRepReason").value;if(!rs){toast(X("اختار سبب الإلغاء","Choose a cancel reason"));return;}
      if(transitionStage(l,"cancelled")===null)return;
      l.cancelReason=rs;l.nextFollowUp="";l.notes.push({id:uid(),ts,kind:"note",text:"[إلغاء] ↩ "+txt});
    }else{
      const dd=+document.getElementById("obRepDays").value;
      if(transitionStage(l,"on_hold")===null)return;
      l.nextFollowUp=obYmd(ts,dd);l.notes.push({id:uid(),ts,kind:"note",text:"[أرشفة / تأجيل] ↩ "+txt+" — مراجعة "+l.nextFollowUp});
    }
    l.lastReplyAt=ts;
    await putLead(l);
    document.getElementById("obReplyOverlay").classList.remove("show");
    if(document.getElementById("obList"))obRefresh();
    renderLeadsAndDash();if($("#detailOverlay").classList.contains("show")&&currentDetailId===l.id)renderDetail();
    toast(X("تم الحفظ","Saved"));};

  // ══════════ واتساب الذكي: نوع الرسالة حسب آخر لوج + اختيار لينكات ══════════
  const WA_KINDS={
    reply:["ردّ العميل — تأكيد وخطوة تالية","Client replied — next step"],
    missed:["مكالمة ما اتردّتش — ابعتلي وقت مناسب","Missed call — suggest a time"],
    nudge:["تذكير لطيف بعد رسالة سابقة","Gentle nudge after earlier message"],
    afterVisit:["بعد المعاينة / الاجتماع","After site visit / meeting"],
    quote:["متابعة عرض السعر","Proposal follow-up"],
    pricing:["جاري تجهيز العرض — استكمال بيانات","Quote in progress — missing info"],
    afterCall:["بعد مكالمة اتردّت","After an answered call"],
    new:["تعريف + ترتيب مكالمة (عميل جديد)","Intro + arrange a call (new lead)"],
    reengage:["إعادة تواصل لعميل قديم","Re-engage an old lead"],
    followup:["متابعة عامة","General follow-up"],
    won:["شكر + طلب ترشيح (عميل مُغلق ناجح)","Thanks + ask for referral (won)"]};
  const wa={id:null,kind:"",auto:"",lang:"auto",name:"",mats:new Set(),days:5,log:true,txt:"",edited:false};
  window.wa=wa; // inline onchange/oninput handlers (log checkbox, days, text) تشتغل في الـ global scope
  function waDetect(l){
    const st=normStatus(l.status),notes=(l.notes||[]).slice().sort((a,b)=>b.ts-a.ts);
    const last=notes.find(n=>!/^\[/.test(String(n.text||"")))||notes[0],tx=last?String(last.text||""):"";
    const idle=daysSince(l);
    if(st==="won")return"won";
    if(["lost","cancelled","on_hold"].includes(st)&&idle>30)return"reengage";
    if(!last)return"new";
    if(tx.indexOf("↩")===0)return"reply";
    if(last.kind==="call"&&last.outcome&&last.outcome!=="answered")return"missed";
    if(tx.indexOf("📣")===0)return"nudge";
    if(last.kind==="meeting"||st==="site_visit")return"afterVisit";
    if(["quoted","negotiation"].includes(st))return"quote";
    if(st==="pricing")return"pricing";
    if(last.kind==="call"&&last.outcome==="answered")return"afterCall";
    if(st==="new"||st==="no_answer")return"new";
    if(idle>60)return"reengage";
    return"followup";}
  function waBody(kind,nm,pr,en,l){
    const co="Plinth & Partners";
    const M={
      reply:[`أهلاً ${nm}، شكراً على ردك. معاك فريق ${co}. عشان نكمّل${pr} — إمتى يناسبك نحدد الخطوة الجاية (مكالمة / معاينة / عرض سعر)؟`,
             `Hello ${nm}, thank you for your reply — ${co}. To move forward${pr}, when would suit you for the next step (call / site visit / proposal)?`],
      missed:[`أهلاً ${nm}، معاك فريق ${co}. حاولت أكلمك بخصوص طلبك${pr} ومقدرتش أوصلك. إمتى يناسبك أكلمك؟ أو ابعتلي هنا وقت مناسب.`,
              `Hello ${nm}, this is ${co}. I tried to call you about your inquiry${pr} but couldn't reach you. When is a good time to call? Or just reply here with a time.`],
      nudge:[`أهلاً ${nm}، معاك فريق ${co}. بعتلك رسالة قبل كده${pr} وحبيت أتأكد إنها وصلتك. لو لسه مهتم يسعدنا نرتّب مكالمة ٥ دقايق.`,
             `Hello ${nm}, ${co} here. I sent you a message earlier${pr} and wanted to make sure it reached you. If you're still interested, we'd be glad to arrange a quick 5-minute call.`],
      afterVisit:[`أهلاً ${nm}، شكراً على وقتك معانا${pr}. حبيت أسأل لو عندك أي ملاحظات بعد اللي اتناقش، وأحدد معاك موعد تسليم عرض السعر / الخطوة الجاية.`,
                  `Hello ${nm}, thank you for your time${pr}. Do you have any thoughts on what we discussed? Let's agree on when you'll receive the proposal / next step.`],
      quote:[`أهلاً ${nm}، معاك فريق ${co}. حبيت أتأكد إن عرض السعر${pr} وصلك، وأجاوب على أي استفسار أو أعدّل أي بند. تحب نتكلم مكالمة سريعة النهارده أو بكرة؟`,
             `Hello ${nm}, ${co} here. I wanted to check that our proposal${pr} reached you, and answer any question or adjust any item. Would a quick call today or tomorrow work?`],
      pricing:[`أهلاً ${nm}، بنجهّز عرض السعر${pr}. عشان نخلّصه بدقة محتاجين نأكد معاك كام نقطة (المساحة / الميزانية التقريبية / موعد البدء). ينفع نتكلم دقايق؟`,
               `Hello ${nm}, we're preparing your proposal${pr}. To finalise it accurately we need to confirm a few points (area / approximate budget / start date). Could we talk briefly?`],
      afterCall:[`أهلاً ${nm}، شكراً على مكالمتنا${pr}. زي ما اتفقنا هبعتلك التفاصيل، ولو في أي حاجة تحب نضيفها قولي. ونرتّب الخطوة الجاية؟`,
                 `Hello ${nm}, thanks for our call${pr}. As agreed, here are the details — let me know if you'd like to add anything. Shall we arrange the next step?`],
      new:[`أهلاً ${nm}، معاك فريق ${co} — استوديو تصميم داخلي وتنفيذ وتنسيق مواقع. وصلنا طلبك${pr}. إمتى يناسبك نتكلم ٥ دقايق نفهم احتياجك؟`,
           `Hello ${nm}, this is ${co} — an interior design, fit-out and landscape studio. We received your inquiry${pr}. When is a good time for a quick 5-minute call?`],
      reengage:[`أهلاً ${nm}، معاك فريق ${co}. كنت تواصلت معانا قبل كده${pr}. لسه مهتم؟ يسعدنا نعرض عليك آخر أعمالنا ونرتّب الخطوة الجاية.`,
                `Hello ${nm}, ${co} here. You reached out to us earlier${pr}. Are you still interested? We'd be happy to share our latest work and arrange the next step.`],
      followup:[`أهلاً ${nm}، معاك فريق ${co}. كنا اتكلمنا قبل كده${pr} وحبيت أطمّن لو لسه مهتم نكمل. أرتّب لك الخطوة الجاية (معاينة / عرض سعر)؟`,
                `Hello ${nm}, ${co} here. Following up on our earlier conversation${pr} — are you still planning to move forward? Happy to arrange the next step (site visit / proposal).`],
      won:[`أهلاً ${nm}، شكراً على ثقتك في ${co}. يسعدنا نسمع رأيك في التجربة، ولو عندك حد من معارفك محتاج تصميم أو تنفيذ يسعدنا نخدمه.`,
           `Hello ${nm}, thank you for trusting ${co}. We'd love to hear your feedback, and if anyone you know needs design or fit-out work, we'd be glad to help.`]};
    return (M[kind]||M.followup)[en?1:0];}
  function waBuild(){
    const l=leads.find(x=>x.id===wa.id);if(!l)return"";
    const lang=wa.lang==="auto"?(hasAr(l.name)?"ar":"en"):wa.lang,en=lang==="en";
    const nm=wa.name||obName(l,lang).v,pr=obProj(l,lang);
    let body=waBody(wa.kind,nm,pr,en,l);
    const ms=MATS.items.filter(m=>wa.mats.has(m.id)&&m.url);
    if(ms.length)body+="\n\n"+(en?"Our work:":"نماذج من أعمالنا:")+"\n"+ms.map(m=>"• "+(en?(m.titleEn||m.title):m.title)+": "+m.url).join("\n");
    return body;}
  function waRender(){
    const l=leads.find(x=>x.id===wa.id);if(!l)return;
    const lang=wa.lang==="auto"?(hasAr(l.name)?"ar":"en"):wa.lang;
    if(!wa.edited)wa.txt=waBuild();
    const opt=Object.keys(WA_KINDS).map(k=>`<option value="${k}" ${k===wa.kind?"selected":""}>${esc(X(WA_KINDS[k][0],WA_KINDS[k][1]))}${k===wa.auto?" ⭐":""}</option>`).join("");
    const mats=MATS.items.length?MATS.items.map(m=>`<label style="display:flex;gap:6px;align-items:center;cursor:pointer;font-size:13px;padding:2px 0"><input type="checkbox" style="width:auto;margin:0" ${wa.mats.has(m.id)?"checked":""} onchange="waMat('${m.id}')">${obMatIcon(m.url)} ${esc(isEn()?(m.titleEn||m.title):m.title)}</label>`).join(""):`<div class="muted" style="font-size:12px">${X("مفيش خامات لسه — ضيفها من «رسائل متابعة / تعريف»","No materials yet — add them in “Follow-up / intro messages”")}</div>`;
    const nmv=wa.name||obName(l,lang).v;
    document.getElementById("waBody").innerHTML=`
      <div style="font-weight:700;margin-bottom:2px">${esc(l.name)} <span class="muted" style="font-weight:400;font-size:12px">${esc(L(stById(l.status)))} · ${esc(l.phone||"")}</span></div>
      <div class="muted" style="font-size:12px;margin-bottom:10px">${X("⭐ = المقترح تلقائياً حسب آخر لوج","⭐ = auto-picked from the last log")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
        <div class="field" style="margin:0;flex:2;min-width:200px"><label style="font-size:12px;font-weight:600">${X("نوع الرسالة","Message type")}</label><select class="filter" style="width:100%" onchange="waSet('kind',this.value)">${opt}</select></div>
        <div class="field" style="margin:0;flex:1;min-width:110px"><label style="font-size:12px;font-weight:600">${X("اللغة","Language")}</label><select class="filter" style="width:100%" onchange="waSet('lang',this.value)"><option value="auto" ${wa.lang==="auto"?"selected":""}>${X("تلقائي","Auto")} (${lang.toUpperCase()})</option><option value="ar" ${wa.lang==="ar"?"selected":""}>العربية</option><option value="en" ${wa.lang==="en"?"selected":""}>English</option></select></div>
        <div class="field" style="margin:0;flex:1;min-width:110px"><label style="font-size:12px;font-weight:600">${X("الاسم في الرسالة","Name in message")}</label><input type="text" value="${esc(nmv)}" onchange="waSet('name',this.value)"></div>
      </div>
      <div style="font-size:12.5px;font-weight:600;margin:4px 0">${X("لينكات تتبعت مع الرسالة","Links to include")}</div>
      <div style="margin-bottom:10px">${mats}</div>
      <textarea id="waTxt" rows="7" style="width:100%" oninput="wa.txt=this.value;wa.edited=true">${esc(wa.txt)}</textarea>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:10px 0">
        <label style="font-size:12.5px;display:flex;gap:5px;align-items:center;cursor:pointer"><input type="checkbox" style="width:auto;margin:0" ${wa.log?"checked":""} onchange="wa.log=this.checked">${X("سجّل في اللوج + حدد متابعة بعد","Log it + set follow-up in")}</label>
        <select class="filter" onchange="wa.days=+this.value">${[2,3,5,7,10,14].map(d=>`<option ${d===wa.days?"selected":""}>${d}</option>`).join("")}</select><span style="font-size:12.5px">${X("يوم","days")}</span></div>
      <button class="btn btn-primary" style="width:100%;background:#1FA855;border-color:#1FA855" onclick="waSend()">💬 ${X("افتح واتساب وابعت","Open WhatsApp & send")}</button>`;}
  window.openWa=function(id){
    const l=leads.find(x=>x.id===id);if(!l)return;
    wa.id=id;wa.auto=wa.kind=waDetect(l);wa.lang="auto";wa.name="";wa.edited=false;wa.log=true;wa.days=5;
    document.getElementById("waTitle").textContent="💬 "+X("واتساب ذكي","Smart WhatsApp");
    waRender();document.getElementById("waOverlay").classList.add("show");};
  window.waSet=function(k,v){wa[k]=v;if(k==="lang"||k==="kind")wa.name=k==="lang"?"":wa.name;wa.edited=false;waRender();};
  window.waMat=function(id){wa.mats.has(id)?wa.mats.delete(id):wa.mats.add(id);wa.edited=false;waRender();};
  window.waSend=function(){
    const l=leads.find(x=>x.id===wa.id);if(!l)return;
    const n=waNumber(l.phone);if(!n){toast(X("رقم غير صالح","Invalid number"));return;}
    const msg=(document.getElementById("waTxt")||{}).value||wa.txt;
    window.open("https://wa.me/"+n+"?text="+encodeURIComponent(msg),"_blank","noopener");
    if(wa.log&&canAddNotes()){
      const ts=Date.now(),lang=wa.lang==="auto"?(hasAr(l.name)?"ar":"en"):wa.lang;
      const fu=obYmd(ts,wa.days),cur=l.nextFollowUp;
      if(!(cur&&cur>ymdLocal(ts)&&cur<fu))l.nextFollowUp=fu;
      const mats=MATS.items.filter(m=>wa.mats.has(m.id)).map(m=>m.title);
      l.notes=l.notes||[];
      l.notes.push({id:uid(),ts,kind:"message",text:"📣 رسالة واتساب ("+WA_KINDS[wa.kind][0].split(" — ")[0]+" · "+lang.toUpperCase()+")"+(mats.length?" + "+mats.join("، "):"")+" — المتابعة الجاية: "+l.nextFollowUp});
      l.outreach=(l.outreach||[]).concat([{ts,lang,tpl:"smart:"+wa.kind,by:currentUserName||""}]).slice(-10);
      l.lastOutreachAt=ts;l.updatedAt=ts;
      putLead(l).then(()=>{renderLeadsAndDash();if($("#detailOverlay").classList.contains("show")&&currentDetailId===l.id)renderDetail();}).catch(()=>{});}
    document.getElementById("waOverlay").classList.remove("show");
    toast(X("اتفتح واتساب"+(wa.log?" وسُجّلت الرسالة":""),"WhatsApp opened"+(wa.log?" and logged":"")));};
  window.obSend=function(id,share){
    const l=leads.find(x=>x.id===id);if(!l)return;const msg=obMsg(l);
    if(share&&ob.file){navigator.share({files:[ob.file],text:msg}).then(()=>obMark(l)).catch(()=>{});return;}
    window.open("https://wa.me/"+waNumber(l.phone)+"?text="+encodeURIComponent(msg),"_blank","noopener");
    obMark(l);};
  window.obNext=function(){
    const l=obCands().find(x=>ob.sel.has(x.id)&&!ob.sent.has(x.id));
    if(!l){toast(X("مفيش عملاء محددين متبقيين","No selected clients left"));return;}
    window.obSend(l.id);};
  function obRefresh(light){
    const chips=document.getElementById("obChips");if(!chips)return;
    if(!light){
      chips.innerHTML=STATUSES.filter(s=>ob.closed||!TERMINAL.includes(s.k)).map(s=>{const on=ob.stages.has(s.k);return `<button class="icon-btn" style="${on?"background:"+s.c+";color:#fff;border-color:"+s.c:""}" onclick="obToggleStage('${s.k}')">${esc(L(s))}</button>`;}).join("")
        +(ob.stages.size?`<button class="icon-btn" onclick="ob.stages.clear();obRefresh()">✕</button>`:"");
      document.getElementById("obMats").innerHTML=(MATS.items.length?MATS.items.map(m=>`<div style="display:flex;gap:8px;align-items:center;padding:3px 0"><label style="display:flex;gap:6px;align-items:center;cursor:pointer;font-size:13px;flex:1"><input type="checkbox" style="width:auto;margin:0" ${ob.mats.has(m.id)?"checked":""} onchange="obToggleMat('${m.id}')">${obMatIcon(m.url)} ${esc(isEn()?(m.titleEn||m.title):m.title)}</label>${isAdmin()?`<button class="icon-btn" onclick="obDelMat('${m.id}')">🗑</button>`:""}</div>`).join(""):`<div class="muted" style="font-size:12px">${X("مفيش خامات لسه","No materials yet")}</div>`)
        +(isAdmin()?`<button class="icon-btn" style="margin-top:6px" onclick="obAddMat()">＋ ${X("إضافة لينك (موقع / انستجرام / يوتيوب / Drive)","Add link (website / Instagram / YouTube / Drive)")}</button>`:"");
    }
    const rn=document.getElementById("obRepairN");if(rn)rn.textContent=obUnlogged().length;
    const c=obCands(),selN=c.filter(l=>ob.sel.has(l.id)).length;
    document.getElementById("obCount").textContent=X("المعروض ","Shown ")+c.length+" · "+X("المحدد ","Selected ")+selN;
    const first=c.find(l=>ob.sel.has(l.id))||c[0];
    document.getElementById("obPrev").textContent=first?(first.name+" ("+obLang(first).toUpperCase()+")\n\n"+obMsg(first)):X("مفيش عملاء مطابقين","No matching clients");
    const canShare=ob.file&&navigator.canShare&&(function(){try{return navigator.canShare({files:[ob.file]});}catch(e){return false;}})();
    if(light){const act=document.activeElement;if(act&&act.closest&&act.closest("#obList")&&act.tagName==="INPUT"&&act.type==="text")return;}
    document.getElementById("obList").innerHTML=c.slice(0,400).map(l=>{
      const lang=obLang(l),nm=obName(l,lang),sent=ob.sent.has(l.id),lo=l.lastOutreachAt?Math.floor((Date.now()-l.lastOutreachAt)/864e5):null;
      return `<div class="prio-item" style="gap:8px;align-items:center;flex-wrap:wrap;cursor:default">
        <input type="checkbox" style="width:auto;margin:0" ${ob.sel.has(l.id)?"checked":""} onchange="obTog('${l.id}',this.checked)">
        <div class="prio-main" style="min-width:130px"><div class="prio-name">${esc(l.name)}</div>
          <div class="prio-reason">${esc(L(stById(l.status)))} · ${obDays(l)}${X("ي","d")}${sent?" · ✓ "+X("اتبعت","sent"):lo!=null?" · "+X("آخر رسالة من ","last msg ")+lo+X("ي","d"):""}${l.nextFollowUp?" · 📅 "+l.nextFollowUp:""}</div></div>
        <input type="text" value="${esc(nm.v)}" title="${nm.auto?X("ترجمة تقريبية — راجعها","Approximate transliteration — please check"):X("الاسم في الرسالة","Name used")}" onchange="obNm('${l.id}',this.value)" style="width:96px;padding:4px 6px;font-size:12px;${nm.auto?"border-color:var(--gold)":""}">
        <button class="icon-btn" onclick="obRow('${l.id}')">${lang==="ar"?"AR":"EN"}</button>
        <button class="icon-btn" style="color:var(--sage)" onclick="obSend('${l.id}')">💬</button>
        <button class="icon-btn" onclick="obCopy('${l.id}')">⧉</button>
        <button class="icon-btn" title="${X("سجّل رد العميل","Log client reply")}" onclick="obReply('${l.id}')">↩</button>
        ${canShare?`<button class="icon-btn" onclick="obSend('${l.id}',true)">📎</button>`:""}</div>`;}).join("")||`<p class="muted" style="padding:10px 0">${X("مفيش عملاء","No clients")}</p>`;
  }
  window.obAddMat=async function(){
    if(!isAdmin())return;
    const title=window.prompt(X("اسم الخامة (مثال: موقعنا / Instagram / فيديو مشروع):","Material name (e.g. Website / Instagram / Project video):"));if(!title)return;
    const url=window.prompt(X("اللينك (https://…):","Link (https://…):"));
    if(!url||!/^https?:\/\//i.test(url.trim())){toast(X("لينك غير صحيح","Invalid link"));return;}
    const te=window.prompt(X("الاسم بالإنجليزي (اختياري):","English name (optional):"),title)||title;
    MATS.items.push({id:"m"+Date.now(),title:title.trim(),titleEn:te.trim(),url:url.trim()});
    await saveMats();obRefresh();};
  window.obDelMat=async function(id){
    if(!isAdmin()||!window.confirm(X("تمسح الخامة دي؟","Delete this material?")))return;
    MATS.items=MATS.items.filter(m=>m.id!==id);ob.mats.delete(id);await saveMats();obRefresh();};
  window.ob=ob;
