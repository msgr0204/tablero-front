import apiClient from '../../../lib/apiClient';
import normalizeDate from '../../../lib/normalizeDate';

function normalize(req) {
  return {
    ...req,
    id: req._id,
    fecha_entrega: normalizeDate(req.fecha_entrega),
    dependencias_abiertas: req.dependencias_abiertas ?? [],
  };
}

function normalizeCategoria(categoria) {
  return { ...categoria, id: categoria._id };
}

function normalizeResumen(req) {
  return { ...req, id: req._id };
}

// Un filtro vacío se omite: en el servidor "no viene" es "no filtrar".
function sinVacios(filtros) {
  return Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor !== '' && valor != null));
}

const requerimientoService = {
  listar: async (filtros) => {
    const { data } = await apiClient.get('/requerimientos', { params: sinVacios(filtros) });
    return { ...data, items: data.items.map(normalize), categorias: data.categorias.map(normalizeCategoria) };
  },

  kanban: async (filtros) => {
    const { data } = await apiClient.get('/requerimientos/kanban', { params: sinVacios(filtros) });
    return {
      columnas: data.columnas.map((c) => ({ ...c, items: c.items.map(normalize) })),
      categorias: data.categorias.map(normalizeCategoria),
    };
  },

  cambiarEstado: async (id, estado) => {
    const { data } = await apiClient.patch(`/modulos/requirements/${id}/estado`, { estado });
    return normalize(data);
  },

  actualizarEnLote: async (ids, cambios) => {
    const { data } = await apiClient.patch('/requerimientos/lote', { ids, cambios });
    return data;
  },

  eliminarEnLote: async (ids) => {
    const { data } = await apiClient.post('/requerimientos/lote/eliminar', { ids });
    return data;
  },

  historial: async (id) => {
    const { data } = await apiClient.get(`/modulos/requirements/${id}/historial`);
    return data.map((entrada) => ({ ...entrada, id: entrada._id }));
  },

  dependencias: async (id) => {
    const { data } = await apiClient.get(`/modulos/requirements/${id}/dependencias`);
    return { dependeDe: data.dependeDe.map(normalizeResumen), bloqueaA: data.bloqueaA.map(normalizeResumen) };
  },

  agregarDependencia: async (id, dependeDeId) => {
    const { data } = await apiClient.post(`/modulos/requirements/${id}/dependencias`, { depende_de: dependeDeId });
    return { dependeDe: data.dependeDe.map(normalizeResumen), bloqueaA: data.bloqueaA.map(normalizeResumen) };
  },

  quitarDependencia: async (id, dependeDeId) => {
    const { data } = await apiClient.delete(`/modulos/requirements/${id}/dependencias/${dependeDeId}`);
    return { dependeDe: data.dependeDe.map(normalizeResumen), bloqueaA: data.bloqueaA.map(normalizeResumen) };
  },
};

export default requerimientoService;
