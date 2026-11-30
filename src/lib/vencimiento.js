// La fecha de entrega llega como 'YYYY-MM-DD', un día sin hora. Se compara
// contra el día de hoy del navegador en el mismo formato, nunca contra un
// instante: con `new Date()` algo vencería a las 7 p. m. del día anterior en
// Colombia, el mismo bug que se corrigió en el servidor.
function hoyLocal() {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

// Lo completado no vence.
export function estaVencido(fecha, completado) {
  return Boolean(fecha) && !completado && fecha < hoyLocal();
}
