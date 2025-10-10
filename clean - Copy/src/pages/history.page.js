(function(){
  GM_router.register('history', renderHistoryPage);
  function renderHistoryPage(root){
    const events = GM_history.list();
    root.innerHTML = `<div class='page-head'><h2>🕒 Lịch sử</h2><div class='filters'><select id='f-type'><option value=''>Tất cả</option><option value='import'>Nhập</option><option value='export'>Xuất</option><option value='delete'>Xóa SP</option><option value='restore'>Phục hồi SP</option></select></div></div><div id='history-list'>${renderTable(events)}</div>`;
    document.getElementById('f-type').onchange = (e)=>{
      const v=e.target.value; const filtered = events.filter(ev=> !v || ev.type===v);
      document.getElementById('history-list').innerHTML = renderTable(filtered);
    };
  }
  function label(ev){
    switch(ev.type){
      case 'import': return 'Nhập';
      case 'export': return 'Xuất';
      case 'delete': return 'Xóa SP';
      case 'restore': return 'Phục hồi SP';
      default: return ev.type;
    }
  }
  function renderTable(events){
    if(!events.length) return `<div class='empty'><h3>Chưa có sự kiện</h3></div>`;
    return `<div class='table-wrap'><table class='table'><thead><tr><th>Thời gian</th><th>Loại</th><th>Mã phiếu / SP</th><th>SL</th><th>Giá</th></tr></thead><tbody>${events.map(ev=>`<tr><td>${GM_utils.formatDate(ev.date)}</td><td>${label(ev)}</td><td>${ev.receiptCode||ev.productCode||''}</td><td>${ev.quantity||''}</td><td>${ev.price?GM_utils.formatMoney(ev.price):''}</td></tr>`).join('')}</tbody></table></div>`;
  }
})();