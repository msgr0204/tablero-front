import { useState } from 'react';
import { Menu } from '@headlessui/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck, faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import Badge from '../../../components/Badge';
import useIsTouchDevice from '../../../hooks/useIsTouchDevice';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import usePermisosTablero from '../hooks/usePermisosTablero';

// Entregar o reabrir una categoría o un módulo sin pasar por su formulario de
// edición: así quien no es el autor también puede cerrarlo, sin poder
// reescribirlo. Siempre se elige el estado destino porque el catálogo puede
// tener más de un estado de cierre, y al reabrir no hay un estado anterior
// guardado al que volver.
function EntregaMenu({ item, onCambiarEstado, conTexto = false }) {
  const isTouch = useIsTouchDevice();
  const { estados, esEstadoFinal } = useEstadosPrioridades();
  const { puedeEntregarItem, puedeReabrir } = usePermisosTablero();
  const [guardando, setGuardando] = useState(false);

  const entregado = esEstadoFinal(item.estado);
  const permitido = entregado ? puedeReabrir : puedeEntregarItem(item);
  const opciones = estados.filter((e) => Boolean(e.es_estado_final) !== entregado);
  if (!permitido || opciones.length === 0) return null;

  const etiqueta = entregado ? 'Reabrir' : 'Entregar';

  const elegir = async (estadoId) => {
    setGuardando(true);
    try {
      await onCambiarEstado(estadoId);
    } catch { /* el error ya queda en el hook */ } finally {
      setGuardando(false);
    }
  };

  const botonClass = conTexto
    ? [
      'flex-shrink-0 flex items-center gap-[0.4em] px-[0.7em] h-[1.85em] rounded-[0.5em] text-[0.75em] font-semibold font-poppins',
      'border active:scale-95 transition-all duration-200 focus:outline-none focus-visible:ring-2 disabled:opacity-50',
      entregado
        ? 'bg-tercero/10 border-tercero/25 text-tercero hover:bg-tercero/20 focus-visible:ring-tercero/50'
        : 'bg-segundo/10 border-segundo/25 text-segundo hover:bg-segundo/20 focus-visible:ring-segundo/50',
    ].join(' ')
    : [
      'w-[1.75em] h-[1.75em] flex items-center justify-center rounded-[0.4em] text-cuarto/40',
      isTouch ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
      'focus:opacity-100 data-[open]:opacity-100 transition-all duration-200 focus:outline-none focus-visible:ring-2',
      entregado
        ? 'hover:text-tercero hover:bg-tercero/10 focus-visible:ring-tercero/50'
        : 'hover:text-segundo hover:bg-segundo/10 focus-visible:ring-segundo/50',
    ].join(' ');

  return (
    // Las cards navegan con clic y con Enter. Las opciones viven en un portal,
    // pero sus eventos igual burbujean por el árbol de React hasta la card.
    <span className="flex" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <Menu>
        <Menu.Button disabled={guardando} aria-label={etiqueta} title={etiqueta} className={botonClass}>
          {guardando
            ? <span className="w-[0.85em] h-[0.85em] border border-segundo/40 border-t-segundo rounded-full animate-spin" />
            : <FontAwesomeIcon icon={entregado ? faRotateLeft : faCircleCheck} className="text-[0.75em]" />
          }
          {conTexto && etiqueta}
        </Menu.Button>

        <Menu.Items
          anchor="bottom end"
          transition
          className={[
            'w-max min-w-[10em] z-50 max-h-[14em] overflow-auto mt-[0.4em]',
            'rounded-[0.6em] bg-primero-fuerte border border-cuarto/10',
            'shadow-xl shadow-primero-oscuro/60 py-[0.3em] outline-none',
            'transition duration-150 ease-out data-[closed]:opacity-0 data-[closed]:scale-95 data-[leave]:opacity-0',
          ].join(' ')}
        >
          <p className="px-[0.85em] pt-[0.35em] pb-[0.25em] text-[0.7em] text-cuarto/40 font-poppins uppercase tracking-wider">
            {entregado ? 'Volver a' : 'Marcar como'}
          </p>
          {opciones.map((estado) => (
            <Menu.Item key={estado.id}>
              <button
                type="button"
                onClick={() => elegir(estado.id)}
                className="w-full flex items-center px-[0.85em] py-[0.5em] text-left data-[focus]:bg-segundo/10 cursor-pointer"
              >
                <Badge config={estado} size="sm" />
              </button>
            </Menu.Item>
          ))}
        </Menu.Items>
      </Menu>
    </span>
  );
}

export default EntregaMenu;
