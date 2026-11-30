import { useState, useCallback, useRef } from 'react';

// Pregunta y espera la respuesta: `if (!(await confirmar({ titulo, mensaje }))) return;`.
// Así quien pregunta sigue su flujo en la misma función, en vez de partirlo
// entre "abrir el modal" y "lo que pasa al confirmar". El componente pinta el
// diálogo con <ConfirmacionModal {...dialogo} />.
function useConfirmacion() {
  const [pedido, setPedido] = useState(null);
  const resolver = useRef(null);

  const confirmar = useCallback((opciones) => new Promise((resolve) => {
    resolver.current = resolve;
    setPedido(opciones);
  }), []);

  const responder = (valor) => {
    resolver.current?.(valor);
    resolver.current = null;
    setPedido(null);
  };

  return {
    confirmar,
    dialogo: {
      ...pedido,
      isOpen: Boolean(pedido),
      onCancel: () => responder(false),
      onConfirm: () => responder(true),
    },
  };
}

export default useConfirmacion;
