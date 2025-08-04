// Variables globales
let mascotas = [];
let indiceMascotaActual = 0;
let modoEdicionUsuario = false;
let modoEdicionMascota = false;
let datosOriginalesUsuario = {};
let datosOriginalesMascota = {};
let imagenMascotaSeleccionada = null;

// Variables para citas del tutor
let citasTutor = [];
let filtroTutorActual = 'todas';

// Variable para almacenar ID del usuario actual
let idUsuarioActual = null;

// Configuración de la API
const API_BASE_URL = 'http://3.233.74.16:7000';

// Referencias DOM
const tabDatos = document.getElementById("tab-datos");
const tabMascota = document.getElementById("tab-mascota");
const tabCitas = document.getElementById("tab-citas");
const seccionDatos = document.getElementById("seccion-datos");
const seccionMascota = document.getElementById("seccion-mascota");
const seccionCitas = document.getElementById("seccion-citas");
const form = document.getElementById("form-datos");

// Referencias DOM - Usuario
const btnEditarUsuario = document.getElementById("editar-perfil");
const btnGuardarUsuario = document.getElementById("guardar-cambios");

// Referencias DOM - Mascotas
const mascotaCont = document.getElementById("mascota-contenedor");
const mascotaVacia = document.getElementById("mascota-vacia");
const btnAnterior = document.getElementById("btn-anterior");
const btnSiguiente = document.getElementById("btn-siguiente");
const indicadorPosicion = document.getElementById("indicador-posicion");

// Referencias DOM - Botones mascota
const btnEditarMascota = document.getElementById("btn-editar-mascota");
const btnGuardarMascota = document.getElementById("btn-guardar-mascota");
const btnCancelarMascota = document.getElementById("btn-cancelar-mascota");
const btnEliminarMascota = document.getElementById("btn-eliminar-mascota");
const btnAgregarMascota = document.getElementById("btn-agregar-otra-mascota");
const btnNuevaMascota = document.getElementById("btn-nueva-mascota");

// Inicialización principal
document.addEventListener("DOMContentLoaded", () => {
  const infoUsuario = verificarAutenticacion();
  if (!infoUsuario) return;
  
  cargarDatosUsuario();
  configurarPestanas();
  configurarEdicionUsuario();
  configurarGuardadoUsuario();
  migrarDatosMascota();
  cargarMascotas();
  configurarNavegacionMascotas();
  configurarEdicionMascota();
  configurarModalImagen();
  configurarBotonesMascota();
  
  // Verificar si viene de registro nuevo
  verificarRegistroNuevo();
  
  // Inicializar sistema de citas
  inicializarSistemaCitasTutor();
});

/**
 * Verificar autenticación del usuario
 */
function verificarAutenticacion() {
  const info = JSON.parse(localStorage.getItem("ultimoUsuario"));
  if (!info || info.tipo !== "tutor") {
    alert("No estás logueado correctamente.");
    window.location.href = "../login/login.html";
    return null;
  }
  
  if (!info.idUsuario) {
    console.warn("⚠️ ID de usuario no encontrado en la sesión");
    // Intentar obtener ID desde otros campos si es posible
    // Si no es posible, se puede mantener el funcionamiento con localStorage
  }
  
  return info;
}

/**
 * NUEVA FUNCIÓN: Obtener ID de usuario por correo desde la API
 */
async function obtenerIdUsuarioPorCorreo(correo) {
  console.log(`📧 Obteniendo ID para correo: ${correo}`);
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/usuarios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }

    const apiResponse = await response.json();

    if (!apiResponse.success || !Array.isArray(apiResponse.data)) {
      throw new Error('Respuesta inválida de la API');
    }

    const usuario = apiResponse.data.find(u => 
      u.correo && u.correo.toLowerCase() === correo.toLowerCase()
    );

    if (!usuario) {
      throw new Error(`Usuario no encontrado: ${correo}`);
    }

    console.log("✅ Usuario encontrado:", usuario);
    return usuario.idUsuario;

  } catch (error) {
    console.error('❌ Error al buscar usuario por correo:', error);
    throw error;
  }
}

/**
 * Cargar datos del usuario - ACTUALIZADA CON API
 */
async function cargarDatosUsuario() {
  const info = verificarAutenticacion();
  if (!info) return;

  try {
    // Si tenemos ID del usuario guardado, usarlo
    if (info.idUsuario) {
      idUsuarioActual = info.idUsuario;
      console.log(`✅ ID de usuario obtenido del localStorage: ${idUsuarioActual}`);
    } else {
      console.log('ℹ️ ID de usuario no encontrado en localStorage');
      // NUEVA IMPLEMENTACIÓN: Obtener ID por correo si no lo tenemos
      try {
        idUsuarioActual = await obtenerIdUsuarioPorCorreo(info.correo);
        console.log(`✅ ID de usuario obtenido por correo: ${idUsuarioActual}`);
      } catch (error) {
        console.error('❌ No se pudo obtener ID por correo:', error);
      }
    }

    // Cargar datos básicos desde localStorage
    const correo = document.getElementById("correo");
    const nombre = document.getElementById("nombre");
    const apellidos = document.getElementById("apellidos");
    const telefono = document.getElementById("telefono");
    const calle = document.getElementById("calle");

    if (correo) correo.value = info.correo || "";
    if (nombre) nombre.value = info.nombre || "";
    if (apellidos) apellidos.value = info.apellidos || "";
    if (telefono) telefono.value = info.telefono || "";
    if (calle) calle.value = info.calle || "";

    // Si tenemos ID del usuario, intentar cargar datos actualizados desde API
    if (idUsuarioActual) {
      try {
        const response = await fetch(`${API_BASE_URL}/api/usuarios/${idUsuarioActual}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        });

        if (response.ok) {
          const apiResponse = await response.json();
          if (apiResponse.success && apiResponse.data) {
            const usuario = apiResponse.data;
            
            // Actualizar campos con datos de la API
            if (nombre) nombre.value = usuario.nombre || info.nombre || "";
            if (apellidos) apellidos.value = usuario.apellidos || info.apellidos || "";
            if (telefono) telefono.value = usuario.telefono || info.telefono || "";
            
            console.log('✅ Datos del usuario cargados desde API');
          }
        }
      } catch (error) {
        console.log('ℹ️ No se pudieron cargar datos desde API, usando localStorage:', error.message);
      }
    }

  } catch (error) {
    console.error('❌ Error al cargar datos del usuario:', error);
  }
}

/**
 * Configurar navegación entre pestañas - ACTUALIZADA PARA INCLUIR CITAS
 */
function configurarPestanas() {
  tabDatos.onclick = () => {
    activarTab(tabDatos, seccionDatos);
  };
  
  tabMascota.onclick = () => {
    activarTab(tabMascota, seccionMascota);
  };
  
  tabCitas.onclick = () => {
    activarTab(tabCitas, seccionCitas);
    cargarCitasTutor(); // Cargar citas al abrir la pestaña
  };
  
  function activarTab(tabActivo, seccionActiva) {
    // Remover active de todos
    [tabDatos, tabMascota, tabCitas].forEach(tab => tab.classList.remove("active"));
    [seccionDatos, seccionMascota, seccionCitas].forEach(seccion => seccion.classList.add("oculto"));
    
    // Activar seleccionado
    tabActivo.classList.add("active");
    seccionActiva.classList.remove("oculto");
  }
}

/**
 * Configurar edición de perfil de usuario
 */
function configurarEdicionUsuario() {
  btnEditarUsuario.onclick = () => {
    const inputs = form.querySelectorAll("input, select");

    if (!modoEdicionUsuario) {
      datosOriginalesUsuario = {};
      inputs.forEach(input => {
        datosOriginalesUsuario[input.id] = input.value;
        if (input.id !== "correo") {
          input.disabled = false;
          input.removeAttribute("readonly");
        }
      });
      btnGuardarUsuario.classList.remove("oculto");
      btnEditarUsuario.textContent = "CANCELAR";
      modoEdicionUsuario = true;
    } else {
      inputs.forEach(input => {
        input.value = datosOriginalesUsuario[input.id];
        input.disabled = true;
        if (input.tagName === "INPUT") input.setAttribute("readonly", "true");
      });
      btnGuardarUsuario.classList.add("oculto");
      btnEditarUsuario.textContent = "EDITAR PERFIL";
      modoEdicionUsuario = false;
    }
  };
}

/**
 * Configurar guardado de cambios del usuario - CONECTADO A API
 */
function configurarGuardadoUsuario() {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const info = verificarAutenticacion();
    if (!info || !idUsuarioActual) {
      alert('❌ Error: No se pudo identificar el usuario actual');
      return;
    }

    try {
      // Preparar datos para enviar a la API
      const datosActualizados = {
        idUsuario: idUsuarioActual,
        nombre: document.getElementById("nombre").value.trim(),
        apellidos: document.getElementById("apellidos").value.trim(),
        telefono: parseInt(document.getElementById("telefono").value.trim()) || 0,
        correo: document.getElementById("correo").value.trim(),
        // Campos requeridos que mantenemos igual
        contrasena: "password123", // Mantener contraseña existente (debería obtenerse del usuario actual)
        fechaNacimiento: [1990, 1, 1], // Fecha por defecto (se puede agregar campo después)
        descripcion: null,
        cedula: idUsuarioActual, // Usar el ID como cédula por defecto
        idDireccion: 1, // Dirección por defecto (se puede implementar después)
        idRol: 2 // Rol de tutor
      };

      // Llamada PUT a la API
      const response = await fetch(`${API_BASE_URL}/api/usuarios/${idUsuarioActual}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(datosActualizados)
      });

      const apiResponse = await response.json();

      if (!response.ok) {
        throw new Error(apiResponse.message || 'Error al actualizar datos');
      }

      if (!apiResponse.success) {
        throw new Error(apiResponse.message || 'Error al actualizar datos');
      }

      // Actualización exitosa
      alert("✅ Datos actualizados correctamente");

      // Deshabilitar campos después del guardado exitoso
      const inputs = form.querySelectorAll("input, select");
      inputs.forEach(input => {
        input.disabled = true;
        if (input.tagName === "INPUT") input.setAttribute("readonly", "true");
      });

      btnGuardarUsuario.classList.add("oculto");
      btnEditarUsuario.textContent = "EDITAR PERFIL";
      modoEdicionUsuario = false;

    } catch (error) {
      console.error('❌ Error al actualizar usuario:', error);
      alert(`Error al actualizar los datos: ${error.message}`);
    }
  };
}

/**
 * Migrar datos de mascota única a sistema de múltiples mascotas
 */
function migrarDatosMascota() {
  const info = verificarAutenticacion();
  if (!info) return;

  const mascotasExistentes = localStorage.getItem(`mascotas-${info.correo}`);
  if (mascotasExistentes) return;

  const mascotaAntigua = localStorage.getItem(`mascota-${info.correo}`);
  if (mascotaAntigua) {
    try {
      const mascota = JSON.parse(mascotaAntigua);
      mascota.id = Date.now();
      const arrayMascotas = [mascota];
      
      localStorage.setItem(`mascotas-${info.correo}`, JSON.stringify(arrayMascotas));
      localStorage.removeItem(`mascota-${info.correo}`);
      
      console.log("✅ Datos migrados exitosamente al nuevo formato");
    } catch (error) {
      console.error("❌ Error al migrar datos de mascota:", error);
    }
  }
}

/**
 * Cargar todas las mascotas del usuario desde la API
 * ACTUALIZADO: Ahora conecta con la API real del backend
 */
async function cargarMascotas() {
  const info = verificarAutenticacion();
  if (!info) return;

  try {
    // Obtener ID del usuario actual desde localStorage o API
    if (!idUsuarioActual && info.idUsuario) {
      idUsuarioActual = info.idUsuario;
    }

    // NUEVA IMPLEMENTACIÓN: Si no tenemos ID, obtenerlo por correo
    if (!idUsuarioActual) {
      console.warn('⚠️ No se pudo obtener el ID del usuario desde localStorage, obteniendo por correo...');
      try {
        idUsuarioActual = await obtenerIdUsuarioPorCorreo(info.correo);
        console.log(`✅ ID obtenido por correo: ${idUsuarioActual}`);
      } catch (error) {
        console.error('❌ No se pudo obtener ID por correo:', error);
        // Fallback a localStorage como respaldo
        cargarMascotasLocalStorage();
        return;
      }
    }

    // Llamar a la API para obtener mascotas del usuario
    console.log(`🐾 Cargando mascotas del usuario ID: ${idUsuarioActual}`);
    
    // IMPLEMENTACIÓN DIRECTA si MascotaAPI no está disponible
    let response;
    if (typeof MascotaAPI !== 'undefined' && MascotaAPI.obtenerMascotasUsuario) {
      response = await MascotaAPI.obtenerMascotasUsuario(idUsuarioActual);
    } else {
      // Llamada directa a la API
      const fetchResponse = await fetch(`${API_BASE_URL}/api/usuarios/${idUsuarioActual}/mascotas`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      response = await fetchResponse.json();
    }

    if (response.success && Array.isArray(response.data)) {
      // Convertir datos de la API al formato del frontend
      mascotas = response.data.map(mascotaAPI => convertirMascotaAPIAFrontend(mascotaAPI));
      
      console.log(`✅ Mascotas cargadas desde API: ${mascotas.length}`);
      
      // Sincronizar con localStorage como respaldo
      localStorage.setItem(`mascotas-${info.correo}`, JSON.stringify(mascotas));
    } else {
      console.log('ℹ️ No se encontraron mascotas en la API, usando localStorage');
      mascotas = [];
    }

  } catch (error) {
    console.error('❌ Error al cargar mascotas desde API:', error);
    console.log('ℹ️ Usando localStorage como fallback');
    
    // Fallback: usar localStorage si falla la API
    cargarMascotasLocalStorage();
    return;
  }

  // Mostrar mascotas en el interfaz
  if (mascotas.length === 0) {
    mostrarEstadoVacio();
  } else {
    indiceMascotaActual = 0;
    mostrarMascota();
  }
}

/**
 * Convertir mascota de formato API a formato frontend
 */
function convertirMascotaAPIAFrontend(mascotaAPI) {
  const mascotaConvertida = {
    id: mascotaAPI.idMascota,
    nombre: mascotaAPI.nombre || "",
    raza: mascotaAPI.raza || "",
    fecha: "",
    edad: 0, // CORREGIDO: Inicializar como número entero
    sexo: "Macho", // Valor por defecto
    especie: "Animal doméstico",
    imagen: null
  };

  // Procesar fecha de nacimiento
  if (mascotaAPI.fechaNacimiento) {
    try {
      // Si viene como array [año, mes, día]
      if (Array.isArray(mascotaAPI.fechaNacimiento)) {
        const [año, mes, dia] = mascotaAPI.fechaNacimiento;
        const fecha = new Date(año, mes - 1, dia); // mes - 1 porque Date usa 0-11
        mascotaConvertida.fecha = fecha.toISOString().split('T')[0];
        mascotaConvertida.edad = calcularEdadNumerica(fecha); // CORREGIDO: Usar función que retorna número
      } 
      // Si viene como string o timestamp
      else {
        const fecha = new Date(mascotaAPI.fechaNacimiento);
        mascotaConvertida.fecha = fecha.toISOString().split('T')[0];
        mascotaConvertida.edad = calcularEdadNumerica(fecha); // CORREGIDO: Usar función que retorna número
      }
    } catch (error) {
      console.warn('Error al procesar fecha de nacimiento:', error);
    }
  }

  // Procesar sexo
  if (mascotaAPI.idSexo !== undefined) {
    mascotaConvertida.sexo = mascotaAPI.idSexo === 1 ? "Macho" : "Hembra";
  }

  return mascotaConvertida;
}

/**
 * Calcular edad basada en fecha de nacimiento - VERSIÓN QUE RETORNA TEXTO
 */
function calcularEdad(fechaNacimiento) {
  if (!fechaNacimiento) return "";
  
  const hoy = new Date();
  const nacimiento = new Date(fechaNacimiento);
  const edadAnios = hoy.getFullYear() - nacimiento.getFullYear();
  const edadMeses = hoy.getMonth() - nacimiento.getMonth();
  
  if (edadAnios > 0) {
    return `${edadAnios} año${edadAnios !== 1 ? 's' : ''}`;
  } else if (edadMeses > 0) {
    return `${edadMeses} mes${edadMeses !== 1 ? 'es' : ''}`;
  } else {
    return "Menos de 1 mes";
  }
}

/**
 * NUEVA FUNCIÓN: Calcular edad numérica para campos de input
 */
function calcularEdadNumerica(fechaNacimiento) {
  if (!fechaNacimiento) return 0;
  
  const hoy = new Date();
  const nacimiento = new Date(fechaNacimiento);
  let edadAnios = hoy.getFullYear() - nacimiento.getFullYear();
  const diferenciaMeses = hoy.getMonth() - nacimiento.getMonth();
  
  // Ajustar si aún no ha cumplido años este año
  if (diferenciaMeses < 0 || (diferenciaMeses === 0 && hoy.getDate() < nacimiento.getDate())) {
    edadAnios--;
  }
  
  return Math.max(0, edadAnios); // Asegurar que no sea negativo
}

/**
 * Cargar mascotas desde localStorage (método de respaldo)
 */
function cargarMascotasLocalStorage() {
  const info = verificarAutenticacion();
  if (!info) return;

  const mascotasGuardadas = localStorage.getItem(`mascotas-${info.correo}`);
  mascotas = mascotasGuardadas ? JSON.parse(mascotasGuardadas) : [];
  
  // NUEVA IMPLEMENTACIÓN: Limpiar y normalizar datos al cargar desde localStorage
  mascotas = mascotas.map(mascota => {
    // Asegurar que la edad sea un número
    if (typeof mascota.edad === 'string') {
      // Si la edad contiene texto como "4 años", extraer solo el número
      const numeroEdad = parseInt(mascota.edad.toString().replace(/[^0-9]/g, ''));
      mascota.edad = isNaN(numeroEdad) ? 0 : numeroEdad;
    } else if (typeof mascota.edad !== 'number') {
      mascota.edad = 0;
    }
    
    return mascota;
  });
  
  // Guardar los datos normalizados
  localStorage.setItem(`mascotas-${info.correo}`, JSON.stringify(mascotas));
  
  console.log(`📦 Mascotas cargadas desde localStorage: ${mascotas.length}`);
}

/**
 * Mostrar estado vacío (sin mascotas)
 */
function mostrarEstadoVacio() {
  mascotaCont.classList.add("oculto");
  mascotaVacia.classList.remove("oculto");
}

/**
 * Mostrar mascota actual - CORREGIDA PARA EVITAR ERROR DE PARSING
 */
function mostrarMascota() {
  if (mascotas.length === 0) {
    mostrarEstadoVacio();
    return;
  }

  mascotaVacia.classList.add("oculto");
  mascotaCont.classList.remove("oculto");

  const mascota = mascotas[indiceMascotaActual];
  
  indicadorPosicion.textContent = `PERFIL - MASCOTA ${indiceMascotaActual + 1}`;
  
  document.getElementById("m-nombre").value = mascota.nombre || "";
  document.getElementById("m-fecha").value = mascota.fecha || "";
  
  // CORREGIDO: Asegurar que el valor de edad sea numérico
  const edadLimpia = parseInt(mascota.edad) || 0;
  document.getElementById("m-edad").value = edadLimpia;
  
  document.getElementById("m-sexo").value = mascota.sexo || "Macho";
  document.getElementById("m-raza").value = mascota.raza || "";
  document.getElementById("m-especie").value = mascota.especie || "Animal doméstico";
  
  const imgMascota = document.getElementById("m-imagen");
  if (mascota.imagen) {
    imgMascota.src = mascota.imagen;
  } else {
    imgMascota.src = "../imagenes/perfil-icono.png";
  }
  
  btnAnterior.disabled = indiceMascotaActual === 0;
  btnSiguiente.disabled = indiceMascotaActual === mascotas.length - 1;
}

/**
 * Configurar navegación entre mascotas
 */
function configurarNavegacionMascotas() {
  btnAnterior.onclick = () => {
    if (indiceMascotaActual > 0) {
      indiceMascotaActual--;
      mostrarMascota();
    }
  };

  btnSiguiente.onclick = () => {
    if (indiceMascotaActual < mascotas.length - 1) {
      indiceMascotaActual++;
      mostrarMascota();
    }
  };
}

/**
 * Configurar edición de mascota
 */
function configurarEdicionMascota() {
  btnEditarMascota.onclick = () => {
    iniciarEdicionMascota();
  };

  btnCancelarMascota.onclick = () => {
    cancelarEdicionMascota();
  };

  btnGuardarMascota.onclick = () => {
    guardarMascota();
  };
}

/**
 * Iniciar edición de mascota
 */
function iniciarEdicionMascota() {
  const campos = document.querySelectorAll("#mascota-contenedor input, #mascota-contenedor select");

  // Guardar datos originales
  datosOriginalesMascota = {};
  campos.forEach(campo => {
    datosOriginalesMascota[campo.id] = campo.value;
    campo.disabled = false;
  });
  
  // Cambiar estado de botones
  btnGuardarMascota.classList.remove("oculto");
  btnCancelarMascota.classList.remove("oculto");
  btnEditarMascota.classList.add("oculto");
  btnEliminarMascota.disabled = true;
  btnAnterior.disabled = true;
  btnSiguiente.disabled = true;
  
  modoEdicionMascota = true;
}

/**
 * Cancelar edición de mascota
 */
function cancelarEdicionMascota() {
  if (!modoEdicionMascota) return;

  const campos = document.querySelectorAll("#mascota-contenedor input, #mascota-contenedor select");
  
  // Restaurar valores originales
  if (datosOriginalesMascota) {
    campos.forEach(campo => {
      if (datosOriginalesMascota[campo.id] !== undefined) {
        campo.value = datosOriginalesMascota[campo.id];
      }
      campo.disabled = true;
    });
  }

  // Si era una mascota nueva sin guardar, eliminarla del array
  const mascotaActual = mascotas[indiceMascotaActual];
  if (mascotaActual && !mascotaActual.id) {
    mascotas.splice(indiceMascotaActual, 1);
    
    if (mascotas.length === 0) {
      mostrarEstadoVacio();
    } else {
      if (indiceMascotaActual >= mascotas.length) {
        indiceMascotaActual = mascotas.length - 1;
      }
      mostrarMascota();
    }
  }

  // Salir del modo edición
  btnGuardarMascota.classList.add("oculto");
  btnCancelarMascota.classList.add("oculto");
  btnEditarMascota.classList.remove("oculto");
  btnEliminarMascota.disabled = false;
  btnAnterior.disabled = indiceMascotaActual === 0;
  btnSiguiente.disabled = indiceMascotaActual === mascotas.length - 1;
  
  modoEdicionMascota = false;
  datosOriginalesMascota = {};
}

/**
 * Guardar mascota (crear nueva o actualizar existente) - CONECTADO A API
 */
async function guardarMascota() {
  const info = verificarAutenticacion();
  if (!info || !idUsuarioActual) {
    alert('❌ Error: No se pudo identificar el usuario actual');
    return;
  }

  try {
    // NUEVA IMPLEMENTACIÓN: Validar y limpiar la edad antes de enviar
    const edadInput = document.getElementById("m-edad").value;
    const edadNumerica = parseInt(edadInput);
    
    if (isNaN(edadNumerica) || edadNumerica < 0 || edadNumerica > 30) {
      alert('❌ La edad debe ser un número entre 0 y 30 años');
      return;
    }

    // Recopilar datos del formulario
    const datosMascota = {
      nombre: document.getElementById("m-nombre").value.trim(),
      raza: document.getElementById("m-raza").value.trim(),
      fechaNacimiento: document.getElementById("m-fecha").value,
      idSexo: document.getElementById("m-sexo").value === "Macho" ? 1 : 2,
      idUsuario: idUsuarioActual
    };

    // Validar datos obligatorios
    if (!datosMascota.nombre) {
      alert('❌ El nombre de la mascota es obligatorio');
      return;
    }

    const mascotaActual = mascotas[indiceMascotaActual];
    let resultado;

    if (mascotaActual && mascotaActual.id) {
      // Actualizar mascota existente
      if (typeof MascotaAPI !== 'undefined' && MascotaAPI.actualizarMascota) {
        resultado = await MascotaAPI.actualizarMascota(mascotaActual.id, datosMascota);
      } else {
        // Llamada directa a la API
        const response = await fetch(`${API_BASE_URL}/api/mascotas/${mascotaActual.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(datosMascota)
        });
        resultado = await response.json();
      }
      console.log('✅ Mascota actualizada:', resultado);
    } else {
      // Crear nueva mascota
      if (typeof MascotaAPI !== 'undefined' && MascotaAPI.crearMascota) {
        resultado = await MascotaAPI.crearMascota(datosMascota);
      } else {
        // Llamada directa a la API
        const response = await fetch(`${API_BASE_URL}/api/mascotas`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(datosMascota)
        });
        resultado = await response.json();
      }
      console.log('✅ Mascota creada:', resultado);
    }

    if (resultado.success) {
      // NUEVA IMPLEMENTACIÓN: Actualizar el array local con datos limpios
      if (mascotaActual) {
        mascotaActual.nombre = datosMascota.nombre;
        mascotaActual.raza = datosMascota.raza;
        mascotaActual.fecha = datosMascota.fechaNacimiento;
        mascotaActual.edad = edadNumerica; // Guardar como número
        mascotaActual.sexo = datosMascota.idSexo === 1 ? "Macho" : "Hembra";
      }
      
      // Sincronizar con localStorage
      localStorage.setItem(`mascotas-${info.correo}`, JSON.stringify(mascotas));
      
      // Recargar mascotas desde la API
      await cargarMascotas();
      
      // Salir del modo edición
      cancelarEdicionMascota();
      
      alert(mascotaActual && mascotaActual.id ? 
            '✅ Mascota actualizada correctamente' : 
            '✅ Mascota creada correctamente');
    } else {
      throw new Error(resultado.message || 'Error al guardar mascota');
    }

  } catch (error) {
    console.error('❌ Error al guardar mascota:', error);
    alert(`❌ Error al guardar mascota: ${error.message}`);
  }
}

/**
 * Eliminar mascota actual - CONECTADO A API
 */
async function eliminarMascota() {
  const mascotaActual = mascotas[indiceMascotaActual];
  if (!mascotaActual) {
    alert('❌ No hay mascota seleccionada para eliminar');
    return;
  }

  const confirmacion = confirm(`¿Estás seguro de que deseas eliminar a ${mascotaActual.nombre}?`);
  if (!confirmacion) return;

  try {
    if (mascotaActual.id) {
      // Eliminar de la API si tiene ID
      let resultado;
      if (typeof MascotaAPI !== 'undefined' && MascotaAPI.eliminarMascota) {
        resultado = await MascotaAPI.eliminarMascota(mascotaActual.id);
      } else {
        // Llamada directa a la API
        const response = await fetch(`${API_BASE_URL}/api/mascotas/${mascotaActual.id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          }
        });
        resultado = await response.json();
      }
      
      if (!resultado.success) {
        throw new Error(resultado.message || 'Error al eliminar mascota');
      }
      
      console.log('✅ Mascota eliminada de la API');
    }

    // Recargar mascotas desde la API
    await cargarMascotas();
    
    // Ajustar índice si es necesario
    if (indiceMascotaActual >= mascotas.length && mascotas.length > 0) {
      indiceMascotaActual = mascotas.length - 1;
    }
    
    mostrarMascota();
    alert('✅ Mascota eliminada correctamente');

  } catch (error) {
    console.error('❌ Error al eliminar mascota:', error);
    alert(`❌ Error al eliminar mascota: ${error.message}`);
  }
}

/**
 * Crear nueva mascota
 */
async function crearNuevaMascota() {
  try {
    // Datos por defecto para nueva mascota
    const nuevaMascota = {
      nombre: "",
      raza: "",
      fecha: "",
      edad: 0, // CORREGIDO: Inicializar como número
      sexo: "Macho",
      especie: "Animal doméstico",
      imagen: null,
      id: null // Sin ID indica que es nueva
    };

    // Agregar al array local temporalmente
    mascotas.push(nuevaMascota);
    indiceMascotaActual = mascotas.length - 1;

    // Mostrar la nueva mascota y entrar en modo edición
    mostrarMascota();
    iniciarEdicionMascota();

  } catch (error) {
    console.error('❌ Error al crear nueva mascota:', error);
    alert(`❌ Error al crear nueva mascota: ${error.message}`);
  }
}

/**
 * Configurar botones de mascota - ACTUALIZADA
 */
function configurarBotonesMascota() {
  // Botón nueva mascota (desde estado vacío)
  if (btnNuevaMascota) {
    btnNuevaMascota.onclick = crearNuevaMascota;
  }
  
  // Botón agregar otra mascota
  if (btnAgregarMascota) {
    btnAgregarMascota.onclick = crearNuevaMascota;
  }

  // Botón eliminar mascota
  if (btnEliminarMascota) {
    btnEliminarMascota.onclick = () => {
      eliminarMascota();
    };
  }
}

/**
 * Configurar modal para cambiar imagen de mascota
 */
function configurarModalImagen() {
  const imagenWrapper = document.getElementById('imagen-wrapper');
  const modal = document.getElementById('modal-imagen-mascota');
  const modalClose = document.getElementById('modal-close-mascota');
  const uploadArea = document.getElementById('upload-area-mascota');
  const fileInput = document.getElementById('file-input-mascota');
  const imagePreview = document.getElementById('image-preview-mascota');
  const previewImg = document.getElementById('preview-img-mascota');
  const btnChange = document.getElementById('btn-change-mascota');
  const btnCancelar = document.getElementById('btn-cancelar-modal-mascota');
  const btnGuardarImagen = document.getElementById('btn-guardar-imagen-mascota');

  if (imagenWrapper) {
    imagenWrapper.addEventListener('click', () => {
      modal.classList.add('active');
      resetearModal();
    });
  }

  const cerrarModal = () => {
    modal.classList.remove('active');
    resetearModal();
  };

  if (modalClose) modalClose.addEventListener('click', cerrarModal);
  if (btnCancelar) btnCancelar.addEventListener('click', cerrarModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) cerrarModal();
    });
  }

  if (uploadArea) {
    uploadArea.addEventListener('click', () => fileInput.click());
    
    uploadArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
      uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        procesarArchivo(files[0]);
      }
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        procesarArchivo(e.target.files[0]);
      }
    });
  }

  if (btnChange) {
    btnChange.addEventListener('click', () => {
      fileInput.click();
    });
  }

  if (btnGuardarImagen) {
    btnGuardarImagen.addEventListener('click', () => {
      if (imagenMascotaSeleccionada) {
        guardarImagenMascota(imagenMascotaSeleccionada);
        cerrarModal();
      }
    });
  }

  function procesarArchivo(file) {
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('La imagen es demasiado grande. Máximo 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      imagenMascotaSeleccionada = e.target.result;
      mostrarPreview(imagenMascotaSeleccionada);
    };
    reader.readAsDataURL(file);
  }

  function mostrarPreview(imagenBase64) {
    previewImg.src = imagenBase64;
    uploadArea.style.display = 'none';
    imagePreview.style.display = 'block';
    btnGuardarImagen.disabled = false;
  }

  function resetearModal() {
    uploadArea.style.display = 'block';
    imagePreview.style.display = 'none';
    fileInput.value = '';
    imagenMascotaSeleccionada = null;
    btnGuardarImagen.disabled = true;
  }
}

/**
 * Guardar imagen de mascota en localStorage
 */
function guardarImagenMascota(imagenBase64) {
  const info = verificarAutenticacion();
  if (!info) return;

  const mascota = mascotas[indiceMascotaActual];
  if (mascota) {
    mascota.imagen = imagenBase64;
    localStorage.setItem(`mascotas-${info.correo}`, JSON.stringify(mascotas));
    
    // Actualizar imagen en la vista
    const imgMascota = document.getElementById("m-imagen");
    if (imgMascota) {
      imgMascota.src = imagenBase64;
    }
    
    alert('✅ Imagen de mascota guardada correctamente');
  }
}

/**
 * Verificar si viene de registro nuevo y mostrar animación
 */
function verificarRegistroNuevo() {
  const params = new URLSearchParams(window.location.search);
  
  if (params.get('registro') === 'exitoso') {
    setTimeout(() => {
      alert(`🎉 ¡Bienvenido a VetFinder! 🐾\nMascota registrada exitosamente.`);
    }, 500);
    
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

// =============== SISTEMA DE CITAS DEL TUTOR ===============

/**
 * Inicializar sistema de citas del tutor
 */
function inicializarSistemaCitasTutor() {
  configurarFiltrosCitasTutor();
  configurarLimpiarBandejaTutor(); 
}

/**
 * Configurar filtros de citas del tutor
 */
function configurarFiltrosCitasTutor() {
  const filtros = document.querySelectorAll('.filtro-tutor-btn');
  
  filtros.forEach(filtro => {
    filtro.addEventListener('click', () => {
      filtros.forEach(f => f.classList.remove('active'));
      filtro.classList.add('active');
      
      if (filtro.id === 'filtro-tutor-todas') filtroTutorActual = 'todas';
      else if (filtro.id === 'filtro-tutor-pendientes') filtroTutorActual = 'pendiente';
      else if (filtro.id === 'filtro-tutor-aceptadas') filtroTutorActual = 'aceptada';
      else if (filtro.id === 'filtro-tutor-rechazadas') filtroTutorActual = 'rechazada';
      
      renderizarCitasTutor();
    });
  });
}

/**
 * Cargar citas del tutor
 */
function cargarCitasTutor() {
  const info = verificarAutenticacion();
  if (!info) return;
  
  const citasGuardadas = localStorage.getItem(`citas-tutor-${info.correo}`);
  citasTutor = citasGuardadas ? JSON.parse(citasGuardadas) : [];
  
  actualizarEstadisticasTutor();
  renderizarCitasTutor();
}

/**
 * Actualizar estadísticas de citas del tutor
 */
function actualizarEstadisticasTutor() {
  const pendientes = citasTutor.filter(c => c.estado === 'pendiente').length;
  const aceptadas = citasTutor.filter(c => c.estado === 'aceptada').length;
  const rechazadas = citasTutor.filter(c => c.estado === 'rechazada').length;
  
  document.getElementById('stat-tutor-pendientes').textContent = `${pendientes} Pendientes`;
  document.getElementById('stat-tutor-aceptadas').textContent = `${aceptadas} Aceptadas`;
  document.getElementById('stat-tutor-rechazadas').textContent = `${rechazadas} Rechazadas`;
}

/**
 * Renderizar lista de citas del tutor
 */
function renderizarCitasTutor() {
  const container = document.getElementById('citas-tutor-container');
  const vacio = document.getElementById('citas-tutor-vacio');
  
  let citasFiltradas = citasTutor;
  if (filtroTutorActual !== 'todas') {
    citasFiltradas = citasTutor.filter(c => c.estado === filtroTutorActual);
  }
  
  citasFiltradas.sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion));
  
  if (citasFiltradas.length === 0) {
    container.classList.add('oculto');
    vacio.classList.remove('oculto');
    return;
  }
  
  container.classList.remove('oculto');
  vacio.classList.add('oculto');
  
  container.innerHTML = '';
  
  citasFiltradas.forEach(cita => {
    const citaCard = crearTarjetaCitaTutor(cita);
    container.appendChild(citaCard);
  });
}

/**
 * Crear tarjeta de cita para tutor
 */
function crearTarjetaCitaTutor(cita) {
  const card = document.createElement('div');
  card.className = `cita-card ${cita.estado}`;
  
  card.innerHTML = `
    <div class="cita-header">
      <div class="cita-info-principal">
        <div class="cita-tutor">${cita.clinica}</div>
        <div class="cita-servicio">Dr. ${cita.veterinario}</div>
      </div>
      <div class="cita-estado ${cita.estado}">
        ${cita.estado.charAt(0).toUpperCase() + cita.estado.slice(1)}
      </div>
    </div>
    
    <div class="cita-detalles">
      <div class="cita-detalle">
        <span class="icono">🐾</span>
        <span>${cita.mascotaNombre}</span>
      </div>
      <div class="cita-detalle">
        <span class="icono">📅</span>
        <span>${cita.fecha} - ${cita.hora}</span>
      </div>
      <div class="cita-detalle">
        <span class="icono">💼</span>
        <span>${cita.servicio}</span>
      </div>
      ${cita.descripcion ? `
      <div class="cita-detalle">
        <span class="icono">📝</span>
        <span>${cita.descripcion}</span>
      </div>
      ` : ''}
      ${cita.motivoRechazo ? `
      <div class="cita-detalle rechazo">
        <span class="icono">❌</span>
        <span><strong>Motivo:</strong> ${cita.motivoRechazo}</span>
      </div>
      ` : ''}
    </div>
    
    <div class="cita-footer">
      <div class="cita-fecha-creacion">
        Enviada: ${new Date(cita.fechaCreacion).toLocaleString()}
      </div>
    </div>
  `;
  
  return card;
}

/**
 * Configurar botón limpiar bandeja del tutor
 */
function configurarLimpiarBandejaTutor() {
  const btnLimpiar = document.getElementById('btn-limpiar-bandeja-tutor');
  if (!btnLimpiar) return;

  btnLimpiar.addEventListener('click', limpiarBandejaTutor);
}

/**
 * Limpiar bandeja de citas del tutor (eliminar aceptadas y rechazadas)
 */
function limpiarBandejaTutor() {
  const info = verificarAutenticacion();
  if (!info) return;
  
  const citasAEliminar = citasTutor.filter(c => c.estado === 'aceptada' || c.estado === 'rechazada');
  
  if (citasAEliminar.length === 0) {
    alert('ℹ️ No hay citas aceptadas o rechazadas para eliminar.\nIntenta más tarde.');
    return;
  }
  
  const mensaje = `¿Estás seguro de eliminar ${citasAEliminar.length} cita(s) aceptada(s) y rechazada(s)?\n\nLas citas pendientes se mantendrán.`;
  
  if (confirm(mensaje)) {
    // Mantener solo las citas pendientes
    citasTutor = citasTutor.filter(c => c.estado === 'pendiente');
    
    // Guardar cambios
    localStorage.setItem(`citas-tutor-${info.correo}`, JSON.stringify(citasTutor));
    
    // Actualizar vista
    actualizarEstadisticasTutor();
    renderizarCitasTutor();
    
    alert(`✅ Bandeja limpiada correctamente\n${citasAEliminar.length} cita(s) eliminada(s)`);
  }
}