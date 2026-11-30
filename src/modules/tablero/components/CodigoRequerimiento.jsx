import { formatearCodigo } from '../../../lib/codigoRequerimiento';

function CodigoRequerimiento({ codigo, className = '' }) {
  const texto = formatearCodigo(codigo);
  if (!texto) return null;
  return (
    <span className={`font-mono text-[0.72em] font-semibold tracking-wide text-cuarto/45 tabular-nums whitespace-nowrap ${className}`}>
      {texto}
    </span>
  );
}

export default CodigoRequerimiento;
