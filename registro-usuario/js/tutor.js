// Configuración de la API
const API_BASE_URL = 'http://3.233.74.16:7000';

// Inicialización cuando carga la página
document.addEventListener('DOMContentLoaded', function() {
  // Prellenar email si viene como parámetro
  prellenarEmail();
  
  // Configurar formulario de registro
  configurarFormularioRegistro();
});

/**
 * Prellenar email si viene como parámetro en la URL
 */
function prellenarEmail() {
  const params = new URLSearchParams(location.search);
  const emailParam = params.get('email');
  
  if (emailParam) {
    document.getElementById('email').value = emailParam;
  }
}

/**
 * Configurar el formulario de registro del tutor
 */
function configurarFormularioRegistro() {
  const form = document.getElementById('tutorForm');
  
  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    // Obtener valores del formulario
    const email = document.getElementById('email').value.trim().toLowerCase();
    const nombre = document.getElementById('nombre').value.trim();
    const apellidos = document.getElementById('apellidos').value.trim();
    const telefono = document.getElementById('telefono').value.trim();
    const password = document.getElementById('password').value;
    const calle = document.getElementById('calle').value;

    // Validar campos obligatorios
    if (!validarCampos(email, nombre, password, calle)) {
      return;
    }

    // Validar formato de email
    if (!validarEmail(email)) {
      return;
    }

    // Intentar registro con API
    await procesarRegistro(email, nombre, apellidos, telefono, password, calle);
  });
}

/**
 * Validar campos obligatorios
 */
function validarCampos(email, nombre, password, calle) {
  if (!email || !nombre || !password || !calle) {
    alert('Por favor, completa todos los campos obligatorios.');
    return false;
  }
  return true;
}

/**
 * Validar formato de email
 */
function validarEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    alert('Por favor, ingresa un correo electrónico válido.');
    return false;
  }
  return true;
}

/**
 * Procesar registro del tutor
 */
async function procesarRegistro(email, nombre, apellidos, telefono, password, calle) {
  // Preparar datos para la API con la estructura JSON requerida
  const datosUsuario = {
    nombre: nombre,
    apellidos: apellidos,
    fechaNacimiento: [1990, 1, 1], // Fecha por defecto
    correo: email,
    contrasena: password,
    telefono: parseInt(telefono) || 0,
    descripcion: null,
    cedula: Math.floor(Math.random() * 1000000000), // Generar cédula aleatoria
    idDireccion: 1 // Dirección por defecto
    // idRol se asigna automáticamente como 2 (tutor) en el backend
  };

  try {
    // Intentar registro con API
    const apiResponse = await registrarConAPI(datosUsuario);
    
    // Registro exitoso en la API
    console.log('✅ Usuario registrado en API:', apiResponse.data);
    
    // Guardar datos localmente como respaldo
    guardarDatosLocalmente(email, nombre, apellidos, telefono, password, calle, apiResponse.data.idUsuario);
    
    // Guardar información de sesión
    guardarSesion(email, apiResponse.data.idUsuario);
    
    // Confirmar y redirigir
    mostrarExitoYRedirigir();
    
  } catch (error) {
    console.error('❌ Error al registrar usuario:', error);
    
    // Fallback: usar localStorage si falla la API
    await manejarFallbackLocalStorage(email, nombre, apellidos, telefono, password, calle, error);
  }
}

/**
 * Registrar usuario con API
 */
async function registrarConAPI(datosUsuario) {
  const response = await fetch(`${API_BASE_URL}/api/usuarios/tutor`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(datosUsuario)
  });

  const apiResponse = await response.json();

  if (!response.ok) {
    throw new Error(apiResponse.message || 'Error al registrar usuario');
  }

  if (!apiResponse.success) {
    throw new Error(apiResponse.message || 'Error al registrar usuario');
  }

  return apiResponse;
}

/**
 * Guardar datos localmente como respaldo
 */
function guardarDatosLocalmente(email, nombre, apellidos, telefono, password, calle, idUsuario = null) {
  const userData = {
    correo: email,
    nombre: nombre,
    apellidos: apellidos,
    telefono: telefono,
    password: password,
    calle: calle,
    fechaRegistro: new Date().toISOString()
  };

  // Si viene del servidor, agregar el ID
  if (idUsuario) {
    userData.idUsuario = idUsuario;
  }

  const storageKey = 'register-tutor-' + email;
  localStorage.setItem(storageKey, JSON.stringify(userData));
}

/**
 * Guardar información de sesión
 */
function guardarSesion(email, idUsuario = null) {
  const sessionInfo = {
    tipo: 'tutor',
    correo: email
  };

  // Si viene del servidor, agregar el ID
  if (idUsuario) {
    sessionInfo.id = idUsuario;
  }

  localStorage.setItem('ultimoUsuario', JSON.stringify(sessionInfo));
}

/**
 * Mostrar mensaje de éxito y redirigir
 */
function mostrarExitoYRedirigir() {
  alert('¡Registro exitoso! Serás redirigido a tu perfil.');
  window.location.href = '../perfil-tutor/perfil-tutor.html';
}

/**
 * Manejar fallback con localStorage cuando falla la API
 */
async function manejarFallbackLocalStorage(email, nombre, apellidos, telefono, password, calle, error) {
  console.log('⚠️ Cayendo al método original (localStorage)');
  
  // Verificar si el usuario ya existe en localStorage
  const existingUser = localStorage.getItem('register-tutor-' + email);
  if (existingUser) {
    alert('Ya existe un usuario registrado con este correo electrónico.');
    return;
  }

  // Guardar datos localmente
  guardarDatosLocalmente(email, nombre, apellidos, telefono, password, calle);
  
  // Guardar sesión sin ID del servidor
  guardarSesion(email);

  // Mostrar mensaje de advertencia pero continuar
  alert(`Advertencia: ${error.message}\n\nSe ha guardado localmente. ¡Registro exitoso! Serás redirigido a tu perfil.`);
  
  // Redirigir al perfil del tutor
  window.location.href = '../perfil-tutor/perfil-tutor.html';
}