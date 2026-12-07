import * as authService from '../services/authService.js';
import { lerToken, gravarCookie, apagarCookie } from '../middlewares/autenticar.js';

export async function cadastrar(req, res) {
  const { usuario, token } = await authService.cadastrar(req.body);
  gravarCookie(res, token);
  res.status(201).json(usuario);
}

export async function entrar(req, res) {
  const { usuario, token } = await authService.entrar(req.body);
  gravarCookie(res, token);
  res.json(usuario);
}

export async function sair(req, res) {
  await authService.sair(lerToken(req));
  apagarCookie(res);
  res.status(204).end();
}

export function eu(req, res) {
  res.json(req.usuario); // preenchido pelo middleware exigirLogin
}
