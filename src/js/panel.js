// Archivo: src/js/panel.js (FINAL - ICONOS GENÉRICOS)

import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { collection, query, where, getDocs, deleteDoc, doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// --- REFERENCIAS AL DOM ---
const nombreUsuario = document.getElementById('nombreUsuario');
const avatarInicial = document.getElementById('avatarInicial');
const saludoTitulo = document.getElementById('saludoTitulo');
const btnLogout = document.getElementById('btnLogout');

// Listas y Widgets
const listaSuscripciones = document.getElementById('listaSuscripciones');
const widgetProximos = document.getElementById('widgetProximos');
const widgetPagados = document.getElementById('widgetPagados');

// KPIs
const totalGastoElement = document.getElementById('totalGasto');
const mayorGastoMonto = document.getElementById('mayorGastoMonto');
const mayorGastoNombre = document.getElementById('mayorGastoNombre');
const cantidadSuscripciones = document.getElementById('cantidadSuscripciones');

// Presupuesto
const textoPresupuesto = document.getElementById('textoPresupuesto');
const barraProgreso = document.getElementById('barraProgreso');
const alertaPresupuesto = document.getElementById('alertaPresupuesto');
const btnEditarPresupuesto = document.getElementById('btnEditarPresupuesto');

// Variables Globales
let uidUsuarioActual = null;
let presupuestoUsuario = 0;
let miGrafico = null;
let todosLosGastos = [];

// Helper para mostrar alertas Bootstrap en la página
function showBootstrapAlert(containerId, message, type = 'success') {
    const container = document.getElementById(containerId);
    if (!container) { window.alert(message); return; }
    container.innerHTML = '';
    const wrapper = document.createElement('div');
    wrapper.className = `alert alert-${type} alert-dismissible fade show`;
    wrapper.setAttribute('role', 'alert');
    wrapper.textContent = message;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-close';
    btn.setAttribute('data-bs-dismiss', 'alert');
    btn.setAttribute('aria-label', 'Close');
    wrapper.appendChild(btn);
    container.appendChild(wrapper);
    setTimeout(() => { try { const bsAlert = bootstrap.Alert.getOrCreateInstance(wrapper); bsAlert.close(); } catch(e){ wrapper.remove(); } }, 5000);
}

// 1. INICIALIZACIÓN
onAuthStateChanged(auth, (user) => {
    if (user) {
        uidUsuarioActual = user.uid;
        const nombre = user.displayName || user.email.split('@')[0];
        
        nombreUsuario.innerText = nombre;
        avatarInicial.innerText = nombre.charAt(0).toUpperCase();
        
        actualizarSaludo(nombre);
        cargarDatosUsuario(uidUsuarioActual);
        cargarSuscripciones(uidUsuarioActual);
    } else {
        window.location.href = "index.html";
    }
});

function actualizarSaludo(nombre) {
    const h = new Date().getHours();
    let saludo = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
    saludoTitulo.innerText = `${saludo}, ${nombre} 👋`;
}

// 2. CARGAR DATOS USUARIO
async function cargarDatosUsuario(uid) {
    try {
        const docSnap = await getDoc(doc(db, "usuarios", uid));
        if (docSnap.exists()) {
            presupuestoUsuario = docSnap.data().presupuesto || 0;
            textoPresupuesto.innerText = "$ " + Number(presupuestoUsuario).toLocaleString('es-CL');
        }
    } catch (e) { console.error(e); }
}

// 3. CARGAR SUSCRIPCIONES
async function cargarSuscripciones(uid) {
    listaSuscripciones.innerHTML = '';
    const loadingP = document.createElement('p');
    loadingP.style.cssText = 'text-align:center;color:#888; margin-top:20px;';
    loadingP.textContent = 'Cargando movimientos...';
    listaSuscripciones.appendChild(loadingP);
    
    try {
        const q = query(collection(db, "suscripciones"), where("uid", "==", uid));
        const querySnapshot = await getDocs(q);
        
        todosLosGastos = [];
        querySnapshot.forEach((doc) => {
            todosLosGastos.push({ id: doc.id, ...doc.data() });
        });

        renderizarLista(todosLosGastos);

    } catch (error) {
        console.error(error);
        listaSuscripciones.innerHTML = '<p style="color:red; text-align:center;">Error de conexión.</p>';
    }
}

// 4. RENDERIZADO DE LISTA
function renderizarLista(lista) {
    listaSuscripciones.innerHTML = '';

    let totalCalculado = 0;
    let maxGasto = { nombre: '---', monto: 0 };
    let contadorRecurrentes = 0;

    const hoy = new Date().toISOString().split('T')[0];

    lista.sort((a, b) => new Date(a.fechaPago) - new Date(b.fechaPago));

    if (lista.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'text-align:center; padding:30px; color:#aaa;';
        empty.textContent = 'Aún no hay movimientos.';
        listaSuscripciones.appendChild(empty);
    }

    lista.forEach(data => {
        const monto = Number(data.monto);
        totalCalculado += monto;

        if (monto > maxGasto.monto) maxGasto = { nombre: data.nombre, monto: monto };
        if (data.tipo === 'Suscripción') contadorRecurrentes++;

        // Icon container (static icons are safe)
        let icono = document.createElement('i');
        icono.className = 'ri-file-list-3-line';
        icono.style.color = '#64748b';

        if (data.categoria === 'Entretenimiento') { icono.className = 'ri-movie-2-fill'; icono.style.color = '#8b5cf6'; }
        else if (data.categoria === 'Música') { icono.className = 'ri-headphone-fill'; icono.style.color = '#06b6d4'; }
        else if (data.categoria === 'Hogar') { icono.className = 'ri-home-smile-2-fill'; icono.style.color = '#6366f1'; }
        else if (data.categoria === 'Alimentación') { icono.className = 'ri-restaurant-2-fill'; icono.style.color = '#f59e0b'; }
        else if (data.categoria === 'Educación') { icono.className = 'ri-book-read-fill'; icono.style.color = '#3b82f6'; }
        else if (data.categoria === 'Otros') { icono.className = 'ri-archive-fill'; icono.style.color = '#10b981'; }

        const colorPrioridad = (data.prioridad === 'Alta') ? 'var(--danger)' : 'transparent';
        const opacidad = data.fechaPago < hoy ? '0.6' : '1';
        const textoVencido = data.fechaPago < hoy ? '(Vencido)' : '';

        const dias = calcularDiasRestantes(data.fechaPago);
        const mostrarAlerta = (dias >= 0 && dias <= 3);

        const item = document.createElement('div');
        item.className = 't-item';
        item.style.cssText = `opacity:${opacidad}; border-left: 3px solid ${colorPrioridad}; background: white; border-radius:12px; padding:15px; box-shadow:0 2px 5px rgba(0,0,0,0.02); margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;`;

        const left = document.createElement('div');
        left.style.display = 'flex';
        left.style.alignItems = 'center';

        const iconWrap = document.createElement('div');
        iconWrap.className = 't-icon';
        iconWrap.appendChild(icono);

        const info = document.createElement('div');
        info.className = 't-info';

        const h4 = document.createElement('h4');
        h4.style.margin = '0';
        h4.style.display = 'flex';
        h4.style.gap = '8px';
        h4.style.alignItems = 'center';
        const nombreText = document.createElement('span');
        nombreText.textContent = data.nombre || '';
        h4.appendChild(nombreText);
        if (mostrarAlerta) {
            const alertaSpan = document.createElement('span');
            alertaSpan.style.cssText = 'background:#fee2e2; color:#ef4444; padding:2px 6px; border-radius:4px; font-size:0.7rem;';
            alertaSpan.textContent = '¡Pronto!';
            h4.appendChild(alertaSpan);
        }
        if (textoVencido) {
            const vencidoSpan = document.createElement('span');
            vencidoSpan.style.cssText = 'color:var(--text-grey); font-size:0.7rem;';
            vencidoSpan.textContent = textoVencido;
            h4.appendChild(vencidoSpan);
        }

        const spanMeta = document.createElement('span');
        spanMeta.textContent = `${data.fechaPago} • ${data.categoria}`;
        spanMeta.style.display = 'block';
        spanMeta.style.color = '#666';

        info.appendChild(h4);
        info.appendChild(spanMeta);

        left.appendChild(iconWrap);
        left.appendChild(info);

        const right = document.createElement('div');
        right.style.textAlign = 'right';

        const amountDiv = document.createElement('div');
        amountDiv.className = 't-amount';
        amountDiv.textContent = `$ ${monto.toLocaleString('es-CL')}`;

        const botonera = document.createElement('div');
        botonera.style.cssText = 'display:flex; justify-content:flex-end; align-items:center; margin-top:8px; gap: 8px;';

        if (!data.tipo || data.tipo === 'Suscripción') {
            const btnPagar = document.createElement('button');
            btnPagar.title = 'Pagar y Renovar';
            btnPagar.style.cssText = 'background: linear-gradient(135deg, #10b981, #059669); color:white; border:none; width:34px; height:34px; border-radius:10px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 6px rgba(16, 185, 129, 0.3); transition: transform 0.2s;';
            const iP = document.createElement('i'); iP.className = 'ri-hand-coin-fill'; iP.style.fontSize = '1.1rem';
            btnPagar.appendChild(iP);
            btnPagar.addEventListener('click', () => pagarSuscripcion(data.id, data.fechaPago, data.periodo));
            botonera.appendChild(btnPagar);
        }

        const btnEditar = document.createElement('button');
        btnEditar.title = 'Editar';
        btnEditar.style.cssText = 'background: linear-gradient(135deg, #3b82f6, #2563eb); color:white; border:none; width:34px; height:34px; border-radius:10px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 6px rgba(59, 130, 246, 0.3); transition: transform 0.2s;';
        const iE = document.createElement('i'); iE.className = 'ri-pencil-fill'; iE.style.fontSize = '1.1rem';
        btnEditar.appendChild(iE);
        btnEditar.addEventListener('click', () => { window.location.href = `editar.html?id=${data.id}`; });
        botonera.appendChild(btnEditar);

        const btnBorrar = document.createElement('button');
        btnBorrar.title = 'Eliminar';
        btnBorrar.style.cssText = 'background: linear-gradient(135deg, #ef4444, #dc2626); color:white; border:none; width:34px; height:34px; border-radius:10px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 6px rgba(239, 68, 68, 0.3); transition: transform 0.2s;';
        const iD = document.createElement('i'); iD.className = 'ri-delete-bin-2-fill'; iD.style.fontSize = '1.1rem';
        btnBorrar.appendChild(iD);
        btnBorrar.addEventListener('click', () => eliminarSuscripcion(data.id));
        botonera.appendChild(btnBorrar);

        right.appendChild(amountDiv);
        right.appendChild(botonera);

        item.appendChild(left);
        item.appendChild(right);

        listaSuscripciones.appendChild(item);
    });

    actualizarWidgetProximos(lista, hoy);
    actualizarWidgetPagados(lista, hoy);
    actualizarKPIs(totalCalculado, maxGasto, contadorRecurrentes);
    generarGrafico(lista);
}

// WIDGETS Y HELPERS
function actualizarWidgetProximos(lista, hoy) {
    widgetProximos.innerHTML = '';
    const futuros = lista.filter(item => item.fechaPago >= hoy);
    futuros.sort((a, b) => new Date(a.fechaPago) - new Date(b.fechaPago));

    const top3 = futuros.slice(0, 3);
    if (top3.length === 0) {
        const d = document.createElement('div');
        d.style.cssText = 'font-size:0.85rem; color:#aaa; text-align:center; padding:10px;';
        d.textContent = '🎉 Todo al día';
        widgetProximos.appendChild(d);
        return;
    }

    top3.forEach(item => {
        const dias = calcularDiasRestantes(item.fechaPago);
        let textoDias = dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : `En ${dias} días`;
        let colorTexto = dias <= 3 ? 'var(--danger)' : 'var(--text-dark)';

        const row = document.createElement('div');
        row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:8px; margin-bottom:8px;';

        const left = document.createElement('div');
        const name = document.createElement('div'); name.style.cssText = 'font-weight:600; font-size:0.9rem;'; name.textContent = item.nombre;
        const date = document.createElement('div'); date.style.cssText = 'font-size:0.75rem; color:#888;'; date.textContent = item.fechaPago;
        left.appendChild(name); left.appendChild(date);

        const right = document.createElement('div'); right.style.textAlign = 'right';
        const monto = document.createElement('div'); monto.style.cssText = 'font-weight:bold; color:var(--primary);'; monto.textContent = `$ ${Number(item.monto).toLocaleString('es-CL')}`;
        const diasDiv = document.createElement('div'); diasDiv.style.cssText = `font-size:0.75rem; color:${colorTexto}; font-weight:500;`; diasDiv.textContent = textoDias;
        right.appendChild(monto); right.appendChild(diasDiv);

        row.appendChild(left);
        row.appendChild(right);
        widgetProximos.appendChild(row);
    });
}

function actualizarWidgetPagados(lista, hoy) {
    widgetPagados.innerHTML = '';
    const pasados = lista.filter(item => item.fechaPago < hoy);
    pasados.sort((a, b) => new Date(b.fechaPago) - new Date(a.fechaPago));

    const top3 = pasados.slice(0, 3);
    if (top3.length === 0) {
        const d = document.createElement('div');
        d.style.cssText = 'font-size:0.85rem; color:#aaa; text-align:center; padding:10px;';
        d.textContent = 'Sin historial';
        widgetPagados.appendChild(d);
        return;
    }

    top3.forEach(item => {
        const [y, m, dday] = item.fechaPago.split('-');
        const row = document.createElement('div');
        row.style.cssText = 'display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #eee; padding-bottom:8px; margin-bottom:8px;';

        const left = document.createElement('div');
        const name = document.createElement('div'); name.style.cssText = 'font-weight:600; font-size:0.9rem;'; name.textContent = item.nombre;
        const cat = document.createElement('div'); cat.style.cssText = 'font-size:0.75rem; color:#888;'; cat.textContent = item.categoria;
        left.appendChild(name); left.appendChild(cat);

        const right = document.createElement('div'); right.style.textAlign = 'right';
        const monto = document.createElement('div'); monto.style.cssText = 'font-weight:bold; color:var(--text-grey);'; monto.textContent = `$ ${Number(item.monto).toLocaleString('es-CL')}`;
        const pagadoDiv = document.createElement('div'); pagadoDiv.style.cssText = 'font-size:0.75rem; color:var(--success); font-weight:500;'; pagadoDiv.textContent = `Pagado ${dday}/${m}`;
        right.appendChild(monto); right.appendChild(pagadoDiv);

        row.appendChild(left);
        row.appendChild(right);
        widgetPagados.appendChild(row);
    });
}

window.pagarSuscripcion = async (id, fechaActual, periodo) => {
    if (!confirm("¿Confirmar pago? Se renovará la fecha.")) return;
    try {
        let nuevaFecha = new Date(fechaActual);
        nuevaFecha.setHours(12);
        if (periodo === "mensual") nuevaFecha.setMonth(nuevaFecha.getMonth() + 1);
        else if (periodo === "anual") nuevaFecha.setFullYear(nuevaFecha.getFullYear() + 1);
        else nuevaFecha.setDate(nuevaFecha.getDate() + 30);
        
        const nuevaFechaStr = nuevaFecha.toISOString().split('T')[0];
        await updateDoc(doc(db, "suscripciones", id), { fechaPago: nuevaFechaStr });
        showBootstrapAlert('alertContainer', `¡Pago registrado! Nuevo vencimiento: ${nuevaFechaStr}`, 'success');
        cargarSuscripciones(uidUsuarioActual);
    } catch (error) { console.error("Error pago:", error); }
};

// Helpers generales
function actualizarKPIs(total, maxGasto, totalRecurrentes) {
    totalGastoElement.innerText = "$ " + total.toLocaleString('es-CL');
    totalGastoElement.setAttribute('data-valor-real', total);
    mayorGastoMonto.innerText = "$ " + maxGasto.monto.toLocaleString('es-CL');
    mayorGastoNombre.innerText = maxGasto.nombre;
    cantidadSuscripciones.innerText = totalRecurrentes;
    actualizarBarraProgreso(total);
}

window.exportarCSV = () => {
    if (!todosLosGastos.length) { showBootstrapAlert('alertContainer', 'Sin datos', 'warning'); return; }

    function csvSafe(val) {
        if (val === undefined || val === null) return '';
        const s = String(val).replace(/;/g, ' ').replace(/\r?\n/g, ' ');
        // If contains quotes, double them
        const escaped = s.includes('"') ? s.replace(/"/g, '""') : s;
        // Wrap in quotes if it contains separator or quotes
        if (/[;"\n,]/.test(escaped)) return `"${escaped}"`;
        return escaped;
    }

    const headers = ['Nombre', 'Monto', 'Categoría', 'Fecha', 'Prioridad', 'Tipo'];
    let csv = headers.join(';') + '\n';

    todosLosGastos.forEach(r => {
        const nombre = csvSafe(r.nombre || '');
        const monto = (r.monto === undefined || r.monto === null) ? '' : Number(r.monto);
        const categoria = csvSafe(r.categoria || '');
        const fecha = csvSafe(r.fechaPago || '');
        const prioridad = csvSafe(r.prioridad || '');
        const tipo = csvSafe(r.tipo || '');

        csv += `${nombre};${monto};${categoria};${fecha};${prioridad};${tipo}\n`;
    });

    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const now = new Date().toISOString().slice(0,10);
    link.download = `Finanzas-${now}.csv`;
    document.body.appendChild(link); link.click(); document.body.removeChild(link);
};

window.filtrarPor = (criterio) => {
    let f = [];
    if (criterio === 'Todos') f = todosLosGastos;
    else if (criterio === 'Suscripción') f = todosLosGastos.filter(i => i.tipo === "Suscripción");
    else if (criterio === 'PrioridadAlta') f = todosLosGastos.filter(i => i.prioridad === "Alta");
    else f = todosLosGastos.filter(i => i.categoria === criterio);
    renderizarLista(f);
    document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');
};

function calcularDiasRestantes(f) {
    const dif = new Date(f) - new Date();
    return Math.ceil(dif / (1000 * 60 * 60 * 24));
}

function generarGrafico(datos) {
    const dCat = {};
    datos.forEach(d => dCat[d.categoria] = (dCat[d.categoria] || 0) + Number(d.monto));
    const ctx = document.getElementById('graficoGastos').getContext('2d');
    if (miGrafico) miGrafico.destroy();
    miGrafico = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(dCat),
            datasets: [{ data: Object.values(dCat), backgroundColor: ['#6366f1','#ec4899','#06b6d4','#10b981','#f59e0b', '#8b5cf6'], borderWidth: 0 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { boxWidth: 10, usePointStyle: true } } }, cutout: '70%' }
    });
}

function actualizarBarraProgreso(total) {
    if (presupuestoUsuario <= 0) { barraProgreso.style.width = "0%"; return; }
    const p = (total / presupuestoUsuario) * 100;
    barraProgreso.style.width = (p > 100 ? 100 : p) + "%";
    if(p >= 100) { barraProgreso.style.background = "var(--danger)"; alertaPresupuesto.innerText = "⚠️ Excedido"; }
    else if(p >= 80) { barraProgreso.style.background = "var(--warning)"; alertaPresupuesto.innerText = "⚠️ Cuidado"; }
    else { barraProgreso.style.background = "var(--success)"; alertaPresupuesto.innerText = ""; }
}

btnEditarPresupuesto.addEventListener('click', async (e) => {
    e.preventDefault();
    let n = prompt("Nuevo presupuesto:", presupuestoUsuario);
    if(n) {
        n = Number(n.replace(/\./g, '').replace(/,/g, ''));
        if(!isNaN(n)) { await setDoc(doc(db, "usuarios", uidUsuarioActual), { presupuesto: n }, { merge: true }); cargarDatosUsuario(uidUsuarioActual); }
    }
});

window.eliminarSuscripcion = async (id) => { if(confirm("¿Eliminar?")) { await deleteDoc(doc(db, "suscripciones", id)); cargarSuscripciones(uidUsuarioActual); }};
btnLogout.addEventListener('click', async () => await signOut(auth));