import pushService from '../services/pushService';
import { esIOS, esAppInstalada } from './pwa';

// Avisos push en este dispositivo. El permiso del navegador es del dispositivo;
// la suscripción en el servidor, de la persona que la activó. Por eso nunca se
// crea una suscripción sin que la persona toque "Activar": solo se mantiene la
// que ya existe.

// `serviceWorker.ready` no se resuelve nunca si el service worker no llegó a
// registrarse (en desarrollo no se registra): se espera un tiempo razonable.
const ESPERA_SERVICE_WORKER_MS = 10 * 1000;
// Salir no puede quedar colgado de la red: si darse de baja tarda, se sale igual.
const ESPERA_AL_SALIR_MS = 2500;

let clavePedida = null;

function clavePublica() {
  clavePedida ??= pushService.clavePublica().catch((error) => {
    clavePedida = null;
    throw error;
  });
  return clavePedida;
}

function soportaPush() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function suscripcionActual() {
  if (!soportaPush()) return null;
  const registro = await navigator.serviceWorker.getRegistration();
  return registro ? registro.pushManager.getSubscription() : null;
}

function registroListo() {
  let espera;
  const limite = new Promise((_, rechazar) => {
    espera = setTimeout(
      () => rechazar(new Error('La app no terminó de prepararse para recibir avisos. Recarga la página e intenta de nuevo.')),
      ESPERA_SERVICE_WORKER_MS,
    );
  });
  return Promise.race([navigator.serviceWorker.ready, limite]).finally(() => clearTimeout(espera));
}

function aBytes(base64Url) {
  const base64 = (base64Url + '='.repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (caracter) => caracter.charCodeAt(0));
}

function mismaClave(suscripcion, bytes) {
  const guardada = suscripcion.options?.applicationServerKey;
  if (!guardada) return true;
  const actual = new Uint8Array(guardada);
  return actual.length === bytes.length && actual.every((byte, i) => byte === bytes[i]);
}

// Si el servidor cambió de llaves, la suscripción vieja ya no recibe nada: se
// reemplaza. Con el permiso ya concedido, suscribirse no pide nada a la persona.
async function suscripcionVigente(registro, clave) {
  const bytes = aBytes(clave);
  const actual = await registro.pushManager.getSubscription();
  if (actual && mismaClave(actual, bytes)) return actual;
  try {
    await actual?.unsubscribe();
    return await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  } catch {
    throw new Error('Este dispositivo no pudo suscribirse a los avisos. Intenta de nuevo en un momento.');
  }
}

function nombreDelDispositivo() {
  const { userAgent } = navigator;
  let equipo = 'Computador';
  if (/iPhone/.test(userAgent)) equipo = 'iPhone';
  else if (esIOS()) equipo = 'iPad';
  else if (/Android/.test(userAgent)) equipo = 'Android';
  return `${equipo} · ${esAppInstalada() ? 'app' : 'navegador'}`;
}

/**
 * En qué punto está este dispositivo:
 *  - requiere-instalar: iPhone/iPad en el navegador; iOS solo permite avisos a
 *    la app agregada a la pantalla de inicio.
 *  - no-soportado: el navegador no tiene push (o iOS anterior a 16.4).
 *  - sin-configurar: el servidor no tiene llaves de push.
 *  - denegado: la persona bloqueó los avisos; solo se desbloquea en ajustes.
 *  - activo / inactivo.
 */
export async function consultarEstado() {
  if (esIOS() && !esAppInstalada()) return 'requiere-instalar';
  if (!soportaPush()) return 'no-soportado';
  if (!(await clavePublica())) return 'sin-configurar';
  if (Notification.permission === 'denied') return 'denegado';
  if (Notification.permission !== 'granted') return 'inactivo';
  return (await suscripcionActual()) ? 'activo' : 'inactivo';
}

export async function activar() {
  // iOS solo muestra la pregunta si se hace como respuesta directa al toque:
  // va antes de cualquier otra espera.
  const permiso = await Notification.requestPermission();
  if (permiso === 'denied') return 'denegado';
  if (permiso !== 'granted') return 'inactivo';
  const clave = await clavePublica();
  if (!clave) return 'sin-configurar';
  const suscripcion = await suscripcionVigente(await registroListo(), clave);
  await pushService.registrar(suscripcion, nombreDelDispositivo());
  return 'activo';
}

// Primero la baja local: deja muerta la dirección de este dispositivo aunque el
// servidor no se entere. Si avisarle falla, borra la suscripción él solo en el
// próximo envío, cuando el servicio de push le responda que ya no existe.
export async function desactivar() {
  const suscripcion = await suscripcionActual();
  if (!suscripcion) return 'inactivo';
  await suscripcion.unsubscribe();
  try {
    await pushService.darDeBaja(suscripcion.endpoint);
  } catch {
    /* ver arriba: la suscripción ya no recibe nada */
  }
  return 'inactivo';
}

// Al cerrar sesión a propósito, el teléfono deja de recibir los avisos de esa
// persona. Cuando la sesión solo vence no se llama: el teléfono sigue siendo
// suyo y sus avisos siguen llegando.
export async function desactivarAlSalir() {
  let espera;
  const limite = new Promise((resolver) => { espera = setTimeout(resolver, ESPERA_AL_SALIR_MS); });
  try {
    await Promise.race([desactivar(), limite]);
  } catch {
    /* salir nunca falla por los avisos */
  } finally {
    clearTimeout(espera);
  }
}

// Al abrir la app con sesión, la suscripción que ya existe se vuelve a
// registrar a nombre de quien entró: cubre que el navegador la haya renovado,
// que entre otra persona en el mismo teléfono o que cambien las llaves.
export async function sincronizar() {
  if (!soportaPush() || Notification.permission !== 'granted') return;
  const registro = await navigator.serviceWorker.getRegistration();
  if (!registro || !(await registro.pushManager.getSubscription())) return;
  const clave = await clavePublica();
  if (!clave) return;
  await pushService.registrar(await suscripcionVigente(registro, clave), nombreDelDispositivo());
}

export async function marcarAvisosVistos() {
  if (!('serviceWorker' in navigator)) return;
  const registro = await navigator.serviceWorker.getRegistration();
  registro?.active?.postMessage({ tipo: 'avisos-vistos' });
}

export function alTocarAviso(navegar) {
  if (!('serviceWorker' in navigator)) return () => {};
  const alRecibir = (evento) => {
    if (evento.data?.tipo === 'navegar' && typeof evento.data.url === 'string') navegar(evento.data.url);
  };
  navigator.serviceWorker.addEventListener('message', alRecibir);
  // Con addEventListener los mensajes esperan hasta que la página termina de
  // cargar; un aviso tocado justo al abrir se entregaría tarde.
  navigator.serviceWorker.startMessages();
  return () => navigator.serviceWorker.removeEventListener('message', alRecibir);
}
