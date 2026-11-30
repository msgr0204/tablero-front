import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMagnifyingGlass, faEye, faFolder, faTag, faFlag, faLayerGroup, faCalendarDay, faXmark,
} from '@fortawesome/free-solid-svg-icons';
import FilterDropdown from '../../../components/FilterDropdown';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import { NINGUNO } from '../lib/filtrosRequerimientos';

const MOSTRAR = [
  { value: '', label: 'Abiertos' },
  { value: 'completados', label: 'Completados' },
  { value: 'todos', label: 'Todos' },
];

const ENTREGA = [
  { value: '', label: 'Cualquier entrega' },
  { value: 'vencidos', label: 'Vencidos' },
  { value: 'proximos', label: 'Vencen en 7 días' },
  { value: 'sin_fecha', label: 'Sin fecha' },
];

// Esperar a que la persona deje de escribir: una consulta por tecla
// saturaría el servidor sin mostrar nada más útil.
const ESPERA_BUSQUEDA_MS = 300;

/**
 * Barra de filtros compartida por la Lista y el Kanban. `conMostrar` y
 * `conEstado` se apagan en el Kanban, donde los estados son las columnas y ya
 * se ve todo, abierto y cerrado.
 */
function FiltrosRequerimientos({ filtros, onFiltro, onLimpiar, categorias, conMostrar = true, conEstado = true }) {
  const { estados, prioridades, tipos } = useEstadosPrioridades();
  const [texto, setTexto] = useState(filtros.texto);

  useEffect(() => {
    setTexto(filtros.texto);
  }, [filtros.texto]);

  useEffect(() => {
    if (texto === filtros.texto) return undefined;
    const espera = setTimeout(() => onFiltro('texto', texto), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(espera);
  }, [texto, filtros.texto, onFiltro]);

  const hayFiltros = Object.entries(filtros).some(([campo, valor]) => (conMostrar || campo !== 'mostrar') && valor !== '');

  return (
    <div className="flex items-center gap-[0.5em] flex-wrap mb-[1em]">
      <div className="relative flex-1 min-w-[12em]">
        <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-[0.85em] top-1/2 -translate-y-1/2 text-cuarto/30 text-[0.8em] pointer-events-none" />
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar por texto o código (REQ-012)..."
          aria-label="Buscar por texto o código"
          className="w-full h-[2.5em] pl-[2.25em] pr-[1em] rounded-[0.5em] bg-primero-claro/60 border border-cuarto/10 hover:border-cuarto/20 text-cuarto placeholder:text-cuarto/30 font-roboto text-[0.9em] outline-none focus:border-segundo/60 focus:bg-primero-claro focus:ring-1 focus:ring-segundo/40 transition-all duration-200"
        />
      </div>

      {conMostrar && (
        <FilterDropdown icon={faEye} value={filtros.mostrar} onChange={(v) => onFiltro('mostrar', v)} placeholder="Abiertos" options={MOSTRAR} />
      )}
      <FilterDropdown
        icon={faFolder}
        value={filtros.categoria}
        onChange={(v) => onFiltro('categoria', v)}
        placeholder="Categoría"
        options={[{ value: '', label: 'Todas las categorías' }, ...categorias.map((c) => ({ value: c.id, label: c.nombre }))]}
      />
      {conEstado && (
        <FilterDropdown
          icon={faTag}
          value={filtros.estado}
          onChange={(v) => onFiltro('estado', v)}
          placeholder="Estado"
          options={[{ value: '', label: 'Todos los estados' }, ...estados.map((e) => ({ value: e.id, label: e.label }))]}
        />
      )}
      <FilterDropdown
        icon={faFlag}
        value={filtros.prioridad}
        onChange={(v) => onFiltro('prioridad', v)}
        placeholder="Prioridad"
        options={[
          { value: '', label: 'Todas las prioridades' },
          { value: NINGUNO, label: 'Sin prioridad' },
          ...prioridades.map((p) => ({ value: p.id, label: p.label })),
        ]}
      />
      <FilterDropdown
        icon={faLayerGroup}
        value={filtros.tipo}
        onChange={(v) => onFiltro('tipo', v)}
        placeholder="Tipo"
        options={[
          { value: '', label: 'Todos los tipos' },
          { value: NINGUNO, label: 'Sin tipo' },
          ...tipos.map((t) => ({ value: t.id, label: t.label })),
        ]}
      />
      <FilterDropdown icon={faCalendarDay} value={filtros.entrega} onChange={(v) => onFiltro('entrega', v)} placeholder="Entrega" options={ENTREGA} />

      {hayFiltros && (
        <button
          type="button"
          onClick={onLimpiar}
          className="flex items-center gap-[0.4em] px-[0.75em] h-[2.5em] rounded-[0.5em] text-[0.8em] font-poppins font-medium text-cuarto/50 hover:text-quinto-claro hover:bg-quinto/10 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50"
        >
          <FontAwesomeIcon icon={faXmark} className="text-[0.85em]" />
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

export default FiltrosRequerimientos;
