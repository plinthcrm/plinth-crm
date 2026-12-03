  // ---- كشف التكرار (v43): رقم / رقم ثاني / إيميل (قوي) + نفس الاسم (ضعيف) ----
  const AR_DIG="٠١٢٣٤٥٦٧٨٩",FA_DIG="۰۱۲۳۴۵۶۷۸۹";
  const dupPh=p=>{let x=String(p||"").replace(/[٠-٩]/g,c=>AR_DIG.indexOf(c)).replace(/[۰-۹]/g,c=>FA_DIG.indexOf(c)).replace(/\D/g,"");if(x.startsWith("00"))x=x.slice(2);return x.length>=9?x.slice(-10):"";};
  const dupMail=e=>{e=String(e||"").trim().toLowerCase();return /^\S+@\S+\.\S+$/.test(e)?e:"";};
  const dupName=n=>{n=String(n||"").toLowerCase().replace(/[ًٌٍَُِّْـ]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/[^a-z0-9\u0600-\u06FF ]/g," ").replace(/\s+/g," ").trim();return n.split(" ").length>=2?n:"";};
  function dupKeys(d){const k=[];[d.phone,d.phone2].forEach(p=>{const x=dupPh(p);if(x)k.push("p:"+x);});const m=dupMail(d.email);if(m)k.push("e:"+m);return k;}
  // يرجّع العملاء الموجودين اللي بيتشابهوا مع d (بدون d نفسه)
  function findDups(d,excludeId){const ks=new Set(dupKeys(d)),nm=dupName(d.name),strong=[],weak=[];
    leads.forEach(l=>{if(l.id===excludeId)return;
      if(dupKeys(l).some(k=>ks.has(k))){strong.push(l);}
      else if(nm&&dupName(l.name)===nm){weak.push(l);}});
    return{strong,weak};}
  const dupLine=l=>"• "+(l.name||"—")+" — "+(l.phone||"بدون رقم")+" — "+(L(stById(l.status))||l.status||"")+(l.receivedDate?" — "+l.receivedDate:"");
  // ---- import excel ----
  const FIELDS=[
    {k:"name",t:"الاسم *"},{k:"phone",t:"التليفون"},{k:"verified",t:"الرقم Verified"},{k:"email",t:"الإيميل"},
    {k:"receivedDate",t:"تاريخ الإرسال"},{k:"receivedTime",t:"وقت الإرسال"},
    {k:"source",t:"المصدر"},{k:"campaignId",t:"Campaign ID"},{k:"campaignName",t:"اسم الكامبين"},{k:"platform",t:"المنصة (IG/FB)"},
    {k:"adName",t:"اسم الإعلان"},{k:"adsetName",t:"المجموعة الإعلانية"},
    {k:"services",t:"الخدمات"},{k:"projectCategory",t:"تصنيف المشروع"},{k:"projectSubtype",t:"نوع المشروع"},
    {k:"area",t:"المساحة"},{k:"location",t:"المكان/المدينة"},{k:"district",t:"اسم المنطقة"},{k:"compound",t:"الكمباوند"},
    {k:"value",t:"القيمة"},{k:"currency",t:"العملة"},{k:"owner",t:"المسؤول"},{k:"status",t:"الحالة"},
    {k:"driveLink",t:"لينك Drive"},{k:"painPoints",t:"Pain Points"},{k:"ourPlus",t:"ميزتنا"},
    {k:"nextFollowUp",t:"تاريخ المتابعة"},{k:"quality",t:"التقييم (interested / potential…)"},{k:"note",t:"ملاحظة أولى"},{k:"extId",t:"معرّف خارجي (منع التكرار)"}];
  const GUESS={name:["full_name","full name","العميل","client","اسم العميل","الاسم","اسم","name"],phone:["phone","تليفون","جوال","موبايل","mobile","tel"],
    verified:["verified","متأكد","مؤكد","موثق"],email:["email","mail","ايميل","إيميل","بريد"],
    receivedDate:["created_time","created","received","تاريخ الارسال","تاريخ الإرسال","submitted","تاريخ"],receivedTime:["توقيت","الساعة"],
    source:["source","مصدر"],services:["service","خدمة","خدمات"],
    projectCategory:["category","تصنيف"],projectSubtype:["type_of_property","property","subtype","نوع الوحدة","نوع الوحده","نوع المشروع"],
    area:["size","مساحة","sqm","م2","م²"],location:["located","location","مكان","مدينة","city"],district:["district","منطقة","الحي","neighborhood"],
    compound:["compound","كمباوند","كومباوند"],value:["value","قيمة","amount","budget","ميزانية","price","سعر"],
    currency:["currency","عملة"],owner:["owner","مسؤول","sales","المندوب"],status:["status","حالة","stage","مرحلة"],
    driveLink:["drive","رابط","ملفات"],painPoints:["pain","مشاكل","احتياجات","needs"],ourPlus:["plus","ميزة","لماذا"],
    nextFollowUp:["follow","متابعة","next"],quality:["quality","تقييم","جودة"],note:["note","ملاحظ","comment","remarks"],
    extId:["lead id","lead_id","معرّف","معرف","external"]};
  // exact-header Meta map (Facebook/Instagram lead export)
  const META_MAP={full_name:"name",phone_number:"phone",phone_number_verified:"verified",email:"email",
    created_time:"receivedDate",campaign_id:"campaignId",campaign_name:"campaignName",ad_name:"adName",
    adset_name:"adsetName",platform:"platform",id:"extId"};
  function isMeta(){return importHeaders.includes("full_name")&&importHeaders.includes("created_time");}
  let importRows=null, importHeaders=null;

  $("#importBtn").onclick=()=>{$("#importBody").innerHTML=`<div class="drop" id="dropZone"><div style="font-size:34px;opacity:.5">📄</div><p style="font-weight:600;margin-top:6px">اختر ملف Excel أو CSV</p><p class="muted" style="font-size:12.5px;margin-top:4px">هنقرأ أول شيت، وتربط الأعمدة قبل الاستيراد</p><input type="file" id="fileInput" accept=".xlsx,.xls,.csv" style="display:none"></div>`;wireDrop();$("#importOverlay").classList.add("show");};
  function wireDrop(){const dz=$("#dropZone"),fi=$("#fileInput");dz.onclick=()=>fi.click();
    dz.ondragover=e=>{e.preventDefault();dz.style.borderColor="var(--clay)";};dz.ondragleave=()=>dz.style.borderColor="";
    dz.ondrop=e=>{e.preventDefault();dz.style.borderColor="";if(e.dataTransfer.files[0])readFile(e.dataTransfer.files[0]);};
    fi.onchange=e=>{if(e.target.files[0])readFile(e.target.files[0]);};}
  function loadXlsxFallback(){return new Promise(res=>{if(typeof XLSX!=="undefined")return res(true);const sc=document.createElement("script");sc.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";sc.onload=()=>res(true);sc.onerror=()=>res(false);document.head.appendChild(sc);});}
  async function readFile(file){
    if(typeof XLSX==="undefined"){toast("بنحمّل مكتبة الإكسيل…");await loadXlsxFallback();}
    if(typeof XLSX==="undefined"){toast("مكتبة الإكسيل لم تُحمّل — تأكد من الاتصال أو أطفئ مانع الإعلانات");return;}
    try{
      const isCsv=/\.(csv|txt)$/i.test(file.name);
      // CSV نقراه كنص خالص عشان الـ IDs الطويلة (16-18 رقم) متتقطعش
      const wb=isCsv?XLSX.read(await file.text(),{type:"string",raw:true,cellDates:true}):XLSX.read(await file.arrayBuffer(),{cellDates:true});
      const ws=wb.Sheets[wb.SheetNames[0]];
      const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:"",raw:true}).filter(r=>r.some(c=>String(c).trim()!==""));
      if(rows.length<2){toast("الملف فاضي أو بدون بيانات");return;}
      importHeaders=rows[0].map(h=>String(h).trim());importRows=rows.slice(1);
      showMapping();
    }catch(e){toast("تعذّر قراءة الملف — تأكد إنه Excel أو CSV سليم");}
  }
  function pad2(x){return String(x).padStart(2,"0");}
  function parseDateCell(v){
    if(v==null||v==="")return{date:null,time:null};
    let d=null;
    if(v instanceof Date)d=v;
    else if(typeof v==="number"&&window.XLSX&&XLSX.SSF){const o=XLSX.SSF.parse_date_code(v);if(o&&o.y)return{date:o.y+"-"+pad2(o.m)+"-"+pad2(o.d),time:(o.H||o.M)?pad2(o.H)+":"+pad2(o.M):null};}
    else{const s=String(v).trim();if(s.indexOf("T")>0){const p=s.split("T");return{date:p[0],time:(p[1]||"").slice(0,5)||null};}d=new Date(s);}
    if(d&&!isNaN(d))return{date:d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate()),time:(d.getHours()||d.getMinutes())?pad2(d.getHours())+":"+pad2(d.getMinutes()):null};
    return{date:null,time:null};
  }
  function guessCol(fk){
    if(isMeta()){const ent=Object.entries(META_MAP).find(([,v])=>v===fk);if(ent){const i=importHeaders.indexOf(ent[0]);if(i>=0)return i;}
      if(fk==="projectSubtype"){const i=importHeaders.findIndex(h=>/type_of_property|property/i.test(h));if(i>=0)return i;}
      if(fk==="area"){const i=importHeaders.findIndex(h=>/size/i.test(h));if(i>=0)return i;}
      if(fk==="location"){const i=importHeaders.findIndex(h=>/located/i.test(h));if(i>=0)return i;}}
    const keys=GUESS[fk]||[];for(let i=0;i<importHeaders.length;i++){const h=importHeaders[i].toLowerCase();if(keys.some(k=>h.includes(k.toLowerCase())))return i;}return -1;}
  function showMapping(){
    const meta=isMeta();
    $("#importBody").innerHTML=`
      ${meta?'<div class="info-box" style="margin-bottom:12px;border-color:var(--sage);background:var(--sage-soft)"><div class="ib-l">✓ اتعرّفنا على تصدير فيسبوك / إنستجرام</div><div style="font-size:13px">تم ربط الأعمدة تلقائيًا (الاسم، التاريخ، الكامبين، الإعلان…). راجِع وعدّل لو محتاج.</div></div>':''}
      <p class="muted" style="font-size:13px;margin-bottom:10px">اتقرى <b style="color:var(--clay)">${importRows.length}</b> صف. اربط كل حقل بالعمود المناسب:</p>
      <table class="map-table"><tbody>${FIELDS.map(f=>{const g=guessCol(f.k);
        return `<tr><td class="map-fld">${f.t}</td><td><select data-fld="${f.k}"><option value="-1">— تجاهل —</option>${importHeaders.map((h,i)=>`<option value="${i}" ${i===g?"selected":""}>${esc(h||("عمود "+(i+1)))}</option>`).join("")}</select></td></tr>`;}).join("")}</tbody></table>
      <button class="btn btn-primary" id="doImportBtn" style="width:100%;margin-top:16px">استيراد ${importRows.length} عميل</button>`;
    $("#doImportBtn").onclick=doImport;
  }
  function cleanText(v){return String(v||"").replace(/_/g," ").replace(/\s+/g," ").trim();}
  function matchSubtype(v){v=cleanText(v).toLowerCase();
    if(/apartment|شقة|شقه/.test(v))return"شقة";if(/town\s?house|تاون/.test(v))return"تاون هاوس";
    if(/twin/.test(v))return"توين هاوس";if(/duplex|دوبلكس/.test(v))return"دوبلكس";if(/roof|روف|بنتهاوس|penthouse/.test(v))return"روف";
    if(/basement|بيزمنت/.test(v))return"بيزمنت";if(/villa|فيلا/.test(v))return"فيلا";return"";}
  function matchSource(v){v=String(v).toLowerCase();
    if(/whats|واتس/.test(v))return"whatsapp";if(/insta|انستجرام|انستغرام/.test(v)&&!/camp|كامب/.test(v))return"instagram_dm";
    if(/call|اتصال|جوال|phone/.test(v))return"company_call";if(/refer|ترشيح|توصية|إحالة/.test(v))return"referral";
    if(/exist|عميل سابق|قديم/.test(v))return"existing";if(/broker|سمسار|وسيط/.test(v))return"broker";
    if(/linked/.test(v))return"linkedin";if(/camp|كامب|face|فيس|fb|ig|sponsor|اعلان|إعلان/.test(v))return"campaign";return"campaign";}
  function matchStatus(v){v=String(v).toLowerCase();
    if(/won|مكسوب|إغلاق|اغلاق|closed|deal/.test(v))return"won";if(/lost|خسار|مرفوض/.test(v))return"lost";
    if(/negoti|تفاوض/.test(v))return"negotiation";if(/quot|عرض|سعر|proposal/.test(v))return"quoted";
    if(/contact|تواصل|متابعة/.test(v))return"contacted";return"new";}
  function matchCat(v){v=cleanText(v).toLowerCase();if(/hospital|فندق|مطعم|كافيه|منتجع|hotel|restaurant|cafe/.test(v))return"hospitality";
    if(/commerc|تجاري|محل|مول|شوروم|retail|shop|store/.test(v))return"commercial";if(/office|اداري|إداري|مكتب/.test(v))return"office";
    if(/b2b/.test(v))return"b2b";if(/resid|سكني|فيلا|شقة|شقه|تاون|villa|apartment|town|twin|duplex|roof|penthouse|chalet|شاليه/.test(v))return"residential";return"";}
  function matchServices(v){const parts=String(v).split(/[,،|/]+/).map(x=>x.trim()).filter(Boolean);const out=[];
    parts.forEach(p=>{const m=SERVICES.find(s=>s.k.toLowerCase().includes(p.toLowerCase())||p.toLowerCase().includes(s.k.toLowerCase()));if(m&&!out.includes(m.k))out.push(m.k);});return out;}
  // رسائل أخطاء Firebase بلغة البرنامج
  function errAr(e){
    const c=(e&&e.code)||"",en=isEn();
    const M={"permission-denied":["مفيش صلاحية للكتابة على السحابة — راجع قواعد Firestore أو سجّل دخول من جديد","No permission to write to the cloud — check Firestore rules or sign in again"],
      "unauthenticated":["الجلسة انتهت — سجّل دخول من جديد","Session expired — sign in again"],
      "unavailable":["الاتصال بالسحابة ضعيف أو واقع — حاول تاني","Cloud connection is weak or down — try again"],
      "deadline-exceeded":["الطلب أخد وقت طويل — جرّب ملف أصغر","Request timed out — try a smaller file"],
      "invalid-argument":["فيه بيانات في الملف مش مقبولة (مثلاً رقم كامبين غلط) — راجع الأعمدة","Some data in the file is not accepted (e.g. a bad campaign id) — check the columns"],
      "resource-exhausted":["الحد اليومي لاستخدام Firebase خلص","Firebase daily quota exhausted"],
      "aborted":["العملية اتلغت — حاول تاني","Operation aborted — try again"],
      "failed-precondition":["العملية مش مسموحة في الحالة الحالية","Operation not allowed in the current state"],
      "not-found":["المستند مش موجود","Document not found"]};
    const m=M[c];return m?(en?m[1]:m[0]):(en?"Unexpected error":"حصل خطأ غير متوقع");}
  const importGet=(row,map,fk)=>map[fk]>=0?String(row[map[fk]]==null?"":row[map[fk]]).trim():"";
  function importBuildLead(row,map){
    const get=(r,fk)=>importGet(r,map,fk);
    const extId=get(row,"extId");
    const srcRaw=get(row,"source"),campRaw=get(row,"campaignId");
    const plat=get(row,"platform").toLowerCase().includes("fb")||get(row,"platform").toLowerCase().includes("face")?"FB":(get(row,"platform")?"IG":"IG");
    const rawDate=map.receivedDate>=0?row[map.receivedDate]:"";
    const _pd=parseDateCell(rawDate);
    const rDate=_pd.date, rTime=_pd.time||get(row,"receivedTime")||null;
    const subVal=get(row,"projectSubtype");
    const lead={id:uid(),createdAt:Date.now(),updatedAt:Date.now(),notes:[],extId:extId||null,
      name:get(row,"name"),phone:get(row,"phone"),phoneVerified:/^(1|true|yes|نعم|verified|متأكد|مؤكد|✓)/i.test(get(row,"verified")),
      email:get(row,"email"),receivedDate:rDate||null,receivedTime:rTime||null,
      source:srcRaw?matchSource(srcRaw):(campRaw?"campaign":"company_call"),
      campaignId:campRaw||null,platform:plat,adName:get(row,"adName"),adsetName:get(row,"adsetName"),
      services:matchServices(get(row,"services")),
      projectCategory:matchCat(get(row,"projectCategory")||subVal),projectSubtype:matchSubtype(subVal)||cleanText(subVal),
      area:cleanText(get(row,"area")).replace(/sqm|m2|م2/gi,"").trim(),location:cleanText(get(row,"location"))==="others"?"":cleanText(get(row,"location")),
      district:cleanText(get(row,"district")),compound:cleanText(get(row,"compound")),
      value:String(get(row,"value")).replace(/[^\d.]/g,""),currency:(get(row,"currency").toUpperCase().match(/EGP|SAR|USD/)||["EGP"])[0],
      owner:get(row,"owner"),status:matchStatus(get(row,"status")),driveLink:get(row,"driveLink"),
      painPoints:get(row,"painPoints"),ourPlus:get(row,"ourPlus"),nextFollowUp:get(row,"nextFollowUp")||null};
    {const qv=get(row,"quality").toLowerCase(),qt=[];if(/opportunity|فرصة/.test(qv))qt.push("opportunity");if(/potential|محتمل/.test(qv))qt.push("potential");if(/interested|مهتم/.test(qv)&&!/not[ _]?interested|غير مهتم/.test(qv))qt.push("interested");if(qt.length){lead.qualityTags=qt;lead.quality=qPrimary(qt);}}
    const note=get(row,"note");if(note)lead.notes.push({id:uid(),ts:Date.now(),kind:"note",text:note});
    return{lead,campName:get(row,"campaignName"),plat};}
  let importPlan=null;
  const impPhone=dupPh;
  // مرحلة 1: تحليل الملف وعرض النتيجة قبل الرفع (بدون ما نتخطى حاجة في صمت)
  async function doImport(){
    try{
      const map={};$$("#importBody select[data-fld]").forEach(s=>map[s.dataset.fld]=parseInt(s.value));
      const extMap=new Map(leads.filter(l=>l.extId).map(l=>[String(l.extId),l]));
      const phMap=new Map();leads.forEach(l=>dupKeys(l).forEach(k=>{if(!phMap.has(k))phMap.set(k,l);}));
      const fileSeen=new Map();
      const seenExt=new Set(),plan={map,news:[],dupId:[],noName:[],phoneDup:0};
      importRows.forEach((row,i)=>{
        const name=importGet(row,map,"name");
        if(!name){plan.noName.push({i,row,why:"بدون اسم"});return;}
        const ext=importGet(row,map,"extId");
        if(ext){
          if(extMap.has(ext)){plan.dupId.push({i,row,name,why:"ID موجود قبل كده عند: "+(extMap.get(ext).name||"—")});return;}
          if(seenExt.has(ext)){plan.dupId.push({i,row,name,why:"ID مكرر جوه الملف نفسه"});return;}
          seenExt.add(ext);}
        const ks=dupKeys({phone:importGet(row,map,"phone"),email:importGet(row,map,"email")});
        let hit=null,why="";
        for(const k of ks){if(phMap.has(k)){hit=phMap.get(k);why="موجود في الـ CRM: "+(hit.name||"—")+(k[0]==="e"?" (نفس الإيميل)":" (نفس الرقم)");break;}
          if(fileSeen.has(k)){hit=fileSeen.get(k);why="مكرر جوه الملف نفسه (صف "+(hit.i+2)+": "+hit.name+")";break;}}
        const pd=!!hit;if(pd)plan.phoneDup++;
        ks.forEach(k=>{if(!fileSeen.has(k))fileSeen.set(k,{i,name});});
        plan.news.push({i,row,name,pd,pdName:pd?why:"",why:why});});
      const ids=importRows.map(r=>importGet(r,map,"extId")).filter(x=>/^\d{15,}$/.test(x));
      plan.precision=ids.length>=10&&ids.filter(x=>x.endsWith("0")).length/ids.length>0.4;
      importPlan=plan;
      const li=(arr,n)=>arr.slice(0,n).map(x=>`<div class="muted" style="font-size:12px;padding:2px 0">• ${esc(x.name||"(بدون اسم)")} — ${esc(x.why)} <span class="num">(صف ${x.i+2})</span></div>`).join("")+(arr.length>n?`<div class="muted" style="font-size:12px">… و ${arr.length-n} كمان (نزّل الملف تحت)</div>`:"");
      $("#importBody").innerHTML=`
        <div class="info-box" style="margin-bottom:10px"><div class="ib-l">نتيجة الفحص (لسه ما اترفعش حاجة)</div>
          <div style="font-size:14px;line-height:1.9">✅ جداد هيترفعوا: <b class="num">${plan.news.length}</b><br>♻ مكرر بالـ ID: <b class="num">${plan.dupId.length}</b><br>⚠ بدون اسم: <b class="num">${plan.noName.length}</b><br>📞 مكرر برقم/إيميل (موجود عندنا أو متكرر في الملف): <b class="num">${plan.phoneDup}</b></div></div>
        ${plan.precision?`<div class="info-box gold-box" style="border-color:var(--gold);margin-bottom:10px"><div class="ib-l" style="color:#8A6D3B">⚠ الـ IDs شكلها اتقصّت</div><div style="font-size:12.5px">أغلب الـ IDs بتنتهي بصفر — ده بيحصل لما الملف يتفتح ويتحفظ من Excel (بيقصّ الأرقام الطويلة). ده بيخلي التكرار يتحدد غلط. الأفضل ترفع الـ CSV الأصلي من فيسبوك زي ما نزل من غير ما تفتحه في Excel.</div></div>`:""}
        ${plan.dupId.length?`<div style="margin-bottom:10px"><div style="font-weight:600;font-size:13px">المكرر بالـ ID (هيتخطى):</div>${li(plan.dupId,12)}
          <label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:6px;cursor:pointer"><input type="checkbox" id="impForce" style="width:auto;margin:0">استورد المكرر برضه (لو متأكد إنهم جداد)</label></div>`:""}
        ${plan.phoneDup?`<div style="margin-bottom:10px"><div style="font-weight:600;font-size:13px">مشتبه تكرارهم (حتى لو الاسم مختلف):</div>${li(plan.news.filter(x=>x.pd).map(x=>({name:x.name,why:x.pdName,i:x.i})),10)}<label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:6px;cursor:pointer"><input type="checkbox" id="impSkipPh" checked style="width:auto;margin:0">تخطّى المكررين (${plan.phoneDup}) — موصى به</label></div>`:""}
        ${plan.noName.length?`<div style="margin-bottom:10px"><div style="font-weight:600;font-size:13px">صفوف بدون اسم (هتتخطى):</div>${li(plan.noName,5)}</div>`:""}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary" id="impGo" style="flex:1">رفع الجداد</button>
          ${(plan.dupId.length||plan.noName.length)?`<button class="btn btn-ghost" id="impDl">⬇ ملف المتخطّي</button>`:""}
          <button class="btn btn-ghost" id="impBack">رجوع</button></div>
        <div id="impMsg" style="margin-top:10px;font-size:13px"></div>`;
      $("#impGo").onclick=importCommit;$("#impBack").onclick=showMapping;
      const dl=$("#impDl");if(dl)dl.onclick=()=>{const rows=[...plan.dupId,...plan.noName].map(x=>{const o={"السبب":x.why,"صف":x.i+2};importHeaders.forEach((h,k)=>o[h||("col"+k)]=x.row[k]);return o;});const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),"skipped");XLSX.writeFile(wb,"import-skipped.xlsx");};
    }catch(e){$("#importBody").insertAdjacentHTML("beforeend",`<div class="info-box" style="border-color:var(--rose);margin-top:10px">⚠ ${esc(isEn()?"Could not check the file":"تعذّر فحص الملف")} — ${esc(errAr(e))}</div>`);}
  }
  // مرحلة 2: الرفع الفعلي — بدفعات، وبنقول بالظبط إيه اللي حصل
  async function importCommit(){
    const plan=importPlan;if(!plan)return;
    const force=!!($("#impForce")&&$("#impForce").checked),skipPh=!!($("#impSkipPh")&&$("#impSkipPh").checked);
    const todo=plan.news.concat(force?plan.dupId:[]).filter(x=>!(skipPh&&x.pd));
    if(!todo.length){$("#impMsg").textContent="مفيش حاجة تترفع.";return;}
    const btn=$("#impGo");btn.disabled=true;
    const msg=$("#impMsg");let ok=0,failed=0,errTxt="",bad=0;
    const newCamps=[];const built=[];
    for(const x of todo){try{const r=importBuildLead(x.row,plan.map);built.push(r.lead);
        const cid=r.lead.campaignId;if(cid&&!campaigns.find(c=>String(c.id)===String(cid))&&!newCamps.find(c=>c.id===cid))newCamps.push({id:cid,platform:r.plat,name:cleanText(r.campName)});}
      catch(e){bad++;errTxt=errTxt||errAr(e);}}
    for(let i=0;i<built.length;i+=400){
      const chunk=built.slice(i,i+400);msg.textContent="جاري الرفع… "+Math.min(i+400,built.length)+" / "+built.length;
      try{const b=db.batch();chunk.forEach(l=>b.set(db.collection("leads").doc(l.id),JSON.parse(JSON.stringify(l))));await b.commit();ok+=chunk.length;}
      catch(e){failed+=chunk.length;errTxt=errTxt||errAr(e)+(e.code?" ["+e.code+"]":"");}}
    let campErr=0;
    for(const c of newCamps){try{await db.collection("campaigns").doc(String(c.id).replace(/\//g,"_")).set(c);}catch(e){campErr++;}}
    const done=X("تم رفع ","Uploaded ")+ok+X(" عميل"," clients")+(failed?X(" · فشل "," · failed ")+failed:"")+(bad?X(" · تعذّر تجهيز "," · could not prepare ")+bad:"")+(campErr?X(" · كامبينات فشلت "," · campaigns failed ")+campErr:"");
    msg.innerHTML=`<b style="color:${failed||bad?"var(--rose)":"var(--sage)"}">${esc(done)}</b>${errTxt?`<div class="muted" style="margin-top:4px">${esc(errTxt)}</div>`:""}`;
    toast(done);
    if(!failed&&!bad){setTimeout(()=>$("#importOverlay").classList.remove("show"),1200);}else btn.disabled=false;
  }

  // ---- export ----
  // ── تقرير التسويق: Excel ببيانات مفيدة لفريق التسويق ──
  const mktBtn=document.getElementById("mktExportBtn");
  if(mktBtn) mktBtn.onclick=function(){
    const visible=canSeeReferral()?leads:leads.filter(l=>l.source!=="referral");
    const scopeAll=visible.filter(filterByDate);       // للـ Look-alike: كل الفترة
    const scope=scopeAll.filter(inScope);               // الشيت الأساسي: حسب نطاق التحليل
    if(!scope.length){toast("مفيش بيانات في الفترة المختارة");return;}
    const campName=id=>{const c=campaigns.find(x=>x.id===id);return c?c.name:"";};
    const rows=scope.map(l=>({
      "الاسم":l.name||"",
      "التليفون":l.phone||"",
      "تليفون ثانوي":l.phone2||"",
      "المصدر":srcById(l.source)?L(srcById(l.source)):"",
      "الكامبين":campName(l.campaignId),
      "رقم الكامبين":l.campaignId||"",
      "اسم الإعلان":l.adName||"",
      "المجموعة الإعلانية":l.adsetName||"",
      "التقييم":qTags(l).map(k=>qById(k)?L(qById(k)):k).join(" + "),
      "مستوى الميزانية":bfById(l.budgetFit)?L(bfById(l.budgetFit)):"غير محدد",
      "الحالة":L(stById(l.status)),
      "نوع المشروع":[CATS[l.projectCategory]?.t,l.projectSubtype].filter(Boolean).join(" · "),
      "المساحة":l.area?(l.area+" "+(l.areaUnit||"م²")):"",
      "موقع المشروع":[l.location,l.district].filter(Boolean).join(" / "),
      "الكمباوند":l.compound||"",
      "وظيفة العميل":l.job||"",
      "منطقة سكن العميل":l.residence||"",
      "الخدمات":(l.services||[]).join("، "),
      "تاريخ التسجيل":l.receivedDate||(l.createdAt?new Date(l.createdAt).toISOString().slice(0,10):""),
      "Look-alike":(l.status!=="dead_pool"&&(["interested","site_visit","won"].includes(normStatus(l.status))||qPositive(l)))?"نعم":"لا"
    }));
    const ws=XLSX.utils.json_to_sheet(rows);
    ws["!cols"]=Object.keys(rows[0]).map(k=>({wch:Math.max(12,Math.min(28,k.length+8))}));
    const wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"تقرير التسويق");
    // شيت تاني: Look-alike pool بس (اسم + تليفون للرفع على Meta)
    const pool=scopeAll.filter(l=>l.status!=="dead_pool"&&(["interested","site_visit","won"].includes(normStatus(l.status))||qPositive(l)))
      .map(l=>({"الاسم":l.name||"","التليفون":l.phone||"","المدينة":l.location||"","المصدر":srcById(l.source)?L(srcById(l.source)):""}));
    if(pool.length){
      const ws2=XLSX.utils.json_to_sheet(pool);
      ws2["!cols"]=[{wch:24},{wch:16},{wch:16},{wch:18}];
      XLSX.utils.book_append_sheet(wb,ws2,"Look-alike Pool");
    }
    const dead=visible.filter(l=>l.status==="dead_pool").map(l=>({"الاسم":l.name||"","التليفون":l.phone||"","المصدر":srcById(l.source)?L(srcById(l.source)):""}));
    if(dead.length){const ws3=XLSX.utils.json_to_sheet(dead);ws3["!cols"]=[{wch:24},{wch:16},{wch:18}];XLSX.utils.book_append_sheet(wb,ws3,"Exclusion - Dead Pool");}
    const stamp=new Date().toISOString().slice(0,10);
    XLSX.writeFile(wb,`تقرير-التسويق-${stamp}.xlsx`);
    toast("تم تنزيل تقرير التسويق ✓");
  };

  $("#exportBtn").onclick=function(){if(!leads.length){toast("مفيش بيانات");return;}
    const hdr=["الاسم","التليفون","Verified","الإيميل","تاريخ الإرسال","وقت الإرسال","المصدر","المنصة","Campaign","اسم الإعلان","المجموعة الإعلانية","الخدمات","تصنيف المشروع","نوع المشروع","المساحة","المكان","المنطقة","الكمباوند","القيمة","العملة","المسؤول","الحالة","لينك Drive","Pain Points","ميزتنا","متابعة","ملاحظات","تاريخ الإضافة"];
    const rows=leads.map(l=>[l.name,l.phone,l.phoneVerified?"نعم":"لا",l.email||"",l.receivedDate||"",l.receivedTime||"",srcById(l.source)?L(srcById(l.source)):"",l.platform||"",l.campaignId?campLabel(l.campaignId):"",l.adName||"",l.adsetName||"",(l.services||[]).join(" / "),CATS[l.projectCategory]?.t||"",l.projectSubtype||"",l.area||"",l.location||"",l.district||"",l.compound||"",l.value||"",l.currency||"",l.owner||"",L(stById(l.status)),l.driveLink||"",l.painPoints||"",l.ourPlus||"",l.nextFollowUp||"",(l.notes||[]).length,new Date(l.createdAt).toLocaleDateString("en-GB")]);
    const csv="\uFEFF"+[hdr,...rows].map(r=>r.map(c=>`"${String(c==null?"":c).replace(/"/g,'""')}"`).join(",")).join("\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="plinth-leads-"+todayStr()+".csv";a.click();toast("تم التصدير");};

  // ===== تحميل الـ Pipeline (Excel) =====
  // Super Admin: كل حاجة عن كل ليد (+ سجل المكالمات والملاحظات + Jobs)
  // باقي المستخدمين: اسم + تليفون + بيانات الإعلان/الكامبين كاملة وكل اللي يفيد التسويق — بدون مالية أو ملاحظات داخلية
  function kbSheetName(label,used){
    let n=String(label||"Sheet").replace(/[\\\/\?\*\[\]:]/g,"-").slice(0,28)||"Sheet",k=n,i=2;
    while(used.has(k.toLowerCase())){k=n.slice(0,26)+"-"+i++;}
    used.add(k.toLowerCase());return k;
  }
  function kbFullAccess(){return actualRole==="super_admin"&&currentRole==="super_admin";}
  window.kbDownload=function(stage){
    if(typeof XLSX==="undefined"){toast(isEn()?"Excel library not loaded":"مكتبة الإكسيل لم تُحمّل — تأكد من الاتصال");return;}
    const full=kbFullAccess(), en=isEn();
    const H=(a,e)=>en?e:a;
    const ownerF=document.getElementById("kbOwner")?.value||"";
    const priorityF=document.getElementById("kbPriority")?.value||"";
    const pool=leads.filter(l=>(canSeeReferral()||l.source!=="referral")&&(!ownerF||l.owner===ownerF)&&(!priorityF||(l.priority||0)===Number(priorityF))&&kbPassDate(l)&&passBudget(l,document.getElementById("kbBudget")?.value||""));
    const stages=stage==="all"?STATUSES:[stById(stage)];
    const iso=ts=>ts?new Date(ts).toISOString().slice(0,16).replace("T"," "):"";
    const campOf=id=>campaigns.find(x=>x.id===id);
    const callStats=l=>{const cs=(l.notes||[]).filter(n=>n.kind==="call");return{calls:cs.length,ans:cs.filter(n=>n.outcome==="answered").length};};
    const mkt=l=>{const camp=campOf(l.campaignId);return{
      [H("الاسم","Name")]:l.name||"",
      [H("التليفون","Phone")]:l.phone||"",
      [H("تليفون ثانوي","Phone 2")]:l.phone2||"",
      [H("الإيميل","Email")]:l.email||"",
      [H("رقم مؤكد","Verified")]:l.phoneVerified?(en?"Yes":"نعم"):(en?"No":"لا"),
      [H("المصدر","Source")]:srcById(l.source)?L(srcById(l.source)):"",
      [H("المنصة","Platform")]:l.platform||(camp&&camp.platform)||"",
      [H("اسم الكامبين","Campaign name")]:camp?(camp.name||""):"",
      [H("رقم الكامبين","Campaign ID")]:l.campaignId||"",
      [H("اسم الإعلان","Ad name")]:l.adName||"",
      [H("المجموعة الإعلانية","Ad set")]:l.adsetName||"",
      [H("رقم الليد (Meta)","Meta lead ID")]:l.extId||"",
      [H("تاريخ الاستلام","Received date")]:l.receivedDate||"",
      [H("وقت الاستلام","Received time")]:l.receivedTime||"",
      [H("المرحلة","Stage")]:L(stById(l.status)),
      [H("التقييم","Quality")]:qTags(l).map(k=>qById(k)?L(qById(k)):k).join(" + "),
      [H("مستوى الميزانية","Budget fit")]:bfById(l.budgetFit)?L(bfById(l.budgetFit)):"",
      [H("نوع المشروع","Project type")]:[CATS[l.projectCategory]?L(CATS[l.projectCategory]):"",l.projectSubtype].filter(Boolean).join(" · "),
      [H("المساحة","Area")]:l.area?(l.area+" "+(l.areaUnit||"")):"",
      [H("موقع المشروع","Project location")]:[l.location,l.district].filter(Boolean).join(" / "),
      [H("الكمباوند","Compound")]:l.compound||"",
      [H("الخدمات","Services")]:(l.services||[]).map(svcDisplayByKey).join(", "),
      [H("وظيفة العميل","Client job")]:l.job||"",
      [H("منطقة سكن العميل","Client residence")]:l.residence||"",
      [H("سبب الإلغاء","Cancel reason")]:cancelReasonDisplay(l.cancelReason),
      [H("تاريخ التسجيل","Created")]:iso(l.createdAt).slice(0,10)
    };};
    const fullRow=l=>Object.assign({},mkt(l),{
      [H("احتياجات العميل / Pain Points","Pain points")]:l.painPoints||"",
      [H("سبب الخسارة","Lost reason")]:lostReasonDisplay(l.lostReason),
      [H("عدد المكالمات","Calls")]:callStats(l).calls,
      [H("مكالمات تم الرد عليها","Answered calls")]:callStats(l).ans,[H("المسؤول","Owner")]:l.owner?ownerLabel(l.owner):"",
      [H("الأولوية","Priority")]:l.priority||0,
      [H("القيمة","Value")]:l.value||"",[H("العملة","Currency")]:l.currency||"",
      [H("الأفضلية عندنا","Our edge")]:l.ourPlus||"",[H("لينك Drive","Drive link")]:l.driveLink||"",
      [H("المتابعة القادمة","Next follow-up")]:l.nextFollowUp||"",
      [H("بداية التسعير","Quote start")]:l.quoteStartDate||"",[H("تسليم العرض","Quote submitted")]:l.quoteSubmitDate||"",
      [H("دخول المرحلة","Stage since")]:iso(l.stageChangedAt),[H("آخر تعديل","Updated")]:iso(l.updatedAt),
      ID:l.id});
    const rowFn=full?fullRow:mkt;
    const wb=XLSX.utils.book_new(),used=new Set();
    let total=0;const picked=[];
    stages.forEach(st=>{
      const items=pool.filter(l=>normStatus(l.status)===st.k).sort((a,b)=>(b.priority||0)-(a.priority||0)||(b.updatedAt||0)-(a.updatedAt||0));
      if(!items.length)return;
      total+=items.length;picked.push(...items);
      const rows=items.map(rowFn);
      const ws=XLSX.utils.json_to_sheet(rows);
      ws["!cols"]=Object.keys(rows[0]).map(k=>({wch:Math.max(12,Math.min(30,String(k).length+8))}));
      XLSX.utils.book_append_sheet(wb,ws,kbSheetName(L(st),used));
    });
    if(!total){toast(t("kbDlEmpty"));return;}
    if(full){
      const logRows=[],jobRows=[];
      picked.forEach(l=>{
        (l.notes||[]).slice().sort((a,b)=>(a.ts||0)-(b.ts||0)).forEach(n=>logRows.push({
          [H("العميل","Client")]:l.name||"",[H("التليفون","Phone")]:l.phone||"",[H("المرحلة","Stage")]:L(stById(l.status)),
          [H("التاريخ","Date")]:iso(n.ts),[H("النوع","Type")]:n.kind||"",[H("نتيجة المكالمة","Call outcome")]:n.outcome||"",[H("النص","Text")]:n.text||"",[H("بواسطة","By")]:n.by||n.user||""}));
        (l.jobs||[]).forEach(j=>jobRows.push({
          [H("العميل","Client")]:l.name||"",[H("المرحلة","Stage")]:L(stById(l.status)),[H("العنوان","Title")]:j.title||"",
          [H("القيمة","Value")]:j.value||"",[H("العملة","Currency")]:j.currency||"",[H("الحالة","Status")]:j.status||"approved",
          [H("الاحتمالية %","Probability %")]:j.probability!=null?j.probability:"",[H("التاريخ","Date")]:j.date||""}));
      });
      if(logRows.length){const w=XLSX.utils.json_to_sheet(logRows);w["!cols"]=[24,16,14,16,10,14,60,14].map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,w,kbSheetName(H("سجل المكالمات والملاحظات","Call log & notes"),used));}
      if(jobRows.length){const w=XLSX.utils.json_to_sheet(jobRows);w["!cols"]=[24,14,26,14,8,10,12,12].map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,w,kbSheetName("Jobs",used));}
    }
    if(en===false&&wb.Workbook===undefined)wb.Workbook={Views:[{RTL:true}]};
    const nm=stage==="all"?(en?"all-stages":"كل-المراحل"):L(stById(stage)).replace(/[^\w؀-ۿ]+/g,"-");
    XLSX.writeFile(wb,`plinth-pipeline-${nm}-${todayStr()}${full?"":"-marketing"}.xlsx`);
    logAudit("تحميل Pipeline","","",(stage==="all"?"all":stage)+" · "+total+" leads · "+(full?"full":"marketing"));
    toast(t("kbDlDone")+" ("+total+")");
  };
  $("#printBtn").onclick=()=>window.print();
  $("#backupBtn").onclick=backup;
  $("#restoreBtn").onclick=()=>{if(!canBackup()){toast("الاسترجاع للـ Admin بس");return;}$("#restoreInput").click();};
  $("#restoreInput").onchange=e=>{if(!canBackup()){toast("الاسترجاع للـ Admin بس");return;}if(e.target.files[0]){restore(e.target.files[0]);e.target.value="";}};
  // sales/marketing can only import via Excel (import button already visible via writeOnly)  // report date range controls
  $("#rptApply").onclick=()=>{rptFrom=$("#rptFrom").value||null;rptTo=$("#rptTo").value||null;rptOwnerF=$("#rptOwner").value||"";rptSourceF=$("#rptSource").value||"";renderReport();};
  $("#rptClear").onclick=()=>{rptFrom=null;rptTo=null;rptOwnerF="";rptSourceF="";$("#rptFrom").value="";$("#rptTo").value="";$("#rptMonth").value="";$("#rptOwner").value="";$("#rptSource").value="";renderReport();};
  $("#rptMonth").onchange=function(){const v=this.value;if(!v){rptFrom=null;rptTo=null;}else{rptFrom=v+"-01";const[y,m]=v.split("-").map(Number);rptTo=new Date(y,m,0).toISOString().slice(0,10);}renderReport();};
  $("#rptCustomizeBtn").onclick=()=>{
    const panel=$("#rptCustomizePanel");
    panel.style.display=panel.style.display==="none"?"block":"none";
    if(panel.style.display==="block")renderWidgetPicker();
  };
  function renderWidgetPicker(){
    const wrap=$("#rptWidgetPicker"); if(!wrap)return;
    wrap.innerHTML=RPT_WIDGETS.map(k=>{
      const on=rptActiveWidgets.has(k);
      return `<label class="rpt-widget-chk ${on?"":"off"}"><input type="checkbox" data-w="${k}" ${on?"checked":""}> ${t(RPT_WIDGET_LABELS[k])}</label>`;
    }).join("");
    wrap.querySelectorAll("input[data-w]").forEach(cb=>cb.onchange=()=>{
      const k=cb.dataset.w;
      if(cb.checked)rptActiveWidgets.add(k); else rptActiveWidgets.delete(k);
      cb.closest("label").classList.toggle("off",!cb.checked);
      renderReport();
    });
    // إظهار خانة حفظ Template للـ Admin+ بس
    const saveWrap=$("#rptSaveTemplateWrap");
    if(saveWrap)saveWrap.style.display=isAdmin()?"flex":"none";
  }
  $("#rptTemplateSaveBtn")&&($("#rptTemplateSaveBtn").onclick=async()=>{
    if(!isAdmin())return;
    const name=$("#rptTemplateName").value.trim();
    if(!name){toast(isEn()?"Enter a template name":"اكتب اسم الـ Template");return;}
    try{
      const id=uid();
      await db.collection("reportTemplates").doc(id).set({
        id,name,widgets:[...rptActiveWidgets],ownerFilter:rptOwnerF,sourceFilter:rptSourceF,
        createdBy:currentUserName||"—",createdAt:Date.now()
      });
      $("#rptTemplateName").value="";
      toast(t("templateSaved"));
      loadReportTemplates();
    }catch(e){toast(isEn()?"Couldn't save template":"تعذّر حفظ الـ Template");}
  });
  $("#rptTemplateApplyBtn")&&($("#rptTemplateApplyBtn").onclick=()=>{
    const id=$("#rptTemplateSelect").value;
    if(!id){ // "الكل" (بدون template) — رجّع كل القطع
      rptActiveWidgets=new Set(RPT_WIDGETS); rptCurrentTemplateId="";
      renderWidgetPicker(); renderReport(); return;
    }
    const tpl=rptTemplates.find(x=>x.id===id);
    if(!tpl)return;
    rptActiveWidgets=new Set(tpl.widgets||RPT_WIDGETS);
    rptOwnerF=tpl.ownerFilter||""; rptSourceF=tpl.sourceFilter||"";
    $("#rptOwner").value=rptOwnerF; $("#rptSource").value=rptSourceF;
    rptCurrentTemplateId=id;
    renderWidgetPicker(); renderReport();
  });
  async function loadReportTemplates(){
    try{
      const snap=await db.collection("reportTemplates").get();
      rptTemplates=snap.docs.map(d=>d.data());
      const sel=$("#rptTemplateSelect");
      if(sel)sel.innerHTML=`<option value="">${t("allWidgetsTemplate")}</option>`+rptTemplates.map(tp=>`<option value="${esc(tp.id)}">${esc(tp.name)}</option>`).join("");
    }catch(e){/* صامت — Templates ميزة إضافية */}
  }
  // merge overlay close
  $$('[data-close-merge]').forEach(b=>b.onclick=()=>$("#mergeOverlay").classList.remove("show"));
  $("#resetBtn").onclick=async function(){if(!leads.length){toast("مفيش بيانات");return;}if(!confirm("مسح كل العملاء نهائيًا من السحابة؟"))return;
    let batch=db.batch(),n=0;leads.forEach(l=>{batch.delete(db.collection("leads").doc(l.id));n++;if(n%450===0){batch.commit();batch=db.batch();}});
    try{await batch.commit();toast("تم المسح");}catch(e){toast("تعذّر المسح");}};
