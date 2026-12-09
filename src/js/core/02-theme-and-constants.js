  // ── Dark mode ──
  let THEME=(function(){try{return localStorage.getItem("crm:theme")||"light";}catch(e){return "light";}})();
  function applyTheme(){
    document.documentElement.setAttribute("data-theme",THEME);
    const btn=document.getElementById("themeBtn");
    if(btn)btn.textContent=THEME==="dark"?"☀":"🌙";
    try{localStorage.setItem("crm:theme",THEME);}catch(e){}
  }
  window.toggleTheme=function(){
    THEME = THEME==="dark" ? "light" : "dark";
    applyTheme();
  };
  const STORE_KEY="crm:leads", CAMP_KEY="crm:campaigns";

  // ── PIPELINE: كل مرحلة ليها SLA (عدد أيام قبل ما تعتبر متأخرة) ──
  const STATUSES=[
    {k:"new",t:"جديد",e:"New",c:"#4A6076",sla:1,prob:10,hint:"محتاج أول تواصل خلال 24 ساعة",hintE:"Needs first contact within 24 hours"},
    {k:"no_answer",t:"مردّش (محاولات)",e:"No Answer",c:"#B08838",sla:2,prob:10,hint:"حاول تاني بعد يومين — جرّب وقت مختلف",hintE:"Retry in 2 days — try a different time"},
    {k:"contacted",t:"تم التعارف",e:"Contacted",c:"#3E6F73",sla:5,prob:20,hint:"اتعرفت عليه — لازم تحدد احتياجه وميزانيته خلال 5 أيام",hintE:"Qualify his needs and budget within 5 days"},
    {k:"qualified",t:"مؤهل (عرفت احتياجه)",e:"Qualified",c:"#2F7D8C",sla:5,prob:35,hint:"عارف الاحتياج والميزانية — رتّب معاينة أو ابدأ تسعير",hintE:"Schedule a site visit or start pricing"},
    {k:"site_visit",t:"معاينة / ميتنج",e:"Visit / Meeting",c:"#6B8E5A",sla:3,prob:50,hint:"بعد اللقاء ابدأ التسعير خلال 3 أيام",hintE:"Start pricing within 3 days after the meeting"},
    {k:"pricing",t:"تحت التسعير (داخلي)",e:"Pricing (internal)",c:"#8A6D3B",sla:5,prob:60,hint:"شغل داخلي — لازم يخلص خلال 5 أيام",hintE:"Internal work — must finish within 5 days"},
    {k:"quoted",t:"عرض سعر مُرسل",e:"Proposal Sent",c:"#B0532F",sla:7,prob:70,hint:"تابع بعد أسبوع لو مفيش رد",hintE:"Follow up after a week if no reply"},
    {k:"negotiation",t:"تفاوض",e:"Negotiation",c:"#7A5CA8",sla:7,prob:85,hint:"مرحلة حساسة — تابع كل أسبوع",hintE:"Critical stage — follow up weekly"},
    {k:"on_hold",t:"مؤجّل مؤقتاً",e:"On Hold",c:"#7C7C8A",sla:30,prob:15,hint:"راجعه بعد شهر",hintE:"Review after a month"},
    {k:"won",t:"تم الإغلاق ✓",e:"Won ✓",c:"#5C7355",sla:0,prob:100,fold:true},
    {k:"lost",t:"خسارة",e:"Lost",c:"#9A4B4B",sla:0,prob:0,fold:true},
    {k:"cancelled",t:"إلغاء الطلب",e:"Cancelled",c:"#8A8079",sla:0,prob:0,fold:true},
    {k:"dead_pool",t:"Dead Pool (غير مناسب نهائياً)",e:"Dead Pool (never contact)",c:"#3F3F46",sla:0,prob:0,fold:true,hint:"غير مناسب 100٪ — مش هيظهر في أي Look-alike ولا رسائل",hintE:"100% unsuitable — excluded from every look-alike and messaging"}];
  const TERMINAL=["won","lost","cancelled","dead_pool"];
  const isActive=l=>!TERMINAL.includes(l.status);
  // ── Jobs: بنود العقود المالية تحت العميل (تصميم/تنفيذ/صيانة...) — منفصلة عن حالة الـ pipeline ──
  const jobsOf=l=>Array.isArray(l.jobs)?l.jobs:[];
  // حالة الـ Job: القديمة (بدون status) تُعتبر approved تلقائياً — توافق مع البيانات السابقة
  const jobStatus=j=>j.status||"approved";
  const isApprovedJob=j=>jobStatus(j)==="approved";
  const jobProbability=j=>isApprovedJob(j)?100:(Number(j.probability)>=0?Number(j.probability):50);
  function jobsTotalsByCurrency(l){
    const t={};
    jobsOf(l).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0);});
    return t;
  }
  function jobsTotalsText(l){
    const t=jobsTotalsByCurrency(l);
    return Object.entries(t).filter(([,v])=>v>0).map(([c,v])=>fmt(v)+" "+c).join(" · ");
  }
  function allJobsTotalsByCurrency(predicate){
    const t={EGP:0,SAR:0,USD:0};
    leads.filter(predicate).forEach(l=>{
      jobsOf(l).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0);});
    });
    return t;
  }
  function allJobsTotalsText(predicate){
    const t=allJobsTotalsByCurrency(predicate);
    return Object.entries(t).filter(([,v])=>v>0).map(([c,v])=>fmt(v)+" "+c).join(" · ")||"—";
  }
  // ── الأرقام المالية الجديدة، مبنية على حالة الـ Job نفسها بدل القيمة التقديرية ──
  // 1) إجمالي تعاقدات مكسوبة فعلياً = كل الـ Jobs المعتمدة (Approved)، بغض النظر عن حالة العميل
  function approvedJobsTotals(predicate){
    const t={EGP:0,SAR:0,USD:0};
    leads.filter(predicate||(()=>true)).forEach(l=>{
      jobsOf(l).filter(isApprovedJob).forEach(j=>{const c=j.currency||"EGP";t[c]=(t[c]||0)+(Number(j.value)||0);});
    });
    return t;
  }
  // 2) عقود متوقعة من عملاء مكسوبين = Jobs غير معتمدة (Pending) × نسبتها، بس لعملاء حالتهم won
  function pendingJobsFromWonTotals(){
    const t={EGP:0,SAR:0,USD:0};
    leads.filter(l=>l.status==="won").forEach(l=>{
      jobsOf(l).filter(j=>!isApprovedJob(j)).forEach(j=>{
        const c=j.currency||"EGP"; t[c]=(t[c]||0)+(Number(j.value)||0)*(jobProbability(j)/100);
      });
    });
    return t;
  }
  // 3) إجمالي الـ Forecast = (Jobs غير معتمدة لعملاء won × نسبتها) + (القيمة التقديرية لعملاء الـ Pipeline النشطة × احتمالية مرحلتهم)
  function fullForecastTotals(){
    const t={EGP:0,SAR:0,USD:0};
    leads.forEach(l=>{
      if(l.status==="won"){
        jobsOf(l).filter(j=>!isApprovedJob(j)).forEach(j=>{
          const c=j.currency||"EGP"; t[c]=(t[c]||0)+(Number(j.value)||0)*(jobProbability(j)/100);
        });
      } else if(isActive(l)&&l.value&&Number(l.value)>0){
        const st=stById(l.status), pr=(st.prob||0)/100, c=l.currency||"EGP";
        t[c]=(t[c]||0)+(Number(l.value)||0)*pr;
      }
    });
    return t;
  }
  function totalsTextFrom(totalsObj){
    return Object.entries(totalsObj).filter(([,v])=>v>0).map(([c,v])=>fmt(Math.round(v))+" "+c).join(" · ")||"—";
  }
  // ── إحصائية: معدل تحويل نوع Job لنوع تاني (حقيقي، بيتحدث تلقائياً مع أي تعديل) ──
  // بيحسب: من كل العملاء اللي عندهم Job بعنوان معيّن (مصدر)، كام واحد فيهم عنده كمان Job بعنوان مختلف (هدف)
  function jobTransitionStats(){
    const withJobs=leads.filter(l=>jobsOf(l).length>0);
    const titleCount={}; // كام عميل عنده كل عنوان Job
    const pairCount={}; // كام عميل عنده عنوانين (from→to) مع بعض
    withJobs.forEach(l=>{
      const titles=[...new Set(jobsOf(l).map(j=>(j.title||"").trim()).filter(Boolean))];
      titles.forEach(t=>titleCount[t]=(titleCount[t]||0)+1);
      for(let i=0;i<titles.length;i++)for(let j=0;j<titles.length;j++){
        if(i===j)continue;
        const key=titles[i]+"→"+titles[j];
        pairCount[key]=(pairCount[key]||0)+1;
      }
    });
    const rows=Object.entries(pairCount).map(([key,count])=>{
      const [from,to]=key.split("→");
      const base=titleCount[from]||1;
      return {from,to,count,base,pct:Math.round(count/base*100)};
    }).sort((a,b)=>b.count-a.count);
    return rows;
  }
  // ── Pie chart بـ SVG خام، بدون مكتبة خارجية ──
  const PIE_PALETTE=["#8F4023","#3E6F73","#B08838","#6B8F5A","#7C6BA8","#C97A7A","#4A6076","#B08838","#5A8F7C","#A85A7C"];
  function svgPieChart(data,size){
    size=size||130;
    const total=data.reduce((s,d)=>s+d.value,0);
    if(!total)return "";
    const r=size/2, cx=r, cy=r;
    let angle=-90; // نبدأ من أعلى
    const slices=data.map((d,i)=>{
      const frac=d.value/total, sweep=frac*360;
      const x1=cx+r*Math.cos(angle*Math.PI/180), y1=cy+r*Math.sin(angle*Math.PI/180);
      angle+=sweep;
      const x2=cx+r*Math.cos(angle*Math.PI/180), y2=cy+r*Math.sin(angle*Math.PI/180);
      const large=sweep>180?1:0;
      const color=PIE_PALETTE[i%PIE_PALETTE.length];
      if(data.length===1) return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
      return `<path d="M${cx},${cy} L${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="${color}"/>`;
    }).join("");
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${slices}</svg>`;
  }
  function pieWithLegend(data,size){
    const total=data.reduce((s,d)=>s+d.value,0);
    if(!total)return "";
    const legend=data.map((d,i)=>`<div class="pie-legend-item"><span class="pie-legend-dot" style="background:${d.color||PIE_PALETTE[i%PIE_PALETTE.length]}"></span><span>${esc(d.label)}</span><span class="muted num" style="margin-inline-start:auto">${d.value} (${Math.round(d.value/total*100)}%)</span></div>`).join("");
    return `<div class="pie-wrap">${svgPieChart(data)}<div class="pie-legend">${legend}</div></div>`;
  }
  // خريطة تحويل الحالات القديمة للجديدة (backward compatibility)
  const LEGACY_STATUS={contacted_ans:"contacted",contacted_no:"no_answer"};
  const normStatus=k=>LEGACY_STATUS[k]||k||"new";
  // SLA: هل العميل متأخر في مرحلته الحالية؟
  // القاعدة: لو فيه ميعاد مجدول (نتيجة معاينة/ميتنج محدد، أو تأجيل On Hold) في المستقبل، الـ SLA يتجمّد لحد الميعاد ده
  function stageOverdue(l){
    if(!isActive(l))return null;
    const st=stById(normStatus(l.status));
    if(!st||!st.sla)return null;
    // لو فيه تاريخ متابعة/ميعاد مستقبلي محدد، هو ده المرجع بدل الـ SLA الثابت
    if(l.nextFollowUp){
      const sched=new Date(l.nextFollowUp+"T23:59:59").getTime();
      if(sched>Date.now()) return null; // لسه ماوصلش الميعاد المحدد — مش متأخر
      // الميعاد فات ومحصلش تحديث حالة → دلوقتي يبقى متأخر بعدد الأيام اللي فاتت
      const overDays=Math.floor((Date.now()-sched)/864e5);
      if(overDays>0) return{days:overDays,sla:0,over:overDays,hint:isEn()?"Scheduled date passed with no update":"الميعاد المحدد فات من غير تحديث",stage:L(st),scheduled:true};
      return null;
    }
    const since=l.stageChangedAt||lastTs(l)||l.updatedAt||l.createdAt||0;
    if(!since)return null;
    const days=Math.floor((Date.now()-since)/864e5);
    if(days>st.sla)return{days,sla:st.sla,over:days-st.sla,hint:LH(st),stage:L(st)};
    return null;
  }
  // ── أسباب الإلغاء (معايير CRM احترافية) — k هو نفس النص العربي الأصلي (مفتاح ثابت متوافق مع بيانات قديمة) ──
  const CANCEL_REASONS=[
    {k:"الميزانية أقل من نطاق أسعارنا",e:"Budget below our pricing range"},
    {k:"العميل أجّل المشروع لوقت لاحق",e:"Client postponed the project"},
    {k:"المشروع اتلغى من أساسه",e:"Project cancelled entirely"},
    {k:"نطاق العمل مش من تخصصنا",e:"Scope isn't our specialty"},
    {k:"الموقع الجغرافي بعيد / غير مجدي",e:"Location too far / not viable"},
    {k:"مفيش رد بعد محاولات متكررة",e:"No response after repeated attempts"},
    {k:"بيانات التواصل غلط أو غير صحيحة",e:"Invalid or incorrect contact info"},
    {k:"العميل مكرر (Duplicate)",e:"Duplicate lead"},
    {k:"استفسار عام مش طلب فعلي",e:"General inquiry, not a real request"},
    {k:"العميل اختار جهة تانية",e:"Client chose another firm"},
    {k:"خلاف على شروط التعاقد",e:"Disagreement on contract terms"},
    {k:"أخرى — مذكورة في الملاحظات",e:"Other — see notes"}];
  const LOST_REASONS=[
    {k:"السعر أعلى من ميزانية العميل",e:"Price above client's budget"},
    {k:"منافس قدّم سعر أفضل",e:"Competitor offered a better price"},
    {k:"منافس قدّم تصميم/عرض أقوى",e:"Competitor offered a stronger design/proposal"},
    {k:"مدة التنفيذ أطول من المطلوب",e:"Execution timeline too long"},
    {k:"بطء في الرد من جانبنا",e:"Slow response from our side"},
    {k:"العميل مرتاحش للتعامل",e:"Client wasn't comfortable with the process"},
    {k:"شروط الدفع مش مناسبة",e:"Payment terms not suitable"},
    {k:"العميل أجّل القرار لأجل غير مسمى",e:"Client postponed the decision indefinitely"},
    {k:"مفيش رد بعد إرسال العرض",e:"No response after sending the proposal"},
    {k:"أخرى — مذكورة في الملاحظات",e:"Other — see notes"}];
  const reasonLabel=r=>isEn()?(r.e||r.k):r.k;
  // ── ربط الأسباب القديمة (من نسخ سابقة) بأقرب سبب في القائمة الحالية — عشان التقرير يجمّعهم صح ──
  const LEGACY_CANCEL_REASON={
    "متابعة طويلة دون رد":"مفيش رد بعد محاولات متكررة",
    "مذكور في الملاحظات":"أخرى — مذكورة في الملاحظات",
    "الموقع الجغرافي غير مناسب":"الموقع الجغرافي بعيد / غير مجدي",
    "المشروع غير مناسب للشركة":"نطاق العمل مش من تخصصنا",
    "الميزانية غير مناسبة":"الميزانية أقل من نطاق أسعارنا",
    "أخرى":"أخرى — مذكورة في الملاحظات"};
  const LEGACY_LOST_REASON={
    "السعر أعلى من التوقعات":"السعر أعلى من ميزانية العميل",
    "العميل لم يرد نهائيًا":"مفيش رد بعد إرسال العرض",
    "اختار منافس آخر":"منافس قدّم سعر أفضل",
    "العميل أجّل القرار":"العميل أجّل القرار لأجل غير مسمى",
    "تغيّر متطلبات العميل":"مدة التنفيذ أطول من المطلوب",
    "بطء في الرد من جانبنا":"بطء في الرد من جانبنا",
    "أخرى":"أخرى — مذكورة في الملاحظات"};
  const cancelReasonDisplay=v=>{if(!v)return"";const norm=LEGACY_CANCEL_REASON[v]||v;const f=CANCEL_REASONS.find(r=>r.k===norm||r.e===norm);return f?reasonLabel(f):v;};
  const lostReasonDisplay=v=>{if(!v)return"";const norm=LEGACY_LOST_REASON[v]||v;const f=LOST_REASONS.find(r=>r.k===norm||r.e===norm);return f?reasonLabel(f):v;};
  // ── مستوى الميزانية (لتقرير التسويق) ──
  const BUDGET_FIT=[
    {k:"above",t:"فوق البدجت",e:"Above budget",c:"#5C7355"},
    {k:"in",t:"في البدجت",e:"In budget",c:"#3E6F73"},
    {k:"below",t:"تحت البدجت",e:"Below budget",c:"#B08838"},
    {k:"unknown",t:"غير محدد",e:"Unknown",c:"#8A8079"}];
  // قوالب رسائل المتابعة (واتساب). المتغيرات: {name} الاسم الأول · {about} " بخصوص <المشروع>" (أو فاضي) · {rel} زي about بس بصياغة "relevant to your" في الإنجليزي
  const TEMPLATES=[
    {k:"followup_quote",n:"متابعة — عرض سعر/تفاوض",t:"أهلاً {name}، معاك فريق Plinth & Partners. حبيت أتأكد إن عرض السعر{about} وصلك وأجاوب على أي استفسار. تحب نتكلم مكالمة سريعة النهارده أو بكرة؟",e:"Hello {name}, this is Plinth & Partners. I wanted to check that our proposal{about} reached you and answer any questions. Would a quick call today or tomorrow work?"},
    {k:"followup_new",n:"متابعة — جديد/مردّش",t:"أهلاً {name}، معاك فريق Plinth & Partners. وصلنا طلبك{about}. إمتى يناسبك نتكلم ٥ دقايق نفهم احتياجك؟",e:"Hello {name}, this is Plinth & Partners. We received your inquiry{about}. When is a good time for a quick 5-minute call?"},
    {k:"followup_default",n:"متابعة — باقي المراحل",t:"أهلاً {name}، معاك فريق Plinth & Partners. كنا اتكلمنا قبل كده{about} وحبيت أطمّن لو لسه مهتم نكمل. أرتّب لك الخطوة الجاية (معاينة / عرض سعر)؟",e:"Hello {name}, this is Plinth & Partners. Following up on our earlier conversation{about} — are you still planning to move forward? Happy to arrange the next step (site visit / proposal)."},
    {k:"intro",n:"تعريف بالشركة",t:"أهلاً {name}، معاك فريق Plinth & Partners — استوديو تصميم داخلي وتنفيذ وتنسيق مواقع في القاهرة والرياض. حبينا نعرّفك بأعمالنا{about}.",e:"Hello {name}, this is Plinth & Partners — an interior design, fit-out and landscape studio with offices in Cairo and Riyadh. We'd love to share our work{rel}."},
    {k:"reengage",n:"إعادة تواصل",t:"أهلاً {name}، معاك فريق Plinth & Partners. كنت تواصلت معانا قبل كده{about}. لسه مهتم؟ يسعدنا نعرض عليك آخر أعمالنا ونرتّب الخطوة الجاية.",e:"Hello {name}, this is Plinth & Partners. You reached out to us earlier{about}. Are you still interested? We'd be happy to share our latest work and arrange the next step."}];
  const TEMPLATES_DEF=JSON.parse(JSON.stringify(TEMPLATES));
  const TPL_VARS=["name","about","rel","project"];
  const bfById=k=>BUDGET_FIT.find(b=>b.k===k);
  const MEETING_TYPES=[
    {k:"site_visit",t:"معاينة موقع",e:"Site Visit",i:"📍"},
    {k:"meeting",t:"ميتنج (مكتب/أونلاين)",e:"Meeting (office/online)",i:"🗓"}];
  const mtById=k=>MEETING_TYPES.find(m=>m.k===k);
  const QUALITY=[
    {k:"interested",t:"مهتم",e:"Interested",c:"#5C7355"},
    {k:"potential",t:"محتمل",e:"Potential",c:"#B08838"},
    {k:"opportunity",t:"فرصة",e:"Opportunity",c:"#2F7D8C"},
    {k:"not_interested",t:"غير مهتم",e:"Not interested",c:"#7C7C8A"},
    {k:"unsuitable",t:"غير مناسب",e:"Not a fit",c:"#8A8079"},
    {k:"invalid",t:"خاطئ (بيانات غلط)",e:"Invalid data",c:"#9A4B4B"}];
  const qById=k=>QUALITY.find(q=>q.k===k);
  // تصنيف الجودة بقى أوصاف متعددة (Tags): مهتم + محتمل + فرصة / غير مهتم / غير مناسب — منفصل تمامًا عن حالة الـ Pipeline
  const POS_Q=["interested","potential","opportunity"], NEG_Q=["not_interested","unsuitable","invalid"];
  const qTags=l=>Array.isArray(l.qualityTags)?l.qualityTags:(l.quality?[l.quality]:[]);
  const qHas=(l,k)=>qTags(l).includes(k);
  const qPositive=l=>l.status!=="dead_pool"&&qTags(l).some(k=>POS_Q.includes(k));
  const qPrimary=tags=>["opportunity","potential","interested","not_interested","unsuitable","invalid"].find(k=>tags.includes(k))||null;
  const qChips=(l,cls,fs)=>qTags(l).map(qById).filter(Boolean).map(q=>`<span class="${cls}" style="background:${q.c}1A;color:${q.c}${fs?";font-size:"+fs:""}">${esc(L(q))}</span>`).join("");
  const SOURCES=[
    {k:"campaign",t:"كامبين سوشيال ميديا",e:"Social Campaign",i:"📣",camp:true},
    {k:"whatsapp",t:"واتساب مباشر",e:"Direct WhatsApp",i:"💬"},
    {k:"instagram_dm",t:"رسالة انستجرام",e:"Instagram DM",i:"📷"},
    {k:"company_call",t:"اتصال على جوال الشركة",e:"Company Phone Call",i:"📞"},
    {k:"referral",t:"Referral",e:"Referral",i:"🤝"},
    {k:"existing",t:"Existing Client",e:"Existing Client",i:"⭐"},
    {k:"broker",t:"Broker",e:"Broker",i:"🏢"},
    {k:"linkedin",t:"LinkedIn",e:"LinkedIn",i:"in"}];
  const SERVICES=[
    {k:"تصميم داخلي",e:"Interior Design"},{k:"تصميم لاند سكيب",e:"Landscape Design"},{k:"تصميم معماري",e:"Architectural Design"},
    {k:"تشطيب Core & Shell",e:"Core & Shell Finishing"},{k:"ديكور و ستايلنج",e:"Decor & Styling"},{k:"أثاث",e:"Furniture"},
    {k:"Renovation",e:"Renovation"},{k:"Turnkey",e:"Turnkey"},{k:"مخططات هندسية",e:"Engineering Plans"},{k:"شوب درووينج",e:"Shop Drawings"}];
  const svcLabel=s=>isEn()?(s.e||s.k):s.k;
  const svcDisplayByKey=k=>{const f=SERVICES.find(s=>s.k===k);return f?svcLabel(f):k;};
  const CATS={
    residential:{t:"سكني",e:"Residential",subs:["فيلا","تاون هاوس","توين هاوس","دوبلكس","شقة","روف","بيزمنت"]},
    hospitality:{t:"Hospitality",e:"Hospitality",subs:["فندق","منتجع","مطعم / كافيه","قاعة أفراح","نادي","أخرى"]},
    commercial:{t:"تجاري",e:"Commercial",subs:["محل / متجر","شوروم","مول / مركز تجاري","عيادة","صيدلية","أخرى"]},
    office:{t:"إداري",e:"Office",subs:["مكتب","مقر شركة","Co-working","أخرى"]},
    b2b:{t:"تعامل B2B",e:"B2B",subs:["مطوّر عقاري","مقاول","مكتب استشاري / تصميم","مورّد","أخرى"]}};
  const catLabel=k=>{const c=CATS[k];if(!c)return k;return isEn()?(c.e||c.t):c.t;};
  // ترجمة الأنواع الفرعية (subs) — النص العربي يفضل الـ key الثابت المحفوظ، الترجمة للعرض بس
  const SUB_EN={"فيلا":"Villa","تاون هاوس":"Townhouse","توين هاوس":"Twin house","دوبلكس":"Duplex","شقة":"Apartment","روف":"Roof","بيزمنت":"Basement",
    "فندق":"Hotel","منتجع":"Resort","مطعم / كافيه":"Restaurant / Café","قاعة أفراح":"Wedding Hall","نادي":"Club","أخرى":"Other",
    "محل / متجر":"Shop / Store","شوروم":"Showroom","مول / مركز تجاري":"Mall / Shopping Center","عيادة":"Clinic","صيدلية":"Pharmacy",
    "مكتب":"Office","مقر شركة":"HQ","مطوّر عقاري":"Real Estate Developer","مقاول":"Contractor","مكتب استشاري / تصميم":"Consulting / Design Firm","مورّد":"Supplier"};
  const subLabel=s=>isEn()?(SUB_EN[s]||s):s;
  const OWNERS_META=[
    {k:"عمرو",e:"Amr Badra"},{k:"عبدالله",e:"Abdullah El Nashwan"},{k:"كريم",e:"Kareem Tarrad"},{k:"أحمد",e:"Ahmed El-Sawah"},{k:"هاجر",e:"Hajer Mekky"}];
  const OWNERS=OWNERS_META.map(o=>o.k);
  const ownerLabel=k=>{const f=OWNERS_META.find(o=>o.k===k);return f?(isEn()?f.e:f.k):k;};
  const PIPELINE=["new","no_answer","contacted","qualified","site_visit","pricing","quoted","negotiation","won"];

  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const stById=k=>STATUSES.find(s=>s.k===(LEGACY_STATUS[k]||k))||STATUSES[0];
  const srcById=k=>SOURCES.find(s=>s.k===k);
  const fmt=n=>(Number(n)||0).toLocaleString("en-US");
  const todayStr=()=>new Date().toISOString().slice(0,10);
  const nowHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");};
  const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  let leads=[], campaigns=[], formServices=[], detailTab="timeline", currentDetailId=null, detailOpenSections={};
  const VIEW=/[?&]view=1/.test(location.search);
  let db=null, auth=null, ready=false;
  let currentUser=null, currentRole=null, currentUserName=null;
  let actualRole=null; // الدور الحقيقي دايماً — يُستخدم لتحديد هل ينفع View As أصلاً
  const ROLES={super_admin:"Super Admin",admin:"Admin",sales:"Sales",marketing:"Marketing",viewer:"Viewer"};
  const isLimited=()=>currentRole==="sales"||currentRole==="marketing";
  const canWrite=()=>currentRole==="super_admin"||currentRole==="admin"||currentRole==="sales"||currentRole==="marketing";
  const canAddNotes=()=>currentRole==="super_admin"||currentRole==="admin"||currentRole==="sales";
  // ملكية العميل: Sales/Marketing يقدروا يعدّلوا/يسجّلوا تواصل بس على العملاء المسؤولين عنهم. Admin/Super Admin دايماً 100%
  function isMyLead(l){
    if(isAdmin())return true; // Admin و Super Admin دايماً عندهم صلاحية كاملة على أي عميل
    if(!l||!l.owner)return true; // عميل بدون مسؤول محدد — مسموح للكل يتصرف فيه لحد ما يتحدد
    // قارن اسم المستخدم الحالي (بالعربي أو الإنجليزي) مع الـ key العربي الثابت للمسؤول المسجّل على العميل
    const meta=OWNERS_META.find(o=>o.k===l.owner);
    if(!meta)return l.owner===currentUserName; // مسؤول قديم غير معروف فى القائمة — قارنه حرفياً
    return currentUserName===meta.k || currentUserName===meta.e;
  }
  function canAddNotesTo(l){ return canAddNotes() && isMyLead(l); }
  function canModifyLead(l){ return canEdit() || (canWrite() && isMyLead(l) && currentRole!=="marketing"); }
  const canDelete=()=>currentRole==="super_admin"||currentRole==="admin";
  const canEdit=()=>currentRole==="super_admin"||currentRole==="admin";
  const canBackup=()=>currentRole==="super_admin"||currentRole==="admin";
  const canExport=()=>currentRole==="super_admin"||currentRole==="admin";
  const canSeeValue=()=>currentRole==="super_admin"||currentRole==="admin";
  const canSeeReferral=()=>currentRole==="super_admin"||currentRole==="admin";
  const isAdmin=()=>currentRole==="super_admin"||currentRole==="admin";
  const isSuperAdmin=()=>currentRole==="super_admin";
