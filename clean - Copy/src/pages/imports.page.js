(function(){
  GM_router.register('imports', renderImportsPage);
  
  function renderImportsPage(root){
    const nextReceiptNumber = getNextReceiptNumber();
    const currentDate = new Date().toISOString().split('T')[0];
    
    root.innerHTML = `
      <div class='page-head'>
        <h2>🛬 Nhập kho</h2>
      </div>
      
      <div class='card'>
        <h3 style='margin-top:0;font-size:18px;color:var(--text);'>📝 Phiếu nhập kho</h3>
        
        <div class='grid' style='grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin-bottom:24px;'>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>🚚 Đơn vị vận chuyển</label>
            <input id='transport-unit' class='input' placeholder='Nhập tên đơn vị vận chuyển' />
          </div>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>📅 Ngày nhập</label>
            <input id='import-date' type='date' class='input' value='${currentDate}' />
          </div>
          <div>
            <label style='font-weight:500;color:var(--text);font-size:15px;display:block;margin-bottom:6px;'>📋 Số phiếu nhập</label>
            <input id='receipt-number' class='input' value='${nextReceiptNumber}' readonly style='background:#f8fafc;' />
          </div>
        </div>

        <div style='margin-bottom:16px;'>
          <label style='font-weight:500;color:var(--text);font-size:16px;display:block;margin-bottom:12px;'>📦 Thông tin sản phẩm nhập</label>
          <div class='table-wrap'>
            <table class='table' id='import-products-table'>
              <thead>
                <tr>
                  <th style='width:50px'>#</th>
                  <th style='width:180px'>Mã sản phẩm</th>
                  <th style='width:140px'>Số lượng</th>
                  <th style='width:160px'>Đơn vị tính</th>
                  <th style='width:150px'>Ghi chú</th>
                  <th style='width:60px'>Xóa</th>
                </tr>
              </thead>
              <tbody id='import-tbody'>
                <tr>
                  <td>1</td>
                  <td><input class='input product-code' placeholder='Nhập mã sản phẩm' list='products-datalist' style='width:100%;' onchange='loadProductUnit(this)' /></td>
                  <td><input class='input quantity' type='number' min='1' placeholder='Số lượng' style='width:100%;' /></td>
                  <td>
                    <select class='input unit' style='width:100%;'>
                      <option value=''>Chọn đơn vị</option>
                      <option value='Viên'>Viên</option>
                      <option value='Hộp'>Hộp</option>
                      <option value='Thùng'>Thùng</option>
                      <option value='m²'>m²</option>
                    </select>
                  </td>
                  <td><input class='input note' placeholder='Ghi chú' style='width:100%;' /></td>
                  <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeRow(this)'>×</button></td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div style='margin-top:12px;display:flex;gap:12px;'>
            <button type='button' class='btn ghost' onclick='addProductRow()'>➕ Thêm dòng</button>
          </div>
        </div>

        <div style='text-align:right;padding-top:16px;border-top:1px solid var(--border);'>
          <button class='btn ghost' onclick='openBulkImport()' style='margin-right:12px;'>📂 Nhập kho hàng loạt</button>
          <button class='btn' onclick='submitImport()'>✅ Nhập kho</button>
        </div>
      </div>

      <div id='import-history' style='margin-top:24px;'>
        ${renderImportHistory()}
      </div>

      <datalist id='products-datalist'>
        ${GM_products.list().map(p => `<option value='${p.code || p.id}'>${p.code || p.id} - ${p.name || ''}</option>`).join('')}
      </datalist>
    `;
    
    bindImportEvents();
  }
  
  function getNextReceiptNumber() {
    const imports = GM_receipts.list('import');
    const lastNumber = imports.length > 0 ? 
      Math.max(...imports.map(r => {
        const match = r.receiptCode.match(/PN(\d+)/);
        return match ? parseInt(match[1]) : 0;
      })) : 0;
    return `PN${String(lastNumber + 1).padStart(3, '0')}`;
  }

  function renderImportHistory() {
    const imports = GM_receipts.list('import').slice().reverse().slice(0, 10);
    if (!imports.length) {
      return `
        <div class='card'>
          <h3 style='margin-top:0;font-size:16px;color:var(--muted);'>📋 Lịch sử nhập kho</h3>
          <div class='empty' style='padding:30px;'>
            <p style='color:var(--muted);'>Chưa có phiếu nhập nào</p>
          </div>
        </div>
      `;
    }

    return `
      <div class='card'>
        <h3 style='margin-top:0;font-size:16px;color:var(--text);'>📋 Lịch sử nhập kho (10 gần nhất)</h3>
        <div class='table-wrap'>
          <table class='table'>
            <thead>
              <tr>
                <th>Số phiếu</th>
                <th>Ngày nhập</th>
                <th>Đơn vị vận chuyển</th>
                <th>Đơn hàng</th>
                <th>Ghi chú</th>
                <th style='width:120px'>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${imports.map(imp => `
                <tr>
                  <td style='font-weight:500;color:var(--primary);'>${imp.receiptCode}</td>
                  <td>${GM_utils.formatDate(imp.date)}</td>
                  <td>${imp.partnerName || 'Không có'}</td>
                  <td>
                    <button class='btn ghost' style='padding:4px 8px;' onclick='viewImportOrder("${imp.id}")'>👁️ Xem đơn hàng</button>
                  </td>
                  <td>${imp.note || ''}</td>
                  <td>
                    <button class='btn ghost' style='padding:4px 8px;margin-right:4px;' onclick='editImportReceipt("${imp.id}")'>✏️ Sửa</button>
                    <button class='btn danger' style='padding:4px 8px;' onclick='deleteImportReceipt("${imp.id}")'>🗑️ Xóa</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function bindImportEvents() {
    updateReceiptNumber();
    
    // Auto-save functionality
    setTimeout(() => {
      setupImportAutoSave();
      loadSavedImportData();
    }, 100);
  }
  
  // Auto-save form data to prevent data loss
  function setupImportAutoSave() {
    const fieldsToSave = ['transport-unit', 'import-date'];
    
    fieldsToSave.forEach(fieldId => {
      const field = document.getElementById(fieldId);
      if (field) {
        field.addEventListener('input', saveImportFormData);
        field.addEventListener('change', saveImportFormData);
      }
    });
    
    // Save table data on any change
    const table = document.getElementById('import-products-table');
    if (table) {
      table.addEventListener('input', saveImportTableData);
      table.addEventListener('change', saveImportTableData);
    }
  }
  
  function saveImportFormData() {
    const formData = {
      transportUnit: document.getElementById('transport-unit')?.value || '',
      importDate: document.getElementById('import-date')?.value || '',
      timestamp: Date.now()
    };
    
    localStorage.setItem('import_form_data', JSON.stringify(formData));
  }
  
  function saveImportTableData() {
    const rows = document.querySelectorAll('#import-tbody tr');
    const tableData = [];
    
    rows.forEach(row => {
      const productCode = row.querySelector('.product-code')?.value || '';
      const quantity = row.querySelector('.quantity')?.value || '';
      const unit = row.querySelector('.unit')?.value || '';
      const note = row.querySelector('.note')?.value || '';
      
      if (productCode || quantity || unit || note) {
        tableData.push({
          productCode,
          quantity,
          unit,
          note
        });
      }
    });
    
    localStorage.setItem('import_table_data', JSON.stringify(tableData));
  }
  
  function loadSavedImportData() {
    try {
      const savedFormData = localStorage.getItem('import_form_data');
      const savedTableData = localStorage.getItem('import_table_data');
      
      if (savedFormData) {
        const formData = JSON.parse(savedFormData);
        const timeDiff = Date.now() - (formData.timestamp || 0);
        
        // Only restore if data is less than 1 hour old
        if (timeDiff < 3600000) {
          document.getElementById('transport-unit').value = formData.transportUnit || '';
          document.getElementById('import-date').value = formData.importDate || '';
          
          if (formData.transportUnit) {
            GM_ui.toast('📋 Đã khôi phục thông tin form nhập kho');
          }
        }
      }
      
      if (savedTableData) {
        const tableData = JSON.parse(savedTableData);
        if (tableData.length > 0) {
          restoreImportTableData(tableData);
          GM_ui.toast('📦 Đã khôi phục danh sách sản phẩm nhập');
        }
      }
    } catch (error) {
      console.error('Error loading saved import data:', error);
    }
  }
  
  function restoreImportTableData(tableData) {
    const tbody = document.getElementById('import-tbody');
    tbody.innerHTML = '';
    
    tableData.forEach((rowData, index) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td><input class='input product-code' placeholder='Nhập mã sản phẩm' list='products-datalist' style='width:100%;' value='${rowData.productCode}' onchange='loadProductUnit(this)' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='Số lượng' style='width:100%;' value='${rowData.quantity}' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='VND/Thùng' ${rowData.unit === 'VND/Thùng' ? 'selected' : ''}>VND/Thùng</option>
            <option value='VND/m²' ${rowData.unit === 'VND/m²' ? 'selected' : ''}>VND/m²</option>
            <option value='Viên' ${rowData.unit === 'Viên' ? 'selected' : ''}>Viên</option>
            <option value='Hộp' ${rowData.unit === 'Hộp' ? 'selected' : ''}>Hộp</option>
          </select>
        </td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' value='${rowData.note}' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeRow(this)'>×</button></td>
      `;
      tbody.appendChild(row);
    });
    
    // Add at least one empty row if none exist
    if (tableData.length === 0) {
      addProductRow();
    }
  }
  
  function clearSavedImportData() {
    localStorage.removeItem('import_form_data');
    localStorage.removeItem('import_table_data');
  }
  
  // Auto-fill product unit when product code is selected
  window.loadProductUnit = function(input) {
    const productCode = input.value.trim();
    if (!productCode) return;
    
    const product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
    if (product && product.unit) {
      const row = input.closest('tr');
      const unitSelect = row.querySelector('.unit');
      
      if (unitSelect && !unitSelect.value) {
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
    }
  };

  // Bulk import from Excel
  window.openBulkImport = function() {
    const modalHTML = `
      <div style='padding:20px;'>
        <h3 style='margin-top:0;margin-bottom:20px;color:var(--text);'>📂 Nhập kho hàng loạt từ Excel</h3>
        
        <div style='background:#e0f2fe;padding:16px;border-radius:8px;margin-bottom:20px;border-left:4px solid #0ea5e9;'>
          <h4 style='margin:0 0 12px 0;color:#0369a1;display:flex;align-items:center;gap:8px;'>
            📋 Template đơn giản - Chỉ cần 2 cột!
            <button class='btn ghost' onclick='downloadTemplate()' style='padding:4px 12px;font-size:12px;margin-left:auto;'>📥 Tải template</button>
          </h4>
          <div style='background:white;padding:12px;border-radius:6px;border:1px solid #bae6fd;'>
            <table style='width:100%;border-collapse:collapse;font-size:14px;'>
              <thead>
                <tr style='background:#f0f9ff;'>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>A</th>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>B</th>
                </tr>
              </thead>
              <tbody>
                <tr style='background:#fefefe;'>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Mã sản phẩm</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Số lượng</td>
                </tr>
                <tr style='color:#64748b;font-style:italic;'>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>SP001</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>100</td>
                </tr>
                <tr style='color:#64748b;font-style:italic;'>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>SP002</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>50</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style='margin:12px 0 0 0;font-size:13px;color:#0369a1;'>
            <strong>✨ Thông tin khác tự động điền:</strong> Đơn vị tính, tên sản phẩm từ database sản phẩm có sẵn
          </p>
        </div>
        
        <div style='background:#fef3cd;border:1px solid #f59e0b;border-radius:6px;padding:12px;margin-bottom:20px;'>
          <h4 style='margin:0 0 8px 0;color:#92400e;'>📋 Định dạng Excel chi tiết (tùy chọn):</h4>
          <ul style='margin:0;padding-left:20px;color:#78716c;font-size:14px;'>
            <li>Cột A: <strong>Mã sản phẩm</strong> (bắt buộc)</li>
            <li>Cột B: <strong>Số lượng</strong> (bắt buộc)</li>
            <li>Cột C: <strong>Đơn vị vận chuyển</strong> (tùy chọn, mặc định: "Vận chuyển")</li>
            <li>Cột D: <strong>Ngày nhập</strong> (tùy chọn, mặc định: hôm nay)</li>
            <li>Cột E: <strong>Ghi chú</strong> (tùy chọn)</li>
          </ul>
        </div>
        
        <div style='margin-bottom:20px;'>
          <label style='display:block;margin-bottom:8px;font-weight:500;color:var(--text);'>📄 Chọn file Excel:</label>
          <input type='file' id='excel-file-input' accept='.xlsx,.xls' 
                 style='display:block;width:100%;padding:12px;border:2px dashed #d1d5db;border-radius:8px;background:#f9fafb;cursor:pointer;' />
        </div>
        
        <div style='display:flex;gap:12px;justify-content:flex-end;'>
          <button type='button' class='btn ghost' onclick='GM_ui.closeModal()'>❌ Hủy</button>
          <button type='button' class='btn' onclick='processBulkImport()'>📂 Xử lý file</button>
        </div>
      </div>
    `;
    
    GM_ui.modal(modalHTML, { title: 'Nhập kho hàng loạt từ Excel', size: 'lg' });
  };

  // Download Excel template
  window.downloadTemplate = function() {
    try {
      // Create simple template data
      const templateData = [
        ['Mã sản phẩm', 'Số lượng'],
        ['SP001', 100],
        ['SP002', 50],
        ['SP003', 25]
      ];
      
      // Create workbook and worksheet
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(templateData);
      
      // Set column widths
      ws['!cols'] = [
        { wch: 15 }, // Mã sản phẩm
        { wch: 12 }  // Số lượng
      ];
      
      // Style header row
      const headerRange = XLSX.utils.decode_range(ws['!ref']);
      for (let col = headerRange.s.c; col <= headerRange.e.c; col++) {
        const cellAddr = XLSX.utils.encode_cell({ r: 0, c: col });
        if (!ws[cellAddr]) continue;
        ws[cellAddr].s = {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "0ea5e9" } },
          alignment: { horizontal: "center" }
        };
      }
      
      XLSX.utils.book_append_sheet(wb, ws, 'Template Nhập Kho');
      
      // Download file
      XLSX.writeFile(wb, `Template_Nhap_Kho_${new Date().toISOString().split('T')[0]}.xlsx`);
      
      GM_ui.toast('✅ Đã tải template Excel thành công!');
      
    } catch (error) {
      console.error('Template download error:', error);
      GM_ui.toast('❌ Lỗi tải template. Đang tải SheetJS...');
      
      // Load SheetJS if not available
      if (typeof XLSX === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
        document.head.appendChild(script);
        
        script.onload = () => {
          GM_ui.toast('✅ Đã tải SheetJS. Hãy thử tải template lại');
        };
      }
    }
  };

  // Process bulk import Excel file
  window.processBulkImport = async function() {
    const fileInput = document.getElementById('excel-file-input');
    const file = fileInput?.files[0];
    
    if (!file) {
      GM_ui.toast('⚠️ Vui lòng chọn file Excel');
      return;
    }

    try {
      GM_ui.toast('🔄 Đang xử lý file Excel...');
      
      const arrayBuffer = await file.arrayBuffer();
      const data = new Uint8Array(arrayBuffer);
      
      // Use SheetJS to read Excel
      if (typeof XLSX === 'undefined') {
        // Load SheetJS library if not available
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
        document.head.appendChild(script);
        
        await new Promise((resolve) => {
          script.onload = resolve;
        });
      }
      
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      
      // Remove header row if exists
      const dataRows = jsonData.slice(1).filter(row => row.length > 0);
      
      if (dataRows.length === 0) {
        GM_ui.toast('⚠️ Không tìm thấy dữ liệu trong file Excel');
        return;
      }
      
      let successCount = 0;
      let errorCount = 0;
      const errors = [];
      
      // Process each row  
      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];
        const rowNum = i + 2; // Account for header row
        
        try {
          // Simple format: [Mã SP, Số lượng, Đơn vị vận chuyển, Ngày, Ghi chú]
          // Or detailed format: [Đơn vị vận chuyển, Ngày, Mã SP, Số lượng, Đơn vị, Ghi chú]
          
          let productCode, quantity, transportUnit, importDate, unit, note;
          
          // Detect format based on first cell content
          const firstCell = row[0]?.toString().trim() || '';
          
          if (firstCell && (firstCell.match(/^[A-Z0-9\-_]+$/i) && row[1] && !isNaN(parseInt(row[1])))) {
            // Simple format: Mã SP, Số lượng, [optional fields]
            productCode = firstCell;
            quantity = parseInt(row[1]) || 0;
            transportUnit = row[2]?.toString().trim() || 'Vận chuyển';
            importDate = row[3] ? formatExcelDate(row[3]) : new Date().toISOString().split('T')[0];
            note = row[4]?.toString().trim() || '';
            
            // Auto-fill unit from product database
            const product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
            unit = product?.unit || 'Cái';
            
          } else {
            // Detailed format: Đơn vị vận chuyển, Ngày, Mã SP, Số lượng, Đơn vị, Ghi chú
            transportUnit = row[0]?.toString().trim() || 'Vận chuyển';
            importDate = row[1] ? formatExcelDate(row[1]) : new Date().toISOString().split('T')[0];
            productCode = row[2]?.toString().trim() || '';
            quantity = parseInt(row[3]) || 0;
            unit = row[4]?.toString().trim() || '';
            note = row[5]?.toString().trim() || '';
            
            // Auto-fill unit from product database if not provided
            if (!unit) {
              const product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
              unit = product?.unit || 'Cái';
            }
          }
          
          if (!productCode || quantity <= 0) {
            errors.push(`Dòng ${rowNum}: Thiếu mã sản phẩm hoặc số lượng không hợp lệ`);
            errorCount++;
            continue;
          }
          
          // Auto-create product if doesn't exist
          const existingProduct = GM_products.list().find(p => p.code === productCode || p.id === productCode);
          if (!existingProduct) {
            await GM_products.create({
              code: productCode,
              name: `Sản phẩm ${productCode}`,
              unit: unit || 'Cái',
              price: 0
            });
          }
          
          // Create import receipt
          const receiptNumber = getNextReceiptNumber();
          const importData = {
            transportUnit,
            importDate,
            receiptNumber,
            products: [{
              productCode,
              quantity,
              unit,
              note
            }]
          };
          
          const success = await submitImportData(importData);
          if (success) {
            successCount++;
          } else {
            errors.push(`Dòng ${rowNum}: Không thể tạo phiếu nhập`);
            errorCount++;
          }
          
        } catch (error) {
          errors.push(`Dòng ${rowNum}: ${error.message}`);
          errorCount++;
        }
      }
      
      // Show results
      GM_ui.closeModal();
      
      let resultMessage = `✅ Hoàn thành xử lý file Excel!\n`;
      resultMessage += `📦 Đã tạo: ${successCount} phiếu nhập\n`;
      if (errorCount > 0) {
        resultMessage += `❌ Lỗi: ${errorCount} dòng\n\n`;
        resultMessage += `Chi tiết lỗi:\n${errors.slice(0, 5).join('\n')}`;
        if (errors.length > 5) {
          resultMessage += `\n... và ${errors.length - 5} lỗi khác`;
        }
      }
      
      alert(resultMessage);
      
      // Refresh page to show new imports
      if (successCount > 0) {
        location.reload();
      }
      
    } catch (error) {
      console.error('Bulk import error:', error);
      GM_ui.toast('❌ Lỗi xử lý file Excel: ' + error.message);
    }
  };

  // Helper function to format Excel date
  function formatExcelDate(excelDate) {
    if (typeof excelDate === 'string') {
      // If already a string, try to parse it
      const date = new Date(excelDate);
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
      }
      return excelDate;
    }
    
    // Excel date number to JavaScript date
    const date = new Date((excelDate - 25569) * 86400 * 1000);
    return date.toISOString().split('T')[0];
  }

  // Helper function to submit import data
  async function submitImportData(importData) {
    try {
      const receipt = {
        id: Date.now() + Math.random(),
        type: 'import',
        transportUnit: importData.transportUnit,
        date: importData.importDate,
        receiptNumber: importData.receiptNumber,
        products: importData.products,
        total: importData.products.length,
        timestamp: new Date().toISOString()
      };
      
      // Ensure all products exist
      for (const product of importData.products) {
        if (!GM_products.exists(product.productCode)) {
          GM_products.add({
            code: product.productCode,
            name: `Sản phẩm ${product.productCode}`,
            unit: product.unit || 'Cái',
            price: 0
          });
        }
      }
      
      GM_receipts.add(receipt);
      return true;
    } catch (error) {
      console.error('Error submitting import data:', error);
      return false;
    }
  }
  
  // Edit import receipt
  window.editImportReceipt = async function(receiptId) {
    const receipt = GM_receipts.list('import').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu nhập');
      return;
    }
    
    // Fill form with receipt data
    document.getElementById('transport-unit').value = receipt.partnerName || '';
    document.getElementById('import-date').value = receipt.date || '';
    document.getElementById('receipt-number').value = receipt.receiptCode || '';
    
    // Clear existing table rows
    const tbody = document.getElementById('import-tbody');
    tbody.innerHTML = '';
    
    // Add receipt items to table
    receipt.items.forEach((item, index) => {
      const product = GM_products.list().find(p => p.id === item.productId);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${index + 1}</td>
        <td><input class='input product-code' placeholder='Nhập mã sản phẩm' list='products-datalist' style='width:100%;' value='${product?.code || ''}' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='Số lượng' style='width:100%;' value='${item.quantity}' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='VND/Thùng' ${item.unit === 'VND/Thùng' ? 'selected' : ''}>VND/Thùng</option>
            <option value='VND/m²' ${item.unit === 'VND/m²' ? 'selected' : ''}>VND/m²</option>
            <option value='Viên' ${item.unit === 'Viên' ? 'selected' : ''}>Viên</option>
            <option value='Hộp' ${item.unit === 'Hộp' ? 'selected' : ''}>Hộp</option>
          </select>
        </td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' value='${item.note || ''}' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeRow(this)'>×</button></td>
      `;
      tbody.appendChild(row);
    });
    
    // Change submit button to update mode
    const submitBtn = document.querySelector('.btn[onclick="submitImport()"]');
    submitBtn.textContent = '🔄 Cập nhật phiếu nhập';
    submitBtn.setAttribute('onclick', `updateImportReceipt('${receiptId}')`);
    
    // Scroll to form
    document.querySelector('.card').scrollIntoView({ behavior: 'smooth' });
    GM_ui.toast('📝 Đã load thông tin phiếu nhập để chỉnh sửa');
  };
  
  // Update import receipt
  window.updateImportReceipt = async function(receiptId) {
    const transportUnit = document.getElementById('transport-unit').value.trim();
    const importDate = document.getElementById('import-date').value;
    const receiptNumber = document.getElementById('receipt-number').value;
    
    if (!transportUnit) {
      GM_ui.toast('Vui lòng nhập đơn vị vận chuyển');
      return;
    }

    const rows = document.querySelectorAll('#import-tbody tr');
    const items = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productCode = row.querySelector('.product-code').value.trim();
      const quantity = parseInt(row.querySelector('.quantity').value) || 0;
      const unit = row.querySelector('.unit').value;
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

      // Find or create product
      let product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
      
      if (!product) {
        product = {
          id: GM_utils.uid(),
          code: productCode,
          name: productCode,
          material: '',
          size: '',
          surface: '',
          factory: '',
          price: 0,
          unit: unit
        };
        GM_state.products.push(product);
      }

      items.push({
        productId: product.id,
        quantity: quantity,
        unit: unit,
        note: note,
        price: 0
      });
    }

    if (items.length === 0) {
      GM_ui.toast('Vui lòng thêm ít nhất 1 sản phẩm');
      return;
    }

    const updatedData = {
      receiptCode: receiptNumber,
      date: importDate,
      partnerName: transportUnit,
      items: items,
      type: 'import',
      note: `Nhập kho ngày ${GM_utils.formatDate(importDate)} (Đã cập nhật)`
    };

    try {
      await GM_receipts.update(receiptId, updatedData);
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã cập nhật phiếu nhập - ${receiptNumber}`);
      
      // Reset form and button
      clearSavedImportData();
      clearForm();
      
      const submitBtn = document.querySelector('.btn[onclick*="updateImportReceipt"]');
      submitBtn.textContent = '✅ Nhập kho';
      submitBtn.setAttribute('onclick', 'submitImport()');
      
      setTimeout(() => {
        GM_router.go('imports');
      }, 1000);
    } catch (error) {
      console.error('Lỗi cập nhật phiếu nhập:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi cập nhật phiếu nhập');
    }
  };
  
  // Delete import receipt
  window.deleteImportReceipt = async function(receiptId) {
    const receipt = GM_receipts.list('import').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu nhập');
      return;
    }
    
    const confirmed = await GM_ui.confirmBox(`Bạn có chắc muốn xóa phiếu nhập ${receipt.receiptCode}?<br><br>⚠️ <strong>Lưu ý:</strong> Xóa phiếu này sẽ tự động cập nhật lại tồn kho!`);
    if (!confirmed) return;
    
    try {
      await GM_receipts.delete(receiptId);
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã xóa phiếu nhập ${receipt.receiptCode} - Tồn kho đã được cập nhật`);
      
      // Refresh immediately without delay
      GM_router.go('imports');
    } catch (error) {
      console.error('Lỗi xóa phiếu nhập:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi xóa phiếu nhập');
    }
  };
  
  // View import order details
  window.viewImportOrder = function(receiptId) {
    const receipt = GM_receipts.list('import').find(r => r.id === receiptId);
    if (!receipt) {
      GM_ui.toast('❌ Không tìm thấy phiếu nhập');
      return;
    }
    
    const orderHTML = `
      <div style='max-width:900px;margin:0 auto;background:white;padding:20px;font-family:Arial,sans-serif;'>
        <div style='text-align:center;margin-bottom:20px;border-bottom:2px solid #000;padding-bottom:15px;'>
          <h2 style='margin:0;font-size:18px;font-weight:bold;'>PHIẾU NHẬP KHO</h2>
          <p style='margin:10px 0;font-size:16px;color:var(--primary);font-weight:bold;'>Số phiếu: ${receipt.receiptCode}</p>
        </div>
        
        <div style='margin-bottom:20px;display:grid;grid-template-columns:1fr 1fr;gap:20px;'>
          <div>
            <h4 style='margin:0 0 10px 0;color:var(--text);'>📋 Thông tin phiếu nhập</h4>
            <p style='margin:5px 0;'><strong>Ngày nhập:</strong> ${GM_utils.formatDate(receipt.date)}</p>
            <p style='margin:5px 0;'><strong>Đơn vị vận chuyển:</strong> ${receipt.partnerName || 'Không có'}</p>
            <p style='margin:5px 0;'><strong>Ghi chú:</strong> ${receipt.note || 'Không có'}</p>
          </div>
          <div>
            <h4 style='margin:0 0 10px 0;color:var(--text);'>📊 Thống kê</h4>
            <p style='margin:5px 0;'><strong>Tổng số loại sản phẩm:</strong> ${receipt.items.length}</p>
            <p style='margin:5px 0;'><strong>Tổng số lượng:</strong> ${receipt.items.reduce((sum, item) => sum + parseInt(item.quantity), 0)}</p>
          </div>
        </div>
        
        <h4 style='margin:20px 0 10px 0;color:var(--text);'>📦 Chi tiết sản phẩm nhập</h4>
        <table style='width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;'>
          <thead>
            <tr style='background:#f5f5f5;'>
              <th style='border:1px solid #ddd;padding:12px;text-align:center;'>STT</th>
              <th style='border:1px solid #ddd;padding:12px;text-align:left;'>Mã sản phẩm</th>
              <th style='border:1px solid #ddd;padding:12px;text-align:left;'>Tên sản phẩm</th>
              <th style='border:1px solid #ddd;padding:12px;text-align:center;'>Số lượng</th>
              <th style='border:1px solid #ddd;padding:12px;text-align:center;'>Đơn vị</th>
              <th style='border:1px solid #ddd;padding:12px;text-align:left;'>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            ${receipt.items.map((item, index) => {
              const product = GM_products.list().find(p => p.id === item.productId);
              return `
                <tr>
                  <td style='border:1px solid #ddd;padding:10px;text-align:center;'>${index + 1}</td>
                  <td style='border:1px solid #ddd;padding:10px;font-weight:500;'>${product?.code || 'N/A'}</td>
                  <td style='border:1px solid #ddd;padding:10px;'>${product?.name || product?.code || 'Sản phẩm không tên'}</td>
                  <td style='border:1px solid #ddd;padding:10px;text-align:center;font-weight:500;'>${item.quantity}</td>
                  <td style='border:1px solid #ddd;padding:10px;text-align:center;'>${item.unit}</td>
                  <td style='border:1px solid #ddd;padding:10px;'>${item.note || ''}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        
        <div style='margin-top:30px;padding:15px;background:#f8fafc;border-radius:8px;border-left:4px solid var(--primary);'>
          <p style='margin:0;font-size:12px;color:#666;'>
            <strong>Phiếu nhập được tạo:</strong> ${GM_utils.formatDate(receipt.date)} | 
            <strong>Mã phiếu:</strong> ${receipt.receiptCode}
          </p>
        </div>
      </div>
      
      <div style='text-align:center;margin-top:20px;'>
        <button type='button' class='btn ghost' onclick='GM_ui.closeModal()'>Đóng</button>
      </div>
    `;
    
    GM_ui.modal(orderHTML, { title: `Chi tiết đơn hàng - ${receipt.receiptCode}`, size: 'xl' });
  };

  function updateReceiptNumber() {
    const receiptInput = document.getElementById('receipt-number');
    if (receiptInput) {
      receiptInput.value = getNextReceiptNumber();
    }
  }

  window.addProductRow = function() {
    const tbody = document.getElementById('import-tbody');
    const rowCount = tbody.children.length + 1;
    
    const newRow = document.createElement('tr');
    newRow.innerHTML = `
      <td>${rowCount}</td>
      <td><input class='input product-code' placeholder='Nhập mã sản phẩm' list='products-datalist' style='width:100%;' onchange='loadProductUnit(this)' /></td>
      <td><input class='input quantity' type='number' min='1' placeholder='Số lượng' style='width:100%;' /></td>
      <td>
        <select class='input unit' style='width:100%;'>
          <option value=''>Chọn đơn vị</option>
          <option value='Viên'>Viên</option>
          <option value='Hộp'>Hộp</option>
          <option value='Thùng'>Thùng</option>
          <option value='m²'>m²</option>
        </select>
      </td>
      <td><input class='input note' placeholder='Ghi chú' style='width:100%;' /></td>
      <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeRow(this)'>×</button></td>
    `;
    
    tbody.appendChild(newRow);
  };

  window.removeRow = function(button) {
    const row = button.closest('tr');
    const tbody = document.getElementById('import-tbody');
    
    if (tbody.children.length <= 1) {
      GM_ui.toast('Phải có ít nhất 1 dòng sản phẩm');
      return;
    }
    
    row.remove();
    
    Array.from(tbody.children).forEach((row, index) => {
      row.firstElementChild.textContent = index + 1;
    });
  };

  window.clearForm = function() {
    document.getElementById('transport-unit').value = '';
    document.getElementById('import-date').value = new Date().toISOString().split('T')[0];
    updateReceiptNumber();
    
    const tbody = document.getElementById('import-tbody');
    tbody.innerHTML = `
      <tr>
        <td>1</td>
        <td><input class='input product-code' placeholder='Nhập mã sản phẩm' list='products-datalist' style='width:100%;' /></td>
        <td><input class='input quantity' type='number' min='1' placeholder='Số lượng' style='width:100%;' /></td>
        <td>
          <select class='input unit' style='width:100%;'>
            <option value=''>Chọn đơn vị</option>
            <option value='Viên'>Viên</option>
            <option value='Hộp'>Hộp</option>
            <option value='Thùng'>Thùng</option>
            <option value='m²'>m²</option>
          </select>
        </td>
        <td><input class='input note' placeholder='Ghi chú' style='width:100%;' /></td>
        <td><button type='button' class='btn danger' style='padding:4px 8px;' onclick='removeRow(this)'>×</button></td>
      </tr>
    `;
    
    GM_ui.toast('Đã xóa form');
  };

  window.submitImport = function() {
    const transportUnit = document.getElementById('transport-unit').value.trim();
    const importDate = document.getElementById('import-date').value;
    const receiptNumber = document.getElementById('receipt-number').value;
    
    if (!transportUnit) {
      GM_ui.toast('Vui lòng nhập đơn vị vận chuyển');
      return;
    }
    
    if (!importDate) {
      GM_ui.toast('Vui lòng chọn ngày nhập');
      return;
    }

    const rows = document.querySelectorAll('#import-tbody tr');
    const items = [];
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const productCode = row.querySelector('.product-code').value.trim();
      const quantity = parseInt(row.querySelector('.quantity').value) || 0;
      const unit = row.querySelector('.unit').value;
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

      let product = GM_products.list().find(p => p.code === productCode || p.id === productCode);
      if (!product) {
        product = {
          id: GM_utils.uid(),
          code: productCode,
          name: productCode,
          material: '',
          size: '',
          surface: '',
          factory: '',
          price: 0,
          unit: unit
        };
        GM_state.products.push(product);
      }

      items.push({
        productId: product.id,
        quantity: quantity,
        unit: unit,
        note: note,
        price: 0
      });
    }

    if (items.length === 0) {
      GM_ui.toast('Vui lòng thêm ít nhất 1 sản phẩm');
      return;
    }

    const importData = {
      receiptCode: receiptNumber,
      date: importDate,
      partnerName: transportUnit,
      items: items,
      type: 'import',
      note: `Nhập kho ngày ${GM_utils.formatDate(importDate)}`
    };

    GM_receipts.createImport(importData).then(async (result) => {
      await GM_stateAPI.persistAll();
      GM_ui.toast(`✅ Đã nhập kho thành công - ${receiptNumber}`);
      
      // Clear saved form data after successful submission
      clearSavedImportData();
      clearForm();
      setTimeout(() => {
        GM_router.go('imports');
      }, 1000);
    }).catch(error => {
      console.error('Lỗi nhập kho:', error);
      GM_ui.toast('❌ Có lỗi xảy ra khi nhập kho');
    });
  };
})();