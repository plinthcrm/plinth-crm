  /* ===== لوحة الإدارة — الإعدادات (المرحلة 2) · Super Admin بس =====
     بتعدّل مستندات settings/list_<name> (نفس اللي الكود بيدمجها فوق الافتراضي من المرحلة 1).
     قواعد: مفيش حذف أبداً (توقيف بس) · مفتاح العنصر (k) ثابت بعد الإنشاء · كل حفظ بيتسجل في سجل التعديلات. */
  const STX=(a,e)=>isEn()?e:a;
  const ST_META_EV=["Lead","QualifiedLead","Opportunity","Converted","Disqualified"];
  const ST_LISTS={
    stages:{ar:"المراحل",en:"Stages",fields:["t","e","c","sla","prob","ev"],reorder:false,off:false,add:"key"},
    quality:{ar:"الجودة",en:"Quality",fields:["t","e","c","ev"],reorder:true,off:true,add:"key"},
    sources:{ar:"المصادر",en:"Sources",fields:["t","e","i"],reorder:true,off:true,add:"key"},
    services:{ar:"الخدمات",en:"Services",fields:["e"],reorder:true,off:true,add:"label"},
    lossReasons:{ar:"أسباب الخسارة",en:"Loss reasons",fields:["e"],reorder:true,off:true,add:"label"},
    budgetFit:{ar:"ملاءمة الميزانية",en:"Budget fit",fields:["t","e","c"],reorder:true,off:true,add:"key"},
    templates:{ar:"رسائل واتساب",en:"WhatsApp templates",fields:["t","e"],reorder:false,off:false,add:"none",area:true},
  };
  const ARW=()=>isEn()?" → ":" ← ";
  let stTab="stages", stDraft=null, stDirty=false, stPermDraft=null;
  const stClone=o=>JSON.parse(JSON.stringify(o));
  // الربط الفعلي بحدث ميتا (بنفس منطق الإرسال): قيمة محفوظة، وإلا الافتراضي
  function stEffEv(name,it){
    if(it.ev!==undefined)return it.ev;
    return name==="stages"?(CAPI_MAP[it.k]||""):(QUALITY_EV[it.k]||"");
  }
  function stLoad(name){
    const src=stClone(CFG_LISTS[name]());
    if(name==="stages"||name==="quality")src.forEach(it=>{it.ev=stEffEv(name,it);});
    stDraft={name,items:src,orig:stClone(src)};stDirty=false;
  }
  function stValidate(name,items){
    const L=ST_LISTS[name],seen=new Set();
    for(const it of items){
      if(!it.k)return STX("عنصر من غير مفتاح","Item without key");
      if(L.area){
        for(const f of ["t","e"]){
          const txt=String(it[f]||"").trim();
          if(!txt)return STX("نص الرسالة مطلوب (عربي وإنجليزي): ","Message text is required (AR and EN): ")+(it.n||it.k);
          const bad=(txt.match(/\{[^}]*\}/g)||[]).map(x=>x.slice(1,-1)).filter(x=>!TPL_VARS.includes(x));
          if(bad.length)return STX("متغير غير معروف {","Unknown variable {")+bad[0]+"} — "+STX("المتاح: ","allowed: ")+TPL_VARS.map(v=>"{"+v+"}").join(" ");
        }
        seen.add(it.k);continue;
      }
      if(seen.has(it.k))return STX("مفتاح مكرر: ","Duplicate key: ")+it.k;seen.add(it.k);
      if(L.fields.includes("t")&&!String(it.t||"").trim())return STX("الاسم بالعربي مطلوب","Arabic name is required");
      if(L.fields.includes("e")&&!String(it.e||"").trim())return STX("الاسم بالإنجليزي مطلوب: ","English name is required: ")+(it.t||it.k);
      if(L.fields.includes("c")&&!/^#[0-9a-fA-F]{6}$/.test(it.c||""))return STX("لون غير صالح: ","Invalid colour: ")+(it.t||it.k);
      if(name==="stages"){
        const sla=Number(it.sla),pr=Number(it.prob);
        if(!(sla>=0&&sla<=365))return STX("SLA لازم يكون من 0 لـ 365 يوم: ","SLA must be 0–365 days: ")+it.t;
        if(!(pr>=0&&pr<=100))return STX("الاحتمال لازم يكون من 0 لـ 100: ","Probability must be 0–100: ")+it.t;
      }
      if(L.fields.includes("ev")&&it.ev!==""&&!ST_META_EV.includes(it.ev))return STX("حدث ميتا غير صالح","Invalid Meta event");
    }
    return "";
  }
  function stDiff(name,a,b){
    const out=[],am=new Map(a.map(x=>[x.k,x]));
    b.forEach((x,i)=>{
      const o=am.get(x.k);
      if(!o){out.push("＋ "+(x.t||x.e||x.k));return;}
      const ch=[];Object.keys(x).forEach(f=>{if(JSON.stringify(x[f])!==JSON.stringify(o[f]))ch.push(f+": "+String(o[f]===undefined?"∅":o[f]).slice(0,40)+" → "+String(x[f]).slice(0,40));});
      if(ch.length)out.push((x.t||x.e||x.k)+" ("+ch.join("، ")+")");
    });
    if(a.map(x=>x.k).join("|")!==b.filter(x=>am.has(x.k)).map(x=>x.k).join("|"))out.push(STX("تغيير ترتيب","reorder"));
    return out;
  }
  window.stSave=async function(){
    if(actualRole!=="super_admin"||!stDraft)return;
    const {name,items,orig}=stDraft;
    const err=stValidate(name,items);if(err){toast("⚠ "+err);return;}
    const ch=stDiff(name,orig,items);if(!ch.length){toast(STX("مفيش تغييرات","No changes"));return;}
    if(ch.some(c=>/\bev:/.test(c))&&!confirm(STX("تغيير حدث ميتا هيغيّر اللي بيتبعت لميتا للعملاء من هنا ورايح. تكمّل؟","Changing a Meta event changes what is sent to Meta from now on. Continue?")))return;
    try{
      await db.collection("settings").doc("list_"+name).set({items:items,schemaVersion:2,updatedAt:Date.now(),by:currentUserName||""});
      cfgMerge(CFG_LISTS[name](),items);
      logAudit("settings:"+name,"","",ch.join(" ؛ ").slice(0,900));
      toast("✓ "+STX("اتحفظ","Saved"));stLoad(name);renderAll();renderSettingsPanel();
    }catch(e){toast(STX("تعذّر الحفظ — ","Save failed — ")+errAr(e));}
  };
  window.stReset=function(){stLoad(stTab);renderSettingsPanel();};
  window.stSet=function(i,f,v){
    const it=stDraft.items[i];if(!it)return;
    it[f]=(f==="sla"||f==="prob")?(v===""?"":Number(v)):v;stDirty=true;
    const b=document.getElementById("stSaveBtn");if(b)b.disabled=false;
  };
  window.stMove=function(i,d){const a=stDraft.items,j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];stDirty=true;renderSettingsPanel();};
  window.stTplReset=function(i){
    const it=stDraft.items[i],d=TEMPLATES_DEF.find(x=>x.k===it.k);if(!d)return;
    it.t=d.t;it.e=d.e;stDirty=true;renderSettingsPanel();
  };
  window.stAdd=function(){
    const L=ST_LISTS[stTab];let it;
    if(L.add==="label"){
      const v=(document.getElementById("stNewLabel").value||"").trim();if(!v){toast(STX("اكتب الاسم الأول","Enter a name first"));return;}
      if(stDraft.items.some(x=>x.k===v)){toast(STX("موجود بالفعل","Already exists"));return;}
      it={k:v,e:""};
    }else{
      it={k:"c_"+Date.now().toString(36),t:"",e:""};
      if(L.fields.includes("c"))it.c="#888888";
      if(L.fields.includes("i"))it.i="•";
      if(stTab==="stages"){it.sla=3;it.prob=10;}
      if(L.fields.includes("ev"))it.ev="";
    }
    stDraft.items.push(it);stDirty=true;renderSettingsPanel();
  };
  window.stTabGo=function(n){
    if(stDirty&&!confirm(STX("فيه تعديلات ما اتحفظتش. تتجاهلها؟","Unsaved changes. Discard them?")))return;
    stTab=n;if(n.charAt(0)!=="_")stLoad(n);else{stDraft=null;stDirty=false;if(n==="_perm")stPermDraft=stClone(permSanitize(PERMS));}renderSettingsPanel();
  };
  window.stPermSet=function(tab,role,on){
    if(!stPermDraft)return;
    stPermDraft.tabs[tab]=stPermDraft.tabs[tab]||{};
    if(on)delete stPermDraft.tabs[tab][role];else stPermDraft.tabs[tab][role]=false;
    stDirty=true;
  };
  window.stPermRevert=function(){stPermDraft=null;stDirty=false;renderSettingsPanel();};
  window.stPermSave=async function(){
    if(actualRole!=="super_admin"||!stPermDraft)return;
    const clean=permSanitize(stPermDraft);
    const before=permSanitize(PERMS);
    if(JSON.stringify(clean)===JSON.stringify(before)){toast(STX("مفيش تغييرات","No changes"));return;}
    try{
      await db.collection("settings").doc("permissions").set({tabs:clean.tabs,schemaVersion:1,updatedAt:Date.now(),by:currentUserName||""});
      const desc=[];PERM_TABS.forEach(t=>PERM_ROLES.forEach(r=>{const was=(before.tabs[t]||{})[r]===false?"hidden":"shown",now=(clean.tabs[t]||{})[r]===false?"hidden":"shown";if(was!==now)desc.push(t+"/"+r+": "+was+" → "+now);}));
      PERMS=clean;stDirty=false;
      logAudit("settings:permissions","","",desc.join(" ؛ "));
      try{applyRoleUI();}catch(_){}
      toast("✓ "+STX("اتحفظ","Saved"));renderSettingsPanel();
    }catch(e){toast(STX("تعذّر الحفظ — ","Save failed — ")+errAr(e));}
  };
  window.stHealth=async function(){
    const el=document.getElementById("stHealthOut");if(!el)return;el.textContent="…";
    // /health على الـ Worker من غير CORS، فبنستخدم no-cors: النجاح = الـ Worker بيرد (مش بنقدر نقرا المحتوى)
    try{await fetch(WORKER_URL+"/health",{mode:"no-cors",cache:"no-store"});el.textContent="✓ "+STX("الـ Worker شغال ومتاح","Worker is reachable");}
    catch(e){el.textContent="✗ "+STX("مفيش اتصال بالـ Worker","Cannot reach Worker");}
  };
  function stRow(name,it,i,n){
    const L=ST_LISTS[name],f=L.fields;
    if(L.area){
      const ta=(fld,ph,dir)=>`<textarea rows="3" dir="${dir}" placeholder="${ph}" oninput="stSet(${i},'${fld}',this.value)" style="width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface2);color:var(--ink);font-family:inherit;line-height:1.6;resize:vertical">${esc(it[fld]||"")}</textarea>`;
      return `<div style="padding:12px 0;border-bottom:1px solid var(--line)">
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><b>${esc(it.n||it.k)}</b><code style="font-size:11px;color:var(--ink-soft)">${esc(it.k)}</code><span style="flex:1"></span><button class="btn btn-sm" onclick="stTplReset(${i})">${STX("رجوع للنص الافتراضي","Restore default")}</button></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px">${ta("t",STX("النص بالعربي","Arabic text"),"rtl")}${ta("e","English text","ltr")}</div></div>`;
    }
    const inp=(fld,type,w,extra)=>`<input type="${type}" value="${esc(it[fld]==null?"":it[fld])}" ${extra||""} style="width:${w};padding:7px 9px;border:1px solid var(--line);border-radius:9px;background:var(--surface2);color:var(--ink);font-family:inherit" oninput="stSet(${i},'${fld}',this.value)">`;
    const evSel=f.includes("ev")?`<select class="filter" style="padding:7px 8px;font-size:12.5px" onchange="stSet(${i},'ev',this.value)"><option value="" ${it.ev===""?"selected":""}>${STX("— بدون إرسال —","— none —")}</option>${ST_META_EV.map(x=>`<option ${it.ev===x?"selected":""}>${x}</option>`).join("")}</select>`:"";
    return `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);${it.off?"opacity:.5":""}">
      ${L.reorder?`<span style="display:flex;flex-direction:column;gap:2px"><button class="btn btn-sm" ${i===0?"disabled":""} onclick="stMove(${i},-1)">▲</button><button class="btn btn-sm" ${i===n-1?"disabled":""} onclick="stMove(${i},1)">▼</button></span>`:""}
      ${L.add==="label"?`<b style="min-width:150px">${esc(it.k)}</b>`:`<code style="font-size:11px;color:var(--ink-soft);min-width:70px" title="${STX("المفتاح ثابت","Key is fixed")}">${esc(it.k)}</code>`}
      ${f.includes("t")?inp("t","text","170px",`placeholder="${STX("بالعربي","Arabic")}"`):""}
      ${f.includes("e")?inp("e","text","170px",`placeholder="English"`):""}
      ${f.includes("i")?inp("i","text","54px"):""}
      ${f.includes("c")?`<input type="color" value="${esc(it.c||"#888888")}" oninput="stSet(${i},'c',this.value)" style="width:38px;height:32px;border:none;background:none;padding:0">`:""}
      ${f.includes("sla")?`<label style="font-size:12px">SLA ${inp("sla","number","64px",'min="0" max="365"')}</label><label style="font-size:12px">% ${inp("prob","number","64px",'min="0" max="100"')}</label>`:""}
      ${evSel}
      ${L.off?`<label style="font-size:12px;display:flex;gap:4px;align-items:center"><input type="checkbox" ${it.off?"checked":""} onchange="stSet(${i},'off',this.checked);renderSettingsPanel()"> ${STX("موقوف","Inactive")}</label>`:""}
    </div>`;
  }
  function renderSettingsPanel(){
    const box=document.getElementById("settingsBody");if(!box)return;
    if(actualRole!=="super_admin"){box.innerHTML=`<div class="card"><div class="card-b">${STX("للـ Super Admin بس","Super Admin only")}</div></div>`;return;}
    if(stTab.charAt(0)!=="_"&&(!stDraft||stDraft.name!==stTab))stLoad(stTab);
    const pills=Object.keys(ST_LISTS).map(n=>`<button class="pill ${n===stTab?"on":""}" onclick="stTabGo('${n}')">${STX(ST_LISTS[n].ar,ST_LISTS[n].en)}</button>`).join("")
      +`<button class="pill ${stTab==="_perm"?"on":""}" onclick="stTabGo('_perm')">${STX("الصلاحيات","Permissions")}</button>`
      +`<button class="pill ${stTab==="_sys"?"on":""}" onclick="stTabGo('_sys')">${STX("التكاملات والنظام","Integrations & system")}</button>`;
    let body="";
    if(stTab==="_perm"){
      if(!stPermDraft)stPermDraft=stClone(permSanitize(PERMS));
      const tn={pipeline:"Pipeline",report:STX("التقرير","Report")},rn={sales:"Sales",marketing:"Marketing",viewer:"Viewer"};
      const cell=(t,r)=>`<td style="text-align:center;padding:8px 14px"><input type="checkbox" ${(stPermDraft.tabs[t]||{})[r]===false?"":"checked"} onchange="stPermSet('${t}','${r}',this.checked)"></td>`;
      body=`<div class="card"><div class="card-b" style="padding-top:8px">
        <div style="font-size:12.5px;color:var(--ink-soft);margin-bottom:10px;line-height:1.8">${STX("بتتحكم في ظهور التابات لكل دور. دي طبقة عرض بس: قواعد Firestore ومنطق الصلاحيات (مين يعدّل، مين يشوف القيمة والإحالات) مبيتغيّروش. لوحة المتابعة والعملاء دايمًا ظاهرين، والأدمن والـ Super Admin بيشوفوا كل حاجة. جرّب النتيجة من \"عرض كـ\" فوق.","Controls which tabs each role sees. A view layer only: Firestore rules and the permission logic (who edits, who sees values and referrals) don't change. Dashboard and Leads always stay visible; Admin and Super Admin always see everything. Preview via \"View as\" at the top.")}</div>
        <table style="border-collapse:collapse"><thead><tr><th></th>${PERM_ROLES.map(r=>`<th style="padding:8px 14px">${rn[r]}</th>`).join("")}</tr></thead>
        <tbody>${PERM_TABS.map(t=>`<tr style="border-top:1px solid var(--line)"><td style="padding:8px 14px"><b>${tn[t]}</b></td>${PERM_ROLES.map(r=>cell(t,r)).join("")}</tr>`).join("")}</tbody></table>
        <div style="display:flex;gap:8px;margin-top:12px"><span style="flex:1"></span><button class="btn btn-sm" onclick="stPermRevert()">${STX("تراجع","Revert")}</button><button class="btn btn-primary btn-sm" onclick="stPermSave()">${STX("حفظ","Save")}</button></div></div></div>`;
    }else if(stTab==="_sys"){
      body=`<div class="card"><div class="card-h">${STX("ربط ميتا (CAPI)","Meta link (CAPI)")}</div><div class="card-b" style="padding-top:8px;line-height:1.9">
        <div>Worker: <code>${esc(WORKER_URL)}</code> <button class="btn btn-sm" onclick="stHealth()">${STX("فحص","Check")}</button> <span id="stHealthOut"></span></div>
        <div>${STX("البيئة","Environment")}: <b>${esc(ENV)}</b> ${ENV!=="production"?"· "+STX("الإرسال لميتا متوقف في التجربة","Meta sending is off in staging"):""}</div>
        <div style="margin-top:8px"><b>${STX("المراحل ← الحدث","Stages → event")}</b>: ${STATUSES.map(s=>esc(STX(s.t||s.k,s.e||s.k))+ARW()+(stEffEv("stages",s)||"—")).join(" · ")}</div>
        <div style="margin-top:6px"><b>${STX("الجودة ← الحدث","Quality → event")}</b>: ${QUALITY.map(s=>esc(STX(s.t||s.k,s.e||s.k))+ARW()+(stEffEv("quality",s)||"—")).join(" · ")}</div>
</div></div>`;
    }else{
      const L0=ST_LISTS[stTab],items=stDraft.items;
      const note=stTab==="templates"?STX("المتغيرات المتاحة: {name} الاسم الأول · {about} بيتحوّل لـ \"بخصوص <نوع المشروع>\" (أو بيختفي لو مفيش) · {rel} زيه بس بصياغة تانية في التعريف الإنجليزي · {project} نوع المشروع لوحده. لو سبت نص فاضي مش هيتحفظ.","Variables: {name} first name · {about} becomes \"about your <project>\" (or disappears) · {rel} same, worded for the English intro · {project} project type alone. Empty text can't be saved."):stTab==="stages"?STX("ترتيب المراحل ثابت (بيتحكم فيه منطق التسلسل). تقدر تغيّر الاسم واللون والـ SLA والاحتمال وحدث ميتا. المراحل مبتتوقفش.","Stage order is fixed. You can change names, colours, SLA, probability and Meta event. Stages cannot be deactivated."):
        L0.add==="label"?STX("الاسم العربي هو القيمة المخزّنة في العملاء ومينفعش يتغيّر. تقدر تضيف عناصر جديدة أو توقف القديمة.","The Arabic label is the stored value and can't be changed. You can add or deactivate items."):
        STX("أي عنصر مش محتاجه وقّفه (بيفضل ظاهر في البيانات القديمة).","Deactivate what you don't need; it stays visible on old data.");
      body=`<div class="card"><div class="card-b" style="padding-top:8px"><div style="font-size:12.5px;color:var(--ink-soft);margin-bottom:6px">${note}</div>
        ${items.map((it,i)=>stRow(stTab,it,i,items.length)).join("")}
        <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
          ${L0.add==="label"?`<input id="stNewLabel" placeholder="${STX("الاسم بالعربي (هيتخزن كقيمة ثابتة)","Arabic label (stored as a fixed value)")}" style="padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface2);color:var(--ink);min-width:240px">`:""}
          ${L0.add==="none"?"":`<button class="btn btn-sm" onclick="stAdd()">＋ ${STX("إضافة","Add")}</button>`}
          <span style="flex:1"></span>
          <button class="btn btn-sm" onclick="stReset()">${STX("تراجع","Revert")}</button>
          <button class="btn btn-primary btn-sm" id="stSaveBtn" onclick="stSave()">${STX("حفظ","Save")}</button></div></div></div>`;
    }
    box.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">${pills}</div>${body}`;
  }
  window.renderSettingsPanel=renderSettingsPanel;
