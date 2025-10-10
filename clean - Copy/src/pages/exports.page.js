(function(){
  GM_router.register('exports', renderExportsPage);
  let currentExportData = {};
  
  // Hàm tính tồn kho
  function calculateStock(productCode) {
    const imports = GM_receipts.list('import') || [];
    const exports = GM_receipts.list('export') || [];
    
    let totalImport = 0;
    let totalExport = 0;
    
    // Tính tổng nhập
    imports.forEach(receipt => {
      if (receipt.items) {
        receipt.items.forEach(item => {
          const product = GM_products.list().find(p => p.id === item.productId);
          if (product && (product.code === productCode || product.id === productCode)) {
            totalImport += parseInt(item.quantity) || 0;
          }
        });
      }
    });
    
    // Tính tổng xuất
    exports.forEach(receipt => {
      if (receipt.items) {
        receipt.items.forEach(item => {
          const product = GM_products.list().find(p => p.id === item.productId);
          if (product && (product.code === productCode || product.id === productCode)) {
            totalExport += parseInt(item.quantity) || 0;
          }
        });
      }
    });
    
    return totalImport - totalExport;
  }
  
  // Hàm lấy danh sách tồn kho cho tất cả sản phẩm
  function getAllStock() {
    const products = GM_products.list();
    const stockData = {};
    
    products.forEach(product => {
      const productCode = product.code || product.id;
      stockData[productCode] = calculateStock(productCode);
    });
    
    return stockData;
  }
  
  function renderExportsPage(root){
    const nextReceiptNumber = getNextReceiptNumber();
    const currentDate = new Date().toISOString().split('T')[0];
    
    root.innerHTML = `
      <div class='page-head'>
        <h2>🛫 Xuất kho</h2>
      </div>
      
      <div class='card'>
        <h3 style='margin-top:0;font-size:18px;color:var(--text);'>📋 Phiếu xuất kho</h3>
        
        <!-- Thông tin khách hàng -->
        <div class='grid' style='grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin-bottom:24px;'>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>👤 Tên khách hàng *</label>
            <input id='customer-name' class='input' placeholder='Nhập tên khách hàng' required />
          </div>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>📞 Số điện thoại *</label>
            <input id='customer-phone' class='input' placeholder='Nhập số điện thoại' required onblur='loadCustomerInfo(this.value)' />
          </div>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>📍 Địa chỉ *</label>
            <input id='customer-address' class='input' placeholder='Nhập địa chỉ' required />
          </div>
        </div>

        <div class='grid' style='grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin-bottom:24px;'>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>📅 Ngày xuất</label>
            <input id='export-date' type='date' class='input' value='${currentDate}' />
          </div>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>📄 Số phiếu xuất</label>
            <input id='receipt-number' class='input' value='${nextReceiptNumber}' readonly style='background:#f8fafc;' />
          </div>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>💰 Đã thanh toán trước</label>
            <input id='prepaid-amount' class='input' type='number' min='0' placeholder='0' value='0' />
          </div>
        </div>

        <!-- Bảng sản phẩm -->
        <div style='margin-bottom:16px;'>
          <label style='font-weight:500;color:var(--text);font-size:16px;display:block;margin-bottom:12px;'>📦 Thông tin sản phẩm xuất</label>
          <div class='table-wrap'>
            <table class='table' id='export-products-table'>
              <thead>
                <tr>
                  <th style='width:50px'>#</th>
                  <th style='width:160px'>Mã sản phẩm</th>
                  <th style='width:120px'>Số lượng</th>
                  <th style='width:140px'>Đơn vị tính</th>
                  <th style='width:140px'>Giá tiền</th>
                  <th style='width:140px'>Thành tiền</th>
                  <th style='width:130px'>Ghi chú</th>
                  <th style='width:60px'>Xóa</th>
                </tr>
              </thead>
              <tbody id='export-tbody'>
                <tr>
                  <td>1</td>
                  <td><input class='input product-code' placeholder='Nhập mã SP' list='products-datalist' style='width:100%;' onchange='loadProductPrice(this)' /></td>
                  <td><input class='input quantity' type='number' min='1' placeholder='SL' style='width:100%;' onchange='calculateRowTotal(this)' /></td>
                  <td>
                    <select class='input unit' style='width:100%;'>
                      <option value=''>Chọn đơn vị</option>
                      <option value='VND/Thùng'>VND/Thùng</option>
                      <option value='VND/m²'>VND/m²</option>
                      <option value='Viên'>Viên</option>
                      <option value='Hộp'>Hộp</option>
                    </select>
                  </td>
                  <td><input class='input price' type='number' min='0' placeholder='Giá' style='width:100%;' onchange='calculateRowTotal(this)' /></td>
                  <td><input class='input total' type='number' readonly style='width:100%;background:#f8fafc;' /></td>
                  <td><input class='input note' placeholder='Ghi chú' style='width:100%;' /></td>
                  <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeExportRow(this)'>×</button></td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div style='margin-top:12px;display:flex;gap:12px;'>
            <button type='button' class='btn ghost' onclick='addExportRow()'>➕ Thêm dòng</button>
          </div>
        </div>

        <!-- Tổng tiền -->
        <div style='background:#f8fafc;padding:16px;border-radius:8px;margin-bottom:16px;'>
          <div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;'>
            <span style='font-weight:500;font-size:16px;'>Đã thanh toán:</span>
            <span id='paid-amount' style='font-size:16px;color:var(--success);'>0 VNĐ</span>
          </div>
          <div style='display:flex;justify-content:space-between;align-items:center;'>
            <span style='font-weight:600;font-size:18px;color:var(--text);'>Tổng tiền phải thu:</span>
            <span id='total-amount' style='font-size:18px;font-weight:600;color:var(--primary);'>0 VNĐ</span>
          </div>
        </div>

        <!-- Nút hành động -->
        <div style='text-align:right;padding-top:16px;border-top:1px solid var(--border);display:flex;gap:12px;justify-content:flex-end;'>
          <button type='button' class='btn ghost' onclick='previewReceipt()'>👁️ Xem trước phiếu</button>
          <button class='btn' onclick='submitExport()'>✅ Xuất kho</button>
        </div>
      </div>

      <div id='export-history' style='margin-top:24px;'>
        ${renderExportHistory()}
      </div>

      <datalist id='products-datalist'>
        ${GM_products.list().map(p => {
          const stock = calculateStock(p.code || p.id);
          const stockInfo = stock < 0 ? `⚠️ TK: ${stock}` : `TK: ${stock}`;
          return `<option value='${p.code || p.id}'>${p.code || p.id} - ${p.name || ''} - ${stockInfo} - ${GM_utils.formatMoney(p.price || 0)} VNĐ</option>`;
        }).join('')}
      </datalist>
    `;
    
    bindExportEvents();
  }
  
  function getNextReceiptNumber() {
    const exports = GM_receipts.list('export');
    const lastNumber = exports.length > 0 ? 
      Math.max(...exports.map(r => {
        const match = r.receiptCode.match(/PX(\d+)/);
        return match ? parseInt(match[1]) : 0;
      })) : 0;
    return `PX${String(lastNumber + 1).padStart(3, '0')}`;
  }

  function renderExportHistory() {
    const exports = GM_receipts.list('export').slice().reverse().slice(0, 10);
    if (!exports.length) {
      return `
        <div class='card'>
          <h3 style='margin-top:0;font-size:16px;color:var(--muted);'>📋 Lịch sử xuất kho</h3>
          <div class='empty' style='padding:30px;'>
            <p style='color:var(--muted);'>Chưa có phiếu xuất nào</p>
          </div>
        </div>
      `;
    }

    return `
      <div class='card'>
        <h3 style='margin-top:0;font-size:16px;color:var(--text);'>📋 Lịch sử xuất kho (10 gần nhất)</h3>
        <div class='table-wrap'>
          <table class='table'>
            <thead>
              <tr>
                <th>Số phiếu</th>
                <th>Ngày xuất</th>
                <th>Khách hàng</th>
                <th>Đơn hàng</th>
                <th>Tổng tiền</th>
                <th style='width:120px'>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${exports.map(exp => `
                <tr>
                  <td style='font-weight:500;color:var(--primary);'>${exp.receiptCode}</td>
                  <td>${GM_utils.formatDate(exp.date)}</td>
                  <td>${exp.partnerName || 'Không có'}</td>
                  <td>
                    <button class='btn ghost' style='padding:4px 8px;' onclick='viewExportOrder("${exp.id}")'>👁️ Xem đơn hàng</button>
                  </td>
                  <td style='font-weight:500;'>${GM_utils.formatMoney(exp.totalAmount || 0)} VNĐ</td>
                  <td>
                    <button class='btn ghost' style='padding:4px 8px;margin-right:4px;' onclick='editExportReceipt("${exp.id}")'>✏️ Sửa</button>
                    <button class='btn danger' style='padding:4px 8px;' onclick='deleteExportReceipt("${exp.id}")'>🗑️ Xóa</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function bindExportEvents() {
    updateReceiptNumber();
    updateTotals();
    
    // Add event listener for prepaid amount
    setTimeout(() => {
      const prepaidInput = document.getElementById('prepaid-amount');
      if (prepaidInput) {
        prepaidInput.addEventListener('input', updateTotals);
      }
      
      // Auto-save functionality
      setupAutoSave();
      loadSavedFormData();
    }, 100);
  }
  
  // Auto-save form data to prevent data loss
  function setupAutoSave() {
    const fieldsToSave = [
      'customer-name', 'customer-phone', 'customer-address', 
      'export-date', 'prepaid-amount'
    ];
    
    fieldsToSave.forEach(fieldId => {
      const field = document.getElementById(fieldId);
      if (field) {
        field.addEventListener('input', saveFormData);
        field.addEventListener('change', saveFormData);
      }
    });
    
    // Save table data on any change
    const table = document.getElementById('export-products-table');
    if (table) {
      table.addEventListener('input', saveTableData);
      table.addEventListener('change', saveTableData);
    }
  }
  
  function saveFormData() {
    const formData = {
      customerName: document.getElementById('customer-name')?.value || '',
      customerPhone: document.getElementById('customer-phone')?.value || '',
      customerAddress: document.getElementById('customer-address')?.value || '',
      exportDate: document.getElementById('export-date')?.value || '',
      prepaidAmount: document.getElementById('prepaid-amount')?.value || '0',
      timestamp: Date.now()
    };
    
    localStorage.setItem('export_form_data', JSON.stringify(formData));
  }
  
  function saveTableData() {
    const rows = document.querySelectorAll('#export-tbody tr');
    const tableData = [];
    
    rows.forEach(row => {
      const productCode = row.querySelector('.product-code')?.value || '';
      const quantity = row.querySelector('.quantity')?.value || '';
      const unit = row.querySelector('.unit')?.value || '';
      const price = row.querySelector('.price')?.value || '';
      const note = row.querySelector('.note')?.value || '';
      
      if (productCode || quantity || unit || price || note) {
        tableData.push({
          productCode,
          quantity,
          unit,
          price,
          note
        });
      }
    });
    
    localStorage.setItem('export_table_data', JSON.stringify(tableData));
  }
  
  function loadSavedFormData() {
    try {
      const savedFormData = localStorage.getItem('export_form_data');
      const savedTableData = localStorage.getItem('export_table_data');
      
      if (savedFormData) {
        const formData = JSON.parse(savedFormData);
        const timeDiff = Date.now() - (formData.timestamp || 0);
        
        // Only restore if data is less than 1 hour old
        if (timeDiff < 3600000) {
          document.getElementById('customer-name').value = formData.customerName || '';
          document.getElementById('customer-phone').value = formData.customerPhone || '';
          document.getElementById('customer-address').value = formData.customerAddress || '';
          document.getElementById('export-date').value = formData.exportDate || '';
          document.getElementById('prepaid-amount').value = formData.prepaidAmount || '0';
          
          if (formData.customerName || formData.customerPhone) {
            GM_ui.toast('📋 Đã khôi phục thông tin form đã nhập trước đó');
          }
        }
      }
      
      if (savedTableData) {
        const tableData = JSON.parse(savedTableData);
        if (tableData.length > 0) {
          restoreTableData(tableData);
          GM_ui.toast('📦 Đã khôi phục danh sách sản phẩm đã nhập');
        }
      }
    } catch (error) {
      console.error('Error loading saved data:', error);
    }
  }
  
  function restoreTableData(tableData) {
    const tbody = document.getElementById('export-tbody');
    tbody.innerHTML = '';
    
    tableData.forEach((rowData, index) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td><input class='input product-code' placeholder='Nhập mã SP' list='products-datalist' style='width:100%;' value='${rowData.productCode}' onchange='loadProductPrice(this)' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='SL' style='width:100%;' value='${rowData.quantity}' onchange='calculateRowTotal(this)' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='VND/Thùng' ${rowData.unit === 'VND/Thùng' ? 'selected' : ''}>VND/Thùng</option>
            <option value='VND/m²' ${rowData.unit === 'VND/m²' ? 'selected' : ''}>VND/m²</option>
            <option value='Viên' ${rowData.unit === 'Viên' ? 'selected' : ''}>Viên</option>
            <option value='Hộp' ${rowData.unit === 'Hộp' ? 'selected' : ''}>Hộp</option>
          </select>
        </td>
        <td><input class='input price' type='number' min='0' placeholder='Giá' style='width:100%;' value='${rowData.price}' onchange='calculateRowTotal(this)' /></td>
        <td><input class='input total' type='number' readonly style='width:100%;background:#f8fafc;' /></td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' value='${rowData.note}' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeExportRow(this)'>×</button></td>
      `;
      tbody.appendChild(row);
      
      // Calculate totals for restored rows
      if (rowData.quantity && rowData.price) {
        const quantityInput = row.querySelector('.quantity');
        calculateRowTotal(quantityInput);
      }
    });
    
    // Add at least one empty row if none exist
    if (tableData.length === 0) {
      addExportRow();
    }
    
    updateTotals();
  }
  
  function clearSavedFormData() {
    localStorage.removeItem('export_form_data');
    localStorage.removeItem('export_table_data');
  }
  
  // Edit export receipt
  window.editExportReceipt = async function(receiptId) {
    const receipt = GM_receipts.list('export').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu xuất');
      return;
    }
    
    // Fill form with receipt data
    document.getElementById('customer-name').value = receipt.partnerName || '';
    document.getElementById('customer-phone').value = receipt.partnerPhone || '';
    document.getElementById('customer-address').value = receipt.partnerAddress || '';
    document.getElementById('export-date').value = receipt.date || '';
    document.getElementById('receipt-number').value = receipt.receiptCode || '';
    document.getElementById('prepaid-amount').value = receipt.prepaidAmount || '0';
    
    // Clear existing table rows
    const tbody = document.getElementById('export-tbody');
    tbody.innerHTML = '';
    
    // Add receipt items to table
    receipt.items.forEach((item, index) => {
      const product = GM_products.list().find(p => p.id === item.productId);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td><input class='input product-code' placeholder='Nhập mã SP' list='products-datalist' style='width:100%;' value='${product?.code || ''}' onchange='loadProductPrice(this)' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='SL' style='width:100%;' value='${item.quantity}' onchange='calculateRowTotal(this)' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='VND/Thùng' ${item.unit === 'VND/Thùng' ? 'selected' : ''}>VND/Thùng</option>
            <option value='VND/m²' ${item.unit === 'VND/m²' ? 'selected' : ''}>VND/m²</option>
            <option value='Viên' ${item.unit === 'Viên' ? 'selected' : ''}>Viên</option>
            <option value='Hộp' ${item.unit === 'Hộp' ? 'selected' : ''}>Hộp</option>
          </select>
        </td>
        <td><input class='input price' type='number' min='0' placeholder='Giá' style='width:100%;' value='${item.price}' onchange='calculateRowTotal(this)' /></td>
        <td><input class='input total' type='number' readonly style='width:100%;background:#f8fafc;' value='${item.quantity * item.price}' /></td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' value='${item.note || ''}' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeExportRow(this)'>×</button></td>
      `;
      tbody.appendChild(row);
    });
    
    // Update totals
    updateTotals();
    
    // Change submit button to update mode
    const submitBtn = document.querySelector('.btn[onclick="submitExport()"]');
    submitBtn.textContent = '🔄 Cập nhật phiếu xuất';
    submitBtn.setAttribute('onclick', `updateExportReceipt('${receiptId}')`);
    
    // Scroll to form
    document.querySelector('.card').scrollIntoView({ behavior: 'smooth' });
    GM_ui.toast('📝 Đã load thông tin phiếu xuất để chỉnh sửa');
  };
  
  // Update export receipt
  window.updateExportReceipt = async function(receiptId) {
    const customerName = document.getElementById('customer-name').value.trim();
    const customerPhone = document.getElementById('customer-phone').value.trim();
    const customerAddress = document.getElementById('customer-address').value.trim();
    const exportDate = document.getElementById('export-date').value;
    const receiptNumber = document.getElementById('receipt-number').value;
    const prepaidAmount = parseFloat(document.getElementById('prepaid-amount').value) || 0;
    
    if (!customerName) {
      GM_ui.toast('Vui lòng nhập tên khách hàng');
      return;
    }
    
    if (!customerPhone) {
      GM_ui.toast('Vui lòng nhập số điện thoại');
      return;
    }
    
    if (!customerAddress) {
      GM_ui.toast('Vui lòng nhập địa chỉ');
      return;
    }

    const rows = document.querySelectorAll('#export-tbody tr');
    const items = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productCode = row.querySelector('.product-code').value.trim();
      const quantity = parseInt(row.querySelector('.quantity').value) || 0;
      const unit = row.querySelector('.unit').value;
      const price = parseFloat(row.querySelector('.price').value) || 0;
      const note = row.querySelector('.note').value.trim();
      
      if (!productCode) {
        GM_ui.toast(`Dòng ${i + 1}: Vui lòng nhập mã sản phẩm`);
        return;
      }
      
      if (quantity <= 0) {
        GM_ui.toast(`Dòng ${i + 1}: Số lượng phải lớn hơn 0`);
        return;
      }
      
      if (!unit) {
        GM_ui.toast(`Dòng ${i + 1}: Vui lòng chọn đơn vị tính`);
        return;
      }

      if (price <= 0) {
        GM_ui.toast(`Dòng ${i + 1}: Giá tiền phải lớn hơn 0`);
        return;
      }

      let product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
      if (!product) {
        GM_ui.toast(`Sản phẩm ${productCode} không tồn tại`);
        return;
      }

      items.push({
        productId: product.id,
        quantity: quantity,
        unit: unit,
        price: price,
        note: note
      });
    }

    if (items.length === 0) {
      GM_ui.toast('Vui lòng thêm ít nhất 1 sản phẩm');
      return;
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const updatedData = {
      receiptCode: receiptNumber,
      date: exportDate,
      partnerName: customerName,
      partnerPhone: customerPhone,
      partnerAddress: customerAddress,
      items: items,
      type: 'export',
      prepaidAmount: prepaidAmount,
      totalAmount: totalAmount,
      note: `Xuất kho cho ${customerName} - ${customerPhone} (Đã cập nhật)`
    };

    try {
      await GM_receipts.update(receiptId, updatedData);
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã cập nhật phiếu xuất - ${receiptNumber}`);
      
      // Reset form and button
      clearSavedFormData();
      clearExportForm();
      
      const submitBtn = document.querySelector('.btn[onclick*="updateExportReceipt"]');
      submitBtn.textContent = '✅ Xuất kho';
      submitBtn.setAttribute('onclick', 'submitExport()');
      
      setTimeout(() => {
        GM_router.go('exports');
      }, 1000);
    } catch (error) {
      console.error('Lỗi cập nhật phiếu xuất:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi cập nhật phiếu xuất');
    }
  };
  
  // Delete export receipt
  window.deleteExportReceipt = async function(receiptId) {
    const receipt = GM_receipts.list('export').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu xuất');
      return;
    }
    
    const confirmed = await GM_ui.confirmBox(`Bạn có chắc muốn xóa phiếu xuất ${receipt.receiptCode}?<br><br>⚠️ <strong>Lưu ý:</strong> Xóa phiếu này sẽ tự động cập nhật lại tồn kho!`);
    if (!confirmed) return;
    
    try {
      await GM_receipts.delete(receiptId);
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã xóa phiếu xuất ${receipt.receiptCode} - Tồn kho đã được cập nhật`);
      
      // Refresh immediately without delay
      GM_router.go('exports');
    } catch (error) {
      console.error('Lỗi xóa phiếu xuất:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi xóa phiếu xuất');
    }
  };
  
  // Edit export receipt
  window.editExportReceipt = async function(receiptId) {
    const receipt = GM_receipts.list('export').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu xuất');
      return;
    }
    
    // Fill form with receipt data
    document.getElementById('customer-name').value = receipt.partnerName || '';
    document.getElementById('customer-phone').value = receipt.partnerPhone || '';
    document.getElementById('customer-address').value = receipt.partnerAddress || '';
    document.getElementById('export-date').value = receipt.date || '';
    document.getElementById('receipt-number').value = receipt.receiptCode || '';
    document.getElementById('prepaid-amount').value = receipt.prepaidAmount || 0;
    
    // Clear existing table rows
    const tbody = document.getElementById('export-tbody');
    tbody.innerHTML = '';
    
    // Add receipt items to table
    receipt.items.forEach((item, index) => {
      const product = GM_products.list().find(p => p.id === item.productId);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td><input class='input product-code' placeholder='Nhập mã SP' list='products-datalist' style='width:100%;' value='${product?.code || ''}' onchange='loadProductPrice(this)' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='SL' style='width:100%;' value='${item.quantity}' onchange='calculateRowTotal(this)' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='VND/Thùng' ${item.unit === 'VND/Thùng' ? 'selected' : ''}>VND/Thùng</option>
            <option value='VND/m²' ${item.unit === 'VND/m²' ? 'selected' : ''}>VND/m²</option>
            <option value='Viên' ${item.unit === 'Viên' ? 'selected' : ''}>Viên</option>
            <option value='Hộp' ${item.unit === 'Hộp' ? 'selected' : ''}>Hộp</option>
          </select>
        </td>
        <td><input class='input price' type='number' min='0' placeholder='Giá' style='width:100%;' value='${item.price}' onchange='calculateRowTotal(this)' /></td>
        <td><input class='input total' type='number' readonly style='width:100%;background:#f8fafc;' value='${item.quantity * item.price}' /></td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' value='${item.note || ''}' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeExportRow(this)'>×</button></td>
      `;
      tbody.appendChild(row);
    });
    
    updateTotals();
    
    // Change submit button to update mode
    const submitBtn = document.querySelector('.btn[onclick="submitExport()"]');
    submitBtn.textContent = '🔄 Cập nhật phiếu xuất';
    submitBtn.setAttribute('onclick', `updateExportReceipt('${receiptId}')`);
    
    // Scroll to form
    document.querySelector('.card').scrollIntoView({ behavior: 'smooth' });
    GM_ui.toast('📝 Đã load thông tin phiếu xuất để chỉnh sửa');
  };
  
  // Update export receipt
  window.updateExportReceipt = async function(receiptId) {
    const customerName = document.getElementById('customer-name').value.trim();
    const customerPhone = document.getElementById('customer-phone').value.trim();
    const customerAddress = document.getElementById('customer-address').value.trim();
    const exportDate = document.getElementById('export-date').value;
    const receiptNumber = document.getElementById('receipt-number').value;
    const prepaidAmount = parseFloat(document.getElementById('prepaid-amount').value) || 0;
    
    if (!customerName || !customerPhone || !customerAddress) {
      GM_ui.toast('Vui lòng điền đầy đủ thông tin khách hàng');
      return;
    }

    const rows = document.querySelectorAll('#export-tbody tr');
    const items = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productCode = row.querySelector('.product-code').value.trim();
      const quantity = parseInt(row.querySelector('.quantity').value) || 0;
      const unit = row.querySelector('.unit').value;
      const price = parseFloat(row.querySelector('.price').value) || 0;
      const note = row.querySelector('.note').value.trim();
      
      if (!productCode || quantity <= 0 || !unit || price <= 0) {
        GM_ui.toast(`Dòng ${i + 1}: Vui lòng điền đầy đủ thông tin`);
        return;
      }

      let product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
      if (!product) {
        GM_ui.toast(`Sản phẩm ${productCode} không tồn tại`);
        return;
      }

      items.push({
        productId: product.id,
        quantity: quantity,
        unit: unit,
        price: price,
        note: note
      });
    }

    if (items.length === 0) {
      GM_ui.toast('Vui lòng thêm ít nhất 1 sản phẩm');
      return;
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const updatedData = {
      receiptCode: receiptNumber,
      date: exportDate,
      partnerName: customerName,
      partnerPhone: customerPhone,
      partnerAddress: customerAddress,
      items: items,
      type: 'export',
      prepaidAmount: prepaidAmount,
      totalAmount: totalAmount,
      note: `Xuất kho cho ${customerName} - ${customerPhone} (Đã cập nhật)`
    };

    try {
      await GM_receipts.update(receiptId, updatedData);
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã cập nhật phiếu xuất - ${receiptNumber}`);
      
      // Reset form and button
      clearSavedFormData();
      clearExportForm();
      
      const submitBtn = document.querySelector('.btn[onclick*="updateExportReceipt"]');
      submitBtn.textContent = '✅ Xuất kho';
      submitBtn.setAttribute('onclick', 'submitExport()');
      
      setTimeout(() => {
        GM_router.go('exports');
      }, 1000);
    } catch (error) {
      console.error('Lỗi cập nhật phiếu xuất:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi cập nhật phiếu xuất');
    }
  };

  function updateReceiptNumber() {
    const receiptInput = document.getElementById('receipt-number');
    if (receiptInput) {
      receiptInput.value = getNextReceiptNumber();
    }
  }

  window.loadCustomerInfo = function(phone) {
    if (!phone.trim()) return;
    
    // Tìm khách hàng theo số điện thoại
    const customer = GM_state.customers?.find(c => c.phone === phone.trim());
    if (customer) {
      const nameInput = document.getElementById('customer-name');
      const addressInput = document.getElementById('customer-address');
      
      // Chỉ điền nếu các trường đang trống
      if (!nameInput.value.trim()) nameInput.value = customer.name || '';
      if (!addressInput.value.trim()) addressInput.value = customer.address || '';
    }
  };

  window.loadProductPrice = function(input) {
    const productCode = input.value.trim();
    if (!productCode) return;
    
    const product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
    if (product) {
      const currentStock = calculateStock(productCode);
      const row = input.closest('tr');
      const priceInput = row.querySelector('.price');
      const unitSelect = row.querySelector('.unit');
      const quantityInput = row.querySelector('.quantity');
      
      // Hiển thị cảnh báo nếu tồn kho âm
      if (currentStock < 0) {
        GM_ui.toast(`⚠️ Cảnh báo: Sản phẩm ${productCode} có tồn kho âm (${currentStock})`, {type: 'warning'});
        input.style.borderColor = '#f59e0b';
        input.style.backgroundColor = '#fef3c7';
      } else {
        input.style.borderColor = '';
        input.style.backgroundColor = '';
      }
      
      if (priceInput && !priceInput.value) {
        priceInput.value = product.price || 0;
      }
      
      if (unitSelect && !unitSelect.value && product.unit) {
        // Set the unit if it matches one of the options
        const options = Array.from(unitSelect.options);
        const matchingOption = options.find(option => 
          option.value === product.unit || 
          option.value.toLowerCase() === product.unit.toLowerCase()
        );
        
        if (matchingOption) {
          unitSelect.value = matchingOption.value;
        } else {
          // If unit doesn't match existing options, add it as a new option
          const newOption = document.createElement('option');
          newOption.value = product.unit;
          newOption.textContent = product.unit;
          unitSelect.appendChild(newOption);
          unitSelect.value = product.unit;
        }
      }
      
      calculateRowTotal(input);
    }
  };

  window.calculateRowTotal = function(input) {
    const row = input.closest('tr');
    const quantity = parseFloat(row.querySelector('.quantity').value) || 0;
    const price = parseFloat(row.querySelector('.price').value) || 0;
    const totalInput = row.querySelector('.total');
    
    const total = quantity * price;
    totalInput.value = total;
    
    updateTotals();
  };

  function updateTotals() {
    const rows = document.querySelectorAll('#export-tbody tr');
    let totalAmount = 0;
    
    rows.forEach(row => {
      const total = parseFloat(row.querySelector('.total').value) || 0;
      totalAmount += total;
    });
    
    const prepaidAmount = parseFloat(document.getElementById('prepaid-amount').value) || 0;
    const finalAmount = totalAmount - prepaidAmount;
    
    document.getElementById('paid-amount').textContent = GM_utils.formatMoney(prepaidAmount) + ' VNĐ';
    document.getElementById('total-amount').textContent = GM_utils.formatMoney(finalAmount) + ' VNĐ';
    
    // Lưu dữ liệu hiện tại
    currentExportData = {
      totalAmount,
      prepaidAmount,
      finalAmount
    };
  }

  window.addExportRow = function() {
    const tbody = document.getElementById('export-tbody');
    const rowCount = tbody.children.length + 1;
    
    const newRow = document.createElement('tr');
    newRow.innerHTML = `
      <td>${rowCount}</td>
      <td><input class='input product-code' placeholder='Nhập mã SP' list='products-datalist' style='width:100%;' onchange='loadProductPrice(this)' /></td>
      <td><input class='input quantity' type='number' min='1' placeholder='SL' style='width:100%;' onchange='calculateRowTotal(this)' /></td>
      <td>
        <select class='input unit' style='width:100%;'>
          <option value=''>Chọn đơn vị</option>
          <option value='VND/Thùng'>VND/Thùng</option>
          <option value='VND/m²'>VND/m²</option>
          <option value='Viên'>Viên</option>
          <option value='Hộp'>Hộp</option>
        </select>
      </td>
      <td><input class='input price' type='number' min='0' placeholder='Giá' style='width:100%;' onchange='calculateRowTotal(this)' /></td>
      <td><input class='input total' type='number' readonly style='width:100%;background:#f8fafc;' /></td>
      <td><input class='input note' placeholder='Ghi chú' style='width:100%;' /></td>
      <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeExportRow(this)'>×</button></td>
    `;
    
    tbody.appendChild(newRow);
  };

  window.removeExportRow = function(button) {
    const row = button.closest('tr');
    const tbody = document.getElementById('export-tbody');
    
    if (tbody.children.length <= 1) {
      GM_ui.toast('Phải có ít nhất 1 dòng sản phẩm');
      return;
    }
    
    row.remove();
    
    // Cập nhật lại số thứ tự
    Array.from(tbody.children).forEach((row, index) => {
      row.firstElementChild.textContent = index + 1;
    });
    
    updateTotals();
  };

  window.previewReceipt = function() {
    const customerName = document.getElementById('customer-name').value.trim();
    const customerPhone = document.getElementById('customer-phone').value.trim();
    const customerAddress = document.getElementById('customer-address').value.trim();
    const exportDate = document.getElementById('export-date').value;
    const receiptNumber = document.getElementById('receipt-number').value;
    const prepaidAmount = parseFloat(document.getElementById('prepaid-amount').value) || 0;
    
    if (!customerName || !customerPhone || !customerAddress) {
      GM_ui.toast('Vui lòng điền đầy đủ thông tin khách hàng');
      return;
    }

    const rows = document.querySelectorAll('#export-tbody tr');
    const items = [];
    let totalAmount = 0;
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productCode = row.querySelector('.product-code').value.trim();
      const quantity = parseInt(row.querySelector('.quantity').value) || 0;
      const unit = row.querySelector('.unit').value;
      const price = parseFloat(row.querySelector('.price').value) || 0;
      const total = parseFloat(row.querySelector('.total').value) || 0;
      const note = row.querySelector('.note').value.trim();
      
      if (productCode && quantity > 0) {
        const product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
        items.push({
          code: productCode,
          name: product?.name || productCode,
          quantity,
          unit,
          price,
          total,
          note
        });
        totalAmount += total;
      }
    }

    if (items.length === 0) {
      GM_ui.toast('Vui lòng thêm ít nhất 1 sản phẩm');
      return;
    }

    const finalAmount = totalAmount - prepaidAmount;
    
    const previewHTML = `
      <div id='receipt-preview' style='max-width:1040px;margin:0 auto;background:white;padding:20px;font-family:Arial,sans-serif;'>
        <div style='text-align:center;margin-bottom:20px;border-bottom:2px solid #000;padding-bottom:15px;'>
          <h2 style='margin:0;font-size:18px;font-weight:bold;'>CÔNG TY TNHH DV-TM NGUYEN KHAI</h2>
          <p style='margin:5px 0;font-size:14px;'>Địa chỉ: 107 Tam Bình, Phường Tam Phú, TP.Thủ Đức</p>
          <p style='margin:5px 0;font-size:14px;'>Mst : 0315811410</p>
          <p style='margin:5px 0;font-size:14px;'>Số điện thoại: 0902.484.755- 0933.611.365</p>
        </div>
        
        <!-- Thông tin khách hàng ở trên cùng -->
        <div style='margin-bottom:20px;padding:15px;background:#f9f9f9;border-radius:8px;border:1px solid #ddd;'>
          <h3 style='margin:0 0 10px 0;color:red;font-size:16px;font-weight:bold;text-align:center;'>THÔNG TIN KHÁCH HÀNG</h3>
          <div style='display:grid;grid-template-columns:1fr 1fr;gap:15px;'>
            <div>
              <p style='margin:5px 0;font-size:14px;'><strong>Tên:</strong> ${customerName}</p>
              <p style='margin:5px 0;font-size:14px;'><strong>SĐT:</strong> ${customerPhone}</p>
            </div>
            <div>
              <p style='margin:5px 0;font-size:14px;'><strong>Địa chỉ:</strong> ${customerAddress}</p>
              <p style='margin:5px 0;font-size:14px;'><strong>Ngày xuất:</strong> ${GM_utils.formatDate(exportDate)}</p>
            </div>
          </div>
        </div>
        
        <table style='width:100%;border-collapse:collapse;margin-bottom:20px;font-size:12px;'>
          <thead>
            <tr style='background:#f5f5f5;'>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Ngày</th>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Mã sản phẩm</th>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Đơn vị</th>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Số lượng</th>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Đơn giá</th>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Thành Tiền</th>
              <th style='border:1px solid #000;padding:8px;text-align:center;'>Note</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(item => `
              <tr>
                <td style='border:1px solid #000;padding:6px;text-align:center;'>${GM_utils.formatDate(exportDate)}</td>
                <td style='border:1px solid #000;padding:6px;'>${item.code}</td>
                <td style='border:1px solid #000;padding:6px;text-align:center;'>${item.unit}</td>
                <td style='border:1px solid #000;padding:6px;text-align:center;'>${item.quantity}</td>
                <td style='border:1px solid #000;padding:6px;text-align:right;'>${GM_utils.formatMoney(item.price)}</td>
                <td style='border:1px solid #000;padding:6px;text-align:right;'>${GM_utils.formatMoney(item.total)}</td>
                <td style='border:1px solid #000;padding:6px;'>${item.note}</td>
              </tr>
            `).join('')}
            <tr>
              <td colspan='4' style='border:1px solid #000;padding:6px;'></td>
              <td style='border:1px solid #000;padding:6px;text-align:center;font-weight:bold;'>Cọc</td>
              <td style='border:1px solid #000;padding:6px;text-align:center;color:red;'>(${GM_utils.formatMoney(prepaidAmount)})</td>
              <td style='border:1px solid #000;padding:6px;'></td>
            </tr>
            <tr>
              <td colspan='4' style='border:1px solid #000;padding:6px;'></td>
              <td style='border:1px solid #000;padding:6px;text-align:center;font-weight:bold;color:red;'>Tổng</td>
              <td style='border:1px solid #000;padding:6px;text-align:center;font-weight:bold;color:red;'>${GM_utils.formatMoney(finalAmount)}</td>
              <td style='border:1px solid #000;padding:6px;'></td>
            </tr>
          </tbody>
        </table>

        <!-- Khu vực ký tên với khoảng cách rộng hơn -->
        <div style='display:flex;justify-content:space-between;margin:40px 0;'>
          <div style='text-align:center;width:300px;'>
            <p style='margin:0;font-weight:bold;border-bottom:1px solid #000;padding-bottom:5px;'>Người nhận hàng</p>
            <div style='height:80px;margin:10px 0;'></div>
            <p style='margin:0;font-size:14px;font-weight:bold;'>${customerName}</p>
          </div>
          <div style='text-align:center;width:300px;'>
            <p style='margin:0;font-weight:bold;border-bottom:1px solid #000;padding-bottom:5px;'>Người lập phiếu</p>
            <div style='height:80px;margin:10px 0;'></div>
            <p style='margin:0;font-size:14px;'></p>
          </div>
        </div>
        
        <!-- Thông tin tài khoản ở dưới cùng -->
        <div style='margin-top:30px;padding:15px;background:#f0f8ff;border-radius:8px;border:1px solid #ccc;'>
          <h4 style='margin:0 0 10px 0;font-size:14px;font-weight:bold;color:#333;text-align:center;'>THÔNG TIN TÀI KHOẢN THANH TOÁN</h4>
          <div style='font-size:12px;color:#555;line-height:1.6;'>
            <p style='margin:5px 0;'><strong>Tài khoản 1:</strong> 6884547 - Nguyễn Văn Khải, Ngân hàng Á Châu (ACB) CN Thủ Đức</p>
            <p style='margin:5px 0;'><strong>Tài khoản 2:</strong> 06005643628 - Hồ Thị Kim Ngân, Ngân hàng Sacombank Chi nhánh Bình Thạnh</p>
          </div>
        </div>
      </div>
      <div style='text-align:center;margin-top:20px;'>
        <button type='button' class='btn ghost' onclick='captureReceipt()' style='margin-right:10px;'>📸 Chụp màn hình</button>
        <button type='button' class='btn ghost' onclick='printReceipt()' style='margin-right:10px;'>🖨️ In phiếu</button>
        <button type='button' class='btn ghost' onclick='GM_ui.closeModal()'>Đóng</button>
      </div>
    `;

    GM_ui.modal(previewHTML, { title: `Xem trước phiếu ${receiptNumber}`, size: 'xl' });
  };

  // Test function for capture
  window.testCapture = function() {
    console.log('Test capture called');
    GM_ui.toast('🧪 Test capture function works!');
    if (window.captureReceipt) {
      window.captureReceipt();
    } else {
      console.error('captureReceipt not found');
    }
  };

  window.captureReceipt = async function() {
    console.log('captureReceipt called');
    const receiptElement = document.getElementById('receipt-preview');
    
    if (!receiptElement) {
      console.error('receipt-preview element not found');
      GM_ui.toast('❌ Không tìm thấy phiếu để chụp');
      return;
    }

    console.log('Found receipt element, starting capture...');

    try {
      // Use html2canvas for better DOM to canvas conversion
      const useCanvasCapture = async () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Get dimensions
        const rect = receiptElement.getBoundingClientRect();
        const scale = window.devicePixelRatio || 2;
        
        canvas.width = rect.width * scale;
        canvas.height = rect.height * scale;
        ctx.scale(scale, scale);
        
        // Set white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, rect.width, rect.height);
        
        // Enhanced DOM to canvas rendering
        const renderElement = (element, offsetX = 0, offsetY = 0) => {
          if (element.nodeType !== 1) return; // Skip non-element nodes
          
          const style = window.getComputedStyle(element);
          const elementRect = element.getBoundingClientRect();
          const x = elementRect.left - rect.left + offsetX;
          const y = elementRect.top - rect.top + offsetY;
          
          // Draw background
          if (style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
            ctx.fillStyle = style.backgroundColor;
            ctx.fillRect(x, y, elementRect.width, elementRect.height);
          }
          
          // Draw borders
          if (style.borderWidth && parseInt(style.borderWidth) > 0) {
            ctx.strokeStyle = style.borderColor || '#000000';
            ctx.lineWidth = parseInt(style.borderWidth);
            ctx.strokeRect(x, y, elementRect.width, elementRect.height);
          }
          
          // Draw text content
          if (element.textContent && !element.children.length) {
            const text = element.textContent.trim();
            if (text) {
              ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
              ctx.fillStyle = style.color || '#000000';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'top';
              
              const padding = 5;
              const lineHeight = parseInt(style.fontSize) * 1.2;
              const lines = text.split('\n');
              
              lines.forEach((line, index) => {
                ctx.fillText(line, x + padding, y + padding + (lineHeight * index));
              });
            }
          }
          
          // Recursively render children
          Array.from(element.children).forEach(child => {
            renderElement(child, offsetX, offsetY);
          });
        };
        
        renderElement(receiptElement);
        
        // Convert to blob and copy to clipboard
        return new Promise((resolve) => {
          canvas.toBlob(async (blob) => {
            if (blob && navigator.clipboard && window.ClipboardItem) {
              try {
                await navigator.clipboard.write([
                  new ClipboardItem({ 'image/png': blob })
                ]);
                
                console.log('Clipboard write successful');
                
                // Show success message in receipt instead of toast
                let successMsg = document.getElementById('capture-success-message');
                if (successMsg) {
                  console.log('Found existing success message');
                  successMsg.style.display = 'block';
                  setTimeout(() => {
                    successMsg.style.display = 'none';
                  }, 4000);
                } else {
                  console.log('Success message element not found, creating new one');
                  // Create success message if not found
                  successMsg = document.createElement('div');
                  successMsg.id = 'capture-success-message';
                  successMsg.style.cssText = `
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: #10b981;
                    color: white;
                    padding: 12px 20px;
                    border-radius: 6px;
                    box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                    z-index: 10000;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-weight: 600;
                  `;
                  successMsg.innerHTML = `
                    <span style='font-size:18px;'>✅</span>
                    <span>Đã chụp màn hình thành công! Bấm Ctrl+V để dán</span>
                  `;
                  document.body.appendChild(successMsg);
                  
                  setTimeout(() => {
                    if (successMsg && successMsg.parentNode) {
                      successMsg.parentNode.removeChild(successMsg);
                    }
                  }, 4000);
                }
                
                resolve(true);
              } catch (error) {
                console.error('Clipboard write failed:', error);
                GM_ui.toast('⚠️ Không thể copy tự động. Hãy thử lại');
                resolve(false);
              }
            } else {
              console.log('Clipboard API not supported');
              GM_ui.toast('⚠️ Trình duyệt không hỗ trợ copy ảnh tự động');
              resolve(false);
            }
          }, 'image/png', 0.95);
        });
      };
      
      // Execute capture
      const success = await useCanvasCapture();
      console.log('Capture result:', success);
      
    } catch (error) {
      console.error('Capture error:', error);
      GM_ui.toast('❌ Không thể chụp màn hình. Vui lòng thử lại');
    }
  };

  window.printReceipt = function() {
    const receiptContent = document.getElementById('receipt-preview').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>In phiếu xuất</title>
          <style>
            body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          ${receiptContent}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  window.submitExport = function() {
    const customerName = document.getElementById('customer-name').value.trim();
    const customerPhone = document.getElementById('customer-phone').value.trim();
    const customerAddress = document.getElementById('customer-address').value.trim();
    const exportDate = document.getElementById('export-date').value;
    const receiptNumber = document.getElementById('receipt-number').value;
    const prepaidAmount = parseFloat(document.getElementById('prepaid-amount').value) || 0;
    
    if (!customerName) {
      GM_ui.toast('Vui lòng nhập tên khách hàng');
      return;
    }
    
    if (!customerPhone) {
      GM_ui.toast('Vui lòng nhập số điện thoại');
      return;
    }
    
    if (!customerAddress) {
      GM_ui.toast('Vui lòng nhập địa chỉ');
      return;
    }

    const rows = document.querySelectorAll('#export-tbody tr');
    const items = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productCode = row.querySelector('.product-code').value.trim();
      const quantity = parseInt(row.querySelector('.quantity').value) || 0;
      const unit = row.querySelector('.unit').value;
      const price = parseFloat(row.querySelector('.price').value) || 0;
      const note = row.querySelector('.note').value.trim();
      
      if (!productCode) {
        GM_ui.toast(`Dòng ${i + 1}: Vui lòng nhập mã sản phẩm`);
        return;
      }
      
      if (quantity <= 0) {
        GM_ui.toast(`Dòng ${i + 1}: Số lượng phải lớn hơn 0`);
        return;
      }
      
      if (!unit) {
        GM_ui.toast(`Dòng ${i + 1}: Vui lòng chọn đơn vị tính`);
        return;
      }

      if (price <= 0) {
        GM_ui.toast(`Dòng ${i + 1}: Giá tiền phải lớn hơn 0`);
        return;
      }

      let product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
      if (!product) {
        GM_ui.toast(`Sản phẩm ${productCode} không tồn tại`);
        return;
      }

      items.push({
        productId: product.id,
        quantity: quantity,
        unit: unit,
        price: price,
        note: note
      });
    }

    if (items.length === 0) {
      GM_ui.toast('Vui lòng thêm ít nhất 1 sản phẩm');
      return;
    }

    // Lưu/cập nhật thông tin khách hàng
    if (!GM_state.customers) GM_state.customers = [];
    
    const existingCustomer = GM_state.customers.find(c => c.phone === customerPhone);
    if (existingCustomer) {
      if (existingCustomer.name !== customerName || existingCustomer.address !== customerAddress) {
        const newCustomer = {
          id: GM_utils.uid(),
          name: customerName,
          phone: customerPhone,
          address: customerAddress,
          createdAt: GM_utils.nowISO()
        };
        GM_state.customers.push(newCustomer);
      }
    } else {
      const newCustomer = {
        id: GM_utils.uid(),
        name: customerName,
        phone: customerPhone,
        address: customerAddress,
        createdAt: GM_utils.nowISO()
      };
      GM_state.customers.push(newCustomer);
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const exportData = {
      receiptCode: receiptNumber,
      date: exportDate,
      partnerName: customerName,
      partnerPhone: customerPhone,
      partnerAddress: customerAddress,
      items: items,
      type: 'export',
      prepaidAmount: prepaidAmount,
      totalAmount: totalAmount,
      note: `Xuất kho cho ${customerName} - ${customerPhone}`
    };

    GM_receipts.createExport(exportData).then(async (result) => {
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã xuất kho thành công - ${receiptNumber}`);
      
      // Clear saved form data after successful submission
      clearSavedFormData();
      clearExportForm();
      setTimeout(() => {
        GM_router.go('exports');
      }, 1000);
    }).catch(error => {
      console.error('Lỗi xuất kho:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi xuất kho');
    });
  };

  function clearExportForm() {
    document.getElementById('customer-name').value = '';
    document.getElementById('customer-phone').value = '';
    document.getElementById('customer-address').value = '';
    document.getElementById('export-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('prepaid-amount').value = '0';
    updateReceiptNumber();
    
    const tbody = document.getElementById('export-tbody');
    tbody.innerHTML = `
      <tr>
        <td>1</td>
        <td><input class='input product-code' placeholder='Nhập mã SP' list='products-datalist' style='width:100%;' onchange='loadProductPrice(this)' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='SL' style='width:100%;' onchange='calculateRowTotal(this)' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='VND/Thùng'>VND/Thùng</option>
            <option value='VND/m²'>VND/m²</option>
            <option value='Viên'>Viên</option>
            <option value='Hộp'>Hộp</option>
          </select>
        </td>
        <td><input class='input price' type='number' min='0' placeholder='Giá' style='width:100%;' onchange='calculateRowTotal(this)' /></td>
        <td><input class='input total' type='number' readonly style='width:100%;background:#f8fafc;' /></td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeExportRow(this)'>×</button></td>
      </tr>
    `;
    
    updateTotals();
  }
  
  // View export order details
  window.viewExportOrder = function(receiptId) {
    const receipt = GM_receipts.list('export').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu xuất');
      return;
    }
    
    const totalQuantity = receipt.items.reduce((sum, item) => sum + parseInt(item.quantity), 0);
    const finalAmount = (receipt.totalAmount || 0) - (receipt.prepaidAmount || 0);
    
    const orderHTML = `
      <div id='receipt-preview' style='max-width:900px;margin:0 auto;background:white;padding:30px;font-family:Arial,sans-serif;box-shadow:0 4px 6px rgba(0,0,0,0.1);border-radius:8px;'>
        <!-- Company Header -->
        <div style='text-align:center;margin-bottom:25px;border-bottom:3px solid #2563eb;padding-bottom:20px;'>
          <h1 style='margin:0;font-size:24px;font-weight:bold;color:#1e40af;text-transform:uppercase;letter-spacing:1px;'>CÔNG TY TNHH DV-TM NGUYEN KHAI</h1>
          <div style='margin-top:8px;font-size:14px;color:#64748b;line-height:1.5;'>
            <p style='margin:2px 0;'>Địa chỉ: 107 Tam Bình, Phường Tam Phú, TP Thủ Đức</p>
            <p style='margin:2px 0;'>MST: 0315811410</p>
            <p style='margin:2px 0;'>Số điện thoại: 0902.484.755 - 0933.611.365</p>
          </div>
        </div>

        <!-- Receipt Title -->
        <div style='text-align:center;margin-bottom:25px;'>
          <h2 style='margin:0;font-size:20px;font-weight:bold;color:#dc2626;background:#fef2f2;padding:12px;border-radius:6px;border:2px solid #dc2626;'>PHIẾU XUẤT KHO</h2>
          <p style='margin:15px 0 0 0;font-size:16px;color:#374151;'>Số phiếu: <strong style='color:#2563eb;'>${receipt.receiptCode}</strong></p>
        </div>
        
        <!-- Customer Info Section -->
        <div style='background:#f8fafc;padding:20px;border-radius:8px;margin-bottom:20px;border-left:4px solid #3b82f6;'>
          <h3 style='margin:0 0 15px 0;color:#dc2626;font-size:16px;text-transform:uppercase;border-bottom:1px solid #e5e7eb;padding-bottom:8px;'>THÔNG TIN KHÁCH HÀNG</h3>
          <div style='display:grid;grid-template-columns:1fr 1fr;gap:15px;'>
            <div>
              <p style='margin:8px 0;color:#374151;'><strong>Tên:</strong> ${receipt.partnerName || ''}</p>
              <p style='margin:8px 0;color:#374151;'><strong>SĐT:</strong> ${receipt.partnerPhone || ''}</p>
            </div>
            <div>
              <p style='margin:8px 0;color:#374151;'><strong>Địa chỉ:</strong> ${receipt.partnerAddress || ''}</p>
              <p style='margin:8px 0;color:#374151;'><strong>Ngày xuất:</strong> ${GM_utils.formatDate(receipt.date)}</p>
            </div>
          </div>
        </div>
        
        <!-- Products Table -->
        <div style='margin-bottom:25px;'>
          <h3 style='margin:0 0 15px 0;color:#dc2626;font-size:16px;text-transform:uppercase;border-bottom:1px solid #e5e7eb;padding-bottom:8px;'>CHI TIẾT SẢN PHẨM XUẤT</h3>
          <table style='width:100%;border-collapse:collapse;box-shadow:0 2px 4px rgba(0,0,0,0.1);border-radius:8px;overflow:hidden;'>
            <thead>
              <tr style='background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:white;'>
                <th style='border:1px solid #ddd;padding:15px 8px;text-align:center;font-weight:600;'>Ngày</th>
                <th style='border:1px solid #ddd;padding:15px 12px;text-align:left;font-weight:600;'>Mã sản phẩm</th>
                <th style='border:1px solid #ddd;padding:15px 12px;text-align:center;font-weight:600;'>Đơn vị</th>
                <th style='border:1px solid #ddd;padding:15px 12px;text-align:center;font-weight:600;'>Số lượng</th>
                <th style='border:1px solid #ddd;padding:15px 12px;text-align:right;font-weight:600;'>Đơn giá</th>
                <th style='border:1px solid #ddd;padding:15px 12px;text-align:right;font-weight:600;'>Thành Tiền</th>
                <th style='border:1px solid #ddd;padding:15px 12px;text-align:left;font-weight:600;'>Note</th>
              </tr>
            </thead>
            <tbody>
              ${receipt.items.map((item, index) => {
                const product = GM_products.list().find(p => p.id === item.productId);
                const itemTotal = item.quantity * item.price;
                const rowBg = index % 2 === 0 ? '#ffffff' : '#f8fafc';
                return `
                  <tr style='background:${rowBg};transition:background-color 0.2s;' onmouseover='this.style.background="#e0f2fe"' onmouseout='this.style.background="${rowBg}"'>
                    <td style='border:1px solid #e5e7eb;padding:12px 8px;text-align:center;color:#64748b;'>${GM_utils.formatDate(receipt.date)}</td>
                    <td style='border:1px solid #e5e7eb;padding:12px;font-weight:600;color:#1e40af;'>${product?.code || 'N/A'}</td>
                    <td style='border:1px solid #e5e7eb;padding:12px;text-align:center;color:#64748b;'>${item.unit}</td>
                    <td style='border:1px solid #e5e7eb;padding:12px;text-align:center;font-weight:600;color:#059669;'>${item.quantity}</td>
                    <td style='border:1px solid #e5e7eb;padding:12px;text-align:right;color:#374151;'>${GM_utils.formatMoney(item.price)}</td>
                    <td style='border:1px solid #e5e7eb;padding:12px;text-align:right;font-weight:700;color:#dc2626;'>${GM_utils.formatMoney(itemTotal)}</td>
                    <td style='border:1px solid #e5e7eb;padding:12px;color:#64748b;font-style:italic;'>${item.note || ''}</td>
                  </tr>
                `;
              }).join('')}
              <!-- Total Row -->
              <tr style='background:#fef2f2;border-top:2px solid #dc2626;'>
                <td colspan='4' style='border:1px solid #e5e7eb;padding:15px;text-align:right;font-weight:bold;color:#dc2626;'>Cộc</td>
                <td style='border:1px solid #e5e7eb;padding:15px;text-align:right;color:#64748b;'>(0)</td>
                <td colspan='2' style='border:1px solid #e5e7eb;padding:15px;text-align:left;font-weight:bold;color:#dc2626;'>Tổng</td>
              </tr>
              <tr style='background:#f0f9ff;'>
                <td colspan='7' style='border:1px solid #e5e7eb;padding:15px;text-align:center;font-weight:bold;font-size:18px;color:#1e40af;'>${GM_utils.formatMoney(receipt.totalAmount || 0)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Signature Section -->
        <div style='display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:40px;'>
          <div style='text-align:center;'>
            <p style='margin:0 0 60px 0;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;padding-bottom:8px;'>Người nhận hàng</p>
            <p style='margin:0;color:#9ca3af;font-style:italic;'>khanh</p>
          </div>
          <div style='text-align:center;'>
            <p style='margin:0 0 60px 0;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;padding-bottom:8px;'>Người lập phiếu</p>
            <p style='margin:0;color:#9ca3af;'>&nbsp;</p>
          </div>
        </div>

        <!-- Payment Info Section -->
        <div style='background:#f0f9ff;padding:20px;border-radius:8px;margin-top:25px;border:2px solid #3b82f6;'>
          <h3 style='margin:0 0 15px 0;color:#1e40af;font-size:16px;text-transform:uppercase;'>THÔNG TIN TÀI KHOẢN THANH TOÁN</h3>
          <div style='display:grid;grid-template-columns:1fr 1fr;gap:15px;'>
            <div>
              <p style='margin:5px 0;color:#374151;'><strong>Tài khoản 1:</strong> <span style='color:#059669;'>ACB - 123456789</span></p>
              <p style='margin:5px 0;color:#374151;'><strong>Chủ tài khoản:</strong> NGUYEN VAN KHAI</p>
            </div>
            <div>
              <p style='margin:5px 0;color:#374151;'><strong>Tài khoản 2:</strong> <span style='color:#059669;'>VCB - 987654321</span></p>
              <p style='margin:5px 0;color:#374151;'><strong>Tổng tiền:</strong> <span style='font-weight:bold;color:#dc2626;font-size:18px;'>${GM_utils.formatMoney(receipt.totalAmount || 0)} VNĐ</span></p>
            </div>
          </div>
        </div>

        <!-- Capture Success Message (Hidden by default) -->
        <div id='capture-success-message' style='display:none;position:absolute;top:20px;right:20px;background:#10b981;color:white;padding:12px 20px;border-radius:6px;box-shadow:0 4px 6px rgba(0,0,0,0.1);z-index:1000;'>
          <div style='display:flex;align-items:center;gap:8px;'>
            <span style='font-size:18px;'>✅</span>
            <span style='font-weight:600;'>Đã chụp màn hình thành công! Bấm Ctrl+V để dán</span>
          </div>
        </div>
      </div>
      
      <div style='text-align:center;margin-top:20px;padding:20px;border-top:1px solid #e5e7eb;'>
        <button type='button' class='btn primary' onclick='window.captureReceipt && window.captureReceipt()' style='margin-right:12px;padding:10px 20px;font-weight:600;'>📸 Chụp màn hình</button>
        <button type='button' class='btn ghost' onclick='window.testCapture && window.testCapture()' style='margin-right:12px;padding:8px 16px;font-size:12px;'>🧪 Test</button>
        <button type='button' class='btn ghost' onclick='printReceipt && printReceipt()' style='margin-right:12px;padding:10px 20px;'>🖨️ In phiếu</button>
        <button type='button' class='btn ghost' onclick='GM_ui.closeModal()' style='padding:10px 20px;'>❌ Đóng</button>
      </div>
    `;
    
    GM_ui.modal(orderHTML, { title: `Chi tiết đơn hàng - ${receipt.receiptCode}`, size: 'xl' });
    
    // Ensure captureReceipt is available after modal is created
    setTimeout(() => {
      const captureBtn = document.querySelector('button[onclick*="captureReceipt"]');
      if (captureBtn) {
        console.log('Capture button found:', captureBtn);
        // Add additional click listener as backup
        captureBtn.addEventListener('click', function(e) {
          e.preventDefault();
          e.stopPropagation();
          console.log('Capture button clicked via event listener');
          if (window.captureReceipt) {
            window.captureReceipt();
          } else {
            console.error('captureReceipt function not found');
          }
        });
      } else {
        console.error('Capture button not found in DOM');
      }
    }, 100);
  };
})();