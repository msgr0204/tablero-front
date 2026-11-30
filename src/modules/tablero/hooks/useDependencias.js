import { useState, useCallback } from 'react';
import requerimientoService from '../services/requerimientoService';

const VACIAS = { dependeDe: [], bloqueaA: [] };

function useDependencias(requerimientoId) {
  const [dependencias, setDependencias] = useState(VACIAS);
  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    if (!requerimientoId) return;
    setLoading(true);
    setError(null);
    try {
      setDependencias(await requerimientoService.dependencias(requerimientoId));
    } catch (err) {
      setError(err.message);
      setDependencias(VACIAS);
    } finally {
      setLoading(false);
    }
  }, [requerimientoId]);

  const mutar = async (operacion) => {
    setMutating(true);
    setError(null);
    try {
      const actualizadas = await operacion();
      setDependencias(actualizadas);
      return actualizadas;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setMutating(false);
    }
  };

  const agregar = (dependeDeId) => mutar(() => requerimientoService.agregarDependencia(requerimientoId, dependeDeId));
  const quitar = (dependeDeId) => mutar(() => requerimientoService.quitarDependencia(requerimientoId, dependeDeId));

  // Candidatos para "depende de": cualquier requerimiento visible del tablero,
  // abierto o cerrado, por texto o por código.
  const buscarCandidatos = useCallback(async (texto) => {
    const { items } = await requerimientoService.listar({ texto, mostrar: 'todos', porPagina: 8 });
    return items;
  }, []);

  return { ...dependencias, loading, mutating, error, cargar, agregar, quitar, buscarCandidatos };
}

export default useDependencias;
