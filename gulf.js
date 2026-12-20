/* ---------- حاسبة العملات مقابل الجنيه ----------
   The rate is never fetched by this file. It is derived from the page's own dollar number, so the
   card cannot disagree with the dollar card above it and cannot sit waiting for a request of its own:
   if the dollar is on the page, the converter has a rate.

   The dollar leg is S.usd itself. The four Gulf currencies are cross rates against the dollar, taken
   from the last er-api payload we actually saw, stored on the device, and shipped in this file as a
   dated seed so a first visit with the network blocked still has a usable number. */
(function(){
const CUR=[
  {c:'USD',ar:'دولار أمريكي',dec:2},
  {c:'EUR',ar:'يورو',dec:2},
  {c:'AED',ar:'درهم إماراتي',dec:2},
  {c:'SAR',ar:'ريال سعودي',dec:2},
  {c:'QAR',ar:'ريال قطري',dec:2},
  {c:'OMR',ar:'ريال عماني',dec:3}
];
/* units of each currency per one dollar, as published by the source on 2026-12-20. The euro is here
   for the same reason the Gulf rates are: a first visit with the network blocked still gets a number,
   and the note under the card says it is a seed with a date, never a quote. */
const SEED={EUR:0.935605,AED:3.6725,SAR:3.75,QAR:3.64,OMR:0.384497};
const SEED_AT='2026-12-20';
const KEY='fx:cross';
/* sel: the currency on the chips. cross: USD per unit. at: when those cross rates were read.
   src: 'live' from this visit's payload, 'store' from an earlier visit, 'seed' from this file.
   side: which box the visitor last typed in — the other one is the computed value. */
const ST={sel:'USD',cross:null,at:null,src:'seed',bad:false,side:'f'};
const $=id=>document.getElementById(id);
const byCode=c=>CUR.find(x=>x.c===c);
const inFx=()=>typeof S==='undefined'||!S.cm||S.cm==='fx';

function readStore(){
  try{
    const d=JSON.parse(localStorage.getItem(KEY)||'null');
    if(d&&d.cross&&d.cross.AED>0){ST.cross=d.cross;ST.at=d.at||null;ST.src='store';return}
  }catch(e){}
  ST.cross=Object.assign({},SEED);ST.at=null;ST.src='seed';
}
function saveStore(){try{localStorage.setItem(KEY,JSON.stringify({cross:ST.cross,at:ST.at}))}catch(e){}}
function take(rates){
  if(!rates)return;
  const egp=Number(rates.EGP);
  if(!(egp>0))return;
  const cross={};
  for(const x of CUR){
    if(x.c==='USD')continue;
    const r=Number(rates[x.c]);
    if(!(r>0))return;          /* one missing currency means the answer is incomplete: take none of it */
    cross[x.c]=r;
  }
  ST.cross=cross;ST.at=S.usdAt?S.usdAt.getTime():null;ST.src='live';ST.bad=false;
  saveStore();
}
/* pounds for one unit. The dollar is the page's own number, so the two cards cannot disagree. */
function egpPer(c){
  const usd=(typeof S!=='undefined'&&S.usd>0)?S.usd:null;
  if(!usd)return null;
  if(c==='USD')return usd;
  const k=ST.cross&&ST.cross[c];
  return k>0?usd/k:null;
}
function paintChips(){
  const el=$('gcur');if(!el)return;
  el.innerHTML=CUR.map(x=>`<button type="button" class="${x.c===ST.sel?'on':''}" data-c="${x.c}" aria-pressed="${x.c===ST.sel}">${x.ar} <small>${x.c}</small></button>`).join('');
}
/* Both boxes are live: whichever one is typed in is the source and is never rewritten, the other one
   is computed from it. That is what keeps a round trip stable — 1000 dollars gives 54,146.04 pounds,
   and typing 54,146.04 into the pound box gives 1000.00 dollars back, with no drift, because the box
   the visitor is typing in is never touched by the app. */
function conv(side){
  if(side)ST.side=side;
  const f=$('camt'),e=$('cegp');
  if(!f||!e)return;
  const v=egpPer(ST.sel);
  if(!v){f.value='';e.value='';return}
  if(ST.side==='f'){
    const n=+f.value;
    e.value=n>0?(n*v).toFixed(2):'';
    e.classList.toggle('auto',n>0);f.classList.remove('auto');
  }else{
    const n=+e.value;
    f.value=n>0?(n/v).toFixed(byCode(ST.sel).dec):'';
    f.classList.toggle('auto',n>0);e.classList.remove('auto');
  }
}
function paintNote(){
  const el=$('cnote'),full=$('fxnote');
  const x=byCode(ST.sel);
  const v=egpPer(ST.sel);
  /* the card says the rate and nothing else: one currency, one number. Where the rate came from and how
     old it is lives in the method section, and the dollar card above carries the reading time as a chip. */
  if(el)el.textContent=v!=null?('1 '+x.ar+' = '+fmt(v,4)+' جنيه'):'';
  if(!full)return;
  if(!(typeof S!=='undefined'&&S.usd>0)){full.textContent='سعر الدولار لسه مجاش من المصدر.';return}
  if(v==null){full.textContent='سعر '+x.ar+' مش متاح دلوقتي.';return}
  const live=typeof fxState==='function'?fxState().open:true;
  let stamp;
  if(ST.src==='live'){
    stamp=(live?'آخر تحديث للمصدر: ':'سوق الصرف مقفول، دي آخر قراءة وصلت من المصدر، مش سعر لحظي: ')+clockStamp(ST.at);
  }else if(ST.src==='store'){
    stamp='أسعار العملات من آخر قراءة عندنا بتاريخ '+clockStamp(ST.at)+'، والدولار من الرقم اللي فوق';
  }else{
    stamp='أسعار العملات من آخر قراءة عندنا بتاريخ '+AR(SEED_AT)+'، والدولار من الرقم اللي فوق';
  }
  full.textContent='1 '+x.ar+' = '+fmt(v,4)+' جنيه · سعر سوق مش سعر البنك المركزي المنشور · '+stamp
    +(ST.bad?' · تعذّر التحديث دلوقتي':'');
}
function render(){
  if(!$('calc'))return;
  paintChips();
  if(!inFx())return;
  const l=$('camtl');if(l)l.textContent='المبلغ ('+byCode(ST.sel).ar+')';
  conv(ST.side);paintNote();
}
const gc=$('gcur');
if(gc)gc.onclick=e=>{
  const b=e.target.closest('button[data-c]');
  if(!b)return;
  ST.sel=b.dataset.c;
  render();
};
readStore();
window.GULF={
  take(r){take(r);render()},
  /* flip which box is the source: the direction changes, the numbers stay */
  flip(){ST.side=ST.side==='f'?'e':'f';render();return ST.side},
  render,
  conv,
  /* app.js reports whether the USD leg failed on this cycle: the card keeps the rates it has */
  mark(bad){ST.bad=!!bad;render()}
};
render();
})();
