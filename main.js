document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const uploadTrigger = document.getElementById('uploadTrigger');
    const uploadModal = document.getElementById('uploadModal');
    const closeModals = document.querySelectorAll('.close-modal');
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileNameDisplay = document.getElementById('fileName');
    const processFileBtn = document.getElementById('processFile');
    const emptyState = document.getElementById('emptyState');
    const dataView = document.getElementById('dataView');
    const downloadAllBtn = document.getElementById('downloadAll');
    const loadSystemBtn = document.getElementById('loadSystemExcel');
    const previewModal = document.getElementById('previewModal');
    const previewContent = document.getElementById('previewContent');
    const printPreviewBtn = document.getElementById('printPreview');
    const adminSearch = document.getElementById('adminSearch');
    const addProductBtn = document.getElementById('addProduct');
    const productModal = document.getElementById('productModal');
    const productForm = document.getElementById('productForm');
    const imagePreview = document.getElementById('imagePreview');
    const prodImageInput = document.getElementById('prod_image');
    const clearDataBtn = document.getElementById('clearData');

    let currentData = [];
    let renderedData = [];

    // System Excel Loading
    loadSystemBtn.addEventListener('click', async () => {
        loadSystemBtn.disabled = true;
        const originalText = loadSystemBtn.innerHTML;
        loadSystemBtn.innerHTML = '⌛ Cargando...';

        try {
            const response = await fetch('api_read_excel.php');
            if (!response.ok) throw new Error('Error al cargar archivo del sistema');

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            currentData = data;
            renderTable(data);

            emptyState.classList.add('hidden');
            dataView.classList.remove('hidden');
            console.log('System Data Loaded:', data);

            // Optional: Ask to persist if JSON is empty or user wants to sync
            if (confirm('¿Deseas guardar estos productos importados en el mantenedor permanente?')) {
                persistimportedData(data);
            }
        } catch (error) {
            console.error(error);
            alert('Error: ' + error.message);
        } finally {
            loadSystemBtn.disabled = false;
            loadSystemBtn.innerHTML = originalText;
        }
    });

    async function persistimportedData(data) {
        for (const item of data) {
            const formData = new FormData();
            formData.append('Producto', item.Producto);
            formData.append('Nombre', item.Nombre);
            formData.append('Categoría', item['Categoría'] || 'General');

            await fetch('products_api.php', {
                method: 'POST',
                body: formData
            });
        }
        alert('Productos guardados en el sistema permanentemente.');
        loadFromSystem();
    }

    let logoBase64 = '';

    // Load Logo on start
    async function loadLogo() {
        try {
            const response = await fetch('logo_base64.txt');
            if (response.ok) {
                logoBase64 = await response.text();
                console.log('Logo loaded successfully');
            }
        } catch (error) {
            console.warn('Could not load logo_base64.txt, using text instead.');
        }
    }
    loadLogo();

    // Modal Logic
    uploadTrigger.addEventListener('click', () => {
        uploadModal.classList.add('active');
    });

    closeModals.forEach(btn => {
        btn.addEventListener('click', () => {
            uploadModal.classList.remove('active');
            productModal.classList.remove('active');
            previewModal.classList.remove('active');
            resetUpload();
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target === uploadModal || e.target === productModal || e.target === previewModal) {
            uploadModal.classList.remove('active');
            productModal.classList.remove('active');
            previewModal.classList.remove('active');
            resetUpload();
        }
    });

    const materialTypeSelect = document.getElementById('prod_material_type');
    materialTypeSelect.addEventListener('change', () => {
        updateFormLabels(materialTypeSelect.value);
    });

    function updateFormLabels(type) {
        const s2Title = document.getElementById('sec2_title');
        const s3Title = document.getElementById('sec3_title');
        const lHdP = document.getElementById('label_hd_p');
        const lHdF = document.getElementById('label_hd_f');
        const lHdD = document.getElementById('label_hd_d');
        const lLldP = document.getElementById('label_lld_p');
        const lLldF = document.getElementById('label_lld_f');
        const lLldD = document.getElementById('label_lld_d');

        if (type === 'papel') {
            s2Title.textContent = '2. Propiedades de Celulosa / Fibra';
            lHdP.textContent = 'Gramaje (g/m²)';
            lHdF.textContent = 'Blancura (%)';
            lHdD.textContent = 'Opacidad (%)';
            s3Title.textContent = '3. Especificaciones de Superficie';
            lLldP.textContent = 'Calibre (Micras)';
            lLldF.textContent = 'Lisura (Gurley)';
            lLldD.textContent = 'Humedad (%)';
        } else {
            s2Title.textContent = '2. Especificaciones Productivas (HD)';
            lHdP.textContent = 'Alta Densidad (%)';
            lHdF.textContent = 'Indice Fluidez';
            lHdD.textContent = 'Densidad (g/cm3)';
            s3Title.textContent = '3. Especificaciones Productivas (LLD)';
            lLldP.textContent = 'Lineal Baja Densidad (%)';
            lLldF.textContent = 'Indice Fluidez';
            lLldD.textContent = 'Densidad (g/cm3)';
        }
    }

    closeModals.forEach(btn => {
        btn.addEventListener('click', () => {
            uploadModal.classList.remove('active');
            productModal.classList.remove('active');
        });
    });

    // Maintainer Logic
    addProductBtn.addEventListener('click', () => {
        document.getElementById('modalTitle').textContent = 'Nuevo Producto';
        productForm.reset();
        imagePreview.innerHTML = '';
        document.getElementById('existing_image').value = '';
        document.getElementById('prod_code').readOnly = false;
        document.getElementById('prod_code').style.opacity = '1';

        // Reset labels to default
        materialTypeSelect.value = 'plastico';
        updateFormLabels('plastico');

        productModal.classList.add('active');
    });

    prodImageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (re) => {
                imagePreview.innerHTML = `<img src="${re.target.result}">`;
            };
            reader.readAsDataURL(file);
        }
    });

    productForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(productForm);

        try {
            const response = await fetch('products_api.php', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            if (result.success) {
                alert('Producto guardado correctamente');
                productModal.classList.remove('active');
                loadFromSystem(); // Refresh view
            } else {
                alert('Error: ' + result.error);
            }
        } catch (error) {
            console.error(error);
            alert('Error al guardar el producto');
        }
    });

    async function loadFromSystem() {
        try {
            const response = await fetch('products_api.php');
            const data = await response.json();
            if (data.length > 0) {
                currentData = data;
                renderTable(data);
                emptyState.classList.add('hidden');
                dataView.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Error auto-loading products:', error);
        }
    }
    loadFromSystem(); // Auto-load on start

    // File Upload Logic
    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileSelect(files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    function handleFileSelect(file) {
        if (!file.name.match(/\.(xlsx|xls)$/)) {
            alert('Por favor selecciona un archivo Excel (.xlsx o .xls)');
            return;
        }
        fileInput.file = file; // Direct assignment for processing
        fileNameDisplay.textContent = `Archivo seleccionado: ${file.name}`;
        processFileBtn.disabled = false;
    }

    function resetUpload() {
        fileInput.value = '';
        fileNameDisplay.textContent = '';
        processFileBtn.disabled = true;
    }

    // Excel Processing
    processFileBtn.addEventListener('click', () => {
        const file = fileInput.files[0] || fileInput.file;
        const reader = new FileReader();

        reader.onload = (e) => {
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet);

            if (jsonData.length === 0) {
                alert('El archivo Excel parece estar vacío.');
                return;
            }

            console.log('Imported Data:', jsonData);

            // Auto-save to server for persistence
            fetch('products_api.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(jsonData)
            })
                .then(resp => resp.json())
                .then(result => {
                    if (result.success) {
                        console.log(`Saved ${result.count} products to system.`);
                        loadFromSystem(); // Real load from server to sync
                    }
                })
                .catch(err => console.error('Bulk save error:', err));

            uploadModal.classList.remove('active');
            emptyState.classList.add('hidden');
            dataView.classList.remove('hidden');
            resetUpload();
        };

        reader.readAsArrayBuffer(file);
    });

    // Admin Search Logic
    adminSearch.addEventListener('input', () => {
        const term = adminSearch.value.toLowerCase();
        const filtered = currentData.filter(item => {
            const code = (item.Producto || item['Código Interno'] || '').toString().toLowerCase();
            const name = (item.Nombre || item.GLOSA || '').toString().toLowerCase();
            const cat = (item['Categoría'] || item['Familia'] || '').toString().toLowerCase();
            return code.includes(term) || name.includes(term) || cat.includes(term);
        });
        renderTable(filtered, false);
    });

    function updateStats(data) {
        const statsView = document.getElementById('statsView');
        if (data.length > 0) statsView.classList.remove('hidden');

        const total = data.length;
        const complete = data.filter(p => p.material_fabricacion || p.espesor || p.hd_porcentaje).length;
        const incomplete = total - complete;

        document.getElementById('statTotal').textContent = total;
        document.getElementById('statComplete').textContent = complete;
        document.getElementById('statIncomplete').textContent = incomplete;
    }

    function renderTable(data, updateGlobal = true) {
        // ALWAYS update renderedData to match what is being rendered
        renderedData = data;

        if (updateGlobal) {
            updateStats(data);
        }

        productBody.innerHTML = '';
        data.forEach((item, index) => {
            const tr = document.createElement('tr');

            // ... field mapping logic ...
            const keys = Object.keys(item);
            let code = (item['Producto'] || item['Código'] || item['Código Interno'] || item[keys[0]] || 'N/A').toString().replace(/['"]+/g, '').trim();
            let name = (item['Nombre'] || item['Descripción'] || item['GLOSA'] || item[keys[1]] || 'Sin descripción').toString().trim();
            let category = (item['Categoría'] || item['Familia'] || 'General').toString().trim();

            const isComplete = item.material_fabricacion || item.espesor || item.hd_porcentaje;

            tr.innerHTML = `
                <td><strong>${code}</strong></td>
                <td>${name}</td>
                <td><span class="badge">${category}</span></td>
                <td>
                    ${isComplete
                    ? '<span class="status-dot"></span> <span style="color: #059669; font-weight: 600;">Completo</span>'
                    : '<span class="status-dot" style="background: #f59e0b; box-shadow: 0 0 10px #f59e0b;"></span> <span style="color: #d97706;">Pendiente</span>'}
                </td>
                <td style="display: flex; gap: 8px; align-items: center;">
                    <button class="btn btn-primary btn-sm preview-item" data-index="${index}">
                        👁️ Ver
                    </button>
                    <button class="btn btn-secondary btn-sm generate-item-pdf" data-index="${index}">
                        📄 PDF
                    </button>
                    <button class="btn btn-secondary btn-sm edit-item" data-index="${index}">
                        ✏️ Datos
                    </button>
                </td>
            `;
            productBody.appendChild(tr);
        });

        // Add Preview listeners
        document.querySelectorAll('.preview-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = e.target.closest('button').getAttribute('data-index');
                if (renderedData[index]) openPreview(renderedData[index]);
            });
        });

        // Add PDF listeners
        document.querySelectorAll('.generate-item-pdf').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = e.target.closest('button').getAttribute('data-index');
                if (renderedData[index]) generatePDF(renderedData[index]);
            });
        });

        // Add Edit listeners
        document.querySelectorAll('.edit-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = e.target.closest('button').getAttribute('data-index');
                if (renderedData[index]) openEditModal(renderedData[index]);
            });
        });
    }

    function openEditModal(data) {
        document.getElementById('modalTitle').textContent = 'Ficha Técnica: ' + (data.Producto || data['Código Interno']);
        productForm.reset();

        // Fill form fields dynamically
        const inputs = productForm.querySelectorAll('input, textarea');
        inputs.forEach(input => {
            if (input.type !== 'file' && data[input.name] !== undefined) {
                input.value = data[input.name];
            }
        });

        // Ensure key fields are set
        document.getElementById('prod_code').value = data.Producto || data['Código Interno'] || '';
        document.getElementById('prod_name').value = data.Nombre || data['GLOSA'] || '';
        document.getElementById('existing_image').value = data.image || '';

        imagePreview.innerHTML = data.image ? `<img src="${data.image}" style="max-width: 100%; border-radius: 8px;">` : '';
        document.getElementById('prod_code').readOnly = true;
        document.getElementById('prod_code').style.opacity = '0.7';

        // Update labels based on saved type
        const type = data.material_type || 'plastico';
        materialTypeSelect.value = type;
        updateFormLabels(type);

        productModal.classList.add('active');
    }

    clearDataBtn.addEventListener('click', async () => {
        if (confirm('¿Estás seguro de que deseas limpiar los datos del sistema? Se borrarán todas las fichas guardadas.')) {
            try {
                await fetch('products_api.php', { method: 'DELETE' });
                currentData = [];
                renderTable([]);
                dataView.classList.add('hidden');
                statsView.classList.add('hidden');
                emptyState.classList.remove('hidden');
            } catch (err) {
                console.error('Error clearing data:', err);
            }
        }
    });

    // PDF Generation
    async function generatePDF(data) {
        const element = createPDFElement(data);

        const keys = Object.keys(data);
        let code = data['Producto'] || data['Código'] || data[keys[0]] || 'Producto';
        let name = data['Nombre'] || data['GLOSA'] || '';

        let filename = name ? name : code;
        if (typeof filename === 'string') {
            filename = filename.replace(/[/\\?%*:|"<>]+/g, '-').trim();
        }

        const opt = {
            margin: 0, // No margins on PDF because our element has 10mm internal padding
            filename: `Ficha_Tecnica_${filename}.pdf`,
            image: { type: 'jpeg', quality: 1.0 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        try {
            await html2pdf().set(opt).from(element).save();
        } catch (error) {
            console.error('PDF Conversion Error:', error);
            alert('Error al generar el PDF.');
        }
    }

    downloadAllBtn.addEventListener('click', async () => {
        if (currentData.length === 0) return;

        downloadAllBtn.disabled = true;
        const originalText = downloadAllBtn.textContent;
        downloadAllBtn.textContent = 'Generando...';

        for (const item of currentData) {
            await generatePDF(item);
            // Small delay to prevent browser locking
            await new Promise(r => setTimeout(r, 600));
        }

        downloadAllBtn.disabled = false;
        downloadAllBtn.textContent = originalText;
    });

    function createPDFElement(data) {
        const div = document.createElement('div');
        div.style.padding = '10mm'; // Standard paper margin
        div.style.background = 'white';
        div.style.fontFamily = 'Arial, sans-serif';
        div.style.width = '210mm';
        div.style.minHeight = '297mm'; // Full A4
        div.style.position = 'relative';
        div.style.boxSizing = 'border-box';
        div.style.margin = '0'; // Center within container

        const keys = Object.keys(data);
        let code = (data['Producto'] || data['Código Interno'] || 'N/A').toString().replace(/['"]+/g, '').trim();
        let name = (data['Nombre'] || data['GLOSA'] || 'Sin descripción').toString().trim();
        let productImage = data['image'] || '';
        let mType = data['material_type'] || 'plastico';

        // Helper to get nested data or default
        const getV = (key) => data[key] || '---';

        const labelsMap = {
            plastico: {
                s2: 'ESPECIFICACIONES PRODUCTIVAS (HD)',
                s2_p: 'ALTA DENSIDAD (HD)',
                s2_f: 'INDICE FLUIDEZ (190°C/5.0 KG.)',
                s2_d: 'DENSIDAD (G/CM3)',
                s2_norm: 'ASTM D 1238',
                s3: 'ESPECIFICACIONES PRODUCTIVAS (LLD)',
                s3_p: 'LINEAL BAJA DENSIDAD (LLD)',
                s3_f: 'INDICE FLUIDEZ (190°C/2.16 KG.)',
                s3_d: 'DENSIDAD (G/CM3)',
                s3_norm: 'ASTM D 1238'
            },
            papel: {
                s2: 'PROPIEDADES DE CELULOSA / FIBRA',
                s2_p: 'GRAMAJE (g/m²)',
                s2_f: 'BLANCURA (%)',
                s2_d: 'OPACIDAD (%)',
                s2_norm: 'ISO 11475',
                s3: 'ESPECIFICACIONES DE SUPERFICIE',
                s3_p: 'CALIBRE (MICRAS)',
                s3_f: 'LISURA (GURLEY)',
                s3_d: 'HUMEDAD (%)',
                s3_norm: 'TAPPI T-411'
            },
            otro: {
                s2: 'ESPECIFICACIONES ADICIONALES A',
                s2_p: 'PARAMETRO A1', s2_f: 'PARAMETRO A2', s2_d: 'PARAMETRO A3', s2_norm: 'NORM.',
                s3: 'ESPECIFICACIONES ADICIONALES B',
                s3_p: 'PARAMETRO B1', s3_f: 'PARAMETRO B2', s3_d: 'PARAMETRO B3', s3_norm: 'NORM.'
            }
        };
        const labels = labelsMap[mType] || labelsMap.plastico;

        div.innerHTML = `
            <div style="position: absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:0; opacity: 0.08; overflow:hidden; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(8, 1fr); gap: 20px; align-items: center; justify-items: center; padding: 20px;">
                ${Array(24).fill('<div style="transform: rotate(-35deg); font-size: 24px; font-weight: bold; white-space: nowrap; font-family: sans-serif;">CAMIPLAS - PROPIEDAD INTELECTUAL</div>').join('')}
            </div>
            <div style="position: relative; padding: 0; border: 1.5px solid #111; margin: 0; z-index: 1; background: rgba(255,255,255,0.7);">
                <!-- Header Grid -->
                <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #111;">
                    <tr>
                        <td style="width: 25%; border: 1.5px solid #111; padding: 5px; text-align: center;">
                            ${logoBase64 ? `<img src="data:image/png;base64,${logoBase64}" style="max-width: 180px; display: block; margin: 0 auto;">` : 'CAMIPLAS'}
                        </td>
                        <td style="width: 55%; border: 1.5px solid #111; text-align: center;">
                            <h1 style="font-size: 26px; margin: 0; letter-spacing: 2px;">FICHA TECNICA</h1>
                        </td>
                        <td style="width: 20%; border: 1.5px solid #111; font-size: 9px; text-align: center; font-weight: bold; line-height: 1.1;">
                            DEPARTAMENTO<br>PRODUCCION<br>COMERCIAL
                        </td>
                    </tr>
                </table>

                <!-- Product Name Section -->
                <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #111; border-top: none; margin-bottom: 10px;">
                    <tr>
                        <td style="width: 30%; border: 1.5px solid #111; padding: 10px; background: #fff; font-weight: bold; font-size: 14px;">NOMBRE DEL PRODUCTO</td>
                        <td style="width: 70%; border: 1.5px solid #111; padding: 10px; text-align: center; font-weight: bold; color: #1e3a8a; font-size: 16px; text-transform: uppercase;">
                            ${name}
                        </td>
                    </tr>
                </table>

                <!-- Section: ESPECIFICACIONES TECNICAS -->
                <div style="text-align: center; font-weight: bold; font-size: 20px; margin: 5px 0;">ESPECIFICACIONES TECNICAS</div>
                <div style="border: 1.5px solid #111; background: #ddd; padding: 8px;">
                    <table style="width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #111;">
                        <tr>
                            <td style="padding: 8px; border-right: 1px solid #111; font-weight: bold; width: 40%; background: #f8fafc; font-size: 12px;">MATERIAL FABRICACION</td>
                            <td style="padding: 8px; text-align: center; width: 60%; font-size: 12px;">${getV('material_fabricacion')}</td>
                        </tr>
                        <tr>
                            <td style="padding: 8px; border-right: 1px solid #111; border-top: 1px solid #111; font-weight: bold; background: #f8fafc; font-size: 12px;">FUNCION PRODUCTO</td>
                            <td style="padding: 8px; border-top: 1px solid #111; text-align: center; font-size: 12px;">${getV('funcion_producto')}</td>
                        </tr>
                    </table>
                    
                    <div style="border: 1px solid #111; border-top: none; background: #fff; margin-top: 8px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr style="font-size: 11px;">
                                <td style="padding: 6px; font-weight: bold; width: 40%; background: #f8fafc;">ESPESOR MICRAS</td>
                                <td style="padding: 6px; text-align: center; width: 30%; color: #4338ca; font-weight: bold;">${getV('espesor')} mic.</td>
                                <td style="padding: 6px; text-align: center; width: 30%; color: #64748b;">+-5%</td>
                            </tr>
                            <tr style="font-size: 11px;">
                                <td style="padding: 6px; font-weight: bold; border-top: 1px solid #111; background: #f8fafc;">ANCHO</td>
                                <td style="padding: 6px; text-align: center; border-top: 1px solid #111; color: #2563eb; font-weight: bold;">${getV('ancho')}</td>
                                <td style="padding: 6px; text-align: center; border-top: 1px solid #111; color: #64748b;">+-4%</td>
                            </tr>
                            <tr style="font-size: 11px;">
                                <td style="padding: 6px; font-weight: bold; border-top: 1px solid #111; background: #f8fafc;">LARGO</td>
                                <td style="padding: 6px; text-align: center; border-top: 1px solid #111; color: #2563eb; font-weight: bold;">${getV('largo')}</td>
                                <td style="padding: 6px; text-align: center; border-top: 1px solid #111; color: #64748b;">+-4%</td>
                            </tr>
                            <tr style="font-size: 11px;">
                                <td style="padding: 6px; font-weight: bold; border-top: 1px solid #111; background: #f8fafc;">COLOR</td>
                                <td style="padding: 6px; text-align: center; border-top: 1px solid #111;" colspan="2">${getV('color')}</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <!-- Dynamic Section -->
                <div style="text-align: center; font-weight: bold; font-size: 20px; margin: 15px 0 5px;">${labels.s2}</div>
                <div style="border: 1.5px solid #111; background: #ddd; padding: 8px;">
                    <div style="background: #fff; border: 1px solid #111; padding: 5px;">
                        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                            <tr style="font-weight: bold;">
                                <td style="padding: 4px; width: 40%;">${labels.s2_p}</td>
                                <td style="padding: 4px; width: 30%; text-align: center;">${getV('hd_porcentaje')}</td>
                                <td style="padding: 4px; width: 30%;"></td>
                            </tr>
                            <tr>
                                <td style="padding: 4px;">${labels.s2_f}</td>
                                <td style="padding: 4px; text-align: center;">${getV('hd_fluidez')}</td>
                                <td style="padding: 4px; text-align: right;">${labels.s2_norm}</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px;">${labels.s2_d}</td>
                                <td style="padding: 4px; text-align: center;">${getV('hd_densidad')}</td>
                                <td style="padding: 4px; text-align: right;">ASTM D 792</td>
                            </tr>
                        </table>
                    </div>
                    <div style="background: #fff; border: 1px solid #111; border-top: none; padding: 5px; margin-top: 10px;">
                        <div style="text-align: center; font-weight: bold; font-size: 18px; margin: 4px 0;">${labels.s3}</div>
                        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                            <tr style="font-weight: bold;">
                                <td style="padding: 4px; width: 40%;">${labels.s3_p}</td>
                                <td style="padding: 4px; width: 30%; text-align: center;">${getV('lld_porcentaje')}</td>
                                <td style="padding: 4px; width: 30%;"></td>
                            </tr>
                            <tr>
                                <td style="padding: 4px;">${labels.s3_f}</td>
                                <td style="padding: 4px; text-align: center;">${getV('lld_fluidez')}</td>
                                <td style="padding: 4px; text-align: right;">${labels.s3_norm}</td>
                            </tr>
                            <tr>
                                <td style="padding: 4px;">${labels.s3_d}</td>
                                <td style="padding: 4px; text-align: center;">${getV('lld_densidad')}</td>
                                <td style="padding: 4px; text-align: right;">ASTM D 792</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <!-- Section: PRODUCTO TERMINADO -->
                <div style="text-align: center; font-weight: bold; font-size: 20px; margin: 15px 0 5px;">PRODUCTO TERMINADO</div>
                <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #111;">
                    <tr>
                        <td style="width: 60%; padding: 15px; vertical-align: top; border-right: 2px solid #111;">
                            <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
                                <tr><td style="font-weight: bold; padding: 5px; background: #f8fafc; border-bottom: 1px solid #ddd;">PESO ROLLO / RESMA</td><td style="padding: 5px; border-bottom: 1px solid #ddd; text-align: center;">${getV('peso_rollo')}</td></tr>
                                <tr><td style="font-weight: bold; padding: 5px; background: #f8fafc; border-bottom: 1px solid #ddd;">ALTURA / MEDIDA</td><td style="padding: 5px; border-bottom: 1px solid #ddd; text-align: center; color: #2563eb; font-weight: bold;">${getV('altura_rollo')}</td></tr>
                                <tr><td style="font-weight: bold; padding: 5px; background: #f8fafc;">DIAMETRO / OTRO</td><td style="padding: 5px; text-align: center;">${getV('diametro')}</td></tr>
                            </table>
                            <div style="padding: 10px; border: 1px solid #111; min-height: 50px; font-size: 11px; font-weight: bold; line-height: 1.4; text-transform: uppercase; background: #fff;">
                                <div style="color: #64748b; font-size: 9px; margin-bottom: 5px;">DESCRIPCIÓN PRESENTACIÓN / EMBALAJE:</div>
                                ${getV('descripcion_embalaje')}
                            </div>
                        </td>
                        <td style="width: 40%; padding: 10px; text-align: center; vertical-align: middle; background: #fff;">
                            ${productImage ? `<img src="${productImage}" style="max-width: 100%; max-height: 180px; display: block; margin: 0 auto;">` : '<span style="color: #ccc; font-size: 11px;">SIN IMAGEN</span>'}
                        </td>
                    </tr>
                </table>

                <!-- Footer Table -->
                <table style="width: 100%; border-collapse: collapse; border: 1px solid #111; margin-top: 20px; font-size: 9px;">
                    <tr>
                        <td style="border: 1px solid #111; padding: 6px; width: 33%;">PRODUCCION</td>
                        <td style="border: 1px solid #111; padding: 6px; width: 33%;">LOGISTICA</td>
                        <td style="border: 1px solid #111; padding: 6px; width: 33%;">VENTAS</td>
                    </tr>
                </table>
            </div>
        `;
        return div;
    }

    // Interactive Preview logic (variables moved to top for stability)

    function openPreview(data) {
        const element = createPDFElement(data);

        // Standard Preview Fit
        element.style.width = '210mm';
        element.style.minHeight = '297mm';
        element.style.boxShadow = '0 0 50px rgba(0,0,0,0.3)';
        element.style.background = 'white';
        element.style.margin = '2rem auto';
        element.style.transformOrigin = 'top center';

        previewContent.innerHTML = '';
        previewContent.appendChild(element);

        // Fit screen logically
        const fitToScreen = () => {
            const modalBody = previewModal.querySelector('.modal-body');
            const availableWidth = modalBody.clientWidth - 40; // Subtract padding/safe zone
            const paperWidthPx = (210 / 25.4) * 96; // Standard A4 width in pixels (~794px)

            if (availableWidth < paperWidthPx) {
                const scale = availableWidth / paperWidthPx;
                element.style.margin = '0'; // Let flexbox handle it when scaled
                if ('zoom' in element.style) {
                    element.style.zoom = scale;
                } else {
                    element.style.transform = `scale(${scale})`;
                }
            } else {
                element.style.zoom = '1';
                element.style.transform = 'none';
                element.style.margin = '2rem auto';
            }
        };

        previewModal.classList.add('active');

        // Use a small timeout to ensure DOM is ready for calculations
        setTimeout(fitToScreen, 100);
        window.addEventListener('resize', fitToScreen);

        const modalBody = previewModal.querySelector('.modal-body');
        modalBody.style.paddingBottom = '100px'; // Allow scrolling past bottom
    }

    printPreviewBtn.addEventListener('click', () => {
        const content = previewContent.innerHTML;
        const win = window.open('', '_blank');
        win.document.write(`
            <html>
                <head>
                    <title>Imprimir Ficha Técnica</title>
                    <style>
                        body { margin: 0; padding: 0; background: #fff; display: flex; justify-content: center; }
                        @page { margin: 0; size: A4; }
                        .preview-paper-shadow { box-shadow: none !important; margin: 0 !important; border: none !important; }
                        @media print {
                            body { width: 210mm; }
                            table { page-break-inside: avoid; }
                            h1, h2, h3, div { page-break-inside: avoid; }
                            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                        }
                    </style>
                </head>
                <body onload="setTimeout(window.print, 500); window.onfocus=function(){ window.close(); }">
                    ${content}
                </body>
            </html>
        `);
        win.document.close();
    });

    // Initial load
    loadFromSystem();
});
