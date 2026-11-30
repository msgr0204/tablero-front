import { useContext, useEffect, useRef } from 'react';
import { EventosTableroContext } from '../context/eventosTablero';

const SIEMPRE = () => true;
// Un lote de cien cambios llega como cien avisos: se espera a que la ráfaga
// termine y se recarga una sola vez.
const ESPERA_MS = 400;

/**
 * Llama a `alCambiar` cuando cambia en el tablero algo que `afecta(evento)` dice
 * que importa a quien llama, y siempre tras `resincronizar`. El evento trae
 * ids (entidad, entidad_id, categoria_id, modulo_id), nunca datos: quien llama
 * vuelve a pedir lo suyo por las rutas de siempre.
 *
 * También llegan los cambios propios. Así otra pestaña de la misma persona se
 * mantiene al día, y en la que hizo el cambio la recarga, silenciosa, solo
 * confirma lo que ya se ve.
 *
 * Fuera de un tablero (sin provider) no hace nada.
 */
function useEventosTablero(alCambiar, afecta = SIEMPRE) {
  const contexto = useContext(EventosTableroContext);
  const ultimo = useRef({ alCambiar, afecta });

  useEffect(() => {
    ultimo.current = { alCambiar, afecta };
  });

  useEffect(() => {
    if (!contexto) return undefined;
    let espera = null;
    const darDeBaja = contexto.suscribir((evento) => {
      if (evento.tipo === 'cambio' && !ultimo.current.afecta(evento)) return;
      clearTimeout(espera);
      espera = setTimeout(() => ultimo.current.alCambiar(), ESPERA_MS);
    });
    return () => {
      clearTimeout(espera);
      darDeBaja();
    };
  }, [contexto]);
}

export default useEventosTablero;
