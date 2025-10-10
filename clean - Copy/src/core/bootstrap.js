(async function(){
  await GM_storage.init();
  GM_stateAPI.loadFromStorage();
  // Seed sample if empty
  if(GM_state.products.length===0){
    GM_state.products.push({ id: GM_utils.uid(), name:'Gạch 60x60 Prime', code:'PR-6060', factory:'Prime', size:'60x60', material:'Men', surface:'Bóng', price:120000, unit:'m2' });
    await GM_stateAPI.persistAll();
  }
  // Register pages lazily (pages files will attach themselves)
  GM_router.start();
  setupAutoBackup();
  console.log('[Bootstrap] App started');
})();

function setupAutoBackup(){
  const KEY='gm_auto_backups';
  const THRESHOLD=30; // mỗi 30 sự kiện lịch sử / thay đổi
  function loadBackups(){ try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch{return [];} }
  function saveBackups(arr){ localStorage.setItem(KEY, JSON.stringify(arr.slice(-10))); }
  function snapshot(){
    const data = GM_storage.exportAll();
    const backups = loadBackups();
    backups.push({ ts: Date.now(), data });
    saveBackups(backups);
    console.log('[AutoBackup] snapshot saved', new Date().toLocaleString());
  }
  let lastCount = GM_state.history.length;
  setInterval(()=>{
    const cur = GM_state.history.length;
    if(cur - lastCount >= THRESHOLD){
      lastCount = cur; snapshot();
    }
  }, 5000);
  window.GM_autoBackup = { manual: snapshot, list: ()=> loadBackups() };
}