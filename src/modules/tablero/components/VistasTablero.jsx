import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolder, faList, faTableColumns } from '@fortawesome/free-solid-svg-icons';
import useTableroBase from '../hooks/useTableroBase';

// Tres formas de ver el mismo tablero. Son pestañas dentro de cada tablero
// (empresa, Mi tablero, tableros de equipo) y no entradas del menú lateral:
// cambian cómo se ve lo que ya se está viendo, no a qué tablero se va.
function VistasTablero() {
  const base = useTableroBase();
  const vistas = [
    { to: base, label: 'Categorías', icon: faFolder, end: true },
    { to: `${base}/lista`, label: 'Lista', icon: faList },
    { to: `${base}/kanban`, label: 'Kanban', icon: faTableColumns },
  ];

  return (
    <nav aria-label="Vistas del tablero" className="flex items-center gap-[0.4em] p-[0.25em] rounded-[0.6em] bg-primero-claro border border-cuarto/10 w-fit mb-[1em]">
      {vistas.map((vista) => (
        <NavLink
          key={vista.to}
          to={vista.to}
          end={vista.end}
          className={({ isActive }) => [
            'flex items-center gap-[0.5em] px-[0.9em] h-[2.25em] rounded-[0.5em] text-[0.8em] font-poppins font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-segundo/50',
            isActive ? 'bg-segundo/15 text-segundo border border-segundo/30' : 'text-cuarto/50 hover:text-cuarto/80 border border-transparent',
          ].join(' ')}
        >
          <FontAwesomeIcon icon={vista.icon} className="text-[0.85em]" />
          {vista.label}
        </NavLink>
      ))}
    </nav>
  );
}

export default VistasTablero;
