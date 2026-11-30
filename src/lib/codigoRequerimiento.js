// El código se escribe igual en toda la app (fila, Lista, Kanban, dependencias)
// para que "REQ-041" se reconozca de un vistazo y se pueda buscar tal cual.
export function formatearCodigo(codigo) {
  return codigo ? `REQ-${String(codigo).padStart(3, '0')}` : null;
}

// Texto del aviso antes de completar algo que depende de trabajo abierto.
export function textoDependenciasAbiertas(abiertas) {
  const codigos = abiertas.map((d) => formatearCodigo(d.codigo) ?? 'un requerimiento sin código');
  return abiertas.length === 1
    ? `Depende de ${codigos[0]}, que sigue abierto.`
    : `Depende de ${codigos.join(', ')}, que siguen abiertos.`;
}
