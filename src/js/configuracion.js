import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut, updateProfile, updatePassword, deleteUser } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const nombreUsuario = document.getElementById('nombreUsuario');
const avatarInicial = document.getElementById('avatarInicial');
const inputNombre = document.getElementById('inputNombre');
const inputCorreo = document.getElementById('inputCorreo');

let usuarioActual = null;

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

// 1. Verificar Autenticación y Cargar Datos
onAuthStateChanged(auth, (user) => {
    if (user) {
        usuarioActual = user;
        const nombre = user.displayName || "";
        
        // Sidebar
        nombreUsuario.innerText = nombre || user.email;
        avatarInicial.innerText = (nombre || user.email).charAt(0).toUpperCase();

        // Formulario
        inputNombre.value = nombre;
        inputCorreo.value = user.email;
    } else {
        window.location.href = "index.html";
    }
});

// 2. Actualizar Perfil (Nombre)
document.getElementById('formPerfil').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nuevoNombre = inputNombre.value;

    try {
        await updateProfile(usuarioActual, { displayName: nuevoNombre });
        showBootstrapAlert('alertContainer', 'Perfil actualizado correctamente.', 'success');
        setTimeout(() => { location.reload(); }, 800);
    } catch (error) {
        console.error(error);
        showBootstrapAlert('alertContainer', 'Error al actualizar perfil.', 'danger');
    }
});

// 3. Cambiar Contraseña
document.getElementById('formPassword').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nuevaPass = document.getElementById('newPassword').value;

    const requisitosPassword = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
    if (!requisitosPassword.test(nuevaPass)) {
        showBootstrapAlert('alertContainer', 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.', 'danger');
        return;
    }

    try {
        await updatePassword(usuarioActual, nuevaPass);
        showBootstrapAlert('alertContainer', 'Contraseña cambiada. Por seguridad, inicia sesión de nuevo.', 'success');
        await signOut(auth);
        setTimeout(() => { window.location.href = 'index.html'; }, 900);
    } catch (error) {
        console.error(error);
        if(error.code === 'auth/requires-recent-login') {
            showBootstrapAlert('alertContainer', 'Por seguridad, debes cerrar sesión y volver a entrar para cambiar tu contraseña.', 'danger');
        } else {
            showBootstrapAlert('alertContainer', 'Error al cambiar contraseña: ' + error.message, 'danger');
        }
    }
});

// 4. Eliminar Cuenta (Zona de Peligro)
window.eliminarCuenta = async () => {
    const confirmacion = confirm("¿ESTÁS SEGURO? Esto borrará tu acceso y no podrás recuperar tu cuenta.");
    
    if(confirmacion) {
        const confirmacion2 = confirm("Última advertencia. ¿Borrar definitivamente?");
        if(confirmacion2) {
            try {
                await deleteUser(usuarioActual);
                showBootstrapAlert('alertContainer', 'Tu cuenta ha sido eliminada.', 'success');
                setTimeout(() => { window.location.href = 'index.html'; }, 900);
            } catch (error) {
                console.error(error);
                if(error.code === 'auth/requires-recent-login') {
                    showBootstrapAlert('alertContainer', 'Por seguridad, cierra sesión y vuelve a entrar para poder eliminar tu cuenta.', 'danger');
                } else {
                    showBootstrapAlert('alertContainer', 'No se pudo eliminar la cuenta.', 'danger');
                }
            }
        }
    }
};

// Logout Sidebar
document.getElementById('btnLogout').addEventListener('click', async () => await signOut(auth));