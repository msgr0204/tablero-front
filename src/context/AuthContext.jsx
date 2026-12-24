import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../modules/auth/services/authService';
import { resetBrandingColors } from '../lib/applyBrandingColors';
import { limpiarSesionLocal, cerrarSesion } from '../lib/sesion';
import { desactivarAlSalir } from '../lib/push';

const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
//auth con celular proximamente
  const fetchPerfil = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await authService.getPerfil();
      setUsuario(data.usuario);
      setTenant(data.tenant);
    } catch {
      limpiarSesionLocal();
      setUsuario(null);
      setTenant(null);
      resetBrandingColors();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPerfil();
  }, [fetchPerfil]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    localStorage.setItem('token', data.token);
    setUsuario(data.usuario);
    setTenant(data.tenant);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('token', data.token);
    setUsuario(data.usuario);
    setTenant(data.tenant);
    return data;
  };

  // Salir a propósito también apaga los avisos de esta persona en el
  // dispositivo; que la sesión venza (cerrarSesion desde apiClient) no.
  const logout = async () => {
    await desactivarAlSalir();
    cerrarSesion();
  };

  // Lo que la persona cambia de su propia cuenta (Mi perfil) se refleja ya en
  // el header y los menús, sin esperar a recargar el perfil.
  const actualizarUsuario = useCallback((cambios) => {
    setUsuario((prev) => (prev ? { ...prev, ...cambios } : prev));
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, tenant, loading, login, register, logout, setTenant, actualizarUsuario }}>
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

export { AuthProvider, useAuth };
