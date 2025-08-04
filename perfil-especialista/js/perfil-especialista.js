// ===============================================
// ARCHIVO: perfil-especialista.js - CON NOMBRES SEPARADOS Y API
// ===============================================

console.log("🔍 [DEBUG] Iniciando perfil-especialista.js...");

// Configuración de la API
const API_BASE_URL = 'http://3.233.74.16:7000';

// ===============================================
// VERIFICACIÓN DE AUTENTICACIÓN MEJORADA
// ===============================================

console.log("🔐 [DEBUG] Verificando autenticación...");

let info;
try {
  const rawInfo = localStorage.getItem("ultimoUsuario");
  console.log("📋 [DEBUG] Raw localStorage ultimoUsuario:", rawInfo);
  
  if (!rawInfo) {
    console.log("❌ [DEBUG] No hay datos de ultimoUsuario en localStorage");
    alert("Debes iniciar sesión como especialista.");
    location.href = "../index.html";
    throw new Error("No hay información de usuario");
  }
  
  info = JSON.parse(rawInfo);
  console.log("✅ [DEBUG] Info parseada correctamente:", info);
  
} catch (error) {
  console.error("❌ [DEBUG] Error al parsear ultimoUsuario:", error);
  alert("Error en la sesión. Debes iniciar sesión nuevamente.");
  location.href = "../index.html";
  throw new Error("Error al parsear información de usuario");
}

const tiposValidos = ["especialista", "veterinario"];
if (!info || !tiposValidos.includes(info.tipo)) {
  console.log("❌ [DEBUG] Tipo de usuario incorrecto:", info?.tipo);
  alert("Debes iniciar sesión como especialista.");
  location.href = "../index.html";
  throw new Error("Tipo de usuario incorrecto");
}

console.log(`✅ [DEBUG] Autenticación exitosa para especialista: ${info.correo}`);

// Verificar que existen los datos del especialista
const datosKey = `register-especialista-${info.correo}`;
console.log("🔍 [DEBUG] Buscando datos con key:", datosKey);

let datos;
try {
  const rawDatos = localStorage.getItem(datosKey);
  datos = rawDatos ? JSON.parse(rawDatos) : {};
  console.log("📋 [DEBUG] Datos del especialista cargados:", {
    nombre: datos.nombre,
    apellidos: datos.apellidos,
    consultorio: datos.consultorio,
    correo: datos.correo
  });
} catch (error) {
  console.error("❌ [DEBUG] Error al cargar datos del especialista:", error);
  datos = {};
}

// Variables para gestión de citas
let citas = [];
let filtroActual = 'todas';

// CAMBIO: Mapeo actualizado para nombre y apellidos separados
const campos = {
  "nombre-clinica": "consultorio",
  "nombre-vet": "nombre",        // ← Solo nombre
  "apellidos-vet": "apellidos",  // ← Nuevo campo para apellidos
  "cedula-vet": "cedula",
  "descripcion-vet": "descripcion",
  "ubicacion": "calle",
  "telefono": "telefono",
  "horario": "horario"
};

// Variables para el modal de imagen
let imagenSeleccionada = null;

// NUEVA VARIABLE: ID del usuario actual desde la API
let idUsuarioActual = null;

// ===============================================
// FUNCIONES API PARA CARGAR DATOS - CORREGIDAS PARA API REAL
// ===============================================

/**
 * Cargar datos del especialista desde la API (función principal corregida)
 */
async function cargarDatosDesdeAPI() {
  console.log("📡 [DEBUG] === INICIANDO CARGA DESDE API ===");

  try {
    // Realizar llamada a la API para obtener todos los usuarios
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
    
    if (!apiResponse.success) {
      throw new Error(apiResponse.message || 'Error al obtener datos');
    }

    console.log("📡 [DEBUG] Respuesta de la API recibida");

    // Buscar el usuario actual por correo y que sea especialista (idRol: 1)
    const usuario = apiResponse.data.find(user => 
      user.correo === info.correo && user.idRol === 1
    );

    if (!usuario) {
      console.warn("⚠️ [DEBUG] Usuario especialista no encontrado en la API");
      return false; // Usar localStorage como fallback
    }

    console.log("✅ [DEBUG] Usuario especialista encontrado:", usuario);

    // NUEVA IMPLEMENTACIÓN: Guardar ID del usuario
    idUsuarioActual = usuario.idUsuario;
    console.log("🆔 [DEBUG] ID del usuario establecido:", idUsuarioActual);

    // Combinar datos de la API con datos existentes de localStorage
    const datosCompletos = {
      // Datos básicos del usuario desde API
      nombre: usuario.nombre || '',
      apellidos: usuario.apellidos || '',
      correo: usuario.correo || '',
      telefono: usuario.telefono || '',
      
      // Campos específicos del veterinario
      cedula: usuario.cedula || '',
      descripcion: usuario.descripcion || '',
      
      // Mantener datos existentes de localStorage si los hay
      consultorio: datos.consultorio || '',
      calle: datos.calle || '',
      horario: datos.horario || '',
      servicios: datos.servicios || [],
      fotoPerfil: datos.fotoPerfil || null
    };

    // Actualizar la variable global datos
    datos = { ...datos, ...datosCompletos };
    
    console.log("✅ [DEBUG] Datos finales combinados desde API:", datos);
    
    // NUEVA IMPLEMENTACIÓN: Cargar servicios desde la API
    try {
      const serviciosCargados = await cargarServiciosDesdeAPI();
      if (!serviciosCargados) {
        console.log("ℹ️ [DEBUG] Usando servicios de localStorage");
      }
    } catch (error) {
      console.warn("⚠️ [DEBUG] Error al cargar servicios desde API:", error);
      console.log("ℹ️ [DEBUG] Continuando con servicios de localStorage");
    }
    
    // Cargar datos en el formulario
    cargarDatosFormulario();
    
    return true; // Éxito
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al cargar datos desde API:", error);
    console.warn("⚠️ [DEBUG] Usando localStorage como fallback...");
    return false; // Usar localStorage como fallback
  }
}

/**
 * NUEVA FUNCIÓN: Cargar servicios del veterinario desde la API
 */
async function cargarServiciosDesdeAPI() {
  console.log("🛠️ [DEBUG] Intentando cargar servicios desde la API...");
  
  if (!idUsuarioActual) {
    console.warn("⚠️ [DEBUG] No hay ID de usuario, no se pueden cargar servicios desde API");
    return false;
  }

  try {
    // Realizar llamada para obtener servicios del usuario
    const response = await fetch(`${API_BASE_URL}/api/usuarios/${idUsuarioActual}/servicios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      console.log("ℹ️ [DEBUG] Endpoint de servicios por usuario no disponible, probando endpoint general...");
      return await cargarServiciosGenerales();
    }

    const apiResponse = await response.json();
    
    if (apiResponse.success && Array.isArray(apiResponse.data)) {
      // Convertir servicios de la API al formato del frontend
      const serviciosConvertidos = apiResponse.data.map(servicioAPI => ({
        nombre: servicioAPI.nombre || servicioAPI.nombreServicio || '',
        precio: servicioAPI.precio || servicioAPI.precioServicio || '0',
        categoria: servicioAPI.categoria || 'general',
        id: servicioAPI.idServicio || null
      }));

      // Actualizar datos con servicios de la API
      datos.servicios = serviciosConvertidos;
      
      console.log(`✅ [DEBUG] ${serviciosConvertidos.length} servicios cargados desde API:`, serviciosConvertidos);
      
      // Guardar en localStorage como sincronización
      localStorage.setItem(datosKey, JSON.stringify(datos));
      
      return true;
    } else {
      console.log("ℹ️ [DEBUG] No se encontraron servicios en la API para este usuario");
      return false;
    }

  } catch (error) {
    console.error("❌ [DEBUG] Error al cargar servicios desde API:", error);
    console.log("ℹ️ [DEBUG] La API de servicios no está disponible, usando localStorage");
    return false;
  }
}

/**
 * NUEVA FUNCIÓN: Cargar servicios desde endpoint general si no hay específico
 */
async function cargarServiciosGenerales() {
  console.log("🛠️ [DEBUG] Intentando cargar servicios desde endpoint general...");
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/servicios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      console.log("ℹ️ [DEBUG] Endpoint general de servicios no disponible");
      return false;
    }

    const apiResponse = await response.json();
    
    if (apiResponse.success && Array.isArray(apiResponse.data)) {
      // Filtrar servicios que pertenezcan a este veterinario (si hay relación)
      const serviciosDelVeterinario = apiResponse.data.filter(servicio => 
        servicio.idUsuario === idUsuarioActual || 
        servicio.veterinarioId === idUsuarioActual ||
        servicio.correoVeterinario === info.correo
      );

      if (serviciosDelVeterinario.length > 0) {
        const serviciosConvertidos = serviciosDelVeterinario.map(servicioAPI => ({
          nombre: servicioAPI.nombre || servicioAPI.nombreServicio || '',
          precio: servicioAPI.precio || servicioAPI.precioServicio || '0',
          categoria: servicioAPI.categoria || 'general',
          id: servicioAPI.idServicio || null
        }));

        datos.servicios = serviciosConvertidos;
        
        console.log(`✅ [DEBUG] ${serviciosConvertidos.length} servicios del veterinario cargados desde endpoint general:`, serviciosConvertidos);
        
        localStorage.setItem(datosKey, JSON.stringify(datos));
        return true;
      } else {
        console.log("ℹ️ [DEBUG] No se encontraron servicios específicos para este veterinario en endpoint general");
        return false;
      }
    } else {
      console.log("ℹ️ [DEBUG] No hay servicios disponibles en endpoint general");
      return false;
    }

  } catch (error) {
    console.error("❌ [DEBUG] Error al cargar servicios desde endpoint general:", error);
    console.log("ℹ️ [DEBUG] API de servicios no disponible, continuando con localStorage");
    return false;
  }
}

/**
 * NUEVA FUNCIÓN: Sincronizar servicios con la API
 */
async function sincronizarServiciosConAPI() {
  console.log("🔄 [DEBUG] Verificando disponibilidad de API de servicios...");
  
  if (!idUsuarioActual || !datos.servicios || datos.servicios.length === 0) {
    console.log("ℹ️ [DEBUG] No hay servicios para sincronizar");
    return;
  }

  try {
    // Primero verificar si la API de servicios está disponible
    const testResponse = await fetch(`${API_BASE_URL}/api/servicios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!testResponse.ok) {
      console.log("ℹ️ [DEBUG] API de servicios no disponible, omitiendo sincronización");
      return;
    }

    console.log("🔄 [DEBUG] API de servicios disponible, sincronizando...");

    // Intentar crear/actualizar cada servicio
    for (const servicio of datos.servicios) {
      if (!servicio.nombre || !servicio.precio) continue;
      
      // Preparar datos sin el campo "categoria" que causa problemas
      const datosServicio = {
        nombre: servicio.nombre,
        precio: parseFloat(servicio.precio) || 0,
        idUsuario: idUsuarioActual,
        descripcion: `${servicio.nombre} - Servicio veterinario`
      };

      try {
        if (servicio.id) {
          // Actualizar servicio existente
          await actualizarServicioEnAPI(servicio.id, datosServicio);
        } else {
          // Crear nuevo servicio
          const resultado = await crearServicioEnAPI(datosServicio);
          if (resultado && resultado.data && resultado.data.idServicio) {
            servicio.id = resultado.data.idServicio;
          }
        }
      } catch (errorServicio) {
        console.warn(`⚠️ [DEBUG] Error al sincronizar servicio "${servicio.nombre}":`, errorServicio);
        // Continuar con el siguiente servicio en lugar de fallar completamente
      }
    }

    // Guardar cambios locales con IDs actualizados
    localStorage.setItem(datosKey, JSON.stringify(datos));
    
    console.log("✅ [DEBUG] Sincronización de servicios completada");
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al verificar API de servicios:", error);
    console.log("ℹ️ [DEBUG] Omitiendo sincronización de servicios - API no disponible");
  }
}

/**
 * NUEVA FUNCIÓN: Crear servicio en la API
 */
async function crearServicioEnAPI(datosServicio) {
  console.log("🛠️ [DEBUG] Creando servicio en API:", datosServicio);
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/servicios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(datosServicio)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Error HTTP ${response.status}: ${errorData}`);
    }

    const resultado = await response.json();
    
    if (resultado.success) {
      console.log("✅ [DEBUG] Servicio creado en API:", resultado);
      return resultado;
    } else {
      throw new Error(resultado.message || 'Error al crear servicio');
    }
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al crear servicio en API:", error);
    throw error;
  }
}

/**
 * NUEVA FUNCIÓN: Actualizar servicio en la API
 */
async function actualizarServicioEnAPI(idServicio, datosServicio) {
  console.log("🛠️ [DEBUG] Actualizando servicio en API:", { idServicio, datos: datosServicio });
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/servicios/${idServicio}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(datosServicio)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Error HTTP ${response.status}: ${errorData}`);
    }

    const resultado = await response.json();
    
    if (resultado.success) {
      console.log("✅ [DEBUG] Servicio actualizado en API:", resultado);
      return resultado;
    } else {
      throw new Error(resultado.message || 'Error al actualizar servicio');
    }
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al actualizar servicio en API:", error);
    throw error;
  }
}

/**
 * Función mejorada para guardar cambios que también actualiza la API
 */
async function guardarCambiosEspecialistaConAPI() {
  console.log("💾 [DEBUG] Guardando cambios (localStorage + API)...");
  
  // 1. Guardar en localStorage (método original)
  guardarCambiosEspecialista();
  
  // 2. Intentar sincronizar con la API
  try {
    const resultado = await sincronizarConAPI();
    
    // 3. NUEVA IMPLEMENTACIÓN: Sincronizar servicios también (si está disponible)
    try {
      await sincronizarServiciosConAPI();
    } catch (errorServicios) {
      console.warn("⚠️ [DEBUG] Error al sincronizar servicios:", errorServicios);
    }
    
    // 4. NUEVA IMPLEMENTACIÓN: Publicar automáticamente el perfil actualizado
    await publicarPerfilEnInicio();
    
    alert("✅ Cambios guardados, sincronizados y publicados correctamente.");
    
  } catch (error) {
    console.warn("⚠️ [DEBUG] Error al sincronizar con API:", error);
    
    // Aún así, publicar el perfil con los datos locales
    try {
      await publicarPerfilEnInicio();
      alert("✅ Cambios guardados y publicados.\n⚠️ Se sincronizarán con el servidor cuando esté disponible.");
    } catch (errorPublicar) {
      console.error("❌ [DEBUG] Error al publicar perfil:", errorPublicar);
      alert("✅ Cambios guardados localmente.\nPor favor, usa el botón PUBLICAR para que sea visible para los tutores.");
    }
  }
}

/**
 * Sincronizar datos del especialista con la API
 */
async function sincronizarConAPI() {
  console.log("📡 [DEBUG] Sincronizando datos con la API...");
  
  const datosParaAPI = {
    nombre: datos.nombre || '',
    apellidos: datos.apellidos || '',
    fechaNacimiento: [1990, 1, 1], // Fecha por defecto, se puede mejorar
    correo: info.correo,
    contrasena: 'hola123', // Contraseña por defecto
    telefono: parseInt(datos.telefono) || 0,
    descripcion: datos.descripcion || '',
    cedula: parseInt(datos.cedula) || 0,
    idDireccion: 22, // Dirección por defecto, se puede mejorar
    idRol: 1 // 1 = especialista/veterinario
  };
  
  try {
    // Verificar si el usuario ya existe en la API
    const response = await fetch(`${API_BASE_URL}/api/usuarios`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (response.ok) {
      const apiResponse = await response.json();
      const usuarioExistente = apiResponse.data?.find(user => 
        user.correo === info.correo && user.idRol === 1
      );

      if (usuarioExistente) {
        console.log("✅ [DEBUG] Usuario ya existe en API, actualizando datos...");
        // Actualizar usuario existente con PUT
        const resultado = await actualizarEspecialistaEnAPI(usuarioExistente.idUsuario, datosParaAPI);
        return resultado;
      }
    }

    // Si no existe, crear nuevo usuario
    const resultado = await crearEspecialistaEnAPI(datosParaAPI);
    return resultado;
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al sincronizar:", error);
    throw error;
  }
}

/**
 * Actualizar especialista existente en la API usando PUT
 */
async function actualizarEspecialistaEnAPI(idUsuario, datosEspecialista) {
  console.log("📡 [DEBUG] Actualizando especialista en API...", { idUsuario, datos: datosEspecialista });
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/usuarios/${idUsuario}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(datosEspecialista)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Error HTTP ${response.status}: ${errorData}`);
    }

    const resultado = await response.json();
    
    if (resultado.success) {
      console.log("✅ [DEBUG] Especialista actualizado en API exitosamente:", resultado);
      return resultado;
    } else {
      throw new Error(resultado.message || 'Error al actualizar especialista');
    }
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al actualizar especialista en API:", error);
    
    // Determinar el tipo de error y dar feedback apropiado
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error("No se pudo conectar al servidor. Verifica tu conexión a internet.");
    } else if (error.message.includes('400')) {
      throw new Error("Datos inválidos. Verifica que todos los campos estén completos.");
    } else if (error.message.includes('404')) {
      throw new Error("Usuario no encontrado en el servidor.");
    } else if (error.message.includes('500')) {
      throw new Error("Error del servidor. Intenta más tarde.");
    } else {
      throw error;
    }
  }
}

/**
 * Crear especialista en la API usando POST
 */
async function crearEspecialistaEnAPI(datosEspecialista) {
  console.log("📡 [DEBUG] Creando especialista en API...", datosEspecialista);
  
  // Validar datos mínimos requeridos
  if (!datosEspecialista.nombre || !datosEspecialista.correo) {
    throw new Error("Nombre y correo son requeridos para sincronizar con el servidor");
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/usuarios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(datosEspecialista)
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Error HTTP ${response.status}: ${errorData}`);
    }

    const resultado = await response.json();
    
    if (resultado.success) {
      console.log("✅ [DEBUG] Especialista creado en API exitosamente:", resultado);
      
      // Actualizar info local con ID de la API si viene en la respuesta
      if (resultado.data && resultado.data.idUsuario) {
        info.idUsuario = resultado.data.idUsuario;
        idUsuarioActual = resultado.data.idUsuario;
        localStorage.setItem("ultimoUsuario", JSON.stringify(info));
      }
      
      return resultado;
    } else {
      throw new Error(resultado.message || 'Error al crear especialista');
    }
    
  } catch (error) {
    console.error("❌ [DEBUG] Error al crear especialista en API:", error);
    
    // Determinar el tipo de error y dar feedback apropiado
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error("No se pudo conectar al servidor. Verifica tu conexión a internet.");
    } else if (error.message.includes('400')) {
      throw new Error("Datos inválidos. Verifica que todos los campos estén completos.");
    } else if (error.message.includes('500')) {
      throw new Error("Error del servidor. Intenta más tarde.");
    } else {
      throw error;
    }
  }
}

// ===============================================
// CATÁLOGO DE SERVICIOS PREDEFINIDOS
// ===============================================

/**
 * Catálogo completo de servicios con sus precios predeterminados
 */
const CATALOGO_SERVICIOS = {
  "Baño medicado - Mini Toy": { precio: "150", categoria: "baño" },
  "Baño medicado - Chico": { precio: "200", categoria: "baño" },
  "Baño medicado - Mediano": { precio: "250", categoria: "baño" },
  "Baño medicado - Grande": { precio: "300", categoria: "baño" },
  
  "Desparacitante - 0-5 kg": { precio: "80", categoria: "desparacitante" },
  "Desparacitante - 6-10 kg": { precio: "120", categoria: "desparacitante" },
  "Desparacitante - 10-15 kg": { precio: "150", categoria: "desparacitante" },
  "Desparacitante - 15-25 kg": { precio: "180", categoria: "desparacitante" },
  
  "Estética - Mini Toy": { precio: "200", categoria: "estetica" },
  "Estética - Chico": { precio: "250", categoria: "estetica" },
  "Estética - Mediano": { precio: "300", categoria: "estetica" },
  "Estética - Grande": { precio: "350", categoria: "estetica" },
  
  "Vacuna - Mini Toy": { precio: "100", categoria: "vacuna" },
  "Vacuna - Chico": { precio: "120", categoria: "vacuna" },
  "Vacuna - Mediano": { precio: "140", categoria: "vacuna" },
  "Vacuna - Grande": { precio: "160", categoria: "vacuna" },
  
  "Consulta general": { precio: "180", categoria: "consulta" }
};

// Inicialización cuando carga la página - MEJORADA CON API
document.addEventListener('DOMContentLoaded', async () => {
  console.log("✅ [DEBUG] DOM cargado, ejecutando inicialización mejorada...");
  
  try {
    console.log("🔄 [DEBUG] Ejecutando migrarDatosAntiguos...");
    migrarDatosAntiguos();
    
    console.log("🔄 [DEBUG] Ejecutando inicializarTabs...");
    inicializarTabs();
    
    // NUEVO: Intentar cargar datos desde la API primero
    console.log("🔄 [DEBUG] Intentando cargar datos desde la API...");
    const cargadoDesdeAPI = await cargarDatosDesdeAPI();
    
    if (!cargadoDesdeAPI) {
      // Fallback: usar localStorage si la API no está disponible
      console.log("🔄 [DEBUG] API no disponible, usando localStorage...");
      cargarDatosFormulario();
      
      // Intentar sincronización automática si hay datos locales pero no en API
      if (datos.nombre && datos.correo) {
        console.log("🔄 [DEBUG] Datos locales disponibles, intentando sincronización automática...");
        try {
          await sincronizarConAPI();
          console.log("✅ [DEBUG] Sincronización automática exitosa");
        } catch (error) {
          console.warn("⚠️ [DEBUG] Sincronización automática falló:", error);
        }
      }
    }
    
    console.log("🔄 [DEBUG] Ejecutando configurarBotones...");
    configurarBotones();
    
    console.log("🔄 [DEBUG] Ejecutando renderServicios...");
    renderServicios();
    
    console.log("🔄 [DEBUG] Ejecutando configurarModalImagen...");
    configurarModalImagen();
    
    console.log("🔄 [DEBUG] Ejecutando cargarImagenPerfil...");
    cargarImagenPerfil();
    
    console.log("🔄 [DEBUG] Ejecutando inicializarSistemaCitas...");
    inicializarSistemaCitas();
    
    console.log("🔄 [DEBUG] Ejecutando inicializarCatalogoServicios...");
    inicializarCatalogoServicios();
    
    console.log("✅ [DEBUG] Todas las funciones ejecutadas correctamente");
    
  } catch (error) {
    console.error("❌ [DEBUG] Error durante la inicialización:", error);
    alert("Error al cargar la página. Revisa la consola para más detalles.");
  }
});

/**
 * NUEVO: Migrar datos antiguos de "nombre completo" a nombre y apellidos separados
 */
function migrarDatosAntiguos() {
  console.log("🔄 [DEBUG] Migrando datos antiguos...");
  
  // Si existe un campo "nombre" con nombre completo, separarlo
  if (datos.nombre && datos.nombre.includes(' ') && !datos.apellidos) {
    const partesNombre = datos.nombre.trim().split(' ');
    
    // Primer palabra = nombre, resto = apellidos
    datos.nombre = partesNombre[0];
    datos.apellidos = partesNombre.slice(1).join(' ');
    
    // Guardar cambios
    localStorage.setItem(`register-especialista-${info.correo}`, JSON.stringify(datos));
    
    console.log('✅ Datos migrados:', {
      nombre: datos.nombre,
      apellidos: datos.apellidos
    });
  }
}

/**
 * Cargar datos en el formulario - ACTUALIZADO
 */
function cargarDatosFormulario() {
  console.log("📋 [DEBUG] Cargando datos en formulario...");
  
  Object.entries(campos).forEach(([inputId, key]) => {
    const el = document.getElementById(inputId);
    if (el) {
      el.value = datos[key] || "";
      console.log(`✅ [DEBUG] ${inputId} = "${datos[key] || ""}"`);
    } else {
      console.warn(`⚠️ [DEBUG] Elemento no encontrado: ${inputId}`);
    }
  });
  
  // Siempre establecer el título por defecto
  const tituloEl = document.getElementById("titulo-vet");
  if (tituloEl) {
    tituloEl.value = "Médico Veterinario Zootecnista";
    console.log("✅ [DEBUG] Título establecido");
  } else {
    console.warn("⚠️ [DEBUG] Elemento titulo-vet no encontrado");
  }
  
  console.log('✅ [DEBUG] Datos cargados en formulario:', {
    nombre: datos.nombre,
    apellidos: datos.apellidos,
    consultorio: datos.consultorio
  });
}

/**
 * Configurar funcionalidad de tabs - ACTUALIZADA PARA INCLUIR GRÁFICAS
 */
function inicializarTabs() {
  console.log("🗂️ [DEBUG] Inicializando sistema de tabs...");
  
  const tabs = document.querySelectorAll(".tab");
  const sections = document.querySelectorAll(".tab-content");
  
  console.log(`📋 [DEBUG] Tabs encontrados: ${tabs.length}`);
  console.log(`📋 [DEBUG] Secciones encontradas: ${sections.length}`);
  
  tabs.forEach((tab, index) => {
    console.log(`🔄 [DEBUG] Configurando tab ${index}: ${tab.id}`);
    
    tab.addEventListener("click", () => {
      console.log(`📋 [DEBUG] Click en tab: ${tab.id}`);
      
      tabs.forEach(t => t.classList.remove("active"));
      sections.forEach(s => s.classList.remove("active"));
      tab.classList.add("active");
      
      // Activar sección correspondiente
      if (tab.id === "tab-consultorio") {
        console.log("🏥 [DEBUG] Activando sección consultorio");
        const consultorioSection = document.getElementById("consultorio");
        if (consultorioSection) {
          consultorioSection.classList.add("active");
        } else {
          console.error("❌ [DEBUG] Sección consultorio no encontrada");
        }
      } else if (tab.id === "tab-datos") {
        console.log("📊 [DEBUG] Activando sección datos");
        const datosSection = document.getElementById("datos");
        if (datosSection) {
          datosSection.classList.add("active");
          // Generar gráficas cuando se abre la pestaña de datos
          try {
            generarGraficasEstadisticasEspecialista(info.correo);
          } catch (error) {
            console.error("❌ [DEBUG] Error al generar gráficas:", error);
          }
        } else {
          console.error("❌ [DEBUG] Sección datos no encontrada");
        }
      } else if (tab.id === "tab-citas") {
        console.log("📅 [DEBUG] Activando sección citas");
        const citasSection = document.getElementById("citas");
        if (citasSection) {
          citasSection.classList.add("active");
          cargarCitas(); // Cargar citas al abrir la pestaña
        } else {
          console.error("❌ [DEBUG] Sección citas no encontrada");
        }
      }
    });
  });
  
  console.log("✅ [DEBUG] Sistema de tabs configurado");
}

/**
 * Configurar botones principales
 */
function configurarBotones() {
  console.log("🔘 [DEBUG] Configurando botones principales...");
  
  const btnEditar = document.getElementById("editar-btn");
  const btnGuardar = document.getElementById("guardar-btn");
  const btnPublicar = document.getElementById("publicar-btn");
  
  console.log("🔍 [DEBUG] Botones encontrados:", {
    editar: !!btnEditar,
    guardar: !!btnGuardar,
    publicar: !!btnPublicar
  });
  
  let editando = false;
  let copiaOriginal = {};

  // Botón Editar/Cancelar
  if (btnEditar) {
    btnEditar.addEventListener("click", () => {
      console.log("✏️ [DEBUG] Click en botón editar");
      
      const inputs = document.querySelectorAll("input, textarea");
      console.log(`📝 [DEBUG] Inputs encontrados: ${inputs.length}`);
      
      if (!editando) {
        copiaOriginal = {};
        inputs.forEach(input => {
          copiaOriginal[input.id] = input.value;
          input.disabled = false;
        });
        if (btnGuardar) btnGuardar.classList.remove("oculto");
        btnEditar.textContent = "CANCELAR";
        editando = true;
        console.log("✅ [DEBUG] Modo edición activado");
      } else {
        inputs.forEach(input => {
          input.value = copiaOriginal[input.id];
          input.disabled = true;
        });
        if (btnGuardar) btnGuardar.classList.add("oculto");
        btnEditar.textContent = "EDITAR PERFIL";
        editando = false;
        console.log("✅ [DEBUG] Edición cancelada");
      }
    });
  } else {
    console.error("❌ [DEBUG] Botón editar no encontrado");
  }

  // Botón Guardar
  if (btnGuardar) {
    btnGuardar.addEventListener("click", async () => {
      console.log("💾 [DEBUG] Click en botón guardar");
      
      // Validar servicios antes de guardar
      try {
        if (!validarServicios()) {
          if (confirm("Algunos servicios no están en el catálogo oficial. ¿Deseas continuar de todos modos?")) {
            await guardarCambiosEspecialistaConAPI();
          }
          return;
        }
        
        await guardarCambiosEspecialistaConAPI();
      } catch (error) {
        console.error("❌ [DEBUG] Error al guardar:", error);
        // Intentar guardar sin validación de servicios y sin API
        guardarCambiosEspecialista();
      }
    });
  } else {
    console.error("❌ [DEBUG] Botón guardar no encontrado");
  }

  // Botón Publicar
  if (btnPublicar) {
    btnPublicar.addEventListener("click", async () => {
      console.log("📤 [DEBUG] Click en botón publicar");
      
      try {
        await publicarPerfilEnInicio();
        
        // NUEVA IMPLEMENTACIÓN: Verificar que se publicó correctamente
        const perfilPublicado = verificarPublicaciones();
        
        if (perfilPublicado && perfilPublicado.servicios && perfilPublicado.servicios.length > 0) {
          alert(`✅ Perfil publicado correctamente!\n🛠️ ${perfilPublicado.servicios.length} servicios incluidos\n\nAhora es visible para todos los tutores.`);
        } else if (perfilPublicado) {
          alert(`⚠️ Perfil publicado, pero sin servicios.\n\nAgrega servicios y guarda cambios para que aparezcan en tu perfil público.`);
        } else {
          alert(`❌ Error al publicar el perfil.\n\nRevisa la consola para más detalles.`);
        }
        
      } catch (error) {
        console.error("❌ [DEBUG] Error al publicar perfil:", error);
        alert(`❌ Error al publicar el perfil: ${error.message}`);
      }
    });
  } else {
    console.error("❌ [DEBUG] Botón publicar no encontrado");
  }
  
  console.log("✅ [DEBUG] Botones configurados");
}

/**
 * Función de guardado modificada para incluir catálogo - ACTUALIZADA
 */
function guardarCambiosEspecialista() {
  console.log("💾 [DEBUG] Guardando cambios del especialista...");
  
  Object.entries(campos).forEach(([inputId, key]) => {
    const el = document.getElementById(inputId);
    if (el) {
      datos[key] = el.value.trim();
      console.log(`✅ [DEBUG] ${key} = "${el.value.trim()}"`);
    }
  });
  
  // Limpiar servicios vacíos antes de guardar
  try {
    limpiarServiciosVacios();
  } catch (error) {
    console.warn("⚠️ [DEBUG] Error al limpiar servicios:", error);
  }
  
  // Validar servicios del catálogo
  try {
    const serviciosCompletos = exportarServiciosCompletos();
    console.log("💾 Guardando servicios:", serviciosCompletos);
  } catch (error) {
    console.warn("⚠️ [DEBUG] Error al exportar servicios:", error);
  }
  
  console.log("💾 Datos guardados:", {
    nombre: datos.nombre,
    apellidos: datos.apellidos,
    consultorio: datos.consultorio
  });
  
  localStorage.setItem(`register-especialista-${info.correo}`, JSON.stringify(datos));
  // El alert se maneja desde guardarCambiosEspecialistaConAPI()
  
  // Deshabilitar inputs
  document.querySelectorAll("input, textarea").forEach(input => input.disabled = true);
  const btnGuardar = document.getElementById("guardar-btn");
  const btnEditar = document.getElementById("editar-btn");
  if (btnGuardar) btnGuardar.classList.add("oculto");
  if (btnEditar) btnEditar.textContent = "EDITAR PERFIL";
}

/**
 * Publicar perfil en inicio - ACTUALIZADO CON SINCRONIZACIÓN API Y DEPURACIÓN
 */
async function publicarPerfilEnInicio() {
  console.log("📤 [DEBUG] Publicando perfil en inicio...");
  
  // NUEVA IMPLEMENTACIÓN: Asegurar que los datos estén actualizados
  const serviciosValidos = (datos.servicios || []).filter(s => 
    s.nombre && s.nombre.trim() !== '' && s.precio && s.precio.trim() !== ''
  );
  
  console.log("🛠️ [DEBUG] Servicios válidos para publicar:", serviciosValidos);
  
  // CAMBIO: Usar nombre y apellidos por separado
  const nombreCompleto = `${datos.nombre || ''} ${datos.apellidos || ''}`.trim();
  
  const tituloEl = document.getElementById('titulo-vet');
  const titulo = tituloEl ? tituloEl.value.trim() : "Médico Veterinario Zootecnista";
  
  const perfil = {
    correo: info.correo,
    nombre: nombreCompleto, // ← Combinado para mostrar en inicio
    nombreCompleto: nombreCompleto, // ← Para compatibilidad
    nombreVeterinaria: datos.consultorio || '',
    titulo: titulo,
    descripcion: datos.descripcion || '',
    ubicacion: datos.calle || '',
    telefono: datos.telefono || '',
    horario: datos.horario || '',
    servicios: serviciosValidos, // ← CRÍTICO: Servicios actualizados
    fotoPerfil: datos.fotoPerfil || null,
    fechaActualizacion: new Date().toISOString() // ← Para debugging
  };
  
  console.log("📤 [DEBUG] Perfil completo a publicar:", perfil);
  
  // Guardar en localStorage (publicaciones)
  let pubs = JSON.parse(localStorage.getItem('publicaciones')) || [];
  const idx = pubs.findIndex(p => p.correo === perfil.correo);
  
  if (idx >= 0) {
    console.log("🔄 [DEBUG] Actualizando perfil existente");
    pubs[idx] = perfil;
  } else {
    console.log("➕ [DEBUG] Agregando nuevo perfil");
    pubs.push(perfil);
  }
  
  localStorage.setItem('publicaciones', JSON.stringify(pubs));
  
  console.log('📤 [DEBUG] Perfil publicado localmente con', serviciosValidos.length, 'servicios');
  
  // Intentar sincronizar con la API
  try {
    await sincronizarConAPI();
    console.log('✅ [DEBUG] Perfil sincronizado con API');
  } catch (error) {
    console.error('❌ [DEBUG] Error al sincronizar perfil con API:', error);
  }
}

/**
 * Configurar modal de imagen
 */
function configurarModalImagen() {
  console.log("🖼️ [DEBUG] Configurando modal de imagen...");
  
  const fotoContainer = document.querySelector('.foto-container');
  const modal = document.getElementById('modal-imagen');
  const modalClose = document.getElementById('modal-close');
  const uploadArea = document.getElementById('upload-area');
  const fileInput = document.getElementById('file-input');
  const imagePreview = document.getElementById('image-preview');
  const previewImg = document.getElementById('preview-img');
  const btnChange = document.getElementById('btn-change');
  const btnCancelar = document.getElementById('btn-cancelar');
  const btnGuardarImagen = document.getElementById('btn-guardar-imagen');

  console.log("🔍 [DEBUG] Elementos del modal encontrados:", {
    fotoContainer: !!fotoContainer,
    modal: !!modal,
    modalClose: !!modalClose,
    uploadArea: !!uploadArea,
    fileInput: !!fileInput,
    imagePreview: !!imagePreview,
    previewImg: !!previewImg,
    btnChange: !!btnChange,
    btnCancelar: !!btnCancelar,
    btnGuardarImagen: !!btnGuardarImagen
  });

  if (!fotoContainer) {
    console.warn("⚠️ [DEBUG] fotoContainer no encontrado, modal de imagen no disponible");
    return;
  }

  // Abrir modal al hacer clic en la foto
  fotoContainer.addEventListener('click', () => {
    if (modal) {
      modal.classList.add('active');
      resetearModal();
    }
  });

  // Cerrar modal
  const cerrarModal = () => {
    if (modal) {
      modal.classList.remove('active');
      resetearModal();
    }
  };

  if (modalClose) modalClose.addEventListener('click', cerrarModal);
  if (btnCancelar) btnCancelar.addEventListener('click', cerrarModal);

  // Cerrar modal al hacer clic en el overlay
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) cerrarModal();
    });
  }

  // Área de arrastrar y soltar
  if (uploadArea) {
    uploadArea.addEventListener('click', () => {
      if (fileInput) fileInput.click();
    });
    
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

  // Input file
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        procesarArchivo(e.target.files[0]);
      }
    });
  }

  // Botón cambiar imagen
  if (btnChange) {
    btnChange.addEventListener('click', () => {
      if (fileInput) fileInput.click();
    });
  }

  // Botón guardar imagen
  if (btnGuardarImagen) {
    btnGuardarImagen.addEventListener('click', () => {
      if (imagenSeleccionada) {
        guardarImagenPerfil(imagenSeleccionada);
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
      imagenSeleccionada = e.target.result;
      mostrarPreview(imagenSeleccionada);
    };
    reader.readAsDataURL(file);
  }

  function mostrarPreview(imagenBase64) {
    if (previewImg) previewImg.src = imagenBase64;
    if (uploadArea) uploadArea.style.display = 'none';
    if (imagePreview) imagePreview.style.display = 'block';
    if (btnGuardarImagen) btnGuardarImagen.disabled = false;
  }

  function resetearModal() {
    if (uploadArea) uploadArea.style.display = 'block';
    if (imagePreview) imagePreview.style.display = 'none';
    if (fileInput) fileInput.value = '';
    imagenSeleccionada = null;
    if (btnGuardarImagen) btnGuardarImagen.disabled = true;
  }
  
  console.log("✅ [DEBUG] Modal de imagen configurado");
}

/**
 * Guardar imagen de perfil en localStorage
 */
function guardarImagenPerfil(imagenBase64) {
  console.log("🖼️ [DEBUG] Guardando imagen de perfil...");
  
  datos.fotoPerfil = imagenBase64;
  localStorage.setItem(`register-especialista-${info.correo}`, JSON.stringify(datos));
  
  // Actualizar imagen en la vista
  const fotoVet = document.getElementById('foto-vet');
  if (fotoVet) {
    fotoVet.src = imagenBase64;
  }
  
  alert('Imagen de perfil guardada correctamente ✅');
}

/**
 * Cargar imagen de perfil guardada
 */
function cargarImagenPerfil() {
  console.log("🖼️ [DEBUG] Cargando imagen de perfil...");
  
  if (datos.fotoPerfil) {
    const fotoVet = document.getElementById('foto-vet');
    if (fotoVet) {
      fotoVet.src = datos.fotoPerfil;
      console.log("✅ [DEBUG] Imagen de perfil cargada");
    } else {
      console.warn("⚠️ [DEBUG] Elemento foto-vet no encontrado");
    }
  } else {
    console.log("ℹ️ [DEBUG] No hay imagen de perfil guardada");
  }
}

// ===============================================
// SISTEMA DE SERVICIOS CON CATÁLOGO
// ===============================================

const contenedorServicios = document.getElementById("servicios-container");
const btnAgregarServicio = document.getElementById("agregar-servicio");

/**
 * Renderizar servicios con catálogo desplegable - VERSIÓN COMPLETA ACTUALIZADA
 */
function renderServicios() {
  console.log("🔧 [DEBUG] Renderizando servicios...");
  
  if (!contenedorServicios) {
    console.warn("⚠️ [DEBUG] contenedorServicios no encontrado");
    return;
  }
  
  contenedorServicios.innerHTML = "";
  
  // NUEVA IMPLEMENTACIÓN: Verificar si hay servicios cargados desde la API
  if (!datos.servicios) {
    datos.servicios = [];
  }

  console.log(`🛠️ [DEBUG] Renderizando ${datos.servicios.length} servicios`);
  
  (datos.servicios || []).forEach((serv, i) => {
    const fila = document.createElement("div");
    fila.className = "serv-fila";
    
    // Crear select para el catálogo de servicios
    const selectServicio = document.createElement("select");
    selectServicio.className = "select-servicio";
    
    // Opción por defecto
    const optionDefault = document.createElement("option");
    optionDefault.value = "";
    optionDefault.textContent = "Selecciona un servicio";
    selectServicio.appendChild(optionDefault);
    
    // NUEVA IMPLEMENTACIÓN: Opción para servicios personalizados cargados desde API
    if (serv.nombre && !CATALOGO_SERVICIOS[serv.nombre]) {
      const optionPersonalizado = document.createElement("option");
      optionPersonalizado.value = serv.nombre;
      optionPersonalizado.textContent = `${serv.nombre} - $${serv.precio} (Personalizado)`;
      optionPersonalizado.selected = true;
      optionPersonalizado.dataset.precio = serv.precio;
      optionPersonalizado.dataset.categoria = serv.categoria || 'personalizado';
      selectServicio.appendChild(optionPersonalizado);
    }
    
    // Agregar opciones del catálogo organizadas por categoría
    const categorias = {
      "baño": "🛁 Baño Medicado",
      "desparacitante": "💊 Desparacitante", 
      "estetica": "✂️ Estética",
      "vacuna": "💉 Vacunas",
      "consulta": "🩺 Consultas"
    };
    
    Object.entries(categorias).forEach(([categoria, titulo]) => {
      // Crear grupo de opciones
      const optgroup = document.createElement("optgroup");
      optgroup.label = titulo;
      
      // Agregar servicios de esta categoría
      Object.entries(CATALOGO_SERVICIOS)
        .filter(([_, info]) => info.categoria === categoria)
        .forEach(([nombreServicio, info]) => {
          const option = document.createElement("option");
          option.value = nombreServicio;
          option.textContent = `${nombreServicio} - $${info.precio}`;
          option.dataset.precio = info.precio;
          option.dataset.categoria = info.categoria;
          
          // Seleccionar si coincide con el servicio actual
          if (serv.nombre === nombreServicio) {
            option.selected = true;
          }
          
          optgroup.appendChild(option);
        });
      
      selectServicio.appendChild(optgroup);
    });
    
    // Evento para actualizar precio automáticamente
    selectServicio.onchange = () => {
      const servicioSeleccionado = selectServicio.value;
      if (servicioSeleccionado && CATALOGO_SERVICIOS[servicioSeleccionado]) {
        // Actualizar nombre del servicio
        datos.servicios[i].nombre = servicioSeleccionado;
        
        // Actualizar precio automáticamente
        const precioSugerido = CATALOGO_SERVICIOS[servicioSeleccionado].precio;
        datos.servicios[i].precio = precioSugerido;
        inputPrecio.value = precioSugerido;
        inputPrecio.classList.add("precio-sugerido");
        
        // Efectos visuales
        selectServicio.classList.add("valido");
        inputPrecio.classList.add("valido");
        
        // NUEVA IMPLEMENTACIÓN: Actualizar perfil automáticamente
        actualizarPerfilTrasModificarServicio();
        
        console.log(`✅ Servicio actualizado: ${servicioSeleccionado} - ${precioSugerido}`);
      } else if (servicioSeleccionado) {
        // Servicio personalizado seleccionado
        datos.servicios[i].nombre = servicioSeleccionado;
        selectServicio.classList.add("valido");
        
        // NUEVA IMPLEMENTACIÓN: Actualizar perfil automáticamente
        actualizarPerfilTrasModificarServicio();
        
        console.log(`✅ Servicio personalizado seleccionado: ${servicioSeleccionado}`);
      } else {
        // Si no hay selección, limpiar
        datos.servicios[i].nombre = "";
        datos.servicios[i].precio = "";
        inputPrecio.value = "";
        inputPrecio.classList.remove("precio-sugerido");
        selectServicio.classList.remove("valido");
        inputPrecio.classList.remove("valido");
        
        // NUEVA IMPLEMENTACIÓN: Actualizar perfil automáticamente
        actualizarPerfilTrasModificarServicio();
      }
    };
    
    // Input para el precio (editable pero con valor sugerido)
    const inputPrecio = document.createElement("input");
    inputPrecio.type = "number";
    inputPrecio.value = serv.precio || "";
    inputPrecio.placeholder = "Precio";
    inputPrecio.className = "input-precio";
    inputPrecio.min = "0";
    inputPrecio.step = "10";
    
    // NUEVA IMPLEMENTACIÓN: Marcar precios de servicios de API
    if (serv.nombre && serv.precio) {
      if (CATALOGO_SERVICIOS[serv.nombre] && serv.precio === CATALOGO_SERVICIOS[serv.nombre].precio) {
        inputPrecio.classList.add("precio-sugerido");
      } else {
        inputPrecio.classList.add("precio-personalizado");
      }
    }
    
    inputPrecio.oninput = () => {
      datos.servicios[i].precio = inputPrecio.value;
      
      // Remover indicador de precio sugerido si se modifica
      inputPrecio.classList.remove("precio-sugerido");
      inputPrecio.classList.add("precio-personalizado");
      
      // Validación visual
      if (inputPrecio.value && parseFloat(inputPrecio.value) > 0) {
        inputPrecio.classList.add("valido");
        inputPrecio.classList.remove("invalido");
      } else {
        inputPrecio.classList.remove("valido");
        inputPrecio.classList.add("invalido");
      }
      
      // NUEVA IMPLEMENTACIÓN: Actualizar perfil automáticamente
      if (datos.servicios[i].nombre && inputPrecio.value && parseFloat(inputPrecio.value) > 0) {
        actualizarPerfilTrasModificarServicio();
        console.log(`✅ Precio actualizado para "${datos.servicios[i].nombre}": ${inputPrecio.value}`);
      }
    };
    
    // Botón eliminar con confirmación
    const btnEliminar = document.createElement("button");
    btnEliminar.innerHTML = "×";
    btnEliminar.className = "btn-eliminar-servicio";
    btnEliminar.type = "button";
    btnEliminar.title = "Eliminar servicio";
    btnEliminar.onclick = () => {
      if (confirm(`¿Eliminar el servicio "${serv.nombre || 'sin nombre'}"?`)) {
        eliminarServicio(i);
      }
    };
    
    // NUEVA IMPLEMENTACIÓN: Indicador de origen del servicio
    const indicadorOrigen = document.createElement("span");
    indicadorOrigen.className = "indicador-origen";
    if (serv.id) {
      indicadorOrigen.textContent = "🌐";
      indicadorOrigen.title = "Servicio sincronizado con la API";
    } else if (CATALOGO_SERVICIOS[serv.nombre]) {
      indicadorOrigen.textContent = "📋";
      indicadorOrigen.title = "Servicio del catálogo oficial";
    } else {
      indicadorOrigen.textContent = "✏️";
      indicadorOrigen.title = "Servicio personalizado local";
    }
    
    // Ensamblar la fila
    fila.appendChild(selectServicio);
    fila.appendChild(inputPrecio);
    fila.appendChild(indicadorOrigen);
    fila.appendChild(btnEliminar);
    
    // Agregar clase de animación para servicios nuevos
    if (serv.esNuevo) {
      fila.classList.add("nuevo");
      delete datos.servicios[i].esNuevo;
    }
    
    contenedorServicios.appendChild(fila);
  });
  
  // Agregar mensaje informativo si no hay servicios
  if (!datos.servicios || datos.servicios.length === 0) {
    const mensajeInfo = document.createElement("div");
    mensajeInfo.className = "catalogo-info";
    mensajeInfo.innerHTML = `
      <span>🛠️ Agrega servicios de nuestro catálogo oficial con precios sugeridos.</span>
      <br>
      <small>Los servicios se guardarán localmente. La sincronización con la API se realizará cuando esté disponible.</small>
    `;
    contenedorServicios.appendChild(mensajeInfo);
  }
  
  console.log(`✅ [DEBUG] ${datos.servicios?.length || 0} servicios renderizados (API de servicios pendiente de implementación)`);
  
  // NUEVA IMPLEMENTACIÓN: Notificar al usuario sobre el estado de la API de servicios
  if (datos.servicios && datos.servicios.length > 0) {
    const serviciosConAPI = datos.servicios.filter(s => s.id).length;
    const serviciosLocales = datos.servicios.length - serviciosConAPI;
    
    if (serviciosConAPI > 0) {
      console.log(`📊 [DEBUG] Servicios: ${serviciosConAPI} sincronizados con API, ${serviciosLocales} solo locales`);
    } else {
      console.log(`📊 [DEBUG] Todos los servicios están solo en localStorage (API no disponible)`);
    }
  }
}

function eliminarServicio(indice) {
  datos.servicios.splice(indice, 1);
  localStorage.setItem(`register-especialista-${info.correo}`, JSON.stringify(datos));
  renderServicios();
  
  // NUEVA IMPLEMENTACIÓN: Actualizar publicación automáticamente
  try {
    publicarPerfilEnInicio();
    console.log("✅ [DEBUG] Perfil actualizado automáticamente tras eliminar servicio");
  } catch (error) {
    console.warn("⚠️ [DEBUG] Error al actualizar perfil automáticamente:", error);
  }
  
  alert("Servicio eliminado correctamente ✅");
}

function limpiarServiciosVacios() {
  if (!datos.servicios) return;
  
  datos.servicios = datos.servicios.filter(servicio => {
    // Mantener servicios que tengan nombre y precio válidos
    return servicio.nombre && 
           servicio.nombre.trim() !== '' && 
           servicio.precio && 
           servicio.precio.trim() !== '' &&
           parseFloat(servicio.precio) > 0;
  });
  
  renderServicios();
}

// Agregar servicio con marca de nuevo
if (btnAgregarServicio) {
  btnAgregarServicio.addEventListener("click", () => {
    if (!datos.servicios) datos.servicios = [];
    datos.servicios.push({ nombre: "", precio: "", esNuevo: true });
    renderServicios();
    
    console.log("➕ [DEBUG] Nuevo servicio agregado al formulario");
  });
}

/**
 * NUEVA FUNCIÓN: Actualizar perfil cuando se modifica un servicio
 */
function actualizarPerfilTrasModificarServicio() {
  console.log("🔄 [DEBUG] Actualizando perfil tras modificar servicio...");
  
  // Guardar cambios en localStorage
  localStorage.setItem(`register-especialista-${info.correo}`, JSON.stringify(datos));
  
  // Actualizar publicación automáticamente
  try {
    publicarPerfilEnInicio();
    console.log("✅ [DEBUG] Perfil actualizado automáticamente tras modificar servicio");
  } catch (error) {
    console.warn("⚠️ [DEBUG] Error al actualizar perfil automáticamente:", error);
  }
}

/**
 * Función para validar servicios antes de guardar - ACTUALIZADA
 */
function validarServicios() {
  if (!datos.servicios) return true;
  
  const serviciosInvalidos = datos.servicios.filter(servicio => {
    // Permitir servicios del catálogo Y servicios personalizados con ID de API
    return servicio.nombre && 
           !CATALOGO_SERVICIOS[servicio.nombre] && 
           !servicio.id; // No tiene ID de la API
  });
  
  if (serviciosInvalidos.length > 0) {
    console.warn("Servicios no válidos encontrados:", serviciosInvalidos);
    return false;
  }
  
  return true;
}

/**
 * Función para exportar servicios con información completa - ACTUALIZADA
 */
function exportarServiciosCompletos() {
  if (!datos.servicios) return [];
  
  return datos.servicios.map(servicio => {
    const infoCompleta = CATALOGO_SERVICIOS[servicio.nombre];
    return {
      nombre: servicio.nombre,
      precio: servicio.precio,
      categoria: infoCompleta ? infoCompleta.categoria : (servicio.categoria || 'personalizado'),
      precioSugerido: infoCompleta ? infoCompleta.precio : servicio.precio,
      esDelCatalogo: !!infoCompleta,
      idAPI: servicio.id || null,
      origen: servicio.id ? 'api' : (infoCompleta ? 'catalogo' : 'local')
    };
  });
}

/**
 * NUEVA FUNCIÓN: Verificar estado de las publicaciones (para debugging)
 */
function verificarPublicaciones() {
  console.log("🔍 [DEBUG] Verificando estado de publicaciones...");
  
  const publicaciones = JSON.parse(localStorage.getItem('publicaciones')) || [];
  console.log("📋 [DEBUG] Total de publicaciones:", publicaciones.length);
  
  const miPerfil = publicaciones.find(p => p.correo === info.correo);
  if (miPerfil) {
    console.log("✅ [DEBUG] Mi perfil encontrado en publicaciones:");
    console.log("📧 Correo:", miPerfil.correo);
    console.log("👤 Nombre:", miPerfil.nombre);
    console.log("🏥 Consultorio:", miPerfil.nombreVeterinaria);
    console.log("🛠️ Servicios:", miPerfil.servicios?.length || 0);
    console.log("📅 Última actualización:", miPerfil.fechaActualizacion);
    
    if (miPerfil.servicios && miPerfil.servicios.length > 0) {
      console.log("🔧 [DEBUG] Detalles de servicios publicados:");
      miPerfil.servicios.forEach((servicio, index) => {
        console.log(`  ${index + 1}. ${servicio.nombre} - ${servicio.precio}`);
      });
    } else {
      console.warn("⚠️ [DEBUG] ¡No hay servicios en la publicación!");
    }
  } else {
    console.warn("⚠️ [DEBUG] ¡Mi perfil NO se encontró en publicaciones!");
  }
  
  return miPerfil;
}

/**
 * Inicializar el sistema de catálogo - ACTUALIZADO CON VERIFICACIÓN
 */
function inicializarCatalogoServicios() {
  console.log("📋 [DEBUG] Inicializando catálogo de servicios...");
  console.log("📊 Servicios disponibles en catálogo:", Object.keys(CATALOGO_SERVICIOS).length);
  
  // Validar servicios existentes
  if (datos.servicios && datos.servicios.length > 0) {
    try {
      const serviciosValidos = validarServicios();
      if (!serviciosValidos) {
        console.warn("⚠️ Algunos servicios son personalizados y podrían necesitar validación");
      }
      
      // Mostrar estadísticas de servicios
      const serviciosCompletos = exportarServiciosCompletos();
      const estadisticas = {
        total: serviciosCompletos.length,
        catalogo: serviciosCompletos.filter(s => s.esDelCatalogo).length,
        api: serviciosCompletos.filter(s => s.idAPI).length,
        personalizados: serviciosCompletos.filter(s => s.origen === 'local').length
      };
      
      console.log("📊 Estadísticas de servicios:", estadisticas);
      
    } catch (error) {
      console.warn("⚠️ [DEBUG] Error al validar servicios:", error);
    }
  }
  
  // NUEVA IMPLEMENTACIÓN: Verificar estado de publicaciones
  setTimeout(() => {
    verificarPublicaciones();
  }, 1000);
  
  console.log("✅ [DEBUG] Catálogo de servicios inicializado");
}

// =============== SISTEMA DE GESTIÓN DE CITAS ===============

/**
 * Inicializar sistema de citas
 */
function inicializarSistemaCitas() {
  console.log("📅 [DEBUG] Inicializando sistema de citas...");
  
  try {
    configurarFiltrosCitas();
    configurarLimpiarBandejaEspecialista();
    cargarCitas();
    console.log("✅ [DEBUG] Sistema de citas inicializado");
  } catch (error) {
    console.error("❌ [DEBUG] Error al inicializar sistema de citas:", error);
  }
}

/**
 * Configurar filtros de citas
 */
function configurarFiltrosCitas() {
  const filtros = document.querySelectorAll('.filtro-btn');
  
  console.log(`🔍 [DEBUG] Filtros encontrados: ${filtros.length}`);
  
  filtros.forEach(filtro => {
    filtro.addEventListener('click', () => {
      // Actualizar filtro activo
      filtros.forEach(f => f.classList.remove('active'));
      filtro.classList.add('active');
      
      // Actualizar filtro actual
      if (filtro.id === 'filtro-todas') filtroActual = 'todas';
      else if (filtro.id === 'filtro-pendientes') filtroActual = 'pendiente';
      else if (filtro.id === 'filtro-aceptadas') filtroActual = 'aceptada';
      else if (filtro.id === 'filtro-rechazadas') filtroActual = 'rechazada';
      
      // Re-renderizar citas
      renderizarCitas();
    });
  });
}

/**
 * Cargar citas del especialista
 */
function cargarCitas() {
  console.log("📅 [DEBUG] Cargando citas del especialista...");
  
  const citasGuardadas = localStorage.getItem(`citas-${info.correo}`);
  citas = citasGuardadas ? JSON.parse(citasGuardadas) : [];
  
  console.log(`📋 [DEBUG] ${citas.length} citas cargadas`);
  
  actualizarEstadisticas();
  renderizarCitas();
}

/**
 * Actualizar estadísticas de citas
 */
function actualizarEstadisticas() {
  const pendientes = citas.filter(c => c.estado === 'pendiente').length;
  const aceptadas = citas.filter(c => c.estado === 'aceptada').length;
  const rechazadas = citas.filter(c => c.estado === 'rechazada').length;
  
  const statPendientes = document.getElementById('stat-pendientes');
  const statAceptadas = document.getElementById('stat-aceptadas');
  const statRechazadas = document.getElementById('stat-rechazadas');
  
  if (statPendientes) statPendientes.textContent = `${pendientes} Pendientes`;
  if (statAceptadas) statAceptadas.textContent = `${aceptadas} Aceptadas`;
  if (statRechazadas) statRechazadas.textContent = `${rechazadas} Rechazadas`;
  
  console.log(`📊 [DEBUG] Estadísticas actualizadas: ${pendientes}P, ${aceptadas}A, ${rechazadas}R`);
}

/**
 * Renderizar lista de citas
 */
function renderizarCitas() {
  const container = document.getElementById('citas-container');
  const vacio = document.getElementById('citas-vacio');
  
  if (!container) {
    console.warn("⚠️ [DEBUG] citas-container no encontrado");
    return;
  }
  
  // Filtrar citas según filtro actual
  let citasFiltradas = citas;
  if (filtroActual !== 'todas') {
    citasFiltradas = citas.filter(c => c.estado === filtroActual);
  }
  
  // Ordenar por fecha de creación (más recientes primero)
  citasFiltradas.sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion));
  
  if (citasFiltradas.length === 0) {
    container.classList.add('oculto');
    if (vacio) vacio.classList.remove('oculto');
    return;
  }
  
  container.classList.remove('oculto');
  if (vacio) vacio.classList.add('oculto');
  
  container.innerHTML = '';
  
  citasFiltradas.forEach(cita => {
    const citaCard = crearTarjetaCita(cita);
    container.appendChild(citaCard);
  });
  
  console.log(`📋 [DEBUG] ${citasFiltradas.length} citas renderizadas (filtro: ${filtroActual})`);
}

/**
 * Crear tarjeta de cita
 */
function crearTarjetaCita(cita) {
  const card = document.createElement('div');
  card.className = `cita-card ${cita.estado}`;
  
  card.innerHTML = `
    <div class="cita-header">
      <div class="cita-info-principal">
        <div class="cita-tutor">${cita.nombreTutor}</div>
        <div class="cita-servicio">${cita.servicio} - $${cita.precio}</div>
      </div>
      <span class="cita-estado ${cita.estado}">${obtenerTextoEstado(cita.estado)}</span>
    </div>
    
    <div class="cita-detalles">
      <div class="cita-detalle">
        <span class="cita-detalle-icono">📅</span>
        <span class="cita-detalle-texto">Fecha:</span>
        <span class="cita-detalle-valor">${formatearFecha(cita.fecha)}</span>
      </div>
      <div class="cita-detalle">
        <span class="cita-detalle-icono">🕒</span>
        <span class="cita-detalle-texto">Hora:</span>
        <span class="cita-detalle-valor">${cita.horario}</span>
      </div>
      <div class="cita-detalle">
        <span class="cita-detalle-icono">📧</span>
        <span class="cita-detalle-texto">Contacto:</span>
        <span class="cita-detalle-valor">${cita.tutorCorreo}</span>
      </div>
    </div>
    
    <div class="cita-motivo">
      <span class="cita-motivo-label">Motivo de la consulta:</span>
      <div class="cita-motivo-texto">${cita.motivo}</div>
    </div>
    
    <div class="cita-acciones">
      ${cita.estado === 'pendiente' ? `
        <button class="btn-cita btn-aceptar" onclick="gestionarCita('${cita.id}', 'aceptada')">
          ✅ Aceptar
        </button>
        <button class="btn-cita btn-rechazar" onclick="gestionarCita('${cita.id}', 'rechazada')">
          ❌ Rechazar
        </button>
      ` : ''}
    </div>
    
    <div class="cita-timestamp">
      Recibida: ${formatearTimestamp(cita.fechaCreacion)}
      ${cita.fechaRespuesta ? `• Respondida: ${formatearTimestamp(cita.fechaRespuesta)}` : ''}
    </div>
  `;
  
  return card;
}

/**
 * Gestionar cita (aceptar/rechazar) - ACTUALIZADA CON REGENERACIÓN DE GRÁFICAS
 */
function gestionarCita(citaId, nuevoEstado) {
  const accion = nuevoEstado === 'aceptada' ? 'aceptar' : 'rechazar';
  
  if (!confirm(`¿Estás seguro de ${accion} esta cita?`)) {
    return;
  }
  
  // Encontrar la cita
  const indiceCita = citas.findIndex(c => c.id === citaId);
  if (indiceCita === -1) {
    alert('Error: Cita no encontrada');
    return;
  }
  
  // Actualizar estado
  citas[indiceCita].estado = nuevoEstado;
  citas[indiceCita].fechaRespuesta = new Date().toISOString();
  
  // Guardar cambios
  localStorage.setItem(`citas-${info.correo}`, JSON.stringify(citas));
  
  // Actualizar vista del tutor también
  actualizarCitaTutor(citas[indiceCita]);
  
  // Actualizar vista
  actualizarEstadisticas();
  renderizarCitas();
  
  // Regenerar gráficas si está en la pestaña de datos
  const tabDatos = document.getElementById('tab-datos');
  if (tabDatos && tabDatos.classList.contains('active')) {
    try {
      generarGraficasEstadisticasEspecialista(info.correo);
    } catch (error) {
      console.error("❌ [DEBUG] Error al regenerar gráficas:", error);
    }
  }
  
  alert(`Cita ${nuevoEstado} correctamente ✅`);
}

/**
 * Actualizar cita en la vista del tutor
 */
function actualizarCitaTutor(cita) {
  const citasTutor = JSON.parse(localStorage.getItem(`citas-tutor-${cita.tutorCorreo}`)) || [];
  const indiceCitaTutor = citasTutor.findIndex(c => c.id === cita.id);
  
  if (indiceCitaTutor !== -1) {
    citasTutor[indiceCitaTutor] = { ...cita };
    localStorage.setItem(`citas-tutor-${cita.tutorCorreo}`, JSON.stringify(citasTutor));
  }
}

/**
 * Funciones auxiliares
 */
function obtenerTextoEstado(estado) {
  const estados = {
    'pendiente': 'Pendiente',
    'aceptada': 'Aceptada',
    'rechazada': 'Rechazada'
  };
  return estados[estado] || estado;
}

function formatearFecha(fecha) {
  const date = new Date(fecha);
  return date.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatearTimestamp(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Configurar botón limpiar bandeja del especialista
 */
function configurarLimpiarBandejaEspecialista() {
  const btnLimpiar = document.getElementById('btn-limpiar-bandeja-especialista');
  
  if (btnLimpiar) {
    btnLimpiar.addEventListener('click', () => {
      limpiarBandejaEspecialista();
    });
  }
}

/**
 * Limpiar bandeja del especialista - SOLO ELIMINA CITAS RECHAZADAS
 */
function limpiarBandejaEspecialista() {
  // Solo filtrar citas rechazadas para eliminar
  const citasAEliminar = citas.filter(c => c.estado === 'rechazada');
  
  if (citasAEliminar.length === 0) {
    alert('No hay citas rechazadas para eliminar.');
    return;
  }
  
  const mensaje = `¿Estás seguro de eliminar ${citasAEliminar.length} cita(s) rechazada(s)?\n\nLas citas pendientes y aceptadas se mantendrán para preservar las estadísticas.`;
  
  if (confirm(mensaje)) {
    // Mantener citas pendientes Y aceptadas (eliminar solo rechazadas)
    citas = citas.filter(c => c.estado === 'pendiente' || c.estado === 'aceptada');
    
    // Guardar cambios
    localStorage.setItem(`citas-${info.correo}`, JSON.stringify(citas));
    
    // Actualizar vista
    actualizarEstadisticas();
    renderizarCitas();
    
    // Regenerar gráficas si está en la pestaña de datos
    const tabDatos = document.getElementById('tab-datos');
    if (tabDatos && tabDatos.classList.contains('active')) {
      try {
        generarGraficasEstadisticasEspecialista(info.correo);
      } catch (error) {
        console.error("❌ [DEBUG] Error al regenerar gráficas:", error);
      }
    }
    
    alert(`Bandeja limpiada correctamente ✅\n${citasAEliminar.length} cita(s) rechazada(s) eliminada(s)\nCitas aceptadas preservadas para las estadísticas.`);
  }
}

// =============== SISTEMA DE GRÁFICAS PARA ESPECIALISTA ===============

/**
 * Generar gráficas de estadísticas para el especialista
 */
function generarGraficasEstadisticasEspecialista(correoEspecialista) {
  console.log("📊 [ESPECIALISTA] Generando gráficas para:", correoEspecialista);
  
  // Obtener citas del especialista
  const citasEspecialista = JSON.parse(localStorage.getItem(`citas-${correoEspecialista}`)) || [];
  
  // Filtrar solo citas aceptadas
  const citasAceptadas = citasEspecialista.filter(cita => cita.estado === 'aceptada');
  
  console.log("✅ [ESPECIALISTA] Citas aceptadas encontradas:", citasAceptadas.length);
  
  if (citasAceptadas.length === 0) {
    mostrarGraficasVaciasEspecialista();
    return;
  }
  
  // Procesar datos para las gráficas
  const datosHorarios = procesarDatosHorariosEspecialista(citasAceptadas);
  const datosServicios = procesarDatosServiciosEspecialista(citasAceptadas);
  
  // Generar las gráficas
  generarGraficaHorariosEspecialista(datosHorarios);
  generarGraficaServiciosEspecialista(datosServicios);
}

/**
 * Procesar datos de horarios para especialista
 */
function procesarDatosHorariosEspecialista(citasAceptadas) {
  const conteoHorarios = {};
  
  citasAceptadas.forEach(cita => {
    const horario = cita.horario;
    if (horario) {
      // Agrupar por rangos de hora
      const hora = horario.split(':')[0];
      const rango = `${hora}h`;
      
      conteoHorarios[rango] = (conteoHorarios[rango] || 0) + 1;
    }
  });
  
  // Convertir a array y ordenar
  const datosOrdenados = Object.entries(conteoHorarios)
    .map(([horario, cantidad]) => ({ horario, cantidad }))
    .sort((a, b) => {
      // Ordenar por hora
      const horaA = parseInt(a.horario.replace('h', ''));
      const horaB = parseInt(b.horario.replace('h', ''));
      return horaA - horaB;
    });
  
  console.log("⏰ [ESPECIALISTA] Datos de horarios procesados:", datosOrdenados);
  return datosOrdenados;
}

/**
 * Procesar datos de servicios para especialista
 */
function procesarDatosServiciosEspecialista(citasAceptadas) {
  const conteoServicios = {};
  
  citasAceptadas.forEach(cita => {
    const servicio = cita.servicio;
    if (servicio) {
      conteoServicios[servicio] = (conteoServicios[servicio] || 0) + 1;
    }
  });
  
  // Convertir a array y ordenar por cantidad (mayor a menor)
  const datosOrdenados = Object.entries(conteoServicios)
    .map(([servicio, cantidad]) => ({ servicio, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, 5); // Tomar solo los top 5
  
  console.log("🔬 [ESPECIALISTA] Datos de servicios procesados:", datosOrdenados);
  return datosOrdenados;
}

/**
 * Generar gráfica de horarios para especialista
 */
function generarGraficaHorariosEspecialista(datosHorarios) {
  console.log("📊 [DEBUG] Generando gráfica de horarios...");
  
  // Encontrar o crear contenedor después de la sección de servicios
  let container = document.querySelector('.estadisticas-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'estadisticas-container';
    
    // Buscar el contenedor de servicios en la pestaña de datos
    const datosSection = document.getElementById('datos');
    if (datosSection) {
      datosSection.appendChild(container);
      console.log("✅ [DEBUG] Contenedor de estadísticas creado");
    } else {
      console.error("❌ [DEBUG] Sección datos no encontrada");
      return;
    }
  }
  
  // Limpiar contenedor
  container.innerHTML = '';
  
  // Crear tarjeta de horarios
  const cardHorarios = document.createElement('div');
  cardHorarios.className = 'estadistica-card';
  
  if (datosHorarios.length === 0) {
    cardHorarios.innerHTML = `
      <h4>HORARIOS MÁS CONCURRIDOS</h4>
      <div class="estadisticas-vacio">
        <div class="icono-vacio">🕒</div>
        <p>No hay datos de horarios</p>
      </div>
    `;
  } else {
    const maxCantidad = Math.max(...datosHorarios.map(d => d.cantidad));
    
    // Generar marcas del eje Y
    const marcasY = [];
    for (let i = maxCantidad; i >= 0; i -= Math.ceil(maxCantidad / 4)) {
      if (i >= 0) marcasY.push(i);
    }
    
    cardHorarios.innerHTML = `
      <h4>HORARIOS MÁS CONCURRIDOS</h4>
      <div class="grafica-container">
        <div class="eje-y">
          ${marcasY.map(marca => `<div class="marca-y">${marca}</div>`).join('')}
        </div>
        <div class="grafica-barras">
          ${datosHorarios.map(dato => {
            const altura = (dato.cantidad / maxCantidad) * 100;
            const esDestacada = dato.cantidad === maxCantidad;
            return `
              <div class="barra-container">
                <div class="barra ${esDestacada ? 'destacada' : ''}" 
                     style="height: ${altura}%" 
                     data-value="${dato.cantidad}">
                </div>
                <div class="etiqueta">${dato.horario}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }
  
  container.appendChild(cardHorarios);
  console.log("✅ [DEBUG] Gráfica de horarios generada");
}

/**
 * Generar gráfica de servicios para especialista
 */
function generarGraficaServiciosEspecialista(datosServicios) {
  console.log("📊 [DEBUG] Generando gráfica de servicios...");
  
  const container = document.querySelector('.estadisticas-container');
  
  if (!container) {
    console.error("❌ [DEBUG] Contenedor de estadísticas no encontrado");
    return;
  }
  
  // Crear tarjeta de servicios
  const cardServicios = document.createElement('div');
  cardServicios.className = 'estadistica-card';
  
  if (datosServicios.length === 0) {
    cardServicios.innerHTML = `
      <h4>SERVICIOS MÁS SOLICITADOS</h4>
      <div class="estadisticas-vacio">
        <div class="icono-vacio">🔬</div>
        <p>No hay datos de servicios</p>
      </div>
    `;
  } else {
    const maxCantidad = Math.max(...datosServicios.map(d => d.cantidad));
    
    // Generar marcas del eje Y
    const marcasY = [];
    for (let i = maxCantidad; i >= 0; i -= Math.ceil(maxCantidad / 4)) {
      if (i >= 0) marcasY.push(i);
    }
    
    cardServicios.innerHTML = `
      <h4>SERVICIOS MÁS SOLICITADOS</h4>
      <div class="grafica-container">
        <div class="eje-y">
          ${marcasY.map(marca => `<div class="marca-y">${marca}</div>`).join('')}
        </div>
        <div class="grafica-barras">
          ${datosServicios.map(dato => {
            const altura = (dato.cantidad / maxCantidad) * 100;
            const esDestacada = dato.cantidad === maxCantidad;
            // Acortar nombres largos de servicios
            const nombreCorto = dato.servicio.length > 12 
              ? dato.servicio.substring(0, 10) + '...' 
              : dato.servicio;
            return `
              <div class="barra-container">
                <div class="barra ${esDestacada ? 'destacada' : ''}" 
                     style="height: ${altura}%" 
                     data-value="${dato.cantidad}"
                     title="${dato.servicio}: ${dato.cantidad} citas">
                </div>
                <div class="etiqueta" title="${dato.servicio}">${nombreCorto}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }
  
  container.appendChild(cardServicios);
  console.log("✅ [DEBUG] Gráfica de servicios generada");
}

/**
 * Mostrar gráficas vacías para especialista
 */
function mostrarGraficasVaciasEspecialista() {
  console.log("📊 [DEBUG] Mostrando gráficas vacías...");
  
  let container = document.querySelector('.estadisticas-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'estadisticas-container';
    
    const datosSection = document.getElementById('datos');
    if (datosSection) {
      datosSection.appendChild(container);
    } else {
      console.error("❌ [DEBUG] Sección datos no encontrada para gráficas vacías");
      return;
    }
  }
  
  container.innerHTML = `
    <div class="estadistica-card">
      <h4>HORARIOS MÁS CONCURRIDOS</h4>
      <div class="estadisticas-vacio">
        <div class="icono-vacio">🕒</div>
        <p>No hay citas aceptadas aún</p>
      </div>
    </div>
    <div class="estadistica-card">
      <h4>SERVICIOS MÁS SOLICITADOS</h4>
      <div class="estadisticas-vacio">
        <div class="icono-vacio">🔬</div>
        <p>No hay citas aceptadas aún</p>
      </div>
    </div>
  `;
  
  console.log("📊 [ESPECIALISTA] Mostrando gráficas vacías - No hay citas aceptadas");
}

console.log("✅ [DEBUG] perfil-especialista.js completamente cargado y ejecutado");