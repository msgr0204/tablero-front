import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faUsers } from '@fortawesome/free-solid-svg-icons';
import { useAmbito } from '../../../context/AmbitoContext';

// Título del tablero que se está viendo, igual en todas sus vistas: así,
// cambiar a Lista o Kanban no hace perder de vista de quién es el tablero.
function TituloTablero({ descripcion }) {
  const { esPersonal, esDueno } = useAmbito();
  const titulo = !esPersonal ? 'Tablero de Requerimientos' : esDueno ? 'Mi tablero' : 'Tablero compartido';
  const descripcionPorDefecto = !esPersonal
    ? 'Organiza y gestiona tus requerimientos por categorías'
    : esDueno
      ? 'Tu espacio privado, solo quien invites lo ve'
      : 'Colaboras aquí: solo puedes editar lo que tú creas';

  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-[0.5em]">
        <h1 className="text-[0.9em] sm:text-[1.05em] font-semibold font-poppins text-cuarto tracking-tight truncate">
          {titulo}
        </h1>
        {esPersonal && (
          <span className={`hidden sm:inline-flex items-center gap-[0.35em] px-[0.6em] py-[0.15em] rounded-full text-[0.7em] font-poppins font-medium flex-shrink-0 border ${esDueno ? 'bg-segundo/15 border-segundo/30 text-segundo' : 'bg-tercero/15 border-tercero/30 text-tercero'}`}>
            <FontAwesomeIcon icon={esDueno ? faUser : faUsers} className="text-[0.7em]" />
            {esDueno ? 'Personal' : 'Colaborador'}
          </span>
        )}
      </div>
      <p className="text-[0.75em] text-cuarto/60 mt-[0.1em] hidden sm:block">
        {descripcion ?? descripcionPorDefecto}
      </p>
    </div>
  );
}

export default TituloTablero;
