// Lo que cambia el contenido de las vistas que cruzan el tablero (categorías,
// Lista, Kanban). El catálogo lo escucha su propio contexto, y las
// observaciones solo importan dentro de su módulo.
const CONTENIDO = ['Categoria', 'Modulo', 'Requerimiento'];

export const cambiaElContenido = (evento) => CONTENIDO.includes(evento.entidad);
