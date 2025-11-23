// 1. Importamos nuestra configuración y las funciones de Firebase necesarias
import { auth, db } from "./firebase.js";
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// 2. Referencias a los elementos del HTML
const formulario = document.getElementById('formRegistro');
const mensajeError = document.getElementById('mensajeError');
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

// 3. Función principal al enviar el formulario
formulario.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nombre = document.getElementById('nombre').value;
    const correo = document.getElementById('correo').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validar que las contraseñas coincidan
    if (password !== confirmPassword) {
        mostrarError("Las contraseñas no coinciden.");
        return;
    }

    // Validar requisitos de contraseña (Min 8, 1 Mayús, 1 Minús, 1 Núm)
    const requisitosPassword = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    if (!requisitosPassword.test(password)) {
        mostrarError("La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.");
        return;
    }

    // --- CREACIÓN EN FIREBASE ---
    try {
        // 1. Crear usuario en Authentication
        const credencialUsuario = await createUserWithEmailAndPassword(auth, correo, password);
        const usuario = credencialUsuario.user;

        // 2. Actualizar el "Nombre" en el perfil de Auth (Auth solo guarda email/pass por defecto)
        await updateProfile(usuario, { displayName: nombre });

        // 3. Enviar correo de confirmación (HU1)
        await sendEmailVerification(usuario);

        // 4. Guardar datos extra en Firestore (Colección "usuarios")
        await setDoc(doc(db, "usuarios", usuario.uid), {
            nombre: nombre,
            correo: correo,
            fechaRegistro: new Date().toISOString(),
            presupuesto: 0
        });

        showBootstrapAlert(alertContainer, '¡Registro exitoso! Revisa tu correo para verificar la cuenta.', 'success');
        setTimeout(() => { window.location.href = 'index.html'; }, 900);

    } catch (error) {
        console.error(error);
        if (error.code === 'auth/email-already-in-use') {
            mostrarError("Este correo ya está registrado.");
        } else {
            mostrarError("Error al registrar: " + error.message);
        }
    }
});

// Función auxiliar para mostrar errores en pantalla
function mostrarError(mensaje) {
    mensajeError.innerText = mensaje;
    mensajeError.style.display = 'block';
}