  /* ===== سجل الأحداث الموحّد (المرحلة 1) =====
     كتابة مزدوجة: الحقول القديمة (stageHistory / notes) تفضل هي المرجع، وكل تغيير بيتسجل كمان
     كحدث في مجموعة events. الأحداث للإضافة فقط (قواعد الأمان بتمنع التعديل والمسح). */
  const ENV=window.__ENV||"production";
  const EV_FIELDS=["owner","nextFollowUp","projectSubtype","projectCategory","area","location","district","compound","budgetFit","phone","phone2","email","name","source","campaignId","cancelReason","priority"];
  let evShadow={}; // leadId -> لقطة خفيفة لآخر حالة معروفة (من السيرفر أو من آخر حفظ)
  const evStr=v=>{const s=(v===undefined||v===null)?"":String(v);return s.length>300?s.slice(0,300)+"…":s;};
  function evSnap(l){
    const f={};EV_FIELDS.forEach(k=>{f[k]=evStr(l[k]);});
    return {status:l.status||"new",stageChangedAt:l.stageChangedAt||0,
      q:(qTags(l)||[]).slice().sort().join(","),value:Number(l.value||0),currency:l.currency||"",
      f:f,notes:(l.notes||[]).map(n=>n.id)};
  }
  function evNoteType(n){return n.kind==="call"?"call":(n.kind==="message"?"message":"note");}
  // الفرق بين لقطة قديمة والحالة الحالية → قائمة أحداث {type,data}
  function evDiff(l,s){
    const out=[];
    if(!s){out.push({type:"created",data:{status:l.status||"new",source:l.source||""}});return out;}
    if((l.status||"new")!==s.status){
      out.push({type:"stage",data:{from:s.status,to:l.status||"new",daysInPrev:s.stageChangedAt?Math.round((Date.now()-s.stageChangedAt)/864e5*10)/10:null}});
    }
    const q=(qTags(l)||[]).slice().sort().join(",");
    if(q!==s.q)out.push({type:"quality",data:{from:s.q?s.q.split(","):[],to:q?q.split(","):[]}});
    const v=Number(l.value||0);
    if(v!==s.value||(l.currency||"")!==s.currency)out.push({type:"field",data:{field:"value",from:s.value+" "+s.currency,to:v+" "+(l.currency||"")}});
    EV_FIELDS.forEach(k=>{
      const nv=evStr(l[k]);
      if(nv!==s.f[k])out.push({type:k==="owner"?"assign":"field",data:{field:k,from:s.f[k],to:nv}});
    });
    const seen=new Set(s.notes);
    (l.notes||[]).forEach(n=>{if(!seen.has(n.id))out.push({type:evNoteType(n),data:{noteId:n.id,kind:n.kind||"note",outcome:n.outcome||"",text:n.kind==="voice"?"":evStr(n.text)}});});
    return out;
  }
  function evByUser(){return {uid:(currentUser&&currentUser.uid)||null,name:currentUserName||"—",role:actualRole||currentRole||"—"};}
  async function evWrite(list,via,opts){
    if(!list||!list.length||!db)return false;
    try{
      const by=(opts&&opts.by)||evByUser();
      for(let i=0;i<list.length;i+=400){
        const b=db.batch();
        list.slice(i,i+400).forEach(e=>{
          const ref=e.id?db.collection("events").doc(e.id):db.collection("events").doc();
          const doc=JSON.parse(JSON.stringify({leadId:e.leadId,leadName:evStr(e.leadName),type:e.type,data:e.data||{},by:e.by||by,via:via||"ui",clientTs:e.ts||Date.now()},(k,v)=>v===undefined?null:v));
          doc.ts=(opts&&opts.keepTs)?(e.ts||Date.now()):firebase.firestore.FieldValue.serverTimestamp();
          b.set(ref,doc);
        });
        await b.commit();
      }
      return true;
    }catch(e){try{console.warn("events write failed",e);}catch(_){}return false;}
  }
  // نداءها putLead بعد كل حفظ ناجح، وبتغطي كل مسارات التعديل (مرحلة، جودة، قيمة، ملاحظات، مسؤول…)
  function evAfterSave(l){
    try{
      const list=evDiff(l,evShadow[l.id]).map(e=>({leadId:l.id,leadName:l.name,type:e.type,data:e.data}));
      evShadow[l.id]=evSnap(l);
      if(list.length)evWrite(list,"ui");
    }catch(e){try{console.warn("evAfterSave",e);}catch(_){}}
  }
  // ترحيل: أحداث من stageHistory والملاحظات القديمة (بالأوقات الأصلية)
  function buildMigrationEvents(l){
    const out=[],nm=l.name||"";
    out.push({id:"mig_"+l.id+"_c",leadId:l.id,leadName:nm,type:"created",ts:l.createdAt||l.updatedAt||0,by:{uid:null,name:"—",role:"—"},data:{status:"(migrated)",source:l.source||""}});
    (l.stageHistory||[]).forEach((h,i)=>{
      out.push({id:"mig_"+l.id+"_s"+i+"_"+(h.ts||0),leadId:l.id,leadName:nm,type:"stage",ts:h.ts||0,by:{uid:h.uid||null,name:h.by||"—",role:"—"},data:{from:h.from||null,to:h.to,forced:!!h.forced}});
    });
    (l.notes||[]).forEach(n=>{
      out.push({id:"mig_"+l.id+"_n_"+n.id,leadId:l.id,leadName:nm,type:evNoteType(n),ts:n.ts||0,by:{uid:null,name:n.by||n.user||"—",role:"—"},data:{noteId:n.id,kind:n.kind||"note",outcome:n.outcome||"",text:n.kind==="voice"?"":evStr(n.text)}});
    });
    return out;
  }
  // تشغيل يدوي من الكونسول (Super Admin بس): __crmMigrateEvents({dryRun:true})
  window.__crmMigrateEvents=async function(opts){
    opts=opts||{};const dry=opts.dryRun!==false;
    if(actualRole!=="super_admin")return "Super Admin only";
    const all=[];leads.forEach(l=>buildMigrationEvents(l).forEach(e=>all.push(e)));
    const have=new Set();
    (await db.collection("events").where("via","==","migration").get()).forEach(d=>have.add(d.id));
    const todo=all.filter(e=>!have.has(e.id));
    if(dry)return {dryRun:true,leads:leads.length,events:all.length,alreadyMigrated:all.length-todo.length,toWrite:todo.length};
    if(opts.confirmBackup!==true)return "خد Backup الأول ثم شغّل بـ {dryRun:false,confirmBackup:true}";
    const ok=await evWrite(todo,"migration",{keepTs:true});
    return {written:ok?todo.length:0,ok};
  };
