import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark, faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons';
import CodigoRequerimiento from './CodigoRequerimiento';
import useDependencias from '../hooks/useDependencias';
import usePermisosTablero from '../hooks/usePermisosTablero';
import { formatearCodigo } from '../../../lib/codigoRequerimiento';

const ESPERA_BUSQUEDA_MS = 300;

/**
 * "Depende de" y "bloquea a" de un requerimiento. Solo su autor (o un admin en
 * empresa) las cambia, porque son parte de su definición; los demás las ven.
 * `onCambio` avisa a la página para que refresque los avisos de cierre de las
 * filas, que dependen de qué sigue abierto.
 */
function DependenciasPanel({ requerimiento, onCambio }) {
  const { puedeModificarItem } = usePermisosTablero();
  const { dependeDe, bloqueaA, loading, mutating, error, cargar, agregar, quitar, buscarCandidatos } = useDependencias(requerimiento.id);
  const [busqueda, setBusqueda] = useState('');
  const [candidatos, setCandidatos] = useState([]);
  const puedeEditar = puedeModificarItem(requerimiento);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    if (!busqueda.trim()) {
      setCandidatos([]);
      return undefined;
    }
    let vigente = true;
    const espera = setTimeout(async () => {
      try {
        const encontrados = await buscarCandidatos(busqueda.trim());
        if (vigente) {
          setCandidatos(encontrados.filter((c) => c.id !== requerimiento.id && !dependeDe.some((d) => d.id === c.id)));
        }
      } catch {
        if (vigente) setCandidatos([]);
      }
    }, ESPERA_BUSQUEDA_MS);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [busqueda, buscarCandidatos, requerimiento.id, dependeDe]);

  const elegir = async (candidato) => {
    try {
      await agregar(candidato.id);
      setBusqueda('');
      onCambio?.();
    } catch {
      // El motivo (ciclo, duplicada...) lo muestra el panel con el error del hook.
    }
  };

  const sacar = async (dependencia) => {
    try {
      await quitar(dependencia.id);
      onCambio?.();
    } catch {
      // El motivo lo muestra el panel con el error del hook.
    }
  };

  return (
    <div className="flex flex-col gap-[0.75em]">
      {error && <p className="text-[0.8em] text-quinto-claro font-roboto">{error}</p>}

      <Grupo
        titulo="Depende de"
        vacio={loading ? 'Cargando...' : 'No depende de ningún requerimiento.'}
        items={dependeDe}
        onQuitar={puedeEditar ? sacar : null}
        ocupado={mutating}
      />

      {puedeEditar && (
        <div className="flex flex-col gap-[0.35em]">
          <div className="relative">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-[0.75em] top-1/2 -translate-y-1/2 text-cuarto/30 text-[0.75em] pointer-events-none" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Agregar dependencia: texto o código"
              aria-label="Agregar dependencia"
              className="w-full h-[2.25em] pl-[2em] pr-[0.85em] rounded-[0.5em] bg-primero-claro/60 border border-cuarto/10 text-cuarto placeholder:text-cuarto/30 font-roboto text-[0.8em] outline-none focus:border-segundo/60 focus:ring-1 focus:ring-segundo/40"
            />
          </div>
          {candidatos.length > 0 && (
            <ul className="flex flex-col rounded-[0.5em] border border-cuarto/10 bg-primero-fuerte overflow-hidden">
              {candidatos.map((candidato) => (
                <li key={candidato.id}>
                  <button
                    type="button"
                    onClick={() => elegir(candidato)}
                    disabled={mutating}
                    className="w-full flex items-center gap-[0.5em] px-[0.75em] py-[0.5em] text-left text-[0.8em] font-roboto text-cuarto/80 hover:bg-segundo/10 disabled:opacity-50"
                  >
                    <FontAwesomeIcon icon={faPlus} className="text-segundo/70 text-[0.8em]" />
                    <CodigoRequerimiento codigo={candidato.codigo} />
                    <span className="truncate">{candidato.texto}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Grupo
        titulo="Bloquea a"
        vacio={loading ? 'Cargando...' : 'Ningún requerimiento espera a este.'}
        items={bloqueaA}
      />
    </div>
  );
}

function Grupo({ titulo, vacio, items, onQuitar = null, ocupado = false }) {
  return (
    <div className="flex flex-col gap-[0.35em]">
      <p className="text-[0.7em] text-cuarto/45 font-poppins font-medium">{titulo}</p>
      {items.length === 0 ? (
        <p className="text-[0.75em] text-cuarto/25 italic font-roboto">{vacio}</p>
      ) : (
        <ul className="flex flex-col gap-[0.3em]">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-[0.5em] px-[0.6em] py-[0.4em] rounded-[0.45em] bg-primero/40 border border-cuarto/5">
              <CodigoRequerimiento codigo={item.codigo} />
              <span className={`flex-1 min-w-0 truncate text-[0.8em] font-roboto ${item.completado ? 'text-cuarto/45 line-through' : 'text-cuarto/80'}`}>
                {item.texto}
              </span>
              <span className={`text-[0.65em] font-poppins font-semibold px-[0.5em] py-[0.1em] rounded-full ${item.completado ? 'bg-segundo/15 text-segundo' : 'bg-tercero/15 text-tercero'}`}>
                {item.completado ? 'Completado' : 'Abierto'}
              </span>
              {onQuitar && (
                <button
                  type="button"
                  onClick={() => onQuitar(item)}
                  disabled={ocupado}
                  aria-label={`Quitar dependencia de ${formatearCodigo(item.codigo) ?? item.texto}`}
                  className="w-[1.5em] h-[1.5em] flex items-center justify-center rounded-[0.35em] text-cuarto/35 hover:text-quinto-claro hover:bg-quinto/10 transition-colors disabled:opacity-40"
                >
                  <FontAwesomeIcon icon={faXmark} className="text-[0.75em]" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default DependenciasPanel;
