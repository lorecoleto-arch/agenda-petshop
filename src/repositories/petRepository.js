import { consultar, consultarUm } from '../config/database.js';

const SELECT_COMPLETO = `
  SELECT p.*, t.nome AS tutor_nome, t.telefone AS tutor_telefone
  FROM pets p
  JOIN tutores t ON t.id = p.tutor_id
`;

export function listar() {
  return consultar(`${SELECT_COMPLETO} ORDER BY p.nome, p.id`);
}

export function buscarPorId(id) {
  return consultarUm(`${SELECT_COMPLETO} WHERE p.id = $1`, [id]);
}

export async function criar({ nome, especie, raca, porte, tutor_id }) {
  const { id } = await consultarUm(
    'INSERT INTO pets (nome, especie, raca, porte, tutor_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [nome, especie, raca, porte, tutor_id]
  );
  return buscarPorId(id);
}

export async function atualizar(id, { nome, especie, raca, porte, tutor_id }) {
  await consultar(
    'UPDATE pets SET nome = $1, especie = $2, raca = $3, porte = $4, tutor_id = $5 WHERE id = $6',
    [nome, especie, raca, porte, tutor_id, id]
  );
  return buscarPorId(id);
}

export async function remover(id) {
  await consultar('DELETE FROM pets WHERE id = $1', [id]);
}

export async function contarAgendamentos(id) {
  return (await consultarUm('SELECT COUNT(*)::int AS total FROM agendamentos WHERE pet_id = $1', [id])).total;
}
