import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCircleInfo, faLink, faPaperclip, faClockRotateLeft, faCalendarDay,
} from '@fortawesome/free-solid-svg-icons';
import Badge from '../../../components/Badge';
import CodigoRequerimiento from './CodigoRequerimiento';
import ObservationList from './ObservationList';
import RequirementAttachments from './RequirementAttachments';
import DependenciasPanel from './DependenciasPanel';
import EntradaAuditoria from '../../auditoria/components/EntradaAuditoria';
import useHistorialRequerimiento from '../hooks/useHistorialRequerimiento';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import { formatearFecha, formatearFechaHora } from '../../../lib/formatFecha';
import { estaVencido } from '../../../lib/vencimiento';

const PESTANAS = [
  { id: 'resumen', label: 'Resumen', icon: faCircleInfo },
  { id: 'dependencias', label: 'Dependencias', icon: faLink },
  { id: 'adjuntos', label: 'Adjuntos', icon: faPaperclip },
  { id: 'historial', label: 'Historial', icon: faClockRotateLeft },
];

/**
 * Todo lo que se sabe de un requerimiento en un solo lugar: sus datos, quién lo
 * creó, lo completó o lo reabrió, sus observaciones, de qué depende, sus
 * archivos y su historia. Editar sus datos sigue siendo en la fila (y solo para
 * su autor); la ficha muestra y reúne.
 */
function FichaRequerimiento({
  requerimiento,
  onAgregarObservacion, onEditarObservacion, onQuitarObservacion,
  onAgregarAdjunto, onQuitarAdjunto, puedeQuitarAdjunto,
  onCambioDependencias,
}) {
  const [pestana, setPestana] = useState('resumen');
  const totales = { adjuntos: (requerimiento.adjuntos ?? []).length };

  return (
    <div className="flex flex-col gap-[1em]">
      <Encabezado requerimiento={requerimiento} />

      <div role="tablist" aria-label="Secciones de la ficha" className="flex items-center gap-[0.3em] overflow-x-auto pb-[0.1em] -mx-[0.1em] px-[0.1em]">
        {PESTANAS.map((p) => {
          const activa = pestana === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => setPestana(p.id)}
              className={[
                'flex items-center gap-[0.4em] px-[0.75em] h-[2em] rounded-[0.45em] text-[0.75em] font-poppins font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50',
                activa ? 'bg-cuarto/10 text-cuarto' : 'text-cuarto/45 hover:text-cuarto/75',
              ].join(' ')}
            >
              <FontAwesomeIcon icon={p.icon} className="text-[0.85em]" />
              {p.label}
              {totales[p.id] > 0 && <span className="tabular-nums text-cuarto/40">{totales[p.id]}</span>}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {pestana === 'resumen' && (
          <Resumen
            requerimiento={requerimiento}
            onAgregarObservacion={onAgregarObservacion}
            onEditarObservacion={onEditarObservacion}
            onQuitarObservacion={onQuitarObservacion}
          />
        )}
        {pestana === 'dependencias' && <DependenciasPanel requerimiento={requerimiento} onCambio={onCambioDependencias} />}
        {pestana === 'adjuntos' && (
          <RequirementAttachments
            adjuntos={requerimiento.adjuntos ?? []}
            onAdd={onAgregarAdjunto}
            onRemove={onQuitarAdjunto}
            puedeQuitar={puedeQuitarAdjunto}
          />
        )}
        {pestana === 'historial' && <Historial requerimiento={requerimiento} />}
      </div>
    </div>
  );
}

function Encabezado({ requerimiento: r }) {
  const { getEstado, getPrioridad, getTipo } = useEstadosPrioridades();
  const vencido = estaVencido(r.fecha_entrega, r.completado);
  return (
    <div>
      <p className={`text-[0.95em] font-roboto leading-snug ${r.completado ? 'text-cuarto/55 line-through' : 'text-cuarto/85'}`}>{r.texto}</p>
      <div className="flex items-center gap-[0.4em] flex-wrap mt-[0.45em]">
        <CodigoRequerimiento codigo={r.codigo} />
        <Badge config={getEstado(r.estado)} size="sm" />
        <Badge config={getPrioridad(r.prioridad)} size="sm" />
        <Badge config={getTipo(r.tipo)} size="sm" />
        {r.fecha_entrega && (
          <span className={`flex items-center gap-[0.3em] text-[0.72em] font-roboto ${vencido ? 'text-quinto-claro font-semibold' : 'text-cuarto/50'}`}>
            <FontAwesomeIcon icon={faCalendarDay} className="text-[0.9em]" />
            {vencido ? 'Venció el ' : 'Entrega: '}{formatearFecha(r.fecha_entrega)}
          </span>
        )}
      </div>
    </div>
  );
}

// La vida del requerimiento de un vistazo. Lo cerrado y lo reabierto se leen
// del propio documento (se sellan al completar y al reabrir), así que no
// dependen de que la auditoría conserve entradas tan viejas.
function Trazabilidad({ requerimiento: r }) {
  const filas = [
    { rotulo: 'Creado', valor: `${r.creado_por ?? 'Sin registro'} · ${formatearFechaHora(r.created_at)}` },
    {
      rotulo: 'Completado',
      valor: r.completado
        ? `${r.completado_por_nombre ?? 'Sin registro de quién'}${r.completado_at ? ` · ${formatearFechaHora(r.completado_at)}` : ''}`
        : 'Sigue abierto',
    },
    {
      rotulo: 'Reaperturas',
      valor: r.veces_reabierto
        ? `${r.veces_reabierto}${r.reabierto_por_nombre ? ` · la última, ${r.reabierto_por_nombre} el ${formatearFechaHora(r.reabierto_at)}` : ''}`
        : 'Nunca se reabrió',
      alerta: r.veces_reabierto > 1,
    },
    { rotulo: 'Último cambio', valor: formatearFechaHora(r.updated_at) },
  ];

  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-[0.5em]">
      {filas.map((fila) => (
        <div key={fila.rotulo} className="px-[0.75em] py-[0.55em] rounded-[0.5em] bg-primero/40 border border-cuarto/5 min-w-0">
          <dt className="text-[0.65em] text-cuarto/40 font-poppins uppercase tracking-wider">{fila.rotulo}</dt>
          <dd className={`text-[0.8em] font-roboto mt-[0.1em] ${fila.alerta ? 'text-tercero' : 'text-cuarto/80'}`}>{fila.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function Resumen({ requerimiento, onAgregarObservacion, onEditarObservacion, onQuitarObservacion }) {
  const observaciones = requerimiento.observaciones ?? [];
  return (
    <div className="flex flex-col gap-[1.25em]">
      <Trazabilidad requerimiento={requerimiento} />
      <div>
        <p className="text-[0.75em] font-semibold text-cuarto/40 font-poppins uppercase tracking-wider mb-[0.75em]">
          Observaciones ({observaciones.length})
        </p>
        <ObservationList
          observaciones={observaciones}
          onAdd={onAgregarObservacion}
          onEdit={onEditarObservacion}
          onRemove={onQuitarObservacion}
          draftKey={`obs_req_${requerimiento.id}`}
        />
      </div>
    </div>
  );
}

// Se vuelve a pedir cuando el requerimiento cambia (`updated_at`): un cambio
// que llega en tiempo real debe aparecer también aquí.
function Historial({ requerimiento }) {
  const { entradas, loading, error, cargar } = useHistorialRequerimiento(requerimiento.id);

  useEffect(() => {
    cargar();
  }, [cargar, requerimiento.updated_at]);

  if (error) return <p className="text-[0.8em] text-quinto-claro font-roboto">{error}</p>;
  if (loading && entradas.length === 0) return <p className="text-[0.8em] text-cuarto/35 italic font-roboto">Cargando el historial...</p>;
  if (entradas.length === 0) return <p className="text-[0.8em] text-cuarto/35 italic font-roboto">Sin cambios registrados.</p>;

  return (
    <ul className="flex flex-col gap-[0.5em]">
      {entradas.map((entrada) => <EntradaAuditoria key={entrada.id} entrada={entrada} />)}
    </ul>
  );
}

export default FichaRequerimiento;
