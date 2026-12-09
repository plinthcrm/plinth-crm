"""اختبار تشغيل كامل للصفحة المبنية (dist/index.html) بـ Firebase وهمي.
تشغيل: node tools/build.mjs && python3 tests/smoke/smoke.py"""
import json, sys, threading, http.server, socketserver, os, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(os.path.join(ROOT,"dist"))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.TCPServer(("127.0.0.1",0),Q);port=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(os.path.join(ROOT,"tests/smoke/mock-firebase.js"),encoding="utf-8").read()
capi=[];errors=[];fails=[]
def check(name,cond,extra=""):
    print(("PASS " if cond else "FAIL ")+name,extra)
    if not cond:fails.append(name)
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context();pg=ctx.new_page()
    pg.on("pageerror",lambda e:errors.append(str(e)))
    def route(r):
        u=r.request.url
        if "gstatic.com/firebasejs" in u:return r.fulfill(body=MOCK,content_type="application/javascript")
        if "cdnjs" in u:return r.fulfill(body="window.XLSX={};",content_type="application/javascript")
        if "workers.dev" in u:
            capi.append({"url":u,"auth":r.request.headers.get("authorization"),"body":json.loads(r.request.post_data or "{}")})
            return r.fulfill(status=200,body='{"ok":true}',content_type="application/json",headers={"access-control-allow-origin":"*"})
        if u.startswith("http://127.0.0.1"):return r.continue_()
        return r.fulfill(body="",content_type="text/css")
    ctx.route("**/*",route)
    SEED={"users":{"u1":{"role":"super_admin","name":"عمرو","email":"amrbadra1@gmail.com"}},
     "leads":{"a1":{"id":"a1","name":"Ahmed Test","phone":"+201001112223","status":"new","source":"whatsapp","createdAt":1,"notes":[],"updatedAt":1},
              "a2":{"id":"a2","name":"Sara Test","phone":"+201002223334","status":"contacted","source":"campaign","createdAt":1,"notes":[],"updatedAt":1}},
     "meta_leads_inbox":{"999111":{"leadgen_id":"999111","full_name":"Meta Person","phone":"+201555555555","email":"m@x.com","campaign_id":"c1","campaign_name":"Camp 1","adset_name":"AS","ad_name":"AD","platform":"ig","city":"Cairo","answers":{"type":"villa","budget":"5M"},"status":"new","created_time":"2026-12-03T10:00:00Z"},
                         "999222":{"leadgen_id":"999222","full_name":"Dup Person","phone":"+201001112223","email":"","platform":"fb","answers":{"q":"a"},"status":"new","created_time":"2026-12-03T10:05:00Z"}}}
    pg.add_init_script("window.__SEED="+json.dumps(SEED)+";")
    pg.goto(f"http://127.0.0.1:{port}/index.html")
    pg.wait_for_function("document.querySelectorAll('.lead').length>0",timeout=15000)
    time.sleep(3)
    st=pg.evaluate("()=>JSON.parse(JSON.stringify({leads:window.__store.leads,inbox:window.__store.meta_leads_inbox,events:window.__store.events||{},campaigns:window.__store.campaigns||{}}))")
    check("الصفحة اشتغلت بدون أخطاء JS",not errors,str(errors[:3]))
    check("الليد الجديد من ميتا اتعمل","m999111" in st["leads"])
    ml=st["leads"].get("m999111",{})
    check("الحقول: metaLeadgenId وextId والمنصة",ml.get("metaLeadgenId")=="999111" and ml.get("extId")=="999111" and ml.get("platform")=="IG")
    check("الإجابات اتحطت في ملاحظة",any("villa" in n.get("text","") for n in ml.get("notes",[])))
    check("نوع المشروع اتعرف من الإجابات",ml.get("projectSubtype")=="فيلا")
    check("الـ inbox اتحدّث imported + crmLeadId",st["inbox"]["999111"]["status"]=="imported" and st["inbox"]["999111"]["crmLeadId"]=="m999111")
    check("ليد مكرر (نفس الرقم) اتدمج في الليد الحالي",st["inbox"]["999222"]["crmLeadId"]=="a1" and st["inbox"]["999222"].get("merged") is True and st["leads"]["a1"].get("metaLeadgenId")=="999222")
    check("مفيش ليد مكرر اتعمل","m999222" not in st["leads"])
    check("كامبين جديد اتسجل","c1" in st["campaigns"])
    lead_calls=[c for c in capi if c["body"].get("event_name")=="Lead"]
    check("CAPI: حدث Lead اتبعت للـ Worker (ليد ميتا واحد بس، الدمج مبيبعتش)",len(lead_calls)==1 and lead_calls[0]["body"]["leadgen_id"]=="999111",str(capi))
    check("CAPI: التوكن في Authorization",lead_calls and lead_calls[0]["auth"]=="Bearer TEST_TOKEN")
    check("CAPI: crm_lead_id صح",lead_calls and lead_calls[0]["body"]["crm_lead_id"]=="m999111")
    ev=list(st["events"].values())
    check("أحداث created اتكتبت بـ via=meta",len([e for e in ev if e["type"]=="created" and e["via"]=="meta"])==2,str([e["type"] for e in ev]))
    check("حدث meta (نجاح الإرسال) اتسجل",any(e["type"]=="meta" and e["data"].get("ok") for e in ev))
    check("حدث الأحداث فيه by و ts و leadId",all(e.get("by",{}).get("uid")=="u1" and e.get("ts") and e.get("leadId") for e in ev))
    # حدث من تعديل عادي (نجمة أولوية في الكانبان) → putLead → حدث field
    pg.evaluate("()=>{try{window.kbSetPriority({stopPropagation(){}},'a2',2);}catch(e){window.__err=String(e);}}")
    time.sleep(1.5)
    st2=pg.evaluate("()=>JSON.parse(JSON.stringify(window.__store.events))")
    pri=[e for e in st2.values() if e["type"]=="field" and e["data"].get("field")=="priority"]
    check("تعديل الأولوية اتسجل كحدث field",len(pri)==1 and pri[0]["leadId"]=="a2" and pri[0]["data"]["to"]=="2",str(pg.evaluate("()=>window.__err")))
    # ترحيل (dry-run)
    r=pg.evaluate("()=>window.__crmMigrateEvents({dryRun:true})")
    check("ترحيل dry-run بيرجع أرقام",isinstance(r,dict) and r["leads"]>=3 and r["toWrite"]>=3,str(r))
    r2=pg.evaluate("()=>window.__crmMigrateEvents({dryRun:false})")
    check("الترحيل الحقيقي بيرفض من غير تأكيد Backup",isinstance(r2,str) and "Backup" in r2)
    r3=pg.evaluate("()=>window.__crmMigrateEvents({dryRun:false,confirmBackup:true})")
    r4=pg.evaluate("()=>window.__crmMigrateEvents({dryRun:true})")
    check("الترحيل الحقيقي نجح ومعاد التشغيل بدون تكرار",r3.get("ok") and r4["toWrite"]==0,str(r3)+str(r4))
    # الإعدادات
    pg.evaluate("()=>{window.__store.settings=window.__store.settings||{};window.__store.settings.list_sources={items:[{k:'campaign',t:'سوشيال معدّل'}]};}")
    seed=pg.evaluate("()=>window.__crmSeedSettings({dryRun:true})")
    check("زرع الإعدادات dry-run",seed.get("dryRun") and "stages" in seed["lists"],str(seed))
    # لوحة الإعدادات
    vis=pg.evaluate("()=>getComputedStyle(document.getElementById('settingsTabBtn')).display")
    check("تبويب الإعدادات ظاهر للـ Super Admin",vis!="none",vis)
    pg.evaluate("()=>document.getElementById('settingsTabBtn').click()")
    time.sleep(0.5)
    rows=pg.evaluate("()=>document.querySelectorAll('#settingsBody input[type=text]').length")
    check("اللوحة اترسمت بمراحل",rows>=20,str(rows))
    pg.evaluate("()=>{window.stSet(0,'t','جديد معدّل');window.stSave();}")
    time.sleep(1.2)
    doc=pg.evaluate("()=>JSON.parse(JSON.stringify((window.__store.settings||{}).list_stages||null))")
    check("حفظ المراحل كتب settings/list_stages",doc and doc["items"][0]["t"]=="جديد معدّل",str(doc)[:200])
    aud=pg.evaluate("()=>JSON.stringify(Object.values(window.__store.audit||{}))")
    check("الحفظ اتسجل في audit",'settings:stages' in aud,aud[:200])
    pg.evaluate("()=>{window.stTabGo('quality');window.stSet(0,'ev','Disqualified');window.confirm=()=>true;window.stSave();}")
    time.sleep(1.2)
    q=pg.evaluate("()=>JSON.parse(JSON.stringify((window.__store.settings||{}).list_quality||null))")
    check("ربط حدث ميتا للجودة اتحفظ",q and q["items"][0].get("ev")=="Disqualified",str(q)[:160])
    pg.evaluate("()=>window.stTabGo('templates')")
    time.sleep(0.4)
    check("تاب الرسائل بيعرض 5 قوالب",pg.evaluate("()=>document.querySelectorAll('#settingsBody textarea').length")==10)
    pg.evaluate("()=>{window.stSet(4,'t','مرحبا {name} جديد{about}');window.stSave();}")
    time.sleep(1.2)
    tdoc=pg.evaluate("()=>JSON.parse(JSON.stringify((window.__store.settings||{}).list_templates||null))")
    check("حفظ قالب كتب settings/list_templates",tdoc and any(x["k"]=="reengage" and x["t"].startswith("مرحبا") for x in tdoc["items"]),str(tdoc)[:120])
    pg.evaluate("()=>{window.stSet(0,'t','نص فيه {unknown}');window.stSave();}")
    time.sleep(0.6)
    tdoc2=pg.evaluate("()=>JSON.parse(JSON.stringify((window.__store.settings||{}).list_templates||null))")
    check("متغير غير معروف بيترفض ومبيتحفظش",tdoc2 and not any("unknown" in x["t"] for x in tdoc2["items"]))
    pg.evaluate("()=>window.stTabGo('_sys')")
    time.sleep(0.4)
    sysTxt=pg.evaluate("()=>document.getElementById('settingsBody').innerText")
    check("تاب التكاملات والنظام بيفتح",("Worker" in sysTxt) and ("Disqualified" in sysTxt),sysTxt[:120])
    pg.evaluate("()=>window.stTabGo('stages')")
    time.sleep(0.3)
    check("الرجوع من تاب النظام للمراحل شغال",pg.evaluate("()=>document.querySelectorAll('#settingsBody input[type=text]').length")>=20)
    check("لا أخطاء JS بعد كل العمليات",not errors,str(errors[:3]))
    b.close()
srv.shutdown()
print("\n%d فشل"%len(fails) if fails else "\nكل الاختبارات نجحت")
sys.exit(1 if fails else 0)
