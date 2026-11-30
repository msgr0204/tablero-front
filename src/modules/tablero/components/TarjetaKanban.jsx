import { Menu } from '@headlessui/react';
import { useDraggable } from '@dnd-kit/core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical, faArrowRightArrowLeft, faLink, faCalendarDay } from '@fortawesome/free-solid-svg-icons';
import Badge from '../../../components/Badge';
import CodigoRequerimiento from './CodigoRequerimiento';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import { formatearFecha } from '../../../lib/formatFecha';
import { formatearCodigo } from '../../../lib/codigoRequerimiento';
import { estaVencido } from '../../../lib/vencimiento';

// Lo que se ve de una tarjeta. Va aparte del arrastre para que la copia que
// sigue al cursor (DragOverlay) se vea igual sin registrarse como arrastrable.
export function ContenidoTarjeta({ tarjeta, onAbrir, acciones = null, asa = null }) {
  const { getPrioridad, getTipo } = useEstadosPrioridades();
  const vencido = estaVencido(tarjeta.fecha_entrega, tarjeta.completado);
  const dependencias = tarjeta.completado ? [] : tarjeta.dependencias_abiertas;

  return (
    <>
      <div className="flex items-center gap-[0.4em] flex-wrap">
        <CodigoRequerimiento codigo={tarjeta.codigo} />
        <Badge config={getPrioridad(tarjeta.prioridad)} size="sm" />
        <Badge config={getTipo(tarjeta.tipo)} size="sm" />
        <span className="ml-auto flex items-center">{asa}</span>
      </div>

      <button
        type="button"
        onClick={() => onAbrir?.(tarjeta)}
        className={`text-left text-[0.85em] font-roboto leading-snug focus:outline-none focus-visible:underline ${tarjeta.completado ? 'text-cuarto/50 line-through' : 'text-cuarto/85 hover:text-segundo'}`}
      >
        {tarjeta.texto}
      </button>

      {tarjeta.categoria && tarjeta.modulo && (
        <p className="text-[0.7em] text-cuarto/40 font-roboto truncate">
          {tarjeta.categoria.nombre} › {tarjeta.modulo.nombre}
        </p>
      )}

      {(tarjeta.fecha_entrega || dependencias.length > 0 || acciones) && (
        <div className="flex items-center gap-[0.6em] flex-wrap">
          {tarjeta.fecha_entrega && (
            <span className={`flex items-center gap-[0.3em] text-[0.7em] font-roboto ${vencido ? 'text-quinto-claro font-semibold' : 'text-cuarto/45'}`}>
              <FontAwesomeIcon icon={faCalendarDay} className="text-[0.9em]" />
              {formatearFecha(tarjeta.fecha_entrega)}
            </span>
          )}
          {dependencias.length > 0 && (
            <span
              title="Depende de requerimientos que siguen abiertos"
              className="flex items-center gap-[0.3em] text-[0.7em] font-roboto text-tercero"
            >
              <FontAwesomeIcon icon={faLink} className="text-[0.9em]" />
              {dependencias.map((d) => formatearCodigo(d.codigo) ?? '…').join(', ')}
            </span>
          )}
          {acciones && <span className="ml-auto">{acciones}</span>}
        </div>
      )}
    </>
  );
}

// "Mover a" es la alternativa a arrastrar: para teclado, lector de pantalla o
// un dedo que no acierta al asa. Ofrece los mismos destinos, con los que no se
// permiten deshabilitados y su motivo a la vista.
function MoverA({ tarjeta, destinos, onMover }) {
  if (destinos.length === 0) return null;
  return (
    <Menu>
      <Menu.Button
        aria-label={`Mover ${formatearCodigo(tarjeta.codigo) ?? tarjeta.texto} a otro estado`}
        className="flex items-center gap-[0.3em] px-[0.5em] h-[1.75em] rounded-[0.4em] text-[0.7em] font-poppins font-medium text-cuarto/45 hover:text-segundo hover:bg-segundo/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50"
      >
        <FontAwesomeIcon icon={faArrowRightArrowLeft} className="text-[0.9em]" />
        Mover a
      </Menu.Button>
      <Menu.Items
        anchor="bottom end"
        transition
        className={[
          'w-max min-w-[11em] max-w-[18em] z-50 max-h-[16em] overflow-auto mt-[0.4em]',
          'rounded-[0.6em] bg-primero-fuerte border border-cuarto/10',
          'shadow-xl shadow-primero-oscuro/60 py-[0.3em] outline-none',
          'transition duration-150 ease-out data-[closed]:opacity-0 data-[closed]:scale-95 data-[leave]:opacity-0',
        ].join(' ')}
      >
        {destinos.map(({ estado, motivo }) => (
          <Menu.Item key={estado.id} disabled={Boolean(motivo)}>
            <button
              type="button"
              onClick={() => onMover(tarjeta, estado.id)}
              title={motivo ?? undefined}
              className="w-full flex flex-col items-start gap-[0.2em] px-[0.85em] py-[0.5em] text-left data-[focus]:bg-segundo/10 data-[disabled]:opacity-40 data-[disabled]:cursor-not-allowed cursor-pointer"
            >
              <Badge config={estado} size="sm" />
              {motivo && <span className="text-[0.65em] text-cuarto/50 font-roboto">{motivo}</span>}
            </button>
          </Menu.Item>
        ))}
      </Menu.Items>
    </Menu>
  );
}

function TarjetaKanban({ tarjeta, destinos, onMover, onAbrir }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: tarjeta.id,
    data: { tarjeta },
  });

  // El arrastre se toma solo del asa: así el texto sigue siendo un enlace a la
  // ficha y, en el teléfono, el dedo puede desplazar la columna sin mover nada.
  const asa = (
    <span
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label={`Arrastrar ${formatearCodigo(tarjeta.codigo) ?? tarjeta.texto}`}
      style={{ touchAction: 'none' }}
      className="w-[1.75em] h-[1.75em] flex items-center justify-center rounded-[0.4em] text-cuarto/25 hover:text-segundo/70 cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50"
    >
      <FontAwesomeIcon icon={faGripVertical} className="text-[0.8em]" />
    </span>
  );

  return (
    <article
      ref={setNodeRef}
      className={`flex flex-col gap-[0.45em] rounded-[0.6em] border bg-primero-claro px-[0.8em] py-[0.65em] transition-opacity ${isDragging ? 'opacity-40' : 'border-cuarto/10 hover:border-segundo/30'}`}
    >
      <ContenidoTarjeta
        tarjeta={tarjeta}
        onAbrir={onAbrir}
        asa={asa}
        acciones={<MoverA tarjeta={tarjeta} destinos={destinos} onMover={onMover} />}
      />
    </article>
  );
}

export default TarjetaKanban;
