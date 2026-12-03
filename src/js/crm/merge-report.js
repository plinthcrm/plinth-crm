  // ---- merge leads ----
  let mergeSourceId=null;
  window.openMerge=function(id){mergeSourceId=id;renderMergeBody();$("#mergeOverlay").classList.add("show");};
  function renderMergeBody(){
    const src=leads.find(l=>l.id===mergeSourceId);if(!src)return;
    const others=leads.filter(l=>l.id!==mergeSourceId&&l.status!=="won"&&l.status!=="lost").sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
    $("#mergeBody").innerHTML=`
      <div class="info-box" style="margin-bottom:14px"><div class="ib-l">العميل الأساسي (هيفضل)</div><div class="ib-v">${esc(src.name)} · ${esc(src.phone||"")}</div></div>
      <div class="field"><label>ابحث في العميل المكرّر</label><input id="mergeSearch" placeholder="اسم أو تليفون…" oninput="filterMergeList()"></div>
      <div id="mergeList" style="display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto">
        ${others.map(l=>`<div class="tl-item" style="cursor:pointer;display:flex;align-items:center;justify-content:space-between" onclick="doMerge('${l.id}')">
          <div><div style="font-weight:600">${esc(l.name)}</div><div class="muted" style="font-size:12px">${esc(l.phone||"")} · ${L(stById(l.status))}</div></div>
          <span class="btn btn-ghost btn-sm" style="pointer-events:none">دمج</span></div>`).join("")}
      </div>
      <p class="muted" style="font-size:12px;margin-top:12px">الدمج: ملاحظات وتواريخ العميل المكرّر تنضم للعميل الأساسي، والمكرّر يتحذف.</p>`;
  }
  window.filterMergeList=function(){
    const q=$("#mergeSearch").value.toLowerCase();
    $$("#mergeList .tl-item").forEach(el=>{const t=el.textContent.toLowerCase();el.style.display=t.includes(q)?"flex":"none";});
  };
  window.doMerge=async function(dupId){
    if(!confirm("هيتم دمج هذا العميل مع الأساسي وحذف المكرّر. متأكد؟"))return;
    const src=leads.find(l=>l.id===mergeSourceId),dup=leads.find(l=>l.id===dupId);
    if(!src||!dup)return;
    // merge notes (sorted by time), keep src data, add dup phone if different
    src.notes=(src.notes||[]).concat(dup.notes||[]).sort((a,b)=>a.ts-b.ts);
    if(!src.phone&&dup.phone)src.phone=dup.phone;
    if(!src.email&&dup.email)src.email=dup.email;
    if(!src.driveLink&&dup.driveLink)src.driveLink=dup.driveLink;
    src.updatedAt=Date.now();
    await putLead(src);await removeLead(dupId);
    $("#mergeOverlay").classList.remove("show");
    renderDetail();renderLeadsAndDash();toast("تم الدمج ✓");
  };

  // ---- report ----
  let rptFrom=null,rptTo=null,rptOwnerF="",rptSourceF="";
  // ── نظام قطع التقرير القابلة للتخصيص ──
  const RPT_WIDGETS=["kpis","bizvalue","pie_status","pie_source","campaigns","reasons","services","categories","team","pricing","jobtransition"];
  const RPT_WIDGET_LABELS={
    kpis:"kpisWidget", bizvalue:"bizValue", pie_status:"byStatus", pie_source:"leadSources",
    campaigns:"campaignPerf", reasons:"reasonsWidget", services:"servicesRequested",
    categories:"projectClassification", team:"teamPerf", pricing:"pricingDuration", jobtransition:"jobTransitionTitle"
  };
  let rptActiveWidgets=new Set(RPT_WIDGETS); // الكل مفعّل افتراضياً
  let rptTemplates=[]; // من Firestore، متاحة لكل الفريق
  let rptCurrentTemplateId="";
  function filterByDate(l){
    if(!rptFrom&&!rptTo)return true;
    const d=l.receivedDate||new Date(l.createdAt).toISOString().slice(0,10);
    if(rptFrom&&d<rptFrom)return false;
    if(rptTo&&d>rptTo)return false;
    return true;
  }
  const SOCIAL_SOURCES=["facebook","instagram_dm","campaign"]; // مصادر "سوشيال ميديا" لاختيار الفلتر السريع
  function filterByReportScope(l){
    if(!inScope(l))return false;
    if(!filterByDate(l))return false;
    if(rptOwnerF&&l.owner!==rptOwnerF)return false;
    if(rptSourceF==="__social__"){ if(!SOCIAL_SOURCES.includes(l.source))return false; }
    else if(rptSourceF&&l.source!==rptSourceF)return false;
    return true;
  }
  function renderReport(){
    const allVisible=scoped(canSeeReferral()?leads:leads.filter(l=>l.source!=="referral"));
    const scope=allVisible.filter(filterByReportScope);
    const sbR=document.getElementById("scopeBarRpt");if(sbR)sbR.innerHTML=scopeBarHtml();
    const scTxt=analysisMode==="crm"?(isEn()?" · since CRM start ":" · من بداية الـ CRM ")+scopeFromTxt():(isEn()?" · all leads":" · الإجمالي كله");
    const label=(rptFrom||rptTo?`${t("period")}: ${rptFrom||"…"} → ${rptTo||"…"} · ${scope.length} ${t("client")}`:t("allPeriods")+" · "+allVisible.length+" "+t("client"))+scTxt;
    const rptLbl=$("#rptLabel");if(rptLbl)rptLbl.textContent=label;
    const now=new Date().toLocaleDateString(isEn()?"en-GB":"ar-EG",{day:"numeric",month:"long",year:"numeric"});
    const won=scope.filter(l=>l.status==="won"),lost=scope.filter(l=>l.status==="lost"),closed=won.length+lost.length;
    const cr=closed?Math.round(won.length/closed*100):0,active=scope.filter(l=>isActive(l));
    const totals=fn=>totalsByCurrencyArr(scope.filter(fn));
    function totalsByCurrencyArr(arr){const t={EGP:0,SAR:0,USD:0};arr.forEach(l=>t[l.currency]=(t[l.currency]||0)+(Number(l.value)||0));return Object.entries(t).filter(([,v])=>v>0).map(([c,v])=>fmt(v)+" "+c).join(" · ")||"—";}
    function jobsTotalsScoped(){
      const t={EGP:0,SAR:0,USD:0};
      scope.forEach(l=>jobsOf(l).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0);}));
      return Object.entries(t).filter(([,v])=>v>0).map(([c,v])=>fmt(v)+" "+c).join(" · ")||"—";
    }
    // ── الأرقام المالية الجديدة، ضمن نفس فترة التقرير المختارة ──
    function scopedApprovedJobsTxt(){
      const t={EGP:0,SAR:0,USD:0};
      scope.forEach(l=>jobsOf(l).filter(isApprovedJob).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0);}));
      return totalsTextFrom(t);
    }
    function scopedPendingWonJobsTxt(){
      const t={EGP:0,SAR:0,USD:0};
      scope.filter(l=>l.status==="won").forEach(l=>jobsOf(l).filter(j=>!isApprovedJob(j)).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0)*(jobProbability(j)/100);}));
      return totalsTextFrom(t);
    }
    function scopedFullForecastTxt(){
      const t={EGP:0,SAR:0,USD:0};
      scope.forEach(l=>{
        if(l.status==="won"){jobsOf(l).filter(j=>!isApprovedJob(j)).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0)*(jobProbability(j)/100);});}
        else if(isActive(l)&&l.value&&Number(l.value)>0){const st=stById(l.status),pr=(st.prob||0)/100,c=l.currency||"EGP";t[c]=(t[c]||0)+(Number(l.value)||0)*pr;}
      });
      return totalsTextFrom(t);
    }
    // sources
    const srcMap={};scope.forEach(l=>{const tx=srcById(l.source)?L(srcById(l.source)):(isEn()?"Unspecified":"غير محدد");srcMap[tx]=(srcMap[tx]||0)+1;});
    const srcArr=Object.entries(srcMap).sort((a,b)=>b[1]-a[1]),maxSrc=Math.max(1,...srcArr.map(s=>s[1]));
    // campaigns
    const campRows=campaigns.map(c=>{const m=scope.filter(l=>l.campaignId===c.id);const w=m.filter(l=>l.status==="won").length;return{c,n:m.length,w};}).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    // services + categories
    const svcMap={};scope.forEach(l=>(l.services||[]).forEach(s=>{const lbl=svcDisplayByKey(s);svcMap[lbl]=(svcMap[lbl]||0)+1;}));
    const svcArr=Object.entries(svcMap).sort((a,b)=>b[1]-a[1]);
    const catMap={};scope.forEach(l=>{if(l.projectCategory){const tx=catLabel(l.projectCategory);catMap[tx]=(catMap[tx]||0)+1;}});
    // quality
    const qualMap={};scope.forEach(l=>qTags(l).forEach(k=>{if(qById(k))qualMap[k]=(qualMap[k]||0)+1;}));
    const lostMap={};scope.filter(l=>l.status==="lost"&&l.lostReason).forEach(l=>{const lbl=lostReasonDisplay(l.lostReason);lostMap[lbl]=(lostMap[lbl]||0)+1;});
    const cancelMap={};scope.filter(l=>l.status==="cancelled"&&l.cancelReason).forEach(l=>{const lbl=cancelReasonDisplay(l.cancelReason);cancelMap[lbl]=(cancelMap[lbl]||0)+1;});
    // pricing duration
    const pricedLeads=scope.filter(l=>l.quoteStartDate&&l.quoteSubmitDate);
    const avgDays=pricedLeads.length?Math.round(pricedLeads.reduce((s,l)=>{const diff=(new Date(l.quoteSubmitDate)-new Date(l.quoteStartDate))/86400000;return s+Math.max(0,diff);},0)/pricedLeads.length):null;
    const owners=[...new Set(scope.map(l=>l.owner).filter(Boolean))];
    const W=k=>rptActiveWidgets.has(k);
    // بيانات الـ Pie Charts
    const statusPieData=STATUSES.map(s=>({label:L(s),value:scope.filter(l=>l.status===s.k).length,color:s.c})).filter(d=>d.value>0);
    const sourcePieData=srcArr.map(([n,c],i)=>({label:n,value:c}));
    $("#reportBody").innerHTML=`
      <div style="text-align:center;margin-bottom:22px"><div style="font-size:20px;font-weight:700">${t("rptTitle")}</div><div class="muted" style="font-size:13px">PLINTH + PARTNERS · ${now}${rptFrom||rptTo?" · "+label:""}</div></div>
      ${W("kpis")?`<div class="kpi-grid">
        <div class="kpi accent"><div class="lbl">${t("periodTotal")}</div><div class="val num">${scope.length}</div></div>
        <div class="kpi"><div class="lbl">${t("active2")}</div><div class="val num">${active.length}</div></div>
        <div class="kpi"><div class="lbl">${t("won2")}</div><div class="val num" style="color:var(--sage)">${won.length}</div></div>
        <div class="kpi"><div class="lbl">${t("conv2")}</div><div class="val num">${cr}%</div></div>
        ${avgDays!==null?`<div class="kpi"><div class="lbl">${t("avgPriceDuration")}</div><div class="val num">${avgDays}<small> ${t("day")}</small></div></div>`:""}
      </div>`:""}
      ${W("bizvalue")&&canSeeValue()?`<div class="report-block"><h3>${t("bizValue")}</h3><table class="perf"><tbody>
        <tr><td>${t("activePipeline2")}</td><td class="num" style="text-align:end;font-weight:600">${totals(l=>isActive(l))}</td></tr>
        <tr><td>${t("won2")}</td><td class="num" style="text-align:end;font-weight:600;color:var(--sage)">${totals(l=>l.status==='won')}</td></tr>
        <tr><td>${t("quotedNego")}</td><td class="num" style="text-align:end;font-weight:600">${totals(l=>l.status==='quoted'||l.status==='negotiation')}</td></tr>
        <tr><td style="font-weight:700;color:var(--sage)">${t("jobsWonTotal")}</td><td class="num" style="text-align:end;font-weight:700;color:var(--sage)">${scopedApprovedJobsTxt()}</td></tr>
        <tr><td style="font-weight:700;color:var(--clay)">${t("jobsPendingWonTotal")}</td><td class="num" style="text-align:end;font-weight:700;color:var(--clay)">${scopedPendingWonJobsTxt()}</td></tr>
        <tr><td style="font-weight:700;color:#8A6D3B">${t("jobsFullForecast")}</td><td class="num" style="text-align:end;font-weight:700;color:#8A6D3B">${scopedFullForecastTxt()}</td></tr></tbody></table></div>`:""}
      ${W("jobtransition")&&canSeeValue()?(function(){
        const rows=jobTransitionStats();
        if(!rows.length)return"";
        return `<div class="report-block"><h3>${t("jobTransitionTitle")}</h3><table class="perf"><tbody>
          ${rows.slice(0,10).map(r=>`<tr><td>${t("jobTransitionRow").replace("{from}",esc(r.from)).replace("{to}",esc(r.to))}</td><td class="num" style="text-align:end;font-weight:600">${r.pct}% (${r.count}/${r.base})</td></tr>`).join("")}
        </tbody></table></div>`;
      })():""}
      ${W("pie_status")?`<div class="report-block"><h3>${t("byStatus")}</h3>
        ${pieWithLegend(statusPieData)}
        <table class="perf" style="margin-top:14px"><thead><tr><th>${t("status")}</th><th>${t("count")}</th>${canSeeValue()?`<th>${t("value")}</th>`:""}</tr></thead><tbody>
        ${STATUSES.map(s=>{const c=scope.filter(l=>l.status===s.k).length;return c?`<tr style="cursor:pointer" onclick="goFilterStatus('${s.k}')" title="${t("clickToFilter")}"><td><span class="chip" style="background:${s.c}1A;color:${s.c}">${L(s)}</span></td><td class="num">${c} ›</td>${canSeeValue()?`<td class="num" style="font-size:12px">${totals(l=>l.status===s.k)}</td>`:""}</tr>`:"";}).join("")}</tbody></table><div style="font-size:11.5px;color:var(--ink-soft);margin-top:6px">${t("clickStatusHint")}</div></div>`:""}
      ${W("reasons")&&Object.keys(qualMap).length?`<div class="report-block"><h3>${t("leadQuality")}</h3><table class="perf"><tbody>${QUALITY.filter(q=>qualMap[q.k]).map(q=>dr("quality",q.k,L(q),qualMap[q.k])).join("")}</tbody></table></div>`:""}
      ${W("reasons")&&Object.keys(lostMap).length?`<div class="report-block"><h3>${t("lostReasons")}</h3><table class="perf"><tbody>${Object.entries(lostMap).sort((a,b)=>b[1]-a[1]).map(([n,c])=>dr("lost",n,n,c)).join("")}</tbody></table></div>`:""}
      ${W("reasons")&&Object.keys(cancelMap).length?`<div class="report-block"><h3>${t("cancelReasons")}</h3><table class="perf"><tbody>${Object.entries(cancelMap).sort((a,b)=>b[1]-a[1]).map(([n,c])=>dr("cancel",n,n,c)).join("")}</tbody></table></div>`:""}
      ${W("pricing")&&pricedLeads.length?`<div class="report-block"><h3>${t("pricingDuration")}</h3><table class="perf"><thead><tr><th>${t("client")}</th><th>${t("start")}</th><th>${t("submit")}</th><th>${t("duration")}</th><th>${t("status")}</th></tr></thead><tbody>
        ${pricedLeads.map(l=>{const d=Math.max(0,Math.round((new Date(l.quoteSubmitDate)-new Date(l.quoteStartDate))/86400000));return`<tr><td style="font-weight:600">${esc(l.name)}</td><td class="num">${l.quoteStartDate}</td><td class="num">${l.quoteSubmitDate}</td><td class="num">${d} ${t("day")}</td><td><span class="chip" style="background:${stById(l.status).c}1A;color:${stById(l.status).c}">${L(stById(l.status))}</span></td></tr>`;}).join("")}</tbody></table></div>`:""}
      ${W("pie_source")?`<div class="report-block"><h3>${t("leadSources")}</h3>
        ${pieWithLegend(sourcePieData)}
        <div class="src-bars" style="margin-top:14px">
        ${srcArr.map(([n,c])=>`<div class="src-bar drill-row" data-v="${esc(n)}" onclick="goDrill('src',this.dataset.v)"><div class="sname">${esc(n)}</div><div class="strack"><div class="sfill" style="width:${Math.round(c/maxSrc*100)}%"></div></div><div class="scount num">${c}</div></div>`).join("")}</div></div>`:""}
      ${W("campaigns")&&campRows.length?`<div class="report-block"><h3>${t("campaignPerf")}</h3><table class="perf"><thead><tr><th>${t("campaign")}</th><th>${t("platform")}</th><th>${t("clients")}</th><th>${t("won2")}</th></tr></thead><tbody>
        ${campRows.map(x=>`<tr class="drill-row" data-v="${esc(x.c.id)}" onclick="goDrill('camp',this.dataset.v)"><td style="font-weight:600">#${esc(x.c.id)} ${esc(x.c.name||"")}</td><td>${x.c.platform}</td><td class="num">${x.n}</td><td class="num" style="color:var(--sage)">${x.w}</td></tr>`).join("")}</tbody></table></div>`:""}
      ${W("services")&&svcArr.length?`<div class="report-block"><h3>${t("servicesRequested")}</h3><table class="perf"><tbody>${svcArr.map(([n,c])=>dr("svc",n,n,c)).join("")}</tbody></table></div>`:""}
      ${W("categories")&&Object.keys(catMap).length?`<div class="report-block"><h3>${t("projectClassification")}</h3><table class="perf"><tbody>${Object.entries(catMap).sort((a,b)=>b[1]-a[1]).map(([n,c])=>dr("cat",n,n,c)).join("")}</tbody></table></div>`:""}
      ${W("team")&&owners.length?`<div class="report-block"><h3>${t("teamPerf")}</h3><table class="perf"><thead><tr><th>${t("responsible")}</th><th>${t("clients")}</th><th>${t("won2")}</th><th>${t("cancelCol")}</th><th>${t("conv2")}</th></tr></thead><tbody>
        ${owners.map(o=>{const m=scope.filter(l=>l.owner===o),w=m.filter(l=>l.status==="won").length,cn=m.filter(l=>l.status==="cancelled").length,cl=w+m.filter(l=>l.status==="lost").length;return `<tr class="drill-row" data-v="${esc(o)}" onclick="goDrill('owner',this.dataset.v)"><td style="font-weight:600">${esc(ownerLabel(o))}</td><td class="num">${m.length}</td><td class="num" style="color:var(--sage)">${w}</td><td class="num" style="color:var(--ink-soft)">${cn}</td><td class="num">${cl?Math.round(w/cl*100):0}%</td></tr>`;}).join("")}</tbody></table></div>`:""}`;
  }
