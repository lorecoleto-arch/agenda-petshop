// Testes da API: sobem o servidor de verdade e usam um PostgreSQL em memória (npm test).
process.env.PGLITE_PASTA = 'memory://';
delete process.env.DATABASE_URL;

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

let servidor, base, banco;

before(async () => {
  const { default: app } = await import('../src/app.js');
  const { obterConexao } = await import('../src/config/database.js');
  banco = await obterConexao();
  servidor = app.listen(0);
  base = `http://localhost:${servidor.address().port}/api`;
});

after(async () => {
  servidor.close();
  await banco.fechar();
});

async function chamar(metodo, url, corpo) {
  const r = await fetch(base + url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, dados: r.status === 204 ? null : await r.json() };
}

// Próximo dia que cai no dia da semana pedido, sempre depois dos dados de exemplo
function proximo(diaSemana, hora) {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  while (d.getDay() !== diaSemana) d.setDate(d.getDate() + 1);
  const dois = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${hora}`;
}
const TERCA = 2;
const agendar = (inicio, pet_id = 4, servico_id = 1) =>
  chamar('POST', '/agendamentos', { pet_id, servico_id, inicio });

test('servidor e banco respondem', async () => {
  const { status, dados } = await chamar('GET', '/saude');
  assert.equal(status, 200);
  assert.match(dados.banco, /^PostgreSQL/);
});

test('o fuso é o de Brasília, mesmo num servidor em UTC', () => {
  assert.equal(new Date('2026-11-25T12:00:00Z').getHours(), 9);
});

test('R1: não agenda no passado', async () => {
  assert.equal((await agendar('2020-01-07T10:00')).status, 400);
});

test('R2: não abre aos domingos', async () => {
  assert.equal((await agendar(proximo(0, '10:00'))).status, 400);
});

test('R3: o serviço precisa caber entre 8h e 18h', async () => {
  assert.equal((await agendar(proximo(TERCA, '07:30'))).status, 400);
  assert.equal((await agendar(proximo(TERCA, '17:00'), 4, 3)).status, 400); // 90 min
  assert.equal((await agendar(proximo(TERCA, '17:00'))).status, 201);       // 60 min, termina 18h
});

test('R4: horários sobrepostos dão 409; encostados são permitidos', async () => {
  assert.equal((await agendar(proximo(TERCA, '09:00'))).status, 201);
  const conflito = await agendar(proximo(TERCA, '09:30'));
  assert.equal(conflito.status, 409);
  assert.match(conflito.dados.erro, /Horário ocupado: Bob \(Banho\) das 09:00 às 10:00/);
  assert.equal((await agendar(proximo(TERCA, '10:00'))).status, 201);
});

test('R4: cancelar libera o horário', async () => {
  const { dados } = await agendar(proximo(3, '09:00'));
  await chamar('PATCH', `/agendamentos/${dados.id}/status`, { status: 'cancelado' });
  assert.equal((await agendar(proximo(3, '09:00'))).status, 201);
});

test('R4: a trava do banco recusa a sobreposição mesmo sem passar pelo service', async () => {
  const inserir = () => banco.query(
    `INSERT INTO agendamentos (pet_id, servico_id, inicio, fim, valor)
     VALUES (1, 1, '2030-01-08 09:00', '2030-01-08 10:00', 50)`, []);
  await inserir();
  await assert.rejects(inserir, { code: '23P01' });
});

test('pedidos simultâneos no mesmo horário: só um é aceito', async () => {
  const respostas = await Promise.all(Array.from({ length: 8 }, () => agendar(proximo(4, '11:00'))));
  assert.equal(respostas.filter((r) => r.status === 201).length, 1);
  assert.equal(respostas.filter((r) => r.status === 409).length, 7);
});

test('R5: preço muda com o porte e fica gravado no agendamento', async () => {
  const p = await agendar(proximo(5, '09:00'), 2); // P
  const m = await agendar(proximo(5, '10:00'), 4); // M
  const g = await agendar(proximo(5, '11:00'), 1); // G
  assert.deepEqual([p, m, g].map((r) => r.dados.valor), [50, 60, 75]);
  assert.equal(p.dados.inicio, proximo(5, '09:00').replace('T', ' '));
});

test('R6: status final não muda mais', async () => {
  const { dados } = await agendar(proximo(5, '14:00'));
  assert.equal((await chamar('PATCH', `/agendamentos/${dados.id}/status`, { status: 'concluido' })).status, 200);
  assert.equal((await chamar('PATCH', `/agendamentos/${dados.id}/status`, { status: 'cancelado' })).status, 409);
});

test('R7: não exclui tutor com pets nem pet com agendamentos', async () => {
  assert.equal((await chamar('DELETE', '/tutores/1')).status, 409);
  assert.equal((await chamar('DELETE', '/pets/1')).status, 409);
});

test('CRUD de tutor e pet', async () => {
  const tutor = await chamar('POST', '/tutores', { nome: 'Ana', telefone: '(16) 90000-0000' });
  assert.equal(tutor.status, 201);
  const pet = await chamar('POST', '/pets', { nome: 'Rex', especie: 'Cachorro', porte: 'M', tutor_id: tutor.dados.id });
  assert.equal(pet.status, 201);
  const editado = await chamar('PUT', `/pets/${pet.dados.id}`, { ...pet.dados, nome: 'Rex Jr' });
  assert.equal(editado.dados.nome, 'Rex Jr');
  assert.equal((await chamar('DELETE', `/pets/${pet.dados.id}`)).status, 204);
  assert.equal((await chamar('DELETE', `/tutores/${tutor.dados.id}`)).status, 204);
  assert.equal((await chamar('GET', `/tutores/${tutor.dados.id}`)).status, 404);
});

test('entradas inválidas não viram erro 500', async () => {
  assert.equal((await chamar('POST', '/tutores')).status, 400);
  assert.equal((await chamar('POST', '/tutores', { nome: 'x'.repeat(500), telefone: '1' })).status, 400);
  assert.equal((await chamar('POST', '/tutores', { nome: 'A', telefone: '1', email: 'errado' })).status, 400);
  assert.equal((await chamar('GET', '/tutores/99999999999')).status, 400);
  assert.equal((await chamar('GET', '/agendamentos?data=2026-99-99')).status, 200);
  assert.equal((await chamar('GET', "/agendamentos?data=' OR 1=1 --")).status, 400);
  assert.equal((await chamar('GET', '/agendamentos?status=outro')).status, 400);
  assert.equal((await chamar('GET', '/nada')).status, 404);
  const r = await fetch(`${base}/tutores`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(r.status, 400);
});

test('resumo e preços', async () => {
  const { dados } = await chamar('GET', '/agendamentos/resumo');
  for (const campo of ['hoje_pendentes', 'proximos', 'concluidos_mes', 'faturado_mes']) {
    assert.equal(typeof dados[campo], 'number');
  }
  const servicos = await chamar('GET', '/servicos');
  assert.deepEqual(servicos.dados[0].precos, { P: 50, M: 60, G: 75 });
});
