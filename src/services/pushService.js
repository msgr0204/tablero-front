import apiClient from '../lib/apiClient';

const pushService = {
  clavePublica: async () => {
    const { data } = await apiClient.get('/push/clave');
    return data.clavePublica;
  },

  registrar: async (suscripcion, dispositivo) => {
    const { endpoint, keys } = suscripcion.toJSON();
    await apiClient.post('/push/suscripciones', { endpoint, keys, dispositivo });
  },

  darDeBaja: async (endpoint) => {
    await apiClient.post('/push/suscripciones/baja', { endpoint });
  },
};

export default pushService;
