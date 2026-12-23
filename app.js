const OZ_G=31.1035, KARATS=[24,22,21,18];
/* 22k is in the list above but nothing records it yet, so every karat except 21 on this page is
   computed from the 21k price by purity. The page says so wherever such a number is shown. */
const KNOTE='عيار 18 و22 و24 محسوبين من عيار 21 بنسبة النقاء، سعر سوق مش أرخص محل.';
const $=id=>document.getElementById(id);
const fmt=(n,d=2)=>n==null||isNaN(n)?'--':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const S={src:{usd:null,oz:null},usd:null,usdAt:null,oz:null,ozAt:null,k:21,pm:'local',cm:'gold',gside:'f',prevOz:null,prevUsd:null,gold:[],fx:[],asset:'gold',tf:'d',cr:365,theme:'dark'};
try{S.theme=localStorage.getItem('theme')||'dark'}catch(e){}
document.documentElement.dataset.theme=S.theme;
async function j(u,t=15000){const c=new AbortController();const id=setTimeout(()=>c.abort(),t);try{const r=await fetch(u,{cache:'no-store',signal:c.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(id)}}
/* One numeral system on the page: Western digits everywhere, dates and clock times included.
   Month and weekday names stay Arabic; only the digits change. */
const NUMLOC=()=>I18N.lang==='en'?'en-GB':'ar-EG-u-nu-latn';
const AR=(d)=>new Date(d+'T00:00:00Z').toLocaleDateString(NUMLOC(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
/* a moment, to the minute, in Cairo time: used wherever the page says when a reading was taken */
const ARDT=(ms)=>new Date(ms).toLocaleString(NUMLOC(),{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit',hour12:I18N.lang==='en',timeZone:'Africa/Cairo'});
/* One clock for the whole page. Every reading here is a Cairo reading, so a time of day is Cairo time
   wherever it is printed. Before this, the header clock used the Cairo fallback while the ounce card and
   the local-market stamps used the device zone: on a device set to UTC the page showed two clocks two
   hours apart, and the same reading appeared in two different times. */
const CLOCK_TZ='Africa/Cairo';
const clockTime=ms=>{const c=cairoNow(ms);const h=c.h%12||12;const am=I18N.lang==='en'?(c.h<12?'AM':'PM'):(c.h<12?'صباحاً':'مساءً');return h+':'+String(c.mi).padStart(2,'0')+' '+am};
const clockStamp=ms=>{const c=cairoNow(ms);return c.d+'/'+c.mo+'/'+c.y+(I18N.lang==='en'?', ':'، ')+clockTime(ms)};
/* ---------- market calendar ---------- */
/* Gold and FX shut for the weekend. The rule is computed from the clock, never from a hard-coded list
   of days: closed from Saturday 00:00 Cairo to Monday 01:00 Cairo.
   HOLIDAYS is the market-holiday list. Refresh it once a year, and add any closure the market
   announces during the year. A date here means the whole Cairo day is closed. */
const HOLIDAYS=[
  '2027-01-07' /* Coptic Christmas, a market holiday in Egypt */
];
const WD_AR={Sun:'الأحد',Mon:'الاثنين',Tue:'الثلاثاء',Wed:'الأربعاء',Thu:'الخميس',Fri:'الجمعة',Sat:'السبت'};
const WD_BY_INDEX=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const WD_EN={Sun:'Sunday',Mon:'Monday',Tue:'Tuesday',Wed:'Wednesday',Thu:'Thursday',Fri:'Friday',Sat:'Saturday'};
const WD_BY_EN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function cairoNow(ms){
  const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false,weekday:'short'}).formatToParts(new Date(ms));
  const o={};for(const x of p)o[x.type]=x.value;
  return {y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,wd:o.weekday};
}
const isoOf=c=>c.y+'-'+String(c.mo).padStart(2,'0')+'-'+String(c.d).padStart(2,'0');
/* a trading day is Monday to Friday and not on the holiday list */
const isTradingDay=c=>c.wd!=='Sat'&&c.wd!=='Sun'&&HOLIDAYS.indexOf(isoOf(c))<0;
function marketState(ms=Date.now()){
  const c=cairoNow(ms||Date.now());
  /* Monday before 01:00 Cairo is still the weekend */
  return {open:isTradingDay(c)&&!(c.wd==='Mon'&&c.h<1),c};
}
/* The FX market runs from Sunday 22:00 UTC to Friday 22:00 UTC (Monday 00:00 to Saturday 00:00 Cairo).
   Outside that window the rate on screen is the last one before the close, not a live quote, and the
   page says so instead of stamping it with today's date and letting it read as fresh. */
function fxState(ms){
  const d=new Date(ms||Date.now());
  const wd=d.getUTCDay(),h=d.getUTCHours();
  const closed=(wd===5&&h>=22)||wd===6||(wd===0&&h<22);
  return {open:!closed};
}
/* when the market next opens, in words the page can print: «السوق يفتح الاثنين 1 صباحًا» */
function nextOpenText(ms){
  const t0=(ms||Date.now());
  for(let i=0;i<10;i++){
    const c=cairoNow(t0+i*864e5);
    if(isTradingDay(c))return I18N.lang==='en'?('Market opens '+WD_EN[c.wd]+' at 1 AM'):('السوق يفتح '+WD_AR[c.wd]+' 1 صباحًا');
  }
  return '';
}
const ARWD=(d)=>{const dt=new Date(d+'T00:00:00Z');return (I18N.lang==='en'?WD_BY_EN:WD_BY_INDEX)[dt.getUTCDay()]+' '+AR(d)};
const pct=(a,b)=>(b-a)/a*100;
const sgn=p=>'\u2066'+(p>=0?'+':'')+fmt(p,2)+'%\u2069';

/* ---------- load states ---------- */
/* Every number on this page is fetched fresh on each load, so the device remembers nothing between
   visits: on a failed fetch there is no last known number to keep on screen. This keeps the last one
   the visitor actually saw, with the moment it arrived, on the device only. Nothing leaves the browser. */
const LAST_KEY='last:spot',LAST_MAX_MS=24*3600e3;
/* The gold leg polls every 30s, so three minutes is six missed cycles. Tighter than that flags the
   source's own normal lag (gold-api's updatedAt already runs about a minute behind) and would make a
   healthy page look broken. USD updates once a day at the source, so it cannot drive a staleness call. */
const STALE_MS=3*60*1000;
/* a failed fetch retries on its own, backing off: 5s, 15s, then 60s for as long as it keeps failing */
const RETRY_MS=[5000,15000,60000];
const UI={state:'loading',lastOkAt:null,retryN:0,retryT:0,staleT:0,busy:false};
const uiTime=clockTime;
function saveLast(){
  try{if(S.oz==null||S.usd==null)return;
    localStorage.setItem(LAST_KEY,JSON.stringify({oz:S.oz,usd:S.usd,ozAt:S.ozAt?S.ozAt.getTime():null,usdAt:S.usdAt?S.usdAt.getTime():null,at:Date.now()}))}catch(e){}
}
function readLast(){
  try{const d=JSON.parse(localStorage.getItem(LAST_KEY)||'null');
    if(!d||!(d.oz>0)||!(d.usd>0)||!d.at)return null;
    /* a copy from a previous visit: past a day it is history, not "the last known number" */
    if(Date.now()-d.at>LAST_MAX_MS)return null;
    return d}catch(e){return null}
}
/* the one place the states are written, so the words and the instant agree whichever path got here */
function paintState(){
  const box=$('mfx'),bd=$('mfxb'),t=$('mfxt'),s=$('mfxs');
  if(!box)return;
  /* the instant the price was read, not the instant our fetch landed: the ounce card prints the same
     one, and two clocks a few seconds apart still read as broken */
  const when=S.ozAt?uiTime(S.ozAt.getTime()):(UI.lastOkAt?uiTime(UI.lastOkAt):'');
  let title='',sub='',badge='',warn=false;
  if(UI.state==='loading'){title='جاري جلب الأسعار الحية...';sub='لحظات والأسعار هتظهر.'}
  else if(UI.state==='refresh'){badge='جاري التحديث';sub=when?'آخر تحديث: '+when+' · بتوقيت القاهرة':''}
  /* failed and stale share one badge and one timestamp: only the sentence changes between them */
  else if(UI.state==='failed'){warn=true;badge='رقم قديم';title='تعذّر تحديث السعر دلوقتي';sub=when?'آخر رقم معروف من '+when+' — بنحاول تاني تلقائيًا.':''}
  else if(UI.state==='stale'){warn=true;badge='رقم قديم';sub=when?'السعر ده من '+when+' ومش محدّث.':''}
  else{
    const mkt=marketState();
    sub=when?(mkt.open?'آخر تحديث: '+when+' · بتوقيت القاهرة':'آخر إغلاق: '+ARWD(lastBarDate())+' · '+nextOpenText()):''
  }
  box.classList.toggle('warn',warn);
  bd.hidden=!badge;bd.textContent=badge;
  t.textContent=title;s.textContent=sub;
}
function setState(n){if(n===UI.state)return;UI.state=n;paintState()}
/* the number on screen is as fresh as the reading behind it, not as fresh as our last attempt */
function freshEnough(){const t=S.ozAt?S.ozAt.getTime():UI.lastOkAt;return !!t&&Date.now()-t<=STALE_MS}
function armStale(){clearTimeout(UI.staleT);UI.staleT=setTimeout(checkStale,STALE_MS)}
function checkStale(){
  if(UI.state==='loading'||UI.state==='failed')return;
  /* a poll still in flight is not staleness, and dropping the timer here would stop watching for it */
  if(UI.state==='refresh'){armStale();return}
  if(freshEnough()){if(UI.state==='stale')setState('ready');armStale();return}
  setState('stale')
}
function armRetry(){
  clearTimeout(UI.retryT);
  const wait=RETRY_MS[Math.min(UI.retryN,RETRY_MS.length-1)];
  UI.retryT=setTimeout(()=>{UI.retryN++;if(UI.busy){armRetry();return}refresh()},wait)
}

/* ---------- live ---------- */
async function loadGold(){const d=await j('https://api.gold-api.com/price/XAU',8000);const p=Number(d&&d.price);if(!Number.isFinite(p)||p<=0)throw new Error('bad');S.prevOz=S.oz;S.oz=p;S.ozAt=d.updatedAt?new Date(d.updatedAt):null;S.src.oz='live'}
async function loadUsd(){const d=await j('https://open.er-api.com/v6/latest/USD',8000);const v=Number(d&&d.rates&&d.rates.EGP);if(d.result!=='success'||!Number.isFinite(v)||v<=0)throw new Error('bad');S.prevUsd=S.usd;S.usd=v;S.usdAt=d.time_last_update_unix?new Date(d.time_last_update_unix*1000):null;S.src.usd='live';
/* the Gulf block reads its rates out of this same response, so the page carries one FX source and one clock */
if(window.GULF)GULF.take(d.rates)}
/* fallback: the Cloudflare Worker snapshot first (refreshed hourly, not tied to GitHub),
   then latest.json on the same origin as the last resort. Same field names in both. */
async function loadLatest(){
  let d=null;
  try{d=await j('https://gold-latest.muhammadfayez111.workers.dev/',8000)}catch(e){}
  if(!d){try{d=await j('latest.json',8000)}catch(e){}}
  if(!d)return;
  const u=Number(d&&d.usdEgp),o=Number(d&&d.xauUsd);
  S.fileAt=d&&d.generatedAt?new Date(d.generatedAt):null;
  if(S.usd==null&&Number.isFinite(u)&&u>0){S.usd=u;const t=d.usdEgpUpdatedAt||d.generatedAt;S.usdAt=t?new Date(t):null;S.src.usd='file'}
  if(S.oz==null&&Number.isFinite(o)&&o>0){S.oz=o;S.ozAt=d.xauUpdatedAt?new Date(d.xauUpdatedAt):null;S.src.oz='file'}}
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function loadLocal(){
  LOCAL.ok=false;
  try{
    const d=await j('https://getdaleelak.com/api/v1/feed.json?asset=gold-21k',12000);
    const a=(d.assets||[]).find(x=>x.id==='GOLD21K-EGP');
    if(!a)throw new Error('no asset');
    const buy=a.directions&&a.directions.buy&&a.directions.buy.best&&+a.directions.buy.best.value;
    const sell=a.directions&&a.directions.sell&&a.directions.sell.best&&+a.directions.sell.best.value;
    const glob=a.global&&+a.global.value;const at=new Date(a.observedAt);
    if(!(buy>0&&sell>0&&glob>0)||isNaN(at))throw new Error('bad data');
    /* staleness is shown, not hidden: the last known local price is still the most useful number */
    const ageH=(Date.now()-at)/3600000;
    /* an hour without a new local reading is the point where the price stops being "now" for a visitor */
    LOCAL.stale=ageH>1||!!(a.freshness&&a.freshness.stale);
    if(Math.abs(buy/glob-1)>0.15||Math.abs(sell/glob-1)>0.15){LOCAL.msg='الأرقام المحلية بعيدة جداً عن العالمي ومش مقبولة';throw new Error('outlier')}
    if(S.oz&&S.usd&&Math.abs(glob/g21()-1)>0.03){LOCAL.msg='السعر العالمي عند المصدر مش متطابق مع حسابنا';throw new Error('mismatch')}
    const bs=a.directions&&a.directions.buy&&a.directions.buy.best,ss=a.directions&&a.directions.sell&&a.directions.sell.best;
    LOCAL.buy=buy;LOCAL.sell=sell;LOCAL.glob=glob;LOCAL.at=at;
    /* which dealer each best price came from: two dealers' numbers side by side read as one spread */
    LOCAL.buySeller=bs?(bs.seller||bs.sellerAr||null):null;
    LOCAL.sellSeller=ss?(ss.seller||ss.sellerAr||null):null;
    /* an English dealer name is written in Latin letters; the feed's Arabic label is only a fallback
       for a seller that arrives with no Latin name at all */
    if(bs&&!bs.seller)LOCAL.noLatin=(LOCAL.noLatin||[]).concat([bs.sellerAr||'?']);
    if(ss&&!ss.seller)LOCAL.noLatin=(LOCAL.noLatin||[]).concat([ss.sellerAr||'?']);
    LOCAL.sellers=(a.sellers||[]).filter(x=>+x.buy>0&&+x.sell>0).map(x=>({n:x.seller||x.sellerAr||'',buy:+x.buy,sell:+x.sell}));
    LOCAL.series=(a.series||[]).filter(x=>+x.sellLo>0&&+x.buyHi>0&&+x.global>0);
    LOCAL.ok=true;LOCAL.msg='';
  }catch(e){if(!LOCAL.msg)LOCAL.msg='تعذر جلب السوق المحلي من دليلك دلوقتي';LOCAL.ok=false}
}
function gapStory(){
  const sr=LOCAL.series;if(sr.length<5)return '';
  const gaps=sr.map(x=>pct(x.global,x.sellLo));const avg=gaps.reduce((a,b)=>a+b,0)/gaps.length;
  const today=pct(LOCAL.glob,LOCAL.buy);
  return `فرق الشراء عن السعر العالمي النهارده ${sgn(today)}، ومتوسط آخر ${sr.length} يوم ${sgn(avg)} (أدنى ${sgn(Math.min(...gaps))} وأعلى ${sgn(Math.max(...gaps))}).`;
}
function renderLocal(){
  const b=$('locbody'),src=$('locsrc');
  document.querySelectorAll('#pm button').forEach(x=>{x.classList.toggle('on',x.dataset.m===(useLocal()?'local':'global'));x.disabled=!LOCAL.ok&&x.dataset.m==='local'});
  if(!LOCAL.ok){
    b.innerHTML='<div class="small">بنعرض السعر العالمي المحسوب بدل سعر التجار.</div>';
    if(src)src.innerHTML=LOCAL.msg?esc(LOCAL.msg)+'. سعر السوق في مصر غالباً أعلى من العالمي بنسبة بسيطة، والرقم المعروض مرجعي بدون مصنعية.':'';
    const pn=$('pmnote');if(pn)pn.textContent=(LOCAL.msg?LOCAL.msg+'. ':'')+methodLine();return}
  /* one global figure for the whole page: the same computed gram the hero, the calculator and the top
     bar print, so the reference box and the premium are measured against the number on screen */
  const globRef=g21()!=null?g21():LOCAL.glob;
  const gb=pct(globRef,LOCAL.buy),gs=pct(globRef,LOCAL.sell);
  const ageH=(Date.now()-LOCAL.at)/3600000;
  const ageTxt=ageH>=1.5?`منذ ${Math.round(ageH)} ساعة`:`منذ ${Math.max(1,Math.round(ageH*60))} دقيقة`;
  const rows=LOCAL.sellers.slice().sort((x,y)=>x.sell-y.sell).slice(0,6).map(x=>`<tr><td>${esc(x.n)}</td><td class="n">${fmt(x.sell,0)}</td><td class="n">${fmt(x.buy,0)}</td></tr>`).join('');
  b.innerHTML=`<div class="res">
   <div class="win"><h3>لو بتشتري (أحسن سعر)</h3><div class="v">${fmt(LOCAL.buy,0)} جنيه</div><div class="small">${LOCAL.buySeller?'من '+esc(LOCAL.buySeller):''}</div></div>
   <div><h3>لو بتبيع (أحسن سعر)</h3><div class="v">${fmt(LOCAL.sell,0)} جنيه</div><div class="small">${LOCAL.sellSeller?'عند '+esc(LOCAL.sellSeller):''}</div></div>
   <div><h3>العالمي المحسوب (نفس اللحظة)</h3><div class="v">${fmt(globRef,0)} جنيه</div><div class="small">سعر مرجعي بدون فرق السوق</div></div></div>
   ${rows?`<table style="margin-top:8px"><thead><tr><th>التاجر</th><th>تدفع لو بتشتري</th><th>بتاخد لو بتبيع</th></tr></thead><tbody>${rows}</tbody></table>`:''}`;
  if(src)src.innerHTML=`المصدر: <a href="https://getdaleelak.com" target="_blank" rel="noopener" style="color:var(--teal)">دليلك (getdaleelak.com)</a> · آخر ملاحظة ${clockStamp(LOCAL.at.getTime())} (${ageTxt}). سعر تجار للجرام <b>بدون مصنعية ولا دمغة</b>، وسعر الصاغة في المحل ممكن يختلف. مؤشر للاسترشاد، مش عرض بيع.`;
  /* the gap figures feed the method section, which is the only place they are printed now */
  const srG=LOCAL.series||[],gapsG=srG.map(x=>pct(x.global,x.sellLo));
  LOCAL.gapToday=gb;
  if(gapsG.length){LOCAL.gapAvg=gapsG.reduce((a,b)=>a+b,0)/gapsG.length;LOCAL.gapMin=Math.min(...gapsG);LOCAL.gapMax=Math.max(...gapsG)}
  const pn=$('pmnote');if(pn)pn.textContent=methodLine();
}
/* gold side of the same two-box card: pounds = grams × the karat's gram price, and back. Same rule as
   the currency side — the box being typed in is the source and is never touched by the app. */
function goldConv(side){
  if(side)S.gside=side;
  const f=$('camt'),e=$('cegp');
  if(!f||!e)return;
  const gp=gramPrice(S.k);
  if(!gp){f.value='';e.value='';return}
  if(S.gside==='f'){const n=+f.value;e.value=n>0?(n*gp).toFixed(2):''}
  else{const n=+e.value;f.value=n>0?String(+(n/gp).toFixed(3)):''}
}
/* the page's "now" for a world price: the live quote while the market is open, the last real close
   while it is shut. One function, so no card can be live while another one is closed. */
const lastClose=()=>{const a=S.gold&&S.gold.length?S.gold[S.gold.length-1]:null;return a?a.close:null};
const lastBarDate=()=>{const a=S.gold&&S.gold.length?S.gold[S.gold.length-1]:null;return a?a.time:null};
const spotNow=()=>marketState().open?S.oz:(lastClose()!=null?lastClose():S.oz);
const g21=()=>{const o=spotNow();return o&&S.usd?o/OZ_G*S.usd*21/24:null};
const LOCAL={ok:false,msg:'',buy:null,sell:null,buySeller:null,sellSeller:null,glob:null,at:null,sellers:[],series:[]};
/* how the four karat prices are made, in one sentence that changes with the switch: the same
   explanation the page used to carry in two separate cards */
const methodLine=()=>useLocal()
  ?'الجرام والجنيه الذهب على أحسن سعر شراء عند التجار (دليلك) لعيار 21، وعيار 18 و22 و24 محسوبين منه بنسبة النقاء — سعر سوق مش أرخص محل.'
  :'الجرام والجنيه الذهب عالمي محسوب: سعر الأونصة ÷ 31.1035 × سعر الدولار، وعيار 18 و22 و24 بنسبة النقاء، بدون مصنعية.';
const useLocal=()=>LOCAL.ok&&S.pm==='local';
function gramPrice(k){const o=spotNow();if(!o||!S.usd)return null;if(useLocal())return LOCAL.buy*k/21;return o/OZ_G*S.usd*(k/24)}
const shown={};
/* A price is written once, at its value. The old count-up passed through numbers that never existed
   at any instant (5,796 on the way to 5,800), and a page whose whole claim is that its numbers are
   true cannot print a number it never was. */
function setNum(id,v,d,pre='',suf=''){const el=$(id);if(v==null||!el)return;el.classList.remove('sk','sknum');
  shown[id]=v;el.textContent=pre+fmt(v,d)+suf}
function arrow(c,p){if(p==null||c===p)return '';return c>p?'<span class="up">▲</span> ':'<span class="down">▼</span> '}
function arrowNode(c,p){if(p==null||c===p||!(c>p)&&!(c<p))return '';const up=c>p,sp=document.createElement('span');sp.className=up?'up':'down';sp.textContent=up?'▲ ':'▼ ';return sp}
/* A chip is the smallest form of a fact that used to be a sentence: the change, or the state of the
   market. Everything a chip cannot say without becoming false lives in the collapsed method section. */
/* The method section prints live figures inside fixed sentences. One writer fills them, from the same
   variables the cards use, so a sentence and a chip can never say different numbers. */
/* one date form on the page: AR() prints day, month and year. A date without its year reads as
   this year, which is a claim the page cannot make about a past close. */
function renderMethod(){
  const set=(id,v)=>{const e=$(id);if(e&&v!=null&&v!=='')e.textContent=v};
  set('m_hi90',ST.hi90!=null?fmt(ST.hi90,0):null);
  set('m_hi90d',ST.hi90t?AR(ST.hi90t):null);
  set('m_lo90',ST.lo90!=null?fmt(ST.lo90,0):null);
  set('m_lo90d',ST.lo90t?AR(ST.lo90t):null);
  set('m_mtd',ST.mtd!=null?sgn(ST.mtd):null);
  set('m_oz30',ST.g30!=null?sgn(ST.g30):null);
  set('m_oz30b',ST.g30!=null?sgn(ST.g30):null);
  set('m_gram30',ST.gram30!=null?sgn(ST.gram30):null);
  set('m_usd30',ST.usd30!=null?sgn(ST.usd30):null);
  set('m_poundD',ST.poundD!=null?(ST.poundD>=0?'+':'−')+fmt(Math.abs(ST.poundD),0):null);
  set('m_gapToday',LOCAL.gapToday!=null?sgn(LOCAL.gapToday):null);
  set('m_gapAvg',LOCAL.gapAvg!=null?sgn(LOCAL.gapAvg):null);
  set('m_gapMin',LOCAL.gapMin!=null?sgn(LOCAL.gapMin):null);
  set('m_gapMax',LOCAL.gapMax!=null?sgn(LOCAL.gapMax):null);
  set('m_locAt',LOCAL.at?clockStamp(LOCAL.at.getTime()):null);
}
function chipHTML(c){return c?`<span class="chip ${c.cls||''}" dir="${I18N.dir()}">${c.t}</span>`:''}
/* a reading time that is true without the year: the clock while it is today, the day and the clock
   once it is older, because a bare "2:02" on a reading from yesterday reads as fresh */
const dayISO=ms=>{const c=cairoNow(ms);return c.y+'-'+String(c.mo).padStart(2,'0')+'-'+String(c.d).padStart(2,'0')};
const readStamp=ms=>{const a=dayISO(ms),b=dayISO(Date.now());return a===b?clockTime(ms):AR(a)+' '+clockTime(ms)};
/* The premium: the local market price over the computed global price at the selected karat, as a
   percentage. Both sides scale with the karat, so the figure is the market's, not the karat's — it is
   recomputed anyway, because the line under it names the karat it was measured at. The percentage is
   computed from the two prices as printed, so a reader who divides them gets this number back. */
function renderPremium(){
  const el=$('prem'),sub=$('premsub'),h=$('premh');
  if(!el)return;
  const k=S.k, o=spotNow();
  const locK=LOCAL.ok?LOCAL.buy*k/21:null;
  const gK=(o&&S.usd)?o/OZ_G*S.usd*k/24:null;
  if(locK==null||!(gK>0)){
    el.textContent='—';
    if(h)h.textContent='مؤشر MF';
    if(sub)sub.textContent=LOCAL.ok?'الفرق محتاج سعر العالمي في نفس اللحظة.':'الفرق محتاج سعر السوق المحلي.';
    return}
  const lr=Math.round(locK), gr=Math.round(gK);
  const p=(lr-gr)/gr*100;
  el.classList.remove('sk','sknum');
  el.textContent=sgn(p);
  /* the card is the index's, not the phenomenon's: the title never changes. The line under the figure
     says what the figure is and nothing else — both prices it is measured from are already on the page,
     and printing them here said the same two numbers a third time. */
  if(h)h.textContent='مؤشر MF';
  /* one wording, whatever the sign: «علاوة» was the wrong word for a plain reader and a second version of
     the line for the negative case was a second thing to keep true. */
  if(sub)sub.textContent='فرق السوق المحلي عن العالمي';
}
function renderChips(){
  const mkt=marketState(),fx=fxState();
  const closed=!mkt.open;
  /* One stamp, one wording, on every card: «آخر تحديث» and the time that card's figure is true as of.
     The stamp is the freshness of the figure itself — the oldest input it depends on — so a derived
     number never claims to be newer than the leg it was computed from. «مقفول» is not on the cards: the
     banner at the top already says the market is shut and when it opens, and on the dealer card it was
     misleading, because the dealers quoted at 9 PM while the gold market was closed. */
  const upd=(ms)=>{
    if(ms==null)return null;
    const iso=dayISO(ms);
    if(iso===dayISO(Date.now()))return {t:'آخر تحديث '+clockTime(ms),cls:''};
    return {t:'آخر تحديث '+AR(iso),cls:''};
  };
  /* the global leg's own time: the last daily bar's day while the market is shut, the quote's arrival
     while it is open. Nothing here is invented — if the page does not hold the time, the stamp is absent. */
  const lastBarMs=()=>{const d=lastBarDate();return d?Date.parse(d+'T00:00:00+02:00'):null};
  const ozMs=()=>closed?(lastBarMs()!=null?lastBarMs():(S.ozAt?S.ozAt.getTime():null)):(S.ozAt?S.ozAt.getTime():null);
  const oldest=(...v)=>{const a=v.filter(x=>x!=null);return a.length?Math.min.apply(null,a):null};
  /* a reading that has stopped moving is a failure and still has to look like one */
  const localChip=()=>{
    const u=upd(LOCAL.at?LOCAL.at.getTime():null);
    if(!u)return null;
    return LOCAL.stale?{t:'مش محدّث · '+u.t,cls:'state'}:u;
  };
  /* the headline: the 30-day change, then the state. The state chip carries the one fact neither the
     header nor the sources section can give: when this number was read. */
  const hc=[];
  /* the gram card shows a different price in each mode, so its change comes from that price's own
     series: the dealer's daily feed in local mode, the computed gram in global mode */
  if(useLocal()){
    const sr=LOCAL.series;
    if(sr.length>=5&&LOCAL.buy>0&&+sr[0].sellLo>0){
      const base=+sr[0].sellLo,ch=pct(base,LOCAL.buy);
      hc.push({t:'<small>من '+AR(sr[0].date)+'</small>'+sgn(ch),cls:ch>=0?'up':'down'});
    }
  }else if(ST.gram30!=null)hc.push({t:'<small>30 يوم</small>'+sgn(ST.gram30),cls:ST.gram30>=0?'up':'down'});
  /* the hero's own figure: the dealer reading in local mode, and in global mode the computed gram, which
     is only as fresh as the older of the ounce and the dollar it is built from */
  if(useLocal()){const c=localChip();if(c)hc.push(c)}
  else {const u=upd(oldest(ozMs(),S.usdAt?S.usdAt.getTime():null));if(u)hc.push(u)}
  const h=$('hchips');if(h)h.innerHTML=hc.map(chipHTML).join('');
  /* the dollar card is gone: its price is in the top strip and in the converter. What that card held
     that neither of them says is the gap between the local price and the global one, so the card now
     carries the premium, and it keeps the reading time because the number is only as fresh as its legs. */
  renderPremium();
  /* the premium is measured from the dealer price and the global one, so its stamp is the older of the
     two. The dollar is the conversion between them, not a leg, and its own time stays with the dollar. */
  const uc=[];
  {const u=upd(oldest(LOCAL.at?LOCAL.at.getTime():null,ozMs()));if(u)uc.push(u)}
  const ue=$('uchips');if(ue)ue.innerHTML=uc.map(chipHTML).join('');
  /* the gold pound is eight grams of whatever the gram card is showing, so its change comes from the
     same series as the gram chip: the dealer feed in local mode, the computed gram in global mode */
  const pc=[];
  if(useLocal()){
    const sr=LOCAL.series;
    if(sr.length>=5&&LOCAL.buy>0&&+sr[0].sellLo>0){
      const d=(LOCAL.buy-+sr[0].sellLo)*8;
      pc.push({t:'<small>من '+AR(sr[0].date)+'</small>'+(d>=0?'+':'−')+fmt(Math.abs(d),0)+' جنيه',cls:d>=0?'up':'down'});
    }
  }else if(ST.poundD!=null)pc.push({t:'<small>30 يوم</small>'+(ST.poundD>=0?'+':'−')+fmt(Math.abs(ST.poundD),0)+' جنيه',cls:ST.poundD>=0?'up':'down'});
  /* the gold pound is eight grams of whatever the gram card is showing, so it is exactly as fresh as
     that gram: the dealer reading in local mode, the computed gram's own legs in global mode */
  if(useLocal()){const c=localChip();if(c)pc.push(c)}
  else {const u=upd(oldest(ozMs(),S.usdAt?S.usdAt.getTime():null));if(u)pc.push(u)}
  const pe=$('pchips');if(pe)pe.innerHTML=pc.map(chipHTML).join('');
  /* the ounce: the change chips, then the two numbers a visitor came for — the 90-day high and the
     move since the first of the month — each as a chip, no sentence */
  const och=[];
  if(ST.chips)for(const c of ST.chips)och.push({t:'<small>'+c[0]+'</small>'+sgn(c[1]),cls:c[1]>=0?'up':'down'});
  if(ST.hi90!=null)och.push({t:'<small>أعلى 90 يوم</small>'+(I18N.lang==='en'?'$'+fmt(ST.hi90,0):fmt(ST.hi90,0)+'<span class="cur">$</span>')});
  if(ST.mtd!=null)och.push({t:'<small>من أول الشهر</small>'+sgn(ST.mtd),cls:ST.mtd>=0?'up':'down'});
  /* the ounce's own reading, stamped like every other card */
  {const u=upd(ozMs());if(u)och.push(u)}
  const ocEl=$('chips');if(ocEl)ocEl.innerHTML=och.map(chipHTML).join('');
  /* the calculator carries the figure it is converting against, so it wears that figure's stamp: the
     gold side's own reading while it converts gold, the FX quote's own time while it converts currency.
     One daily FX quote means the euro and the dollar wear the same time, because it is the same quote. */
  const gch=$('gchips');
  if(gch){
    let gs=null;
    if(S.cm==='fx')gs=upd(S.usdAt?S.usdAt.getTime():null);
    else if(useLocal())gs=localChip();
    else gs=upd(oldest(ozMs(),S.usdAt?S.usdAt.getTime():null));
    gch.innerHTML=gs?chipHTML(gs):'';
  }
  /* the dealer card: which reading is on screen */
  const lc=[];
  if(LOCAL.ok&&LOCAL.at){const c=localChip();if(c)lc.push(c)}
  else if(!LOCAL.ok)lc.push({t:'سعر التجار مش متاح',cls:'state'});
  const le=$('lchips');if(le)le.innerHTML=lc.map(chipHTML).join('');
}
function subLine(id,parts){const el=$(id);if(!el)return;el.textContent='';if(!parts)return;for(const p of parts){if(p==null||p==='')continue;el.appendChild(typeof p==='string'?document.createTextNode(p):p)}}

/* ---------- daily data ---------- */
const dstr=ms=>new Date(ms).toISOString().slice(0,10);
/* Last good history, kept on the device. This replaces the old data/market.json fallback,
   which never existed on the site and answered 404. */
const HIST_KEY={spot:'hist:spot',gold:'hist:gold',fx:'hist:fx'};
/* How old a copy may be before it stops being evidence and becomes a claim. The copy on the device is
   the last resort, so it gets hours, not days: past that the page says the chart is unavailable rather
   than drawing a line that looks current. Our own mirrored file is a daily series refreshed by hand, so
   it is allowed a day; beyond that it is the same problem and gets the same answer. */
const CACHE_MAX_MS=3*3600e3;
/* our own spot file is refreshed on every publish, so it has to stay usable across a weekend:
   Friday's close is already 57 hours old by the time the market reopens on Monday */
const MIRROR_MAX_MS=72*3600e3;
function saveHist(k,v){try{localStorage.setItem(HIST_KEY[k],JSON.stringify({at:Date.now(),v:v.map(x=>k==='fx'?[x.time,x.value]:[x.time,x.open,x.high,x.low,x.close])}))}catch(e){}}
function readHist(k){try{const raw=JSON.parse(localStorage.getItem(HIST_KEY[k])||'null');
  const a=Array.isArray(raw)?raw:(raw&&Array.isArray(raw.v)?raw.v:null);
  if(!Array.isArray(a)||a.length<10)return null;
  const out=k==='fx'?a.map(r=>({time:r[0],value:r[1]})):a.map(r=>({time:r[0],open:r[1],high:r[2],low:r[3],close:r[4]}));
  /* a copy saved before we started recording when: its age is unknown, and unknown is not fresh */
  out.at=Array.isArray(raw)?null:(raw&&raw.at)||null;
  return out}catch(e){return null}}
/* a second attempt after a pause, not back to back: two immediate requests to the same host on a
   rate-limited IP both fail in the same window and double the pressure */
async function jRetry(u,t){try{return await j(u,t)}catch(e){await new Promise(r=>setTimeout(r,2500));return await j(u,t)}}
/* ---------- gold history: our own spot file, then live spot, and nothing else ---------- */
/* xaus.com serves 1,259 daily points (close/high/low) and allows cross-origin reads. It has no
   open, so a day's open is the previous day's close: one rule for the whole series, which also
   makes "the day's change" and "the chart's last candle" the same measurement. */
const SPOT_URL='https://xaus.com/api/v1/history';
let SPOT_META={firstParty:null,at:null,source:'xaus.com',mirroredAt:null};
/* the series we draw comes from a file we hold and refresh ourselves; the visitor's device no longer
   has to win a request to a third party to see real Spot, and a rate-limited IP cannot take the
   series away. xaus stays only as a live top-up when the file is missing. */
const SPOT_MIRROR='spot-daily.json';
/* what happened to each source on this load, so the page can say why it has no chart instead of
   going quiet or inventing something */
let SPOT_WHY={mirrorAt:null,mirrorRefused:null,liveFailed:false};
async function loadSpotDaily(){
  let d=null,mirror=null;
  SPOT_WHY={mirrorAt:null,mirrorRefused:null,liveFailed:false};
  try{
    const m=await j(SPOT_MIRROR,8000);
    /* a file without the source's own boundary cannot be trusted to describe itself: without it every
       candle would be called Spot, which is a claim the source never made. Take the live answer instead. */
    const declared=m&&typeof m.first_party_from==='string'&&/^\d{4}-\d\d-\d\d$/.test(m.first_party_from);
    const at=m&&(m.mirrored_at||m.updated_at)?Date.parse(m.mirrored_at||m.updated_at):NaN;
    SPOT_WHY.mirrorAt=isNaN(at)?null:at;
    if(m&&Array.isArray(m.points)&&m.points.length>=60&&declared&&!isNaN(at)&&Date.now()-at<=MIRROR_MAX_MS){
      d=m;mirror=m.mirrored_at?String(m.mirrored_at):null;
    }else if(m&&Array.isArray(m.points)&&m.points.length>=60&&declared&&!isNaN(at)){
      SPOT_WHY.mirrorRefused='old';
    }
  }catch(e){}
  if(!d){try{d=await jRetry(SPOT_URL,20000)}catch(e){SPOT_WHY.liveFailed=true;throw e}}
  const pts=d&&Array.isArray(d.points)?d.points:null;
  if(!pts||pts.length<60)throw new Error('bad spot payload');
  const out=[];let prev=null,lastDate=null;
  for(const p of pts){
    const time=String(p&&p.d||'').slice(0,10);
    if(!/^\d{4}-\d\d-\d\d$/.test(time)||time===lastDate)continue;
    const c=Number(p.c),h=Number(p.h),l=Number(p.l);
    if(!(c>0)||!(h>0)||!(l>0))continue;
    const open=prev!=null?prev:c;
    /* high and low come from the source only. Folding the synthesised open into them let a previous
       close that sat above the day's high become that day's high: 96 of 1,259 bars were affected. */
    out.push({time,open,high:Math.max(h,c),low:Math.min(l,c),close:c});
    prev=c;lastDate=time;
  }
  if(out.length<60)throw new Error('short spot series');
  SPOT_META={firstParty:d.first_party_from?String(d.first_party_from).slice(0,10):null,at:d.updated_at?new Date(d.updated_at):null,source:mirror?'mirror':'xaus.com',mirroredAt:mirror&&!isNaN(Date.parse(mirror))?new Date(mirror):null};
  return out;
}
/* Two sources of gold candles and no third: our own spot file on this origin, and the live spot
   series from xaus.com. There is no substitute series any more, because the only one we had was a
   gold-backed token whose licence does not allow us to show it. So the order is: live spot, the spot
   series kept on this device, and then nothing. The page names the copy it is drawing, and when it
   has neither it says so instead of drawing a different metal. */
let GOLD_WHY={cachedAt:null,cachedRefused:false};
async function loadGoldDaily(){
  GOLD_WHY={cachedAt:null,cachedRefused:false};
  try{const out=await loadSpotDaily();saveHist('spot',out);S.goldSrc='spot';S.goldCache=false;S.histSrc='live';return out}catch(e){}
  const cachedSpot=readHist('spot');
  if(cachedSpot){
    GOLD_WHY.cachedAt=cachedSpot.at;
    if(cachedSpot.at&&Date.now()-cachedSpot.at<=CACHE_MAX_MS){
      S.goldSrc='spot';S.goldCache=true;S.histSrc='cache';return cachedSpot;
    }
    GOLD_WHY.cachedRefused=true;
  }
  throw new Error('no gold history')
}
async function loadFxDaily(){
  let out=null;
  /* The dollar history reaches back as far as the gold spot series, so the past calculator has
     both legs on every date it offers. Frankfurter answers from 2016; this window is ours. */
  const FX_FROM='2021-12-01';
  try{const from=FX_FROM;
    const d=await jRetry('https://api.frankfurter.dev/v2/rates?base=USD&quotes=EGP&from='+from,20000);
    out=d.map(r=>({time:r.date,value:+r.rate}))}catch(e){}
  if(out&&out.length){saveHist('fx',out);return out}
  const cached=readHist('fx');
  if(cached){S.histSrc='cache';return cached}
  throw new Error('no fx history')
}
/* Said when there is no chart to draw. One sentence, shared by the chart box and the calculator so
   the two can never say different things about the same missing series. It carries three facts and
   nothing else: nothing is drawn, which source last answered and when, and why that reading is not
   being drawn. The reason is worked out from the real cause, never assumed, so a copy we refuse for
   being hours old is never described as older than a day, and a copy with no timestamp is not given
   one. It never promises that something is coming. */
function noChartMsg(){
  const SRC='xaus.com';
  /* the newest reading we still hold decides both the time and the reason, so they cannot disagree */
  const devAt=GOLD_WHY.cachedAt,mirAt=SPOT_WHY.mirrorAt;
  let at=null,bound=0;
  if(devAt&&(!mirAt||devAt>=mirAt)){at=devAt;bound=CACHE_MAX_MS}
  else if(mirAt){at=mirAt;bound=MIRROR_MAX_MS}
  const hours=bound/3600e3;
  if(I18N.lang==='en'){
    const seen=at?('The last reading from '+SRC+' arrived at '+ARDT(at)):('No reading from '+SRC+' has arrived');
    const why=at?('and it is older than '+hours+' hours, so it is not shown as current')
      :(GOLD_WHY.cachedRefused?'and a copy saved on your device has no recorded time, so it is not shown because its age is unknown'
      :'and there is no saved copy to rely on, so nothing is shown');
    return 'Candles are not drawn right now. '+seen+', '+why+'.';
  }
  const num=hours.toLocaleString('ar-EG');
  const unit=hours>=11?'ساعة':'ساعات';
  const seen=at?('آخر قراءة وصلت من '+SRC+' كانت الساعة '+ARDT(at)):('مفيش قراءة من '+SRC+' وصلت');
  const why=at?('وأقدم من '+num+' '+unit+'، فمش بنعرضها كأنها حالية')
    :(GOLD_WHY.cachedRefused?'وفي نسخة محفوظة على جهازك من غير وقت مسجل، فمش بنعرضها لأننا مش عارفين عمرها'
    :'ولا نسخة محفوظة نعتمد عليها، فمش بنعرض حاجة');
  return 'الشموع مش مرسومة دلوقتي. '+seen+'، '+why+'.';
}
/* the site's "now" for a valuation: live spot x live USD, never a candle close */
const nowGram=()=>g21();
/* a change too small to print as a number is said in words, never rounded to 0.0% */
const fmtPct=p=>Math.abs(p)<0.05?'بدون تغير يذكر':fmt(Math.abs(p),1)+'%';
function fxAt(date){const a=S.fx;let lo=0,hi=a.length-1,r=null;
  while(lo<=hi){const m=(lo+hi)>>1;if(a[m].time<=date){r=a[m].value;lo=m+1}else hi=m-1}return r}
function groupKey(date,tf){
  if(tf==='m')return date.slice(0,7)+'-01';
  const d=new Date(date+'T00:00:00Z');const wd=(d.getUTCDay()+6)%7;return dstr(d.getTime()-wd*864e5)}
function aggregate(c,tf){if(tf==='d')return c;const out=[];let cur=null,key=null;
  for(const x of c){const k=groupKey(x.time,tf);
    if(k!==key){cur={time:k,open:x.open,high:x.high,low:x.low,close:x.close};out.push(cur);key=k}
    else{cur.high=Math.max(cur.high,x.high);cur.low=Math.min(cur.low,x.low);cur.close=x.close}}
  return out}
function gramCandles(){const k=21/24/OZ_G;
  return GOLD().map(x=>{const f=fxAt(x.time);return f?{time:x.time,open:x.open*f*k,high:x.high*f*k,low:x.low*f*k,close:x.close*f*k}:null}).filter(Boolean)}
let GRAM=[];

/* ---------- stories (computed only from the data above) ---------- */
const up=(p,m,f)=>p>=0?m:f;
function lastBefore(arr,date,key='close'){let r=null;for(const x of arr){if(x.time<date)r=x;else break}return r?r[key]:null}
function monthStart(){return dstr(Date.now()).slice(0,7)+'-01'}
/* Basis rule, applied everywhere: a change is measured on one series, from one instrument, to the
   live spot the page shows; a valuation (what it is worth now) is live spot x live USD. Each
   sentence names the series it used. */
function stories(){
  const out={};
  const g=GOLD();
  if(g.length>35){
    const last=g[g.length-1].close;
    /* calendar windows, not bar counts: the spot series skips weekends, so 30 bars would be six
       weeks and the "30 يوم" label would be wrong */
    const agoBar=n=>{const t=dstr(Date.now()-n*864e5);let r=null;for(const x of g){if(x.time<=t)r=x;else break}return r};
    const b7=agoBar(7),b30=agoBar(30);
    const d7=b7?b7.close:null,d30=b30?b30.close:null;
    /* the day chip and the chart's last candle are the same measurement: the last bar against the
       close before it, on the series the chart is drawing */
    const day=changeVsPrev(g,g.length-1);
    /* One end point for every gold change: the live price the page is showing, never the last
       candle close. That keeps the 30-day figure one number on the chip, the ounce card and the
       gram card. Falls back to the last candle only when there is no live spot at all. */
    const end=spotNow()||last;
    const w=g.filter(x=>x.time>=dstr(Date.now()-90*864e5));
    let hi=w[0]||g[g.length-1],lo=hi;for(const x of w){if(x.high>hi.high)hi=x;if(x.low<lo.low)lo=x}
    const ms=lastBefore(g,monthStart());
    const p7=d7!=null?pct(d7,end):null,p30=d30!=null?pct(d30,end):null;
    /* The one 30-day gold figure. The chip, the ounce sentence and the gram sentence all print
       this variable, so they cannot be computed from different snapshots. */
    out.g30=p30;
    /* nothing in this block is painted until the live price is here: a chip measured against a
       candle while the headline is still a placeholder would be two numbers disagreeing about
       what "now" is, which is the one thing the page must never show */
    const mktOpen=marketState().open;
    /* the day chip only exists on a day the market traded */
    if(S.oz)out.chips=(mktOpen?[['اليوم',day]]:[[]]).concat([['7 أيام',p7],['30 يوم',out.g30]]).filter(c=>c[1]!=null&&isFinite(c[1]));
    if(S.oz)out.oz=`الأونصة ${up(p7,'طلعت','نزلت')} ${fmt(Math.abs(p7),1)}% في آخر 7 أيام و${fmt(Math.abs(p30),1)}% ${up(p30,'صعودًا','هبوطًا')} في 30 يوم (على Spot الذهب).`;
    if(S.oz){
      const fh=pct(hi.high,end);
      out.hi90=hi.high;out.hi90t=hi.time;out.lo90=lo.low;out.lo90t=lo.time;
      /* the 90-day window spans the source change, so the high can come from the futures leg while the
         price it is compared with is spot: the sentence says which leg the high came from */
      const hiLeg=SPOT_META.firstParty&&hi.time<SPOT_META.firstParty?'، وده سعر من عقود COMEX مش Spot':'';
      out.big=out.oz+` أعلى سعر في آخر 90 يوم كان $${fmt(hi.high,0)} يوم ${AR(hi.time)}${hiLeg}، و`+(mktOpen?'السعر الفوري دلوقتي أقل منه بـ ':'آخر إغلاق أقل منه بـ ')+`${fmt(Math.abs(fh),1)}%`+(ms?`. ومن أول الشهر ${up(pct(ms,end),'مرتفع','منخفض')} ${fmt(Math.abs(pct(ms,end)),1)}%.`:'.');
      if(ms)out.mtd=pct(ms,end);
      out.big+=` (أقل سعر في نفس الفترة $${fmt(lo.low,0)} يوم ${AR(lo.time)}).`;
    }else{out.big=out.oz}
  }
  const f=S.fx;
  if(f.length>35&&S.usd){
    const cut=dstr(Date.now()-30*864e5);
    let f30=null;for(const x of f){if(x.time<=cut)f30=x.value;else break}
    const d30=f30!=null?f30:f[0].value;
    const y=f.filter(x=>x.time>=dstr(Date.now()-365*864e5));let hi=y[0]||f[f.length-1];for(const x of y)if(x.value>hi.value)hi=x;
    /* both ends on one series: a change measured from one provider's number to another's is not a change */
    const lastFx=f[f.length-1].value;
    const p=pct(d30,lastFx);
    out.usd=`الدولار اليومي ${up(p,'طلع','نزل')} ${fmt(Math.abs(p),1)}% في آخر 30 يوم (من ${fmt(d30,2)} إلى ${fmt(lastFx,2)} جنيه، والاتنين من نفس السلسلة اليومية). أعلى قيمة في آخر سنة ${fmt(hi.value,2)} يوم ${AR(hi.time)}.`;
    out.usd30=p;
  }
  const nowG=nowGram();
  if(GRAM.length>35&&f.length>35&&nowG!=null&&S.usd&&out.g30!=null){
    /* one start date for all three legs: the gram bar, the gold leg and the dollar leg are read at
       the same date, so the sentence's own arithmetic closes. Reading them at two different series
       indices only lined up while both series had the same length and the same daily grid. */
    const gb=GRAM.find(x=>x.time>=dstr(Date.now()-30*864e5))||null;
    if(gb){
      const ozp=out.g30;
      const fxp=pct(fxAt(gb.time),S.usd);
      const p=pct(gb.close,nowG);
      out.gram30=p;
      out.gram=`الجرام العالمي المحسوب (مش سعر التجار) ${up(p,'زاد','قلّ')} ${fmt(Math.abs(p),1)}% في 30 يوم. الذهب ${up(ozp,'زاد','قلّ')} ${fmtPct(ozp)} والدولار ${up(fxp,'زاد','قلّ')} ${fmtPct(fxp)}.`;
      /* eight times the gram as printed, both ends, so the pound matches what a reader multiplies */
      const diff=(Math.round(nowG)-Math.round(gb.close))*8;
      out.pound=`الجنيه الذهب (عالمي محسوب) ${up(diff,'أغلى','أرخص')} بحوالي ${fmt(Math.abs(diff),0)} جنيه من قبل 30 يوم.`;
      out.poundD=diff;
    }
  }
  return out;
}

/* the one place the sentences are built: same inputs, same instant, every time the live side moves */
function recomputeStories(){buildGoldSeries();if(S.gold&&S.gold.length>35&&S.fx&&S.fx.length>35){GRAM=gramCandles();ST=stories()}return ST}

/* ---------- render ---------- */
let ST={};
function render(){
  const mkt=marketState(),ozv=spotNow();
  setNum('oz',ozv,2);
  if(!hovering)setNum('big',ozv,2);
  /* the ounce in pounds: a number, not a sentence */
  const ozEl=$('ozsub');if(ozEl)ozEl.textContent=ozv&&S.usd?'≈ '+fmt(ozv*S.usd,0)+' جنيه':'';
  $('kl').textContent=(I18N.lang==='en'?'karat ':'عيار ')+S.k;
  const g=gramPrice(S.k);setNum('gram',g,0);
  const gg=gramPrice(21);setNum('pound',gg?Math.round(gg)*8:null,0);
  const ps=$('poundsub');if(ps)ps.textContent=useLocal()?'سعر التجار، بدون مصنعية':'محسوب، بدون مصنعية';
  /* the karat and its price exist in one place on the page: the chip. Tapping it changes the big
     number, and the price is readable without tapping anything. */
  const tb=$('tb');if(tb)tb.innerHTML='';
  /* the calculators start empty: nothing is computed until the visitor types a number */
  /* the dollar calculator card is gone: its input became the dollar chip in the converter above */
  /* one calculator, two modes: gold in grams, or a currency amount into pounds. The same box and the
     same result slot change meaning with the switch, so nothing is duplicated and the card cannot
     drift into two different sets of numbers. */
  const isGold=S.cm==='gold';
  const cmChips=$('gcur');if(cmChips)cmChips.style.display=isGold?'none':'';
  /* One card, two boxes, both editable, in both modes. Whichever box the visitor types in is the
     source and is never rewritten; the other one is computed from it. The ⇄ only moves which side is
     the source, so a round trip cannot drift. */
  if(isGold){
    const cl=$('camtl');if(cl)cl.textContent='الجرامات (بالعيار المختار)';
    const rl=$('cresl');if(rl)rl.textContent='القيمة بالجنيه';
    goldConv();
    const cn=$('cnote');
    if(cn)cn.textContent=g?('الجرام '+fmt(g,0)+' جنيه، بدون مصنعية.'):'اختار العيار من فوق الأول.';
  }
  const dEl=$('d'),dIn=dEl?+dEl.value||0:0;
  const dresEl=$('dres');if(dresEl)dresEl.textContent=S.usd&&dIn>0?fmt(dIn*S.usd,2)+' جنيه':'--';
  /* the chip carries its karat and nothing else: tapping it puts the price in the big number, so the
     price printed on every chip was the same number said five times. It stays in the accessible name. */
  $('tabs').innerHTML=KARATS.map(k=>{const p=gramPrice(k),vis='عيار '+k;
    const lab=p!=null?vis+' · '+fmt(p,0)+' جنيه':vis;
    return `<button type="button" class="${k===S.k?'on':''}" data-k="${k}" aria-label="${lab}">${vis}</button>`}).join('');
  /* the ticker says a number only once it exists: a missing one is not "--", it is simply not said yet */
  const ozn=spotNow();
  const tparts=[];if(ozn!=null)tparts.push('XAU/USD '+fmt(ozn));if(S.usd!=null)tparts.push('USD/EGP '+fmt(S.usd));const tk21=gramPrice(21);if(tk21!=null)tparts.push('21K GRAM EGP '+fmt(tk21,0));
  const tk='MF INDEX<i>✦</i>'+tparts.map(p=>p+'<i>✦</i>').join('')+'NUMBERS TELL STORIES<i>✦</i>';
  $('tk').innerHTML=tk+tk;
  if(ozn&&S.usd)$('sealtxt').textContent=`MOHAMED FAYEZ • NUMBERS TELL STORIES • XAU ${fmt(ozn,2)} • USD/EGP ${fmt(S.usd,2)} •`;
  renderMethod();
  renderLocal();renderChips();
  if(window.GULF)GULF.render();
}
function fileAgeText(){
  if(!S.fileAt||isNaN(S.fileAt))return '';
  const h=(Date.now()-S.fileAt.getTime())/3600000;
  const en=I18N.lang==='en';
  const age=en?(h>=1?(Math.round(h)+' hours old'):(Math.max(1,Math.round(h*60))+' minutes old'))
    :(h>=1?`عمره ${Math.round(h)} ساعة`:`عمره ${Math.max(1,Math.round(h*60))} دقيقة`);
  return en?(' ('+age+', last updated '+clockStamp(S.fileAt.getTime())+')'):` (${age}، آخر تحديث ${clockStamp(S.fileAt.getTime())})`;
}
// The dashboard's clock is Cairo, on every device: it is what keeps the header and the ounce card reading
// the same time, and the prices on this page are Cairo prices.
function dashboardClockTimeZone(){return CLOCK_TZ}
function setStatus(ok,msg){$('dot').className='dot '+(ok?'live':'err');$('st').textContent=msg}
async function refresh(which){
  if(UI.busy)return;UI.busy=true;
  try{
  /* numbers already on screen and a normal poll in flight: refreshing. A failed or stale stretch keeps
     its sentence and badge while it retries, because the sentence already says it is retrying and a
     badge blinking on every attempt would read as the page breaking twice. */
  if(UI.state==='ready')setState('refresh');
  let goldBad=false,usdBad=false;
  const jobs=[];
  if(which!=='usd')jobs.push(loadGold().catch(e=>{goldBad=true;throw e}));
  if(which!=='gold')jobs.push(loadUsd().catch(e=>{usdBad=true;throw e}));
  await Promise.allSettled(jobs);
  const bad=goldBad||usdBad;
  if(window.GULF)GULF.mark(usdBad);
  if(S.oz==null||S.usd==null)await loadLatest();
  const anyFile=S.src.oz==='file'||S.src.usd==='file';
  /* the strip in the top bar keeps only what the state line does not say: where the numbers came from */
  setStatus(!bad&&!anyFile,anyFile?('جزء من الأرقام من ملف محفوظ'+fileAgeText()):'');
  /* The sentences are about live numbers, so they are recomputed every time the live side moves.
     Computing them only once left the 30-day sentences missing for the whole session whenever a
     price response landed after the candle histories. */
  recomputeStories();
  render();
  syncChartLast();
  /* the price line failing is the state the visitor needs. A USD leg failing on its own leaves the
     headline number live and correct, so it does not take the page over. */
  if(goldBad||S.oz==null||S.usd==null){
    if(UI.lastOkAt==null){
      /* nothing fetched yet this visit: the number the visitor last saw is the honest thing to show */
      const l=readLast();
      if((S.oz==null||S.usd==null)&&l){
        S.oz=S.oz??l.oz;S.usd=S.usd??l.usd;
        S.ozAt=S.ozAt??(l.ozAt?new Date(l.ozAt):null);S.usdAt=S.usdAt??(l.usdAt?new Date(l.usdAt):null);
        UI.lastOkAt=l.at;
      }
      if(UI.lastOkAt==null&&S.fileAt)UI.lastOkAt=S.fileAt.getTime();
      render();
    }
    clearTimeout(UI.staleT);
    setState('failed');
    armRetry();
  }else{
    UI.retryN=0;clearTimeout(UI.retryT);
    UI.lastOkAt=Date.now();
    saveLast();
    setState(freshEnough()?'ready':'stale');
    armStale();
  }
  }finally{UI.busy=false}
}

/* ---------- chart ---------- */
/* what the page is drawing, said plainly, including every case where it is not the primary */
function srcLine(){
  /* no series, no line: the message in the chart box is what the visitor reads then */
  if(!S.gold.length)return '';
  const stale=AR(S.gold[S.gold.length-1].time);
  if(S.goldCache)return 'الشموع من نسخة Spot محفوظة على جهازك (آخر شمعة '+stale+') لأن المصدر مش راضي يرد دلوقتي. الرقم الكبير فوري من Gold API.';
  const md=mirrorDate(),lb=lastBarTime(),fp=SPOT_META.firstParty;
  let t=(marketState().open?'السعر الكبير فوري من Gold API.':'السعر الكبير هو آخر إغلاق من Gold API.')+' الشموع من '+(fp?'مصدرين: futures قبل '+AR(fp)+'، وSpot بعده':'Spot الذهب الحقيقي');
  t+=md?' من xaus.com (نسخة عندنا آخر تحديث لها '+ARDT(SPOT_META.mirroredAt.getTime())+')':' من xaus.com';
  const mktOpen=marketState().open;
  t+=lb&&lb===dstr(Date.now())&&mktOpen?'، وآخر شمعة في الرسم هي نفس السعر الفوري اللي فوق.':(mktOpen?'، وآخر شمعة في الرسم يوم '+AR(lb)+'، والسعر الكبير فوري.':'، وآخر شمعة في الرسم يوم '+AR(lb)+'، والرقم الكبير هو آخر إغلاق.');
  return t;
}
const lastBarTime=()=>{const a=GOLD();return a.length?a[a.length-1].time:null};
const mirrorDate=()=>SPOT_META.mirroredAt?dstr(SPOT_META.mirroredAt.getTime()):null;
/* which of the visible candles are real spot and which are the futures portion of the history */
function goldSrcNote(c){
  const all=(c&&c.data)||[];
  const span={d:90,w:70,m:36}[S.tf]||90;
  const d=all.slice(-span);
  const fp=SPOT_META.firstParty;
  const fut=fp?d.filter(x=>x.time<fp).length:0;
  const live=d.length-fut;
  const unit=S.tf==='w'?'أسبوع':S.tf==='m'?'شهر':'يوم';
  let t='الرسم: <b>Spot الذهب</b> من xaus.com. ';
  if(!fp||!fut)t+='كل الشموع الظاهرة ('+live+' '+unit+') Spot حقيقي.';
  else if(!live)t+='كل الشموع الظاهرة ('+fut+' '+unit+') قبل '+AR(fp)+'، وهي عقود COMEX مش Spot.';
  else t+='الشموع قبل '+AR(fp)+' محسوبة من عقود COMEX، وبعدها Spot حقيقي.';
  t+=' الافتتاح = إغلاق اليوم السابق. ';
  const mktOpen=marketState().open;
  t+=lastBarTime()===dstr(Date.now())&&mktOpen?'وآخر شمعة = السعر الفوري اللي فوق.':(mktOpen?'وآخر شمعة في الرسم يوم '+AR(lastBarTime())+'، والسعر الكبير فوري.':'وآخر شمعة في الرسم يوم '+AR(lastBarTime())+'، والرقم الكبير هو آخر إغلاق.');
  const md=mirrorDate();
  if(md)t+=' الشموع من نسخة عندنا آخر تحديث لها '+AR(md)+'.';
  if(S.goldCache)t+=' <b>نسخة محفوظة على جهازك.</b>';
  return t;
}
/* the dollar tab draws USD/EGP, so its note has to describe that series and not the gold candles */
function usdSrcNote(){
  const last=S.fx&&S.fx.length?S.fx[S.fx.length-1]:null;
  let t='الرسم: <b>سعر الدولار</b> USD/EGP من Frankfurter — سعر واحد في اليوم، مش شموع ساعة. ';
  t+=S.tf==='d'?'الخط نقطة لكل يوم مسجّل عند المصدر.':'الشموع متجمّعة من القيم اليومية: افتتاح الشمعة أول يوم فيها، وإغلاقها آخر يوم، وأعلاها وأقلها أعلى وأقل قيمة يومية جوّاها.';
  if(last)t+=' آخر نقطة في الرسم هي آخر سعر يومي عند المصدر ('+AR(last.time)+')، و'+(marketState().open
    ?'السعر الفوري اللي فوق من open.er-api.com فممكن يختلف عنها.'
    :'الرقم اللي فوق هو آخر قراءة عند المصدر، لأن سوق الصرف مقفول.');
  return t;
}
/* the comparison tab draws two indexed lines, not gold candles */
function cmpSrcNote(){
  return 'الرسم: <b>مقارنة محسوبة</b> — جرام 21 بالجنيه (شموع Spot الذهب × الدولار اليومي) مقابل الدولار، والاتنين مبدوءين من 100 في أول الفترة، فالأرقام نسبة مش سعر. آخر نقطة في الاتنين هي '+(marketState().open?'تقييم النهاردة بالسعر الفوري.':'تقييم آخر إغلاق، لأن السوق مقفول.');
}
/* one note per tab, for the series that tab actually draws */
function chartSrcNote(c){
  if(S.asset==='usd')return usdSrcNote();
  if(S.asset==='cmp')return cmpSrcNote();
  return goldSrcNote(c);
}
const NOTES={
 gold:'شموع <b>Spot الذهب</b> XAU/USD اليومية من xaus.com. الافتتاح = إغلاق اليوم السابق (المصدر مش بيوفر افتتاح)، وما قبل 24 نوفمبر 2026 محسوب من عقود COMEX.',
 gram:'<b>محسوب:</b> شموع Spot الذهب × سعر الدولار اليومي ÷ 31.1035 × 21/24. مرجعي، بدون مصنعية، ومش سعر الصاغة.',
 usd:'سعر الدولار اليومي من <b>Frankfurter</b> (سعر واحد في اليوم، مش شموع ساعة). في "يوم" خط، وفي "أسبوع/شهر" شموع من القيم اليومية.',
 cmp:'<b>مقارنة محسوبة:</b> جرام الذهب عيار 21 بالجنيه (من Spot الذهب × الدولار) مقابل سعر الدولار، الاتنين مبدوءين من 100 في أول الفترة. بيانات يومية، مرجعية.'
};
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let chart=null,list=[],cur=null,hovering=false,visKey=null;
function cTheme(){const l=S.theme==='light';return {layout:{background:{type:'solid',color:'transparent'},textColor:l?'#4a6870':'#7f9a9c',fontFamily:'Cairo, sans-serif'},
  grid:{vertLines:{color:l?'rgba(7,151,140,.08)':'rgba(25,211,197,.06)'},horzLines:{color:l?'rgba(7,151,140,.1)':'rgba(25,211,197,.08)'}},
  rightPriceScale:{borderColor:l?'rgba(7,151,140,.3)':'rgba(25,211,197,.2)'},timeScale:{borderColor:l?'rgba(7,151,140,.3)':'rgba(25,211,197,.2)',rightOffset:3}}}
/* The time axis is part of the page, so it is Arabic too: month names in Arabic, digits Western. */
const AR_MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const EN_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
/* A phone axis is a third as wide, so it gets the same month in a shorter word: "14 Sep" where the
   desktop reads "14 September", "14 ديس" where it reads "14 ديسمبر". The month always stays, so a
   label never turns into a bare day number. */
const AR_MONTHS_SHORT=['ينا','فبر','مارس','أبر','مايو','يون','يول','أغس','سبتم','أكت','نوف','ديس'];
const EN_MONTHS_SHORT=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const narrowAxis=()=>(($('chart')||{}).clientWidth||1014)<700;
const MONTHS=()=>I18N.lang==='en'?(narrowAxis()?EN_MONTHS_SHORT:EN_MONTHS):(narrowAxis()?AR_MONTHS_SHORT:AR_MONTHS);
function tickText(time,type){
  let y,m,d;
  if(typeof time==='string'){y=+time.slice(0,4);m=+time.slice(5,7);d=+time.slice(8,10)}
  else if(time&&typeof time==='object'){y=time.year;m=time.month;d=time.day}
  else{const dt=new Date(time*1000);y=dt.getUTCFullYear();m=dt.getUTCMonth()+1;d=dt.getUTCDate()}
  if(type===0)return String(y);
  if(type===1)return MONTHS()[m-1];
  /* the daily view is read in months, so a tick inside a month carries no label: printing the month
     name and "14 سبتمبر" side by side reads as two different things saying the same word */
  if(S.tf==='d')return '';
  return d+' '+MONTHS()[m-1];
}
/* The axis prints its labels inside the chart, centred on the tick, so a mark near either edge gets
   its word cut in half ("September" came out as "eptember"). The width of each label is measured in
   the axis' own font and a label that would be cut is left out instead of printed in half; the tick
   itself stays, so the axis still says where the month starts. */
const axisCv=document.createElement('canvas').getContext('2d');
let axisFont='';
function axisTextWidth(t){
  if(!axisFont&&chart){const l=chart.options().layout;axisFont=(l.fontSize||12)+'px '+(l.fontFamily||'sans-serif')}
  if(!axisFont)return 0;
  axisCv.font=axisFont;return axisCv.measureText(t).width;
}
/* The axis decides how far apart its marks go from one number: how many characters the widest label
   has. It assumes 8, and "21 September" is twelve, so on the weekly view the month label and the
   date of the last candle ended up side by side. The number here is the real widest label, measured
   in the axis' own font, plus the gap the labels should keep: roomy on a desktop, tighter on a
   phone, where a roomy gap would leave the axis with a single label. */
function axisMarkLength(){
  if(!chart)return 8;
  const l=chart.options().layout;
  axisFont=(l.fontSize||12)+'px '+(l.fontFamily||'sans-serif');
  axisCv.font=axisFont;
  let longest=0;
  for(const m of MONTHS()){const w=axisCv.measureText(S.tf==='d'?m:'30 '+m).width;if(w>longest)longest=w}
  const narrow=narrowAxis();
  const gap=narrow?12:40;
  /* the weekly view ends on a date ("21 Dec"), which is wider than a month name, so it keeps more
     room between marks than the monthly view, whose labels are years and fit closer together */
  const floor=narrow?(S.tf==='w'?8:6):8;
  return Math.max(floor,Math.min(14,Math.round((longest+gap)/10)));
}
function tickLabel(time,type){
  const text=tickText(time,type);
  if(!text||!chart)return text;
  const x=chart.timeScale().timeToCoordinate(time);
  if(x==null)return text;
  const box=$('chart');if(!box)return text;
  /* the price scale is drawn over the right end of the axis, so the axis really ends where the price
     scale begins: a label that runs past it is covered by it, not printed */
  const right=box.clientWidth-(chart.priceScale('right').width()||0);
  const half=axisTextWidth(text)/2;
  return (x-half<1||x+half>right-2)?'':text;
}
/* the last-price pill is drawn on the price axis, so the tick label at that height would show a
   second number under it: the band is the pill's own height in price units, and any tick inside it
   prints nothing. It is recomputed whenever the visible window moves. */
let axisHide=null,axisLast=null,axisFmt=null;
function refreshAxisBand(){
  axisHide=null;
  if(!chart||!cur||cur.kind==='cmp'||!cur.data||!cur.data.length)return;
  const lr=chart.timeScale().getVisibleLogicalRange();if(!lr)return;
  const d=cur.data,n=d.length;
  const a=Math.max(0,Math.floor(lr.from)),b=Math.min(n-1,Math.ceil(lr.to));
  if(b<=a)return;
  let lo=Infinity,hi=-Infinity;
  for(let i=a;i<=b;i++){const x=d[i];
    const hv=x.high!=null?x.high:(x.value!=null?x.value:x.close);
    const lv=x.low!=null?x.low:(x.value!=null?x.value:x.close);
    if(hv>hi)hi=hv;if(lv<lo)lo=lv}
  const last=d[n-1],p=last.close!=null?last.close:last.value;
  if(p==null||!isFinite(lo)||!isFinite(hi)||hi<=lo)return;
  /* the pixel scale comes from the series itself: two prices one point apart give the points per
     pixel, so the band is exactly the pill's height however the price scale is zoomed */
  const ser=list[0];
  let perPx=0;
  if(ser){const y1=ser.priceToCoordinate(p),y2=ser.priceToCoordinate(p+1);
    if(y1!=null&&y2!=null&&y1!==y2)perPx=1/Math.abs(y2-y1)}
  if(!perPx){const h=($('chart')||{}).clientHeight||380;perPx=(hi-lo)/h}
  const half=20*perPx;
  axisLast=p;
  axisHide=[p-half,p+half];
}
function ensureChart(){
  if(chart)return;
  if(!window.LightweightCharts){$('cmsg').classList.remove('sk');$('cmsg').textContent='تعذر تحميل مكتبة الرسم';return}
  chart=LightweightCharts.createChart($('chart'),Object.assign({autoSize:true,
    localization:{locale:NUMLOC(),dateFormat:'dd MMM yyyy'},
    crosshair:{mode:0,vertLine:{color:'rgba(25,211,197,.5)',labelBackgroundColor:'#0aa89c'},horzLine:{color:'rgba(25,211,197,.5)',labelBackgroundColor:'#0aa89c'}}},cTheme()));
  chart.timeScale().applyOptions({tickMarkFormatter:tickLabel});
  chart.timeScale().subscribeVisibleLogicalRangeChange(()=>{
    refreshAxisBand();
    if(axisFmt)chart.applyOptions({localization:{priceFormatter:axisFmt}});
  });
  chart.subscribeCrosshairMove(onCross);
}
function lastBar(){return cur&&cur.data&&cur.data.length?cur.data[cur.data.length-1]:null}
function onCross(p){
  if(!list.length)return;
  const has=p&&p.time&&p.seriesData&&p.seriesData.size;
  if(cur&&cur.kind==='cmp'){
    if(!has){showOhlc(null);return}
    const a=p.seriesData.get(list[0]),b=p.seriesData.get(list[1]);
    $('ohlc').innerHTML=`<span style="color:${css('--gold')}">ذهب 21: <b>${a?fmt(a.value,1):'--'}</b></span><span style="color:${css('--teal')}">دولار: <b>${b?fmt(b.value,1):'--'}</b></span>`;return}
  const v=has?p.seriesData.get(list[0]):null;showOhlc(v||lastBar());
  if(S.asset==='gold'&&has&&v){hovering=true;const c=v.close!=null?v.close:v.value;$('big').textContent=fmt(c,2);
    /* the pound figure beside the ounce is that candle's own ounce, not today's: two numbers printed
       together have to agree arithmetically */
    const os=$('ozsub');if(os)os.textContent=S.usd?'≈ '+fmt(c*S.usd,0)+' جنيه':'';
    const t=typeof p.time==='string'?p.time:(p.time.year+'-'+String(p.time.month).padStart(2,'0')+'-'+String(p.time.day).padStart(2,'0'));
    $('hov').textContent='سعر إغلاق Spot الذهب يوم '+AR(t)+(marketState().open&&S.oz?' ('+sgn(pct(c,S.oz))+' للسعر الحي)':'')}
  else if(hovering){hovering=false;$('hov').innerHTML='&nbsp;';$('big').textContent=fmt(spotNow(),2);
    const os=$('ozsub');if(os){const o=spotNow();os.textContent=o&&S.usd?'≈ '+fmt(o*S.usd,0)+' جنيه':''}}
}
function showOhlc(b){
  const el=$('ohlc');if(!b||!cur){el.innerHTML='&nbsp;';return}
  const f=v=>fmt(v,cur.dec);
  if(b.open!=null){
    /* the same call the day chip uses, so the % under the chart and the chip are one number */
    const i=cur.data?cur.data.findIndex(x=>x.time===b.time):-1;
    const ch=i>0?changeVsPrev(cur.data,i):(b.close-b.open)/b.open*100;
    const win=S.tf==='w'?' (أسبوع)':S.tf==='m'?' (شهر)':'';
    el.innerHTML=`<span class="ohl">آخر شمعة</span><span>O <b>${f(b.open)}</b></span><span>H <b>${f(b.high)}</b></span><span>L <b>${f(b.low)}</b></span><span>C <b>${f(b.close)}</b>${cur.unit?' <span class="ohl">'+cur.unit+'</span>':''}</span><span class="${ch>=0?'up':'down'}">${ch>=0?'+':''}${fmt(ch,2)}%${win}</span>`}
  else el.innerHTML=`<span><b>${f(b.value)}</b></span>`;
}
/* The last point of any series is the live number the page shows, never a stale close. If the
   source has not printed today yet, today's candle opens at the previous close, which is what the
   day's change is measured from anyway. */
function patchLive(d,val){
  if(!d||!d.length||val==null||!Number.isFinite(val))return d||[];
  const today=dstr(Date.now()),out=d.slice(),last=out[out.length-1];
  const gap=Math.round((Date.parse(today)-Date.parse(last.time))/864e5);
  if(last.time===today){out[out.length-1]={time:last.time,open:last.open,close:val,high:Math.max(last.high!=null?last.high:val,val),low:Math.min(last.low!=null?last.low:val,val)}}
  else if(gap>0&&gap<=4){out.push({time:today,open:last.close,high:Math.max(last.close,val),low:Math.min(last.close,val),close:val})}
  return out;
}
/* the gold series as the page draws it: one series and one last point, used by the chart, the
   chips, the cards and the calculator, so they cannot disagree */
let GOLDSER=[];
function buildGoldSeries(){
  /* a closed market has no bar for today: the series ends on the last real close, so the chart, the
     hero curve and the «اليوم» chip can never measure a day nobody traded */
  GOLDSER=marketState().open?patchLive(S.gold,S.oz):(S.gold||[]).slice();
  return GOLDSER}
const GOLD=()=>GOLDSER.length?GOLDSER:S.gold;
/* the one change measurement on the page: a bar against the close before it */
function changeVsPrev(d,i){const b=d&&d[i],p=d&&i>0?d[i-1]:null;if(!b)return null;
  if(p)return pct(p.close,b.close);
  return b.open!=null?pct(b.open,b.close):null}
function seriesData(){
  const a=S.asset,tf=S.tf;
  if(a==='gold')return {kind:'candle',data:aggregate(GOLD(),tf),dec:2,pre:'',unit:'$'};
  if(a==='gram')return {kind:'candle',data:patchLive(aggregate(GRAM,tf),nowGram()),dec:0,pre:''};
  if(a==='usd'){if(tf==='d')return {kind:'line',data:S.fx,dec:3,pre:''};
    const f=S.fx.map(x=>({time:x.time,open:x.value,high:x.value,low:x.value,close:x.value}));
    return {kind:'candle',data:aggregate(f,tf),dec:3,pre:''}}
  // compare
  let g=GRAM.filter(x=>fxAt(x.time)!=null);
  const from=S.cr?dstr(Date.now()-S.cr*864e5):'0000';
  g=g.filter(x=>x.time>=from);if(!g.length)return {kind:'cmp',data:[],dec:1,pre:''};
  const g0=g[0].close,f0=fxAt(g[0].time);
  const gs=g.map(x=>({time:x.time,value:x.close/g0*100}));
  const fs=g.map(x=>({time:x.time,value:fxAt(x.time)/f0*100}));
  /* the last point is today's valuation, so the chart ends on the same number the calculator uses */
  const nowG=nowGram();
  if(nowG!=null&&S.usd){
    const t=dstr(Date.now());
    if(gs[gs.length-1].time===t){gs[gs.length-1].value=nowG/g0*100;fs[fs.length-1].value=S.usd/f0*100}
    else{gs.push({time:t,value:nowG/g0*100});fs.push({time:t,value:S.usd/f0*100})}
  }
  return {kind:'cmp',data:g,dec:1,pre:'',g:gs,f:fs};
}
function markers(c){
  const d=c.data;if(!d||d.length<3)return[];
  const m=[];const isC=d[0].open!=null;
  const H=x=>isC?x.high:x.value,L=x=>isC?x.low:x.value;
  let hi=d[0],lo=d[0],mv=null,mvp=0;
  for(const x of d){if(H(x)>H(hi))hi=x;if(L(x)<L(lo))lo=x;}
  for(let i=1;i<d.length;i++){const a=isC?d[i].close:d[i].value,b=isC?d[i-1].close:d[i-1].value;const p=pct(b,a);if(Math.abs(p)>Math.abs(mvp)){mvp=p;mv=d[i]}}
  const en=I18N.lang==='en';
  const unit=en?(S.tf==='d'?'day':S.tf==='w'?'week':'month'):(S.tf==='d'?'اليوم':S.tf==='w'?'الأسبوع':'الشهر');
  m.push({time:hi.time,position:'aboveBar',color:css('--gold'),shape:'arrowDown',text:(en?'High ':'أعلى ')+c.pre+fmt(H(hi),c.dec)});
  m.push({time:lo.time,position:'belowBar',color:css('--down'),shape:'arrowUp',text:(en?'Low ':'أدنى ')+c.pre+fmt(L(lo),c.dec)});
  if(mv&&mv.time!==hi.time&&mv.time!==lo.time)m.push({time:mv.time,position:p=>0,color:css('--teal'),shape:'circle',text:''});
  const mk=m.filter(x=>typeof x.position==='string');
  if(mv&&mv.time!==hi.time&&mv.time!==lo.time)mk.push({time:mv.time,position:mvp>=0?'aboveBar':'belowBar',color:css('--teal'),shape:'circle',text:(en?'Biggest move ':'أكبر حركة ')+sgn(mvp)});
  mk.sort((a,b)=>a.time<b.time?-1:a.time>b.time?1:0);
  const mkn=$('mknote');if(mkn)mkn.textContent='العلامات على الرسم (أعلى/أدنى/أكبر حركة خلال '+unit+') محسوبة من البيانات الظاهرة، مش أخبار.';
  return mk;
}
function drawChart(){
  document.querySelectorAll('#asset button').forEach(b=>b.classList.toggle('on',b.dataset.a===S.asset));
  document.querySelectorAll('#tf button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.tf));
  document.querySelectorAll('#cr button').forEach(b=>b.classList.toggle('on',+b.dataset.r===S.cr));
  $('tf').style.display=S.asset==='cmp'?'none':'';$('cr').style.display=S.asset==='cmp'?'':'none';
  const mkn0=$('mknote');if(mkn0)mkn0.textContent='';
  const cc0=$('cchips');if(cc0)cc0.innerHTML='';
  if(!S.gold.length)return;
  ensureChart();if(!chart)return;
  chart.timeScale().applyOptions({tickMarkMaxCharacterLength:axisMarkLength()});
  cur=seriesData();
  const m=$('cmsg');
  /* a tab with nothing to draw must not sit on top of the previous tab's series: clear the chart and
     the readout first, so the message stands alone instead of labelling gold candles as grams */
  if(!cur.data.length){
    for(const s of list)chart.removeSeries(s);list=[];hovering=false;
    $('ohlc').innerHTML='&nbsp;';$('hov').innerHTML='&nbsp;';const gs0=$('gsrc');if(gs0)gs0.innerHTML='';
    m.classList.remove('sk');m.style.display='flex';m.textContent='مفيش بيانات لهذه الفترة';return}
  m.style.display='none';
  /* keep the visitor's zoom only while the same series is being redrawn (a live tick); a
     timeframe or asset change gets the default window for that view */
  const visKeyNow=S.asset+'|'+S.tf;
  const vis=visKeyNow===visKey?chart.timeScale().getVisibleLogicalRange():null;
  visKey=visKeyNow;
  for(const s of list)chart.removeSeries(s);list=[];hovering=false;$('hov').innerHTML='&nbsp;';
  /* the pill carries the unit word; the axis ticks do not repeat it on every line, and no tick label
     sits under the pill where it would show a second number through it */
  const fmtPrice=v=>fmt(v,cur.dec)+(cur.unit?' '+cur.unit:'');
  const fmtAxis=v=>{
    /* the last price keeps its pill, unit and all; every other tick inside the pill's band is
       dropped so no second number shows through the pill */
    if(axisLast!=null&&Math.abs(v-axisLast)<1e-6)return fmtPrice(v);
    if(axisHide&&v>axisHide[0]&&v<axisHide[1])return '';
    return fmt(v,cur.dec);
  };
  axisFmt=fmtAxis;
  chart.applyOptions({localization:{locale:NUMLOC(),dateFormat:'dd MMM yyyy',priceFormatter:fmtAxis}});
  const pf={type:'custom',formatter:fmtPrice,minMove:Math.pow(10,-cur.dec)};
  const up=css('--up'),dn=css('--down');
  if(cur.kind==='candle'){
    const s=chart.addCandlestickSeries({upColor:up,downColor:dn,borderUpColor:up,borderDownColor:dn,wickUpColor:up,wickDownColor:dn,priceFormat:pf});
    s.setData(cur.data);s.setMarkers(markers(cur));list=[s];
  }else if(cur.kind==='line'){
    const s=chart.addAreaSeries({lineColor:up,topColor:'rgba(25,211,197,.35)',bottomColor:'rgba(25,211,197,0)',lineWidth:2,priceFormat:pf});
    s.setData(cur.data);s.setMarkers(markers({data:cur.data.map(x=>({time:x.time,value:x.value})),pre:'',dec:3}));list=[s];
  }else{
    const a=chart.addLineSeries({color:css('--gold'),lineWidth:2,priceFormat:pf,title:I18N.lang==='en'?'Gold 21':'ذهب 21'});
    const b=chart.addLineSeries({color:css('--teal'),lineWidth:2,priceFormat:pf,title:I18N.lang==='en'?'USD':'دولار'});
    a.setData(cur.g);b.setData(cur.f);list=[a,b];
    const n=cur.g.length,ga=cur.g[n-1].value,fa=cur.f[n-1].value;
    const mkn1=$('mknote');if(mkn1)mkn1.textContent=`من ${AR(cur.g[0].time)}: 100 جنيه بقوا ${fmt(ga,1)} في الذهب (عيار 21 محسوب) و${fmt(fa,1)} في الدولار. فرق ${fmt(Math.abs(ga-fa),1)} نقطة لصالح ${ga>=fa?'الذهب':'الدولار'}.`;
    const cc=$('cchips');
    if(cc)cc.innerHTML=[{t:'<small>100 جنيه في الذهب</small>'+fmt(ga,1)},{t:'<small>100 جنيه في الدولار</small>'+fmt(fa,1)},
      {t:'فرق '+fmt(Math.abs(ga-fa),1)+' لصالح '+(ga>=fa?'الذهب':'الدولار'),cls:ga>=fa?'up':'down'}].map(chipHTML).join('');
  }
  /* the daily view draws the candles of the last 90 calendar days, not the last 90 candles: the same
     window the 90-day high chip and the hero curve use, so the chip is the maximum of what is drawn */
  const n=cur.data.length;
  const span=cur.kind==='cmp'?n:(S.tf==='d'?Math.max(5,GOLD().filter(x=>x.time>=dstr(Date.now()-90*864e5)).length):({w:70,m:36}[S.tf]));
  /* the blank space after the last candle is what gives the last date label room to print whole:
     a phone needs one more bar of it than a desktop, or that label lands under the price scale */
  const pad=narrowAxis()?5:3;
  if(vis&&cur.kind!=='cmp'&&n>2){const to=Math.min(vis.to,n+pad);chart.timeScale().setVisibleLogicalRange({from:Math.max(0,Math.min(vis.from,to-5)),to})}
  else if(n>span)chart.timeScale().setVisibleLogicalRange({from:n-span,to:n+pad});else chart.timeScale().fitContent();
  const gsr=$('gsrc');if(gsr)gsr.innerHTML=chartSrcNote(cur);
  /* the window is set above, so the pill's height in price units is known only now */
  refreshAxisBand();chart.applyOptions({localization:{priceFormatter:fmtAxis}});
  if(cur.kind==='cmp'){cur.data=[]; cur.data=cur.g}
  showOhlc(cur.kind==='cmp'?null:lastBar());
  if(cur.kind==='cmp')$('ohlc').innerHTML='&nbsp;';
}
function drawHero(){
  const c=GOLD().filter(x=>x.time>=dstr(Date.now()-90*864e5));if(c.length<5)return;
  const ys=c.map(x=>x.close),mn=Math.min(...ys),mx=Math.max(...ys);
  const X=i=>10+i*(780/(c.length-1)),Y=v=>225-(v-mn)/(mx-mn||1)*185;
  $('hline').setAttribute('d',c.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+','+Y(x.close).toFixed(1)).join(''));
  const h=$('hdot');h.setAttribute('cx',X(c.length-1));h.setAttribute('cy',Y(c[c.length-1].close));
}

/* a live tick moves the chart's last candle as well, so the % under the chart and the chip stay
   one number instead of drifting apart between refreshes */
function syncChartLast(){
  if(!chart||!cur||cur.kind!=='candle'||S.asset!=='gold')return;
  const want=GOLD(),last=want[want.length-1],shown=cur.data&&cur.data[cur.data.length-1];
  if(!last||!shown)return;
  if(shown.time!==last.time||Math.abs(shown.close-last.close)>1e-9)drawChart();
}

/* ---------- what if ---------- */
function wiRun(){
  const amt=+$('wiamt').value||0,date=$('widate').value,box=$('wires'),hint=$('wihint');
  const gm=GRAM.length?GRAM[0].time:null,today=dstr(Date.now());
  /* the empty state is deliberate: the calculator opens with no amount and no date, and each one
     says which of the two it still needs instead of printing a zero or a divide-by-zero */
  if(hint)hint.textContent=date?('تاريخ الشراء: '+AR(date)):'اختار تاريخ من الأزرار السريعة أو من التقويم.';
  /* no series, same sentence the chart box uses: one string, so the two can never say different things
     about the same missing series */
  if(!GOLD().length){box.innerHTML='<div class="small">'+noChartMsg()+'</div>';return}
  if(!date){box.innerHTML='<div class="small">اختار تاريخ الشراء الأول (زر سريع فوق، أو التقويم).</div>';return}
  const row=GOLD().find(x=>x.time>=date)||null;
  if(!row||!gm||date<gm||date>today){box.innerHTML=`<div class="small">اختار تاريخ بين ${gm?AR(gm):''} والنهاردة.</div>`;return}
  if(!(amt>0)){box.innerHTML=`<div class="small">التاريخ متظبط على ${AR(date)}. اكتب المبلغ بالجنيه علشان نحسب النتيجة.</div>`;return}
  const gb=GRAM.find(x=>x.time>=date);const f0=fxAt(gb.time),nowG=g21(),nowF=S.usd;
  if(!nowG||!nowF){box.innerHTML='<div class="small">بانتظار الأسعار الحية...</div>';return}
  /* GRAM is the 21-karat gram series, so the karat the visitor picked scales the price paid per gram
     and the price it is worth today alike. The EGP result is the same ratio either way: what the
     karat changes is how many grams the money bought and what each gram cost. */
  const kf=S.k/21,gk=gb.close*kf,nowGk=nowG*kf;
  const grams=amt/gk,gv=grams*nowGk,gp=pct(amt,gv);
  const dol=amt/f0,dv=dol*nowF,dp=pct(amt,dv);
  const win=gv>=dv?'g':'d';
  /* the entry price is spot only from the spot source's first-party date: before that the daily
     series is the COMEX portion, so the result says which one it used where the result is shown,
     not in a footnote below it */
  const fp=SPOT_META.firstParty;
  const fut=fp&&gb.time<fp;
  const basis=fut
    ?`<div class="basis warn"><b>سعر الشراء ده من عقود COMEX مش Spot</b> (${AR(gb.time)}؛ الـSpot الحقيقي عندنا بيبدأ ${AR(fp)}). المقارنة بسعر النهاردة — وهو Spot — بتبقى بين مصدرين مختلفين.</div>`
    :`<div class="basis">سعر الشراء ده محسوب من <b>Spot الذهب</b> الحقيقي يوم ${AR(gb.time)}.</div>`;
  box.innerHTML=basis+`<div class="${win==='g'?'win':''}"><h3>ذهب عيار ${S.k} (محسوب من ${fut?'COMEX':'Spot الذهب'})</h3><div class="v">${fmt(gv,0)} جنيه</div><div class="small">اشتريت ${fmt(grams,1)} جرام بسعر ${fmt(gk,0)} للجرام يوم ${AR(gb.time)} | <b class="${gp>=0?'up':'down'}">${sgn(gp)}</b></div>${S.k===21?'':'<div class="small" style="margin-top:4px">'+KNOTE+'</div>'}</div>
  <div class="${win==='d'?'win':''}"><h3>دولار</h3><div class="v">${fmt(dv,0)} جنيه</div><div class="small">اشتريت ${fmt(dol,0)}$ بسعر ${fmt(f0,2)} | <b class="${dp>=0?'up':'down'}">${sgn(dp)}</b></div></div>
  <div><h3>النتيجة</h3><div class="v">${win==='g'?'الذهب':'الدولار'} كسب أكتر</div><div class="small">الفرق ${fmt(Math.abs(gv-dv),0)} جنيه على ${fmt(amt,0)} جنيه</div></div>`;
}

/* ---------- self-heal ---------- */
/* A visitor whose one Spot request failed is drawing the copy kept on their own device, and would
   stay on it for the whole session. While that is what the page is drawing, retry the Spot series;
   when it answers, rebuild everything the series drives, including the past calculator's date floor. */
let healing=false,healFails=0,healNext=0;
async function healSpot(){
  if(!S.goldCache)return 'skip';
  if(healing)return 'busy';
  healing=true;
  try{
    const out=await loadSpotDaily();
    saveHist('spot',out);
    S.goldSrc='spot';S.goldCache=false;S.histSrc='live';S.gold=out;
    recomputeStories();
    $('widate').min=GRAM[0].time;$('widate').max=dstr(Date.now());
    if($('widate').value)wiRun();
    render();drawHero();drawChart();
    return 'healed';
  }catch(e){return 'failed'}
  finally{healing=false}
}
/* the tick stays five minutes, but a heal that keeps failing waits 15 then 30 minutes before the
   next attempt: retrying every five minutes on a rate-limited connection only keeps it limited */
async function healTick(){
  if(Date.now()<healNext)return;
  const r=await healSpot();
  if(r==='failed'){healFails++;const wait=[0,15*60000,30*60000][Math.min(healFails,2)]||30*60000;healNext=Date.now()+wait}
  else if(r==='healed'||r==='skip'){healFails=0;healNext=0}
}

/* ---------- wiring ---------- */
function applyTheme(){document.documentElement.dataset.theme=S.theme;$('th').textContent=S.theme==='light'?'☾':'☀';
  document.querySelector('meta[name=theme-color]').content=S.theme==='light'?'#eaf4f4':'#050a0f';
  try{localStorage.setItem('theme',S.theme)}catch(e){}
  if(chart){chart.applyOptions(cTheme());drawChart()}}
$('th').onclick=()=>{S.theme=S.theme==='light'?'dark':'light';applyTheme()};
$('tabs').onclick=e=>{const k=e.target.dataset.k;if(k){S.k=+k;render();wiRun()}};
$('pm').onclick=e=>{const m=e.target.dataset.m;if(m&&!e.target.disabled){S.pm=m;render()}};
$('camt').oninput=()=>{if(S.cm==='gold')goldConv('f');else if(window.GULF)GULF.conv('f')};
if($('cegp'))$('cegp').oninput=()=>{if(S.cm==='gold')goldConv('e');else if(window.GULF)GULF.conv('e')};
/* the arrow flips which box is the source, and puts the cursor there: the direction changes, the
   numbers do not */
if($('cswap'))$('cswap').onclick=()=>{
  if(S.cm==='gold'){S.gside=S.gside==='f'?'e':'f';goldConv();const b=$(S.gside==='f'?'camt':'cegp');if(b)b.focus()}
  else if(window.GULF){const s=GULF.flip();const b=$(s==='f'?'camt':'cegp');if(b)b.focus()}
};
$('cmode').onclick=e=>{const m=e.target.dataset.cm;if(!m||m===S.cm)return;S.cm=m;
  document.querySelectorAll('#cmode button').forEach(b=>b.classList.toggle('on',b.dataset.cm===m));
  /* 1000 dollars and 1000 grams are not the same question: the box starts empty in the new mode */
  const b1=$('camt'),b2=$('cegp');if(b1)b1.value='';if(b2)b2.value='';
  S.gside='f';render();if(window.GULF)GULF.render()};
if($('d'))$('d').oninput=render;
$('rf').onclick=()=>{UI.retryN=0;refresh()};
$('asset').onclick=e=>{const a=e.target.dataset.a;if(a){S.asset=a;drawChart()}};
$('tf').onclick=e=>{const t=e.target.dataset.t;if(t){S.tf=t;drawChart()}};
$('cr').onclick=e=>{const r=e.target.dataset.r;if(r!=null){S.cr=+r;drawChart()}};
$('wiamt').oninput=wiRun;
$('widate').onchange=()=>{[...$('wiq').children].forEach(x=>x.classList.remove('on'));wiRun()};
$('wiq').onclick=e=>{const b=e.target.closest('button[data-d]');if(!b)return;
  $('widate').value=dstr(Date.now()-+b.dataset.d*864e5);
  [...$('wiq').children].forEach(x=>x.classList.toggle('on',x===b));wiRun()};
applyTheme();paintState();
(async()=>{
  render();
  refresh().then(()=>{loadLocal().then(render);
    /* while a fetch is failing the backoff owns the retries: the fixed ticks would only hammer the source */
    setInterval(()=>{if(UI.state!=='failed')refresh('gold')},30000);
    setInterval(()=>{if(UI.state!=='failed')refresh('usd')},300000);
    setInterval(()=>loadLocal().then(render),300000)});
  /* while drawing a cached copy: retry the Spot series on the five-minute tick and when the tab comes back */
  setInterval(()=>{healTick()},300000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){healNext=0;healTick()}});
  /* The FX leg is started but never awaited before the first draw: the chart draws from our own
     spot file as soon as it lands, and the dollar history tops up the tabs that need it afterwards. */
  const fxJob=loadFxDaily().catch(()=>null);
  const g=await Promise.allSettled([loadGoldDaily()]);
  if(g[0].status==='fulfilled')S.gold=g[0].value;
  if(!S.gold.length){$('cmsg').classList.remove('sk');$('cmsg').style.display='flex';$('cmsg').textContent=noChartMsg();$('big').classList.remove('sk');return}
  recomputeStories();
  window.__ready=true;
  drawHero();if(window.__test)window.__test();drawChart();render();
  const fv=await fxJob;
  if(fv&&fv.length){
    S.fx=fv;recomputeStories();
    if(GRAM.length){$('widate').min=GRAM[0].time;$('widate').max=dstr(Date.now())}
    drawChart();render();
  }
})();

/* the language switch re-renders in place: the data, the karat, the period and the calculators stay */
I18N.onChange(()=>{try{render();paintState();if(chart)drawChart();if($('widate')&&$('widate').value)wiRun();if(window.GULF)GULF.render()}catch(e){}});
