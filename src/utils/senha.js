// Hash de senha com scrypt (módulo crypto do próprio Node, sem dependência externa).
// Cada senha ganha um sal aleatório, então duas senhas iguais geram hashes diferentes.
// Formato guardado no banco: scrypt$<sal em hex>$<hash em hex>
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);
const TAMANHO_HASH = 64;

export async function gerarHash(senha) {
  const sal = randomBytes(16);
  const hash = await scryptAsync(String(senha), sal, TAMANHO_HASH);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

export async function conferirSenha(senha, guardado) {
  const [algoritmo, salHex, hashHex] = String(guardado ?? '').split('$');
  if (algoritmo !== 'scrypt' || !salHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const calculado = await scryptAsync(String(senha), Buffer.from(salHex, 'hex'), esperado.length);
  return timingSafeEqual(calculado, esperado); // comparação em tempo constante
}

// Token de sessão: 32 bytes aleatórios. O navegador recebe o token; o banco guarda só o SHA-256.
export function gerarToken() {
  return randomBytes(32).toString('base64url');
}

export function hashDoToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}
