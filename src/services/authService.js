// Regras de cadastro, login e sessão. Não sabe nada de HTTP nem de cookies.
import * as usuarioRepository from '../repositories/usuarioRepository.js';
import * as sessaoRepository from '../repositories/sessaoRepository.js';
import AppError from '../utils/AppError.js';
import { textoObrigatorio } from '../utils/validar.js';
import { gerarHash, conferirSenha, gerarToken, hashDoToken } from '../utils/senha.js';

const SENHA_MINIMA = 8;
const SENHA_MAXIMA = 72;

// Hash de uma senha qualquer: usado quando o e-mail não existe, para o login
// demorar o mesmo tempo e não revelar quais e-mails têm conta
const HASH_FALSO = gerarHash('senha-que-nao-existe');

function lerEmail(valor) {
  const email = textoObrigatorio(valor, 'email').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('E-mail inválido');
  return email;
}

function lerSenha(valor) {
  const senha = String(valor ?? '');
  if (senha.length < SENHA_MINIMA) throw new AppError(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres`);
  if (senha.length > SENHA_MAXIMA) throw new AppError(`A senha pode ter no máximo ${SENHA_MAXIMA} caracteres`);
  return senha;
}

async function abrirSessao(usuario) {
  const token = gerarToken();
  await sessaoRepository.criar(usuario.id, hashDoToken(token));
  return { usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email }, token };
}

export async function cadastrar(dados) {
  const nome = textoObrigatorio(dados.nome, 'nome');
  const email = lerEmail(dados.email);
  const senha = lerSenha(dados.senha);
  if (await usuarioRepository.buscarPorEmail(email)) {
    throw new AppError('Já existe uma conta com este e-mail', 409);
  }
  const usuario = await usuarioRepository.criar({ nome, email, senha_hash: await gerarHash(senha) });
  return abrirSessao(usuario); // já entra logado depois de cadastrar
}

export async function entrar(dados) {
  const email = lerEmail(dados.email);
  const senha = String(dados.senha ?? '');
  const usuario = await usuarioRepository.buscarPorEmail(email);
  const senhaConfere = await conferirSenha(senha, usuario?.senha_hash ?? await HASH_FALSO);
  if (!usuario || !senhaConfere) throw new AppError('E-mail ou senha incorretos', 401);
  return abrirSessao(usuario);
}

export async function usuarioDaSessao(token) {
  if (!token) return null;
  return sessaoRepository.buscarUsuario(hashDoToken(token));
}

export async function sair(token) {
  if (token) await sessaoRepository.remover(hashDoToken(token));
}
