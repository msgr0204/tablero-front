// Tareq instalada en la pantalla de inicio del teléfono. Este módulo se importa
// en main.jsx antes de montar React: Android avisa que la app se puede instalar
// una sola vez y muy temprano (`beforeinstallprompt`), y si nadie escucha en
// ese momento, el aviso se pierde hasta la próxima visita.

let solicitudInstalacion = null;
const interesados = new Set();

const avisarInteresados = () => interesados.forEach((alCambiar) => alCambiar());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    solicitudInstalacion = evento;
    avisarInteresados();
  });
  window.addEventListener('appinstalled', () => {
    solicitudInstalacion = null;
    avisarInteresados();
  });
}

// Solo en producción: en desarrollo, un service worker guardaría archivos de
// Vite que cambian a cada guardado. `updateViaCache: 'none'` hace que cada
// despliegue llegue a quien ya tiene la app instalada.
export function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.error('No se pudo registrar el service worker', error);
    });
  });
}

export function esIOS() {
  const { userAgent, maxTouchPoints } = navigator;
  // El iPad se presenta como un Mac de escritorio; lo delata la pantalla táctil.
  return /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1);
}

export function esAppInstalada() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

export function puedeInstalarseDirecto() {
  return solicitudInstalacion !== null;
}

export async function instalar() {
  const solicitud = solicitudInstalacion;
  if (!solicitud) return false;
  solicitudInstalacion = null;
  avisarInteresados();
  await solicitud.prompt();
  const { outcome } = await solicitud.userChoice;
  return outcome === 'accepted';
}

export function alCambiarInstalacion(alCambiar) {
  interesados.add(alCambiar);
  return () => interesados.delete(alCambiar);
}
