import axios from 'axios';
import { cerrarSesion } from './sesion';

// En el teléfono la red se cae sin avisar (ascensor, túnel, wifi que se pierde)
// y una petición sin límite deja el botón en "Guardando..." para siempre.
const ESPERA_MAXIMA_MS = 20 * 1000;
const ERRORES_DE_ESPERA = ['ECONNABORTED', 'ETIMEDOUT'];
// Subir un archivo desde datos móviles tarda más que cualquier otra petición.
export const ESPERA_SUBIDA_MS = 60 * 1000;

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:2406/api',
  timeout: ESPERA_MAXIMA_MS,
});

// El ámbito activo (empresa/personal) viaja en cada request como header. Se lee
// de localStorage para que el interceptor —que vive fuera de React— siempre use
// el contexto vigente sin depender del árbol de componentes. Default: empresa.
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const ambito = localStorage.getItem('ambito') === 'personal' ? 'personal' : 'empresa';
  config.headers['X-Ambito'] = ambito;
  // En ámbito personal, si estoy viendo el tablero de otro usuario (me lo
  // compartió), su id viaja como X-Owner-Id; el backend valida el acceso.
  if (ambito === 'personal') {
    const ownerId = localStorage.getItem('owner_id');
    if (ownerId) config.headers['X-Owner-Id'] = ownerId;
  }
  return config;
});

// Para toda respuesta con error:
//  - El mensaje del backend (ya en español, listo para mostrar) reemplaza al
//    genérico de axios ("Request failed with status code 403"), así cualquier
//    `err.message` sirve tal cual en pantalla.
//  - Un 401 de una petición que llevaba token es una sesión que ya no vale
//    (venció o la cuenta se desactivó): se cierra, en vez de dejar pantallas
//    vacías hasta recargar. Sin token, el 401 es el del login: credenciales
//    incorrectas, y ese error lo muestra el propio formulario.
//  - Sin respuesta no hay mensaje del backend: se explica qué pasó en vez del
//    "Network Error" de axios. Una petición cancelada a propósito se deja tal
//    cual, porque quien la canceló la reconoce por su código.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const mensaje = error.response?.data?.message;
    if (mensaje) error.message = mensaje;
    if (!error.response && !axios.isCancel(error)) {
      error.message = ERRORES_DE_ESPERA.includes(error.code)
        ? 'El servidor tardó demasiado en responder. Intenta de nuevo.'
        : 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';
    }
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      cerrarSesion();
    }
    return Promise.reject(error);
  },
);

export default apiClient;
