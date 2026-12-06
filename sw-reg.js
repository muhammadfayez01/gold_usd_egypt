if('serviceWorker' in navigator){
  const hadCtl=!!navigator.serviceWorker.controller;let reloading=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadCtl||reloading)return;reloading=true;
    try{sessionStorage.setItem('justUpdated','1')}catch(e){}
    location.reload();
  });
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
      const chk=()=>reg.update().catch(()=>{});
      document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()});
      setInterval(chk,30*60*1000);
    }).catch(()=>{});
    try{if(sessionStorage.getItem('justUpdated')){sessionStorage.removeItem('justUpdated');
      const t=document.createElement('div');t.className='toast';t.style.borderColor='var(--teal)';t.textContent='تم التحديث ✓ بقيت على آخر نسخة';
      $('toasts').appendChild(t);setTimeout(()=>t.remove(),3500)}}catch(e){}
  });
}
