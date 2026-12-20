/* ---------- محوّل العملات مقابل الجنيه ----------
   The question this answers is «الدرهم بكام النهاردة», usually asked a minute before a transfer, so it is
   a converter first and a small table second.

   One feed, one clock. The rates are read out of the same open.er-api.com response that draws the
   USD/EGP card (app.js loadUsd hands it over), so the page never shows two exchange rates carrying two
   different timestamps. This file never fetches anything of its own.

   Change is measured against the last reading this device stored from an earlier day. The provider
   publishes one rate a day, so an earlier stored day is the only honest baseline available without a
   second feed and a second clock. Until one exists the column shows a dash instead of a made-up zero. */
(function(){
const CUR=[
  {c:'USD',ar:'دولار أمريكي',dec:2},
  {c:'AED',ar:'درهم إماراتي',dec:2},
  {c:'SAR',ar:'ريال سعودي',dec:2},
  {c:'QAR',ar:'ريال قطري',dec:2},
  {c:'OMR',ar:'ريال عماني',dec:3}
];
const KEY='hist:gulf';
/* sel: the currency on the chips. rates: EGP per one unit of each currency. at: the provider's own
   timestamp, in ms. prev: the newest stored day older than today, or null. bad: the last USD fetch
   failed, so the rates on screen are older than the page would like to claim. */
const ST={sel:'USD',rates:null,at:null,prev:null,bad:false,last:'f'};
const $=id=>document.getElementById(id);
const byCode=c=>CUR.find(x=>x.c===c);
const cairoDay=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
const chg=(a,b)=>(b-a)/a*100;
/* the same sign form used by the chips above the chart, so a percentage looks the same everywhere */
const signed=p=>(typeof sgn==='function'?sgn(p):(p>=0?'+':'')+fmt(p,2)+'%');

/* ---------- taking the rates ---------- */
function take(rates){
  if(!rates)return;
  const egp=Number(rates.EGP);
  if(!(egp>0))return;
  const out={};
  for(const x of CUR){
    const r=Number(rates[x.c]);
    if(!(r>0))return;          /* one missing currency means the answer is incomplete: take none of it */
    out[x.c]=egp/r;
  }
  ST.rates=out;
  ST.at=S.usdAt?S.usdAt.getTime():null;
  ST.bad=false;
  store(out);
}
/* One small entry per Cairo day, eight days deep, on this device only. Same idea as the page's other
   history keys: nothing leaves the browser and nothing is invented when there is no earlier reading. */
function store(out){
  try{
    const day=ST.at?cairoDay(ST.at):null;
    if(!day)return;
    let arr=[];
    try{arr=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){arr=[]}
    if(!Array.isArray(arr))arr=[];
    arr=arr.filter(x=>x&&x.day&&x.rates&&x.day!==day);
    arr.push({day,rates:out});
    arr.sort((a,b)=>a.day<b.day?-1:1);
    arr=arr.slice(-8);
    localStorage.setItem(KEY,JSON.stringify(arr));
    ST.prev=pickPrev(arr,day);
  }catch(e){}
}
function pickPrev(arr,day){
  const older=arr.filter(x=>x.day<day);
  return older.length?older[older.length-1]:null;
}

/* ---------- painting ---------- */
function paintChips(){
  const el=$('gcur');
  if(!el)return;
  if(!el.children.length){
    el.innerHTML=CUR.map(x=>`<button type="button" data-c="${x.c}" aria-pressed="false">${x.ar}<small>${x.c}</small></button>`).join('');
  }
  [...el.children].forEach(b=>{
    const on=b.dataset.c===ST.sel;
    b.classList.toggle('on',on);
    b.setAttribute('aria-pressed',on?'true':'false');
  });
}
/* The change column only exists when there is a real earlier day to compare against. A column of seven
   dashes on a first visit reads as a fault, not as "not yet", so the column is not drawn at all until
   there is something true to put in it. */
function hasBase(){return !!(ST.prev&&ST.prev.rates)}
function paintTable(){
  const tb=$('gtb');
  if(!tb)return;
  const showChg=hasBase();
  const th=$('gchgh');
  if(th)th.style.display=showChg?'':'none';
  if(!ST.rates){
    tb.innerHTML=CUR.map(x=>`<tr><td>${x.ar} <span class="gcode">${x.c}</span></td><td class="n"><span class="sknum" data-sk="000.0000"></span></td>`
      +(showChg?'<td class="n">—</td>':'')+'</tr>').join('');
    return;
  }
  tb.innerHTML=CUR.map(x=>{
    const v=ST.rates[x.c];
    const was=showChg?ST.prev.rates[x.c]:null;
    const p=was>0?chg(was,v):null;
    const cell=showChg?`<td class="n">${p==null?'<span class="gmu">—</span>':`<span class="${p>=0?'up':'down'}">${signed(p)}</span>`}</td>`:'';
    return `<tr><td>${x.ar} <span class="gcode">${x.c}</span></td><td class="n">${fmt(v,4)}</td>${cell}</tr>`;
  }).join('');
}
/* the line under the table says which day the comparison is against, or why there is no comparison yet */
function paintNote(){
  const el=$('gchgnote');
  if(!el)return;
  if(hasBase()){
    const day=typeof AR==='function'?AR(ST.prev.day):ST.prev.day;
    el.textContent='التغير محسوب عن قراءة '+day+' المحفوظة على جهازك، مش عن سعر بنك.';
  }else{
    /* the column needs a stored reading; the rest of the page does not, and the note says which is which */
    el.textContent='عمود التغير ده لوحده محتاج قراءة محفوظة على جهازك من يوم سابق، فبيظهر بعد ما تزور الصفحة تاني في يوم تاني. باقي الأرقام فوق مش محتاجة أي قراءة محفوظة.';
  }
}
function paintRate(){
  const el=$('grate');
  if(!el)return;
  const x=byCode(ST.sel);
  const v=ST.rates?ST.rates[ST.sel]:null;
  if(v==null){el.innerHTML='&nbsp;';return}
  const back=1/v>=0.1?fmt(1/v,4):fmt(1/v,6);
  /* the two halves wrap as wholes: on a phone the line breaks between them, never inside one */
  el.innerHTML=`<span class="gr">1 ${x.ar} = <b>${fmt(v,4)}</b> جنيه</span><span class="gdot">·</span>`
    +`<span class="gr">1 جنيه = <b>${back}</b> ${x.ar}</span>`;
}
function paintLabel(){
  const x=byCode(ST.sel);
  const l=$('gamtl');
  if(l)l.textContent='المبلغ ('+x.ar+')';
}
function paintSource(){
  const el=$('gsrcline');
  if(!el)return;
  if(!ST.rates){
    el.textContent=ST.bad?'تعذّر جلب سعر الصرف دلوقتي — بنحاول تاني تلقائيًا.':'جاري جلب سعر الصرف...';
    return;
  }
  el.innerHTML='المصدر: نفس مصدر الدولار في الصفحة (ExchangeRate-API) · آخر تحديث عند المصدر: '
    +clockStamp(ST.at)+' بتوقيت القاهرة'+(ST.bad?' · تعذّر التحديث دلوقتي، دي آخر قراءة عندنا':'');
}

function render(){
  if(!$('gulf'))return;
  paintChips();
  paintLabel();
  paintRate();
  paintTable();
  paintNote();
  paintSource();
}

/* ---------- the converter ---------- */
/* Both boxes are live: type in either one and the other follows. Nothing is computed until a number is
   typed, the same way the gold and dollar calculators above start empty. */
function conv(from){
  if(!ST.rates)return;
  const a=$('gamt'),b=$('gamtEgp');
  if(!a||!b)return;
  const v=ST.rates[ST.sel];
  if(from==='f'){
    const n=+a.value;
    b.value=n>0?(n*v).toFixed(2):'';
  }else{
    const n=+b.value;
    a.value=n>0?(n/v).toFixed(byCode(ST.sel).dec):'';
  }
}
/* Recompute from whichever box the visitor last typed in. Switching currency must never overwrite the
   number they typed: someone who entered 10,000 EGP and then picked a different currency still wants
   10,000 EGP, with the foreign side moving. */
function refreshConv(){
  if(!$('gamt')||!$('gamtEgp'))return;
  conv(ST.last);
}

/* ---------- wiring ---------- */
const gc=$('gcur');
if(gc)gc.onclick=e=>{
  const b=e.target.closest('button[data-c]');
  if(!b)return;
  ST.sel=b.dataset.c;
  render();
  refreshConv();
};
const ga=$('gamt'),ge=$('gamtEgp');
if(ga)ga.oninput=()=>{ST.last='f';conv('f')};
if(ge)ge.oninput=()=>{ST.last='e';conv('e')};

window.GULF={
  take(r){take(r);render();refreshConv()},
  render,
  /* app.js reports whether the USD leg failed on this cycle: the table keeps the rates it has and says
     they are older, or says it could not fetch at all when it has none */
  mark(bad){ST.bad=!!bad;render()}
};
render();
})();
