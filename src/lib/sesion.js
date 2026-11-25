// Lo que el navegador guarda de una sesión es de la persona, no del
// dispositivo: el token, qué tablero estaba viendo, sus borradores y sus
// filtros. Si quedara, quien entrara después en la misma pestaña heredaría el
// tablero, los textos a medio escribir y el orden del anterior.
const CLAVES = ['token', 'ambito', 'owner_id'];
const PREFIJOS = ['draft_', 'filtro_'];

function limpiarSesionLocal() {
  try {
    for (const clave of Object.keys(localStorage)) {
      if (CLAVES.includes(clave) || PREFIJOS.some((prefijo) => clave.startsWith(prefijo))) {
        localStorage.removeItem(clave);
      }
    }
  } catch {
    /* almacenamiento no disponible: no hay nada que limpiar */
  }
}

// Además de borrar lo guardado, se recarga la página: así se descarta también
// todo lo que quedó en memoria (contextos, catálogos, los colores de la marca,
// la inicialización del tablero personal) y nada del usuario anterior pasa al
// siguiente.
function cerrarSesion() {
  limpiarSesionLocal();
  window.location.replace('/auth/login');
}

export { limpiarSesionLocal, cerrarSesion };
