import { consultar, consultarUm } from '../config/database.js';

// As datas saem como texto 'AAAA-MM-DD HH:MM', o mesmo formato que a tela já usava
const SELECT_COMPLETO = `
  SELECT a.id, a.pet_id, a.servico_id, a.status, a.observacao,
         a.valor::float8 AS valor,
         to_char(a.inicio, 'YYYY-MM-DD HH24:MI') AS inicio,
         to_char(a.fim, 'YYYY-MM-DD HH24:MI')    AS fim,
         p.nome AS pet_nome, p.especie AS pet_especie, p.porte AS pet_porte,
         t.nome AS tutor_nome, t.telefone AS tutor_telefone,
         s.nome AS servico_nome
  FROM agendamentos a
  JOIN pets p     ON p.id = a.pet_id
  JOIN tutores t  ON t.id = p.tutor_id
  JOIN servicos s ON s.id = a.servico_id
`;

// Filtros opcionais: data ('AAAA-MM-DD') e status
export function listar({ data, status } = {}) {
  const condicoes = [];
  const valores = [];
  if (data)   { valores.push(data);   condicoes.push(`to_char(a.inicio, 'YYYY-MM-DD') = $${valores.length}`); }
  if (status) { valores.push(status); condicoes.push(`a.status = $${valores.length}`); }
  const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
  return consultar(`${SELECT_COMPLETO} ${where} ORDER BY a.inicio, a.id`, valores);
}

export function buscarPorId(id) {
  return consultarUm(`${SELECT_COMPLETO} WHERE a.id = $1`, [id]);
}

export async function criar({ pet_id, servico_id, inicio, fim, valor, observacao }) {
  const { id } = await consultarUm(`
    INSERT INTO agendamentos (pet_id, servico_id, inicio, fim, valor, observacao)
    VALUES ($1, $2, $3::timestamp, $4::timestamp, $5, $6)
    RETURNING id
  `, [pet_id, servico_id, inicio, fim, valor, observacao]);
  return buscarPorId(id);
}

export async function atualizarStatus(id, status) {
  await consultar('UPDATE agendamentos SET status = $1 WHERE id = $2', [status, id]);
  return buscarPorId(id);
}

// Dois intervalos se sobrepõem quando um começa antes do outro terminar (e vice-versa)
export function buscarConflito(inicio, fim) {
  return consultarUm(`
    ${SELECT_COMPLETO}
    WHERE a.status = 'agendado' AND a.inicio < $1::timestamp AND $2::timestamp < a.fim
    ORDER BY a.inicio
    LIMIT 1
  `, [fim, inicio]);
}

export function resumo(hoje, mes) {
  return consultarUm(`
    SELECT
      COUNT(*) FILTER (WHERE to_char(inicio, 'YYYY-MM-DD') = $1 AND status = 'agendado')::int  AS hoje_pendentes,
      COUNT(*) FILTER (WHERE to_char(inicio, 'YYYY-MM-DD') >= $1 AND status = 'agendado')::int AS proximos,
      COUNT(*) FILTER (WHERE to_char(inicio, 'YYYY-MM') = $2 AND status = 'concluido')::int    AS concluidos_mes,
      COALESCE(SUM(valor) FILTER (WHERE to_char(inicio, 'YYYY-MM') = $2
                                    AND status = 'concluido'), 0)::float8                      AS faturado_mes
    FROM agendamentos
  `, [hoje, mes]);
}
