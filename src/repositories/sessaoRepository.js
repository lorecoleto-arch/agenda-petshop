import { consultar, consultarUm } from '../config/database.js';

export const DIAS_DE_SESSAO = 7;

export async function criar(usuario_id, token_hash) {
  // Aproveita para apagar as sessões vencidas desse usuário
  await consultar('DELETE FROM sessoes WHERE usuario_id = $1 AND expira_em <= CURRENT_TIMESTAMP', [usuario_id]);
  await consultar(
    `INSERT INTO sessoes (usuario_id, token_hash, expira_em)
     VALUES ($1, $2, CURRENT_TIMESTAMP + make_interval(days => $3))`,
    [usuario_id, token_hash, DIAS_DE_SESSAO]
  );
}

// Devolve o usuário dono da sessão, se ela existir e ainda não tiver vencido
export function buscarUsuario(token_hash) {
  return consultarUm(`
    SELECT u.id, u.nome, u.email
    FROM sessoes s
    JOIN usuarios u ON u.id = s.usuario_id
    WHERE s.token_hash = $1 AND s.expira_em > CURRENT_TIMESTAMP
  `, [token_hash]);
}

export async function remover(token_hash) {
  await consultar('DELETE FROM sessoes WHERE token_hash = $1', [token_hash]);
}
