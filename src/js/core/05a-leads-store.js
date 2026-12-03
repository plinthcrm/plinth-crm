  async function putLead(l){
    l.updatedAt=Date.now();
    const i=leads.findIndex(x=>x.id===l.id);
    // نستخدم نسخة نظيفة من قبل التعديل لو متوفرة (زي الفورم اللي بيعمل Object.assign في مكانه)، وإلا نعتمد على الحالة الحالية في المصفوفة
    const prev=l.__prevSnapshot||(i>=0?leads[i]:null);
    delete l.__prevSnapshot;
    // ترحيل تلقائي: عميل مكسوب وعنده قيمة تقديرية بس مفيش Jobs مسجّلة → نعمل Job أول تلقائي بنفس القيمة
    if(l.status==="won"&&l.value&&Number(l.value)>0&&!jobsOf(l).length){
      l.jobs=[{id:uid(),title:t("originalWonValue"),value:Number(l.value),currency:l.currency||"EGP",date:l.updatedAt?new Date(l.updatedAt).toISOString().slice(0,10):todayStr(),addedBy:t("autoMigrated"),ts:Date.now(),auto:true}];
    }
    if(i>=0)leads[i]=l; else leads.unshift(l);
    try{
      await db.collection("leads").doc(l.id).set(JSON.parse(JSON.stringify(l)));
      // تسجيل تفصيلي لو القيمة المالية اتغيّرت — مهم لمراجعة أي تعديل على عقود بملايين الجنيهات
      if(prev&&canSeeValue()&&(Number(prev.value||0)!==Number(l.value||0)||prev.currency!==l.currency)){
        const oldTxt=(prev.value?fmt(prev.value):"0")+" "+(prev.currency||"EGP");
        const newTxt=(l.value?fmt(l.value):"0")+" "+(l.currency||"EGP");
        logAudit(t("auditValueChange"),l.id,l.name,oldTxt+" ← "+newTxt);
      }
      logAudit(i>=0?t("auditEditData"):t("auditNewLead"), l.id, l.name, t("auditStatusLbl")+": "+L(stById(l.status)));
      evAfterSave(l);
      capiMaybe(l);
    }catch(e){toast((isEn()?"Cloud save failed — ":"تعذّر الحفظ على السحابة — ")+errAr(e));}
  }
  async function removeLead(id){
    const l=leads.find(x=>x.id===id);
    if(l)(l.notes||[]).forEach(n=>{if(n.kind==="voice")delVoice(n.id);});
    leads=leads.filter(x=>x.id!==id);
    try{ await db.collection("leads").doc(id).delete(); logAudit(t("auditDeleteLead"),id,l?.name||""); delete evShadow[id]; evWrite([{leadId:id,leadName:l?.name||"",type:"deleted",data:{}}],"ui"); }
    catch(e){toast("تعذّر الحذف");}
  }

  async function putCampaign(c){campaigns.push(c);try{await db.collection("campaigns").doc(String(c.id)).set(c);}catch(e){}}
  async function saveVoice(id,b64){if(b64.length>900000){toast("التسجيل كبير للسحابة — سجّل أقصر");return false;}
    try{await db.collection("voices").doc(id).set({data:b64});return true;}catch(e){toast("تعذّر حفظ الصوت");return false;}}
  async function getVoice(id){try{const d=await db.collection("voices").doc(id).get();return d.exists?d.data().data:null;}catch(e){return null;}}
  async function delVoice(id){try{await db.collection("voices").doc(id).delete();}catch(e){}}

  function backup(){
    const data=JSON.stringify({app:"plinth-leads",v:2,exportedAt:new Date().toISOString(),leads,campaigns});
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));
    a.download="plinth-leads-backup-"+todayStr()+".json";a.click();toast("تم تنزيل النسخة الاحتياطية");
  }