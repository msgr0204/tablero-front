import { useState, useEffect, useCallback } from 'react';
import { consultarEstado, activar as activarAvisos, desactivar as desactivarAvisos } from '../../../lib/push';

// Estado de los avisos en este dispositivo. Se vuelve a consultar cada vez que
// la app regresa al frente: el permiso se puede cambiar desde los ajustes del
// teléfono mientras tanto.
function useAvisosPush() {
  const [estado, setEstado] = useState('cargando');
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');

  const consultar = useCallback(async () => {
    try {
      const actual = await consultarEstado();
      setEstado(actual);
      setError('');
    } catch (err) {
      setEstado('error');
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    consultar();
    const alVolver = () => {
      if (document.visibilityState === 'visible') consultar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [consultar]);

  const ejecutar = (accion) => async () => {
    setProcesando(true);
    setError('');
    try {
      setEstado(await accion());
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesando(false);
    }
  };

  return {
    estado,
    procesando,
    error,
    activar: ejecutar(activarAvisos),
    desactivar: ejecutar(desactivarAvisos),
    reintentar: consultar,
  };
}

export default useAvisosPush;
