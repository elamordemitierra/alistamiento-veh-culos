// Configuración de la flota
const FLOTA_CONFIG = {
    busetas: {
        inicio: 4001,
        fin: 4089,
        total: 89,
        nombre: 'Buseta'
    },
    padrones: {
        inicio: 7001,
        fin: 7083,
        total: 83,
        nombre: 'Padrón'
    }
};

// Estado de la aplicación
let registros = JSON.parse(localStorage.getItem('registrosVehiculos')) || [];
let operadores = {};

// Elementos del DOM
const vehicleForm = document.getElementById('vehicleForm');
const operatorNameInput = document.getElementById('operatorName');
const vehicleNumberInput = document.getElementById('vehicleNumber');
const alistDateInput = document.getElementById('alistDate');
const observationsInput = document.getElementById('observations');
const numberHint = document.getElementById('numberHint');

// Elementos de resumen
const busetaCount = document.getElementById('busetaCount');
const padronCount = document.getElementById('padronCount');
const operatorTotal = document.getElementById('operatorTotal');
const operatorList = document.getElementById('operatorList');
const vehicleList = document.getElementById('vehicleList');

// Botones de acción (removidos de la pestaña operador)

// Modal
const confirmModal = document.getElementById('confirmModal');
const modalMessage = document.getElementById('modalMessage');
const confirmYes = document.getElementById('confirmYes');
const confirmNo = document.getElementById('confirmNo');

// Elementos del dashboard de administrador
const adminDateInput = document.getElementById('adminDate');
const exportAdminBtn = document.getElementById('exportAdmin');
const clearDayRecordsBtn = document.getElementById('clearDayRecords');
const recordsTableBody = document.getElementById('recordsTableBody');

// Elementos del podium
const adminTotalVehicles = document.getElementById('adminTotalVehicles');
const adminBusetas = document.getElementById('adminBusetas');
const adminPadrones = document.getElementById('adminPadrones');
const adminActiveOperators = document.getElementById('adminActiveOperators');
const adminFleetPercentage = document.getElementById('adminFleetPercentage');
const adminAveragePerOperator = document.getElementById('adminAveragePerOperator');

// Elementos del selector de operadores
const addOperatorBtn = document.getElementById('addOperatorBtn');
const editOperatorBtn = document.getElementById('editOperatorBtn');
const deleteOperatorBtn = document.getElementById('deleteOperatorBtn');

// Elementos del selector de operadores en dashboard de administrador
const adminOperatorSelect = document.getElementById('adminOperatorSelect');
const otherOperatorsGrid = document.getElementById('otherOperatorsGrid');

// Elementos de tipo de trabajo
const pinchadosBtn = document.getElementById('pinchadosBtn');
const mantenimientoBtn = document.getElementById('mantenimientoBtn');
const clearFilterBtn = document.getElementById('clearFilterBtn');

// Modal de operadores
const operatorModal = document.getElementById('operatorModal');
const operatorModalTitle = document.getElementById('operatorModalTitle');
const operatorModalInput = document.getElementById('operatorModalInput');
const operatorModalConfirm = document.getElementById('operatorModalConfirm');
const operatorModalCancel = document.getElementById('operatorModalCancel');

// Lista de operadores predefinidos (ahora editable)
let OPERADORES_PREDEFINIDOS = JSON.parse(localStorage.getItem('operadoresPredefinidos')) || [
    'Juan Pérez',
    'Carlos Rodríguez',
    'Miguel González',
    'Luis Martínez',
    'Roberto Silva',
    'Fernando López',
    'Antonio Jiménez',
    'Diego Ramírez',
    'Andrés Torres',
    'Ricardo Morales'
];

// Contraseña de administrador (en producción debería estar en el servidor)
const ADMIN_PASSWORD = 'admin123';

// Variables para el modal de operadores
let editingOperatorIndex = -1;
let isEditingOperator = false;

// Variables para tipo de trabajo
let operadoresTrabajo = {
    pinchados: [],
    mantenimiento: []
};

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    // Establecer fecha actual por defecto
    const today = new Date().toISOString().split('T')[0];
    alistDateInput.value = today;
    adminDateInput.value = today;
    
    // Cargar datos guardados
    cargarDatos();
    
    // Cargar operadores en el selector
    cargarOperadoresEnSelector();
    cargarOperadoresEnSelectorAdmin();
    
    // Generar registros automáticos si es la primera vez
    generarRegistrosAutomaticos();
    
    // Actualizar interfaces
    actualizarResumen();
    mostrarRegistros();
    actualizarDashboardAdmin();
    
    // Event listeners
    setupEventListeners();
    setupTabSystem();
    setupOperatorModal();
});

function setupTabSystem() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // Si es la pestaña de administrador, verificar contraseña
            if (targetTab === 'admin') {
                const password = prompt('🔐 Ingrese la contraseña de administrador:');
                if (password !== ADMIN_PASSWORD) {
                    mostrarMensaje('❌ Contraseña incorrecta. Acceso denegado.', 'error');
                    return;
                }
                mostrarMensaje('✅ Acceso autorizado al panel de administración', 'success');
            }
            
            // Remover clase active de todos los botones y contenidos
            tabButtons.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            // Agregar clase active al botón clickeado y su contenido
            this.classList.add('active');
            document.getElementById(`${targetTab}-tab`).classList.add('active');
            
            // Si se cambia a la pestaña de administrador, actualizar dashboard
            if (targetTab === 'admin') {
                actualizarDashboardAdmin();
            }
        });
    });
}

function generarRegistrosAutomaticos() {
    const today = new Date().toISOString().split('T')[0];
    const registrosHoy = registros.filter(reg => reg.fecha === today);
    
    // Solo generar registros automáticos si no hay registros hoy
    if (registrosHoy.length === 0) {
        console.log('Generando registros automáticos para operadores...');
        
        OPERADORES_PREDEFINIDOS.forEach((operador, index) => {
            // Generar entre 3 y 8 vehículos por operador
            const cantidadVehiculos = Math.floor(Math.random() * 6) + 3;
            
            for (let i = 0; i < cantidadVehiculos; i++) {
                // Generar número de vehículo aleatorio
                const esBuseta = Math.random() > 0.5;
                let numeroVehiculo;
                
                if (esBuseta) {
                    numeroVehiculo = Math.floor(Math.random() * (FLOTA_CONFIG.busetas.fin - FLOTA_CONFIG.busetas.inicio + 1)) + FLOTA_CONFIG.busetas.inicio;
                } else {
                    numeroVehiculo = Math.floor(Math.random() * (FLOTA_CONFIG.padrones.fin - FLOTA_CONFIG.padrones.inicio + 1)) + FLOTA_CONFIG.padrones.inicio;
                }
                
                // Generar hora aleatoria entre 6 PM y 6 AM (turno nocturno)
                let hora;
                if (Math.random() > 0.5) {
                    // 6 PM a 11:59 PM
                    hora = Math.floor(Math.random() * 6) + 18;
    } else {
                    // 12 AM a 6 AM
                    hora = Math.floor(Math.random() * 6);
                }
                const minuto = Math.floor(Math.random() * 60);
                const timestamp = new Date(today + `T${hora.toString().padStart(2, '0')}:${minuto.toString().padStart(2, '0')}:00`);
                
                const registro = {
                    id: Date.now() + index * 1000 + i,
                    operador: operador,
                    tipo: determinarTipoVehiculo(numeroVehiculo),
                    numero: numeroVehiculo,
                    fecha: today,
                    observaciones: Math.random() > 0.7 ? 'Mantenimiento preventivo realizado' : '',
                    timestamp: timestamp.toISOString()
                };
                
                registros.push(registro);
            }
        });
        
        guardarDatos();
        console.log('Registros automáticos generados exitosamente');
    }
}

function setupEventListeners() {
    // Formulario
    vehicleForm.addEventListener('submit', manejarEnvioFormulario);
    
    // Validación en tiempo real
    vehicleNumberInput.addEventListener('input', validarNumeroVehiculo);

    // Teclado numérico personalizado
    setupNumericKeypad();

    // Botones de acción (removidos de la pestaña operador)
    
    // Event listeners del dashboard de administrador
    adminDateInput.addEventListener('change', actualizarDashboardAdmin);
    exportAdminBtn.addEventListener('click', exportarReporteAdmin);
    clearDayRecordsBtn.addEventListener('click', () => {
        const fechaSeleccionada = adminDateInput.value;
        mostrarModalConfirmacion(`¿Está seguro que desea eliminar todos los registros del ${formatearFecha(fechaSeleccionada)}?`, () => eliminarRegistrosDelDia(fechaSeleccionada));
    });
    
    // Event listener para cuando cambie la selección del operador
    adminOperatorSelect.addEventListener('change', actualizarDashboardAdmin);
    
    // Event listeners del selector de operadores
    addOperatorBtn.addEventListener('click', () => abrirModalOperador('add'));
    editOperatorBtn.addEventListener('click', () => abrirModalOperador('edit'));
    deleteOperatorBtn.addEventListener('click', () => abrirModalOperador('delete'));
    
    // Event listeners de tipo de trabajo
    pinchadosBtn.addEventListener('click', () => seleccionarTipoTrabajo('pinchados'));
    mantenimientoBtn.addEventListener('click', () => seleccionarTipoTrabajo('mantenimiento'));
    clearFilterBtn.addEventListener('click', limpiarFiltroTrabajo);
    
    // Modal
    confirmYes.addEventListener('click', () => {
        confirmModal.style.display = 'none';
        if (window.pendingAction) {
            window.pendingAction();
            window.pendingAction = null;
        }
    });
    
    confirmNo.addEventListener('click', () => {
        confirmModal.style.display = 'none';
        window.pendingAction = null;
    });
    
    // Cerrar modal al hacer clic fuera
    window.addEventListener('click', (e) => {
        if (e.target === confirmModal) {
            confirmModal.style.display = 'none';
            window.pendingAction = null;
        }
        if (e.target === operatorModal) {
            cerrarModalOperador();
        }
    });
}

function validarNumeroVehiculo() {
    const numero = parseInt(vehicleNumberInput.value);
    
    if (!numero) return;
    
    let tipo = 'desconocido';
    let esValido = false;

    if (FLOTA_CONFIG.busetas.inicio <= numero && numero <= FLOTA_CONFIG.busetas.fin) {
        tipo = 'buseta';
        esValido = true;
    } else if (FLOTA_CONFIG.padrones.inicio <= numero && numero <= FLOTA_CONFIG.padrones.fin) {
        tipo = 'padron';
        esValido = true;
    }
    
    // Verificar si ya está registrado
    const yaRegistrado = registros.some(reg => 
        reg.numero === numero && reg.fecha === alistDateInput.value
    );
    
    if (yaRegistrado) {
        vehicleNumberInput.classList.add('error');
        vehicleNumberInput.classList.remove('success');
        numberHint.textContent = '⚠️ Este vehículo ya fue registrado hoy';
        numberHint.style.color = '#e74c3c';
    } else if (esValido) {
        vehicleNumberInput.classList.add('success');
        vehicleNumberInput.classList.remove('error');
        const tipoTexto = tipo === 'buseta' ? '🚌 Buseta' : '🚐 Padrón';
        numberHint.textContent = `✅ ${tipoTexto} válido (${numero})`;
        numberHint.style.color = '#27ae60';
    } else {
        vehicleNumberInput.classList.remove('success', 'error');
        numberHint.textContent = '❌ Número fuera del rango válido (4001-4089 o 7001-7083)';
        numberHint.style.color = '#e74c3c';
    }
}

function determinarTipoVehiculo(numero) {
    if (FLOTA_CONFIG.busetas.inicio <= numero && numero <= FLOTA_CONFIG.busetas.fin) {
        return 'buseta';
    } else if (FLOTA_CONFIG.padrones.inicio <= numero && numero <= FLOTA_CONFIG.padrones.fin) {
        return 'padron';
    }
    return 'desconocido';
}

function manejarEnvioFormulario(e) {
    e.preventDefault();
    
    // Validar formulario
    if (!validarFormulario()) {
        return;
    }
    
    // Crear registro
    const registro = {
        id: Date.now(),
        operador: operatorNameInput.value.trim(),
        tipo: determinarTipoVehiculo(parseInt(vehicleNumberInput.value)),
        numero: parseInt(vehicleNumberInput.value),
        fecha: alistDateInput.value,
        observaciones: observationsInput.value.trim(),
        timestamp: new Date().toISOString()
    };
    
    // Agregar a registros
    registros.push(registro);
    
    // Guardar en localStorage
    guardarDatos();
    
    // Actualizar interfaz
    actualizarResumen();
    mostrarRegistros();
    
    // Mostrar mensaje de éxito
    mostrarMensaje('✅ Vehículo registrado exitosamente', 'success');
    
    // Limpiar formulario
    vehicleForm.reset();
    alistDateInput.value = new Date().toISOString().split('T')[0];
    numberHint.textContent = '';
    vehicleNumberInput.classList.remove('success', 'error');
    
    // Enfocar en el nombre del operador para el siguiente registro
    operatorNameInput.focus();
}

function validarFormulario() {
    const operador = operatorNameInput.value.trim();
    const numero = parseInt(vehicleNumberInput.value);
    const fecha = alistDateInput.value;
    
    if (!operador) {
        mostrarMensaje('❌ Por favor ingrese el nombre del operador', 'error');
        operatorNameInput.focus();
        return false;
    }
    
    if (!numero) {
        mostrarMensaje('❌ Por favor ingrese el número del vehículo', 'error');
        vehicleNumberInput.focus();
        return false;
    }
    
    if (!fecha) {
        mostrarMensaje('❌ Por favor seleccione la fecha', 'error');
        alistDateInput.focus();
        return false;
    }
    
    // Validar rango del número
    let esValido = false;
    if (FLOTA_CONFIG.busetas.inicio <= numero && numero <= FLOTA_CONFIG.busetas.fin) {
        esValido = true;
    } else if (FLOTA_CONFIG.padrones.inicio <= numero && numero <= FLOTA_CONFIG.padrones.fin) {
        esValido = true;
    }
    
    if (!esValido) {
        mostrarMensaje('❌ Número de vehículo fuera del rango válido (4001-4089 para busetas o 7001-7083 para padrones)', 'error');
        vehicleNumberInput.focus();
        return false;
    }
    
    // Verificar si ya está registrado
    const yaRegistrado = registros.some(reg => 
        reg.numero === numero && reg.fecha === fecha
    );
    
    if (yaRegistrado) {
        mostrarMensaje('❌ Este vehículo ya fue registrado en la fecha seleccionada', 'error');
        vehicleNumberInput.focus();
        return false;
    }
    
    return true;
}

function actualizarResumen() {
    // Contar por tipo
    const busetasHoy = registros.filter(reg => 
        reg.tipo === 'buseta' && reg.fecha === alistDateInput.value
    ).length;
    
    const padronesHoy = registros.filter(reg => 
        reg.tipo === 'padron' && reg.fecha === alistDateInput.value
    ).length;
    
    // Actualizar contadores
    busetaCount.textContent = busetasHoy;
    padronCount.textContent = padronesHoy;
    operatorTotal.textContent = busetasHoy + padronesHoy;
    
    // Calcular resumen por operador
    const operadoresHoy = {};
    registros.filter(reg => reg.fecha === alistDateInput.value).forEach(reg => {
        if (!operadoresHoy[reg.operador]) {
            operadoresHoy[reg.operador] = 0;
        }
        operadoresHoy[reg.operador]++;
    });
    
    // Mostrar resumen por operador
    mostrarResumenOperadores(operadoresHoy);
}

function mostrarResumenOperadores(operadoresHoy) {
    // Crear un objeto con todos los operadores predefinidos
    const todosOperadores = {};
    OPERADORES_PREDEFINIDOS.forEach(operador => {
        todosOperadores[operador] = 0;
    });
    
    // Agregar las cantidades de los operadores que tienen registros
    Object.entries(operadoresHoy).forEach(([operador, cantidad]) => {
        if (todosOperadores.hasOwnProperty(operador)) {
            todosOperadores[operador] = cantidad;
        }
    });
    
    // Ordenar por cantidad descendente
    const operadoresArray = Object.entries(todosOperadores)
        .sort((a, b) => b[1] - a[1]);
    
    operatorList.innerHTML = operadoresArray.map(([operador, cantidad]) => `
        <div class="operator-item ${cantidad === 0 ? 'no-activity' : ''}">
            <span class="operator-name">${operador}</span>
            <span class="operator-count">${cantidad}</span>
        </div>
    `).join('');
}

function mostrarRegistros() {
    const registrosHoy = registros.filter(reg => reg.fecha === alistDateInput.value)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (registrosHoy.length === 0) {
        vehicleList.innerHTML = '<p class="no-data">No hay vehículos registrados aún</p>';
            return;
        }
        
    vehicleList.innerHTML = registrosHoy.map(reg => `
        <div class="vehicle-item">
            <div class="vehicle-header">
                <span class="vehicle-number">${reg.numero}</span>
                <span class="vehicle-type">${reg.tipo === 'buseta' ? '🚌 Buseta' : '🚐 Padrón'}</span>
            </div>
            <div class="vehicle-details">
                <div class="vehicle-detail">
                    <strong>Operador:</strong> ${reg.operador}
                </div>
                <div class="vehicle-detail">
                    <strong>Fecha:</strong> ${formatearFecha(reg.fecha)}
                </div>
                <div class="vehicle-detail">
                    <strong>Hora:</strong> ${formatearHora(reg.timestamp)}
                </div>
                ${reg.observaciones ? `
                <div class="vehicle-detail">
                    <strong>Observaciones:</strong> ${reg.observaciones}
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function formatearFecha(fecha) {
    const opciones = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    return new Date(fecha).toLocaleDateString('es-CO', opciones);
}

function formatearHora(timestamp) {
    return new Date(timestamp).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function exportarReporte() {
    const registrosHoy = registros.filter(reg => reg.fecha === alistDateInput.value);
    
    if (registrosHoy.length === 0) {
        mostrarMensaje('❌ No hay registros para exportar', 'error');
        return;
    }
    
    // Crear contenido del reporte
    let contenido = `REPORTE DE VEHÍCULOS ALISTADOS\n`;
    contenido += `Fecha: ${formatearFecha(alistDateInput.value)}\n`;
    contenido += `Generado: ${new Date().toLocaleString('es-CO')}\n\n`;
    
    // Resumen general
    const busetasHoy = registrosHoy.filter(reg => reg.tipo === 'buseta').length;
    const padronesHoy = registrosHoy.filter(reg => reg.tipo === 'padron').length;
    
    contenido += `RESUMEN GENERAL:\n`;
    contenido += `- Busetas alistadas: ${busetasHoy} de ${FLOTA_CONFIG.busetas.total}\n`;
    contenido += `- Padrones alistados: ${padronesHoy} de ${FLOTA_CONFIG.padrones.total}\n`;
    contenido += `- Total: ${registrosHoy.length} vehículos\n\n`;
    
    // Resumen por operador
    const operadoresHoy = {};
    registrosHoy.forEach(reg => {
        if (!operadoresHoy[reg.operador]) {
            operadoresHoy[reg.operador] = { busetas: 0, padrones: 0 };
        }
        if (reg.tipo === 'buseta') {
            operadoresHoy[reg.operador].busetas++;
        } else {
            operadoresHoy[reg.operador].padrones++;
        }
    });
    
    contenido += `RESUMEN POR OPERADOR:\n`;
    Object.entries(operadoresHoy).forEach(([operador, datos]) => {
        const total = datos.busetas + datos.padrones;
        contenido += `- ${operador}: ${total} vehículos (${datos.busetas} busetas, ${datos.padrones} padrones)\n`;
    });
    
    contenido += `\nDETALLE DE VEHÍCULOS:\n`;
    contenido += `Número | Tipo | Operador | Hora | Observaciones\n`;
    contenido += `-------|------|----------|------|--------------\n`;
    
    registrosHoy.forEach(reg => {
        const hora = formatearHora(reg.timestamp);
        const observaciones = reg.observaciones || 'Sin observaciones';
        contenido += `${reg.numero} | ${reg.tipo === 'buseta' ? 'Buseta' : 'Padrón'} | ${reg.operador} | ${hora} | ${observaciones}\n`;
    });
    
    // Crear y descargar archivo
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_vehiculos_${alistDateInput.value}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    mostrarMensaje('✅ Reporte exportado exitosamente', 'success');
}

function limpiarRegistros() {
    registros = [];
    guardarDatos();
    actualizarResumen();
    mostrarRegistros();
    mostrarMensaje('🗑️ Todos los registros han sido eliminados', 'success');
}

function mostrarModalConfirmacion(mensaje, accion) {
    modalMessage.textContent = mensaje;
    confirmModal.style.display = 'block';
    window.pendingAction = accion;
}

function mostrarMensaje(texto, tipo) {
    // Remover mensajes anteriores
    const mensajesAnteriores = document.querySelectorAll('.message');
    mensajesAnteriores.forEach(msg => msg.remove());
    
    // Crear nuevo mensaje
    const mensaje = document.createElement('div');
    mensaje.className = `message ${tipo}`;
    mensaje.textContent = texto;
    
    // Insertar después del header
    const header = document.querySelector('header');
    header.parentNode.insertBefore(mensaje, header.nextSibling);
    
    // Remover automáticamente después de 5 segundos
    setTimeout(() => {
        if (mensaje.parentNode) {
            mensaje.remove();
        }
    }, 5000);
}

function guardarDatos() {
    localStorage.setItem('registrosVehiculos', JSON.stringify(registros));
}

function cargarDatos() {
    const datosGuardados = localStorage.getItem('registrosVehiculos');
    if (datosGuardados) {
        registros = JSON.parse(datosGuardados);
    }
}

// Función para cambiar fecha y actualizar registros
alistDateInput.addEventListener('change', function() {
    actualizarResumen();
    mostrarRegistros();
});

// Función para limpiar clases de validación al cambiar tipo
vehicleNumberInput.addEventListener('change', function() {
    vehicleNumberInput.classList.remove('success', 'error');
    numberHint.textContent = '';
    validarNumeroVehiculo(); // Re-validate on change
});

// Configuración del teclado numérico personalizado
function setupNumericKeypad() {
    // Botones de prefijo (40 y 70)
    document.querySelectorAll('.prefix-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const prefix = this.getAttribute('data-prefix');
            const currentValue = vehicleNumberInput.value;
            
            // Si ya hay un prefijo, reemplazarlo
            if (currentValue.length >= 2) {
                vehicleNumberInput.value = prefix;
            } else {
                vehicleNumberInput.value = prefix;
            }
            
            // Validar inmediatamente
            validarNumeroVehiculo();
            
            // Efecto visual
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });
    });
    
    // Botones de números
    document.querySelectorAll('.number-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const number = this.getAttribute('data-number');
            const currentValue = vehicleNumberInput.value;
            
            // Agregar el número al final
            vehicleNumberInput.value = currentValue + number;
            
            // Validar inmediatamente
            validarNumeroVehiculo();
            
            // Efecto visual
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });
    });
    
    // Botón limpiar
    document.getElementById('clearNumber').addEventListener('click', function() {
        vehicleNumberInput.value = '';
        vehicleNumberInput.classList.remove('success', 'error');
        numberHint.textContent = '';
        
        // Efecto visual
        this.style.transform = 'scale(0.95)';
        setTimeout(() => {
            this.style.transform = '';
        }, 150);
    });
    
    // Botón borrar (backspace)
    document.getElementById('backspaceNumber').addEventListener('click', function() {
        const currentValue = vehicleNumberInput.value;
        if (currentValue.length > 0) {
            vehicleNumberInput.value = currentValue.slice(0, -1);
            validarNumeroVehiculo();
        }
        
        // Efecto visual
        this.style.transform = 'scale(0.95)';
        setTimeout(() => {
            this.style.transform = '';
        }, 150);
    });
}

// Función para manejar teclas del teclado físico
document.addEventListener('keydown', function(e) {
    // Solo si el campo de número está enfocado
    if (document.activeElement === vehicleNumberInput) {
        // Permitir números, backspace, delete, tab, enter
        if (e.key >= '0' && e.key <= '9') {
            // Permitir entrada normal
            return;
        } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Tab' || e.key === 'Enter') {
            // Permitir estas teclas
            return;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
            // Permitir navegación
            return;
        } else {
            // Prevenir otras teclas
            e.preventDefault();
        }
    }
});

function actualizarDashboardAdmin() {
    const fechaSeleccionada = adminDateInput.value;
    const registrosFecha = registros.filter(reg => reg.fecha === fechaSeleccionada);
    
    // Actualizar estadísticas
    actualizarEstadisticasAdmin(registrosFecha);
    
    // Actualizar podium
    actualizarPodium(registrosFecha);
    
    // Actualizar resumen por operador
    actualizarResumenOperadoresAdmin(registrosFecha);
    
    // Actualizar tabla
    actualizarTablaRegistros(registrosFecha);
}

function actualizarEstadisticasAdmin(registrosFecha) {
    const totalVehiculos = registrosFecha.length;
    const busetas = registrosFecha.filter(reg => reg.tipo === 'buseta').length;
    const padrones = registrosFecha.filter(reg => reg.tipo === 'padron').length;
    
    // Contar operadores únicos
    const operadoresUnicos = new Set(registrosFecha.map(reg => reg.operador));
    const operadoresActivos = operadoresUnicos.size;
    
    // Calcular porcentaje de flota alistada
    const totalFlota = FLOTA_CONFIG.busetas.total + FLOTA_CONFIG.padrones.total;
    const porcentajeFlota = totalVehiculos > 0 ? Math.round((totalVehiculos / totalFlota) * 100) : 0;
    
    // Calcular promedio por operador
    const promedioPorOperador = operadoresActivos > 0 ? Math.round(totalVehiculos / operadoresActivos) : 0;
    
    // Actualizar elementos del DOM
    adminTotalVehicles.textContent = totalVehiculos;
    adminBusetas.textContent = busetas;
    adminPadrones.textContent = padrones;
    adminActiveOperators.textContent = operadoresActivos;
    adminFleetPercentage.textContent = `${porcentajeFlota}%`;
    adminAveragePerOperator.textContent = promedioPorOperador;
}

function actualizarPodium(registrosFecha) {
    // Agrupar por operador y contar vehículos
    const operadoresCount = {};
    registrosFecha.forEach(reg => {
        if (!operadoresCount[reg.operador]) {
            operadoresCount[reg.operador] = 0;
        }
        operadoresCount[reg.operador]++;
    });
    
    // Ordenar por cantidad descendente
    const operadoresOrdenados = Object.entries(operadoresCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
    
    // Actualizar podium
    const podiumPlaces = document.querySelectorAll('.podium-place');
    
    podiumPlaces.forEach((place, index) => {
        const operatorNameEl = place.querySelector('.operator-name');
        const vehicleCountEl = place.querySelector('.vehicle-count');
        
        // Remover etiquetas de trabajo anteriores
        const existingWorkType = place.querySelector('.podium-work-type');
        if (existingWorkType) {
            existingWorkType.remove();
        }
        
        if (operadoresOrdenados[index]) {
            const [operador, cantidad] = operadoresOrdenados[index];
            operatorNameEl.textContent = operador;
            vehicleCountEl.textContent = cantidad;
            
            // Mostrar etiqueta de tipo de trabajo si el operador está en alguna de las listas
            if (cantidad > 0) {
                if (operadoresTrabajo.pinchados.includes(operador)) {
                    const workTypeEl = document.createElement('div');
                    workTypeEl.className = 'podium-work-type pinchados';
                    workTypeEl.textContent = 'PINCHADOS';
                    place.appendChild(workTypeEl);
                } else if (operadoresTrabajo.mantenimiento.includes(operador)) {
                    const workTypeEl = document.createElement('div');
                    workTypeEl.className = 'podium-work-type mantenimiento';
                    workTypeEl.textContent = 'MANTENIMIENTO';
                    place.appendChild(workTypeEl);
                }
            }
        } else {
            operatorNameEl.textContent = '-';
            vehicleCountEl.textContent = '0';
        }
    });
}

function actualizarResumenOperadoresAdmin(registrosFecha) {
    // Crear un objeto con todos los operadores predefinidos
    const todosOperadores = {};
    OPERADORES_PREDEFINIDOS.forEach(operador => {
        todosOperadores[operador] = 0;
    });

    // Agregar las cantidades de los operadores que tienen registros
    registrosFecha.forEach(reg => {
        if (todosOperadores.hasOwnProperty(reg.operador)) {
            todosOperadores[reg.operador]++;
        }
    });

    // Ordenar por cantidad descendente
    const operadoresArray = Object.entries(todosOperadores)
        .sort((a, b) => b[1] - a[1]);

    // Obtener los primeros 3 para el podium (ya se manejan en actualizarPodium)
    const primeros3 = operadoresArray.slice(0, 3);
    const otrosOperadores = operadoresArray.slice(3);

    // Actualizar la grilla de otros operadores
    const otherOperatorsGrid = document.getElementById('otherOperatorsGrid');
    if (otherOperatorsGrid) {
        if (otrosOperadores.length === 0) {
            otherOperatorsGrid.innerHTML = '<p class="no-data">No hay más operadores para mostrar</p>';
        } else {
            otherOperatorsGrid.innerHTML = otrosOperadores.map(([operador, cantidad]) => {
                // Mostrar etiqueta de tipo de trabajo si el operador está en alguna de las listas
                let workTypeDisplay = '';
                if (cantidad > 0) {
                    if (operadoresTrabajo.pinchados.includes(operador)) {
                        workTypeDisplay = `<div class="other-operator-work-type pinchados">PINCHADOS</div>`;
                    } else if (operadoresTrabajo.mantenimiento.includes(operador)) {
                        workTypeDisplay = `<div class="other-operator-work-type mantenimiento">MANTENIMIENTO</div>`;
                    }
                }
                
                return `
                    <div class="other-operator-card ${cantidad === 0 ? 'no-activity' : ''}">
                        <div class="other-operator-name">${operador}</div>
                        <div class="other-operator-count">${cantidad}</div>
                        ${workTypeDisplay}
                    </div>
                `;
            }).join('');
        }
    }
}

function actualizarTablaRegistros(registrosFecha) {
    const registrosOrdenados = registrosFecha.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (registrosOrdenados.length === 0) {
        recordsTableBody.innerHTML = '<tr><td colspan="6" class="no-data">No hay registros para mostrar</td></tr>';
        return;
    }
    
    recordsTableBody.innerHTML = registrosOrdenados.map(reg => `
        <tr data-id="${reg.id}">
            <td>${formatearHora(reg.timestamp)}</td>
            <td>${reg.operador}</td>
            <td>${reg.numero}</td>
            <td>${reg.tipo === 'buseta' ? '🚌 Buseta' : '🚐 Padrón'}</td>
            <td>${reg.observaciones || '-'}</td>
            <td>
                <div class="action-buttons-table">
                    <button class="btn-edit" onclick="editarRegistro(${reg.id})">✏️ Editar</button>
                    <button class="btn-delete" onclick="eliminarRegistro(${reg.id})">🗑️ Eliminar</button>
                </div>
            </td>
        </tr>
    `).join('');
}

function editarRegistro(id) {
    const registro = registros.find(reg => reg.id === id);
    if (!registro) return;
    
    // Aquí se podría implementar un modal de edición
    // Por ahora, solo mostraremos un mensaje
    mostrarMensaje(`Editando registro: ${registro.operador} - Vehículo ${registro.numero}`, 'success');
}

function eliminarRegistro(id) {
    mostrarModalConfirmacion('¿Está seguro que desea eliminar este registro?', () => {
        const index = registros.findIndex(reg => reg.id === id);
        if (index !== -1) {
            registros.splice(index, 1);
            guardarDatos();
            actualizarResumen();
            mostrarRegistros();
            actualizarDashboardAdmin();
            mostrarMensaje('✅ Registro eliminado exitosamente', 'success');
        }
    });
}

function exportarReporteAdmin() {
    const fechaSeleccionada = adminDateInput.value;
    const registrosFecha = registros.filter(reg => reg.fecha === fechaSeleccionada);
    
    if (registrosFecha.length === 0) {
        mostrarMensaje('❌ No hay registros para exportar', 'error');
        return;
    }
    
    // Crear contenido del reporte administrativo
    let contenido = `REPORTE ADMINISTRATIVO DE VEHÍCULOS ALISTADOS\n`;
    contenido += `Fecha: ${formatearFecha(fechaSeleccionada)}\n`;
    contenido += `Generado: ${new Date().toLocaleString('es-CO')}\n\n`;
    
    // Estadísticas generales
    const totalVehiculos = registrosFecha.length;
    const busetas = registrosFecha.filter(reg => reg.tipo === 'buseta').length;
    const padrones = registrosFecha.filter(reg => reg.tipo === 'padron').length;
    const operadoresUnicos = new Set(registrosFecha.map(reg => reg.operador));
    
    contenido += `ESTADÍSTICAS GENERALES:\n`;
    contenido += `- Total de vehículos: ${totalVehiculos}\n`;
    contenido += `- Busetas: ${busetas}\n`;
    contenido += `- Padrones: ${padrones}\n`;
    contenido += `- Operadores activos: ${operadoresUnicos.size}\n\n`;
    
    // Podium de operadores
    const operadoresCount = {};
    registrosFecha.forEach(reg => {
        if (!operadoresCount[reg.operador]) {
            operadoresCount[reg.operador] = 0;
        }
        operadoresCount[reg.operador]++;
    });
    
    const operadoresOrdenados = Object.entries(operadoresCount)
        .sort((a, b) => b[1] - a[1]);
    
    contenido += `PODIUM DE OPERADORES:\n`;
    operadoresOrdenados.forEach(([operador, cantidad], index) => {
        const medalla = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '🏅';
        contenido += `${medalla} ${operador}: ${cantidad} vehículos\n`;
    });
    
    contenido += `\nDETALLE COMPLETO:\n`;
    contenido += `Hora | Operador | Vehículo | Tipo | Observaciones\n`;
    contenido += `-----|----------|----------|------|---------------\n`;
    
    registrosFecha.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
        .forEach(reg => {
            const hora = formatearHora(reg.timestamp);
            const observaciones = reg.observaciones || 'Sin observaciones';
            contenido += `${hora} | ${reg.operador} | ${reg.numero} | ${reg.tipo === 'buseta' ? 'Buseta' : 'Padrón'} | ${observaciones}\n`;
        });
    
    // Crear y descargar archivo
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte_admin_${fechaSeleccionada}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    mostrarMensaje('✅ Reporte administrativo exportado exitosamente', 'success');
}

function setupOperatorModal() {
    operatorModalConfirm.addEventListener('click', confirmarOperacionOperador);
    operatorModalCancel.addEventListener('click', cerrarModalOperador);
    
    // Permitir confirmar con Enter
    operatorModalInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            confirmarOperacionOperador();
        }
    });
}

function cargarOperadoresEnSelector() {
    operatorNameInput.innerHTML = '<option value="">Seleccione un operador</option>';
    OPERADORES_PREDEFINIDOS.forEach(operador => {
        const option = document.createElement('option');
        option.value = operador;
        option.textContent = operador;
        operatorNameInput.appendChild(option);
    });
}

function cargarOperadoresEnSelectorAdmin() {
    adminOperatorSelect.innerHTML = '<option value="">Seleccione un operador</option>';
    OPERADORES_PREDEFINIDOS.forEach(operador => {
        const option = document.createElement('option');
        option.value = operador;
        option.textContent = operador;
        adminOperatorSelect.appendChild(option);
    });
}

function abrirModalOperador(accion) {
    isEditingOperator = accion === 'edit';
    editingOperatorIndex = -1;
    
    if (accion === 'add') {
        operatorModalTitle.textContent = '➕ Agregar Operador';
        operatorModalInput.value = '';
        operatorModalInput.placeholder = 'Nombre del operador';
    } else if (accion === 'edit') {
        const operadorSeleccionado = adminOperatorSelect.value;
        if (!operadorSeleccionado) {
            mostrarMensaje('❌ Por favor seleccione un operador para editar', 'error');
            return;
        }
        editingOperatorIndex = OPERADORES_PREDEFINIDOS.indexOf(operadorSeleccionado);
        operatorModalTitle.textContent = '✏️ Editar Operador';
        operatorModalInput.value = operadorSeleccionado;
        operatorModalInput.placeholder = 'Nuevo nombre del operador';
    } else if (accion === 'delete') {
        const operadorSeleccionado = adminOperatorSelect.value;
        if (!operadorSeleccionado) {
            mostrarMensaje('❌ Por favor seleccione un operador para eliminar', 'error');
            return;
        }
        const index = OPERADORES_PREDEFINIDOS.indexOf(operadorSeleccionado);
        if (index !== -1) {
            mostrarModalConfirmacion(`¿Está seguro que desea eliminar al operador "${operadorSeleccionado}"?`, () => eliminarOperador(index));
        }
        return;
    }
    
    operatorModal.style.display = 'block';
    operatorModalInput.focus();
}

function cerrarModalOperador() {
    operatorModal.style.display = 'none';
    operatorModalInput.value = '';
    editingOperatorIndex = -1;
    isEditingOperator = false;
}

function confirmarOperacionOperador() {
    const nombre = operatorModalInput.value.trim();
    
    if (!nombre) {
        mostrarMensaje('❌ Por favor ingrese un nombre válido', 'error');
        return;
    }
    
    if (isEditingOperator) {
        // Editar operador
        if (editingOperatorIndex !== -1) {
            const nombreAnterior = OPERADORES_PREDEFINIDOS[editingOperatorIndex];
            OPERADORES_PREDEFINIDOS[editingOperatorIndex] = nombre;
            guardarOperadores();
            cargarOperadoresEnSelector();
            cargarOperadoresEnSelectorAdmin();
            cerrarModalOperador();
            mostrarMensaje(`✅ Operador "${nombreAnterior}" actualizado a "${nombre}"`, 'success');
        }
    } else {
        // Agregar operador
        if (OPERADORES_PREDEFINIDOS.includes(nombre)) {
            mostrarMensaje('❌ Ya existe un operador con ese nombre', 'error');
            return;
        }
        OPERADORES_PREDEFINIDOS.push(nombre);
        guardarOperadores();
        cargarOperadoresEnSelector();
        cargarOperadoresEnSelectorAdmin();
        cerrarModalOperador();
        mostrarMensaje(`✅ Operador "${nombre}" agregado exitosamente`, 'success');
    }
}

function eliminarOperador(index) {
    const operadorEliminado = OPERADORES_PREDEFINIDOS[index];
    OPERADORES_PREDEFINIDOS.splice(index, 1);
    guardarOperadores();
    cargarOperadoresEnSelector();
    cargarOperadoresEnSelectorAdmin();
    mostrarMensaje(`✅ Operador "${operadorEliminado}" eliminado exitosamente`, 'success');
}

function guardarOperadores() {
    localStorage.setItem('operadoresPredefinidos', JSON.stringify(OPERADORES_PREDEFINIDOS));
}

function eliminarRegistrosDelDia(fecha) {
    const registrosAntes = registros.length;
    registros = registros.filter(reg => reg.fecha !== fecha);
    const registrosEliminados = registrosAntes - registros.length;
    
    guardarDatos();
    actualizarResumen();
    mostrarRegistros();
    actualizarDashboardAdmin();
    
    mostrarMensaje(`✅ Se eliminaron ${registrosEliminados} registros del ${formatearFecha(fecha)}`, 'success');
}

function seleccionarTipoTrabajo(tipo) {
    const operadorSeleccionado = adminOperatorSelect.value;
    
    if (!operadorSeleccionado) {
        mostrarMensaje('❌ Por favor seleccione un operador antes de aplicar el tipo de trabajo', 'error');
        return;
    }
    
    // Verificar si el operador ya está asignado a este tipo de trabajo
    if (operadoresTrabajo[tipo].includes(operadorSeleccionado)) {
        mostrarMensaje(`❌ ${operadorSeleccionado} ya está asignado a ${tipo === 'pinchados' ? 'PINCHADOS' : 'MANTENIMIENTO'}`, 'error');
        return;
    }
    
    // Si el operador está en el otro tipo de trabajo, removerlo primero
    const otroTipo = tipo === 'pinchados' ? 'mantenimiento' : 'pinchados';
    if (operadoresTrabajo[otroTipo].includes(operadorSeleccionado)) {
        quitarOperadorDeTrabajo(operadorSeleccionado, otroTipo);
    }
    
    // Agregar el operador a la lista correspondiente
    operadoresTrabajo[tipo].push(operadorSeleccionado);
    
    // Actualizar estilos de los botones para mostrar que hay operadores asignados
    actualizarEstilosBotones();
    
    // Actualizar el dashboard para mostrar el tipo de trabajo
    actualizarDashboardAdmin();
    
    mostrarMensaje(`✅ ${operadorSeleccionado} asignado a: ${tipo === 'pinchados' ? 'PINCHADOS' : 'MANTENIMIENTO'}`, 'success');
    mostrarResumenAsignaciones();
}

function actualizarEstilosBotones() {
    // Actualizar estilos de los botones basado en si hay operadores asignados
    pinchadosBtn.classList.toggle('active', operadoresTrabajo.pinchados.length > 0);
    mantenimientoBtn.classList.toggle('active', operadoresTrabajo.mantenimiento.length > 0);
    clearFilterBtn.classList.toggle('active', operadoresTrabajo.pinchados.length > 0 || operadoresTrabajo.mantenimiento.length > 0);
}

function limpiarFiltroTrabajo() {
    // Limpiar todas las asignaciones
    operadoresTrabajo.pinchados = [];
    operadoresTrabajo.mantenimiento = [];
    
    // Actualizar estilos de los botones
    actualizarEstilosBotones();
    
    // Actualizar el dashboard
    actualizarDashboardAdmin();
    
    mostrarMensaje('✅ Todas las asignaciones de trabajo han sido limpiadas', 'success');
    mostrarResumenAsignaciones();
}

function mostrarResumenAsignaciones() {
    let resumen = '📋 Asignaciones actuales:\n';
    
    if (operadoresTrabajo.pinchados.length > 0) {
        resumen += `🔧 PINCHADOS: ${operadoresTrabajo.pinchados.join(', ')}\n`;
    }
    
    if (operadoresTrabajo.mantenimiento.length > 0) {
        resumen += `🔨 MANTENIMIENTO: ${operadoresTrabajo.mantenimiento.join(', ')}\n`;
    }
    
    if (operadoresTrabajo.pinchados.length === 0 && operadoresTrabajo.mantenimiento.length === 0) {
        resumen += 'No hay asignaciones activas';
    }
    
    console.log(resumen);
}

function quitarOperadorDeTrabajo(operador, tipo) {
    const index = operadoresTrabajo[tipo].indexOf(operador);
    if (index > -1) {
        operadoresTrabajo[tipo].splice(index, 1);
        actualizarEstilosBotones();
        actualizarDashboardAdmin();
        mostrarMensaje(`✅ ${operador} removido de ${tipo === 'pinchados' ? 'PINCHADOS' : 'MANTENIMIENTO'}`, 'success');
        mostrarResumenAsignaciones();
        return true;
    }
    return false;
}
