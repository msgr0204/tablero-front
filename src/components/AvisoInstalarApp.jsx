import { useState, useSyncExternalStore } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faArrowUpFromBracket } from '@fortawesome/free-solid-svg-icons';
import useMediaQuery from '../hooks/useMediaQuery';
import { esIOS, esAppInstalada, puedeInstalarseDirecto, instalar, alCambiarInstalacion } from '../lib/pwa';

// Cerrar este aviso es una decisión sobre el dispositivo, no de la persona:
// cerrar sesión no la borra (no está entre las claves que limpia lib/sesion.js).
const CLAVE_DESCARTADO = 'aviso_instalar_descartado';

function leerDescartado() {
  try {
    return localStorage.getItem(CLAVE_DESCARTADO) === '1';
  } catch {
    return true;
  }
}

// Invita a instalar Tareq en el teléfono. iPhone no tiene un botón para
// instalar desde la página, así que ahí se explica el camino (Compartir →
// Agregar a inicio); Android sí lo tiene. También aparece en el login: en
// iPhone la app instalada guarda su propia sesión, y es mejor instalarla antes
// de entrar que tener que entrar dos veces.
function AvisoInstalarApp() {
  const tactil = useMediaQuery('(pointer: coarse)');
  const directo = useSyncExternalStore(alCambiarInstalacion, puedeInstalarseDirecto, () => false);
  const [descartado, setDescartado] = useState(leerDescartado);

  const ios = esIOS();
  if (!tactil || descartado || esAppInstalada() || (!ios && !directo)) return null;

  const descartar = () => {
    try {
      localStorage.setItem(CLAVE_DESCARTADO, '1');
    } catch {
      /* sin almacenamiento: se oculta solo por esta visita */
    }
    setDescartado(true);
  };

  const instalarYa = async () => {
    if (await instalar()) descartar();
  };

  return (
    <aside
      aria-label="Instalar Tareq"
      className="fixed inset-x-[0.75em] bottom-[0.75em] z-40 flex items-start gap-[0.75em] p-[0.9em] rounded-[0.9em] bg-primero-fuerte border border-segundo/25 shadow-2xl sm:max-w-[26em] sm:left-auto"
    >
      <img src="/icons/icon-192.png" alt="" className="w-[2.6em] h-[2.6em] rounded-[0.6em] flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[0.85em] font-semibold font-poppins text-cuarto">Instala Tareq en tu teléfono</p>
        {ios ? (
          <p className="text-[0.78em] text-cuarto/60 font-roboto mt-[0.2em] leading-relaxed">
            Toca Compartir <FontAwesomeIcon icon={faArrowUpFromBracket} className="text-segundo" /> y luego
            «Agregar a inicio». Se abre como app y te llegan los avisos.
          </p>
        ) : (
          <>
            <p className="text-[0.78em] text-cuarto/60 font-roboto mt-[0.2em] leading-relaxed">
              Se abre como app y te llegan los avisos.
            </p>
            <button
              type="button"
              onClick={instalarYa}
              className="mt-[0.6em] px-[1em] h-[2.2em] rounded-[0.5em] text-[0.78em] font-semibold font-poppins bg-segundo text-primero-oscuro hover:bg-segundo-claro transition-colors"
            >
              Instalar
            </button>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={descartar}
        aria-label="No mostrar de nuevo"
        className="w-[2em] h-[2em] -mt-[0.3em] -mr-[0.3em] flex items-center justify-center rounded-[0.5em] text-cuarto/50 hover:text-cuarto hover:bg-cuarto/10 transition-colors flex-shrink-0"
      >
        <FontAwesomeIcon icon={faXmark} />
      </button>
    </aside>
  );
}

export default AvisoInstalarApp;
