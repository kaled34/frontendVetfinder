/**
 * publicaciones.js - Mostrar veterinarios en la página de inicio
 * CONECTADO A API - Obtiene veterinarios desde el servidor
 */

// Cargar y mostrar publicaciones de veterinarios en el inicio
document.addEventListener('DOMContentLoaded', async () => {
  await cargarVeterinarios();
});

/**
 * Cargar veterinarios desde la API
 */
async function cargarVeterinarios() {
  const cont = document.getElementById('veterinarias-container');
  
  // Mostrar loading
  cont.innerHTML = '<p style="text-align: center; color: #666;">Cargando veterinarias...</p>';
  
  try {
    console.log('🔍 Obteniendo veterinarios desde API...');
    
    // Llamada a la API para obtener veterinarios
    const respuesta = await UsuarioAPI.obtenerVeterinarios();
    
    if (respuesta.success && respuesta.data) {
      const veterinarios = respuesta.data;
      console.log('✅ Veterinarios obtenidos:', veterinarios);
      
      // Limpiar contenedor
      cont.innerHTML = '';
      
      // Si no hay veterinarios, mostrar mensaje
      if (veterinarios.length === 0) {
        cont.innerHTML = '<p style="text-align: center; color: #666;">No hay veterinarias disponibles en este momento.</p>';
        return;
      }
      
      // Crear tarjeta para cada veterinario
      veterinarios.forEach(vet => {
        const card = document.createElement('div');
        card.className = 'veterinaria-card';
        
        // CORRECCIÓN: Usar imagen que existe
        const imagenSrc = vet.fotoPerfil || "../imagenes/veterinario.jpg";
        
        // Construir nombre completo
        const nombreCompleto = `${vet.nombre || ''} ${vet.apellidos || ''}`.trim();
        
        card.innerHTML = `
         <img src="${imagenSrc}" class="vet-img" alt="${nombreCompleto}" onerror="this.src='../imagenes/veterinario.jpg'">
          <div class="vet-info">
            <div class="vet-nombre">${vet.nombreClinica || vet.nombreVeterinaria || 'Veterinaria'}</div>
            <div class="vet-doctor">${nombreCompleto || 'Nombre no disponible'}</div>
            <div class="vet-titulo">${vet.titulo || 'Médico Veterinario'}</div>
            <div class="vet-horario">${vet.horario || 'Horario no especificado'}</div>
            <div class="vet-ubicacion">${vet.direccion || vet.ubicacion || 'Ubicación no especificada'}</div>
          </div>
        `;
        
        // Agregar evento de clic para ir al consultorio
        card.addEventListener('click', () => {
          if (vet.correo) {
            const url = `../vet-consultorio/vet-consultorio.html?correo=${encodeURIComponent(vet.correo)}`;
            window.location.href = url;
          } else {
            alert("No se encontró el correo del especialista.");
          }
        });
        
        // Agregar efecto hover
        card.addEventListener('mouseenter', () => {
          card.style.transform = 'translateY(-2px)';
          card.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
        });
        
        card.addEventListener('mouseleave', () => {
          card.style.transform = 'translateY(0)';
          card.style.boxShadow = 'none';
        });

        cont.appendChild(card);
      });
      
    } else {
      throw new Error(respuesta.message || 'No se pudieron obtener los veterinarios');
    }
    
  } catch (error) {
    console.error('❌ Error al cargar veterinarios:', error);
    cont.innerHTML = `
      <div style="text-align: center; color: #666; padding: 20px;">
        <p>⚠️ Error al cargar las veterinarias</p>
        <p>Verifica que el servidor esté funcionando</p>
        <button onclick="cargarVeterinarios()" style="
          background: #4CAF50; 
          color: white; 
          border: none; 
          padding: 10px 20px; 
          border-radius: 5px; 
          cursor: pointer; 
          margin-top: 10px;
        ">Reintentar</button>
      </div>
    `;
  }
}

/**
 * Función para refrescar las publicaciones
 */
function refrescarPublicaciones() {
  cargarVeterinarios();
}

/**
 * Función para buscar veterinarias
 * @param {string} termino - Término de búsqueda
 */
async function buscarVeterinarias(termino) {
  const cont = document.getElementById('veterinarias-container');
  
  if (!termino.trim()) {
    // Si no hay término de búsqueda, mostrar todas
    await cargarVeterinarios();
    return;
  }
  
  try {
    // Obtener todos los veterinarios
    const respuesta = await UsuarioAPI.obtenerVeterinarios();
    
    if (respuesta.success && respuesta.data) {
      const veterinarios = respuesta.data;
      
      // Filtrar publicaciones
      const resultados = veterinarios.filter(vet => {
        const nombreCompleto = `${vet.nombre || ''} ${vet.apellidos || ''}`.trim();
        const textoCompleto = `${vet.nombreClinica || ''} ${nombreCompleto} ${vet.titulo || ''} ${vet.direccion || ''}`.toLowerCase();
        return textoCompleto.includes(termino.toLowerCase());
      });
      
      // Mostrar resultados
      cont.innerHTML = '';
      
      if (resultados.length === 0) {
        cont.innerHTML = `<p style="text-align: center; color: #666;">No se encontraron veterinarias que coincidan con "${termino}".</p>`;
        return;
      }
      
      resultados.forEach(vet => {
        const card = document.createElement('div');
        card.className = 'veterinaria-card';
        
        // CORRECCIÓN: Usar imagen que existe
        const imagenSrc = vet.fotoPerfil || "../imagenes/veterinario.jpg";
        const nombreCompleto = `${vet.nombre || ''} ${vet.apellidos || ''}`.trim();
        
        card.innerHTML = `
          <img src="${imagenSrc}" class="vet-img" alt="${nombreCompleto}" onerror="this.src='../imagenes/veterinario.jpg'">
          <div class="vet-info">
            <div class="vet-nombre">${vet.nombreClinica || vet.nombreVeterinaria || 'Veterinaria'}</div>
            <div class="vet-doctor">${nombreCompleto || 'Nombre no disponible'}</div>
            <div class="vet-titulo">${vet.titulo || 'Médico Veterinario'}</div>
            <div class="vet-horario">${vet.horario || 'Horario no especificado'}</div>
            <div class="vet-ubicacion">${vet.direccion || vet.ubicacion || 'Ubicación no especificada'}</div>
          </div>
        `;
        
        card.addEventListener('click', () => {
          if (vet.correo) {
            const url = `../vet-consultorio/vet-consultorio.html?correo=${encodeURIComponent(vet.correo)}`;
            window.location.href = url;
          } else {
            alert("No se encontró el correo del especialista.");
          }
        });

        cont.appendChild(card);
      });
    }
    
  } catch (error) {
    console.error('❌ Error al buscar veterinarios:', error);
    cont.innerHTML = `<p style="text-align: center; color: #666;">Error al realizar la búsqueda. Intenta de nuevo.</p>`;
  }
}

/**
 * Configurar búsqueda en tiempo real
 */
document.addEventListener('DOMContentLoaded', () => {
  const buscador = document.querySelector('.buscador');
  if (buscador) {
    let timeoutId;
    
    buscador.addEventListener('input', (e) => {
      // Limpiar timeout anterior
      clearTimeout(timeoutId);
      
      // Esperar 500ms después de que el usuario deje de escribir
      timeoutId = setTimeout(() => {
        buscarVeterinarias(e.target.value);
      }, 500);
    });
  }
});