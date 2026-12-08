  /* ===== Meta Lead Ads integration (v47) ===== */
  const WORKER_URL="https://plinth-meta-bridge.plinthandpartners.workers.dev";
  const CAPI_MAP={new:"Lead",qualified:"QualifiedLead",site_visit:"QualifiedLead",pricing:"QualifiedLead",quoted:"Opportunity",negotiation:"Opportunity",won:"Converted",dead_pool:"Disqualified",lost:"Disqualified",cancelled:"Disqualified"};
  let metaPending=[], metaFailed=0, metaBusy=false;
  function metaTs(v){if(!v)return Date.now();if(typeof v==="object"&&v.toMillis)return v.toMillis();const n=Number(v);if(n>0)return n<1e12?n*1000:n;const d=Date.parse(v);return isNaN(d)?Date.now():d;}
  async function capiSend(l,eventName){
    try{
      if(ENV!=="production")return false; // staging: مفيش إرسال لميتا أبداً
      if(!currentUser||!(l.metaLeadgenId||l.phone))return false;
      l.capiSent=l.capiSent||{};if(l.capiSent[eventName])return true;
      const token=await firebase.auth().currentUser.getIdToken();
      const body={event_name:eventName,leadgen_id:l.metaLeadgenId||undefined,phone:l.phone||undefined,email:l.email||undefined,crm_lead_id:l.id,stage:l.status};
      if(eventName==="Converted"){const v=Number(l.value||0);if(v>0){body.value=v;body.currency=l.currency||"EGP";}}
      const res=await fetch(WORKER_URL+"/capi",{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});
      if(!res.ok){let tx="";try{tx=await res.text();}catch(_){}try{console.warn("CAPI failed",eventName,res.status,tx);}catch(_){}evWrite([{leadId:l.id,leadName:l.name,type:"meta",data:{event:eventName,ok:false,status:res.status}}],"ui");toast("CAPI ✗ "+eventName+" · "+res.status+(tx?" · "+tx.slice(0,80):""));return false;}
      l.capiSent[eventName]=Date.now();
      evWrite([{leadId:l.id,leadName:l.name,type:"meta",data:{event:eventName,ok:true}}],"ui");
      try{await db.collection("leads").doc(l.id).update({["capiSent."+eventName]:l.capiSent[eventName]});}catch(e){}
      return true;
    }catch(e){try{console.warn("CAPI error",eventName,e);}catch(_){}toast("CAPI ✗ "+eventName+" · "+(e&&e.message||e));return false;}
  }
  // الأحداث المسموحة (نفس قايمة الـ Worker). ربط كل مرحلة/جودة بحدث بيتعدّل من لوحة الإعدادات (الحقل ev)،
  // ولو الحقل مش موجود بنرجع للقيم الافتراضية اللي كانت مكتوبة في الكود.
  const META_EVENTS=["Lead","QualifiedLead","Opportunity","Converted","Disqualified"];
  const QUALITY_EV={interested:"QualifiedLead",potential:"QualifiedLead",not_interested:"Disqualified",unsuitable:"Disqualified",invalid:"Disqualified"};
  const stageEv=k=>{const st=STATUSES.find(s=>s.k===k);return (st&&st.ev!==undefined)?st.ev:(CAPI_MAP[k]||"");};
  const qualityEv=k=>{const it=QUALITY.find(x=>x.k===k);return (it&&it.ev!==undefined)?it.ev:(QUALITY_EV[k]||"");};
  function capiEvents(l){
    const ev=[];const e1=stageEv(l.status);if(e1)ev.push(e1);
    qTags(l).forEach(q=>{const e=qualityEv(q);if(e)ev.push(e);});
    return [...new Set(ev)].filter(e=>META_EVENTS.includes(e));
  }
  async function capiMaybe(l){
    try{
      if(!l||!l.metaLeadgenId)return;
      for(const ev of capiEvents(l)){
        if(l.capiSent&&l.capiSent[ev])continue;
        await capiSend(l,ev);
      }
    }catch(e){try{console.warn("CAPI",e);}catch(_){}}
  }
  function metaAnswersNote(d){
    const a=d.answers||{};const lines=Object.keys(a).map(k=>cleanText(k)+": "+(Array.isArray(a[k])?a[k].join("، "):a[k]));
    let txt="📥 Meta Lead Ads"+(d.platform?" ("+String(d.platform).toUpperCase()+")":"")+(d.form_id?" · form "+d.form_id:"")+(d.is_organic?" · organic":"")+(lines.length?"\n"+lines.join("\n"):"");
    return {id:uid(),ts:Date.now(),kind:"note",text:txt};
  }
  async function metaImportOne(doc){
    const d=doc.data(), ref=doc.ref;
    const ts=metaTs(d.created_time), dt=new Date(ts);
    const recvDate=ymdLocal(ts), recvTime=String(dt.getHours()).padStart(2,"0")+":"+String(dt.getMinutes()).padStart(2,"0");
    const cand={name:d.full_name||"",phone:d.phone||"",email:d.email||""};
    const dup=(findDups(cand,null).strong||[])[0]||null;
    const ans=Object.values(d.answers||{}).join(" ");
    const sub=matchSubtype(ans);
    const plat=String(d.platform||"").toLowerCase()==="ig"?"IG":"FB";
    let campDoc=null;
    if(d.campaign_id&&!campaigns.find(c=>String(c.id)===String(d.campaign_id)))campDoc={id:String(d.campaign_id),platform:plat,name:d.campaign_name||String(d.campaign_id)};
    let crmId=null,merged=false;
    await db.runTransaction(async tx=>{
      const snap=await tx.get(ref);
      if(!snap.exists||snap.data().status!=="new")throw new Error("skip");
      let lead;
      if(dup){
        merged=true;lead=JSON.parse(JSON.stringify(dup));
        lead.notes=(lead.notes||[]).concat([metaAnswersNote(d)]);
        if(!lead.metaLeadgenId){lead.metaLeadgenId=d.leadgen_id||doc.id;}
        if(!lead.extId)lead.extId=d.leadgen_id||doc.id;
        [["email",d.email],["adName",d.ad_name],["adsetName",d.adset_name],["campaignId",d.campaign_id?String(d.campaign_id):""],["platform",plat]].forEach(([k,v])=>{if(v&&!lead[k])lead[k]=v;});
        if(!lead.phone&&d.phone)lead.phone=d.phone;
        if(!lead.location&&d.city)lead.location=d.city;
        if(sub&&!lead.projectSubtype)lead.projectSubtype=sub;
        lead.updatedAt=Date.now();
      }else{
        lead={id:"m"+(d.leadgen_id||doc.id),createdAt:Date.now(),updatedAt:Date.now(),notes:[metaAnswersNote(d)],
          extId:d.leadgen_id||doc.id,metaLeadgenId:d.leadgen_id||doc.id,name:d.full_name||d.phone||d.email||"Meta lead",
          phone:d.phone||"",email:d.email||"",receivedDate:recvDate,receivedTime:recvTime,source:"campaign",
          campaignId:d.campaign_id?String(d.campaign_id):"",platform:plat,adName:d.ad_name||"",adsetName:d.adset_name||"",
          location:d.city||"",status:"new",stageChangedAt:Date.now()};
        if(sub)lead.projectSubtype=sub;
      }
      crmId=lead.id;
      tx.set(db.collection("leads").doc(lead.id),JSON.parse(JSON.stringify(lead)));
      tx.update(ref,{status:"imported",crmLeadId:lead.id,importedAt:Date.now(),merged:!!merged});
      doc.__lead=lead;
    });
    if(campDoc){try{await putCampaign(campDoc);}catch(e){}}
    const lead=doc.__lead;
    const i=leads.findIndex(x=>x.id===lead.id);if(i>=0)leads[i]=lead;else leads.unshift(lead);
    logAudit(merged?"دمج ليد Meta":"استيراد ليد Meta",lead.id,lead.name,"Meta Lead Ads");
    evShadow[lead.id]=evSnap(lead);
    evWrite([{leadId:lead.id,leadName:lead.name,type:"created",data:{source:"meta",merged:!!merged,leadgenId:lead.metaLeadgenId||""}}],"meta");
    if(!merged)capiSend(lead,"Lead");
  }
  async function metaProcess(){
    if(metaBusy||!ready||!isAdmin())return;metaBusy=true;
    try{
      const batch=metaPending.slice();metaFailed=0;
      for(const doc of batch){
        try{await metaImportOne(doc);}catch(e){if(!(e&&e.message==="skip"))metaFailed++;}
      }
    }finally{metaBusy=false;renderAll();}
  }
  function metaStart(){
    if(!isAdmin())return;
    db.collection("meta_leads_inbox").where("status","==","new").onSnapshot(snap=>{
      metaPending=snap.docs;
      if(ready)metaProcess();else{const w=setInterval(()=>{if(ready){clearInterval(w);metaProcess();}},500);}
      try{renderMetaChip();}catch(e){}
    },err=>{try{console.warn("meta inbox",err);}catch(e){}});
  }
  function renderMetaChip(){
    const el=document.getElementById("metaChip");if(!el)return;
    if(!isAdmin()){el.style.display="none";return;}
    const n=metaPending.length;
    el.style.display=(n||metaFailed)?"inline-flex":"none";
    el.innerHTML=(isEn()?"📥 Meta inbox: ":"📥 وارد Meta: ")+n+(metaFailed?(" · ⚠ "+metaFailed):"")+` <button class="icon-btn" onclick="metaImportNow()">${isEn()?"Import now":"استورد الآن"}</button>`;
  }
  window.metaImportNow=()=>{metaProcess();};