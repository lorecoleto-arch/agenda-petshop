import * as petRepository from '../repositories/petRepository.js';
import * as tutorService from './tutorService.js';
import AppError from '../utils/AppError.js';
import { textoObrigatorio, textoOpcional, umDe, idValido } from '../utils/validar.js';

export const ESPECIES = ['Cachorro', 'Gato'];
export const PORTES = ['P', 'M', 'G'];

async function validarDados(dados) {
  const tutor = await tutorService.buscar(dados.tutor_id); // 404 se o tutor não existir
  return {
    nome: textoObrigatorio(dados.nome, 'nome'),
    especie: umDe(dados.especie, ESPECIES, 'especie'),
    raca: textoOpcional(dados.raca),
    porte: umDe(dados.porte, PORTES, 'porte'),
    tutor_id: tutor.id,
  };
}

export function listar() {
  return petRepository.listar();
}

export async function buscar(id) {
  const pet = await petRepository.buscarPorId(idValido(id));
  if (!pet) throw new AppError('Pet não encontrado', 404);
  return pet;
}

export async function criar(dados) {
  return petRepository.criar(await validarDados(dados));
}

export async function atualizar(id, dados) {
  const pet = await buscar(id);
  return petRepository.atualizar(pet.id, await validarDados(dados));
}

export async function remover(id) {
  const pet = await buscar(id);
  if (await petRepository.contarAgendamentos(pet.id) > 0) {
    throw new AppError('Não é possível excluir: este pet tem histórico de agendamentos', 409);
  }
  await petRepository.remover(pet.id);
}
