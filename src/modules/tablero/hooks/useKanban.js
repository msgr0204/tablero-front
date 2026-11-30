import { useState, useCallback, useRef } from 'react';
import requerimientoService from '../services/requerimientoService';

const mismaColumna = (columna, estado) => String(columna.estado ?? '') === String(estado ?? '');

// Lo cerrado se ordena por lo más reciente (la columna solo trae los últimos);
// lo abierto, por código, igual que lo devuelve el servidor.
function ubicar(columna, tarjeta) {
  if (columna.es_estado_final) return [tarjeta, ...columna.items];
  return [...columna.items, tarjeta].sort((a, b) => (a.codigo ?? Infinity) - (b.codigo ?? Infinity));
}

function moverTarjeta(columnas, tarjeta, estadoDestino) {
  return columnas.map((columna) => {
    if (mismaColumna(columna, tarjeta.estado)) {
      return { ...columna, total: columna.total - 1, items: columna.items.filter((t) => t.id !== tarjeta.id) };
    }
    if (mismaColumna(columna, estadoDestino)) {
      return { ...columna, total: columna.total + 1, items: ubicar(columna, { ...tarjeta, estado: estadoDestino }) };
    }
    return columna;
  });
}

function reemplazar(columnas, tarjeta) {
  return columnas.map((columna) => ({
    ...columna,
    items: columna.items.map((t) => (t.id === tarjeta.id ? tarjeta : t)),
  }));
}

function useKanban() {
  const [columnas, setColumnas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const peticionActual = useRef(0);
  const ultimosFiltros = useRef({});

  const cargar = useCallback(async (filtros, { silencioso = false } = {}) => {
    const id = ++peticionActual.current;
    ultimosFiltros.current = filtros;
    if (!silencioso) setLoading(true);
    // Un refresco silencioso no borra el aviso que la persona puede estar leyendo.
    if (!silencioso) setError(null);
    try {
      const data = await requerimientoService.kanban(filtros);
      if (id !== peticionActual.current) return;
      setColumnas(data.columnas);
      setCategorias(data.categorias);
    } catch (err) {
      if (id === peticionActual.current) setError(err.message);
    } finally {
      if (id === peticionActual.current) setLoading(false);
    }
  }, []);

  // Optimista: la tarjeta cambia de columna al soltarla y vuelve a su lugar si
  // el servidor la rechaza. Lo que devuelve el servidor (completado, prioridad
  // archivada...) reemplaza a lo supuesto; la ubicación se conserva porque esa
  // respuesta no la trae.
  const mover = async (tarjeta, estadoDestino) => {
    const previas = columnas;
    setError(null);
    setColumnas((cols) => moverTarjeta(cols, tarjeta, estadoDestino));
    try {
      const actualizado = await requerimientoService.cambiarEstado(tarjeta.id, estadoDestino);
      setColumnas((cols) => reemplazar(cols, {
        ...tarjeta,
        estado: actualizado.estado,
        completado: actualizado.completado,
        completado_at: actualizado.completado_at,
        prioridad: actualizado.prioridad,
        tipo: actualizado.tipo,
        dependencias_abiertas: actualizado.dependencias_abiertas,
      }));
      return actualizado;
    } catch (err) {
      setColumnas(previas);
      setError(err.message);
      throw err;
    }
  };

  // Lo que llega en tiempo real recarga el tablero con los mismos filtros, sin
  // atenuarlo.
  const recargar = useCallback(() => cargar(ultimosFiltros.current, { silencioso: true }), [cargar]);

  return { columnas, categorias, loading, error, setError, cargar, recargar, mover };
}

export default useKanban;
