import { auth } from "./firebase.js";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const formulario = document.getElementById('formLogin');
const mensajeError = document.getElementById('mensajeError');
const btnOlvide = document.getElementById('btnOlvide');
const alertContainer = 'alertContainer';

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

// --- 1. INICIO DE SESIÓN ---
formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const correo = document.getElementById('correo').value;
    const password = document.getElementById('password').value;

    try {
        const credenciales = await signInWithEmailAndPassword(auth, correo, password);
        
        console.log("Usuario logueado:", credenciales.user.email);

        window.location.href = "panel.html";

    } catch (error) {
        console.error(error);
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
            mostrarError("Correo o contraseña incorrectos.");
        } else if (error.code === 'auth/too-many-requests') {
            mostrarError("Demasiados intentos fallidos. Intente más tarde.");
        } else {
            mostrarError("Error al ingresar: " + error.message);
        }
    }
});

// --- 2. CONTRASEÑA OLVIDADA ---
btnOlvide.addEventListener('click', async (e) => {
    e.preventDefault();
    const correo = document.getElementById('correo').value;

    if (!correo) {
        mostrarError("Por favor, escribe tu correo en la casilla para restablecer la contraseña.");
        return;
    }

    try {
        await sendPasswordResetEmail(auth, correo);
        showBootstrapAlert(alertContainer, `Se ha enviado un correo a ${correo} para restablecer tu contraseña.`, 'success');
    } catch (error) {
        console.error(error);
        mostrarError("Error al enviar correo: " + error.message);
    }
});

function mostrarError(mensaje) {
    mensajeError.innerText = mensaje;
    mensajeError.style.display = 'block';
}