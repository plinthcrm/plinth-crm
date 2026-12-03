// يحمّل ملفات المصدر (اللي بتشتغل جوه IIFE واحدة) في بيئة اختبار: أي اسم خارجي غير معرّف بيرجع stub.
import fs from "node:fs";
import path from "node:path";
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
export function load(files,names,stubs={},region){
  let code=files.map(f=>fs.readFileSync(path.join(root,"src/js",f),"utf8")).join("\n");
  if(region){const a=code.indexOf(region[0]),b=code.indexOf(region[1],a);if(a<0||b<0)throw new Error("region not found");code=code.slice(a,b);}
  const declared=new Set([...code.matchAll(/(?:^|[\s;{(,])(?:const|let|var|function|async function)\s+([A-Za-z_$][\w$]*)/gm)].map(m=>m[1]));
  const store=Object.assign({window:{},console,localStorage:{getItem(){return null;},setItem(){}},sessionStorage:{getItem(){return null;},setItem(){}}},stubs);
  const proxy=new Proxy(store,{
    has:(t,k)=>typeof k==="string"&&!declared.has(k)&&(k in t||/^[$A-Za-z_]/.test(k)&&!(k in globalThis)),
    get:(t,k)=>k===Symbol.unscopables?undefined:(k in t?t[k]:()=>{}),
    set:(t,k,v)=>{t[k]=v;return true;}
  });
  const fn=new Function("__g","with(__g){"+code+"\n;return {"+names.join(",")+"}}");
  return fn(proxy);
}
