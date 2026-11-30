import { useEffect, useRef, useCallback, useMemo } from 'react';
import eventoService from '../services/eventoService';
import { abrirConexionEventos } from '../lib/conexionEventos';
import { EventosTableroContext } from './eventosTablero';

/**
 * Mantiene abierta la conexión de tiempo real del tablero que se está viendo y
 * reparte sus avisos entre quienes se suscriben (páginas, catálogo, campana).
 * Se monta con la misma `key` que el catálogo (ámbito + dueño), así cambiar de
 * tablero cierra la conexión anterior y abre la del nuevo. La reconexión vive
 * en lib/conexionEventos.js.
 */
function EventosTableroProvider({ children }) {
  const oyentes = useRef(new Set());

  useEffect(() => abrirConexionEventos({
    pedirTicket: eventoService.pedirTicket,
    urlDelFlujo: eventoService.urlDelFlujo,
    alAvisar: (evento) => oyentes.current.forEach((oyente) => oyente(evento)),
  }), []);

  const suscribir = useCallback((oyente) => {
    oyentes.current.add(oyente);
    return () => oyentes.current.delete(oyente);
  }, []);

  const valor = useMemo(() => ({ suscribir }), [suscribir]);

  return <EventosTableroContext.Provider value={valor}>{children}</EventosTableroContext.Provider>;
}

export default EventosTableroProvider;
