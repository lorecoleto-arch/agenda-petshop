// Testes da API: sobem o servidor de verdade e usam um PostgreSQL em memória (npm test).
process.env.PGLITE_PASTA = 'memory://';
delete process.env.DATABASE_URL;

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

let servidor, base, banco, cookie;

before(async () => {
  const { default: app } = await import('../src/app.js');
  const { obterConexao } = await import('../src/config/database.js');
  banco = await obterConexao();
  servidor = app.listen(0);
  base = `http://localhost:${servidor.address().port}/api`;
  // Os testes de negócio rodam logados com o usuário de demonstração
  const r = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@petshop.com', senha: 'petshop123' }),
  });
  cookie = r.headers.get('set-cookie').split(';')[0];
});

after(async () => {
  servidor.close();
  await banco.fechar();
});

async function chamar(metodo, url, corpo, { semLogin = false, comCookie = cookie } = {}) {
  const r = await fetch(base + url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(semLogin ? {} : { Cookie: comCookie }) },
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
  const r = await fetch(`${base}/tutores`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: '{' });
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

// ---------------- autenticação ----------------
test('AUTH: sem login, as rotas de dados devolvem 401', async () => {
  for (const [metodo, url] of [['GET', '/tutores'], ['POST', '/pets'], ['PUT', '/tutores/1'],
    ['DELETE', '/pets/1'], ['GET', '/agendamentos'], ['PATCH', '/agendamentos/1/status'], ['GET', '/auth/me']]) {
    const corpo = metodo === 'GET' ? undefined : {};
    assert.equal((await chamar(metodo, url, corpo, { semLogin: true })).status, 401, `${metodo} ${url}`);
  }
  assert.equal((await chamar('GET', '/tutores', undefined, { comCookie: 'sessao=token-inventado' })).status, 401);
  assert.equal((await chamar('GET', '/saude', undefined, { semLogin: true })).status, 200); // pública
});

test('AUTH: cadastro grava só o hash da senha e já devolve sessão', async () => {
  const r = await fetch(`${base}/auth/cadastro`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome: 'Maria', email: 'Maria@Teste.com', senha: 'segredo123' }),
  });
  assert.equal(r.status, 201);
  const usuario = await r.json();
  assert.equal(usuario.email, 'maria@teste.com');
  assert.equal(usuario.senha_hash, undefined);
  const set = r.headers.get('set-cookie');
  assert.match(set, /HttpOnly/i);
  assert.match(set, /SameSite=Lax/i);

  const { rows } = await banco.query("SELECT senha_hash FROM usuarios WHERE email = 'maria@teste.com'", []);
  assert.match(rows[0].senha_hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.ok(!rows[0].senha_hash.includes('segredo123'));

  const eu = await chamar('GET', '/auth/me', undefined, { comCookie: set.split(';')[0] });
  assert.equal(eu.status, 200);
  assert.equal(eu.dados.nome, 'Maria');
});

test('AUTH: validações do cadastro', async () => {
  const cadastrar = (dados) => chamar('POST', '/auth/cadastro', dados, { semLogin: true });
  assert.equal((await cadastrar({ nome: 'A', email: 'a@a.com', senha: 'curta' })).status, 400);
  assert.equal((await cadastrar({ nome: 'A', email: 'sem-arroba', senha: 'segredo123' })).status, 400);
  assert.equal((await cadastrar({ nome: '', email: 'b@b.com', senha: 'segredo123' })).status, 400);
  assert.equal((await cadastrar({ nome: 'Outro', email: 'DEMO@petshop.com', senha: 'segredo123' })).status, 409);
});

test('AUTH: senha errada dá 401 com mensagem genérica', async () => {
  const errada = await chamar('POST', '/auth/login', { email: 'demo@petshop.com', senha: 'errada123' }, { semLogin: true });
  const inexistente = await chamar('POST', '/auth/login', { email: 'ninguem@x.com', senha: 'errada123' }, { semLogin: true });
  assert.equal(errada.status, 401);
  assert.equal(inexistente.status, 401);
  assert.equal(errada.dados.erro, inexistente.dados.erro);
});

test('AUTH: depois do logout o token não vale mais', async () => {
  const r = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@petshop.com', senha: 'petshop123' }),
  });
  const meuCookie = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await chamar('GET', '/tutores', undefined, { comCookie: meuCookie })).status, 200);
  assert.equal((await chamar('POST', '/auth/logout', undefined, { comCookie: meuCookie })).status, 204);
  assert.equal((await chamar('GET', '/tutores', undefined, { comCookie: meuCookie })).status, 401);
});

test('AUTH: sessão vencida não vale', async () => {
  const r = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@petshop.com', senha: 'petshop123' }),
  });
  const meuCookie = r.headers.get('set-cookie').split(';')[0];
  const token = meuCookie.split('=')[1];
  const bearer = await fetch(`${base}/tutores`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(bearer.status, 200); // o mesmo token também vale no cabeçalho Authorization
  await banco.query(
    "UPDATE sessoes SET expira_em = CURRENT_TIMESTAMP - interval '1 minute' WHERE id = (SELECT MAX(id) FROM sessoes)", []);
  assert.equal((await chamar('GET', '/tutores', undefined, { comCookie: meuCookie })).status, 401);
});

test('docs/schema.sql é igual ao schema que o sistema usa', async () => {
  const fs = await import('node:fs/promises');
  const usado = await fs.readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
  const documentado = await fs.readFile(new URL('../docs/schema.sql', import.meta.url), 'utf8');
  assert.equal(documentado, usado, 'Copie database/schema.sql para docs/schema.sql');
});

test('nomes do banco em snake_case', async () => {
  const { rows } = await banco.query(`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema = 'public'`, []);
  assert.ok(rows.length > 0);
  for (const { table_name, column_name } of rows) {
    assert.match(table_name, /^[a-z][a-z0-9_]*$/);
    assert.match(column_name, /^[a-z][a-z0-9_]*$/, `${table_name}.${column_name}`);
  }
});
