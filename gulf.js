/* ---------- حاسبة العملات مقابل الجنيه ----------
   One card with two modes: gold in grams, and a currency amount into pounds. The rates come from the
   same open.er-api.com response that draws the USD/EGP card (app.js hands it over in loadUsd), so the
   page carries one FX source and one clock. This file never fetches anything of its own. */
(function(){
const CUR=[
  {c:'USD',ar:'دولار أمريكي',dec:2},
  {c:'AED',ar:'درهم إماراتي',dec:2},
  {c:'SAR',ar:'ريال سعودي',dec:2},
  {c:'QAR',ar:'ريال قطري',dec:2},
  {c:'OMR',ar:'ريال عماني',dec:3}
];
/* sel: the currency on the chips. rates: EGP per one unit of each. at: the provider's own timestamp.
   bad: the last USD fetch failed, so the rate on screen is older than the page would like to claim. */
const ST={sel:'USD',rates:null,at:null,bad:false};
const $=id=>document.getElementById(id);
const byCode=c=>CUR.find(x=>x.c===c);
const inFx=()=>typeof S==='undefined'||!S.cm||S.cm==='fx';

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
}
function paintChips(){
  const el=$('gcur');if(!el)return;
  el.innerHTML=CUR.map(x=>`<button type="button" class="${x.c===ST.sel?'on':''}" data-c="${x.c}" aria-pressed="${x.c===ST.sel}">${x.ar} <small>${x.c}</small></button>`).join('');
}
/* the result is the only number this mode prints, so it is computed from the box on every keystroke */
function conv(){
  const box=$('camt'),out=$('cres');
  if(!box||!out)return;
  const v=ST.rates?ST.rates[ST.sel]:null;
  const n=+box.value;
  out.textContent=(v&&n>0)?fmt(n*v,2)+' جنيه':'--';
}
function paintNote(){
  const el=$('cnote');if(!el)return;
  const x=byCode(ST.sel),v=ST.rates?ST.rates[ST.sel]:null;
  if(v==null){el.textContent=ST.bad?'تعذّر جلب سعر الصرف دلوقتي — بنحاول تاني تلقائيًا.':'جاري جلب سعر الصرف...';return}
  /* the FX session is not the gold session: on a weekend the rate is Friday's close, and saying
     «آخر تحديث» with today's date would read as a fresh quote for a money number */
  const live=typeof fxState==='function'?fxState().open:true;
  el.textContent='1 '+x.ar+' = '+fmt(v,4)+' جنيه · سعر سوق مش سعر البنك المركزي المنشور · '
    +(live?'آخر تحديث للمصدر: ':'سوق الصرف مقفول، دي آخر قراءة وصلت من المصدر، مش سعر لحظي: ')+clockStamp(ST.at)
    +(ST.bad?' · تعذّر التحديث دلوقتي، دي آخر قراءة عندنا':'');
}
function render(){
  if(!$('calc'))return;
  paintChips();
  if(!inFx())return;
  const l=$('camtl');if(l)l.textContent='المبلغ ('+byCode(ST.sel).ar+')';
  conv();paintNote();
}
const gc=$('gcur');
if(gc)gc.onclick=e=>{
  const b=e.target.closest('button[data-c]');
  if(!b)return;
  ST.sel=b.dataset.c;
  render();
};
window.GULF={
  take(r){take(r);render()},
  render,
  /* app.js reports whether the USD leg failed on this cycle: the rate keeps what it has and says so */
  mark(bad){ST.bad=!!bad;render()}
};
render();
})();
