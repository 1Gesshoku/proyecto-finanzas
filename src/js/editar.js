import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const formEditar = document.getElementById('formEditar');
const mensajeCarga = document.getElementById('mensajeCarga');

// Helpers de validación y saneamiento (coinciden con agregar.js)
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
    setTimeout(() => {
        try { const bsAlert = bootstrap.Alert.getOrCreateInstance(wrapper); bsAlert.close(); } catch(e) { wrapper.remove(); }
    }, 5000);
}

// 1. OBTENER ID DE LA SUSCRIPCIÓN A EDITAR
const params = new URLSearchParams(window.location.search);
const idDoc = params.get('id');

let usuarioActual = null;

// 2. VERIFICAR SESIÓN
onAuthStateChanged(auth, async (user) => {
    if (user) {
        usuarioActual = user;
        if(idDoc) {
            cargarDatosSuscripcion(idDoc);
        } else {
            showBootstrapAlert('alertContainer', 'No se especificó ninguna suscripción.', 'danger');
            setTimeout(() => { window.location.href = 'panel.html'; }, 900);
        }
    } else {
        window.location.href = "index.html";
    }
});

// 3. CARGAR DATOS DE LA SUSCRIPCIÓN
async function cargarDatosSuscripcion(id) {
    try {
        const docRef = doc(db, "suscripciones", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();

            if(data.uid !== usuarioActual.uid) {
                showBootstrapAlert('alertContainer', 'No tienes permiso para editar esto.', 'danger');
                setTimeout(() => { window.location.href = 'panel.html'; }, 900);
                return;
            }

            document.getElementById('nombre').value = data.nombre;
            document.getElementById('monto').value = data.monto;
            document.getElementById('periodo').value = data.periodo;
            document.getElementById('fecha').value = data.fechaPago;
            document.getElementById('categoria').value = data.categoria;
            
            if(data.tags && data.tags.length > 0) {
                document.getElementById('tag').value = data.tags[0];
            }

            document.getElementById('notificacion').checked = data.notificaciones;

            mensajeCarga.style.display = 'none';
            formEditar.style.display = 'block';

        } else {
            showBootstrapAlert('alertContainer', 'La suscripción no existe.', 'danger');
            setTimeout(() => { window.location.href = 'panel.html'; }, 900);
        }
    } catch (error) {
        console.error("Error al cargar:", error);
        mensajeCarga.innerText = "Error al cargar datos.";
    }
}

// 4. GUARDAR CAMBIOS
formEditar.addEventListener('submit', async (e) => {
    e.preventDefault();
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
        const docRef = doc(db, 'suscripciones', idDoc);

        await updateDoc(docRef, {
            nombre: safe.nombre,
            monto: Number(safe.monto),
            periodo: safe.periodo,
            fechaPago: safe.fecha,
            categoria: safe.categoria,
            tags: [safe.tag],
            notificaciones: quiereNotificacion
        });

        showBootstrapAlert('alertContainer', '¡Suscripción actualizada correctamente!', 'success');
        setTimeout(() => { window.location.href = 'panel.html'; }, 900);

    } catch (error) {
        console.error('Error al actualizar:', error);
        showBootstrapAlert('alertContainer', 'Error al guardar los cambios.', 'danger');
    }
});