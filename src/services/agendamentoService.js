// Aqui está o "coração" do sistema: todas as regras para marcar um horário.
import * as agendamentoRepository from '../repositories/agendamentoRepository.js';
import * as petService from './petService.js';
import * as servicoService from './servicoService.js';
import AppError from '../utils/AppError.js';
import { idValido, textoOpcional, umDe } from '../utils/validar.js';
import { lerDataHora, paraTextoDataHora, somarMinutos } from '../utils/datas.js';

export const HORARIO = { abre: 8, fecha: 18 }; // funcionamento: 08:00 às 18:00, segunda a sábado

// De qual status pode ir para qual. Concluído e cancelado são finais.
const TRANSICOES = {
  agendado: ['concluido', 'cancelado'],
  concluido: [],
  cancelado: [],
};

export async function listar(filtros = {}) {
  const { data, status } = filtros;
  if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) throw new AppError('Filtro "data" deve ser AAAA-MM-DD');
  if (status) umDe(status, Object.keys(TRANSICOES), 'status');
  return agendamentoRepository.listar({ data, status });
}

export async function buscar(id) {
  const agendamento = await agendamentoRepository.buscarPorId(idValido(id));
  if (!agendamento) throw new AppError('Agendamento não encontrado', 404);
  return agendamento;
}

export async function criar(dados) {
  const pet = await petService.buscar(idValido(dados.pet_id, 'pet_id'));
  const servico = await servicoService.buscar(dados.servico_id);

  const inicio = lerDataHora(dados.inicio);
  if (!inicio) throw new AppError('Data/hora inválida. Use AAAA-MM-DDTHH:MM');
  const fim = somarMinutos(inicio, servico.duracao_min);

  // Regra 1: não agenda no passado
  if (inicio <= new Date()) throw new AppError('Não é possível agendar para um horário que já passou');

  // Regra 2: petshop fecha aos domingos
  if (inicio.getDay() === 0) throw new AppError('O petshop não abre aos domingos');

  // Regra 3: o serviço inteiro precisa caber no horário de funcionamento
  const minutosInicio = inicio.getHours() * 60 + inicio.getMinutes();
  const minutosFim = minutosInicio + servico.duracao_min;
  if (minutosInicio < HORARIO.abre * 60 || minutosFim > HORARIO.fecha * 60) {
    throw new AppError(
      `Fora do horário: o serviço "${servico.nome}" leva ${servico.duracao_min} min ` +
      `e precisa acontecer entre ${HORARIO.abre}h e ${HORARIO.fecha}h`
    );
  }

  // Regra 4: só existe um profissional, então dois atendimentos não podem se sobrepor.
  // Esta consulta gera a mensagem amigável; a trava definitiva é a sem_sobreposicao, no banco.
  const textoInicio = paraTextoDataHora(inicio);
  const textoFim = paraTextoDataHora(fim);
  const conflito = await agendamentoRepository.buscarConflito(textoInicio, textoFim);
  if (conflito) {
    throw new AppError(
      `Horário ocupado: ${conflito.pet_nome} (${conflito.servico_nome}) ` +
      `das ${conflito.inicio.slice(11)} às ${conflito.fim.slice(11)}`, 409
    );
  }

  // Regra 5: preço calculado pelo porte e "congelado" no agendamento
  return agendamentoRepository.criar({
    pet_id: pet.id,
    servico_id: servico.id,
    inicio: textoInicio,
    fim: textoFim,
    valor: servicoService.calcularPreco(servico.preco_base, pet.porte),
    observacao: textoOpcional(dados.observacao),
  });
}

export async function alterarStatus(id, novoStatus) {
  const agendamento = await buscar(id);
  umDe(novoStatus, Object.keys(TRANSICOES), 'status');
  if (!TRANSICOES[agendamento.status].includes(novoStatus)) {
    throw new AppError(`Um agendamento "${agendamento.status}" não pode virar "${novoStatus}"`, 409);
  }
  return agendamentoRepository.atualizarStatus(agendamento.id, novoStatus);
}

export async function resumo() {
  const hoje = paraTextoDataHora(new Date()).slice(0, 10);
  return agendamentoRepository.resumo(hoje, hoje.slice(0, 7));
}
