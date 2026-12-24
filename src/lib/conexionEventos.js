const ESPERA_MAXIMA_MS = 30 * 1000;

/**
 * Abre y mantiene la conexión de tiempo real con el servidor. Devuelve la
 * función que la cierra.
 *
 * La reconexión es propia y no la de EventSource: tras un corte, la URL lleva
 * un ticket ya vencido, así que hay que pedir uno nuevo. El servidor cierra
 * cada conexión a los 10 minutos (`renovar`) para no chocar con el límite de
 * Railway. Al volver a conectar se avisa `resincronizar`, porque lo que pasó
 * mientras tanto no llegó.
 *
 * Vive fuera de React para poder probar estos casos sin montar componentes; el
 * provider solo la arranca y la cierra.
 */
export function abrirConexionEventos({
  pedirTicket, urlDelFlujo, alAvisar,
  FuenteEventos = globalThis.EventSource, documento = globalThis.document, ventana = globalThis.window,
}) {
  let fuente = null;
  let espera = null;
  let vigente = true;
  let intentos = 0;
  let yaConecto = false;

  const cerrarFuente = () => {
    clearTimeout(espera);
    fuente?.close();
    fuente = null;
  };

  // Espera creciente: un servidor caído no recibe un reintento por segundo.
  const reintentar = () => {
    if (!vigente) return;
    cerrarFuente();
    intentos += 1;
    espera = setTimeout(conectar, Math.min(1000 * 2 ** intentos, ESPERA_MAXIMA_MS));
  };

  async function conectar() {
    if (!vigente) return;
    cerrarFuente();
    let ticket;
    try {
      ticket = await pedirTicket();
    } catch {
      reintentar();
      return;
    }
    if (!vigente) return;

    fuente = new FuenteEventos(urlDelFlujo(ticket));
    fuente.addEventListener('open', () => {
      intentos = 0;
      if (yaConecto) alAvisar({ tipo: 'resincronizar' });
      yaConecto = true;
    });
    fuente.addEventListener('cambio', (e) => alAvisar({ tipo: 'cambio', ...JSON.parse(e.data) }));
    fuente.addEventListener('resincronizar', () => alAvisar({ tipo: 'resincronizar' }));
    fuente.addEventListener('renovar', () => conectar());
    fuente.onerror = reintentar;
  }

  // Un portátil que despierta, un teléfono que vuelve a la app o una red que
  // regresa pueden traer la conexión caída y un reintento lejano: se reconecta ya.
  const reconectarYa = () => {
    if (!fuente || fuente.readyState === FuenteEventos.CLOSED) {
      intentos = 0;
      conectar();
    }
  };
  const alVolver = () => {
    if (documento.visibilityState === 'visible') reconectarYa();
  };

  conectar();
  documento.addEventListener('visibilitychange', alVolver);
  ventana.addEventListener('online', reconectarYa);

  return () => {
    vigente = false;
    documento.removeEventListener('visibilitychange', alVolver);
    ventana.removeEventListener('online', reconectarYa);
    cerrarFuente();
  };
}
