  /* ===== الإعدادات من قاعدة البيانات (المرحلة 1) =====
     كل قائمة في مستند settings/list_<name> = {items:[...]} . الكود بيدمجها فوق القيم الافتراضية المدمجة:
     التعديل والإضافة مسموحين، لكن أي مفتاح (k) موجود في الافتراضي مبيتمسحش أبداً.
     لو المستند مش موجود أو بايظ، النظام بيشتغل بالقيم المدمجة زي ما هو. */
  const CFG_LISTS={stages:()=>STATUSES,quality:()=>QUALITY,sources:()=>SOURCES,services:()=>SERVICES,lossReasons:()=>CANCEL_REASONS,budgetFit:()=>BUDGET_FIT,templates:()=>TEMPLATES};
  function cfgMerge(arr,items){
    if(!Array.isArray(items))return false;
    const used=new Set(),out=[];
    items.forEach(x=>{
      if(!x||typeof x!=="object"||!x.k||used.has(x.k))return;
      used.add(x.k);
      const d=arr.find(a=>a.k===x.k);
      out.push(d?Object.assign({},d,x):x);
    });
    arr.forEach(d=>{if(!used.has(d.k))out.push(d);});
    arr.splice(0,arr.length,...out);
    return true;
  }
  // طبقة عرض الصلاحيات: إخفاء تابات (pipeline/report) عن أدوار معينة. الافتراضي = الكل ظاهر. Admin وSuper Admin مبيتأثروش أبداً.
  const PERM_TABS=["pipeline","report"],PERM_ROLES=["sales","marketing","viewer"];
  let PERMS={tabs:{}};
  function permSanitize(d){
    const out={tabs:{}};
    PERM_TABS.forEach(t=>{out.tabs[t]={};PERM_ROLES.forEach(r=>{const v=d&&d.tabs&&d.tabs[t]&&d.tabs[t][r];if(v===false)out.tabs[t][r]=false;});});
    return out;
  }
  const permTabHidden=(tab,role)=>PERM_ROLES.includes(role)&&!!(PERMS.tabs[tab]&&PERMS.tabs[tab][role]===false);
  async function loadSettings(){
    try{
      const snap=await db.collection("settings").get();let n=0;
      snap.forEach(doc=>{
        if(doc.id==="permissions"){PERMS=permSanitize(doc.data()||{});n++;return;}
        const m=/^list_(.+)$/.exec(doc.id);if(!m||!CFG_LISTS[m[1]])return;
        const d=doc.data()||{};if(cfgMerge(CFG_LISTS[m[1]](),d.items))n++;
      });
      try{applyRoleUI();}catch(_){}
      if(n&&ready)renderAll();
    }catch(e){try{console.warn("settings load",e);}catch(_){}}
  }
  // زرع القيم الحالية في قاعدة البيانات (مرة واحدة، Super Admin بس): __crmSeedSettings({dryRun:true})
  window.__crmSeedSettings=async function(opts){
    opts=opts||{};const dry=opts.dryRun!==false;
    if(actualRole!=="super_admin")return "Super Admin only";
    const out={};
    for(const name of Object.keys(CFG_LISTS)){
      const items=JSON.parse(JSON.stringify(CFG_LISTS[name]()));out[name]=items.length;
      if(!dry){
        const ref=db.collection("settings").doc("list_"+name);
        const ex=await ref.get();if(ex.exists&&!opts.overwrite){out[name]+=" (موجود — اتخطّى)";continue;}
        await ref.set({items:items,schemaVersion:1,seededAt:Date.now(),by:currentUserName||""});
      }
    }
    return {dryRun:dry,lists:out};
  };
