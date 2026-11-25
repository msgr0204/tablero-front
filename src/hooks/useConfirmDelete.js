import { useState } from 'react';

function useConfirmDelete(onRemove) {
  const [pendingId, setPendingId] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const requestRemove = (id) => setPendingId(id);
  const cancelRemove = () => setPendingId(null);

  const confirmRemove = async () => {
    setConfirming(true);
    try {
      await onRemove(pendingId);
    } catch {
      // El motivo lo muestra la página con el error del hook. El modal se
      // cierra igual: abierto, tapaba justo ese aviso.
    } finally {
      setPendingId(null);
      setConfirming(false);
    }
  };

  return { pendingId, isOpen: pendingId !== null, confirming, requestRemove, cancelRemove, confirmRemove };
}

export default useConfirmDelete;
