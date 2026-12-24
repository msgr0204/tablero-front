import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { sincronizar, marcarAvisosVistos, alTocarAviso } from '../lib/push';

// Une la app abierta con los avisos push del dispositivo: lleva a la pantalla
// del aviso que se tocó, borra el número del ícono cuando la app está a la
// vista y mantiene la suscripción registrada a nombre de quien tiene la sesión.
function AvisosPush() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const usuarioId = usuario?.id;

  useEffect(() => alTocarAviso((url) => navigate(url)), [navigate]);

  // El número del ícono es solo una señal: si no se puede borrar, no pasa nada.
  useEffect(() => {
    const borrarNumero = () => {
      if (document.visibilityState === 'visible') marcarAvisosVistos().catch(() => {});
    };
    borrarNumero();
    document.addEventListener('visibilitychange', borrarNumero);
    return () => document.removeEventListener('visibilitychange', borrarNumero);
  }, []);

  // Si falla (sin red), se intenta de nuevo la próxima vez que se abra la app.
  useEffect(() => {
    if (usuarioId) sincronizar().catch(() => {});
  }, [usuarioId]);

  return null;
}

export default AvisosPush;
