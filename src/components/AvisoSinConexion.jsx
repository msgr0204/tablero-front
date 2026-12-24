import { useSyncExternalStore } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWifi } from '@fortawesome/free-solid-svg-icons';

function suscribir(alCambiar) {
  window.addEventListener('online', alCambiar);
  window.addEventListener('offline', alCambiar);
  return () => {
    window.removeEventListener('online', alCambiar);
    window.removeEventListener('offline', alCambiar);
  };
}

const conectado = () => navigator.onLine;

// En el teléfono la red se pierde sin que se note (ascensor, túnel, wifi que
// se cae); sin esta franja, lo único visible sería que los cambios fallan. Va
// por encima de los modales porque se puede perder la red con uno abierto.
function AvisoSinConexion() {
  const enLinea = useSyncExternalStore(suscribir, conectado, () => true);
  if (enLinea) return null;
  return (
    <div
      role="status"
      className="fixed top-0 inset-x-0 z-[60] flex items-center justify-center gap-[0.5em] px-[1em] py-[0.5em] bg-quinto text-cuarto-claro text-[0.78em] font-semibold font-poppins shadow-lg"
    >
      <FontAwesomeIcon icon={faWifi} />
      Sin conexión a internet. Los cambios no se guardan hasta que vuelva.
    </div>
  );
}

export default AvisoSinConexion;
