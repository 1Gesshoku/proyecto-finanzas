import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const nombreUsuario = document.getElementById('nombreUsuario');
const avatarInicial = document.getElementById('avatarInicial');
const listaMeses = document.getElementById('listaMeses');
let miGraficoHistorial = null;

// 1. Auth
onAuthStateChanged(auth, (user) => {
    if (user) {
        const nombre = user.displayName || user.email.split('@')[0];
        nombreUsuario.innerText = nombre;
        avatarInicial.innerText = nombre.charAt(0).toUpperCase();
        cargarHistorial(user.uid);
    } else {
        window.location.href = "index.html";
    }
});

// 2. Cargar y Procesar Datos
async function cargarHistorial(uid) {
    try {
        const q = query(collection(db, "suscripciones"), where("uid", "==", uid));
        const snapshot = await getDocs(q);
        
        const gastosPorMes = {};
        const conteoPorMes = {};

        snapshot.forEach(doc => {
            const data = doc.data();
            const fecha = data.fechaPago.substring(0, 7); 
            
            const monto = Number(data.monto);
            
            if (gastosPorMes[fecha]) {
                gastosPorMes[fecha] += monto;
                conteoPorMes[fecha]++;
            } else {
                gastosPorMes[fecha] = monto;
                conteoPorMes[fecha] = 1;
            }
        });

        renderizarReporte(gastosPorMes, conteoPorMes);

    } catch (error) {
        console.error(error);
        listaMeses.innerHTML = "";
        const p = document.createElement('p');
        p.textContent = 'Error al cargar historial.';
        listaMeses.appendChild(p);
    }
}

function renderizarReporte(gastosObj, conteoObj) {
    const mesesOrdenados = Object.keys(gastosObj).sort();
    
    listaMeses.innerHTML = "";
    const etiquetasGrafico = [];
    const datosGrafico = [];

    mesesOrdenados.forEach(mesKey => {
        const [anio, mes] = mesKey.split('-');
        const fechaObj = new Date(anio, mes - 1);
        const nombreMes = fechaObj.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
        
        const total = gastosObj[mesKey];
        const cantidad = conteoObj[mesKey];

        etiquetasGrafico.push(nombreMes);
        datosGrafico.push(total);

        const fila = document.createElement('div');
        fila.style.cssText = "display: grid; grid-template-columns: 1fr 1fr 1fr; padding: 15px 10px; border-bottom: 1px solid #eee; align-items: center;";

        const colNombre = document.createElement('div');
        colNombre.style.textTransform = 'capitalize';
        colNombre.style.fontWeight = '500';
        colNombre.textContent = nombreMes;

        const colCantidad = document.createElement('div');
        colCantidad.style.textAlign = 'center';
        colCantidad.textContent = `${cantidad} mov.`;

        const colTotal = document.createElement('div');
        colTotal.style.textAlign = 'right';
        colTotal.style.fontWeight = '700';
        colTotal.style.color = 'var(--primary)';
        colTotal.textContent = `$ ${total.toLocaleString('es-CL')}`;

        fila.appendChild(colNombre);
        fila.appendChild(colCantidad);
        fila.appendChild(colTotal);
        listaMeses.appendChild(fila);
    });

    generarGraficoBarras(etiquetasGrafico, datosGrafico);
}

function generarGraficoBarras(labels, data) {
    const ctx = document.getElementById('graficoHistorial').getContext('2d');
    
    if (miGraficoHistorial) miGraficoHistorial.destroy();

    miGraficoHistorial = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Gastado ($)',
                data: data,
                backgroundColor: 'rgba(99, 102, 241, 0.5)',
                borderColor: '#6366f1',
                borderWidth: 2,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

document.getElementById('btnLogout').addEventListener('click', async () => await signOut(auth));