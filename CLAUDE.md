# Tablero de Requerimientos — Frontend

React + Vite + Tailwind. Multi-tenant con branding dinámico por tenant (colores + logo). Dominio: Categoria → Modulo → Requerimiento, con Estado/Prioridad como catálogos editables y Notificacion como log de eventos.

## Disciplina de código (no negociable, lo que nos ha funcionado)

- Código profesional, 0 parches, full limpio, 100% escalable.
- Cero comentarios de QUÉ. Solo PORQUÉ cuando hay una decisión no obvia — ejemplo real en `components/Select.jsx`: el comentario explica por qué se usa Headless UI Listbox en vez de `<select>` nativo (el navegador ignora el `font-size` en `em` del select nativo) y por qué `Listbox.Options` usa `anchor` (escapar del `overflow-hidden` del contenedor padre vía Floating UI).
- Nunca abstraer antes de tener 2-3 casos reales que lo pidan.
- Todo en `em`, nunca `px` — así escala con el font-size base, consistente en toda la app.
- Textos de UI y nombres de variables/funciones en español.

## El patrón exacto, capa por capa (replicar literal para cualquier dominio nuevo)

Siempre: `src/modules/<dominio>/services/` → `hooks/` → `components/` → `pages/`.

**Service** (`modules/tablero/services/categoryService.js`) — solo llama a `apiClient`, normaliza la respuesta:
```js
function normalize(categoria) {
  return { ...categoria, id: categoria._id, fecha_entrega: normalizeDate(categoria.fecha_entrega) };
}
const categoryService = {
  update: async (id, payload) => {
    const { data } = await apiClient.patch(`/categorias/${id}`, payload);
    return normalize(data);
  },
};
```
Cada service tiene su propia función `normalize()` — siempre agrega `id: doc._id` (Mongoose no expone `id` en objetos planos serializados por JSON), y normaliza cualquier campo de fecha con `lib/normalizeDate.js`.

**Hook** (`modules/tablero/hooks/useCategories.js`) — dueño del estado en memoria de ese dominio, patrón fijo en cada mutación:
```js
const updateCategory = async (id, payload) => {
  setMutating(true); setError(null);
  try {
    const updated = await categoryService.update(id, payload);
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
    return updated;
  } catch (err) {
    setError(err.message); throw err;
  } finally {
    setMutating(false);
  }
};
```
`loading` (fetch inicial) y `mutating` (create/update/remove) son estados separados siempre. El hook relanza el error (`throw err`) después de guardarlo en `error` — el componente que llama decide si necesita reaccionar al catch.

**Component/Page**: consumen el hook, nunca llaman al service directo. Si un dominio tiene estado que necesita compartirse entre páginas (no solo dentro de una página), ese estado vive en un **Context** (`modules/tablero/contexts/EstadosPrioridadesContext.jsx`), no en un hook que cada página instancia por separado.

## Una sola fuente de verdad por dominio — el bug real que ya nos pasó

`ConfiguracionEstados.jsx` tenía su propio hook (`useEstadosPrioridadesConfig`, ya eliminado) con su copia local de `estados`/`prioridades`, separada del `EstadosPrioridadesContext` que usa el resto del tablero (`CategoryCard`, `Tablero`, los filtros). Resultado: renombrar un estado ahí nunca se reflejaba en el resto de la app sin recargar la página completa — dos copias de la misma data en memoria, desincronizadas. Fix: las funciones de mutación (`createEstado`, `updateEstado`, etc.) viven directamente en el Context; `ConfiguracionEstados.jsx` consume `useEstadosPrioridades()`, el mismo hook que usa todo lo demás.

Antes de crear un hook nuevo para un dominio que ya tiene Context: ¿esto debería vivir ahí para que se sincronice con el resto de la app, o es genuinamente local a una sola página?

## Identificadores en Select/FilterDropdown: SIEMPRE mapear a `{value: item.id, label}`

Bug real ya corregido: varios componentes (`StatusFields.jsx`, `CategoryForm.jsx`, `ModuleForm.jsx`, `CategoryCard.jsx`, `Tablero.jsx`, `ModulosCategoria.jsx`, `DetalleModulo.jsx`) pasaban el array crudo del catálogo directo como `options`:
```js
// MAL — Select usa item.value (el slug interno), no el id real
options={[{ value: '', label: 'Sin estado' }, ...estados]}

// BIEN — mapear explícito
options={[{ value: '', label: 'Sin estado' }, ...estados.map((e) => ({ value: e.id, label: e.label }))]}
```
`components/Select.jsx` y `components/FilterDropdown.jsx` SIEMPRE comparan/seleccionan por el campo `value` de cada opción — si ese `value` no es el `id` real del item, el filtro/selección queda roto silenciosamente (sin error, simplemente no encuentra match).

## Comparar valores que pueden venir de Mongo (ObjectId serializado)

Cuando un campo del backend es un `ref` (ObjectId), llega al frontend ya serializado como string por JSON — comparar con `===` contra otro string normalizado funciona bien (a diferencia del backend, donde comparar dos `ObjectId` de Mongoose con `===` es un bug). El patrón real en `CategoryCard.jsx` para detectar cambios sin guardar:
```js
const isDirty =
  nombre.trim() !== category.nombre ||
  (estado || null) !== (category.estado ?? null) ||
  ((estado && esEstadoFinal(estado)) ? null : (prioridad || null)) !== (category.prioridad ?? null);
```
Siempre normalizar `''`/`undefined` a `null` antes de comparar contra lo que vino del backend (que usa `null`, nunca `''`, para "sin valor").

## Edición inline con confirmación de descarte (patrón replicado en CategoryCard, RequirementItem, EstadoPrioridadItem, DetalleModulo)

- `isDirty` se calcula comparando cada campo editable contra el valor original — nunca se asume "hay cambios" solo porque el usuario entró a modo edición.
- Botón guardar (check): si `!isDirty`, solo cierra el modo edición, NUNCA llama al backend ni dispara notificación.
- Botón cancelar (X): si `isDirty`, abre `components/ConfirmDiscardModal.jsx` antes de descartar; si no hay cambios, cierra directo.
- Si guardar falla, la edición queda abierta con lo escrito (`catch` vacío en el componente) y el motivo lo muestra la página con el `error` del hook (`<ErrorAviso>` de `FormKit`).

## Errores visibles y sesión

- `lib/apiClient.js` reemplaza `err.message` por el mensaje del backend (ya en español), así que en hooks y componentes `err.message` sirve tal cual en pantalla.
- Toda acción sin formulario propio (completar, editar en la fila, entregar, reordenar, eliminar) deja su error en el hook, y `Tablero`, `ModulosCategoria` y `DetalleModulo` lo muestran con `<ErrorAviso>{error}</ErrorAviso>`. Quien llama a una mutación que relanza y no reacciona al fallo la cierra con `.catch(() => {})` y un comentario: nunca deja una promesa rechazada sin manejar.
- Sesión: `lib/sesion.js#cerrarSesion` borra lo que el navegador guarda de la persona (`token`, `ambito`, `owner_id`, `draft_*`, `filtro_*`) y recarga en `/auth/login`, así no sobrevive nada en memoria del usuario anterior. Lo usan `AuthContext#logout` y el interceptor de `apiClient` ante un 401 de una petición con token (sesión vencida o cuenta desactivada).

## Branding dinámico por tenant

- `context/BrandingContext.jsx` aplica las 16 variables CSS (`--color-primero`, etc.) sobre `:root` vía `lib/applyBrandingColors.js`, sincronizado con `tenant` de `AuthContext`.
- La paleta fija en `index.css` es la de Quantum — es la identidad de la pantalla pública de login/registro, nunca debe cambiar por la plantilla elegida por un tenant.
- Las variables CSS de la marca quedan inline en el DOM y nada las revierte solo. Cerrar sesión recarga la página (`lib/sesion.js`), lo que las descarta; el único camino sin recarga, el catch de `fetchPerfil` al arrancar con un token inválido, llama `resetBrandingColors()`. Si no, el login quedaría pintado con los colores del último tenant.
- `components/Modal.jsx` se monta vía `createPortal` a `document.body`, nunca inline — si se renderiza dentro de un ancestro con `transform` (Framer Motion, headers `sticky`), el `position: fixed` del overlay se ancla a ese ancestro en vez del viewport completo, rompiendo el centrado.

## Ámbito: tablero de empresa vs "Mi tablero" (personal)

Dentro del mismo tenant/sesión, el usuario alterna entre el tablero de la **empresa** y su tablero **personal**. El login no cambia (siempre entra al tenant empresa); el ámbito es contexto de navegación.

- `context/AmbitoContext.jsx` guarda el ámbito activo (`empresa`/`personal`) y lo persiste en `localStorage` bajo la clave `ambito`. `lib/apiClient.js` lee esa clave y manda el header `X-Ambito` en cada request — así el backend filtra por ámbito sin cambiar ninguna URL.
- Las páginas del tablero (`Tablero`, `ModulosCategoria`, `DetalleModulo`, `ConfiguracionEstados`) se **reusan** para ambos ámbitos; no hay páginas duplicadas. Las rutas de empresa son `/tablero/*` y las personales `/tablero-personal/*` (ver `App.jsx`). `components/AmbitoScope.jsx` fija el ámbito al entrar a la ruta (y en personal llama a `tableroPersonalService.inicializar()` para clonar catálogos la primera vez) antes de renderizar las páginas.
- El `EstadosPrioridadesProvider` se monta con `key={ambito}` en `App.jsx`: al cambiar de ámbito se remonta y recarga los catálogos, para que nunca queden en memoria los del otro tablero.
- Navegación interna: usar `hooks/useTableroBase.js` (devuelve `/tablero` o `/tablero-personal` según ámbito) para construir cualquier `navigate`/link entre páginas del tablero — nunca hardcodear `/tablero/...`, o saltarías de un tablero al otro.
- Persistencia de filtros/orden (`useSearchSort`): la `persistKey` incluye el ámbito (ej. `categorias` vs `categorias_personal`) para que el orden del tablero personal no pise el de empresa.
- Dashboard, métricas, historial y notificaciones son SOLO de empresa por ahora (roadmaps aparte); el tablero personal no los muestra ni los genera.

### Compartir el tablero personal (equipo/colaboradores)

El dueño comparte su tablero personal con usuarios del tenant (botón "Equipo" → `EquipoModal`, acceso directo sin invitación). Un colaborador entra al tablero de otro y `apiClient` manda `X-Owner-Id` (guardado como `owner_id` en localStorage, orquestado por `AmbitoContext`: `ownerId` null = mi tablero). La navegación entre tableros vive en el `Sidebar` ("Mi tablero", "Tableros de equipo") y en `/equipos`, cuyas rutas `/equipos/:ownerId/*` fijan el tablero ajeno desde la URL (`AmbitoScope`). Al cambiar `ownerId`, el `key` del `EstadosPrioridadesProvider` (en `App.jsx`, `${ambito}:${owner}`) remonta y refetchea todo — nunca queda en memoria data del tablero anterior.

Permisos en UI: `hooks/usePermisosTablero.js` es el espejo de la matriz del backend (que es la autoridad) — `puedeModificarItem(item)` (el creador edita/borra; en empresa también un admin), `puedeCrearHijo` (crear dentro de lo ajeno), `puedeCerrar`/`puedeEntregarItem(item)` (en un tablero personal cualquiera con acceso completa y entrega), `puedeReabrir`, `puedeReordenar` (sin él no se muestra el asa de arrastre) y `puedeGestionarCatalogo`/`puedeGestionarEquipo` (solo el dueño en personal). Se usa para ocultar/deshabilitar controles; el backend igual rechaza lo que no corresponda.

Entregar/reabrir una categoría o un módulo sin ser su autor va por `components/EntregaMenu.jsx` (menú con el estado destino → `PATCH /:id/estado`), no por el formulario de edición, que sigue siendo solo del autor.

## Vistas del tablero: Categorías, Lista y Kanban

- Son pestañas (`components/VistasTablero.jsx`) dentro de CADA tablero (`/tablero`, `/tablero-personal` y `/equipos/:ownerId`, más `/lista` y `/kanban`), no entradas del Sidebar: cambian cómo se ve el tablero actual, no a qué tablero se va. `TituloTablero` da el mismo encabezado a las tres.
- `ListaRequerimientos` y `KanbanRequerimientos` piden al servidor los requerimientos del tablero entero (`requerimientoService.listar`/`kanban`), que ya filtra por visibilidad y devuelve las categorías para el filtro. Los filtros se recuerdan por tablero con `useDraft` (clave con `useTableroBase()`), porque una categoría de un tablero no existe en otro. `FiltrosRequerimientos` es la barra compartida; sus constantes viven en `lib/filtrosRequerimientos.js`, no en el `.jsx`, para no romper el fast refresh.
- **Lote (Lista):** una acción a la vez sobre lo seleccionado de la página visible; cambiar filtro, orden o página suelta la selección. El servidor valida cada ítem con su permiso y devuelve `fallidos` con su motivo, que la página muestra.
- **Kanban:** soltar una tarjeta (solo desde su asa, para no robarle el scroll al dedo) llama a `PATCH /modulos/requirements/:id/estado`. Antes de llamar se revisa la misma regla del servidor (`motivoParaNoMover`). El movimiento es optimista con vuelta atrás si falla. "Mover a" es la alternativa con teclado o dedo, con los destinos no permitidos deshabilitados y su motivo.
- Abrir un requerimiento desde Lista o Kanban navega a su módulo con `state: { requerimientoId }` (estado de navegación, no query param), y `DetalleModulo` lo deja abierto en su panel.
- **Código y dependencias:** `CodigoRequerimiento` y `lib/codigoRequerimiento.js#formatearCodigo` escriben `REQ-041` igual en todas partes. Las dependencias se ven y se cambian en el panel de detalle (`DependenciasPanel`). Completar algo con `dependencias_abiertas` se pregunta antes, por cualquier puerta (check, edición en la fila, Kanban, lote), con `hooks/useConfirmacion.js` (promesa: `if (!(await confirmar({...}))) return;`) y `components/ConfirmacionModal.jsx`.
- Vencido es `lib/vencimiento.js#estaVencido`, que compara el día `'YYYY-MM-DD'` contra el día de hoy del navegador, nunca contra un instante. Lo completado no vence.
- `useModuleDetail#fetchModule({ silencioso: true })` refresca sin pasar por `loading`, que cambia toda la página al esqueleto. Úsalo para refrescos tras una acción (marcar visto, cambiar dependencias).

## Ficha del requerimiento

- `components/FichaRequerimiento.jsx` reúne todo lo de un requerimiento en pestañas:
  - **Resumen:** datos, trazabilidad (creado, completado, reaperturas, último cambio, leídos del propio documento) y observaciones, con su campo para agregar.
  - **Dependencias.**
  - **Adjuntos.**
  - **Historial:** `GET /modulos/requirements/:id/historial`, mostrado con `EntradaAuditoria` de auditoría.
- Editar los datos sigue siendo en la fila (y del autor): la ficha muestra y reúne.
- Vive en `DetalleModulo`. En escritorio va en el panel derecho; en el teléfono (`useMediaQuery('(min-width: 1024px)')`) abre como hoja con `Modal`, porque el panel quedaría debajo de toda la lista. Lista y Kanban llegan a ella navegando al módulo con `state: { requerimientoId }`.

## Tiempo real

- `context/EventosTableroProvider.jsx` abre la conexión del tablero actual. Va en `TableroProviders` (App.jsx) con la misma key que el catálogo, así cambiar de tablero la cierra. La reconexión vive en `lib/conexionEventos.js`, fuera de React para poder probarla:
  - pide un ticket nuevo en cada conexión, porque el de la URL vence;
  - espera cada vez más entre reintentos (hasta 30 s);
  - se renueva cuando el servidor manda `renovar`;
  - reconecta al volver a la pestaña;
  - al reconectar avisa `resincronizar`.
- Para escuchar, `hooks/useEventosTablero(alCambiar, afecta)`: agrupa las ráfagas (un lote de cien llega como cien avisos) y llama a `alCambiar` cuando `afecta(evento)` lo dice, y siempre tras `resincronizar`. El evento trae solo ids (`entidad`, `entidad_id`, `categoria_id`, `modulo_id`): se vuelve a pedir lo propio por los services de siempre.
- La recarga que dispara un evento es SIEMPRE silenciosa: `fetchX({ silencioso: true })` o `recargar()`. No pasa por `loading` (no vuelve al esqueleto ni atenúa) ni borra el `error` que la persona puede estar leyendo.
- Quién escucha qué:
  - **Tablero:** categorías, módulos y requerimientos (`lib/eventos.js#cambiaElContenido`).
  - **ModulosCategoria:** lo de su categoría o sus módulos.
  - **DetalleModulo:** lo de su módulo o su categoría; si ya no existe, vuelve atrás.
  - **Lista y Kanban:** el contenido del tablero.
  - **EstadosPrioridadesContext:** el catálogo.
  - **NotificationBell:** todo, solo en empresa.
- Llegan también los cambios propios: así otra pestaña de la misma persona se mantiene al día, y la recarga silenciosa solo confirma lo que ya se ve.

## Mi perfil

`modules/perfil/pages/Perfil.jsx` + `hooks/useMiPerfil.js`: cada persona cambia su nombre y su contraseña; lo demás de la cuenta lo gestiona un admin en Gestión de usuarios. Tras guardar el nombre, `AuthContext#actualizarUsuario` lo refleja en el header sin recargar el perfil.

## Cómo trabajamos en este proyecto

- El usuario prueba todo manualmente en su navegador — nunca correr `npm run dev` salvo que lo pida explícitamente.
- Para decisiones de UX/diseño con trade-offs reales (qué resaltar, qué ocultar, dónde vive un dato, qué pasa si la entidad referenciada ya no existe) preguntar con opciones concretas ANTES de construir, no asumir.
- Cuando se reporta un bug visual, leer el componente real involucrado antes de proponer un fix — no adivinar la causa por la descripción.
- Cuando una tarea toca más de ~5 archivos en cascada, usar TodoWrite para trackearla.
- Al terminar: resumen corto de qué cambió y por qué, no narración de cada paso intermedio.
