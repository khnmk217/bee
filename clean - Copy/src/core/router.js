window.GM_router = (function(){
  const routes = {};
  function register(name, renderFn){ routes[name]=renderFn; }
  function go(name){ if(!routes[name]) name='products'; location.hash = name; render(); }
  function current(){ return location.hash.replace('#','') || 'products'; }
  function render(){ const name=current(); const root=document.getElementById('page-root'); document.getElementById('page-title').textContent=navTitle(name); if(routes[name]) routes[name](root); highlight(name); }
  function navTitle(name){ const map={products:'Sản phẩm',imports:'Nhập kho',exports:'Xuất kho',stock:'Tồn kho',history:'Lịch sử',customers:'Khách hàng',trash:'Thùng rác',settings:'Cài đặt'}; return map[name]||name; }
  function highlight(name){ document.querySelectorAll('#gm-menu button').forEach(b=> b.classList.toggle('active', b.dataset.page===name)); }
  function initMenu(){ const menu=document.getElementById('gm-menu'); menu.innerHTML=''; const items=[['products','📦 Sản phẩm'],['imports','🛬 Nhập kho'],['exports','🛫 Xuất kho'],['stock','📊 Tồn kho'],['history','🕒 Lịch sử'],['customers','👥 Khách hàng'],['trash','🗑️ Thùng rác'],['settings','⚙️ Cài đặt']]; items.forEach(([k,l])=>{ const btn=document.createElement('button'); btn.dataset.page=k; btn.textContent=l; btn.onclick=()=> go(k); menu.appendChild(btn); }); }
  function start(){ initMenu(); window.addEventListener('hashchange', render); render(); }
  return { register, go, start };
})();