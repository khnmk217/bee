// IndexedDB primary + localStorage fallback
window.GM_storage = (function(){
  const DB_NAME='GachManagerDB_v2';
  const STORE='store';
  let db=null; let ready=false; let cache={};
  const KEYS = Object.values(GM_CONST.STORAGE);

  function openDB(){
    return new Promise((res,rej)=>{
      const req = indexedDB.open(DB_NAME,1);
      req.onupgradeneeded = e=>{ const d=e.target.result; if(!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE); };
      req.onsuccess = e=> res(e.target.result);
      req.onerror = e=> rej(e.target.error);
    });
  }
  function idbGet(key){ return new Promise(r=>{ if(!db) return r(undefined); const tx=db.transaction(STORE,'readonly'); const store=tx.objectStore(STORE); const rq=store.get(key); rq.onsuccess=()=>r(rq.result? JSON.parse(rq.result):undefined); rq.onerror=()=>r(undefined); }); }
  function idbPut(key,val){ return new Promise(r=>{ if(!db) return r(false); const tx=db.transaction(STORE,'readwrite'); const store=tx.objectStore(STORE); const rq=store.put(JSON.stringify(val),key); rq.onsuccess=()=>r(true); rq.onerror=()=>r(false); }); }

  function lsRead(key){ try{return JSON.parse(localStorage.getItem(key)||'[]');}catch{return [];} }
  function lsWrite(key,val){ localStorage.setItem(key, JSON.stringify(val)); }

  async function init(){
    try { db = await openDB(); } catch(e){ console.warn('[storage] IDB unavailable', e); }
    // Load cache
    for(const k of KEYS){
      let data = db? await idbGet(k): undefined;
      if(data === undefined){
        const ls = lsRead(k);
        if(ls.length>0 && db){ await idbPut(k, ls); data = ls; }
        else data = ls || [];
      }
      cache[k]=data;
    }
    ready=true;
    console.log('[storage] Ready. IDB:', !!db);
  }

  function read(key){ return cache[key] ? JSON.parse(JSON.stringify(cache[key])): []; }
  async function write(key,data){ cache[key]=data; lsWrite(key,data); if(db) await idbPut(key,data); }
  function exportAll(){ const out={}; KEYS.forEach(k=> out[k]=read(k)); return out; }
  async function importAll(obj){ for(const [k,v] of Object.entries(obj)){ if(KEYS.includes(k)){ await write(k, v); } } }

  return { init, read, write, exportAll, importAll };
})();