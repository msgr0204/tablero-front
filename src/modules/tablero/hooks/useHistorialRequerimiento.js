import { useState, useCallback } from 'react';
import requerimientoService from '../services/requerimientoService';

function useHistorialRequerimiento(requerimientoId) {
  const [entradas, setEntradas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    if (!requerimientoId) return;
    setLoading(true);
    setError(null);
    try {
      setEntradas(await requerimientoService.historial(requerimientoId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [requerimientoId]);

  return { entradas, loading, error, cargar };
}

export default useHistorialRequerimiento;
