(function(){
  GM_router.register('products', renderProductsPage);
  let editingId = null;
  let currentPage = 1;
  const itemsPerPage = 50;
  
  function renderProductsPage(root){
    const items = GM_products.list();
    root.innerHTML = `
      <div class='page-head'>
        <h2>📦 Sản phẩm (${items.length})</h2>
        <div style='display:flex;gap:12px;align-items:center;'>
          <input id='prod-search' class='input' placeholder='Tìm kiếm...' style='width:280px' />
          <button class='btn ghost' onclick='openBulkProductImport()'>� Import hàng loạt</button>
        </div>
      </div>
      <div class='card' style='margin-bottom:18px;'>
        <h3 style='margin-top:0;font-size:15px'>${editingId? '✏️ Sửa sản phẩm':'➕ Thêm sản phẩm mới'}</h3>
        <form id='inline-prod-form' class='grid' style='grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;'>
          <input name='code' placeholder='Mã sản phẩm *' class='input' required />
          <input name='size' list='sizes-list' placeholder='Kích thước *' class='input' autocomplete='off' required />
          <input name='material' list='materials-list' placeholder='Chất liệu *' class='input' autocomplete='off' required />
            <datalist id='materials-list'></datalist>
          <input name='surface' list='surfaces-list' placeholder='Bề mặt' class='input' autocomplete='off' />
            <datalist id='surfaces-list'></datalist>
          <input name='factory' list='factories-list' placeholder='Nhà máy' class='input' autocomplete='off' />
            <datalist id='factories-list'></datalist>
          <input name='price' type='number' step='1' placeholder='Giá' class='input' />
          <select name='unit' class='input'>
            <option value=''>Chọn đơn vị tính</option>
            <option value='VND/Thùng'>VND/Thùng</option>
            <option value='VND/m²'>VND/m²</option>
          </select>
          <input name='lotCode' placeholder='Mã lô' class='input' />
          <div style='grid-column:1/-1;display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;padding:16px;background:#f8fafc;border-radius:8px;'>
            <div style='display:flex;flex-direction:column;gap:8px;'>
              <label style='font-weight:500;color:var(--text);font-size:14px;'>📷 Ảnh sản phẩm</label>
              <input type='file' id='prod-image' accept='image/*' style='max-width:250px' />
              <small style='opacity:.7;font-size:12px;'>Chọn ảnh để hiển thị sản phẩm</small>
            </div>
            <div id='img-preview' style='width:80px;height:80px;border:2px dashed #d1d5db;display:flex;align-items:center;justify-content:center;font-size:11px;color:#777;overflow:hidden;border-radius:8px;background:#f9fafb;'>Ảnh</div>
          </div>
          <div style='grid-column:1/-1;text-align:right;display:flex;gap:10px;justify-content:flex-end;'>
            <button type='button' id='btn-cancel-edit' class='btn ghost' style='display:none'>Hủy</button>
            <button class='btn' id='btn-save-prod'>${editingId? 'Cập nhật':'Lưu sản phẩm'}</button>
          </div>
          <datalist id='sizes-list'></datalist>
          <datalist id='surfaces-list'></datalist>
          <datalist id='factories-list'></datalist>
        </form>
      </div>
      <div id='prod-table-wrap'>${ renderTable(items, currentPage) }</div>
    `;
    initSuggestionOptions();
    bindFormEvents();
    document.getElementById('prod-search').addEventListener('input', GM_utils.debounce(e=>{
      const q=e.target.value.trim();
      const filtered = q? GM_products.search(q): GM_products.list();
      currentPage = 1; // Reset to first page when searching
      document.getElementById('prod-table-wrap').innerHTML = renderTable(filtered, currentPage);
      bindRowEvents();
    },250));
    bindRowEvents();
  }
  function renderTable(list, page = 1){
    if(!list.length) return `<div class='empty'><h3>Chưa có sản phẩm</h3><p>Điền form bên trên để thêm sản phẩm đầu tiên.</p></div>`;
    
    // Pagination logic
    const totalPages = Math.ceil(list.length / itemsPerPage);
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedList = list.slice(startIndex, endIndex);
    
    const tableHtml = `<div class='table-wrap'><table class='table'><thead><tr><th style='width:150px'>HÌNH ẢNH</th><th>MÃ SẢN PHẨM</th><th>KÍCH THƯỚC</th><th>CHẤT LIỆU</th><th>BỀ MẶT</th><th>NHÀ MÁY</th><th>ĐƠN VỊ TÍNH</th><th style='width:120px'>#</th></tr></thead><tbody>
      ${paginatedList.map(p=>`<tr data-id='${p.id}'>
        <td style='padding:4px;'>
          ${p.imageData ? 
            `<img src='${p.imageData}' class='product-thumb' style='width:140px;height:100px;object-fit:cover;border-radius:4px;cursor:pointer;' onmouseover='showImageZoom(this, "${p.imageData}")' onmouseout='hideImageZoom()' />` : 
            `<div style='width:140px;height:100px;background:#f3f4f6;border:1px dashed #d1d5db;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:12px;color:#9ca3af;'>Không có ảnh</div>`
          }
        </td>
        <td style='font-weight:500;'>${p.code||''}</td><td>${p.size||''}</td><td>${p.material||''}</td><td>${p.surface||''}</td><td>${p.factory||''}</td><td>${p.unit||''}</td>
        <td><button class='p-edit btn ghost' style='padding:4px 8px'>Sửa</button> <button class='p-del btn danger' style='padding:4px 8px'>Xóa</button></td>
      </tr>`).join('')}
    </tbody></table></div>`;
    
    // Pagination controls
    const paginationHtml = totalPages > 1 ? `
      <div style='display:flex;justify-content:center;align-items:center;gap:8px;margin-top:16px;'>
        <button class='btn ghost' onclick='changePage(${page - 1})' ${page <= 1 ? 'disabled' : ''}>‹ Trước</button>
        <span style='padding:8px 12px;font-weight:500;'>Trang ${page}/${totalPages} (${list.length} sản phẩm)</span>
        <button class='btn ghost' onclick='changePage(${page + 1})' ${page >= totalPages ? 'disabled' : ''}>Sau ›</button>
      </div>
    ` : '';
    
    return tableHtml + paginationHtml;
  }
  function bindRowEvents(){
    document.querySelectorAll('#prod-table-wrap .p-edit').forEach(btn=> btn.onclick=()=>{
      const id = btn.closest('tr').dataset.id; startEditProduct(id);
    });
    document.querySelectorAll('#prod-table-wrap .p-del').forEach(btn=> btn.onclick=async ()=>{
      const id = btn.closest('tr').dataset.id; if(await GM_ui.confirmBox('Xóa sản phẩm này?')){ await GM_products.softDelete(id); GM_router.go('products'); GM_ui.toast('Đã xóa'); }
    });
  }

  function bindFormEvents(){
    const form = document.getElementById('inline-prod-form');
    const fileInput = document.getElementById('prod-image');
    const preview = document.getElementById('img-preview');
    const cancelBtn = document.getElementById('btn-cancel-edit');
    
    // Auto-save functionality
    setupProductAutoSave();
    loadSavedProductData();
    
    fileInput.addEventListener('change', ()=>{
      const f=fileInput.files[0];
      if(!f){ preview.innerHTML='Ảnh'; preview.style.backgroundImage=''; return; }
      const reader=new FileReader();
      reader.onload=()=>{ preview.innerHTML=''; preview.style.backgroundSize='cover'; preview.style.backgroundPosition='center'; preview.style.backgroundImage=`url(${reader.result})`; preview.dataset.img=reader.result; };
      reader.readAsDataURL(f);
    });
    form.addEventListener('submit', async (e)=>{
      e.preventDefault();
      const fd = new FormData(form); const obj = Object.fromEntries(fd.entries());
      obj.price = parseFloat(obj.price)||0;
      if(preview.dataset.img) obj.imageData = preview.dataset.img; // base64
      
      // Nếu đang edit, luôn yêu cầu validation
      if(editingId) {
        if(!obj.code){ GM_ui.toast('Mã sản phẩm bắt buộc'); return; }
        if(!obj.size){ GM_ui.toast('Kích thước bắt buộc'); return; }
        if(!obj.material){ GM_ui.toast('Chất liệu bắt buộc'); return; }
        await GM_products.update(editingId, obj); 
        GM_ui.toast('Đã cập nhật');
      } else {
        // Thêm mới: chỉ kiểm tra nếu có dữ liệu
        const hasData = obj.code.trim() || obj.size.trim() || obj.material.trim();
        
        if(hasData) {
          if(!obj.code.trim()){ GM_ui.toast('Mã sản phẩm bắt buộc'); return; }
          if(!obj.size.trim()){ GM_ui.toast('Kích thước bắt buộc'); return; }
          if(!obj.material.trim()){ GM_ui.toast('Chất liệu bắt buộc'); return; }
          await GM_products.create(obj); 
          GM_ui.toast('Đã thêm sản phẩm');
          // Clear saved form data after successful creation
          clearSavedProductData();
        } else {
          GM_ui.toast('Form trống - Vui lòng điền thông tin hoặc import Excel');
          return;
        }
      }
        
      // Reset form sau khi thành công
      form.reset();
      preview.innerHTML = 'Ảnh';
      preview.style.backgroundImage = '';
      delete preview.dataset.img;
      
      editingId=null; 
      GM_router.go('products');
    });
    cancelBtn.onclick=()=>{ editingId=null; GM_router.go('products'); };
  }

  function startEditProduct(id){
    const p = GM_products.get(id); if(!p) return;
    editingId = id; GM_router.go('products'); // re-render page then populate
    setTimeout(()=>{
      const form = document.getElementById('inline-prod-form'); if(!form) return;
      form.code.value = p.code||''; form.size.value=p.size||''; form.material.value=p.material||''; form.surface.value=p.surface||''; form.factory.value=p.factory||''; form.price.value=p.price||''; form.unit.value=p.unit||''; form.lotCode.value=p.lotCode||'';
      const cancelBtn=document.getElementById('btn-cancel-edit'); if(cancelBtn) cancelBtn.style.display='inline-block';
      if(p.imageData){ const preview=document.getElementById('img-preview'); preview.innerHTML=''; preview.style.backgroundSize='cover'; preview.style.backgroundPosition='center'; preview.style.backgroundImage=`url(${p.imageData})`; preview.dataset.img=p.imageData; }
      document.getElementById('btn-save-prod').textContent='Cập nhật';
    },30);
  }

  function initSuggestionOptions(){
    // Updated tile sizes with new additions
    const sizes = ['300x300','400x400','500x500','600x600','800x800','300x600','600x1200','250x400','450x900','150x600','150x800','1000x1000','400x800'];
    // Simplified materials as requested
    const materials = ['Đá','Men','Đá đồng chất'];
    const surfaces = ['Bóng','Mờ Sugar','Nhám','Mờ Matt','Bán bóng','Phủ men'];
    // Extensive list of Vietnamese tile manufacturers
    const factories = [
      'Viglacera','Prime','Đồng Tâm','Catalan','Thạch Bàn','Mỹ Đức','CMC','Hoàn Mỹ','Ý Mỹ',
      'Gạch Đồng Nai','Royal','Ceramic miền Trung','PAK','Top','Tasa','VTHM',
      'Bạch Mã','Mikado','Eurotile','Taicera','Saigon','Hạ Long','Bưu Điện','Thanh Hà',
      'Bình Minh','Thành Thành Công','Tân Á Đại Thành','Asia','Euro','Granite Vilgacera',
      'SCG','Apodio','Saigon Ceramic','Long An','Kito','Đông Á','Đức Thành','Hải Long',
      'Perfect','Caesar','Eurotile','Iris','Rex','Atlas Concorde','Marazzi','Porcelanosa'
    ];
    fillDatalist('sizes-list', sizes);
    fillDatalist('materials-list', materials);
    fillDatalist('surfaces-list', surfaces);
    fillDatalist('factories-list', factories);
  }
  function fillDatalist(id, arr){ const dl=document.getElementById(id); if(!dl) return; dl.innerHTML=arr.map(v=>`<option value='${v}'>`).join(''); }

  // Bulk import products from Excel
  window.openBulkProductImport = function() {
    const modalHTML = `
      <div style='padding:20px;'>
        <h3 style='margin-top:0;margin-bottom:20px;color:var(--text);'>📂 Import sản phẩm hàng loạt từ Excel</h3>
        
        <div style='background:#e0f2fe;padding:16px;border-radius:8px;margin-bottom:20px;border-left:4px solid #0ea5e9;'>
          <h4 style='margin:0 0 12px 0;color:#0369a1;display:flex;align-items:center;gap:8px;'>
            📋 Template đơn giản - Chỉ cần 3 cột bắt buộc!
            <button class='btn ghost' onclick='downloadProductTemplate()' style='padding:4px 12px;font-size:12px;margin-left:auto;'>📥 Tải template</button>
          </h4>
          <div style='background:white;padding:12px;border-radius:6px;border:1px solid #bae6fd;'>
            <table style='width:100%;border-collapse:collapse;font-size:14px;'>
              <thead>
                <tr style='background:#f0f9ff;'>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>A</th>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>B</th>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>C</th>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>D</th>
                  <th style='border:1px solid #0ea5e9;padding:8px;text-align:center;color:#0369a1;font-weight:600;'>E</th>
                </tr>
              </thead>
              <tbody>
                <tr style='background:#fefefe;'>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Mã SP</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Kích thước</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Chất liệu</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Bề mặt</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;font-weight:500;'>Giá</td>
                </tr>
                <tr style='color:#64748b;font-style:italic;'>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>SP001</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>60x60</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>Men</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>Bóng</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>120000</td>
                </tr>
                <tr style='color:#64748b;font-style:italic;'>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>SP002</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>80x80</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>Granite</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>Matt</td>
                  <td style='border:1px solid #e0e7ff;padding:8px;text-align:center;'>150000</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p style='margin:12px 0 0 0;font-size:13px;color:#0369a1;'>
            <strong>✨ Bắt buộc:</strong> Mã SP, Kích thước, Chất liệu | <strong>Tùy chọn:</strong> Bề mặt, Nhà máy, Giá, Đơn vị
          </p>
        </div>
        
        <div style='background:#fef3cd;border:1px solid #f59e0b;border-radius:6px;padding:12px;margin-bottom:20px;'>
          <h4 style='margin:0 0 8px 0;color:#92400e;'>📋 Định dạng Excel chi tiết (tùy chọn):</h4>
          <ul style='margin:0;padding-left:20px;color:#78716c;font-size:14px;'>
            <li>Cột A: <strong>Mã sản phẩm</strong> (bắt buộc)</li>
            <li>Cột B: <strong>Kích thước</strong> (bắt buộc)</li>
            <li>Cột C: <strong>Chất liệu</strong> (bắt buộc)</li>
            <li>Cột D: <strong>Bề mặt</strong> (tùy chọn)</li>
            <li>Cột E: <strong>Giá</strong> (tùy chọn, mặc định: 0)</li>
            <li>Cột F: <strong>Nhà máy</strong> (tùy chọn)</li>
            <li>Cột G: <strong>Đơn vị tính</strong> (tùy chọn)</li>
          </ul>
        </div>
        
        <div style='margin-bottom:20px;'>
          <label style='display:block;margin-bottom:8px;font-weight:500;color:var(--text);'>📄 Chọn file Excel:</label>
          <input type='file' id='excel-product-input' accept='.xlsx,.xls' 
                 style='display:block;width:100%;padding:12px;border:2px dashed #d1d5db;border-radius:8px;background:#f9fafb;cursor:pointer;' />
        </div>
        
        <div style='display:flex;gap:12px;justify-content:flex-end;'>
          <button type='button' class='btn ghost' onclick='GM_ui.closeModal()'>❌ Hủy</button>
          <button type='button' class='btn' onclick='processBulkProductImport()'>📂 Xử lý file</button>
        </div>
      </div>
    `;
    
    GM_ui.modal(modalHTML, { title: 'Import sản phẩm hàng loạt từ Excel', size: 'lg' });
  };

  // Download product template
  window.downloadProductTemplate = function() {
    try {
      // Create simple template data
      const templateData = [
        ['Mã sản phẩm', 'Kích thước', 'Chất liệu', 'Bề mặt', 'Giá', 'Nhà máy', 'Đơn vị tính'],
        ['SP001', '60x60', 'Men', 'Bóng', 120000, 'Prime', 'm²'],
        ['SP002', '80x80', 'Granite', 'Matt', 150000, 'Viglacera', 'm²'],
        ['SP003', '30x60', 'Ceramic', 'Nhám', 80000, 'Dong Tam', 'm²']
      ];
      
      // Load SheetJS if not available
      if (typeof XLSX === 'undefined') {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
        document.head.appendChild(script);
        
        script.onload = () => {
          downloadExcelTemplate(templateData);
        };
        
        GM_ui.toast('🔄 Đang tải SheetJS... Hãy thử lại sau 2 giây');
        return;
      }
      
      downloadExcelTemplate(templateData);
      
    } catch (error) {
      console.error('Template download error:', error);
      GM_ui.toast('❌ Lỗi tải template');
    }
  };

  function downloadExcelTemplate(templateData) {
    // Create workbook and worksheet
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    
    // Set column widths
    ws['!cols'] = [
      { wch: 15 }, // Mã sản phẩm
      { wch: 12 }, // Kích thước
      { wch: 12 }, // Chất liệu
      { wch: 10 }, // Bề mặt
      { wch: 12 }, // Giá
      { wch: 15 }, // Nhà máy
      { wch: 12 }  // Đơn vị tính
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
    
    XLSX.utils.book_append_sheet(wb, ws, 'Template Sản Phẩm');
    
    // Download file
    XLSX.writeFile(wb, `Template_San_Pham_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    GM_ui.toast('✅ Đã tải template Excel thành công!');
  }

  // Process bulk product import
  window.processBulkProductImport = async function() {
    const fileInput = document.getElementById('excel-product-input');
    const file = fileInput?.files[0];
    
    if (!file) {
      GM_ui.toast('⚠️ Vui lòng chọn file Excel');
      return;
    }

    try {
      GM_ui.toast('🔄 Đang xử lý file Excel...');
      
      const arrayBuffer = await file.arrayBuffer();
      const data = new Uint8Array(arrayBuffer);
      
      // Load SheetJS if not available
      if (typeof XLSX === 'undefined') {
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
          // Simple format: [Mã SP, Kích thước, Chất liệu, Bề mặt, Giá, Nhà máy, Đơn vị]
          const code = row[0]?.toString().trim() || '';
          const size = row[1]?.toString().trim() || '';
          const material = row[2]?.toString().trim() || '';
          const surface = row[3]?.toString().trim() || '';
          const price = parseFloat(row[4]) || 0;
          const factory = row[5]?.toString().trim() || '';
          const unit = row[6]?.toString().trim() || 'm²';
          
          if (!code || !size || !material) {
            errors.push(`Dòng ${rowNum}: Thiếu mã sản phẩm, kích thước hoặc chất liệu`);
            errorCount++;
            continue;
          }
          
          // Check if product with same code already exists
          const existingProduct = GM_products.list().find(p => p.code === code);
          if (existingProduct) {
            errors.push(`Dòng ${rowNum}: Sản phẩm ${code} đã tồn tại`);
            errorCount++;
            continue;
          }
          
          // Create product
          const productData = {
            code,
            size,
            material,
            surface,
            price,
            factory,
            unit
          };
          
          await GM_products.create(productData);
          successCount++;
          
        } catch (error) {
          errors.push(`Dòng ${rowNum}: ${error.message}`);
          errorCount++;
        }
      }
      
      // Show results
      GM_ui.closeModal();
      
      let resultMessage = `✅ Hoàn thành xử lý file Excel!\n`;
      resultMessage += `📦 Đã tạo: ${successCount} sản phẩm\n`;
      if (errorCount > 0) {
        resultMessage += `❌ Lỗi: ${errorCount} dòng\n\n`;
        resultMessage += `Chi tiết lỗi:\n${errors.slice(0, 5).join('\n')}`;
        if (errors.length > 5) {
          resultMessage += `\n... và ${errors.length - 5} lỗi khác`;
        }
      }
      
      alert(resultMessage);
      
      // Refresh page to show new products
      if (successCount > 0) {
        GM_router.go('products');
      }
      
    } catch (error) {
      console.error('Bulk import error:', error);
      GM_ui.toast('❌ Lỗi xử lý file Excel: ' + error.message);
    }
  };

  // Global functions for pagination and image zoom
  window.changePage = function(newPage) {
    const searchQuery = document.getElementById('prod-search').value.trim();
    const items = searchQuery ? GM_products.search(searchQuery) : GM_products.list();
    const totalPages = Math.ceil(items.length / itemsPerPage);
    
    if(newPage < 1 || newPage > totalPages) return;
    currentPage = newPage;
    document.getElementById('prod-table-wrap').innerHTML = renderTable(items, currentPage);
    bindRowEvents();
  };

  window.showImageZoom = function(img, imageSrc) {
    let zoomDiv = document.getElementById('image-zoom');
    if(!zoomDiv) {
      zoomDiv = document.createElement('div');
      zoomDiv.id = 'image-zoom';
      zoomDiv.style.cssText = `
        position: fixed;
        z-index: 9999;
        pointer-events: none;
        border-radius: 8px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        border: 2px solid white;
        transition: all 0.2s ease;
        transform: scale(0);
      `;
      document.body.appendChild(zoomDiv);
    }
    
    zoomDiv.innerHTML = `<img src="${imageSrc}" style="width:450px;height:450px;object-fit:cover;border-radius:6px;" />`;
    zoomDiv.style.display = 'block';
    
    // Position near cursor but keep within viewport
    const rect = img.getBoundingClientRect();
    const zoomSize = 450;
    let left = rect.right + 10;
    let top = rect.top;
    
    // Adjust if would go off screen
    if(left + zoomSize > window.innerWidth) left = rect.left - zoomSize - 10;
    if(top + zoomSize > window.innerHeight) top = window.innerHeight - zoomSize - 10;
    if(top < 0) top = 10;
    
    zoomDiv.style.left = left + 'px';
    zoomDiv.style.top = top + 'px';
    
    // Animate in
    setTimeout(() => zoomDiv.style.transform = 'scale(1)', 10);
  };

  window.hideImageZoom = function() {
    const zoomDiv = document.getElementById('image-zoom');
    if(zoomDiv) {
      zoomDiv.style.transform = 'scale(0)';
      setTimeout(() => zoomDiv.style.display = 'none', 200);
    }
  };
  
  // Auto-save functionality for products
  function setupProductAutoSave() {
    const fieldsToSave = ['prod-code', 'prod-size', 'prod-material', 'prod-surface', 'prod-factory', 'prod-price', 'prod-unit'];
    
    fieldsToSave.forEach(fieldId => {
      const field = document.getElementById(fieldId);
      if (field) {
        field.addEventListener('input', saveProductFormData);
        field.addEventListener('change', saveProductFormData);
      }
    });
  }
  
  function saveProductFormData() {
    // Don't save when editing existing product
    if (editingId) return;
    
    const formData = {
      code: document.getElementById('prod-code')?.value || '',
      size: document.getElementById('prod-size')?.value || '',
      material: document.getElementById('prod-material')?.value || '',
      surface: document.getElementById('prod-surface')?.value || '',
      factory: document.getElementById('prod-factory')?.value || '',
      price: document.getElementById('prod-price')?.value || '',
      unit: document.getElementById('prod-unit')?.value || '',
      timestamp: Date.now()
    };
    
    // Only save if at least one field has data
    const hasData = Object.values(formData).some(value => value && value !== '');
    if (hasData) {
      localStorage.setItem('product_form_data', JSON.stringify(formData));
    }
  }
  
  function loadSavedProductData() {
    // Don't load saved data if editing existing product
    if (editingId) return;
    
    try {
      const savedFormData = localStorage.getItem('product_form_data');
      
      if (savedFormData) {
        const formData = JSON.parse(savedFormData);
        const timeDiff = Date.now() - (formData.timestamp || 0);
        
        // Only restore if data is less than 1 hour old
        if (timeDiff < 3600000) {
          document.getElementById('prod-code').value = formData.code || '';
          document.getElementById('prod-size').value = formData.size || '';
          document.getElementById('prod-material').value = formData.material || '';
          document.getElementById('prod-surface').value = formData.surface || '';
          document.getElementById('prod-factory').value = formData.factory || '';
          document.getElementById('prod-price').value = formData.price || '';
          document.getElementById('prod-unit').value = formData.unit || '';
          
          if (formData.code || formData.size) {
            GM_ui.toast('📋 Đã khôi phục thông tin sản phẩm đang nhập');
          }
        }
      }
    } catch (error) {
      console.error('Error loading saved product data:', error);
    }
  }
  
  function clearSavedProductData() {
    localStorage.removeItem('product_form_data');
  }
})();