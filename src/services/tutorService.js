// Service = regras de negócio. Não sabe nada de HTTP (req/res) nem de SQL.
import * as tutorRepository from '../repositories/tutorRepository.js';
import AppError from '../utils/AppError.js';
import { textoObrigatorio, textoOpcional, idValido } from '../utils/validar.js';

function validarDados(dados) {
  const email = textoOpcional(dados.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('E-mail inválido');
  }
  return {
    nome: textoObrigatorio(dados.nome, 'nome'),
    telefone: textoObrigatorio(dados.telefone, 'telefone'),
    email,
  };
}

export function listar() {
  return tutorRepository.listar();
}

export async function buscar(id) {
  const tutor = await tutorRepository.buscarPorId(idValido(id));
  if (!tutor) throw new AppError('Tutor não encontrado', 404);
  return tutor;
}

export async function criar(dados) {
  return tutorRepository.criar(validarDados(dados));
}

export async function atualizar(id, dados) {
  const tutor = await buscar(id);
  return tutorRepository.atualizar(tutor.id, validarDados(dados));
}

export async function remover(id) {
  const tutor = await buscar(id);
  if (await tutorRepository.contarPets(tutor.id) > 0) {
    throw new AppError('Não é possível excluir: este tutor ainda tem pets cadastrados', 409);
  }
  await tutorRepository.remover(tutor.id);
}
