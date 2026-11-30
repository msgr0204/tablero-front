import { useState, useEffect } from 'react';

// Para lo que cambia de forma, no solo de tamaño, según la pantalla (un panel
// en escritorio que en el teléfono es una hoja). Lo que solo cambia de tamaño
// se resuelve con las clases de Tailwind.
function useMediaQuery(consulta) {
  const [coincide, setCoincide] = useState(() => window.matchMedia(consulta).matches);

  useEffect(() => {
    const medio = window.matchMedia(consulta);
    const alCambiar = (e) => setCoincide(e.matches);
    setCoincide(medio.matches);
    medio.addEventListener('change', alCambiar);
    return () => medio.removeEventListener('change', alCambiar);
  }, [consulta]);

  return coincide;
}

export default useMediaQuery;
