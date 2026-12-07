import * as petService from '../services/petService.js';

export async function listar(req, res) {
  res.json(await petService.listar());
}

export async function buscar(req, res) {
  res.json(await petService.buscar(req.params.id));
}

export async function criar(req, res) {
  res.status(201).json(await petService.criar(req.body));
}

export async function atualizar(req, res) {
  res.json(await petService.atualizar(req.params.id, req.body));
}

export async function remover(req, res) {
  await petService.remover(req.params.id);
  res.status(204).end();
}
