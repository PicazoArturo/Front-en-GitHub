// URL base de tu backend (Asegúrate de que coincida con el puerto de tu servidor Express)
const API_BASE_URL = "http://localhost:3000/api"; 

// Claves de localStorage
const LS_LOGIN_KEY = 'userLogin';
const LS_PASSWORD_KEY = 'userPassword';

// Elementos del DOM
const loginBtn = document.getElementById('loginBtn');
const loginModal = document.getElementById('loginModal');
const closeModal = document.getElementById('closeModal');
const formLogin = document.getElementById('formLogin');
const userNameSpan = document.getElementById('userName');

// Variables de estado
let isLoggedIn = false;
let currentUserName = '';

// --- Funciones de SweetAlert2 (Reemplazo de alert()) ---

/**
 * Muestra un mensaje de éxito usando SweetAlert2.
 * @param {string} title - Título del modal.
 * @param {string} text - Contenido del mensaje.
 */
function showSuccess(title, text) {
    Swal.fire({
        icon: 'success',
        title: title,
        text: text,
        confirmButtonText: 'Aceptar',
        timer: 3000,
        timerProgressBar: true
    });
}

/**
 * Muestra un mensaje de error usando SweetAlert2.
 * @param {string} title - Título del modal.
 * @param {string} text - Contenido del mensaje.
 */
function showError(title, text) {
    Swal.fire({
        icon: 'error',
        title: title,
        text: text,
        confirmButtonText: 'Entendido'
    });
}


// --- Lógica del Modal ---

// Abrir Modal al hacer clic en el botón de candado
loginBtn.addEventListener('click', () => {
    if (isLoggedIn) {
        // Si el usuario está logueado, se hace logout
        logoutUser();
    } else {
        // Si no está logueado, se abre el modal de login
        loginModal.style.display = 'block';
        document.getElementById('login').focus();
    }
});

// Cerrar Modal con el botón 'x'
closeModal.addEventListener('click', () => {
    loginModal.style.display = 'none';
});

// Cerrar Modal al hacer clic fuera de él
window.addEventListener('click', (event) => {
    if (event.target === loginModal) {
        loginModal.style.display = 'none';
    }
});

// --- Lógica de Autenticación y LocalStorage ---

/**
 * Guarda el login y la contraseña en localStorage.
 * @param {string} cuenta - Nombre de usuario.
 * @param {string} contrasena - Contraseña.
 */
function saveCredentials(cuenta, contrasena) {
    try {
        localStorage.setItem(LS_LOGIN_KEY, cuenta);
        // **ADVERTENCIA DE SEGURIDAD:** Guardar la contraseña en localStorage es INSEGURO. 
        // Solo para propósitos de este ejercicio. En producción, usa tokens o sesiones.
        localStorage.setItem(LS_PASSWORD_KEY, contrasena);
    } catch (e) {
        console.error("Error al guardar en localStorage:", e);
    }
}

/**
 * Carga las credenciales guardadas si existen.
 */
function loadCredentials() {
    const savedLogin = localStorage.getItem(LS_LOGIN_KEY);
    const savedPassword = localStorage.getItem(LS_PASSWORD_KEY);

    if (savedLogin) {
        // Precargar el campo de login si existe
        document.getElementById('login').value = savedLogin;
        
        // Si tienes la contraseña guardada, podrías intentar un autologin, 
        // pero por ahora solo precargaremos la cuenta. 
        // Para este ejercicio, guardamos y recuperamos la cuenta y la contraseña
        // para que la función handleLoginResponse tenga la contraseña si se necesitara.
        // Pero el *autologin* no es parte del requerimiento, solo guardar.
    }
}


/**
 * Elimina las credenciales de localStorage.
 */
function removeCredentials() {
    localStorage.removeItem(LS_LOGIN_KEY);
    localStorage.removeItem(LS_PASSWORD_KEY);
}


/**
 * Actualiza la UI para reflejar el estado de autenticación.
 */
function updateUI() {
    if (isLoggedIn) {
        userNameSpan.textContent = `Hola, ${currentUserName}`;
        loginBtn.innerHTML = '<span class="login-icon">🔓</span>'; // Candado abierto para salir
        loginBtn.title = 'Logout';
        // Muestra el mensaje de éxito usando SweetAlert2
        showSuccess('¡Bienvenido!', `Acceso concedido para el usuario ${currentUserName}.`);
    } else {
        userNameSpan.textContent = '';
        loginBtn.innerHTML = '<span class="login-icon">🔒</span>'; // Candado cerrado para entrar
        loginBtn.title = 'Login';
        // Muestra el mensaje de cierre de sesión usando SweetAlert2
        if (currentUserName !== '') {
            showSuccess('Sesión Cerrada', 'Has cerrado la sesión correctamente.');
        }
    }
}

/**
 * Procesa la respuesta de la API y maneja el estado del usuario.
 * @param {object} data - Respuesta de la API.
 * @param {string} cuenta - Cuenta ingresada.
 * @param {string} contrasena - Contraseña ingresada. <-- ¡Nuevo parámetro!
 */
function handleLoginResponse(data, cuenta, contrasena) {
    // Si el login fue exitoso (código 200 y mensaje de permiso)
    if (data.mensaje === "Acceso permitido") {
        isLoggedIn = true;
        currentUserName = cuenta;
        loginModal.style.display = 'none';
        
        // **NUEVA LÓGICA:** Guardar credenciales si el login es correcto
        saveCredentials(cuenta, contrasena); 

        updateUI();
    // Si hay un error (código 400/401 y mensaje de error)
    } else if (data.error) {
        showError('Error de Credenciales', data.error);
        // Opcional: Si falla, asegúrate de que no haya credenciales guardadas
        removeCredentials();
    } else {
        showError('Error Desconocido', 'Hubo un problema al intentar iniciar sesión.');
        removeCredentials();
    }
}

/**
 * Cierra la sesión del usuario.
 */
function logoutUser() {
    // **NUEVA LÓGICA:** Eliminar credenciales al cerrar sesión
    removeCredentials(); 

    isLoggedIn = false;
    currentUserName = '';
    updateUI();
}

/**
 * Realiza la petición de login a la API.
 * @param {string} cuenta - Nombre de usuario.
 * @param {string} contrasena - Contraseña.
 */
async function apiLogin(cuenta, contrasena) {
    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ cuenta, contrasena }),
        });

        const data = await response.json();
        
        // Maneja la respuesta de la API (incluyendo errores HTTP)
        // Se pasa la contraseña para poder guardarla si el login es exitoso
        handleLoginResponse(data, cuenta, contrasena); // <-- ¡Contraseña añadida!

    } catch (error) {
        console.error('Error al conectar con el servidor:', error);
        // Muestra el error de conexión usando SweetAlert2
        showError(
            'Error de Conexión', 
            `No se pudo conectar con el servidor en ${API_BASE_URL}. Asegúrate de que el backend (Node/Express) esté corriendo.`
        );
    }
}

// Escucha el envío del formulario
formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const cuenta = document.getElementById('login').value.trim();
    const contrasena = document.getElementById('password').value.trim();

    // Llama a la función de login
    apiLogin(cuenta, contrasena);

    // Limpia los campos después de la petición
    document.getElementById('login').value = '';
    document.getElementById('password').value = '';
});

// Inicializa el estado de la UI y carga credenciales
document.addEventListener('DOMContentLoaded', () => {
    // **NUEVA LÓGICA:** Cargar credenciales al inicio
    loadCredentials(); 
    updateUI(); 
});