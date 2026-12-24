import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import AuthLayout from "./modules/auth/components/AuthLayout";
import Login from "./modules/auth/pages/Login";
import Register from "./modules/auth/pages/Register";
import SeleccionarPlantilla from "./modules/auth/pages/SeleccionarPlantilla";
import Tablero from "./modules/tablero/pages/Tablero";
import ModulosCategoria from "./modules/tablero/pages/ModulosCategoria";
import DetalleModulo from "./modules/tablero/pages/DetalleModulo";
import ListaRequerimientos from "./modules/tablero/pages/ListaRequerimientos";
import KanbanRequerimientos from "./modules/tablero/pages/KanbanRequerimientos";
import ConfiguracionEstados from "./modules/tablero/pages/ConfiguracionEstados";
import Equipos from "./modules/tablero/pages/Equipos";
import Auditoria from "./modules/auditoria/pages/Auditoria";
import Dashboard from "./modules/dashboard/pages/Dashboard";
import Metricas from "./modules/metricas/pages/Metricas";
import GestionUsuarios from "./modules/usuarios/pages/GestionUsuarios";
import Perfil from "./modules/perfil/pages/Perfil";
import PrivateRoute from "./components/PrivateRoute";
import AdminRoute from "./components/AdminRoute";
import AmbitoScope from "./components/AmbitoScope";
import AvisosPush from "./components/AvisosPush";
import AvisoSinConexion from "./components/AvisoSinConexion";
import AvisoInstalarApp from "./components/AvisoInstalarApp";
import { AuthProvider } from "./context/AuthContext";
import { BrandingProvider } from "./context/BrandingContext";
import { AmbitoProvider, useAmbito } from "./context/AmbitoContext";
import EventosTableroProvider from "./context/EventosTableroProvider";
import { EstadosPrioridadesProvider } from "./modules/tablero/contexts/EstadosPrioridadesContext";

// El catálogo y las páginas se remontan cuando cambia el ámbito o el tablero
// que se está viendo (key = ambito + owner), para que nunca queden en memoria
// datos del otro tablero al alternar entre el propio y uno compartido.
// El tiempo real va por fuera del catálogo para que este también pueda
// escucharlo, y con la misma key: cambiar de tablero cierra su conexión.
function TableroProviders({ children }) {
    const { ambito, ownerId } = useAmbito();
    const tablero = `${ambito}:${ownerId ?? 'propio'}`;
    return (
        <BrandingProvider>
            <EventosTableroProvider key={tablero}>
                <EstadosPrioridadesProvider key={tablero}>
                    {children}
                </EstadosPrioridadesProvider>
            </EventosTableroProvider>
        </BrandingProvider>
    );
}




// Envuelve una página del tablero fijando el ámbito 'empresa'. Es el flujo de
// siempre: al entrar a rutas de empresa, el contexto vuelve a empresa.
function VistaEmpresa({ children }) {
    return (
        <PrivateRoute>
            <AmbitoScope ambito="empresa">
                <TableroProviders>{children}</TableroProviders>
            </AmbitoScope>
        </PrivateRoute>
    );
}

// Envuelve una página del tablero en ámbito 'personal'. El tablero concreto (el
// propio o uno compartido) lo determina el :ownerId de la URL, que AmbitoScope
// lee. Así "qué tablero veo" vive en la ruta y sobrevive a recargas.
function VistaPersonal({ children }) {
    return (
        <PrivateRoute>
            <AmbitoScope ambito="personal">
                <TableroProviders>{children}</TableroProviders>
            </AmbitoScope>
        </PrivateRoute>
    );
}

function App() {
    return (
        <AuthProvider>
            <AmbitoProvider>
                {/* Future flags de React Router v6: adoptan desde ya el
                    comportamiento que será estándar en v7 (envolver los updates
                    de estado en startTransition y resolver rutas splat de forma
                    relativa), para que la futura migración no cambie nada y sin
                    los warnings en consola. */}
                <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <AvisosPush />
                    <AvisoSinConexion />
                    <AvisoInstalarApp />
                    <Routes>
                        <Route path="/auth" element={<AuthLayout />}>
                            <Route path="login" element={<Login />} />
                            <Route path="register" element={<Register />} />
                        </Route>
                        <Route
                            path="/auth/seleccionar-plantilla"
                            element={<PrivateRoute><SeleccionarPlantilla /></PrivateRoute>}
                        />

                        {/* Tablero de empresa (el de siempre) */}
                        <Route path="/tablero" element={<VistaEmpresa><Tablero /></VistaEmpresa>} />
                        <Route path="/tablero/lista" element={<VistaEmpresa><ListaRequerimientos /></VistaEmpresa>} />
                        <Route path="/tablero/kanban" element={<VistaEmpresa><KanbanRequerimientos /></VistaEmpresa>} />
                        <Route path="/tablero/:categoriaId/modulos" element={<VistaEmpresa><ModulosCategoria /></VistaEmpresa>} />
                        <Route path="/tablero/:categoriaId/modulos/:moduloId" element={<VistaEmpresa><DetalleModulo /></VistaEmpresa>} />
                        <Route path="/tablero/configuracion-estados" element={<VistaEmpresa><ConfiguracionEstados /></VistaEmpresa>} />
                        <Route path="/tablero/dashboard" element={<VistaEmpresa><Dashboard /></VistaEmpresa>} />
                        <Route path="/tablero/metricas" element={<VistaEmpresa><Metricas /></VistaEmpresa>} />
                        <Route path="/tablero/usuarios" element={<VistaEmpresa><AdminRoute><GestionUsuarios /></AdminRoute></VistaEmpresa>} />
                        <Route path="/tablero/perfil" element={<VistaEmpresa><Perfil /></VistaEmpresa>} />

                        {/* Mi tablero (personal) — reusa las mismas páginas en ámbito personal */}
                        <Route path="/tablero-personal" element={<VistaPersonal><Tablero /></VistaPersonal>} />
                        <Route path="/tablero-personal/lista" element={<VistaPersonal><ListaRequerimientos /></VistaPersonal>} />
                        <Route path="/tablero-personal/kanban" element={<VistaPersonal><KanbanRequerimientos /></VistaPersonal>} />
                        <Route path="/tablero-personal/:categoriaId/modulos" element={<VistaPersonal><ModulosCategoria /></VistaPersonal>} />
                        <Route path="/tablero-personal/:categoriaId/modulos/:moduloId" element={<VistaPersonal><DetalleModulo /></VistaPersonal>} />
                        <Route path="/tablero-personal/configuracion-estados" element={<VistaPersonal><ConfiguracionEstados /></VistaPersonal>} />

                        {/* Auditoría: el registro es del tenant, se ve en ámbito empresa */}
                        <Route path="/auditoria" element={<VistaEmpresa><Auditoria /></VistaEmpresa>} />

                        {/* Tableros de equipo: galería de los tableros que me compartieron */}
                        <Route path="/equipos" element={<VistaEmpresa><Equipos /></VistaEmpresa>} />

                        {/* Entrar a un tablero de equipo (owner en la URL) — reusa las mismas páginas en ámbito personal */}
                        <Route path="/equipos/:ownerId" element={<VistaPersonal><Tablero /></VistaPersonal>} />
                        <Route path="/equipos/:ownerId/lista" element={<VistaPersonal><ListaRequerimientos /></VistaPersonal>} />
                        <Route path="/equipos/:ownerId/kanban" element={<VistaPersonal><KanbanRequerimientos /></VistaPersonal>} />
                        <Route path="/equipos/:ownerId/:categoriaId/modulos" element={<VistaPersonal><ModulosCategoria /></VistaPersonal>} />
                        <Route path="/equipos/:ownerId/:categoriaId/modulos/:moduloId" element={<VistaPersonal><DetalleModulo /></VistaPersonal>} />
                        <Route path="/equipos/:ownerId/configuracion-estados" element={<VistaPersonal><ConfiguracionEstados /></VistaPersonal>} />

                        <Route path="*" element={<Navigate to="/auth/login" replace />} />
                    </Routes>
                </Router>
            </AmbitoProvider>
        </AuthProvider>
    );
}

export default App;
