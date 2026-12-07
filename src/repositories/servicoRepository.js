import { consultar, consultarUm } from '../config/database.js';

const COLUNAS = 'id, nome, preco_base::float8 AS preco_base, duracao_min';

export function listar() {
  return consultar(`SELECT ${COLUNAS} FROM servicos ORDER BY id`);
}

export function buscarPorId(id) {
  return consultarUm(`SELECT ${COLUNAS} FROM servicos WHERE id = $1`, [id]);
}
