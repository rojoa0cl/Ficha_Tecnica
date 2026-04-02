document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const userProductGrid = document.getElementById('userProductGrid');
    const noResults = document.getElementById('noResults');

    let allProducts = [];
    let displayedProducts = [];
    let logoBase64 = '';

    // Load Logo for PDF
    async function init() {
        try {
            const logoResp = await fetch('logo_base64.txt');
            if (logoResp.ok) logoBase64 = await logoResp.text();

            const prodResp = await fetch('products_api.php');
            allProducts = await prodResp.json();

            populateCategories();
            // renderProducts(allProducts); // Don't show everything at start
            showInitialMessage();
        } catch (error) {
            console.error('Error on init:', error);
            userProductGrid.innerHTML = '<p class="error">Error al cargar el catálogo de productos.</p>';
        }
    }
    init();

    function populateCategories() {
        const categories = [...new Set(allProducts.map(p => p['Categoría'] || 'General'))];
        categories.sort();
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            categoryFilter.appendChild(option);
        });
    }

    function showInitialMessage() {
        userProductGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1; padding: 4rem 2rem;">
                <div class="empty-icon" style="font-size: 4rem; margin-bottom: 1rem; opacity: 0.5;">🔍</div>
                <h2 style="color: var(--primary); margin-bottom: 0.5rem;">Camiplas | Buscador de Fichas</h2>
                <p style="color: var(--text-secondary);">Ingresa el nombre o código del producto arriba para comenzar.</p>
            </div>
        `;
        noResults.classList.add('hidden');
    }

    function renderProducts(products) {
        displayedProducts = products;
        const searchTerm = searchInput.value.trim();
        const categoryTerm = categoryFilter.value;

        if (!searchTerm && !categoryTerm) {
            showInitialMessage();
            return;
        }

        userProductGrid.innerHTML = '';
        if (products.length === 0) {
            noResults.classList.remove('hidden');
            return;
        }
        noResults.classList.add('hidden');

        products.forEach((p, index) => {
            const card = document.createElement('div');
            card.className = 'product-card';

            // Clean code/name
            let code = (p.Producto || 'N/A').toString().replace(/['"]+/g, '').trim();
            let name = (p.Nombre || 'Sin nombre').toString().trim();
            let category = p['Categoría'] || 'General';
            let imgSrc = p.image || '';

            card.innerHTML = `
                <div class="card-img">
                    ${imgSrc ? `<img src="${imgSrc}" alt="${name}">` : '📂'}
                </div>
                <div class="card-info">
                    <span class="badge">${category}</span>
                    <h3>${name}</h3>
                    <p>Referencia: <strong>${code}</strong></p>
                </div>
                <div style="display: flex; flex-direction: column; gap: 8px; margin-top: auto;">
                    <button class="btn btn-primary preview-card-item" data-index="${index}">
                        👁️ Visualizar Ficha
                    </button>
                    <button class="btn btn-secondary download-card-pdf" data-index="${index}">
                        📥 Descargar PDF
                    </button>
                </div>
            `;
            userProductGrid.appendChild(card);
        });

        // Event delegation for Download
        userProductGrid.querySelectorAll('.download-card-pdf').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = e.target.closest('button').getAttribute('data-index');
                generatePDF(displayedProducts[idx]);
            });
        });

        // Event delegation for Preview
        userProductGrid.querySelectorAll('.preview-card-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = e.target.closest('button').getAttribute('data-index');
                openPreview(displayedProducts[idx]);
            });
        });
    }

    // Filter Logic
    function handleFilters() {
        const searchTerm = searchInput.value.toLowerCase();
        const categoryTerm = categoryFilter.value;

        if (!searchTerm && !categoryTerm) {
            renderProducts([]);
            return;
        }

        const filtered = allProducts.filter(p => {
            const code = (p.Producto || '').toString().toLowerCase();
            const name = (p.Nombre || '').toString().toLowerCase();
            const cat = (p['Categoría'] || '').toString();

            const matchesSearch = searchTerm && (code.includes(searchTerm) || name.includes(searchTerm));
            const matchesCategory = categoryTerm && (cat === categoryTerm);

            // If we have both, must satisfy both. If only one, satisfy that one.
            if (searchTerm && categoryTerm) return matchesSearch && matchesCategory;
            return matchesSearch || matchesCategory;
        });

        renderProducts(filtered);
    }

    searchInput.addEventListener('input', handleFilters);
    categoryFilter.addEventListener('change', handleFilters);

    async function generatePDF(data) {
        const element = createPDFElement(data);
        let code = data.Producto || '';
        let name = data.Nombre || '';

        let filename = name ? name : (code || 'Ficha');
        if (typeof filename === 'string') {
            filename = filename.replace(/[/\\?%*:|"<>]+/g, '-').trim();
        }

        const opt = {
            margin: 0,
            filename: `Ficha_Tecnica_${filename}.pdf`,
            image: { type: 'jpeg', quality: 1.0 },
            html2canvas: { scale: 2, useCORS: true, letterRendering: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).save();
    }

    function createPDFElement(data) {
        const div = document.createElement('div');
        div.className = 'preview-paper-shadow';
        div.style.padding = '10mm';
        div.style.background = 'white';
        div.style.fontFamily = 'Arial, sans-serif';
        div.style.width = '210mm';
        div.style.minHeight = '297mm';
        div.style.position = 'relative';
        div.style.boxSizing = 'border-box';
        div.style.margin = '0';

        let code = (data['Producto'] || 'N/A').toString().replace(/['"]+/g, '').trim();
        let name = (data['Nombre'] || 'Sin descripción').toString().trim();
        let productImage = data['image'] || '';
        let mType = data['material_type'] || 'plastico';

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

                <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #111; border-top: none; margin-bottom: 10px;">
                    <tr>
                        <td style="width: 30%; border: 1.5px solid #111; padding: 10px; background: #fff; font-weight: bold; font-size: 14px;">NOMBRE DEL PRODUCTO</td>
                        <td style="width: 70%; border: 1.5px solid #111; padding: 10px; text-align: center; font-weight: bold; color: #1e3a8a; font-size: 16px; text-transform: uppercase;">
                            ${name}
                        </td>
                    </tr>
                </table>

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

                <div style="text-align: center; font-weight: bold; font-size: 20px; margin: 12px 0 5px;">${labels.s2}</div>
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
                    <div style="background: #fff; border: 1px solid #111; border-top: none; padding: 5px; margin-top: 8px;">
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

                <div style="text-align: center; font-weight: bold; font-size: 20px; margin: 12px 0 5px;">PRODUCTO TERMINADO</div>
                <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #111;">
                    <tr>
                        <td style="width: 60%; padding: 10px; vertical-align: top; border-right: 1.5px solid #111;">
                            <table style="width: 100%; border-collapse: collapse; margin-bottom: 10px;">
                                <tr style="font-size: 12px;"><td style="font-weight: bold; padding: 4px; background: #f8fafc; border-bottom: 1px solid #ddd;">PESO ROLLO / RESMA</td><td style="padding: 4px; border-bottom: 1px solid #ddd; text-align: center;">${getV('peso_rollo')}</td></tr>
                                <tr style="font-size: 12px;"><td style="font-weight: bold; padding: 4px; background: #f8fafc; border-bottom: 1px solid #ddd;">ALTURA / MEDIDA</td><td style="padding: 4px; border-bottom: 1px solid #ddd; text-align: center; color: #2563eb; font-weight: bold;">${getV('altura_rollo')}</td></tr>
                                <tr style="font-size: 12px;"><td style="font-weight: bold; padding: 4px; background: #f8fafc;">DIAMETRO / OTRO</td><td style="padding: 4px; text-align: center;">${getV('diametro')}</td></tr>
                            </table>
                            <div style="padding: 8px; border: 1px solid #111; min-height: 48px; font-size: 11px; font-weight: bold; line-height: 1.3; text-transform: uppercase; background: #fff;">
                                <div style="color: #64748b; font-size: 9px; margin-bottom: 4px;">DESCRIPCIÓN PRESENTACIÓN / EMBALAJE:</div>
                                ${getV('descripcion_embalaje')}
                            </div>
                        </td>
                        <td style="width: 40%; padding: 10px; text-align: center; vertical-align: middle; background: #fff;">
                            ${productImage ? `<img src="${productImage}" style="max-width: 100%; max-height: 160px; display: block; margin: 0 auto;">` : '<span style="color: #ccc; font-size: 10px;">SIN IMAGEN</span>'}
                        </td>
                    </tr>
                </table>

                <table style="width: 100%; border-collapse: collapse; border: 1px solid #111; margin-top: 15px; font-size: 9px;">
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

    // Interactive Preview logic (Same as main.js)
    const previewModal = document.getElementById('previewModal');
    const previewContent = document.getElementById('previewContent');
    const printPreviewBtn = document.getElementById('printPreview');

    function openPreview(data) {
        const element = createPDFElement(data);
        element.style.width = '210mm';
        element.style.minHeight = '297mm';
        element.style.boxShadow = '0 0 50px rgba(0,0,0,0.3)';
        element.style.background = 'white';
        element.style.margin = '2rem auto';
        element.style.transformOrigin = 'top center';

        previewContent.innerHTML = '';
        previewContent.appendChild(element);

        const fitToScreen = () => {
            const modalBody = previewModal.querySelector('.modal-body');
            const availableWidth = modalBody.clientWidth - 40;
            const paperWidthPx = (210 / 25.4) * 96;

            if (availableWidth < paperWidthPx) {
                const scale = availableWidth / paperWidthPx;
                element.style.margin = '0';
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
        setTimeout(fitToScreen, 100);
        window.addEventListener('resize', fitToScreen);

        const modalBody = previewModal.querySelector('.modal-body');
        modalBody.style.paddingBottom = '100px';
    }

    if (printPreviewBtn) {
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
    }

    // Modal Close logic
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            previewModal.classList.remove('active');
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target === previewModal) {
            previewModal.classList.remove('active');
        }
    });
});
