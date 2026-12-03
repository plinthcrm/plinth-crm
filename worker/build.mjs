// يركّب worker.js واحد (للصق في محرر Cloudflare) من الـ Worker الحالي + طبقة الأدوات.
// الاستخدام: node worker/build.mjs  → worker/dist/worker.js
import fs from "node:fs";
const rd=(p)=>fs.readFileSync(new URL(p,import.meta.url),"utf8");
const strip=(s)=>s.replace(/^export\s+(async\s+)?/gm,(m,a)=>a||"").replace(/^export default /gm,"export default ");
let base=rd("./src/worker.base.js").replace(/\r\n/g,"\n");
const hook=`      if (url.pathname.startsWith("/tool/")) {
        const fsx = makeFirestore({ projectId: env.FIREBASE_PROJECT_ID, getToken: () => googleAccessToken(env) });
        const r = await handleToolRequest(request, {
          verifyToken: makeVerifyToken({ verifyIdToken: verifyFirebaseIdToken, firestore: fsx, projectId: env.FIREBASE_PROJECT_ID }),
          firestore: fsx,
          audit: makeAudit({ firestore: fsx, toFieldsFn: toFields }),
        });
        if (r) return cors(env, r);
      }
`;
const anchor='      if (url.pathname.startsWith("/admin/")) return handleAdmin(url, request, env);\n';
if(!base.includes(anchor))throw new Error("anchor not found in worker.base.js");
base=base.replace(anchor,anchor+hook);
const out=base+"\n\n// ================= طبقة الأدوات (المرحلة 1) =================\n"+strip(rd("./src/tools/registry.js"))+"\n"+strip(rd("./src/adapters.js"))+"\n";
fs.mkdirSync(new URL("./dist/",import.meta.url),{recursive:true});
fs.writeFileSync(new URL("./dist/worker.js",import.meta.url),out);
console.log("worker/dist/worker.js",out.length,"bytes");
