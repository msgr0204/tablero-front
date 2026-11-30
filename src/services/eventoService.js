import apiClient from '../lib/apiClient';

const eventoService = {
  // El ticket se pide por apiClient, que manda la sesión y el tablero activo
  // (X-Ambito / X-Owner-Id): el servidor lo emite solo para ese tablero.
  pedirTicket: async () => {
    const { data } = await apiClient.post('/eventos/ticket');
    return data.ticket;
  },

  urlDelFlujo: (ticket) => `${apiClient.defaults.baseURL}/eventos?ticket=${encodeURIComponent(ticket)}`,
};

export default eventoService;
