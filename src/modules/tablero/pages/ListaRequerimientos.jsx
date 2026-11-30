import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faList, faArrowUp, faArrowDown, faChevronLeft, faChevronRight, faLink, faCircleCheck, faTriangleExclamation, faXmark,
} from '@fortawesome/free-solid-svg-icons';
import AppHeader from '../../../components/AppHeader';
import Badge from '../../../components/Badge';
import EmptyState from '../../../components/EmptyState';
import ConfirmacionModal from '../../../components/ConfirmacionModal';
import { ErrorAviso } from '../../../components/FormKit';
import { ListaSkeleton } from '../../../components/Skeleton';
import TituloTablero from '../components/TituloTablero';
import VistasTablero from '../components/VistasTablero';
import FiltrosRequerimientos from '../components/FiltrosRequerimientos';
import BarraLote from '../components/BarraLote';
import CodigoRequerimiento from '../components/CodigoRequerimiento';
import useRequerimientosTablero from '../hooks/useRequerimientosTablero';
import useTableroBase from '../hooks/useTableroBase';
import useDraft from '../../../hooks/useDraft';
import useConfirmacion from '../../../hooks/useConfirmacion';
import useEventosTablero from '../../../hooks/useEventosTablero';
import { cambiaElContenido } from '../lib/eventos';
import { useBranding } from '../../../context/BrandingContext';
import { useEstadosPrioridades } from '../contexts/EstadosPrioridadesContext';
import { FILTROS_VACIOS } from '../lib/filtrosRequerimientos';
import { formatearFecha } from '../../../lib/formatFecha';
import { formatearCodigo } from '../../../lib/codigoRequerimiento';
import { estaVencido } from '../../../lib/vencimiento';

const ORDEN_INICIAL = { campo: 'codigo', dir: 'asc' };

function plural(n, singular, varios) {
  return `${n} ${n === 1 ? singular : varios}`;
}

function ListaRequerimientos() {
  const navigate = useNavigate();
  const base = useTableroBase();
  const { branding } = useBranding();
  const { getEstado, getPrioridad, getTipo, esEstadoFinal } = useEstadosPrioridades();
  // Filtros y orden se recuerdan por tablero: una categoría de un tablero no
  // existe en otro.
  const [guardados, setGuardados] = useDraft(`lista_filtros_${base}`, FILTROS_VACIOS);
  const [orden, setOrden] = useDraft(`lista_orden_${base}`, ORDEN_INICIAL);
  const filtros = useMemo(() => ({ ...FILTROS_VACIOS, ...guardados }), [guardados]);
  const [pagina, setPagina] = useState(1);
  const [seleccion, setSeleccion] = useState(() => new Set());
  const [resultado, setResultado] = useState(null);
  const {
    items, total, porPagina, totalPaginas, categorias, loading, mutating, error,
    cargar, recargar, actualizarEnLote, eliminarEnLote,
  } = useRequerimientosTablero();
  const { confirmar, dialogo } = useConfirmacion();
  useEventosTablero(recargar, cambiaElContenido);

  useEffect(() => {
    cargar({ ...filtros, orden: orden.campo, dir: orden.dir, pagina });
  }, [cargar, filtros, orden, pagina]);

  // Un lote puede vaciar la última página (completar todo lo que se veía en
  // "Abiertos"): se vuelve a la última que sigue existiendo.
  useEffect(() => {
    if (!loading && pagina > totalPaginas) setPagina(totalPaginas);
  }, [loading, pagina, totalPaginas]);

  // Cambiar lo que se ve suelta la selección: seguir con filas marcadas que ya
  // no están en pantalla invita a cambiar lo que no se está mirando.
  const verOtraCosa = useCallback(() => {
    setPagina(1);
    setSeleccion(new Set());
  }, []);

  const setFiltro = useCallback((campo, valor) => {
    setGuardados((actuales) => ({ ...FILTROS_VACIOS, ...actuales, [campo]: valor }));
    verOtraCosa();
  }, [setGuardados, verOtraCosa]);

  const limpiar = () => {
    setGuardados(FILTROS_VACIOS);
    verOtraCosa();
  };

  const ordenarPor = (campo) => {
    setOrden((actual) => ({ campo, dir: actual.campo === campo && actual.dir === 'asc' ? 'desc' : 'asc' }));
    verOtraCosa();
  };

  const irAPagina = (numero) => {
    setPagina(numero);
    setSeleccion(new Set());
  };

  const todosMarcados = items.length > 0 && items.every((r) => seleccion.has(r.id));
  const alternar = (id) => setSeleccion((actual) => {
    const nueva = new Set(actual);
    if (nueva.has(id)) nueva.delete(id);
    else nueva.add(id);
    return nueva;
  });
  const alternarTodos = () => setSeleccion(todosMarcados ? new Set() : new Set(items.map((r) => r.id)));

  const abrir = (requerimiento) => {
    if (!requerimiento.categoria || !requerimiento.modulo) return;
    navigate(`${base}/${requerimiento.categoria._id}/modulos/${requerimiento.modulo._id}`, {
      state: { requerimientoId: requerimiento.id },
    });
  };

  const ejecutarLote = async (operacion, verbo) => {
    const nombres = new Map(items.map((r) => [r.id, formatearCodigo(r.codigo) ?? r.texto]));
    try {
      const respuesta = await operacion();
      const hechos = (respuesta.actualizados ?? respuesta.eliminados).length;
      setResultado({ hechos, verbo, fallidos: respuesta.fallidos.map((f) => ({ ...f, nombre: nombres.get(f.id) ?? f.id })) });
      setSeleccion(new Set());
    } catch {
      // El motivo lo muestra la página con el error del hook.
    }
  };

  const cambiarSeleccionados = async (campo, valor) => {
    const ids = [...seleccion];
    if (campo === 'estado' && esEstadoFinal(valor)) {
      const conDependencias = items.filter((r) => seleccion.has(r.id) && !r.completado && r.dependencias_abiertas.length > 0).length;
      const confirmado = await confirmar({
        titulo: 'Completar requerimientos',
        mensaje: [
          `${plural(ids.length, 'requerimiento seleccionado quedará completado', 'requerimientos seleccionados quedarán completados')}.`,
          conDependencias > 0 ? `${plural(conDependencias, 'depende', 'dependen')} de requerimientos que siguen abiertos.` : null,
        ],
        confirmLabel: 'Completar',
      });
      if (!confirmado) return;
    }
    await ejecutarLote(() => actualizarEnLote(ids, { [campo]: valor }), 'actualizado');
  };

  const eliminarSeleccionados = async () => {
    const ids = [...seleccion];
    const confirmado = await confirmar({
      titulo: 'Eliminar requerimientos',
      mensaje: [
        `Se ${ids.length === 1 ? 'eliminará' : 'eliminarán'} ${plural(ids.length, 'requerimiento', 'requerimientos')} con sus observaciones.`,
        'Solo se eliminan los que tú puedes eliminar; los demás se informan.',
      ],
      confirmLabel: 'Eliminar',
      peligro: true,
    });
    if (!confirmado) return;
    await ejecutarLote(() => eliminarEnLote(ids), 'eliminado');
  };

  const hayFiltros = Object.values(filtros).some((valor) => valor !== '');
  const desde = (pagina - 1) * porPagina + 1;

  return (
    <div className="min-h-dvh bg-primero text-cuarto font-roboto">
      <AppHeader logoUrl={branding?.logoUrl} nombreMarca={branding?.nombreMarca}>
        <TituloTablero descripcion="Todos los requerimientos del tablero en una sola tabla" />
      </AppHeader>

      <main className="px-[1em] sm:px-[1.5em] xl:px-[2em] py-[1em] sm:py-[1.5em]">
        <VistasTablero />
        <FiltrosRequerimientos filtros={filtros} onFiltro={setFiltro} onLimpiar={limpiar} categorias={categorias} />

        {error && (
          <div className="mb-[0.75em]">
            <ErrorAviso>{error}</ErrorAviso>
          </div>
        )}
        {resultado && <ResultadoLote resultado={resultado} onCerrar={() => setResultado(null)} />}
        {seleccion.size > 0 && (
          <BarraLote
            seleccionados={seleccion.size}
            ocupado={mutating}
            onCambiar={cambiarSeleccionados}
            onEliminar={eliminarSeleccionados}
            onQuitarSeleccion={() => setSeleccion(new Set())}
          />
        )}

        {loading && items.length === 0 ? (
          <ListaSkeleton etiqueta="Cargando los requerimientos" filas={8} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={faList}
            titulo={hayFiltros ? 'Ningún requerimiento coincide con los filtros' : 'No hay requerimientos abiertos en este tablero'}
            descripcion={hayFiltros ? 'Prueba quitando algún filtro.' : 'Los requerimientos se crean dentro de un módulo, desde la vista de Categorías.'}
          />
        ) : (
          <>
            <p className="text-[0.75em] text-cuarto/45 font-roboto mb-[0.5em]">
              {desde}–{desde + items.length - 1} de {plural(total, 'requerimiento', 'requerimientos')}
            </p>
            <div className={`overflow-x-auto rounded-[0.85em] border border-cuarto/10 bg-primero-claro transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-cuarto/10 text-[0.7em] font-poppins uppercase tracking-wider text-cuarto/45">
                    <th className="w-[2.75em] px-[0.85em] py-[0.7em]">
                      <input
                        type="checkbox"
                        checked={todosMarcados}
                        onChange={alternarTodos}
                        aria-label="Seleccionar todos los visibles"
                        className="w-[1.15em] h-[1.15em] accent-segundo cursor-pointer"
                      />
                    </th>
                    <Encabezado campo="codigo" orden={orden} onOrdenar={ordenarPor}>Código</Encabezado>
                    <Encabezado campo="texto" orden={orden} onOrdenar={ordenarPor}>Requerimiento</Encabezado>
                    <Encabezado className="hidden md:table-cell">Ubicación</Encabezado>
                    <Encabezado>Estado</Encabezado>
                    <Encabezado className="hidden lg:table-cell">Prioridad</Encabezado>
                    <Encabezado className="hidden lg:table-cell">Tipo</Encabezado>
                    <Encabezado campo="entrega" orden={orden} onOrdenar={ordenarPor} className="hidden sm:table-cell">Entrega</Encabezado>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <FilaRequerimiento
                      key={r.id}
                      requerimiento={r}
                      seleccionado={seleccion.has(r.id)}
                      onAlternar={() => alternar(r.id)}
                      onAbrir={() => abrir(r)}
                      estado={getEstado(r.estado)}
                      prioridad={getPrioridad(r.prioridad)}
                      tipo={getTipo(r.tipo)}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {totalPaginas > 1 && (
              <div className="flex items-center justify-between gap-[0.75em] mt-[0.75em]">
                <BotonPagina icon={faChevronLeft} label="Anterior" disabled={pagina <= 1} onClick={() => irAPagina(pagina - 1)} />
                <span className="text-[0.75em] text-cuarto/45 font-roboto tabular-nums">Página {pagina} de {totalPaginas}</span>
                <BotonPagina icon={faChevronRight} label="Siguiente" disabled={pagina >= totalPaginas} onClick={() => irAPagina(pagina + 1)} />
              </div>
            )}
          </>
        )}
      </main>

      <ConfirmacionModal {...dialogo} />
    </div>
  );
}

function Encabezado({ campo, orden, onOrdenar, className = '', children }) {
  const base = `px-[0.85em] py-[0.7em] font-semibold whitespace-nowrap ${className}`;
  if (!campo) return <th className={base}>{children}</th>;
  const activo = orden.campo === campo;
  return (
    <th className={base} aria-sort={activo ? (orden.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => onOrdenar(campo)}
        className={`flex items-center gap-[0.4em] uppercase tracking-wider focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50 rounded-[0.3em] ${activo ? 'text-segundo' : 'hover:text-cuarto/80'}`}
      >
        {children}
        {activo && <FontAwesomeIcon icon={orden.dir === 'asc' ? faArrowUp : faArrowDown} className="text-[0.9em]" />}
      </button>
    </th>
  );
}

function FilaRequerimiento({ requerimiento: r, seleccionado, onAlternar, onAbrir, estado, prioridad, tipo }) {
  const ubicacion = r.categoria && r.modulo ? `${r.categoria.nombre} › ${r.modulo.nombre}` : '—';
  const dependencias = r.completado ? [] : r.dependencias_abiertas;
  const vencido = estaVencido(r.fecha_entrega, r.completado);

  return (
    <tr className={`border-b border-cuarto/5 last:border-b-0 text-[0.85em] transition-colors ${seleccionado ? 'bg-segundo/[0.07]' : 'hover:bg-cuarto/[0.03]'}`}>
      <td className="px-[0.85em] py-[0.65em] align-top">
        <input
          type="checkbox"
          checked={seleccionado}
          onChange={onAlternar}
          aria-label={`Seleccionar ${formatearCodigo(r.codigo) ?? r.texto}`}
          className="w-[1.15em] h-[1.15em] accent-segundo cursor-pointer mt-[0.15em]"
        />
      </td>
      <td className="px-[0.85em] py-[0.65em] align-top"><CodigoRequerimiento codigo={r.codigo} /></td>
      <td className="px-[0.85em] py-[0.65em] align-top min-w-[14em]">
        <button
          type="button"
          onClick={onAbrir}
          className={`text-left font-roboto leading-snug focus:outline-none focus-visible:underline ${r.completado ? 'text-cuarto/50 line-through' : 'text-cuarto/85 hover:text-segundo'}`}
        >
          {r.texto}
        </button>
        <p className="md:hidden text-[0.8em] text-cuarto/40 mt-[0.15em]">{ubicacion}</p>
        {dependencias.length > 0 && (
          <p className="flex items-center gap-[0.3em] text-[0.8em] text-tercero mt-[0.2em]" title="Depende de requerimientos que siguen abiertos">
            <FontAwesomeIcon icon={faLink} className="text-[0.85em]" />
            Depende de {dependencias.map((d) => formatearCodigo(d.codigo) ?? '…').join(', ')}
          </p>
        )}
      </td>
      <td className="hidden md:table-cell px-[0.85em] py-[0.65em] align-top text-cuarto/55 whitespace-nowrap">{ubicacion}</td>
      <td className="px-[0.85em] py-[0.65em] align-top"><Badge config={estado} size="sm" /></td>
      <td className="hidden lg:table-cell px-[0.85em] py-[0.65em] align-top">{prioridad ? <Badge config={prioridad} size="sm" /> : <Vacio />}</td>
      <td className="hidden lg:table-cell px-[0.85em] py-[0.65em] align-top">{tipo ? <Badge config={tipo} size="sm" /> : <Vacio />}</td>
      <td className={`hidden sm:table-cell px-[0.85em] py-[0.65em] align-top whitespace-nowrap tabular-nums ${vencido ? 'text-quinto-claro font-semibold' : 'text-cuarto/55'}`}>
        {r.fecha_entrega ? formatearFecha(r.fecha_entrega) : <Vacio />}
      </td>
    </tr>
  );
}

function Vacio() {
  return <span className="text-cuarto/25">—</span>;
}

function BotonPagina({ icon, label, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-[0.4em] px-[0.85em] h-[2.25em] rounded-[0.5em] text-[0.8em] font-poppins font-medium text-cuarto/60 border border-cuarto/10 hover:border-segundo/40 hover:text-segundo transition-all duration-200 disabled:opacity-40 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50"
    >
      {icon === faChevronLeft && <FontAwesomeIcon icon={icon} className="text-[0.8em]" />}
      {label}
      {icon === faChevronRight && <FontAwesomeIcon icon={icon} className="text-[0.8em]" />}
    </button>
  );
}

function ResultadoLote({ resultado, onCerrar }) {
  const { hechos, verbo, fallidos } = resultado;
  const conFallos = fallidos.length > 0;
  return (
    <div
      role="status"
      className={`mb-[0.75em] rounded-[0.6em] border px-[0.85em] py-[0.6em] text-[0.8em] font-roboto ${conFallos ? 'bg-tercero/10 border-tercero/25' : 'bg-segundo/10 border-segundo/25'}`}
    >
      <div className="flex items-center gap-[0.5em]">
        <FontAwesomeIcon icon={conFallos ? faTriangleExclamation : faCircleCheck} className={conFallos ? 'text-tercero' : 'text-segundo'} />
        <p className="text-cuarto/80">
          {plural(hechos, `requerimiento ${verbo}`, `requerimientos ${verbo}s`)}
          {conFallos && ` · ${fallidos.length} no se ${fallidos.length === 1 ? 'pudo' : 'pudieron'} cambiar`}
        </p>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar aviso"
          className="ml-auto w-[1.75em] h-[1.75em] flex items-center justify-center rounded-[0.4em] text-cuarto/40 hover:text-cuarto hover:bg-cuarto/10 transition-colors"
        >
          <FontAwesomeIcon icon={faXmark} className="text-[0.85em]" />
        </button>
      </div>
      {conFallos && (
        <ul className="mt-[0.4em] pl-[1.5em] flex flex-col gap-[0.2em] text-cuarto/65">
          {fallidos.map((f) => (
            <li key={f.id}><span className="font-semibold text-cuarto/80">{f.nombre}</span>: {f.motivo}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ListaRequerimientos;
