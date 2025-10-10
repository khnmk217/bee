(function(){
  GM_router.register('stock', renderStockPage);
  
  function renderStockPage(root){
    const stockData = calculateAllStock();
    const products = GM_products.list();
    const stockItems = products.map(product => {
      const stock = stockData[product.code || product.id] || 0;
      return {
        ...product,
        stock: stock
      };
    });
    
    root.innerHTML = `
      <div class='page-head'>
        <h2>📦 Tồn kho</h2>
      </div>
      
      <div class='card'>
        <h3 style='margin-top:0;font-size:18px;color:var(--text);'>📋 Danh sách tồn kho</h3>
        
        <!-- Search bar -->
        <div style='margin-bottom:20px;'>
          <input id='stock-search' class='input' placeholder='🔍 Tìm kiếm sản phẩm theo mã, kích thước, chất liệu...' style='width:100%;' />
        </div>
        
        ${renderStockTable(stockItems)}
      </div>
    `;
    
    bindStockEvents();
  }
  
  function calculateAllStock() {
    const imports = GM_receipts.list('import') || [];
    const exports = GM_receipts.list('export') || [];
    const products = GM_products.list();
    const stockData = {};
    
    // Initialize stock for all products
    products.forEach(product => {
      const productCode = product.code || product.id;
      stockData[productCode] = 0;
    });
    
    // Calculate imports
    imports.forEach(receipt => {
      if (receipt.items) {
        receipt.items.forEach(item => {
          const product = products.find(p => p.id === item.productId);
          if (product) {
            const productCode = product.code || product.id;
            stockData[productCode] += parseInt(item.quantity) || 0;
          }
        });
      }
    });
    
    // Subtract exports
    exports.forEach(receipt => {
      if (receipt.items) {
        receipt.items.forEach(item => {
          const product = products.find(p => p.id === item.productId);
          if (product) {
            const productCode = product.code || product.id;
            stockData[productCode] -= parseInt(item.quantity) || 0;
          }
        });
      }
    });
    
    return stockData;
  }
  
  function renderStockTable(stockItems) {
    if (!stockItems.length) {
      return `
        <div class='empty' style='padding:40px;text-align:center;'>
          <h3 style='color:var(--muted);'>📦 Chưa có sản phẩm nào</h3>
          <p style='color:var(--muted);'>Thêm sản phẩm từ trang Sản phẩm để xem tồn kho</p>
        </div>
      `;
    }
    
    return `
      <div class='table-wrap' style='margin-top:16px;'>
        <table class='table'>
          <thead>
            <tr style='background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);color:white;'>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;'>MÃ SẢN PHẨM</th>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;width:150px;'>HÌNH ẢNH</th>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;'>KÍCH THƯỚC</th>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;'>CHẤT LIỆU</th>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;'>BỀ MẶT</th>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;'>ĐƠN VỊ TÍNH</th>
              <th style='padding:16px 12px;font-weight:600;text-align:center;border:none;width:140px;'>SỐ LƯỢNG TỒN</th>
            </tr>
          </thead>
          <tbody id='stock-tbody'>
            ${stockItems.map((item, index) => {
              const isLowStock = item.stock <= 0;
              const isNegative = item.stock < 0;
              const stockClass = isNegative ? 'negative-stock' : (isLowStock ? 'low-stock' : 'good-stock');
              const stockIcon = isNegative ? '⚠️' : (isLowStock ? '📉' : '📈');
              
              return `
                <tr class='stock-row ${stockClass}' style='transition:all 0.3s ease;${index % 2 === 0 ? 'background:#f8fafc;' : ''}'>
                  <td style='padding:12px;font-weight:600;color:var(--primary);'>${item.code || item.id}</td>
                  <td style='padding:8px;text-align:center;'>
                    ${item.imageData ? 
                      `<img src='${item.imageData}' style='width:80px;height:60px;object-fit:cover;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);cursor:pointer;' onclick='showStockImageZoom("${item.imageData}")' />` : 
                      `<div style='width:80px;height:60px;background:linear-gradient(135deg, #f3f4f6, #e5e7eb);border:2px dashed #d1d5db;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:11px;color:#9ca3af;'>Không có ảnh</div>`
                    }
                  </td>
                  <td style='padding:12px;'>${item.size || '-'}</td>
                  <td style='padding:12px;'>${item.material || '-'}</td>
                  <td style='padding:12px;'>${item.surface || '-'}</td>
                  <td style='padding:12px;text-align:center;'>${item.unit || '-'}</td>
                  <td style='padding:12px;text-align:center;font-weight:700;font-size:16px;'>
                    <span class='stock-badge ${stockClass}' style='display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:20px;'>
                      ${stockIcon} ${item.stock}
                    </span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
      
      <style>
        .stock-badge.good-stock {
          background: linear-gradient(135deg, #10b981, #059669);
          color: white;
          box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
        }
        .stock-badge.low-stock {
          background: linear-gradient(135deg, #f59e0b, #d97706);
          color: white;
          box-shadow: 0 2px 4px rgba(245, 158, 11, 0.3);
        }
        .stock-badge.negative-stock {
          background: linear-gradient(135deg, #ef4444, #dc2626);
          color: white;
          box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
          animation: pulse 2s infinite;
        }
        
        .stock-row:hover {
          background: rgba(102, 126, 234, 0.05) !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.8; }
        }
        
        .table th {
          position: sticky;
          top: 0;
          z-index: 10;
        }
      </style>
    `;
  }
  
  function bindStockEvents() {
    const searchInput = document.getElementById('stock-search');
    if (searchInput) {
      searchInput.addEventListener('input', GM_utils.debounce((e) => {
        const query = e.target.value.trim().toLowerCase();
        filterStockTable(query);
      }, 300));
    }
  }
  
  function filterStockTable(query) {
    const rows = document.querySelectorAll('#stock-tbody .stock-row');
    rows.forEach(row => {
      const text = row.textContent.toLowerCase();
      if (text.includes(query)) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  }
  
  window.showStockImageZoom = function(imageSrc) {
    // Remove existing zoom if any
    const existingZoom = document.getElementById('stock-image-zoom');
    if (existingZoom) existingZoom.remove();
    
    const zoomDiv = document.createElement('div');
    zoomDiv.id = 'stock-image-zoom';
    zoomDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) scale(0);
      z-index: 10000;
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.3);
      padding: 20px;
      transition: all 0.3s ease;
      max-width: 90vw;
      max-height: 90vh;
    `;
    
    zoomDiv.innerHTML = `
      <img src="${imageSrc}" style="max-width: 500px; max-height: 400px; border-radius: 8px;" />
      <div style="text-align: center; margin-top: 15px;">
        <button onclick="this.parentElement.parentElement.remove()" class="btn ghost" style="padding: 8px 16px;">Đóng</button>
      </div>
    `;
    
    document.body.appendChild(zoomDiv);
    
    // Animate in
    setTimeout(() => zoomDiv.style.transform = 'translate(-50%, -50%) scale(1)', 10);
    
    // Close on click outside
    zoomDiv.addEventListener('click', (e) => {
      if (e.target === zoomDiv) zoomDiv.remove();
    });
  };
})();