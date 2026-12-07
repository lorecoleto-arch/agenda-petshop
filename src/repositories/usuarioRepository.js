import { consultarUm } from '../config/database.js';

// Colunas que podem sair da API: senha_hash nunca é devolvida
const COLUNAS_PUBLICAS = 'id, nome, email';

export function buscarPorEmail(email) {
  return consultarUm('SELECT id, nome, email, senha_hash FROM usuarios WHERE email = $1', [email]);
}

export function criar({ nome, email, senha_hash }) {
  return consultarUm(
    `INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING ${COLUNAS_PUBLICAS}`,
    [nome, email, senha_hash]
  );
}
