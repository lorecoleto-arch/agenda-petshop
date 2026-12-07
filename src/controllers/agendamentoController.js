import * as agendamentoService from '../services/agendamentoService.js';

export async function listar(req, res) {
  res.json(await agendamentoService.listar(req.query)); // ?data=2026-09-23&status=agendado
}

export async function buscar(req, res) {
  res.json(await agendamentoService.buscar(req.params.id));
}

export async function criar(req, res) {
  res.status(201).json(await agendamentoService.criar(req.body));
}

export async function alterarStatus(req, res) {
  res.json(await agendamentoService.alterarStatus(req.params.id, req.body.status));
}

export async function resumo(req, res) {
  res.json(await agendamentoService.resumo());
}
