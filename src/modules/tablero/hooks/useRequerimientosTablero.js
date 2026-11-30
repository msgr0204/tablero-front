import { useState, useCallback, useRef } from 'react';
import requerimientoService from '../services/requerimientoService';

const VACIO = { items: [], total: 0, pagina: 1, porPagina: 50, totalPaginas: 1, categorias: [] };

// Estado de la Lista: la página que se ve y los cambios en lote. Después de un
// lote se vuelve a pedir la misma página con los mismos filtros: un cambio
// puede sacar filas de la vista (completar algo mientras se ven "Abiertos").
function useRequerimientosTablero() {
  const [datos, setDatos] = useState(VACIO);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState(null);
  // Solo se aplica la última petición: al cambiar filtros rápido, una respuesta
  // lenta no pisa a otra más reciente.
  const peticionActual = useRef(0);
  const ultimosFiltros = useRef({});

  const cargar = useCallback(async (filtros, { silencioso = false } = {}) => {
    const id = ++peticionActual.current;
    ultimosFiltros.current = filtros;
    if (!silencioso) setLoading(true);
    // Un refresco silencioso no borra el aviso que la persona puede estar leyendo.
    if (!silencioso) setError(null);
    try {
      const data = await requerimientoService.listar(filtros);
      if (id === peticionActual.current) setDatos(data);
    } catch (err) {
      if (id === peticionActual.current) setError(err.message);
    } finally {
      if (id === peticionActual.current) setLoading(false);
    }
  }, []);

  const enLote = async (operacion) => {
    setMutating(true);
    setError(null);
    try {
      const resultado = await operacion();
      await cargar(ultimosFiltros.current);
      return resultado;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setMutating(false);
    }
  };

  const actualizarEnLote = (ids, cambios) => enLote(() => requerimientoService.actualizarEnLote(ids, cambios));
  const eliminarEnLote = (ids) => enLote(() => requerimientoService.eliminarEnLote(ids));

  // La misma página, con los mismos filtros, sin volver a atenuar la tabla: es
  // la recarga que dispara un cambio llegado en tiempo real.
  const recargar = useCallback(() => cargar(ultimosFiltros.current, { silencioso: true }), [cargar]);

  return { ...datos, loading, mutating, error, cargar, recargar, actualizarEnLote, eliminarEnLote };
}

export default useRequerimientosTablero;
