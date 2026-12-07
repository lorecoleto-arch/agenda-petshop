// Conexão com o PostgreSQL.
// - Na nuvem: DATABASE_URL aponta para o Neon e as conexões ficam num pool reaproveitável.
// - No computador, sem DATABASE_URL: usa o PGlite (PostgreSQL embutido), só para desenvolver e testar.
import { criarTabelas, garantirTabelas, popularDadosDeExemplo } from './dados.js';

let conexao;

async function conectar() {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({
      // verify-full: conexão criptografada e com o certificado do servidor conferido
      connectionString: process.env.DATABASE_URL.replace('sslmode=require', 'sslmode=verify-full'),
      max: 5,
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 10000,
    });
    pool.on('error', (erro) => console.error('Conexão com o banco encerrada:', erro.message));
    const nuvem = {
      query: (sql, valores) => pool.query(sql, valores),
      exec: (sql) => pool.query(sql),
      fechar: () => pool.end(),
    };
    // Cria as tabelas que ainda não existem (ex.: usuarios e sessoes) sem mexer nos dados
    await garantirTabelas(nuvem);
    return nuvem;
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL não configurada');

  const pacote = '@electric-sql/pglite'; // dependência só de desenvolvimento
  const { PGlite } = await import(pacote);
  const pasta = process.env.PGLITE_PASTA ?? 'database/local';
  const banco = await PGlite.create(pasta);
  const local = {
    query: (sql, valores) => banco.query(sql, valores),
    exec: (sql) => banco.exec(sql),
    fechar: () => banco.close(),
  };
  await criarTabelas(local);
  await popularDadosDeExemplo(local);
  return local;
}

export function obterConexao() {
  conexao ??= conectar().catch((erro) => {
    conexao = undefined; // a próxima requisição tenta de novo
    throw erro;
  });
  return conexao;
}

// Executa o SQL e devolve as linhas. Os valores vão separados ($1, $2...): evita SQL Injection.
export async function consultar(sql, valores = []) {
  const { query } = await obterConexao();
  const { rows } = await query(sql, valores);
  return rows;
}

export async function consultarUm(sql, valores = []) {
  return (await consultar(sql, valores))[0];
}
