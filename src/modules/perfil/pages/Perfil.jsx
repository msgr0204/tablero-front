import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft, faBuilding, faEnvelope, faUserShield, faPhone, faLocationDot, faIdCard, faUserPen, faKey, faCircleCheck,
} from '@fortawesome/free-solid-svg-icons';
import AppHeader from '../../../components/AppHeader';
import { Campo, Seccion, ErrorAviso, inputClass } from '../../../components/FormKit';
import { useAuth } from '../../../context/AuthContext';
import { useBranding } from '../../../context/BrandingContext';
import useMiPerfil from '../hooks/useMiPerfil';

const LARGO_MINIMO_CONTRASENA = 6;

const ROL_LABEL = { admin: 'Administrador', miembro: 'Miembro' };

function obtenerIniciales(nombre) {
  if (!nombre) return 'US';
  const partes = nombre.trim().split(/\s+/);
  const iniciales = partes.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '');
  return iniciales.join('') || 'US';
}

function Perfil() {
  const navigate = useNavigate();
  const { usuario, tenant } = useAuth();
  const { branding } = useBranding();
  const { guardarNombre, guardandoNombre, cambiarContrasena, cambiandoContrasena } = useMiPerfil();

  return (
    <div className="min-h-dvh bg-primero">
      <AppHeader logoUrl={branding?.logoUrl} nombreMarca={branding?.nombreMarca}>
        <button
          type="button"
          onClick={() => navigate('/tablero')}
          className="flex items-center gap-[0.5em] text-cuarto/60 hover:text-cuarto text-[0.85em] font-roboto transition-colors"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span className="hidden sm:inline">Volver al tablero</span>
        </button>
      </AppHeader>

      <main className="max-w-[36em] mx-auto p-[1.25em] sm:p-[2em]">
        <div className="flex flex-col items-center text-center p-[2em] rounded-[1em] bg-primero-fuerte border border-cuarto/10">
          <div className="w-[4.5em] h-[4.5em] rounded-full bg-segundo/20 border-2 border-segundo/40 flex items-center justify-center mb-[1em]">
            <span className="text-[1.5em] font-bold font-poppins text-segundo">{obtenerIniciales(usuario?.nombre)}</span>
          </div>

          <h1 className="text-[1.3em] font-bold font-poppins text-cuarto">{usuario?.nombre}</h1>
          {usuario?.cargo && (
            <p className="text-[0.85em] text-segundo/80 font-poppins font-medium mt-[0.25em]">{usuario.cargo}</p>
          )}

          <div className="flex flex-col gap-[0.6em] mt-[1.25em] w-full text-left">
            <DatoFila icon={faEnvelope} label="Correo" valor={usuario?.email} />
            <DatoFila icon={faBuilding} label="Empresa" valor={tenant?.nombre} />
            <DatoFila icon={faUserShield} label="Rol" valor={ROL_LABEL[usuario?.rol] ?? usuario?.rol} />
            <DatoFila icon={faPhone} label="Teléfono" valor={usuario?.telefono} />
            <DatoFila icon={faLocationDot} label="Ubicación" valor={usuario?.ubicacion} />
            <DatoFila icon={faIdCard} label="Documento" valor={usuario?.documento} />
          </div>
        </div>

        <div className="flex flex-col gap-[1.75em] mt-[1.5em] p-[1.5em] rounded-[1em] bg-primero-fuerte border border-cuarto/10">
          <Seccion icon={faUserPen} titulo="Tu nombre">
            <FormularioNombre nombreActual={usuario?.nombre ?? ''} onGuardar={guardarNombre} guardando={guardandoNombre} />
          </Seccion>
          <Seccion icon={faKey} titulo="Contraseña">
            <FormularioContrasena onCambiar={cambiarContrasena} cambiando={cambiandoContrasena} />
          </Seccion>
          <p className="text-[0.72em] text-cuarto/35 font-roboto">
            El rol, el cargo y el estado de tu cuenta los gestiona un administrador desde Gestión de usuarios.
          </p>
        </div>
      </main>
    </div>
  );
}

const botonPrincipal = 'self-start flex items-center gap-[0.4em] px-[1.1em] h-[2.5em] rounded-[0.55em] text-[0.8em] font-semibold font-poppins bg-segundo text-primero-oscuro hover:bg-segundo-claro transition-colors disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50';

function Hecho({ children }) {
  return (
    <p role="status" className="flex items-center gap-[0.4em] text-[0.75em] text-segundo font-roboto">
      <FontAwesomeIcon icon={faCircleCheck} />
      {children}
    </p>
  );
}

function FormularioNombre({ nombreActual, onGuardar, guardando }) {
  const [nombre, setNombre] = useState(nombreActual);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState(false);

  useEffect(() => {
    setNombre(nombreActual);
  }, [nombreActual]);

  const cambio = nombre.trim() !== nombreActual;

  const enviar = async (e) => {
    e.preventDefault();
    setHecho(false);
    if (!nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    setError('');
    try {
      await onGuardar(nombre.trim());
      setHecho(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-[0.75em]">
      <Campo label="Nombre" required error={error} hint="Es el que ven los demás en lo que hagas desde ahora; lo ya hecho conserva el nombre con que se hizo.">
        <input
          type="text"
          value={nombre}
          onChange={(e) => { setNombre(e.target.value); setHecho(false); }}
          maxLength={80}
          autoComplete="name"
          className={inputClass(Boolean(error))}
        />
      </Campo>
      {hecho && <Hecho>Nombre actualizado</Hecho>}
      <button type="submit" disabled={!cambio || guardando} className={botonPrincipal}>
        {guardando ? 'Guardando...' : 'Guardar nombre'}
      </button>
    </form>
  );
}

const CONTRASENAS_VACIAS = { actual: '', nueva: '', confirmacion: '' };

function FormularioContrasena({ onCambiar, cambiando }) {
  const [campos, setCampos] = useState(CONTRASENAS_VACIAS);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [hecho, setHecho] = useState(false);

  const set = (campo) => (e) => {
    setCampos((c) => ({ ...c, [campo]: e.target.value }));
    setErrores((actuales) => ({ ...actuales, [campo]: '' }));
    setHecho(false);
  };

  // Se valida aquí lo mismo que exige el servidor, para avisar junto al campo
  // y sin esperar la respuesta.
  const validar = () => {
    const nuevos = {};
    if (!campos.actual) nuevos.actual = 'Escribe tu contraseña actual';
    if (campos.nueva.length < LARGO_MINIMO_CONTRASENA) nuevos.nueva = `Debe tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres`;
    else if (campos.nueva === campos.actual) nuevos.nueva = 'Debe ser distinta de la actual';
    if (campos.confirmacion !== campos.nueva) nuevos.confirmacion = 'No coincide con la contraseña nueva';
    return nuevos;
  };

  const enviar = async (e) => {
    e.preventDefault();
    setHecho(false);
    setErrorGeneral('');
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;
    try {
      await onCambiar(campos.actual, campos.nueva);
      setCampos(CONTRASENAS_VACIAS);
      setHecho(true);
    } catch (err) {
      setErrorGeneral(err.message);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-[0.75em]" noValidate>
      <ErrorAviso>{errorGeneral}</ErrorAviso>
      <Campo label="Contraseña actual" required error={errores.actual}>
        <input type="password" value={campos.actual} onChange={set('actual')} autoComplete="current-password" className={inputClass(Boolean(errores.actual))} />
      </Campo>
      <Campo label="Contraseña nueva" required error={errores.nueva} hint={`Al menos ${LARGO_MINIMO_CONTRASENA} caracteres`}>
        <input type="password" value={campos.nueva} onChange={set('nueva')} autoComplete="new-password" className={inputClass(Boolean(errores.nueva))} />
      </Campo>
      <Campo label="Confirmar contraseña nueva" required error={errores.confirmacion}>
        <input type="password" value={campos.confirmacion} onChange={set('confirmacion')} autoComplete="new-password" className={inputClass(Boolean(errores.confirmacion))} />
      </Campo>
      {hecho && <Hecho>Contraseña actualizada</Hecho>}
      <button type="submit" disabled={cambiando} className={botonPrincipal}>
        {cambiando ? 'Cambiando...' : 'Cambiar contraseña'}
      </button>
    </form>
  );
}

function DatoFila({ icon, label, valor }) {
  if (!valor) return null;
  return (
    <div className="flex items-center gap-[0.75em] px-[1em] py-[0.75em] rounded-[0.6em] bg-primero/40 border border-cuarto/5">
      <FontAwesomeIcon icon={icon} className="text-segundo/70 w-[1em]" />
      <div className="min-w-0">
        <p className="text-[0.65em] text-cuarto/40 font-roboto uppercase tracking-wider">{label}</p>
        <p className="text-[0.85em] text-cuarto font-roboto truncate">{valor}</p>
      </div>
    </div>
  );
}

export default Perfil;
