import * as saudeRepository from '../repositories/saudeRepository.js';

// Mostra se o servidor está no ar e conversando com o banco
export async function verificar() {
  const versao = await saudeRepository.versaoDoBanco();
  return {
    status: 'ok',
    ambiente: process.env.VERCEL ? 'nuvem (Vercel)' : 'local',
    banco: `PostgreSQL ${versao.split(' ')[0]}`,
    horario_brasilia: new Date().toLocaleString('pt-BR'),
  };
}
