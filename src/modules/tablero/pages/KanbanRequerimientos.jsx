import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { DndContext, DragOverlay, pointerWithin } from '@dnd-kit/core';
import { faTableColumns } from '@fortawesome/free-solid-svg-icons';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import ConfirmacionModal from '../../../components/ConfirmacionModal';
import { ErrorAviso } from '../../../components/FormKit';
import { Bloque } from '../../../components/Skeleton';
import TituloTablero from '../components/TituloTablero';
import VistasTablero from '../components/VistasTablero';
import FiltrosRequerimientos from '../components/FiltrosRequerimientos';
import ColumnaKanban from '../components/ColumnaKanban';
import TarjetaKanban, { ContenidoTarjeta } from '../components/TarjetaKanban';
import useKanban from '../hooks/useKanban';
import useTableroBase from '../hooks/useTableroBase';
import usePermisosTablero from '../hooks/usePermisosTablero';
import useDraft from '../../../hooks/useDraft';
import useDragSensors from '../../../hooks/useDragSensors';
import useConfirmacion from '../../../hooks/useConfirmacion';
import useEventosTablero from '../../../hooks/useEventosTablero';
import { cambiaElContenido } from '../lib/eventos';
import { useAmbito } from '../../../context/AmbitoContext';
import { useBranding } from '../../../context/BrandingContext';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import { FILTROS_VACIOS } from '../lib/filtrosRequerimientos';
import { textoDependenciasAbiertas } from '../../../lib/codigoRequerimiento';

function KanbanRequerimientos() {
  const navigate = useNavigate();
  const base = useTableroBase();
  const { esPersonal } = useAmbito();
  const { branding } = useBranding();
  const { estados, getEstado, esEstadoFinal } = useEstadosPrioridades();
  const { puedeModificarItem, puedeCerrar, puedeReabrir } = usePermisosTablero();
  const [guardados, setGuardados] = useDraft(`kanban_filtros_${base}`, FILTROS_VACIOS);
  const filtros = useMemo(() => ({ ...FILTROS_VACIOS, ...guardados }), [guardados]);
  const { columnas, categorias, loading, error, setError, cargar, recargar, mover } = useKanban();
  const { confirmar, dialogo } = useConfirmacion();
  useEventosTablero(recargar, cambiaElContenido);
  const sensors = useDragSensors();
  const [arrastrada, setArrastrada] = useState(null);

  useEffect(() => {
    cargar(filtros);
  }, [cargar, filtros]);

  const setFiltro = useCallback((campo, valor) => {
    setGuardados((actuales) => ({ ...FILTROS_VACIOS, ...actuales, [campo]: valor }));
  }, [setGuardados]);

  // Espejo de la regla del servidor (requerimientos.services#transicionDeEstado):
  // mover algo cerrado es reabrir, soltarlo en un cierre es completar y moverlo
  // entre abiertos es editar. Se revisa antes de llamar para no hacer saltar la
  // tarjeta de ida y vuelta; el servidor igual es quien decide.
  const motivoParaNoMover = (tarjeta, estadoId) => {
    if (tarjeta.completado) {
      if (puedeReabrir) return null;
      return esPersonal
        ? 'Solo el dueño del tablero puede reabrir un requerimiento entregado'
        : 'Solo un administrador puede reabrir un requerimiento entregado';
    }
    if (esEstadoFinal(estadoId)) return puedeCerrar ? null : 'No puedes completar este requerimiento';
    return puedeModificarItem(tarjeta) ? null : 'Solo quien creó este requerimiento o un administrador puede cambiar su estado';
  };

  const destinosPara = (tarjeta) => estados
    .filter((estado) => estado.id !== tarjeta.estado)
    .map((estado) => ({ estado, motivo: motivoParaNoMover(tarjeta, estado.id) }));

  const moverA = async (tarjeta, estadoId) => {
    if (!estadoId || estadoId === tarjeta.estado) return;
    const motivo = motivoParaNoMover(tarjeta, estadoId);
    if (motivo) {
      setError(motivo);
      return;
    }
    if (esEstadoFinal(estadoId) && !tarjeta.completado && tarjeta.dependencias_abiertas.length > 0) {
      const confirmado = await confirmar({
        titulo: '¿Completar de todos modos?',
        mensaje: textoDependenciasAbiertas(tarjeta.dependencias_abiertas),
        confirmLabel: 'Completar',
      });
      if (!confirmado) return;
    }
    try {
      await mover(tarjeta, estadoId);
    } catch {
      // El hook devuelve la tarjeta a su columna y expone el motivo.
    }
  };

  const abrir = (tarjeta) => {
    if (!tarjeta.categoria || !tarjeta.modulo) return;
    navigate(`${base}/${tarjeta.categoria._id}/modulos/${tarjeta.modulo._id}`, { state: { requerimientoId: tarjeta.id } });
  };

  const alSoltar = ({ active, over }) => {
    setArrastrada(null);
    if (over) moverA(active.data.current.tarjeta, String(over.id));
  };

  return (
    <div className="min-h-dvh bg-primero text-cuarto font-roboto">
      <AppHeader logoUrl={branding?.logoUrl} nombreMarca={branding?.nombreMarca}>
        <TituloTablero descripcion="Los requerimientos por estado: arrastra una tarjeta para moverla" />
      </AppHeader>

      <main className="px-[1em] sm:px-[1.5em] xl:px-[2em] py-[1em] sm:py-[1.5em]">
        <VistasTablero />
        <FiltrosRequerimientos
          filtros={filtros}
          onFiltro={setFiltro}
          onLimpiar={() => setGuardados(FILTROS_VACIOS)}
          categorias={categorias}
          conMostrar={false}
          conEstado={false}
        />

        {error && (
          <div className="mb-[0.75em]">
            <ErrorAviso>{error}</ErrorAviso>
          </div>
        )}

        {loading && columnas.length === 0 ? (
          <KanbanSkeleton />
        ) : columnas.length === 0 ? (
          <EmptyState
            icon={faTableColumns}
            titulo="El catálogo no tiene estados"
            descripcion="Crea los estados del tablero en su configuración para ver los requerimientos por etapa."
          />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={pointerWithin}
            onDragStart={({ active }) => setArrastrada(active.data.current.tarjeta)}
            onDragCancel={() => setArrastrada(null)}
            onDragEnd={alSoltar}
          >
            <div className={`flex gap-[0.85em] overflow-x-auto pb-[1em] snap-x snap-mandatory sm:snap-none transition-opacity ${loading ? 'opacity-60' : ''}`}>
              {columnas.map((columna) => (
                <ColumnaKanban key={columna.estado ?? 'sin_estado'} columna={columna} estado={getEstado(columna.estado)}>
                  {columna.items.map((tarjeta) => (
                    <TarjetaKanban
                      key={tarjeta.id}
                      tarjeta={tarjeta}
                      destinos={destinosPara(tarjeta)}
                      onMover={moverA}
                      onAbrir={abrir}
                    />
                  ))}
                </ColumnaKanban>
              ))}
            </div>

            <DragOverlay dropAnimation={{ duration: 150, easing: 'ease' }}>
              {arrastrada && (
                <div className="flex flex-col gap-[0.45em] rounded-[0.6em] border border-segundo/40 bg-primero-claro px-[0.8em] py-[0.65em] shadow-xl shadow-primero-oscuro/60 rotate-1 w-[17em]">
                  <ContenidoTarjeta tarjeta={arrastrada} />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        )}
      </main>

      <ConfirmacionModal {...dialogo} />
    </div>
  );
}

function KanbanSkeleton() {
  return (
    <div className="flex gap-[0.85em] overflow-hidden" role="status" aria-label="Cargando el kanban">
      {[0, 1, 2, 3].map((columna) => (
        <div key={columna} className="flex-shrink-0 w-[85%] sm:w-[19em] rounded-[0.85em] border border-cuarto/10 p-[0.85em] flex flex-col gap-[0.6em]">
          <Bloque w="45%" h="1.1em" />
          {[0, 1, 2].map((tarjeta) => <Bloque key={tarjeta} h="4.5em" r="0.6em" />)}
        </div>
      ))}
    </div>
  );
}

export default KanbanRequerimientos;
