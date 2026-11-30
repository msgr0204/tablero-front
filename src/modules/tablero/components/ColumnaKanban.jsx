import { useDroppable } from '@dnd-kit/core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleCheck } from '@fortawesome/free-solid-svg-icons';
import Badge from '../../../components/Badge';

// La columna "Sin estado" no recibe tarjetas: dejar un requerimiento sin estado
// no es un paso del trabajo, y el servidor no lo acepta.
const SIN_ESTADO = 'sin_estado';

function ColumnaKanban({ columna, estado, children }) {
  const clave = columna.estado ?? SIN_ESTADO;
  const { setNodeRef, isOver } = useDroppable({ id: clave, disabled: !columna.estado });
  const ocultos = columna.total - columna.items.length;

  return (
    <section
      aria-label={`Columna ${estado?.label ?? 'Sin estado'}`}
      className="flex flex-col flex-shrink-0 w-[85%] sm:w-[19em] snap-start rounded-[0.85em] bg-primero-fuerte/60 border border-cuarto/10 max-h-[calc(100dvh-14em)]"
    >
      <header className="flex items-center gap-[0.5em] px-[0.85em] py-[0.7em] border-b border-cuarto/10 flex-shrink-0">
        {estado ? <Badge config={estado} /> : <span className="text-[0.8em] font-poppins font-semibold text-cuarto/50">Sin estado</span>}
        {columna.es_estado_final && <FontAwesomeIcon icon={faCircleCheck} title="Estado de cierre" className="text-segundo/60 text-[0.8em]" />}
        <span className="ml-auto text-[0.75em] tabular-nums font-poppins font-semibold text-cuarto/40">{columna.total}</span>
      </header>

      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-[0.6em] flex flex-col gap-[0.5em] transition-colors rounded-b-[0.85em] ${isOver ? 'bg-segundo/10' : ''}`}
      >
        {columna.items.length === 0 ? (
          <p className="text-center text-[0.75em] text-cuarto/25 italic font-roboto py-[1.5em] border border-dashed border-cuarto/10 rounded-[0.5em]">
            {columna.estado ? 'Suelta aquí' : 'Sin requerimientos'}
          </p>
        ) : children}

        {ocultos > 0 && (
          <p className="text-center text-[0.7em] text-cuarto/40 font-roboto py-[0.5em]">
            Y {ocultos} más. Usa la Lista para verlos todos.
          </p>
        )}
      </div>
    </section>
  );
}

export default ColumnaKanban;
