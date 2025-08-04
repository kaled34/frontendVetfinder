/**
 * index.js - Página principal de autenticación
 * CONECTADO A API - Reemplaza localStorage con llamadas HTTP
 */

const btnLogin = document.getElementById('btn-login'),
      btnRegister = document.getElementById('btn-register'),
      form = document.getElementById('auth-form'),
      formFields = document.getElementById('form-fields'),
      message = document.getElementById('message');

let mode = 'login';

/**
 * Obtiene el tipo de usuario seleccionado (tutor o especialista)
 */
function tipoSeleccionado() {
  return document.querySelector('input[name="userType"]:checked').value;
}

/**
 * Actualiza los campos del formulario según el modo (login o registro)
 */
function updateForm() {
  message.hidden = true;
  formFields.innerHTML =
    mode === 'login'
      ? `<input type="text" id="usuario" placeholder="Correo electrónico">
         <input type="password" id="contrasena" placeholder="Contraseña">`
      : `<input type="email" id="correo" placeholder="Correo electrónico" required>`;
}

/**
 * Evento para cambiar a modo login
 */
btnLogin.onclick = () => { 
  mode = 'login'; 
  btnLogin.classList.add('active'); 
  btnRegister.classList.remove('active'); 
  updateForm(); 
};

/**
 * Evento para cambiar a modo registro
 */
btnRegister.onclick = () => { 
  mode = 'register'; 
  btnRegister.classList.add('active'); 
  btnLogin.classList.remove('active'); 
  updateForm(); 
};

/**
 * Manejo del envío del formulario (login o registro)
 */

form.onsubmit = async (e) => {
  e.preventDefault();
  message.hidden = true;
  const tipo = tipoSeleccionado();

  // MODO REGISTRO - Redirigir a páginas de registro (sin cambios)
  if (mode === 'register') {
    const correo = document.getElementById('correo').value.trim().toLowerCase();
    if (!correo) {
      message.textContent = 'Por favor ingresa tu correo.';
      message.hidden = false;
      return;
    }

    // Guardar info temporalmente y redirigir
    localStorage.setItem('ultimoUsuario', JSON.stringify({ correo, tipo }));
    window.location.href = tipo === 'tutor'
      ? `registro-usuario/tutor.html?email=${encodeURIComponent(correo)}`
      : `registro-especialista/especialista.html?email=${encodeURIComponent(correo)}`;
    return;
  }

  // MODO LOGIN - Validar credenciales con API
  const usuario = document.getElementById('usuario').value.trim().toLowerCase();
  const contrasenaInput = document.getElementById('contrasena').value.trim();
  
  // Validar campos completos
  if (!usuario || !contrasenaInput) {
    message.textContent = 'Completa todos los campos';
    message.hidden = false;
    return;
  }

  console.log('🔍 Intentando login con API:', { usuario, tipo });

  try {
    // Llamada a la API para autenticar usuario
    const respuesta = await UsuarioAPI.login(usuario, contrasenaInput);
    
    if (respuesta.success) {
      console.log('✅ Login exitoso con API:', respuesta.data);
      
      // Verificar que el tipo de usuario coincida con la selección
      const tipoUsuarioAPI = respuesta.data.tipoUsuario; // "tutor" o "veterinario"
      const tipoEsperado = tipo === 'especialista' ? 'veterinario' : tipo;
      
      if (tipoUsuarioAPI !== tipoEsperado) {
        message.textContent = `Este usuario es ${tipoUsuarioAPI}, no ${tipo}`;
        message.hidden = false;
        return;
      }
      
      // Guardar sesión con datos del servidor
      SesionAPI.guardarSesion({
        id: respuesta.data.idUsuario,
        nombre: respuesta.data.nombre,
        apellidos: respuesta.data.apellidos,
        correo: respuesta.data.correo,
        tipo: tipoUsuarioAPI,
        idRol: respuesta.data.idRol
      });
      
      // Redirigir según tipo de usuario
      window.location.href = tipoUsuarioAPI === 'tutor'
        ? 'inicio-usuario/inicio.html'
        : 'perfil-especialista/perfil-especialista.html';
        
    } else {
      throw new Error(respuesta.message || 'Error en el login');
    }
    
  } catch (error) {
    console.error('❌ Error en login:', error);
    message.textContent = error.message === 'Credenciales incorrectas' 
      ? 'Usuario o contraseña incorrectos'
      : 'Error de conexión. Verifica que el servidor esté funcionando.';
    message.hidden = false;
  }
};

/**
 * Verificar si el servidor está disponible al cargar la página
 */
async function verificarConexionServidor() {
  try {
    const response = await fetch('http://3.233.74.16:7000/');
    if (!response.ok) {
      throw new Error('Servidor no disponible');
    }
    console.log('✅ Conexión con servidor establecida');
  } catch (error) {
    console.warn('⚠️ No se pudo conectar con el servidor:', error);
    // Podrías mostrar una advertencia al usuario si quieres
  }
}
// Inicializar formulario en modo login
updateForm();

// Verificar conexión con servidor al cargar
verificarConexionServidor();