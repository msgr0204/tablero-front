import { useState } from 'react';
import authService from '../../auth/services/authService';
import { useAuth } from '../../../context/AuthContext';

// Lo que cada persona cambia de su propia cuenta. Cada formulario muestra su
// propio error, así que aquí solo se relanza.
function useMiPerfil() {
  const { actualizarUsuario } = useAuth();
  const [guardandoNombre, setGuardandoNombre] = useState(false);
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false);

  const guardarNombre = async (nombre) => {
    setGuardandoNombre(true);
    try {
      const usuario = await authService.actualizarPerfil({ nombre });
      actualizarUsuario(usuario);
      return usuario;
    } finally {
      setGuardandoNombre(false);
    }
  };

  const cambiarContrasena = async (actual, nueva) => {
    setCambiandoContrasena(true);
    try {
      return await authService.cambiarContrasena({ actual, nueva });
    } finally {
      setCambiandoContrasena(false);
    }
  };

  return { guardarNombre, guardandoNombre, cambiarContrasena, cambiandoContrasena };
}

export default useMiPerfil;
