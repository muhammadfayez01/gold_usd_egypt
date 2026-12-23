/* MF Index: the install affordance in the header.
   One button, three honest states, and nothing invented:
   1. Chromium hands us beforeinstallprompt  -> the button installs the app for real (that prompt).
   2. iOS Safari never fires that event      -> the button opens the Add to Home Screen steps.
   3. Already installed, or a browser with no install path -> no button at all, never a dead one.
   The label and the sheet follow the page language (I18N.lang) and repaint on every switch. */
(function(){
'use strict';
const btn=document.getElementById('inst');
const lbl=document.getElementById('instl');
const sh=document.getElementById('instsheet');
if(!btn||!lbl||!sh)return;
const isht=document.getElementById('isht');
const ishsteps=document.getElementById('ishsteps');
const ishnote=document.getElementById('ishnote');
const ishclose=document.getElementById('ishclose');

const T={
  ar:{
    btn:'تثبيت',
    title:'ثبّت MF Index على شاشتك',
    safariFirst:'افتح MF Index في <b>سفاري</b> الأول: المتصفحات التانية على الآيفون مش بتضيفه للشاشة.',
    steps:['اضغط زر <b>المشاركة</b> في شريط سفاري اللي تحت.',
           'اختار <b>إضافة إلى الشاشة الرئيسية</b>.',
           'اضغط <b>إضافة</b> اللي فوق.'],
    note:'بعدها هتلاقي أيقونة MF Index على شاشتك، وتفتح كتطبيق لوحده من غير شريط المتصفح.',
    close:'تم'
  },
  en:{
    btn:'Install',
    title:'Install MF Index on your home screen',
    safariFirst:'Open MF Index in <b>Safari</b> first: other browsers on iPhone cannot add it.',
    steps:['Tap the <b>Share</b> button in Safari\'s bottom bar.',
           'Choose <b>Add to Home Screen</b>.',
           'Tap <b>Add</b> at the top.'],
    note:'The MF Index icon then sits on your home screen and opens as its own app, without the browser bar.',
    close:'Done'
  }
};
function L(){return (window.I18N&&window.I18N.lang==='en')?'en':'ar'}
function isStandalone(){
  try{
    const m=window.matchMedia;
    if(m&&(m('(display-mode: standalone)').matches||m('(display-mode: fullscreen)').matches||m('(display-mode: minimal-ui)').matches))return true;
  }catch(e){}
  return navigator.standalone===true;
}
const ua=navigator.userAgent||'';
const isIOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const iosSafari=isIOS&&!/CriOS|FxiOS|EdiOS|OPiOS|mercury|GSA/i.test(ua);
let deferred=null;

/* No aria-label or title on the button: the language layer re-applies its own cached copy of any
   attribute it watches, so a label set here would snap back to the first language it saw. The name
   comes from the button's own text instead (the label plus the "MF Index" suffix), which follows
   the page language with the rest of the text. */
function paint(){
  const t=T[L()];
  lbl.textContent=t.btn;
  isht.textContent=t.title;
  const list=(isIOS&&!iosSafari)?['<li>'+t.safariFirst+'</li>'].concat(t.steps.map(s=>'<li>'+s+'</li>')).join(''):t.steps.map(s=>'<li>'+s+'</li>').join('');
  ishsteps.innerHTML=list;
  ishnote.textContent=t.note;
  ishclose.textContent=t.close;
  sh.setAttribute('dir',L()==='en'?'ltr':'rtl');
}
function show(){ if(isStandalone())return; paint(); btn.hidden=false; }
function hide(){ btn.hidden=true; closeSheet(); }
function openSheet(){
  if(isStandalone())return;
  paint();
  sh.hidden=false;
  try{ishclose.focus()}catch(e){}
}
function closeSheet(){
  if(sh.hidden)return;
  sh.hidden=true;
  try{btn.focus()}catch(e){}
}

btn.addEventListener('click',()=>{
  if(deferred){
    const d=deferred;
    deferred=null;                             /* one prompt per event: the button cannot ask twice */
    try{
      const p=d.prompt();                      /* opens Chrome's own install dialog, in this gesture */
      if(p&&p.catch)p.catch(()=>{});
    }catch(e){}
    /* The dialog is the browser's now. Whether the visitor installs or cancels is between them and
       Chrome, so the button has done its job and steps out either way; a later visit that is still
       installable brings Chrome's event back. */
    hide();
    return;
  }
  if(isIOS){ openSheet(); return; }
  hide();                                      /* nothing to install with here: do not sit there dead */
});
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();
  deferred=e;
  show();
});
window.addEventListener('appinstalled',()=>{ deferred=null; hide(); });
ishclose.addEventListener('click',closeSheet);
sh.addEventListener('click',e=>{ if(e.target===sh)closeSheet(); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!sh.hidden){ e.preventDefault(); closeSheet(); } });
if(window.I18N&&window.I18N.onChange)window.I18N.onChange(()=>{ paint(); });

paint();
if(isStandalone()){ hide(); return; }
if(isIOS)show();                               /* the steps are the install path on iOS */
})();
