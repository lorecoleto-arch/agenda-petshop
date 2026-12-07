// Repository = única camada que fala SQL. Não valida nada, só lê e grava.
import { consultar, consultarUm } from '../config/database.js';

export function listar() {
  return consultar(`
    SELECT t.*, COUNT(p.id)::int AS total_pets
    FROM tutores t
    LEFT JOIN pets p ON p.tutor_id = t.id
    GROUP BY t.id
    ORDER BY t.nome, t.id
  `);
}

export function buscarPorId(id) {
  return consultarUm('SELECT * FROM tutores WHERE id = $1', [id]);
}

export function criar({ nome, telefone, email }) {
  return consultarUm(
    'INSERT INTO tutores (nome, telefone, email) VALUES ($1, $2, $3) RETURNING *',
    [nome, telefone, email]
  );
}

export function atualizar(id, { nome, telefone, email }) {
  return consultarUm(
    'UPDATE tutores SET nome = $1, telefone = $2, email = $3 WHERE id = $4 RETURNING *',
    [nome, telefone, email, id]
  );
}

export async function remover(id) {
  await consultar('DELETE FROM tutores WHERE id = $1', [id]);
}

export async function contarPets(id) {
  return (await consultarUm('SELECT COUNT(*)::int AS total FROM pets WHERE tutor_id = $1', [id])).total;
}
