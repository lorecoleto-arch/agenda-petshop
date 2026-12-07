// Proteção de rotas: só deixa passar quem tem uma sessão válida.
// O token vem no cookie "sessao" (navegador) ou no cabeçalho Authorization: Bearer <token> (outros clientes).
import * as authService from '../services/authService.js';
import { DIAS_DE_SESSAO } from '../repositories/sessaoRepository.js';

export const COOKIE = 'sessao';

export function lerToken(req) {
  const autorizacao = req.get('authorization') ?? '';
  if (autorizacao.startsWith('Bearer ')) return autorizacao.slice(7).trim();
  for (const parte of (req.get('cookie') ?? '').split(';')) {
    const [nome, ...valor] = parte.trim().split('=');
    if (nome === COOKIE) return decodeURIComponent(valor.join('='));
  }
  return null;
}

// HttpOnly: o JavaScript da página não lê o cookie (protege contra roubo via XSS).
// SameSite=Lax: outro site não consegue fazer o navegador mandar o cookie num POST (protege contra CSRF).
// Secure: só trafega em HTTPS (ligado na nuvem).
export function gravarCookie(res, token) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(process.env.VERCEL),
    path: '/',
    maxAge: DIAS_DE_SESSAO * 24 * 60 * 60 * 1000,
  });
}

export function apagarCookie(res) {
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: 'lax', secure: Boolean(process.env.VERCEL), path: '/' });
}

export async function exigirLogin(req, res, next) {
  const usuario = await authService.usuarioDaSessao(lerToken(req));
  if (!usuario) {
    return res.status(401).json({ erro: 'Faça login para continuar' });
  }
  req.usuario = usuario;
  next();
}
