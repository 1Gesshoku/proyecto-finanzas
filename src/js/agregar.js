import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { collection, addDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const formAgregar = document.getElementById('formAgregar');
let usuarioActual = null;

// Helpers de validación y saneamiento
function sanitizeString(str, max = 100) {
    if (str === undefined || str === null) return '';
    return String(str).trim().replace(/[<>]/g, '').slice(0, max);
}

function isValidDateString(d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    const dt = new Date(d);
    return !isNaN(dt.getTime()) && dt.toISOString().startsWith(d);
}

function validateSuscripcion({ nombre, monto, periodo, fecha, categoria, tag }) {
    const n = sanitizeString(nombre, 100);
    if (!n) return { ok: false, msg: 'El nombre es obligatorio.' };

    if (!isFinite(monto) || isNaN(monto)) return { ok: false, msg: 'Monto inválido.' };
    if (monto < 0) return { ok: false, msg: 'El monto debe ser positivo.' };
    if (monto > 1e9) return { ok: false, msg: 'El monto es demasiado grande.' };

    const p = sanitizeString(periodo, 30);
    if (!p) return { ok: false, msg: 'Período inválido.' };

    if (!isValidDateString(fecha)) return { ok: false, msg: 'Fecha inválida. Usa formato YYYY-MM-DD.' };

    const c = sanitizeString(categoria, 50);
    if (!c) return { ok: false, msg: 'Categoría inválida.' };

    const t = sanitizeString(tag, 50);

    return { ok: true, data: { nombre: n, monto, periodo: p, fecha, categoria: c, tag: t } };
}

// Mostrar alertas con estilo Bootstrap
function showBootstrapAlert(containerId, message, type = 'success') {
    const container = document.getElementById(containerId);
    if (!container) { window.alert(message); return; }
    // Limpiar alertas previas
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
    // Auto-dismiss
    setTimeout(() => {
        try { const bsAlert = bootstrap.Alert.getOrCreateInstance(wrapper); bsAlert.close(); } catch(e) { wrapper.remove(); }
    }, 5000);
}

// 1. VERIFICAR AUTENTICACIÓN
onAuthStateChanged(auth, (user) => {
    if (user) {
        usuarioActual = user;
    } else {
        // Si no está logueado, pa' fuera
        window.location.href = "index.html";
    }
});

// 2. GUARDAR DATOS (HU3)
formAgregar.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!usuarioActual) return;
    const nombre = document.getElementById('nombre').value;

    let montoInput = document.getElementById('monto').value;
    montoInput = montoInput.replace(/\./g, '').replace(/,/g, '');
    const monto = parseFloat(montoInput);

    const periodo = document.getElementById('periodo').value;
    const fecha = document.getElementById('fecha').value;
    const categoria = document.getElementById('categoria').value;
    const tag = document.getElementById('tag').value;
    const quiereNotificacion = !!document.getElementById('notificacion').checked;

    const check = validateSuscripcion({ nombre, monto, periodo, fecha, categoria, tag });
    if (!check.ok) {
            showBootstrapAlert('alertContainer', check.msg, 'danger');
        return;
    }

    const safe = check.data;

    try {
        await addDoc(collection(db, "suscripciones"), {
            uid: usuarioActual.uid,
            nombre: safe.nombre,
            monto: Number(safe.monto),
            periodo: safe.periodo,
            fechaPago: safe.fecha,
            categoria: safe.categoria,
            tags: [safe.tag],
            notificaciones: quiereNotificacion,
            fechaCreacion: new Date().toISOString()
        });

            showBootstrapAlert('alertContainer', '¡Suscripción guardada con éxito!', 'success');
            setTimeout(() => { window.location.href = 'panel.html'; }, 900);

    } catch (error) {
        console.error("Error al guardar:", error);
            showBootstrapAlert('alertContainer', 'Hubo un error al guardar la suscripción.', 'danger');
    }
});