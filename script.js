const {jsPDF}=window.jspdf;
let workers=[],receipts=[];

function showToast(message, type="error") {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'error' ? '⚠️' : '✅'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

function clearAllWorkers() {
  if(workers.length === 0) return;
  if(confirm("¿Estás seguro de limpiar todos los trabajadores?")) {
    workers = [];
    renderWorkers();
    showToast("Trabajadores eliminados", "success");
  }
}

function clearReceipts() {
  document.getElementById('receipts-area').style.display = 'none';
  document.getElementById('receipts-list').innerHTML = '';
  receipts = [];
  showToast("Historial de recibos limpiado", "success");
}

function selectAllStates(e) {
  if(e) e.preventDefault();
  document.querySelectorAll('.state-checkbox').forEach(cb => cb.checked = true);
  calculateCSVStats();
}

function deselectAllStates(e) {
  if(e) e.preventDefault();
  document.querySelectorAll('.state-checkbox').forEach(cb => cb.checked = false);
  calculateCSVStats();
}

function addWorker(){
  workers.push({name:'',num_social:'',sueldo:'',comisiones:'',imss:''});
  renderWorkers();
}
function removeWorker(i){workers.splice(i,1);renderWorkers();}
function renderWorkers(){
  const el=document.getElementById('workers-list');
  if(!workers.length){el.innerHTML='<div class="empty">Sin trabajadores. Agrega uno abajo.</div>';return;}
  el.innerHTML=workers.map((w,i)=>`
    <div class="worker-block fade-in-up">
      <div class="worker-top">
        <span class="worker-num">Trabajador ${i+1}</span>
        <button class="btn-del" onclick="removeWorker(${i})">Eliminar</button>
      </div>
      <div class="wf wf-r1">
        <div class="field"><label>Nombre completo</label><input value="${w.name}" oninput="workers[${i}].name=this.value" placeholder=""/></div>
        <div class="field"><label>Sueldo $</label><input type="number" value="${w.sueldo}" oninput="workers[${i}].sueldo=parseFloat(this.value)||0" placeholder="0.00"/></div>
        <div class="field"><label>Comisiones $</label><input type="number" value="${w.comisiones}" oninput="workers[${i}].comisiones=parseFloat(this.value)||0" placeholder="0.00"/></div>
      </div>
      <div class="wf wf-r2">
        <div class="field"><label>N° Social / Empleado</label><input value="${w.num_social}" oninput="workers[${i}].num_social=this.value" placeholder="NSS"/></div>
        <div class="field"><label>IMSS $</label><input type="number" value="${w.imss}" oninput="workers[${i}].imss=parseFloat(this.value)||0" placeholder="0.00"/></div>
      </div>
    </div>
  `).join('');
}

const MESES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
function fDate(d){return `${d.getDate()} DE ${MESES[d.getMonth()]} DEL ${d.getFullYear()}`;}
function addDays(d,n){const r=new Date(d);r.setDate(r.getDate()+n);return r;}
function fmt(n){return '$'+Number(n).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});}

function makePDF(w,inicio,fin){
  const doc=new jsPDF({unit:'mm',format:'letter'});
  const W=215.9,H=279.4,ml=20,mr=20,pw=W-ml-mr;

  doc.setFillColor(245,245,245);
  doc.rect(0,0,W,42,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(16);doc.setTextColor(20,20,20);
  doc.text(document.getElementById('empresa').value.toUpperCase(),W/2,14,{align:'center'});
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(80,80,80);
  
  const patronStr = document.getElementById('patron').value;
  const rfcStr = document.getElementById('rfc') ? document.getElementById('rfc').value.trim() : '';
  const regimenStr = document.getElementById('regimen') ? document.getElementById('regimen').value.trim() : '';
  
  let pText = patronStr;
  if (rfcStr) pText += `   |   RFC: ${rfcStr}`;
  if (regimenStr) pText += `   |   Régimen: ${regimenStr}`;
  
  doc.text(pText,W/2,21,{align:'center'});
  const dirLines=doc.splitTextToSize(document.getElementById('direccion').value,pw);
  doc.text(dirLines,W/2,27,{align:'center'});
  doc.setDrawColor(180,180,180);doc.setLineWidth(0.3);doc.line(ml,44,W-mr,44);

  let y=53;
  doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(100,100,100);doc.text('NOMBRE',ml,y);
  doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(20,20,20);doc.text(w.name.toUpperCase(),ml+22,y);
  y+=7;
  doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(100,100,100);doc.text('PERIODO',ml,y);
  doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(20,20,20);
  doc.text(`${fDate(inicio)}  —  ${fDate(fin)}`,ml+22,y);
  if(w.num_social){y+=7;doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(100,100,100);doc.text('N° SOCIAL',ml,y);doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(20,20,20);doc.text(w.num_social,ml+22,y);}

  const tableTop=y+10;
  const cMid=W/2,cPercVal=cMid-6,cDedLabel=cMid+4,cDedVal=W-mr;
  doc.setFillColor(30,30,30);doc.rect(ml,tableTop-5,pw,8,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(255,255,255);
  doc.text('PERCEPCIONES',cMid/2+ml/2,tableTop,{align:'center'});
  doc.text('DEDUCCIONES',cMid+(W-mr-cMid)/2,tableTop,{align:'center'});

  const rh=8;
  const percRows=[['SUELDO',w.sueldo||0],['COMISIONES',w.comisiones||0],['SUBSIDIO AL EMP.',0]];
  const dedRows=[['IMSS',w.imss||0],['OTRAS DEDUCCIONES',0]];
  percRows.forEach(([lbl,val],i)=>{
    const ry=tableTop+8+i*rh;
    if(i%2===0){doc.setFillColor(250,250,250);doc.rect(ml,ry-5,pw/2-2,rh,'F');}
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(40,40,40);
    doc.text(lbl,ml+3,ry);doc.setTextColor(20,20,20);doc.text(fmt(val),cPercVal,ry,{align:'right'});
  });
  dedRows.forEach(([lbl,val],i)=>{
    const ry=tableTop+8+i*rh;
    if(i%2===0){doc.setFillColor(250,250,250);doc.rect(cMid+2,ry-5,pw/2-2,rh,'F');}
    doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(40,40,40);
    doc.text(lbl,cDedLabel+3,ry);doc.setTextColor(20,20,20);doc.text(fmt(val),cDedVal,ry,{align:'right'});
  });
  doc.setDrawColor(210,210,210);doc.setLineWidth(0.3);
  doc.line(cMid,tableTop-5,cMid,tableTop+8+3*rh);

  const totY=tableTop+8+3*rh+4;
  doc.setDrawColor(180,180,180);doc.setLineWidth(0.3);doc.line(ml,totY,W-mr,totY);
  doc.setFillColor(240,240,240);doc.rect(ml,totY,pw,9,'F');
  const tp=(w.sueldo||0)+(w.comisiones||0),td=w.imss||0;
  doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(30,30,30);
  doc.text('TOTAL PERCEPCIONES',ml+3,totY+6);doc.text(fmt(tp),cPercVal,totY+6,{align:'right'});
  doc.text('TOTAL DEDUCCIONES',cDedLabel+3,totY+6);doc.text(fmt(td),cDedVal,totY+6,{align:'right'});
  doc.setDrawColor(180,180,180);doc.setLineWidth(0.3);doc.line(ml,totY+9,W-mr,totY+9);

  const netoY=totY+20;
  doc.setFillColor(20,20,20);doc.roundedRect(ml,netoY-7,pw,12,2,2,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(255,255,255);
  doc.text('NETO PAGADO',ml+8,netoY);doc.text(fmt(tp-td),W-mr-8,netoY,{align:'right'});

  const firmaY=H-40,firmaW=70,firmaX=(W-firmaW)/2;
  doc.setDrawColor(100,100,100);doc.setLineWidth(0.4);doc.line(firmaX,firmaY,firmaX+firmaW,firmaY);
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(100,100,100);
  doc.text('FIRMA DE RECIBIDO',W/2,firmaY+6,{align:'center'});
  doc.setFontSize(7.5);doc.setTextColor(180,180,180);
  doc.text(`Generado el ${new Date().toLocaleDateString('es-MX')}`,W/2,H-10,{align:'center'});
  return doc;
}

function generate(){
  const fechaVal=document.getElementById('fecha_inicio').value;
  if(!fechaVal){showToast('Selecciona la fecha de inicio del primer periodo.', 'error');return;}
  if(!workers.length){showToast('Agrega al menos un trabajador.', 'error');return;}
  if(workers.some(w=>!w.name.trim())){showToast('Todos los trabajadores deben tener nombre.', 'error');return;}
  const ns=parseInt(document.getElementById('num_semanas').value)||1;
  const [y,m,d]=fechaVal.split('-').map(Number);
  const base=new Date(y,m-1,d);

  const btn = document.getElementById('btn-gen-nomina');
  const originalText = btn.textContent;
  btn.textContent = 'Procesando...';
  btn.classList.add('loading');

  setTimeout(() => {
    receipts=[];
    workers.forEach(w=>{
      for(let s=0;s<ns;s++){
        const ini=addDays(base,s*7),fin=addDays(ini,6);
        const doc=makePDF(w,ini,fin);
        const url=URL.createObjectURL(doc.output('blob'));
        const file=`${w.name.replace(/\s+/g,'_')}_semana${s+1}.pdf`;
        receipts.push({name:w.name,ini,fin,semana:s+1,url,file});
      }
    });
    const area=document.getElementById('receipts-area');
    area.style.display='block';
    document.getElementById('receipts-list').innerHTML=receipts.map((r,i)=>`
      <div class="receipt-row fade-in-up" style="animation-delay: ${Math.min(i*0.05, 0.5)}s">
        <div>
          <div class="r-name">${r.name}<span class="badge">Semana ${r.semana}</span></div>
          <div class="r-period">${fDate(r.ini)} — ${fDate(r.fin)}</div>
        </div>
        <button class="btn-dl" onclick="dl(${i})">Descargar PDF</button>
      </div>
    `).join('');

    btn.textContent = originalText;
    btn.classList.remove('loading');
    showToast('Recibos generados correctamente', 'success');
  }, 50);
}

function dl(i){const r=receipts[i];const a=document.createElement('a');a.href=r.url;a.download=r.file;a.click();}

const t=new Date();
document.getElementById('fecha_inicio').value=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
renderWorkers();

let parsedCSVData = [];

function handleCSV(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(event) {
    if (file.name.toLowerCase().endsWith('.csv')) {
      parseAndLoadCSV(event.target.result);
    } else {
      const data = new Uint8Array(event.target.result);
      const workbook = XLSX.read(data, {type: 'array'});
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      parseAndLoadCSV(csv);
    }
  };
  
  if (file.name.toLowerCase().endsWith('.csv')) {
    reader.readAsText(file);
  } else {
    reader.readAsArrayBuffer(file);
  }
}

function parseAndLoadCSV(text) {
  const lines = text.split('\n').filter(line => line.trim() !== '');
  if (lines.length < 2) return;

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  
  let cityCol = -1;
  let gasCol = -1;

  headers.forEach((h, i) => {
    if (cityCol === -1 && (h.includes('site state') || h.includes('state') || h.includes('city') || h.includes('ciudad'))) cityCol = i;
    if (gasCol === -1 && (h.includes('quantity') || h.includes('quality') || h.includes('gasolina') || h.includes('fuel'))) gasCol = i;
  });

  if (cityCol === -1 || gasCol === -1) {
    showToast("No se detectaron las columnas 'Site State' o 'Quantity' en el CSV.", "error");
    return;
  }

  parsedCSVData = [];
  const cities = new Set();

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(item => item.trim().replace(/^"|"$/g, ''));
    if (row.length > Math.max(cityCol, gasCol)) {
      const city = row[cityCol];
      const gas = parseFloat(row[gasCol].replace(/,/g, '')) || 0;
      if (city) {
        cities.add(city);
        parsedCSVData.push({ city, gas });
      }
    }
  }

  const container = document.getElementById('csv_city_container');
  container.innerHTML = '';
  Array.from(cities).sort().forEach((c) => {
    const label = document.createElement('label');
    label.className = 'state-label';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = c;
    cb.className = 'state-checkbox';
    cb.style.cursor = 'pointer';
    cb.onchange = calculateCSVStats;

    const span = document.createElement('span');
    span.textContent = c;

    label.appendChild(cb);
    label.appendChild(span);
    container.appendChild(label);
  });

  document.getElementById('csv-results-area').style.display = 'grid';
  document.getElementById('csv_results_body').innerHTML = '<tr><td colspan="2" style="text-align:center; color:var(--text-muted); padding:10px;">Selecciona uno o más estados</td></tr>';
  document.getElementById('btn-fuel-pdf').style.display = 'none';
}

function calculateCSVStats() {
  const checkboxes = document.querySelectorAll('.state-checkbox:checked');
  const selectedOptions = Array.from(checkboxes).map(cb => cb.value);
  
  const tbody = document.getElementById('csv_results_body');
  tbody.innerHTML = '';
  
  if (selectedOptions.length === 0) {
    tbody.innerHTML = '<tr><td colspan="2" style="text-align:center; color:var(--text-muted); padding:10px;">Selecciona uno o más estados</td></tr>';
    document.getElementById('btn-fuel-pdf').style.display = 'none';
    return;
  }

  let tableContent = '';
  
  selectedOptions.forEach(city => {
    let totalGas = 0;
    parsedCSVData.forEach(row => {
      if (row.city === city) {
        totalGas += row.gas;
      }
    });
    const exactGas = Math.round(totalGas * 10000) / 10000;
    const formattedGas = exactGas.toLocaleString('es-MX', {minimumFractionDigits:2, maximumFractionDigits:4});
    
    tableContent += `<tr>
      <td>${city}</td>
      <td style="text-align: right; color:#5b9bd5; font-weight:bold;">${formattedGas}</td>
    </tr>`;
  });
  
  tbody.innerHTML = tableContent;
  document.getElementById('btn-fuel-pdf').style.display = 'block';
}

function generateFuelPDF() {
  const checkboxes = document.querySelectorAll('.state-checkbox:checked');
  const selectedOptions = Array.from(checkboxes).map(cb => cb.value);
  if (selectedOptions.length === 0) {
    showToast("Selecciona al menos un estado.", "error");
    return;
  }

  const btn = document.getElementById('btn-fuel-pdf');
  const originalText = btn.textContent;
  btn.textContent = 'Generando...';
  btn.classList.add('loading');

  setTimeout(() => {
    const doc = new jsPDF({unit:'mm',format:'letter'});
    
    const bodyData = [];
    selectedOptions.forEach(city => {
      let totalGas = 0;
      parsedCSVData.forEach(row => {
        if (row.city === city) {
          totalGas += row.gas;
        }
      });
      const exactGas = Math.round(totalGas * 10000) / 10000;
      bodyData.push([city, exactGas]);
    });

    const formattedBodyData = bodyData.map(row => [row[0], row[1].toLocaleString('es-MX', {minimumFractionDigits:2, maximumFractionDigits:4})]);

    doc.autoTable({
      head: [['Site State', 'Total Quantity']],
      body: formattedBodyData,
      startY: 20,
      theme: 'grid',
      headStyles: { fillColor: [85, 87, 185], textColor: 255, halign: 'center' },
      columnStyles: {
        0: { halign: 'center' },
        1: { halign: 'center' }
      },
      styles: {
        font: 'helvetica',
        fontSize: 10,
        textColor: [40, 40, 40]
      }
    });

    const url = URL.createObjectURL(doc.output('blob'));
    const a = document.createElement('a');
    a.href = url;
    a.download = `Analisis_Combustible.pdf`;
    a.click();
    
    btn.textContent = originalText;
    btn.classList.remove('loading');
    showToast('PDF de Análisis generado correctamente', 'success');
  }, 50);
}

// --- Digitalizador de Imagen a PDF ---
let selectedImageFile = null;
let selectedImageDataUrl = null;
let selectedImageDimensions = { width: 0, height: 0 };
let activeCropperInstance = null;

function initImageToPDF() {
  const dropZone = document.getElementById('image-drop-zone');
  const fileInput = document.getElementById('image_file');
  const removeBtn = document.getElementById('btn-remove-image');
  const generateBtn = document.getElementById('btn-gen-image-pdf');
  const cropStartBtn = document.getElementById('btn-crop-start');
  const cropApplyBtn = document.getElementById('btn-crop-apply');
  const cropCancelBtn = document.getElementById('btn-crop-cancel');

  if (!dropZone || !fileInput) return;

  // Al hacer clic en la zona de arrastre se activa el explorador de archivos
  dropZone.addEventListener('click', () => fileInput.click());

  // Prevenir comportamientos por defecto para drag & drop
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.add('drop-zone--over');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropZone.classList.remove('drop-zone--over');
    }, false);
  });

  // Manejar soltar archivo
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length) {
      processImageFile(files[0]);
    }
  }, false);

  // Manejar selección por botón
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
      processImageFile(e.target.files[0]);
    }
  });

  // Eliminar imagen seleccionada
  removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearSelectedImage();
  });

  // Iniciar recorte de imagen
  cropStartBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startCropping();
  });

  // Aplicar recorte
  cropApplyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    applyCropping();
  });

  // Cancelar recorte
  cropCancelBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    cancelCropping();
  });

  // Generar PDF
  generateBtn.addEventListener('click', generateImagePDF);
}

function processImageFile(file) {
  const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
  if (!validTypes.includes(file.type)) {
    showToast("Por favor, sube un archivo de imagen válido (JPG, JPEG o PNG).", "error");
    return;
  }

  selectedImageFile = file;
  
  const reader = new FileReader();
  reader.onload = function(e) {
    selectedImageDataUrl = e.target.result;
    
    // Crear elemento imagen para obtener dimensiones reales
    const img = new Image();
    img.onload = function() {
      selectedImageDimensions = { width: img.width, height: img.height };
      
      // Actualizar interfaz
      document.getElementById('img-thumb').src = selectedImageDataUrl;
      document.getElementById('img-name').textContent = file.name;
      
      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 ? (sizeKB / 1024).toFixed(2) + " MB" : sizeKB + " KB";
      document.getElementById('img-details').textContent = `${sizeStr} | ${img.width} x ${img.height} px`;
      
      document.getElementById('image-preview-area').style.display = 'block';
      document.getElementById('pdf-options-area').style.display = 'grid';
      document.getElementById('btn-gen-image-pdf').style.display = 'block';
      
      // Si la interfaz de recorte estaba abierta, cerrarla
      document.getElementById('image-editor-area').style.display = 'none';
      if (activeCropperInstance) {
        activeCropperInstance.destroy();
        activeCropperInstance = null;
      }
      
      showToast("Imagen cargada con éxito", "success");
    };
    img.src = selectedImageDataUrl;
  };
  reader.readAsDataURL(file);
}

function clearSelectedImage() {
  selectedImageFile = null;
  selectedImageDataUrl = null;
  selectedImageDimensions = { width: 0, height: 0 };
  
  if (activeCropperInstance) {
    activeCropperInstance.destroy();
    activeCropperInstance = null;
  }
  
  document.getElementById('image_file').value = '';
  document.getElementById('image-preview-area').style.display = 'none';
  document.getElementById('image-editor-area').style.display = 'none';
  document.getElementById('pdf-options-area').style.display = 'none';
  document.getElementById('btn-gen-image-pdf').style.display = 'none';
  document.getElementById('img-thumb').src = '';
  
  showToast("Imagen eliminada", "success");
}

function startCropping() {
  if (!selectedImageDataUrl) return;

  document.getElementById('image-preview-area').style.display = 'none';
  document.getElementById('image-editor-area').style.display = 'block';

  const cropperImage = document.getElementById('cropper-image');
  cropperImage.src = selectedImageDataUrl;

  if (activeCropperInstance) {
    activeCropperInstance.destroy();
  }

  activeCropperInstance = new Cropper(cropperImage, {
    viewMode: 1,
    dragMode: 'move',
    autoCropArea: 0.9,
    responsive: true,
    restore: false,
    guides: true,
    center: true,
    highlight: false,
    cropBoxMovable: true,
    cropBoxResizable: true,
    toggleDragModeOnDblclick: false,
  });
}

function applyCropping() {
  if (!activeCropperInstance) return;

  const croppedCanvas = activeCropperInstance.getCroppedCanvas();
  if (!croppedCanvas) {
    showToast("No se pudo realizar el recorte.", "error");
    return;
  }

  const croppedDataUrl = croppedCanvas.toDataURL('image/jpeg');

  selectedImageDataUrl = croppedDataUrl;
  selectedImageDimensions = { width: croppedCanvas.width, height: croppedCanvas.height };

  document.getElementById('img-thumb').src = croppedDataUrl;

  const estimatedSize = Math.round((croppedDataUrl.length - 22) * 3 / 4);
  const sizeKB = Math.round(estimatedSize / 1024);
  const sizeStr = sizeKB > 1024 ? (sizeKB / 1024).toFixed(2) + " MB" : sizeKB + " KB";
  document.getElementById('img-details').textContent = `${sizeStr} | ${croppedCanvas.width} x ${croppedCanvas.height} px`;

  activeCropperInstance.destroy();
  activeCropperInstance = null;

  document.getElementById('image-editor-area').style.display = 'none';
  document.getElementById('image-preview-area').style.display = 'block';

  showToast("Recorte aplicado", "success");
}

function cancelCropping() {
  if (activeCropperInstance) {
    activeCropperInstance.destroy();
    activeCropperInstance = null;
  }

  document.getElementById('image-editor-area').style.display = 'none';
  document.getElementById('image-preview-area').style.display = 'block';
}

function getProcessedImageDataUrl(dataUrl, width, height, mode) {
  return new Promise((resolve) => {
    if (mode !== 'grayscale') {
      resolve(dataUrl);
      return;
    }
    
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.filter = 'grayscale(100%)';
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.95));
    };
    img.src = dataUrl;
  });
}

function generateImagePDF() {
  if (!selectedImageDataUrl) return;

  const btn = document.getElementById('btn-gen-image-pdf');
  const originalText = btn.textContent;
  btn.textContent = 'Digitalizando...';
  btn.classList.add('loading');

  setTimeout(async () => {
    try {
      const pageSizeVal = document.getElementById('pdf_page_size').value;
      const marginVal = document.getElementById('pdf_margin').value;
      const orientationVal = document.getElementById('pdf_orientation').value;
      const colorMode = document.getElementById('pdf_color_mode').value;
      
      const imgWidth = selectedImageDimensions.width;
      const imgHeight = selectedImageDimensions.height;
      
      // Aplicar filtro de color si es necesario (escala de grises)
      const finalImageDataUrl = await getProcessedImageDataUrl(selectedImageDataUrl, imgWidth, imgHeight, colorMode);
      
      let doc;
      
      // Determinar orientación final
      let isLandscape = imgWidth > imgHeight;
      if (orientationVal === 'portrait') isLandscape = false;
      if (orientationVal === 'landscape') isLandscape = true;
      const orientation = isLandscape ? 'l' : 'p';

      if (pageSizeVal === 'original') {
        const margin = marginVal === 'normal' ? 30 : 0; // puntos (pt)
        const pageW = imgWidth + margin * 2;
        const pageH = imgHeight + margin * 2;
        
        doc = new jsPDF({
          orientation: orientation,
          unit: 'pt',
          format: [pageW, pageH]
        });
        
        doc.addImage(finalImageDataUrl, 'JPEG', margin, margin, imgWidth, imgHeight);
      } else {
        const format = pageSizeVal; // letter, legal, a3, a4, a5
        
        doc = new jsPDF({
          orientation: orientation,
          unit: 'mm',
          format: format
        });
        
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        const margin = marginVal === 'normal' ? 15 : 0; // mm
        const printableWidth = pageWidth - margin * 2;
        const printableHeight = pageHeight - margin * 2;
        
        // Calcular escala proporcional para ajustar al área imprimible
        const widthRatio = printableWidth / imgWidth;
        const heightRatio = printableHeight / imgHeight;
        const ratio = Math.min(widthRatio, heightRatio);
        
        const finalW = imgWidth * ratio;
        const finalH = imgHeight * ratio;
        
        // Centrar imagen en el área útil
        const x = margin + (printableWidth - finalW) / 2;
        const y = margin + (printableHeight - finalH) / 2;
        
        doc.addImage(finalImageDataUrl, 'JPEG', x, y, finalW, finalH);
      }

      // Descargar archivo
      const url = URL.createObjectURL(doc.output('blob'));
      const a = document.createElement('a');
      a.href = url;
      const originalName = selectedImageFile.name;
      const baseName = originalName.substring(0, originalName.lastIndexOf('.')) || originalName;
      a.download = `${baseName}_digitalizado.pdf`;
      a.click();

      showToast('PDF generado correctamente', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error al generar el PDF.', 'error');
    } finally {
      btn.textContent = originalText;
      btn.classList.remove('loading');
    }
  }, 50);
}


// =============================================================
// MÓDULO: Reporte Anual de Gastos (Importación Automática Multihola)
// =============================================================

const EXPENSE_MONTHS = [
  "Enero","Febrero","Marzo","Abril","Mayo","Junio",
  "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"
];

let importedExpenses = []; // Datos procesados

function initExpenses() {
  const dropZone = document.getElementById('expense-drop-zone');
  const fileInput = document.getElementById('expense_file');
  if (!dropZone || !fileInput) return;

  dropZone.addEventListener('click', () => fileInput.click());

  ['dragenter', 'dragover'].forEach(ev =>
    dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.add('drop-zone--over'); }, false)
  );
  ['dragleave', 'drop'].forEach(ev =>
    dropZone.addEventListener(ev, e => { e.preventDefault(); dropZone.classList.remove('drop-zone--over'); }, false)
  );
  dropZone.addEventListener('drop', e => {
    const f = e.dataTransfer.files[0];
    if (f) handleExpenseUpload(f);
  }, false);
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) handleExpenseUpload(e.target.files[0]);
  });
}

function handleExpenseUpload(file) {
  const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
  if (!['.xlsx','.xls','.csv'].includes(ext)) {
    showToast("Solo se aceptan archivos .xlsx, .xls o .csv", "error");
    return;
  }

  const label = document.getElementById('expense-drop-label');
  if (label) label.innerHTML = `<span class="drop-zone-text-bold">📄 Procesando...</span>`;

  const reader = new FileReader();
  reader.onload = function(ev) {
    try {
      let wb;
      if (ext === '.csv') {
        wb = XLSX.read(ev.target.result, { type: 'string', raw: false });
      } else {
        wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array', cellDates: true });
      }

      importedExpenses = [];
      let totalSkipped = 0;

      // Iterar sobre todas las hojas
      wb.SheetNames.forEach(sheetName => {
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
        if (!rows.length) return;

        // Intentar detectar si el nombre de la hoja es un mes
        const sheetMonthIdx = parseMonthValue(sheetName);
        const parsedData = processAutomaticExpenseRows(rows, sheetMonthIdx, ws);
        
        importedExpenses.push(...parsedData.validRows);
        totalSkipped += parsedData.skipped;
      });

      if (!importedExpenses.length) {
        showToast("No se encontraron registros numéricos válidos en el archivo.", "error");
        if (label) label.innerHTML = `<span class="drop-zone-text-bold">Haz clic para buscar</span> o arrastra tu archivo aquí`;
        return;
      }

      buildDashboard(totalSkipped);
      showToast(`Análisis automático completado: ${importedExpenses.length} gastos detectados`, "success");
      if (label) label.innerHTML = `<span class="drop-zone-text-bold">📄 ${file.name}</span>`;
      
    } catch (err) {
      console.error(err);
      showToast("Error al leer el archivo. Verifica que no esté dañado.", "error");
      if (label) label.innerHTML = `<span class="drop-zone-text-bold">Haz clic para buscar</span> o arrastra tu archivo aquí`;
    }
  };

  if (ext === '.csv') reader.readAsText(file, 'utf-8');
  else reader.readAsArrayBuffer(file);
}

function processAutomaticExpenseRows(rows, sheetMonthIdx, ws) {
  if (!rows || !rows.length) return { validRows: [], skipped: 0 };
  
  const maxCols = Math.max(...rows.map(r => r.length));
  if (maxCols === 0) return { validRows: [], skipped: 0 };

  let colMonth = -1;
  let colCat = -1;
  let colDesc = -1;
  let colAmt = -1;

  const scores = Array(maxCols).fill(null).map(() => ({ num: 0, text: 0 }));
  
  // 1. Buscar palabras clave en las primeras 15 filas (por si hay encabezados)
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const val = String(row[c] || '').toLowerCase().trim();
      if (!val) continue;
      
      const isCat = ['categoria','categoría','category','tipo','rubro','clasificacion'].some(kw => val.includes(kw));
      if (isCat && colCat === -1) colCat = c;
      
      const isDesc = ['concepto','descripcion','descripción','detalle','motivo'].some(kw => val.includes(kw));
      if (isDesc && colDesc === -1) colDesc = c;
      
      const isAmt = ['monto','importe','cantidad','total','costo','precio','gasto'].some(kw => val === kw || val.startsWith(kw + ' '));
      if (isAmt && colAmt === -1) colAmt = c;
    }
  }

  // 2. Escanear datos para heurística si falta el monto
  for (let r = 0; r < Math.min(rows.length, 50); r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const val = row[c];
      if (val === null || val === undefined || val === '') continue;
      
      if (typeof val === 'number') {
        scores[c].num++;
      } else {
        const rawStr = String(val).trim();
        const cleanNum = rawStr.replace(/[$,\s]/g, '').replace(',', '.');
        if (rawStr && !isNaN(parseFloat(cleanNum))) {
          scores[c].num++;
        } else if (rawStr.length > 3) {
          scores[c].text++;
        }
      }
    }
  }

  if (colAmt === -1) {
    let bestNum = -1;
    for (let c = 0; c < maxCols; c++) {
      if (scores[c].num > bestNum && scores[c].num > 0) {
        bestNum = scores[c].num;
        colAmt = c;
      }
    }
  }

  if (colDesc === -1) {
    let bestText = -1;
    for (let c = 0; c < maxCols; c++) {
      if (c !== colCat && c !== colAmt && scores[c].text > bestText && scores[c].text > 0) {
        bestText = scores[c].text;
        colDesc = c;
      }
    }
  }

  const validRows = [];
  let skipped = 0;
  
  const range = (ws && ws['!ref']) ? XLSX.utils.decode_range(ws['!ref']) : { s: { r: 0, c: 0 } };

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (colAmt === -1 || colAmt >= row.length) {
      skipped++;
      continue;
    }
    
    // Ignorar si la celda tiene una fórmula de Excel (ej. =SUMA())
    let hasFormula = false;
    if (ws) {
      for (let c = 0; c < row.length; c++) {
        const cell = ws[XLSX.utils.encode_cell({ c: range.s.c + c, r: range.s.r + r })];
        if (cell && cell.f) {
          hasFormula = true;
          break;
        }
      }
    }
    if (hasFormula) {
      skipped++;
      continue;
    }

    // Ignorar filas de totales/resumen
    let isTotalRow = false;
    for (let c = 0; c < row.length; c++) {
      if (typeof row[c] === 'string') {
        // Busca las palabras total, totales, suma, sumatoria o subtotal en cualquier parte del texto
        if (/\b(total|totales|suma|sumatoria|subtotal)\b/i.test(row[c].trim())) {
          isTotalRow = true;
          break;
        }
      }
    }
    if (isTotalRow) {
       skipped++;
       continue;
    }

    let amount = 0;
    const cellVal = row[colAmt];
    if (typeof cellVal === 'number') {
      amount = cellVal;
    } else {
      const rawAmt = String(cellVal ?? '').replace(/[$,\s]/g, '');
      // Intentar manejar decimales correctamente asumiendo formatos comunes
      // Si tiene coma y no tiene punto, asumir que la coma es decimal.
      let cleanAmt = rawAmt;
      if (cleanAmt.includes(',') && !cleanAmt.includes('.')) {
        cleanAmt = cleanAmt.replace(',', '.');
      } else if (cleanAmt.includes(',') && cleanAmt.includes('.')) {
        // Remover el que aparezca primero (el separador de miles)
        if (cleanAmt.indexOf(',') < cleanAmt.indexOf('.')) {
          cleanAmt = cleanAmt.replace(/,/g, '');
        } else {
          cleanAmt = cleanAmt.replace(/\./g, '').replace(',', '.');
        }
      }
      amount = parseFloat(cleanAmt);
    }
    
    if (isNaN(amount) || amount === 0) { 
      skipped++; 
      continue; 
    }

    let monthIdx = sheetMonthIdx;
    if (monthIdx === null && colMonth !== -1 && colMonth < row.length) {
      monthIdx = parseMonthValue(row[colMonth]);
    }

    const category = (colCat !== -1 && colCat < row.length) ? (String(row[colCat] ?? '').trim() || 'Sin categoría') : 'Sin categoría';
    const concept  = (colDesc !== -1 && colDesc < row.length) ? String(row[colDesc] ?? '').trim() : '';

    // Si la fila termina sin tener ni Categoría ni Concepto, es casi seguro que es un
    // número suelto (como una fórmula de suma al final) o una hoja de resumen entera.
    if (category === 'Sin categoría' && concept === '') {
      skipped++;
      continue;
    }

    validRows.push({ monthIdx, category, concept, amount });
  }

  return { validRows, skipped };
}

function parseMonthValue(val) {
  if (val === null || val === undefined || val === '') return null;

  if (val instanceof Date) return isNaN(val) ? null : val.getMonth();

  const str = String(val).trim();

  if (/^\d{1,2}$/.test(str)) {
    const n = parseInt(str);
    if (n >= 1 && n <= 12) return n - 1;
  }

  const sl = str.toLowerCase();
  const nameMap = [
    ['enero','jan','january'],
    ['febrero','feb','february'],
    ['marzo','mar','march'],
    ['abril','apr','april'],
    ['mayo','may'],
    ['junio','jun','june'],
    ['julio','jul','july'],
    ['agosto','aug','august'],
    ['septiembre','sep','sept','september'],
    ['octubre','oct','october'],
    ['noviembre','nov','november'],
    ['diciembre','dic','dec','december']
  ];
  for (let i = 0; i < nameMap.length; i++) {
    if (nameMap[i].some(n => sl === n || sl.startsWith(n + ' ') || sl.startsWith(n + '-'))) return i;
  }

  const iso = str.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);
  if (iso) return parseInt(iso[2]) - 1;

  const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (dmy) {
    const a = parseInt(dmy[1]), b = parseInt(dmy[2]);
    if (a > 12 && b <= 12) return b - 1;
    if (b > 12 && a <= 12) return a - 1;
    return b - 1;
  }

  const num = parseFloat(str);
  if (!isNaN(num) && num > 1000) {
    try {
      const d = XLSX.SSF.parse_date_code(num);
      if (d) return d.m - 1;
    } catch(_) {}
  }

  return null;
}

function buildDashboard(skipped) {
  const total = importedExpenses.reduce((s, e) => s + e.amount, 0);

  // KPIs
  document.getElementById('kpi-total-records').textContent =
    importedExpenses.length + (skipped > 0 ? ` (+${skipped} sin monto)` : '');
  document.getElementById('kpi-total-amount').textContent =
    '$' + total.toLocaleString('es-MX', { minimumFractionDigits:2, maximumFractionDigits:2 });

  // Mayor categoría
  const catTotals = {};
  importedExpenses.forEach(e => { 
    if (e.category !== 'Sin categoría') {
      catTotals[e.category] = (catTotals[e.category]||0) + e.amount; 
    }
  });
  const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
  document.getElementById('kpi-top-category').textContent = topCat ? topCat[0] : '—';

  // Mes con más gasto
  const monthTotals = Array(12).fill(0);
  importedExpenses.forEach(e => { if (e.monthIdx !== null && e.monthIdx >=0 && e.monthIdx <=11) monthTotals[e.monthIdx] += e.amount; });
  const maxMonthVal = Math.max(...monthTotals);
  const topMonthIdx = maxMonthVal > 0 ? monthTotals.indexOf(maxMonthVal) : -1;
  document.getElementById('kpi-top-month').textContent = topMonthIdx >= 0 ? EXPENSE_MONTHS[topMonthIdx] : '—';

  // Tabla pivotada
  const allCats = [...new Set(importedExpenses.map(e => e.category))].sort();
  const thead = document.getElementById('expense-summary-head');
  const tbody = document.getElementById('expense-summary-body');

  thead.innerHTML = `<tr>
    <th>Mes</th>
    ${allCats.map(c => `<th style="text-align:right;white-space:nowrap;">${c}</th>`).join('')}
    <th style="text-align:right;color:#4ed99c">Total</th>
  </tr>`;

  const bodyRows = [];
  EXPENSE_MONTHS.forEach((mName, mIdx) => {
    const mRows = importedExpenses.filter(e => e.monthIdx === mIdx);
    if (!mRows.length) return;
    const sums = {};
    allCats.forEach(c => sums[c] = 0);
    mRows.forEach(e => { sums[e.category] = (sums[e.category]||0) + e.amount; });
    const rowTot = Object.values(sums).reduce((s,v) => s+v, 0);
    bodyRows.push(`<tr>
      <td>${mName}</td>
      ${allCats.map(c => `<td style="text-align:right">${sums[c] > 0 ? '$'+sums[c].toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2}) : ''}</td>`).join('')}
      <td style="text-align:right;font-weight:600;color:#4ed99c">$${rowTot.toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
    </tr>`);
  });

  const noMonthRows = importedExpenses.filter(e => e.monthIdx === null);
  if (noMonthRows.length) {
    const sums = {};
    allCats.forEach(c => sums[c] = 0);
    noMonthRows.forEach(e => { sums[e.category] = (sums[e.category]||0) + e.amount; });
    const rowTot = Object.values(sums).reduce((s,v) => s+v, 0);
    bodyRows.push(`<tr style="color:var(--text-muted)">
      <td>Sin fecha</td>
      ${allCats.map(c => `<td style="text-align:right">${sums[c] > 0 ? '$'+sums[c].toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2}) : ''}</td>`).join('')}
      <td style="text-align:right;font-weight:600">$${rowTot.toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
    </tr>`);
  }

  const catGrand = {};
  allCats.forEach(c => catGrand[c] = importedExpenses.filter(e => e.category === c).reduce((s,e) => s+e.amount,0));
  bodyRows.push(`<tr style="background:var(--bg-field);font-weight:700">
    <td>Total General</td>
    ${allCats.map(c => `<td style="text-align:right">$${(catGrand[c]||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>`).join('')}
    <td style="text-align:right;color:#4ed99c">$${total.toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
  </tr>`);

  tbody.innerHTML = bodyRows.join('');
  document.getElementById('expense-analysis-dashboard').style.display = 'block';
}

function clearExpenseAnalysis() {
  importedExpenses = [];
  document.getElementById('expense_file').value = '';
  const label = document.getElementById('expense-drop-label');
  if (label) label.innerHTML = '<span class="drop-zone-text-bold">Haz clic para buscar</span> o arrastra tu archivo aquí';
  document.getElementById('expense-analysis-dashboard').style.display = 'none';
  const head = document.getElementById('expense-summary-head');
  const body = document.getElementById('expense-summary-body');
  if(head) head.innerHTML = '';
  if(body) body.innerHTML = '';
  showToast("Datos limpiados", "success");
}

function exportExpensesToExcel() {
  if (!importedExpenses.length) {
    showToast("No hay datos procesados para exportar.", "error");
    return;
  }

  const btn = document.querySelector('[onclick="exportExpensesToExcel()"]');
  const origText = btn ? btn.textContent : '';
  if (btn) { btn.textContent = 'Generando…'; btn.disabled = true; }

  setTimeout(() => {
    try {
      const allCats = [...new Set(importedExpenses.map(e => e.category))].sort();
      const total   = importedExpenses.reduce((s,e) => s+e.amount, 0);

      const summaryData = [];
      EXPENSE_MONTHS.forEach((mName, mIdx) => {
        const mRows = importedExpenses.filter(e => e.monthIdx === mIdx);
        if (!mRows.length) return;
        const row = { Mes: mName };
        let rowTot = 0;
        allCats.forEach(c => {
          const s = mRows.filter(e => e.category === c).reduce((a,e) => a+e.amount, 0);
          row[c] = s; rowTot += s;
        });
        row['Total'] = rowTot;
        summaryData.push(row);
      });

      const noMonth = importedExpenses.filter(e => e.monthIdx === null);
      if (noMonth.length) {
        const row = { Mes: 'Sin fecha' };
        let rowTot = 0;
        allCats.forEach(c => {
          const s = noMonth.filter(e => e.category === c).reduce((a,e) => a+e.amount, 0);
          row[c] = s; rowTot += s;
        });
        row['Total'] = rowTot;
        summaryData.push(row);
      }

      const totRow = { Mes: 'TOTAL GENERAL' };
      allCats.forEach(c => { totRow[c] = importedExpenses.filter(e => e.category===c).reduce((a,e)=>a+e.amount,0); });
      totRow['Total'] = total;
      summaryData.push(totRow);

      const wsSummary = XLSX.utils.json_to_sheet(summaryData);

      // Función auxiliar para aplicar estilos a la hoja usando xlsx-js-style
      const styleSheet = (ws) => {
        if (!ws || !ws['!ref']) return;
        const range = XLSX.utils.decode_range(ws['!ref']);
        
        const headerStyle = {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { patternType: "solid", fgColor: { rgb: "153A24" } }, // Verde corporativo
          alignment: { horizontal: "center", vertical: "center" }
        };
        const totalStyle = {
          font: { bold: true, color: { rgb: "000000" } },
          fill: { patternType: "solid", fgColor: { rgb: "E8E8E8" } } // Gris claro
        };

        for(let R = range.s.r; R <= range.e.r; ++R) {
          const firstCell = ws[XLSX.utils.encode_cell({c: range.s.c, r: R})];
          const isTotalRow = firstCell && typeof firstCell.v === 'string' && firstCell.v.includes('TOTAL');

          for(let C = range.s.c; C <= range.e.c; ++C) {
            const addr = XLSX.utils.encode_cell({c: C, r: R});
            if(!ws[addr]) continue;

            if (R === range.s.r) {
              ws[addr].s = headerStyle;
            } else {
              ws[addr].s = isTotalRow ? totalStyle : { alignment: { vertical: "center" } };
              if (typeof ws[addr].v === 'number') {
                ws[addr].z = '"$"#,##0.00';
              }
            }
          }
        }
        
        const colWidths = [];
        for(let C = range.s.c; C <= range.e.c; ++C) colWidths.push({ wch: 20 });
        ws['!cols'] = colWidths;
      };

      styleSheet(wsSummary);

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen Anual');

      const year = new Date().getFullYear();
      XLSX.writeFile(wb, `Reporte_Gastos_${year}.xlsx`);
      showToast("Reporte Excel generado con éxito ✔", "success");
    } catch (err) {
      console.error(err);
      showToast("Error al generar el reporte.", "error");
    } finally {
      if (btn) { btn.textContent = origText; btn.disabled = false; }
    }
  }, 40);
}

function exportExpensesToPDF() {
  if (!importedExpenses.length) {
    showToast("No hay datos procesados para exportar.", "error");
    return;
  }

  const btn = document.querySelector('[onclick="exportExpensesToPDF()"]');
  const origText = btn ? btn.textContent : '';
  if (btn) { btn.textContent = 'Generando PDF…'; btn.disabled = true; }

  setTimeout(() => {
    try {
      const { jsPDF } = window.jspdf;
      // Usar formato horizontal (landscape)
      const doc = new jsPDF('l', 'pt', 'letter'); 
      const pageWidth = doc.internal.pageSize.getWidth();
      
      const year = new Date().getFullYear();
      const total = importedExpenses.reduce((s, e) => s + e.amount, 0);

      // Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(21, 58, 36); 
      doc.text(`Reporte Anual de Gastos ${year}`, 40, 50);

      // Subtitle / Date
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generado el: ${new Date().toLocaleDateString('es-MX')}`, 40, 65);

      // KPI Boxes (Centered for landscape: total width 792)
      doc.setDrawColor(200, 200, 200);
      doc.setFillColor(245, 245, 245);
      const boxW = 135;
      const space = 9;
      
      const kpiX = [
        40, 
        40 + boxW + space, 
        40 + (boxW*2) + (space*2), 
        40 + (boxW*3) + (space*3), 
        40 + (boxW*4) + (space*4)
      ];

      kpiX.forEach(x => {
        doc.roundedRect(x, 80, boxW, 50, 3, 3, 'FD');
      });

      // KPI 1: Gasto Total
      doc.setFontSize(8);
      doc.text("GASTO TOTAL", kpiX[0] + (boxW/2), 95, { align: 'center' });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(29, 111, 66);
      doc.text(`$${total.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, kpiX[0] + (boxW/2), 115, { align: 'center' });

      // KPI 2: Mayor Categoría
      const catTotals = {};
      importedExpenses.forEach(e => { 
        if (e.category !== 'Sin categoría') {
          catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; 
        }
      });
      const topCat = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("MAYOR CATEGORÍA", kpiX[1] + (boxW/2), 95, { align: 'center' });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(20, 20, 20);
      doc.text(topCat ? topCat[0].substring(0, 18) : '—', kpiX[1] + (boxW/2), 115, { align: 'center' });

      // Preparar meses
      const monthTotals = Array(12).fill(0);
      importedExpenses.forEach(e => { if (e.monthIdx !== null && e.monthIdx >= 0 && e.monthIdx <= 11) monthTotals[e.monthIdx] += e.amount; });
      const activeMonths = monthTotals.filter(m => m > 0);

      // KPI 3: Mes con más Gasto
      const maxMonthVal = Math.max(...monthTotals);
      const topMonthIdx = maxMonthVal > 0 ? monthTotals.indexOf(maxMonthVal) : -1;
      const topMonthName = topMonthIdx >= 0 ? EXPENSE_MONTHS[topMonthIdx] : '—';

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("MES CON MÁS GASTO", kpiX[2] + (boxW/2), 95, { align: 'center' });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(20, 20, 20);
      doc.text(topMonthName, kpiX[2] + (boxW/2), 115, { align: 'center' });

      // KPI 4: Mes con menos Gasto
      const minMonthVal = activeMonths.length > 0 ? Math.min(...activeMonths) : 0;
      const minMonthIdx = activeMonths.length > 0 ? monthTotals.indexOf(minMonthVal) : -1;
      const minMonthName = minMonthIdx >= 0 ? EXPENSE_MONTHS[minMonthIdx] : '—';

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("MES CON MENOS GASTO", kpiX[3] + (boxW/2), 95, { align: 'center' });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(20, 20, 20);
      doc.text(minMonthName, kpiX[3] + (boxW/2), 115, { align: 'center' });

      // KPI 5: Promedio Mensual
      const avgMonthly = activeMonths.length > 0 ? (total / activeMonths.length) : 0;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("PROMEDIO MENSUAL", kpiX[4] + (boxW/2), 95, { align: 'center' });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(20, 20, 20);
      doc.text(`$${avgMonthly.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, kpiX[4] + (boxW/2), 115, { align: 'center' });

      let currentY = 160;

      // --- SECTION 1: Resumen Anual por Categoría ---
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(21, 58, 36);
      doc.text("Desglose por Categoría", 40, currentY);
      currentY += 15;

      const catBody = Object.entries(catTotals)
        .sort((a, b) => b[1] - a[1]) // Mayor a menor
        .map(([cat, amt]) => [
          cat,
          `$${amt.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          ((amt / total) * 100).toFixed(1) + '%'
        ]);
        
      // Agregar 'Sin categoría' al final si existe
      const sinCatTotal = importedExpenses.filter(e => e.category === 'Sin categoría').reduce((s,e) => s+e.amount, 0);
      if (sinCatTotal > 0) {
        catBody.push([
          'Sin categoría', 
          `$${sinCatTotal.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 
          ((sinCatTotal / total) * 100).toFixed(1) + '%'
        ]);
      }

      doc.autoTable({
        startY: currentY,
        head: [['Categoría', 'Total Gastado', '% del Total']],
        body: catBody,
        theme: 'grid',
        headStyles: { fillColor: [29, 111, 66], textColor: [255, 255, 255], fontStyle: 'bold' },
        bodyStyles: { textColor: [50, 50, 50] },
        columnStyles: { 
          1: { halign: 'right' },
          2: { halign: 'right' }
        },
        margin: { left: 40, right: 40 },
        styles: { fontSize: 10, cellPadding: 5 }
      });

      currentY = doc.lastAutoTable.finalY + 30;

      // --- SECTION 2: Resumen Mensual (Pivot) ---
      if (currentY > 400) {
        doc.addPage();
        currentY = 50;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(21, 58, 36);
      doc.text("Resumen Mensual", 40, currentY);
      currentY += 15;

      // Ordenar las categorías de mayor a menor (igual que en la primera tabla)
      const allCats = [...new Set(importedExpenses.map(e => e.category))]
        .sort((a, b) => (catTotals[b] || 0) - (catTotals[a] || 0));
      
      // Pivot transpuesto: Categorías como filas, Meses como columnas
      const headRow = ['Categoría', ...EXPENSE_MONTHS.map(m => m.substring(0,3))];
      const bodyRows = [];

      allCats.forEach(c => {
        const rowData = [c];
        EXPENSE_MONTHS.forEach((mName, mIdx) => {
          const s = importedExpenses.filter(e => e.monthIdx === mIdx && e.category === c).reduce((a,e) => a+e.amount, 0);
          rowData.push(s > 0 ? `$${s.toLocaleString('es-MX', {minimumFractionDigits: 0, maximumFractionDigits: 0})}` : '-');
        });
        bodyRows.push(rowData);
      });

      // Fila de Total Mensual
      const totRow = ['TOTAL MES'];
      EXPENSE_MONTHS.forEach((mName, mIdx) => {
        const mTot = importedExpenses.filter(e => e.monthIdx === mIdx).reduce((a,e) => a+e.amount, 0);
        totRow.push(`$${mTot.toLocaleString('es-MX', {minimumFractionDigits: 0, maximumFractionDigits: 0})}`);
      });
      
      bodyRows.push(totRow);

      doc.autoTable({
        startY: currentY,
        head: [headRow],
        body: bodyRows,
        theme: 'striped',
        headStyles: { fillColor: [21, 58, 36], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
        bodyStyles: { textColor: [50, 50, 50] },
        willDrawCell: function (data) {
          if (data.row.index === bodyRows.length - 1) {
            doc.setFont("helvetica", "bold");
            doc.setFillColor(245, 245, 245);
          }
          if (data.column.index > 0) {
            data.cell.styles.halign = 'right';
          }
        },
        margin: { left: 40, right: 40 },
        styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' }
      });

      doc.save(`Reporte_Gastos_PDF_${year}.pdf`);
      showToast("Reporte PDF generado con éxito ✔", "success");

    } catch (err) {
      console.error(err);
      showToast("Error al generar el PDF.", "error");
    } finally {
      if (btn) { btn.textContent = origText; btn.disabled = false; }
    }
  }, 40);
}

// ── INIT ──────────────────────────────────────────────────────
initImageToPDF();
initExpenses();
