/* Firebase وهمي في الذاكرة لاختبار تشغيل الصفحة (مش جزء من التطبيق) */
(function(){
  if(window.firebase&&window.firebase.__mock)return;
  const pending=new Set();const store=JSON.parse(JSON.stringify(window.__SEED||{}));const listeners=[];let idc=0;
  const col=n=>store[n]||(store[n]={});
  const clone=o=>JSON.parse(JSON.stringify(o===undefined?null:o));
  const resolve=o=>{const r={};for(const k in o){const v=o[k];r[k]=(v&&v.__ts)?Date.now():(v&&typeof v==="object"&&!Array.isArray(v))?resolve(v):v;}return r;};
  const setPath=(o,p,v)=>{const ks=p.split(".");let c=o;ks.slice(0,-1).forEach(k=>{c[k]=c[k]||{};c=c[k];});c[ks[ks.length-1]]=v;};
  const snapOf=(n,f)=>{const docs=Object.keys(col(n)).filter(id=>!f||f(col(n)[id])).map(id=>({id,exists:true,data:()=>clone(col(n)[id]),metadata:{hasPendingWrites:pending.has(n+"/"+id)},ref:docRef(n,id)}));return {docs,empty:!docs.length,size:docs.length,forEach:cb=>docs.forEach(cb)};};
  const notify=n=>listeners.filter(l=>l.n===n).forEach(l=>setTimeout(()=>l.cb(snapOf(n,l.f)),0));
  function write(n,id,data,merge){const d=resolve(clone(data));col(n)[id]=merge?Object.assign(col(n)[id]||{},d):d;}
  function upd(n,id,obj){const cur=col(n)[id];if(!cur)throw new Error("not-found");Object.keys(obj).forEach(k=>setPath(cur,k,resolve({x:obj[k]}).x));}
  function docRef(n,id){return {id,path:n+"/"+id,get:async()=>({id,exists:!!col(n)[id],data:()=>clone(col(n)[id])}),
    set:async(d,o)=>{write(n,id,d,o&&o.merge);pending.add(n+"/"+id);notify(n);await new Promise(r=>setTimeout(r,20));pending.delete(n+"/"+id);},update:async o=>{upd(n,id,o);notify(n);},delete:async()=>{delete col(n)[id];notify(n);},
    onSnapshot:cb=>{setTimeout(()=>cb({id,exists:!!col(n)[id],data:()=>clone(col(n)[id])}),0);return()=>{};}};}
  const query=(n,f)=>({where:(k,op,v)=>query(n,x=>(!f||f(x))&&x[k]===v),orderBy:()=>query(n,f),limit:()=>query(n,f),
    get:async()=>snapOf(n,f),onSnapshot:(cb,err)=>{listeners.push({n,f,cb});setTimeout(()=>cb(snapOf(n,f)),0);return()=>{};}});
  const db={collection:n=>Object.assign(query(n),{doc:id=>docRef(n,id||("auto"+(++idc))),add:async d=>{const id="auto"+(++idc);write(n,id,d);notify(n);return docRef(n,id);}}),
    batch:()=>{const ops=[];return {set:(r,d,o)=>ops.push(()=>{const[n,id]=r.path.split("/");write(n,id,d,o&&o.merge);}),update:(r,o)=>ops.push(()=>{const[n,id]=r.path.split("/");upd(n,id,o);}),
      delete:r=>ops.push(()=>{const[n,id]=r.path.split("/");delete col(n)[id];}),commit:async()=>{ops.forEach(f=>f());new Set(ops.map(()=>0));Object.keys(store).forEach(notify);}};},
    runTransaction:async fn=>{const ops=[];const tx={get:async r=>r.get(),set:(r,d)=>ops.push(()=>{const[n,id]=r.path.split("/");write(n,id,d);}),update:(r,o)=>ops.push(()=>{const[n,id]=r.path.split("/");upd(n,id,o);})};
      const res=await fn(tx);ops.forEach(f=>f());Object.keys(store).forEach(notify);return res;}};
  const user={uid:"u1",email:"amrbadra1@gmail.com",getIdToken:async()=>"TEST_TOKEN"};
  const auth={currentUser:user,onAuthStateChanged:cb=>setTimeout(()=>cb(user),0),signOut:async()=>{},signInWithEmailAndPassword:async()=>({user})};
  const fs=()=>db;fs.FieldValue={serverTimestamp:()=>({__ts:true}),delete:()=>null,arrayUnion:(...a)=>a,increment:n=>n};fs.Timestamp={now:()=>Date.now()};
  window.firebase={__mock:true,initializeApp(){},firestore:fs,auth:()=>auth,apps:[1]};
  window.__store=store;
})();
