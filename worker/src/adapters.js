// وصلات الأدوات بالـ Worker: قراءة Firestore (REST + service account) والتحقق من المستخدم ودوره.
// الدوال بتاخد اعتماداتها (getToken, fetchFn) عشان تتجرّب بدون شبكة.

export function fromValue(v){
  if(v==null)return null;
  if("nullValue" in v)return null;
  if("stringValue" in v)return v.stringValue;
  if("booleanValue" in v)return v.booleanValue;
  if("integerValue" in v)return Number(v.integerValue);
  if("doubleValue" in v)return v.doubleValue;
  if("timestampValue" in v)return v.timestampValue;
  if("arrayValue" in v)return (v.arrayValue.values||[]).map(fromValue);
  if("mapValue" in v)return fromFields(v.mapValue.fields||{});
  return null;
}
export function fromFields(f){const o={};for(const k of Object.keys(f||{}))o[k]=fromValue(f[k]);return o;}
export const toMs=(t)=>typeof t==="number"?t:(Date.parse(t)||0);

const lit=(v)=>typeof v==="boolean"?{booleanValue:v}:typeof v==="number"?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):{stringValue:String(v)};

export function makeFirestore({projectId,getToken,fetchFn=fetch}){
  const base=`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const auth=async()=>({Authorization:"Bearer "+await getToken(),"Content-Type":"application/json"});
  const idOf=(name)=>name.split("/").pop();
  const docOut=(d)=>({id:idOf(d.name),...fromFields(d.fields)});
  return {
    async getDoc(path){
      const r=await fetchFn(`${base}/${path}`,{headers:await auth()});
      if(r.status===404)return null;
      if(!r.ok)throw new Error("firestore get "+r.status);
      return docOut(await r.json());
    },
    async listCollection(col){
      const out=[];let token="";
      do{
        const r=await fetchFn(`${base}/${col}?pageSize=300${token?"&pageToken="+encodeURIComponent(token):""}`,{headers:await auth()});
        if(!r.ok)throw new Error("firestore list "+r.status);
        const j=await r.json();(j.documents||[]).forEach(d=>out.push(docOut(d)));token=j.nextPageToken||"";
      }while(token);
      return out;
    },
    // where بسيط (==) بس. الترتيب بيتم هنا في الكود عشان مانحتاجش فهرس مركّب في Firestore.
    async query(col,{where=[],orderBy,limit=100}={}){
      const filters=where.map(([f,op,v])=>{if(op!=="==")throw new Error("only == supported");return {fieldFilter:{field:{fieldPath:f},op:"EQUAL",value:lit(v)}};});
      const sq={from:[{collectionId:col}],...(filters.length?{where:filters.length===1?filters[0]:{compositeFilter:{op:"AND",filters}}}:{}),limit:1000};
      const r=await fetchFn(`${base}:runQuery`,{method:"POST",headers:await auth(),body:JSON.stringify({structuredQuery:sq})});
      if(!r.ok)throw new Error("firestore query "+r.status);
      let rows=(await r.json()).filter(x=>x.document).map(x=>docOut(x.document));
      if(orderBy){const[f,dir]=orderBy;rows.sort((a,b)=>(toMs(a[f])-toMs(b[f]))*(dir==="desc"?-1:1));}
      return rows.slice(0,limit);
    },
    async add(col,obj,toFieldsFn){
      const r=await fetchFn(`${base}/${col}`,{method:"POST",headers:await auth(),body:JSON.stringify({fields:toFieldsFn(obj)})});
      if(!r.ok)throw new Error("firestore add "+r.status);
    },
  };
}

// المستخدم = توكن Firebase صالح + مستند users/{uid} فيه role.
export function makeVerifyToken({verifyIdToken,firestore,projectId}){
  return async(request)=>{
    const a=request.headers.get("Authorization")||"";
    const u=await verifyIdToken(a.startsWith("Bearer ")?a.slice(7):"",projectId);
    if(!u)throw new Error("bad token");
    const doc=await firestore.getDoc("users/"+u.uid);
    if(!doc||!doc.role)throw new Error("no role");
    return {uid:u.uid,role:doc.role,name:doc.name||u.email||u.uid};
  };
}
// تسجيل استخدام الأداة (مين، أنهي أداة) — بنفس شكل سجل التعديلات الموجود.
export function makeAudit({firestore,toFieldsFn}){
  return async({tool,user,args})=>{
    try{await firestore.add("audit",{uid:user.uid,userName:user.name,action:"tool:"+tool,leadId:String((args&&(args.id||args.leadId))||""),leadName:"",detail:"via tool layer",ts:Date.now()},toFieldsFn);}catch(e){}
  };
}
