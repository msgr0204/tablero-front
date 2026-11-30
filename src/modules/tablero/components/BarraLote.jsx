import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTag, faFlag, faLayerGroup, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import FilterDropdown from '../../../components/FilterDropdown';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import { NINGUNO } from '../lib/filtrosRequerimientos';

// Las acciones se eligen de un desplegable que vuelve a su rótulo después de
// usarse (value siempre vacío): cada elección es una orden, no un filtro que
// quede puesto.
function BarraLote({ seleccionados, ocupado, onCambiar, onEliminar, onQuitarSeleccion }) {
  const { estados, prioridades, tipos } = useEstadosPrioridades();

  return (
    <div
      role="region"
      aria-label="Cambios a los requerimientos seleccionados"
      className={`flex items-center gap-[0.5em] flex-wrap px-[0.85em] py-[0.6em] mb-[0.75em] rounded-[0.6em] bg-segundo/10 border border-segundo/25 ${ocupado ? 'opacity-60 pointer-events-none' : ''}`}
    >
      <span className="text-[0.8em] font-poppins font-semibold text-segundo mr-[0.25em]">
        {seleccionados} seleccionado(s)
      </span>
      <FilterDropdown
        icon={faTag}
        value=""
        onChange={(v) => onCambiar('estado', v)}
        placeholder="Cambiar estado"
        options={estados.map((e) => ({ value: e.id, label: e.label }))}
      />
      <FilterDropdown
        icon={faFlag}
        value=""
        onChange={(v) => onCambiar('prioridad', v === NINGUNO ? null : v)}
        placeholder="Cambiar prioridad"
        options={[{ value: NINGUNO, label: 'Sin prioridad' }, ...prioridades.map((p) => ({ value: p.id, label: p.label }))]}
      />
      <FilterDropdown
        icon={faLayerGroup}
        value=""
        onChange={(v) => onCambiar('tipo', v === NINGUNO ? null : v)}
        placeholder="Cambiar tipo"
        options={[{ value: NINGUNO, label: 'Sin tipo' }, ...tipos.map((t) => ({ value: t.id, label: t.label }))]}
      />
      <button
        type="button"
        onClick={onEliminar}
        className="flex items-center gap-[0.4em] px-[0.75em] h-[2.5em] rounded-[0.5em] text-[0.8em] font-poppins font-medium text-quinto-claro bg-quinto/10 border border-quinto/20 hover:bg-quinto/20 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-quinto/50"
      >
        <FontAwesomeIcon icon={faTrash} className="text-[0.85em]" />
        Eliminar
      </button>
      <button
        type="button"
        onClick={onQuitarSeleccion}
        aria-label="Quitar la selección"
        className="ml-auto w-[2.25em] h-[2.25em] flex items-center justify-center rounded-[0.5em] text-cuarto/50 hover:text-cuarto hover:bg-cuarto/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50"
      >
        <FontAwesomeIcon icon={faXmark} className="text-[0.85em]" />
      </button>
    </div>
  );
}

export default BarraLote;
