import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTriangleExclamation, faCheck, faTrash } from '@fortawesome/free-solid-svg-icons';
import Modal from './Modal';
import ModalActions from './ModalActions';

// Confirmación de una acción que no es un simple borrado (completar algo con
// dependencias abiertas, cambiar varios requerimientos a la vez). Comparte la
// estructura de ConfirmDeleteModal; `peligro` le da su mismo tono rojo cuando
// la acción no se deshace.
function ConfirmacionModal({ isOpen, titulo, mensaje, confirmLabel = 'Continuar', peligro = false, confirming = false, onCancel, onConfirm }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={titulo}
      size="sm"
      footer={
        <ModalActions
          type="button"
          onCancel={onCancel}
          onConfirm={onConfirm}
          confirmLabel={confirmLabel}
          confirmIcon={peligro ? faTrash : faCheck}
          loading={confirming}
          peligro={peligro}
        />
      }
    >
      <div className="flex gap-[0.85em]">
        <span className={`w-[2.5em] h-[2.5em] rounded-[0.75em] border flex items-center justify-center flex-shrink-0 ${peligro ? 'bg-quinto/15 border-quinto/30' : 'bg-tercero/15 border-tercero/30'}`}>
          <FontAwesomeIcon icon={faTriangleExclamation} className={`text-[0.9em] ${peligro ? 'text-quinto-claro' : 'text-tercero'}`} />
        </span>
        <div className="text-[0.875em] text-cuarto/70 font-roboto leading-relaxed flex flex-col gap-[0.5em]">
          {(Array.isArray(mensaje) ? mensaje : [mensaje]).filter(Boolean).map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </div>
      </div>
    </Modal>
  );
}

export default ConfirmacionModal;
