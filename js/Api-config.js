/**
 * Configuración de la API y funciones de conexión HTTP
 * Este archivo maneja todas las llamadas al backend de Javalin
 */

// Configuración base de la API
const API_BASE_URL = 'http://3.233.74.16:7000/api';

/**
 * Función auxiliar para realizar peticiones HTTP
 * @param {string} endpoint - Endpoint de la API
 * @param {Object} options - Opciones de la petición
 * @returns {Promise} - Respuesta de la API
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const finalOptions = { ...defaultOptions, ...options };

  try {
    console.log(`🌐 [API] ${finalOptions.method || 'GET'} ${url}`);
    const response = await fetch(url, finalOptions);
    const data = await response.json();
    
    console.log(`📡 [API] Response Status: ${response.status}`, data);
    
    if (!response.ok) {
      throw new Error(data.message || 'Error en la petición');
    }
    
    return data;
  } catch (error) {
    console.error('❌ [API] Error en apiRequest:', error);
    throw error;
  }
}

/**
 * API de usuarios - Funciones de autenticación y registro
 */
const UsuarioAPI = {
  /**
   * Iniciar sesión
   * @param {string} correo - Correo del usuario
   * @param {string} contrasena - Contraseña del usuario
   * @returns {Promise} - Datos del usuario autenticado
   */
  async login(correo, contrasena) {
    console.log(`🔐 [UsuarioAPI] Iniciando sesión para: ${correo}`);
    try {
      const response = await apiRequest('/usuarios/login', {
        method: 'POST',
        body: JSON.stringify({ correo, contrasena })
      });
      console.log('✅ [UsuarioAPI] Login exitoso:', response);
      return response;
    } catch (error) {
      console.error('❌ [UsuarioAPI] Error en login:', error);
      throw error;
    }
  },

  /**
   * Registrar tutor
   * @param {Object} datosUsuario - Datos del tutor
   * @returns {Promise} - Usuario creado
   */
  async registrarTutor(datosUsuario) {
    console.log('👤 [UsuarioAPI] Registrando tutor:', datosUsuario);
    try {
      const response = await apiRequest('/usuarios/tutor', {
        method: 'POST',
        body: JSON.stringify(datosUsuario)
      });
      console.log('✅ [UsuarioAPI] Tutor registrado:', response);
      return response;
    } catch (error) {
      console.error('❌ [UsuarioAPI] Error al registrar tutor:', error);
      throw error;
    }
  },

  /**
   * Registrar veterinario/especialista
   * @param {Object} datosUsuario - Datos del veterinario
   * @returns {Promise} - Usuario creado
   */
  async registrarVeterinario(datosUsuario) {
    console.log('👨‍⚕️ [UsuarioAPI] Registrando veterinario:', datosUsuario);
    try {
      const response = await apiRequest('/usuarios/veterinario', {
        method: 'POST',
        body: JSON.stringify(datosUsuario)
      });
      console.log('✅ [UsuarioAPI] Veterinario registrado:', response);
      return response;
    } catch (error) {
      console.error('❌ [UsuarioAPI] Error al registrar veterinario:', error);
      throw error;
    }
  },

  /**
   * Obtener todos los veterinarios para mostrar en el inicio
   * @returns {Promise} - Lista de veterinarios
   */
  async obtenerVeterinarios() {
    console.log('👨‍⚕️ [UsuarioAPI] Obteniendo veterinarios');
    try {
      const response = await apiRequest('/usuarios/veterinarios');
      console.log('✅ [UsuarioAPI] Veterinarios obtenidos:', response);
      return response;
    } catch (error) {
      console.error('❌ [UsuarioAPI] Error al obtener veterinarios:', error);
      throw error;
    }
  },

  /**
   * Obtener todos los usuarios
   * @returns {Promise} - Lista de usuarios
   */
  async obtenerTodosLosUsuarios() {
    console.log('👥 [UsuarioAPI] Obteniendo todos los usuarios');
    try {
      const response = await apiRequest('/usuarios');
      console.log('✅ [UsuarioAPI] Usuarios obtenidos:', response);
      return response;
    } catch (error) {
      console.error('❌ [UsuarioAPI] Error al obtener usuarios:', error);
      throw error;
    }
  },

  /**
   * Obtener usuario por ID
   * @param {number} id - ID del usuario
   * @returns {Promise} - Datos del usuario
   */
  async obtenerUsuario(id) {
    console.log(`👤 [UsuarioAPI] Obteniendo usuario ID: ${id}`);
    try {
      const response = await apiRequest(`/usuarios/${id}`);
      console.log('✅ [UsuarioAPI] Usuario obtenido:', response);
      return response;
    } catch (error) {
      console.error(`❌ [UsuarioAPI] Error al obtener usuario ${id}:`, error);
      throw error;
    }
  },

  /**
   * Obtener usuario por correo electrónico
   * @param {string} correo - Correo del usuario
   * @returns {Promise} - Datos del usuario
   */
  async obtenerUsuarioPorCorreo(correo) {
    console.log(`📧 [UsuarioAPI] Buscando usuario por correo: ${correo}`);
    try {
      // Obtener todos los usuarios y buscar por correo
      const response = await this.obtenerTodosLosUsuarios();
      
      if (!response.success || !Array.isArray(response.data)) {
        throw new Error('Respuesta inválida de la API');
      }

      const usuario = response.data.find(u => 
        u.correo && u.correo.toLowerCase() === correo.toLowerCase()
      );

      if (!usuario) {
        throw new Error(`Usuario no encontrado con correo: ${correo}`);
      }

      console.log('✅ [UsuarioAPI] Usuario encontrado por correo:', usuario);
      return {
        success: true,
        data: usuario,
        message: 'Usuario encontrado'
      };
    } catch (error) {
      console.error(`❌ [UsuarioAPI] Error al buscar usuario por correo ${correo}:`, error);
      throw error;
    }
  },

  /**
   * Actualizar usuario
   * @param {number} id - ID del usuario
   * @param {Object} datosUsuario - Datos actualizados del usuario
   * @returns {Promise} - Usuario actualizado
   */
  async actualizarUsuario(id, datosUsuario) {
    console.log(`📝 [UsuarioAPI] Actualizando usuario ID: ${id}`, datosUsuario);
    try {
      const response = await apiRequest(`/usuarios/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datosUsuario)
      });
      console.log('✅ [UsuarioAPI] Usuario actualizado:', response);
      return response;
    } catch (error) {
      console.error(`❌ [UsuarioAPI] Error al actualizar usuario ${id}:`, error);
      throw error;
    }
  }
};

/**
 * API de mascotas - VERSIÓN COMPLETA
 */
const MascotaAPI = {
  /**
   * Obtener mascotas de un usuario
   * @param {number} usuarioId - ID del usuario
   * @returns {Promise} - Lista de mascotas
   */
  async obtenerMascotasUsuario(usuarioId) {
    console.log(`🐾 [MascotaAPI] Obteniendo mascotas del usuario ${usuarioId}`);
    try {
      const response = await apiRequest(`/usuarios/${usuarioId}/mascotas`);
      console.log(`✅ [MascotaAPI] Mascotas del usuario ${usuarioId} obtenidas:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [MascotaAPI] Error al obtener mascotas del usuario ${usuarioId}:`, error);
      throw error;
    }
  },

  /**
   * Obtener todas las mascotas
   * @returns {Promise} - Lista de todas las mascotas
   */
  async obtenerTodasLasMascotas() {
    console.log('🐾 [MascotaAPI] Obteniendo todas las mascotas');
    try {
      const response = await apiRequest('/mascotas');
      console.log('✅ [MascotaAPI] Todas las mascotas obtenidas:', response);
      return response;
    } catch (error) {
      console.error('❌ [MascotaAPI] Error al obtener todas las mascotas:', error);
      throw error;
    }
  },

  /**
   * Obtener mascota por ID
   * @param {number} id - ID de la mascota
   * @returns {Promise} - Datos de la mascota
   */
  async obtenerMascota(id) {
    console.log(`🐾 [MascotaAPI] Obteniendo mascota ID: ${id}`);
    try {
      const response = await apiRequest(`/mascotas/${id}`);
      console.log(`✅ [MascotaAPI] Mascota ${id} obtenida:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [MascotaAPI] Error al obtener mascota ${id}:`, error);
      throw error;
    }
  },

  /**
   * Crear nueva mascota
   * @param {Object} datosMascota - Datos de la mascota a crear
   * @param {string} datosMascota.nombre - Nombre de la mascota
   * @param {string} datosMascota.raza - Raza de la mascota
   * @param {string} datosMascota.fechaNacimiento - Fecha de nacimiento (YYYY-MM-DD)
   * @param {number} datosMascota.idSexo - 1 para Macho, 2 para Hembra
   * @param {number} datosMascota.idUsuario - ID del usuario propietario
   * @returns {Promise} - Mascota creada
   */
  async crearMascota(datosMascota) {
    console.log('🐾 [MascotaAPI] Creando mascota:', datosMascota);
    try {
      const response = await apiRequest('/mascotas', {
        method: 'POST',
        body: JSON.stringify(datosMascota)
      });
      console.log('✅ [MascotaAPI] Mascota creada:', response);
      return response;
    } catch (error) {
      console.error('❌ [MascotaAPI] Error al crear mascota:', error);
      throw error;
    }
  },

  /**
   * Actualizar mascota existente
   * @param {number} id - ID de la mascota
   * @param {Object} datosMascota - Datos actualizados de la mascota
   * @returns {Promise} - Mascota actualizada
   */
  async actualizarMascota(id, datosMascota) {
    console.log(`🐾 [MascotaAPI] Actualizando mascota ${id}:`, datosMascota);
    try {
      const response = await apiRequest(`/mascotas/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datosMascota)
      });
      console.log(`✅ [MascotaAPI] Mascota ${id} actualizada:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [MascotaAPI] Error al actualizar mascota ${id}:`, error);
      throw error;
    }
  },

  /**
   * Eliminar mascota
   * @param {number} id - ID de la mascota a eliminar
   * @returns {Promise} - Confirmación de eliminación
   */
  async eliminarMascota(id) {
    console.log(`🐾 [MascotaAPI] Eliminando mascota ${id}`);
    try {
      const response = await apiRequest(`/mascotas/${id}`, {
        method: 'DELETE'
      });
      console.log(`✅ [MascotaAPI] Mascota ${id} eliminada:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [MascotaAPI] Error al eliminar mascota ${id}:`, error);
      throw error;
    }
  }
};

/**
 * API de citas
 */
const CitaAPI = {
  /**
   * Obtener citas de un usuario
   * @param {number} usuarioId - ID del usuario
   * @returns {Promise} - Lista de citas
   */
  async obtenerCitasUsuario(usuarioId) {
    console.log(`📅 [CitaAPI] Obteniendo citas del usuario ${usuarioId}`);
    try {
      const response = await apiRequest(`/usuarios/${usuarioId}/citas`);
      console.log(`✅ [CitaAPI] Citas del usuario ${usuarioId} obtenidas:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [CitaAPI] Error al obtener citas del usuario ${usuarioId}:`, error);
      throw error;
    }
  },

  /**
   * Obtener todas las citas
   * @returns {Promise} - Lista de todas las citas
   */
  async obtenerTodasLasCitas() {
    console.log('📅 [CitaAPI] Obteniendo todas las citas');
    try {
      const response = await apiRequest('/citas');
      console.log('✅ [CitaAPI] Todas las citas obtenidas:', response);
      return response;
    } catch (error) {
      console.error('❌ [CitaAPI] Error al obtener todas las citas:', error);
      throw error;
    }
  },

  /**
   * Obtener cita por ID
   * @param {number} id - ID de la cita
   * @returns {Promise} - Datos de la cita
   */
  async obtenerCita(id) {
    console.log(`📅 [CitaAPI] Obteniendo cita ID: ${id}`);
    try {
      const response = await apiRequest(`/citas/${id}`);
      console.log(`✅ [CitaAPI] Cita ${id} obtenida:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [CitaAPI] Error al obtener cita ${id}:`, error);
      throw error;
    }
  },

  /**
   * Crear cita
   * @param {Object} datosCita - Datos de la cita
   * @returns {Promise} - Cita creada
   */
  async crearCita(datosCita) {
    console.log('📅 [CitaAPI] Creando cita:', datosCita);
    try {
      const response = await apiRequest('/citas', {
        method: 'POST',
        body: JSON.stringify(datosCita)
      });
      console.log('✅ [CitaAPI] Cita creada:', response);
      return response;
    } catch (error) {
      console.error('❌ [CitaAPI] Error al crear cita:', error);
      throw error;
    }
  },

  /**
   * Actualizar cita
   * @param {number} id - ID de la cita
   * @param {Object} datosCita - Datos actualizados de la cita
   * @returns {Promise} - Cita actualizada
   */
  async actualizarCita(id, datosCita) {
    console.log(`📅 [CitaAPI] Actualizando cita ${id}:`, datosCita);
    try {
      const response = await apiRequest(`/citas/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datosCita)
      });
      console.log(`✅ [CitaAPI] Cita ${id} actualizada:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [CitaAPI] Error al actualizar cita ${id}:`, error);
      throw error;
    }
  },

  /**
   * Eliminar cita
   * @param {number} id - ID de la cita a eliminar
   * @returns {Promise} - Confirmación de eliminación
   */
  async eliminarCita(id) {
    console.log(`📅 [CitaAPI] Eliminando cita ${id}`);
    try {
      const response = await apiRequest(`/citas/${id}`, {
        method: 'DELETE'
      });
      console.log(`✅ [CitaAPI] Cita ${id} eliminada:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [CitaAPI] Error al eliminar cita ${id}:`, error);
      throw error;
    }
  }
};

/**
 * API de servicios
 */
const ServicioAPI = {
  /**
   * Obtener todos los servicios
   * @returns {Promise} - Lista de servicios
   */
  async obtenerServicios() {
    console.log('🛠️ [ServicioAPI] Obteniendo servicios');
    try {
      const response = await apiRequest('/servicios');
      console.log('✅ [ServicioAPI] Servicios obtenidos:', response);
      return response;
    } catch (error) {
      console.error('❌ [ServicioAPI] Error al obtener servicios:', error);
      throw error;
    }
  },

  /**
   * Obtener servicio por ID
   * @param {number} id - ID del servicio
   * @returns {Promise} - Datos del servicio
   */
  async obtenerServicio(id) {
    console.log(`🛠️ [ServicioAPI] Obteniendo servicio ID: ${id}`);
    try {
      const response = await apiRequest(`/servicios/${id}`);
      console.log(`✅ [ServicioAPI] Servicio ${id} obtenido:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [ServicioAPI] Error al obtener servicio ${id}:`, error);
      throw error;
    }
  },

  /**
   * Crear servicio
   * @param {Object} datosServicio - Datos del servicio
   * @returns {Promise} - Servicio creado
   */
  async crearServicio(datosServicio) {
    console.log('🛠️ [ServicioAPI] Creando servicio:', datosServicio);
    try {
      const response = await apiRequest('/servicios', {
        method: 'POST',
        body: JSON.stringify(datosServicio)
      });
      console.log('✅ [ServicioAPI] Servicio creado:', response);
      return response;
    } catch (error) {
      console.error('❌ [ServicioAPI] Error al crear servicio:', error);
      throw error;
    }
  },

  /**
   * Actualizar servicio
   * @param {number} id - ID del servicio
   * @param {Object} datosServicio - Datos actualizados del servicio
   * @returns {Promise} - Servicio actualizado
   */
  async actualizarServicio(id, datosServicio) {
    console.log(`🛠️ [ServicioAPI] Actualizando servicio ${id}:`, datosServicio);
    try {
      const response = await apiRequest(`/servicios/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datosServicio)
      });
      console.log(`✅ [ServicioAPI] Servicio ${id} actualizado:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [ServicioAPI] Error al actualizar servicio ${id}:`, error);
      throw error;
    }
  }
};

/**
 * API de direcciones
 */
const DireccionAPI = {
  /**
   * Obtener todas las direcciones
   * @returns {Promise} - Lista de direcciones
   */
  async obtenerDirecciones() {
    console.log('🏠 [DireccionAPI] Obteniendo direcciones');
    try {
      const response = await apiRequest('/direcciones');
      console.log('✅ [DireccionAPI] Direcciones obtenidas:', response);
      return response;
    } catch (error) {
      console.error('❌ [DireccionAPI] Error al obtener direcciones:', error);
      throw error;
    }
  },

  /**
   * Obtener dirección por ID
   * @param {number} id - ID de la dirección
   * @returns {Promise} - Datos de la dirección
   */
  async obtenerDireccion(id) {
    console.log(`🏠 [DireccionAPI] Obteniendo dirección ID: ${id}`);
    try {
      const response = await apiRequest(`/direcciones/${id}`);
      console.log(`✅ [DireccionAPI] Dirección ${id} obtenida:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [DireccionAPI] Error al obtener dirección ${id}:`, error);
      throw error;
    }
  },

  /**
   * Crear dirección
   * @param {Object} datosDireccion - Datos de la dirección
   * @returns {Promise} - Dirección creada
   */
  async crearDireccion(datosDireccion) {
    console.log('🏠 [DireccionAPI] Creando dirección:', datosDireccion);
    try {
      const response = await apiRequest('/direcciones', {
        method: 'POST',
        body: JSON.stringify(datosDireccion)
      });
      console.log('✅ [DireccionAPI] Dirección creada:', response);
      return response;
    } catch (error) {
      console.error('❌ [DireccionAPI] Error al crear dirección:', error);
      throw error;
    }
  }
};

/**
 * API de estadísticas
 */
const EstadisticasAPI = {
  /**
   * Obtener horarios más concurridos
   * @returns {Promise} - Datos de horarios
   */
  async obtenerHorariosConcurridos() {
    console.log('📊 [EstadisticasAPI] Obteniendo horarios concurridos');
    try {
      const response = await apiRequest('/estadisticas/horarios-concurridos');
      console.log('✅ [EstadisticasAPI] Horarios concurridos obtenidos:', response);
      return response;
    } catch (error) {
      console.error('❌ [EstadisticasAPI] Error al obtener horarios concurridos:', error);
      throw error;
    }
  },

  /**
   * Obtener servicios más solicitados
   * @returns {Promise} - Datos de servicios
   */
  async obtenerServiciosSolicitados() {
    console.log('📊 [EstadisticasAPI] Obteniendo servicios solicitados');
    try {
      const response = await apiRequest('/estadisticas/servicios-solicitados');
      console.log('✅ [EstadisticasAPI] Servicios solicitados obtenidos:', response);
      return response;
    } catch (error) {
      console.error('❌ [EstadisticasAPI] Error al obtener servicios solicitados:', error);
      throw error;
    }
  },

  /**
   * Obtener resumen de estadísticas
   * @returns {Promise} - Resumen general
   */
  async obtenerResumenEstadisticas() {
    console.log('📊 [EstadisticasAPI] Obteniendo resumen de estadísticas');
    try {
      const response = await apiRequest('/estadisticas/resumen');
      console.log('✅ [EstadisticasAPI] Resumen de estadísticas obtenido:', response);
      return response;
    } catch (error) {
      console.error('❌ [EstadisticasAPI] Error al obtener resumen de estadísticas:', error);
      throw error;
    }
  }
};

/**
 * Funciones auxiliares para manejar sesión de usuario
 */
const SesionAPI = {
  /**
   * Guardar datos de sesión del usuario
   * @param {Object} usuario - Datos del usuario
   */
  guardarSesion(usuario) {
    console.log('💾 [SesionAPI] Guardando sesión:', usuario);
    localStorage.setItem('ultimoUsuario', JSON.stringify(usuario));
    console.log('✅ [SesionAPI] Sesión guardada exitosamente');
  },

  /**
   * Obtener datos de sesión del usuario
   * @returns {Object|null} - Datos del usuario o null si no existe
   */
  obtenerSesion() {
    console.log('📖 [SesionAPI] Obteniendo sesión');
    const sesion = localStorage.getItem('ultimoUsuario');
    const parsedSesion = sesion ? JSON.parse(sesion) : null;
    console.log('📦 [SesionAPI] Sesión obtenida:', parsedSesion);
    return parsedSesion;
  },

  /**
   * Limpiar sesión del usuario
   */
  limpiarSesion() {
    console.log('🧹 [SesionAPI] Limpiando sesión');
    localStorage.removeItem('ultimoUsuario');
    console.log('✅ [SesionAPI] Sesión limpiada');
  },

  /**
   * Verificar si hay un usuario autenticado
   * @returns {boolean} - true si hay usuario autenticado
   */
  estaAutenticado() {
    const sesion = this.obtenerSesion();
    const autenticado = sesion !== null;
    console.log(`🔒 [SesionAPI] ¿Usuario autenticado?`, autenticado);
    return autenticado;
  },

  /**
   * Obtener ID del usuario actual
   * @returns {number|null} - ID del usuario o null si no está autenticado
   */
  obtenerIdUsuario() {
    const sesion = this.obtenerSesion();
    const idUsuario = sesion?.idUsuario || null;
    console.log(`🆔 [SesionAPI] ID Usuario actual:`, idUsuario);
    return idUsuario;
  },

  /**
   * Obtener correo del usuario actual
   * @returns {string|null} - Correo del usuario o null si no está autenticado
   */
  obtenerCorreoUsuario() {
    const sesion = this.obtenerSesion();
    const correo = sesion?.correo || null;
    console.log(`📧 [SesionAPI] Correo Usuario actual:`, correo);
    return correo;
  },

  /**
   * Obtener tipo de usuario actual
   * @returns {string|null} - Tipo de usuario ('tutor' o 'veterinario') o null si no está autenticado
   */
  obtenerTipoUsuario() {
    const sesion = this.obtenerSesion();
    const tipo = sesion?.tipo || null;
    console.log(`👤 [SesionAPI] Tipo Usuario actual:`, tipo);
    return tipo;
  }
};

/**
 * Funciones auxiliares para integración con el frontend
 */
const IntegracionAPI = {
  /**
   * Obtener ID de usuario por correo (función de conveniencia)
   * @param {string} correo - Correo del usuario
   * @returns {Promise<number|null>} - ID del usuario o null si no se encuentra
   */
  async obtenerIdPorCorreo(correo) {
    console.log(`🔍 [IntegracionAPI] Obteniendo ID por correo: ${correo}`);
    try {
      const response = await UsuarioAPI.obtenerUsuarioPorCorreo(correo);
      const idUsuario = response.data?.idUsuario || null;
      console.log(`✅ [IntegracionAPI] ID obtenido: ${idUsuario}`);
      return idUsuario;
    } catch (error) {
      console.error(`❌ [IntegracionAPI] Error al obtener ID por correo:`, error);
      return null;
    }
  },

  /**
   * Cargar mascotas por correo de usuario (función de conveniencia)
   * @param {string} correo - Correo del usuario
   * @returns {Promise} - Lista de mascotas
   */
  async cargarMascotasPorCorreo(correo) {
    console.log(`🐾 [IntegracionAPI] Cargando mascotas por correo: ${correo}`);
    try {
      const idUsuario = await this.obtenerIdPorCorreo(correo);
      if (!idUsuario) {
        throw new Error('Usuario no encontrado');
      }

      const response = await MascotaAPI.obtenerMascotasUsuario(idUsuario);
      console.log(`✅ [IntegracionAPI] Mascotas cargadas:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [IntegracionAPI] Error al cargar mascotas por correo:`, error);
      throw error;
    }
  },

  /**
   * Cargar datos completos del usuario por correo (función de conveniencia)
   * @param {string} correo - Correo del usuario
   * @returns {Promise} - Datos completos del usuario
   */
  async cargarDatosCompletosPorCorreo(correo) {
    console.log(`👤 [IntegracionAPI] Cargando datos completos por correo: ${correo}`);
    try {
      const idUsuario = await this.obtenerIdPorCorreo(correo);
      if (!idUsuario) {
        throw new Error('Usuario no encontrado');
      }

      const response = await UsuarioAPI.obtenerUsuario(idUsuario);
      console.log(`✅ [IntegracionAPI] Datos completos cargados:`, response);
      return response;
    } catch (error) {
      console.error(`❌ [IntegracionAPI] Error al cargar datos completos por correo:`, error);
      throw error;
    }
  }
};