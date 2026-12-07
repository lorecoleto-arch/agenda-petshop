// Funções pequenas para lidar com o formato de data guardado no banco: 'AAAA-MM-DD HH:MM'.
// Como o formato vai do maior para o menor (ano → minuto), comparar os textos
// já compara as datas: '2026-09-23 10:00' < '2026-09-23 11:30'.
const doisDigitos = (n) => String(n).padStart(2, '0');

export function paraTextoDataHora(data) {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())} ` +
         `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`;
}

export function somarMinutos(data, minutos) {
  return new Date(data.getTime() + minutos * 60000);
}

// Aceita '2026-09-23T10:00' (vem do <input type="datetime-local">) ou '2026-09-23 10:00'
export function lerDataHora(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/.exec(String(texto ?? '').trim());
  if (!m) return null;
  const [ano, mes, dia, hora, minuto] = m.slice(1).map(Number);
  const data = new Date(ano, mes - 1, dia, hora, minuto);
  // new Date(2026, 1, 31) "vira" 3 de março; se o dia mudou, a data não existia
  return data.getDate() === dia && data.getMonth() === mes - 1 ? data : null;
}
