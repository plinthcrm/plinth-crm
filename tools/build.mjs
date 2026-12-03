// يبني dist/index.html من src/ — تجميع الملفات بالترتيب (نفس سلوك الملف الواحد القديم).
// الاستخدام: node tools/build.mjs [--env=staging] [--out=dist]
import fs from "node:fs";
import path from "node:path";
import {execSync} from "node:child_process";
const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),"..");
const arg=k=>(process.argv.find(a=>a.startsWith("--"+k+"="))||"").split("=")[1]||"";
const env=arg("env")||"production", outDir=path.resolve(root,arg("out")||"dist");
const rd=p=>fs.readFileSync(path.join(root,"src",p),"utf8");
const man=JSON.parse(rd("manifest.json"));
const join=a=>a.map(rd).join("\n");
const cfg=JSON.parse(rd("config/"+env+".json"));
if(Object.values(cfg).some(v=>String(v).includes("FILL_ME")))throw new Error("src/config/"+env+".json لسه فيه FILL_ME — املأ بيانات مشروع Firebase");
const pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
let sha=process.env.GITHUB_SHA||"";
if(!sha){try{sha=execSync("git rev-parse HEAD",{cwd:root}).toString().trim();}catch(e){}}
sha=sha.slice(0,7)||"local";
const ver="v"+pkg.version.replace(/\.0$/,"")+" · "+sha+(env==="production"?"":" · "+env.toUpperCase());
const envBlock=`<script>
  window.FIREBASE_CONFIG = ${JSON.stringify(cfg,null,2).replace(/\n/g,"\n  ")};
  window.__ENV = ${JSON.stringify(env)};
  window.__VERSION__ = ${JSON.stringify(ver)};
</script>`;
const label=`<div id="appVer" style="position:fixed;bottom:3px;inset-inline-start:8px;font:10px/1 monospace;opacity:.45;z-index:1;pointer-events:none">${ver}</div>`+
  (env==="production"?"":`<div style="position:fixed;top:0;left:0;right:0;height:4px;background:#E07B00;z-index:99999;pointer-events:none"></div>`);
let html=rd("index.template.html");
html=html.replace("@@ENV_BLOCK@@",()=>envBlock).replace("@@CSS@@",()=>join(man.css)).replace("@@CRM_JS@@",()=>join(man.crm)).replace("@@MK_JS@@",()=>join(man.marketing)).replace("@@VERSION_LABEL@@",()=>label);
fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,"index.html"),html);
console.log("built",path.relative(root,outDir)+"/index.html",html.length,"chars",ver);
