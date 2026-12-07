import * as servicoRepository from '../repositories/servicoRepository.js';
import AppError from '../utils/AppError.js';
import { idValido } from '../utils/validar.js';

// Regra de negócio: o preço final depende do porte do pet
export const MULTIPLICADOR_PORTE = { P: 1, M: 1.2, G: 1.5 };

export async function listar() {
  return (await servicoRepository.listar()).map((s) => ({
    ...s,
    precos: Object.fromEntries(
      Object.keys(MULTIPLICADOR_PORTE).map((porte) => [porte, calcularPreco(s.preco_base, porte)])
    ),
  }));
}

export async function buscar(id) {
  const servico = await servicoRepository.buscarPorId(idValido(id, 'servico_id'));
  if (!servico) throw new AppError('Serviço não encontrado', 404);
  return servico;
}

export function calcularPreco(precoBase, porte) {
  return Math.round(precoBase * MULTIPLICADOR_PORTE[porte] * 100) / 100;
}
