// Cria as tabelas e insere os dados de exemplo (só se o banco estiver vazio).
import fs from 'node:fs/promises';
import { paraTextoDataHora, somarMinutos } from '../utils/datas.js';

export async function criarTabelas(banco) {
  const schema = await fs.readFile(new URL('../../database/schema.sql', import.meta.url), 'utf8');
  await banco.exec(schema);
}

export async function apagarTabelas(banco) {
  await banco.exec('DROP TABLE IF EXISTS agendamentos, servicos, pets, tutores');
}

export async function popularDadosDeExemplo(banco) {
  const { rows } = await banco.query('SELECT COUNT(*)::int AS total FROM servicos', []);
  if (rows[0].total > 0) return false;

  // Telefones e e-mails fictícios: o sistema fica aberto na internet
  const tutores = [
    ['Lorena Coleto', '(16) 99123-4567', 'lorena@exemplo.com'],
    ['Leticia Bemfica', '(16) 98765-4321', 'leticia@exemplo.com'],
    ['Pedro Henrique Barbosa Martins', '(16) 99876-1122', 'pedro@exemplo.com'],
    ['Samuel Jacinto Soares', '(16) 99234-5678', 'samuel@exemplo.com'],
  ];
  for (const t of tutores) {
    await banco.query('INSERT INTO tutores (nome, telefone, email) VALUES ($1, $2, $3)', t);
  }

  const pets = [
    ['Thor', 'Cachorro', 'Golden Retriever', 'G', 1],
    ['Tinho', 'Cachorro', 'Spitz Alemão', 'P', 1],
    ['Luna', 'Gato', 'Siamês', 'P', 2],
    ['Bob', 'Cachorro', 'Border Collie', 'M', 3],
    ['Mel', 'Gato', 'Sem raça definida', 'P', 4],
  ];
  for (const p of pets) {
    await banco.query('INSERT INTO pets (nome, especie, raca, porte, tutor_id) VALUES ($1, $2, $3, $4, $5)', p);
  }

  const servicos = [
    ['Banho', 50, 60],
    ['Tosa higiênica', 40, 30],
    ['Banho e tosa completa', 90, 90],
    ['Hidratação de pelagem', 35, 30],
  ];
  for (const s of servicos) {
    await banco.query('INSERT INTO servicos (nome, preco_base, duracao_min) VALUES ($1, $2, $3)', s);
  }

  // Agendamentos relativos a hoje, para a demonstração sempre ter dados
  const dia = (deslocamento, hora, minuto) => {
    const d = new Date();
    d.setDate(d.getDate() + deslocamento);
    d.setHours(hora, minuto, 0, 0);
    return d;
  };
  const agendamentos = [
    [1, 3, dia(-1, 9, 0), 90, 135, 'concluido'],
    [3, 1, dia(-1, 14, 0), 60, 50, 'concluido'],
    [4, 2, dia(0, 16, 0), 30, 48, 'agendado'],
    [2, 1, dia(1, 9, 0), 60, 50, 'agendado'],
    [1, 1, dia(1, 10, 30), 60, 75, 'agendado'],
    [3, 4, dia(2, 15, 0), 30, 35, 'cancelado'],
  ];
  for (const [petId, servicoId, inicio, duracao, valor, status] of agendamentos) {
    await banco.query(
      `INSERT INTO agendamentos (pet_id, servico_id, inicio, fim, valor, status)
       VALUES ($1, $2, $3::timestamp, $4::timestamp, $5, $6)`,
      [petId, servicoId, paraTextoDataHora(inicio), paraTextoDataHora(somarMinutos(inicio, duracao)), valor, status]
    );
  }
  return true;
}
