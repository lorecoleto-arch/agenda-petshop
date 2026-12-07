// Validações de entrada reaproveitadas pelos services.
import AppError from './AppError.js';

const MAIOR_ID = 2147483647; // limite do INTEGER no PostgreSQL
const TAMANHO_MAXIMO = 120;

function limpar(valor) {
  const texto = String(valor ?? '').replaceAll('\0', '').trim();
  if (texto.length > TAMANHO_MAXIMO) throw new AppError(`Use no máximo ${TAMANHO_MAXIMO} caracteres por campo`);
  return texto;
}

export function textoObrigatorio(valor, campo) {
  const texto = limpar(valor);
  if (!texto) throw new AppError(`O campo "${campo}" é obrigatório`);
  return texto;
}

export function textoOpcional(valor) {
  return limpar(valor) || null;
}

export function idValido(valor, campo = 'id') {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0 || id > MAIOR_ID) throw new AppError(`"${campo}" inválido`);
  return id;
}

export function umDe(valor, opcoes, campo) {
  if (!opcoes.includes(valor)) {
    throw new AppError(`"${campo}" deve ser um destes: ${opcoes.join(', ')}`);
  }
  return valor;
}
