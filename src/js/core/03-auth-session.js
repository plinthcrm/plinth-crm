  // ---- Rate limiting لمحاولات الدخول الفاشلة (حماية من Brute-force) ----
  const LOGIN_LOCK_KEY="crm:loginAttempts";
  function getLoginAttempts(){try{return JSON.parse(localStorage.getItem(LOGIN_LOCK_KEY)||"{}");}catch(e){return{};}}
  function saveLoginAttempts(d){try{localStorage.setItem(LOGIN_LOCK_KEY,JSON.stringify(d));}catch(e){}}
  function checkLoginLock(email){
    const all=getLoginAttempts(), rec=all[email];
    if(!rec)return null;
    if(rec.lockedUntil&&Date.now()<rec.lockedUntil)return Math.ceil((rec.lockedUntil-Date.now())/1000);
    return null;
  }
  function recordFailedLogin(email){
    const all=getLoginAttempts();
    const rec=all[email]||{count:0};
    rec.count=(rec.count||0)+1;
    // تصاعدي: 3 محاولات = 30 ثانية، 5 = دقيقتين، 7+ = 10 دقايق
    if(rec.count>=7) rec.lockedUntil=Date.now()+10*60*1000;
    else if(rec.count>=5) rec.lockedUntil=Date.now()+2*60*1000;
    else if(rec.count>=3) rec.lockedUntil=Date.now()+30*1000;
    all[email]=rec; saveLoginAttempts(all);
    return rec;
  }
  function clearLoginAttempts(email){const all=getLoginAttempts();delete all[email];saveLoginAttempts(all);}
