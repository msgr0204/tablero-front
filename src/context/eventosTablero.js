import { createContext } from 'react';

// Va en su propio archivo, sin JSX: así el provider y el hook que lo consumen
// pueden vivir en archivos distintos sin romper el fast refresh.
export const EventosTableroContext = createContext(null);
