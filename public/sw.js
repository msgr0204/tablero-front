/*
 * Service worker de Tareq instalada como app. Hace tres cosas y nada más:
 *  - Guarda los archivos del build (/assets/*) para que la app abra rápido en
 *    el teléfono. Llevan el hash del contenido en el nombre: uno guardado
 *    nunca queda viejo.
 *  - Si no hay internet al abrir, muestra una pantalla propia en vez del error
 *    del navegador. El index.html no se guarda nunca: una versión vieja pediría
 *    archivos que ya no existen y dejaría la pantalla en blanco.
 *  - Recibe los avisos push y, al tocarlos, lleva a lo que cambió.
 * Lo que no sale de este mismo origen (la API en Railway, el tiempo real) no
 * pasa por aquí: nunca se responde con algo guardado.
 */

const CACHE_ARCHIVOS = 'tareq-archivos-v1';
const CACHE_ESTADO = 'tareq-estado-v1';
const CACHES_VIGENTES = [CACHE_ARCHIVOS, CACHE_ESTADO];
const MAXIMO_ARCHIVOS = 60;
const CLAVE_PENDIENTES = '/__avisos-pendientes';
const RUTA_INICIO = '/tablero';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter((n) => !CACHES_VIGENTES.includes(n)).map((n) => caches.delete(n)));
    // Arrancar el service worker cuesta unos milisegundos en cada apertura: con
    // la precarga, la página se pide en paralelo y no después.
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(abrirPagina(event));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(archivoDelBuild(request));
  }
});

async function abrirPagina(event) {
  try {
    const precargada = await event.preloadResponse;
    if (precargada) return precargada;
    return await fetch(event.request);
  } catch {
    return paginaSinConexion();
  }
}

async function archivoDelBuild(request) {
  const cache = await caches.open(CACHE_ARCHIVOS);
  const guardado = await cache.match(request);
  if (guardado) return guardado;
  const respuesta = await fetch(request);
  if (respuesta.ok && respuesta.type === 'basic') {
    await cache.put(request, respuesta.clone());
    await recortar(cache);
  }
  return respuesta;
}

// Cada despliegue trae archivos con nombres nuevos y los viejos no se vuelven
// a pedir: se descartan los más antiguos para que el caché no crezca sin fin.
async function recortar(cache) {
  const claves = await cache.keys();
  const sobrantes = claves.slice(0, Math.max(0, claves.length - MAXIMO_ARCHIVOS));
  await Promise.all(sobrantes.map((clave) => cache.delete(clave)));
}

function paginaSinConexion() {
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#080d17">
<title>Tareq · Sin conexión</title>
<style>
  html, body { margin: 0; height: 100%; background: #080d17; color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  main { min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px; box-sizing: border-box; text-align: center; }
  h1 { font-size: 20px; margin: 0; }
  p { font-size: 15px; line-height: 1.5; margin: 0; max-width: 320px; color: #94a3b8; }
  button { margin-top: 12px; font: inherit; font-weight: 600; font-size: 15px; padding: 12px 24px; border: 0; border-radius: 10px; background: #e2e8f0; color: #080d17; }
</style>
</head>
<body>
<main>
  <h1>Sin conexión</h1>
  <p>Tareq necesita internet para mostrar tus tableros. Revisa tu conexión y vuelve a intentarlo.</p>
  <button type="button" onclick="location.reload()">Reintentar</button>
</main>
<script>window.addEventListener('online', function () { location.reload(); });</script>
</body>
</html>`;
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// iOS retira el permiso de push a la app que recibe un aviso y no lo muestra,
// así que todo push termina en una notificación visible, aunque llegue roto.
self.addEventListener('push', (event) => {
  const aviso = leerAviso(event);
  event.waitUntil(Promise.all([
    self.registration.showNotification(aviso.titulo, {
      body: aviso.cuerpo,
      icon: '/icons/icon-192.png',
      tag: aviso.etiqueta,
      renotify: Boolean(aviso.etiqueta),
      data: { url: aviso.url },
    }),
    sumarPendiente(),
  ]));
});

function leerAviso(event) {
  let datos = {};
  try {
    datos = event.data?.json() ?? {};
  } catch {
    datos = {};
  }
  return {
    titulo: typeof datos.titulo === 'string' && datos.titulo ? datos.titulo : 'Tareq',
    cuerpo: typeof datos.cuerpo === 'string' ? datos.cuerpo : 'Hay novedades en lo tuyo.',
    url: rutaSegura(datos.url),
    etiqueta: typeof datos.etiqueta === 'string' && datos.etiqueta ? datos.etiqueta : undefined,
  };
}

// Un aviso solo puede llevar a una pantalla de la propia app.
function rutaSegura(url) {
  if (typeof url !== 'string') return RUTA_INICIO;
  try {
    const destino = new URL(url, self.location.origin);
    return destino.origin === self.location.origin ? destino.pathname + destino.search : RUTA_INICIO;
  } catch {
    return RUTA_INICIO;
  }
}

// Con la app abierta se navega dentro de ella (sin recargar ni perder lo que
// estaba en pantalla); si estaba cerrada, se abre directo en el destino.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ruta = rutaSegura(event.notification.data?.url);
  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const ventana of ventanas) {
      try {
        const enfocada = await ventana.focus();
        enfocada.postMessage({ tipo: 'navegar', url: ruta });
        return;
      } catch {
        /* esa ventana no se dejó enfocar: se prueba con la siguiente */
      }
    }
    await self.clients.openWindow(ruta);
  })());
});

// El navegador puede renovar la suscripción por su cuenta. Aquí no hay sesión
// para avisarle al servidor: se crea la nueva y la app la registra al abrir.
self.addEventListener('pushsubscriptionchange', (event) => {
  if (event.newSubscription) return;
  const clave = event.oldSubscription?.options?.applicationServerKey;
  if (!clave) return;
  event.waitUntil(self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave }));
});

self.addEventListener('message', (event) => {
  if (event.data?.tipo === 'avisos-vistos') event.waitUntil(limpiarPendientes());
});

// El número sobre el ícono son los avisos que llegaron desde la última vez que
// se abrió la app. El service worker no tiene localStorage: la cuenta se guarda
// en su propio caché.
async function sumarPendiente() {
  const cache = await caches.open(CACHE_ESTADO);
  const guardado = await cache.match(CLAVE_PENDIENTES);
  const pendientes = (guardado ? Number(await guardado.text()) || 0 : 0) + 1;
  await cache.put(CLAVE_PENDIENTES, new Response(String(pendientes)));
  await ponerInsignia(pendientes);
}

async function limpiarPendientes() {
  const cache = await caches.open(CACHE_ESTADO);
  await cache.delete(CLAVE_PENDIENTES);
  await ponerInsignia(0);
}

async function ponerInsignia(cantidad) {
  if (!self.navigator.setAppBadge) return;
  try {
    if (cantidad > 0) await self.navigator.setAppBadge(cantidad);
    else await self.navigator.clearAppBadge();
  } catch {
    /* sin permiso de insignia: el aviso ya se mostró igual */
  }
}
