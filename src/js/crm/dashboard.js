  // ---- priority engine ----
  function priority(l){
    if(TERMINAL.includes(l.status))return null;
    let sc=0;const rs=[];
    const di=dueInfo(l.nextFollowUp);
    if(di){if(di.cls==="due-over"){sc+=50;rs.push(t("rsOverdue"));}
      else if(di.cls==="due-today"){sc+=36;rs.push(t("rsDueToday"));}
      else if(di.cls==="due-soon"){sc+=16;rs.push(t("rsDueSoon"));}}
    if(l.status==="negotiation"){sc+=26;rs.push(t("rsNegotiation"));}
    else if(l.status==="quoted"){sc+=19;rs.push(t("rsQuoted"));}
    const nv=normVal(l);
    if(nv>=2e6){sc+=22;rs.push(t("rsHighValue"));}else if(nv>=5e5){sc+=11;}
    if(l.status==="new"){sc+=22;rs.push(t("rsNewLead"));}
    const lt=lastTouch(l), days=Math.floor((Date.now()-(lt||l.createdAt))/864e5);
    if(l.status!=="new"&&days>=7){sc+=Math.min(18,days);rs.push(t("rsNoContactDays").replace("{n}",days));}
    return{sc,rs,days};
  }

  // ---- best contact time suggestion ----
  const SLOTS=[{k:0,tk:"slotMorning",lo:9,hi:12},{k:1,tk:"slotNoon",lo:12,hi:15},{k:2,tk:"slotAfternoon",lo:15,hi:18},{k:3,tk:"slotEvening",lo:18,hi:21}];
  function slotOf(h){for(const s of SLOTS)if(h>=s.lo&&h<s.hi)return s.k;return h<9?0:3;}
  // الإجراء المقترح لو الليد واقف في مرحلته (حسب خطة الـ SLA)
  function stallAdvice(l){
    if(!isActive(l))return"";
    const st=normStatus(l.status),en=isEn(),A=(a,e)=>en?e:a;
    const since=Math.max(l.stageChangedAt||0,l.slaResetAt||0)||lastTs(l)||l.updatedAt||l.createdAt||0;
    const d=Math.floor((Date.now()-since)/864e5),calls=(l.notes||[]).filter(n=>n.kind==="call").length,pos=qPositive(l);
    if(st==="new"&&d>=1)return A("اتصل دلوقتي: 3 محاولات في أوقات مختلفة (2م / 6م / 9م)، وبعدها انقله لـ \"مردّش\".","Call now: 3 attempts at different times (2pm / 6pm / 9pm), then move to No Answer.");
    if(st==="no_answer"){
      if(calls<4)return A(`المحاولة ${calls+1} من 4: جرّب وقت مختلف وابعت رسالة واتساب.`,`Attempt ${calls+1} of 4: try a different time and send a WhatsApp message.`);
      if(d>=14)return pos?A("4 محاولات وبدون رد: انقله لـ \"مؤجّل\" وحدد متابعة بعد 30 يوم (العميل مهتم).","4 attempts with no reply: move to On Hold with a follow-up in 30 days (interested client)."):A("4 محاولات و14 يوم بدون رد: الغِ بسبب \"مفيش رد بعد محاولات متكررة\".","4 attempts and 14 days with no reply: cancel as \"No response after repeated attempts\".");
      return A("استنى لحد يوم 14 من آخر محاولة وبعدها قرر (مؤجّل أو إلغاء).","Wait until day 14 from the last attempt, then decide (On Hold or Cancel).");
    }
    if(st==="contacted"){
      if(d>=21)return pos?A("3 أسابيع بدون تقدم: انقله لـ \"مؤجّل\" +30 يوم.","3 weeks without progress: move to On Hold, follow up in 30 days."):A("3 أسابيع بدون تقدم وغير مصنف مهتم: الغِ مع تسجيل السبب.","3 weeks without progress and not tagged interested: cancel with a reason.");
      if(d>=14)return A("ابعت رسالة أخيرة تسأله لو لسه مهتم.","Send a final message asking if he is still interested.");
      if(d>=7)return A("اتصل بيه مرة تانية واعرف احتياجه وميزانيته.","Call again and clarify his needs and budget.");
      if(d>=3)return A("ابعت رسالة واتساب تفتح الكلام.","Send a WhatsApp message to reopen the conversation.");
    }
    if(st==="qualified"){
      if(d>=14)return pos?A("رتّب معاينة أو انقله لـ \"مؤجّل\" +30 يوم.","Book a visit or move to On Hold for 30 days."):A("رتّب معاينة أو الغِ مع تسجيل السبب.","Book a visit or cancel with a reason.");
      if(d>=5)return A("رتّب معاينة أو ابدأ التسعير.","Book a visit or start pricing.");
    }
    if(st==="site_visit"&&d>=3)return A("ابدأ التسعير بعد اللقاء.","Start pricing after the meeting.");
    if(st==="pricing"&&d>=5)return A("خلّص العرض وابعته.","Finish the proposal and send it.");
    if(st==="quoted"){
      if(d>=60)return A("60 يوم بدون رد: سجّل \"خسارة — مفيش رد بعد العرض\".","60 days with no reply: mark Lost — no response after proposal.");
      if(d>=21)return A("ابعت رسالة \"محتاجين قرارك\" وبعدها انقله لـ \"مؤجّل\" +30 يوم.","Send a \"we need your decision\" message, then move to On Hold for 30 days.");
      if(d>=10)return A("اتصل واسأل عن العرض وأي اعتراض.","Call and ask about the proposal and any objection.");
      if(d>=5)return A("ابعت واتساب تتأكد إن العرض وصل.","Send a WhatsApp to confirm the proposal arrived.");
    }
    if(st==="negotiation"&&d>=7)return d>=30?A("30 يوم في التفاوض: انقله لـ \"مؤجّل\" أو اقفل القرار.","30 days in negotiation: move to On Hold or force a decision."):A("تابع أسبوعيًا — اتصل النهارده.","Follow up weekly — call today.");
    if(st==="on_hold"&&d>=30)return d>=90?A("90 يوم مؤجّل: قرر خسارة أو إلغاء.","90 days on hold: decide Lost or Cancelled."):A("راجعه دلوقتي (مراجعة شهرية).","Review now (monthly review).");
    return"";
  }
  function suggestContact(l){
    const calls=(l.notes||[]).filter(n=>n.kind==="call"&&n.outcome);
    if(!calls.length)return null;
    const answered=calls.filter(n=>n.outcome==="answered");
    const missed=calls.filter(n=>n.outcome!=="answered");
    if(answered.length){ // client tends to answer at a certain time
      const cnt=[0,0,0,0];answered.forEach(n=>cnt[slotOf(new Date(n.ts).getHours())]++);
      const best=cnt.indexOf(Math.max(...cnt));
      return {txt:t("bestTimeAnswered")+t(SLOTS[best].tk),good:true};
    }
    // only missed attempts -> suggest an untried slot
    const tried=new Set(missed.map(n=>slotOf(new Date(n.ts).getHours())));
    const order=[3,0,2,1]; // مساء، صباح، عصر، ظهر
    const next=order.find(k=>!tried.has(k));
    const triedTxt=[...tried].map(k=>t(SLOTS[k].tk)).join(isEn()?" and ":" و ");
    if(next!=null)return{txt:t("bestTimeMissed").replace("{tried}",triedTxt).replace("{next}",t(SLOTS[next].tk)),good:false};
    return{txt:"جرّبت كل الأوقات — جرّب الواتساب أو إيميل بدل الاتصال",good:false};
  }

  // ---- dashboard ----
  function renderDash(){const sb=document.getElementById("scopeBarDash");if(sb)sb.innerHTML=scopeBarHtml();renderDashB(scoped(leads));}
  function renderDashB(leads){
    const active=leads.filter(l=>isActive(l));
    // exclude referral for limited roles in all counts
    const convLeads=canSeeReferral()?leads:leads.filter(l=>l.source!=="referral");
    const won=convLeads.filter(l=>l.status==="won");
    const closed=convLeads.filter(l=>l.status==="won"||l.status==="lost");
    const wonConv=won;
    const conv=closed.length?Math.round(wonConv.length/closed.length*100):0;
    const due=leads.filter(l=>{const d=dueInfo(l.nextFollowUp);return d&&(d.cls==="due-over"||d.cls==="due-today");}).length;
    const dueToday=leads.filter(l=>{const d=dueInfo(l.nextFollowUp);return d&&d.cls==="due-today";}).length;
    const now=new Date(), monthStart=new Date(now.getFullYear(),now.getMonth(),1).getTime();
    const thisMonthLost=leads.filter(l=>["cancelled","lost"].includes(l.status)&&(l.updatedAt||0)>=monthStart).length;
    const staleCount=leads.filter(l=>{if(!isActive(l))return false;const lt=lastTouch(l)||l.createdAt;return Math.floor((Date.now()-lt)/864e5)>7;}).length;
    const overdueStage=leads.filter(l=>stageOverdue(l)).length;
    // التوقع المرجّح: القيمة × احتمالية المرحلة (زي Odoo)
    // ── النظام الجديد: 3 أرقام مبنية على حالة الـ Job نفسها، مش القيمة التقديرية ──
    const jobsWonTxt=canSeeValue()?totalsTextFrom(approvedJobsTotals()):"";
    const jobsPendingWonTxt=canSeeValue()?totalsTextFrom(pendingJobsFromWonTotals()):"";
    const fullForecastTxt=canSeeValue()?totalsTextFrom(fullForecastTotals()):"";
    $("#kpiGrid").innerHTML=`
      <div class="kpi accent" style="cursor:pointer" onclick="applyQuick(analysisMode==='all'?null:'scope')"><div class="lbl">${t("totalLeads")}</div><div class="val num">${leads.length}</div><div class="sub muted">${active.length} ${t("active")}</div></div>
      <div class="kpi" style="cursor:pointer" onclick="applyQuick('active')"><div class="lbl">${t("activePipeline")}</div><div class="val num">${active.length}</div><div class="sub muted">${canSeeValue()?totalsByCurrency(l=>isActive(l)):""}</div></div>
      <div class="kpi" style="cursor:pointer" onclick="applyQuick('won')"><div class="lbl">${t("won")}</div><div class="val num" style="color:var(--sage)">${won.length}</div><div class="sub muted">${canSeeValue()?totalsByCurrency(l=>l.status==='won'):""}</div></div>
      <div class="kpi"><div class="lbl">${t("convRate")}</div><div class="val num">${conv}<small>%</small></div><div class="sub muted">${won.length}/${closed.length}</div></div>
      <div class="kpi" style="cursor:pointer" onclick="applyQuick('due')"><div class="lbl">${t("dueFollowups")}</div><div class="val num" style="color:${due?'var(--rose)':'var(--ink)'}">${due}</div><div class="sub muted">${t("todayOrLate")}</div></div>
      <div class="kpi" style="cursor:pointer" onclick="applyQuick('today')"><div class="lbl">${t("todayOnly")}</div><div class="val num" style="color:${dueToday?'var(--clay)':'var(--ink)'}">${dueToday}</div><div class="sub muted">${t("todayAppts")}</div></div>
      ${thisMonthLost?`<div class="kpi" style="cursor:pointer" onclick="applyQuick('lost_month')"><div class="lbl">${t("lostMonth")}</div><div class="val num" style="color:var(--rose)">${thisMonthLost}</div><div class="sub muted">${now.toLocaleString(isEn()?'en-GB':'ar-EG',{month:'long'})}</div></div>`:""}
      ${staleCount?`<div class="kpi" style="cursor:pointer" onclick="applyQuick('stale')"><div class="lbl">${t("noContact7")}</div><div class="val num" style="color:var(--gold)">${staleCount}</div><div class="sub muted">${t("needsFollowup")}</div></div>`:""}
      ${overdueStage?`<div class="kpi" style="cursor:pointer;border-color:var(--gold)" onclick="applyQuick('overdue_stage')"><div class="lbl">${t("overdueStage")}</div><div class="val num" style="color:#8A6D3B">${overdueStage}</div><div class="sub muted">${t("exceededSla")}</div></div>`:""}
      ${jobsWonTxt&&jobsWonTxt!=='—'?`<div class="kpi accent" style="border-color:var(--sage)"><div class="lbl">${t("jobsWonTotal")}</div><div class="val num" style="color:var(--sage);font-size:12px">${jobsWonTxt}</div><div class="sub muted">${t("jobApproved")} Jobs</div></div>`:""}
      ${jobsPendingWonTxt&&jobsPendingWonTxt!=='—'?`<div class="kpi" style="border-color:var(--clay)"><div class="lbl">${t("jobsPendingWonTotal")}</div><div class="val num" style="color:var(--clay);font-size:12px">${jobsPendingWonTxt}</div><div class="sub muted">${t("jobPending")} Jobs</div></div>`:""}
      ${fullForecastTxt&&fullForecastTxt!=='—'?`<div class="kpi" style="border-color:var(--gold)"><div class="lbl">${t("jobsFullForecast")}</div><div class="val num" style="color:#8A6D3B;font-size:12px">${fullForecastTxt}</div><div class="sub muted">${t("jobsFullForecastSub")}</div></div>`:""}`;

    // priority (all, scrollable)
    const scored=leads.map(l=>({l,p:priority(l)})).filter(x=>x.p&&x.p.sc>0).sort((a,b)=>b.p.sc-a.p.sc);
    const heat=s=>s>=55?"#9A4B4B":s>=35?"#B0532F":s>=20?"#B08838":"#5C7355";
    $("#prioCount").textContent=scored.length?("("+scored.length+")"):"";
    $("#prioList").innerHTML=scored.length?scored.map((x,i)=>{
      const l=x.l;return `<div class="prio-item" onclick="openDetail('${l.id}')">
        <div class="prio-rank" style="background:${heat(x.p.sc)}">${i+1}</div>
        <div class="prio-main"><div class="prio-name">${esc(l.name)}</div>
          <div class="prio-reason"><b>${x.p.rs[0]||""}</b>${x.p.rs[1]?" · "+x.p.rs[1]:""} · ${esc(l.owner?ownerLabel(l.owner):t("noOwner"))}</div></div>
        <div class="prio-val num">${canSeeValue()&&l.value?fmt(l.value)+" "+l.currency:""}</div></div>`;
    }).join(""):`<p class="muted" style="padding:12px 0">${t("noUrgent")}</p>`;

    const maxC=Math.max(1,...PIPELINE.map(k=>leads.filter(l=>l.status===k).length));
    $("#funnel").innerHTML=PIPELINE.map(k=>{const s=stById(k),c=leads.filter(l=>l.status===k).length,w=Math.max(6,Math.round(c/maxC*100));
      return `<div class="fbar" style="cursor:pointer" onclick="applyQuick('st:${k}')"><div class="fname">${L(s)}</div><div class="ftrack"><div class="ffill" style="width:${w}%;background:${s.c}">${c}</div></div></div>`;}).join("");

    // stale leads card
    const staleLeads=leads.filter(l=>{
      if(!isActive(l))return false;
      const lt=lastTouch(l)||l.createdAt;
      return Math.floor((Date.now()-lt)/864e5)>7;
    }).sort((a,b)=>(lastTouch(a)||a.createdAt)-(lastTouch(b)||b.createdAt));
    const staleCardEl=document.getElementById("staleCard");
    if(staleCardEl){
      staleCardEl.style.display=staleLeads.length?"":"none";
      const staleCountEl=document.getElementById("staleCountEl");
      if(staleCountEl)staleCountEl.textContent=staleLeads.length?"("+staleLeads.length+")":"";
      const staleListEl=document.getElementById("staleList");
      if(staleListEl){
        staleListEl.innerHTML=staleLeads.map(function(l){
          const days=Math.floor((Date.now()-(lastTouch(l)||l.createdAt))/864e5);
          const val=canSeeValue()&&l.value?(fmt(l.value)+" "+l.currency):"";
          return '<div class="prio-item" onclick="openDetail(\''+l.id+'\')">'
            +'<div class="prio-rank" style="background:var(--gold)">'+days+(isEn()?"d":"ي")+'</div>'
            +'<div class="prio-main"><div class="prio-name">'+esc(l.name)+'</div>'
            +'<div class="prio-reason">'+esc(L(stById(l.status)))+' · '+esc(l.owner?ownerLabel(l.owner):"—")+'</div></div>'
            +'<div class="prio-val num" style="font-size:12px">'+val+'</div></div>';
        }).join("");
      }
    }

    renderReengage();
    const owners=[...new Set(leads.map(l=>l.owner).filter(Boolean))];
    $("#ownerPerf").innerHTML=owners.length?`<table class="perf"><thead><tr><th>${t("responsible")}</th><th>${t("clients")}</th><th>${t("won2")}</th><th>${t("conv2")}</th>${canSeeValue()?`<th>${t("value")}</th>`:""}</tr></thead><tbody>`+
      owners.map(o=>{const m=leads.filter(l=>l.owner===o),w=m.filter(l=>l.status==="won").length,cl=m.filter(l=>l.status==="won"||l.status==="lost").length;
        return `<tr><td style="font-weight:600">${esc(ownerLabel(o))}</td><td class="num">${m.length}</td><td class="num" style="color:var(--sage)">${w}</td><td class="num">${cl?Math.round(w/cl*100):0}%</td>${canSeeValue()?`<td class="num" style="font-size:12px">${totalsByCurrency(l=>l.owner===o&&isActive(l))}</td>`:""}</tr>`;}).join("")+`</tbody></table>`
      :`<p class="muted" style="padding:12px 0">${t("noLeads")}</p>`;
  }

  // ---- leads list ----
  let quickFilter=null;
  // فلتر الميزانية: budget_reason = تحت البدجت (تقييم) أو اتلغى/اتخسر بسبب الميزانية/السعر — للتحويل لخدمة/اتجاه تاني
  function passBudget(l,v){
    if(!v)return true;
    if(v==="budget_reason")return l.budgetFit==="below"||/الميزانية|ميزانية|السعر أعلى/.test((l.cancelReason||"")+" "+(l.lostReason||""));
    return (l.budgetFit||"unknown")===v;
  }
  const budgetOptsHtml=()=>`<option value="">${t("allBudgets")}</option>`+BUDGET_FIT.map(b=>`<option value="${b.k}">${L(b)}</option>`).join("")+`<option value="budget_reason">${t("budgetReasonOpt")}</option>`;