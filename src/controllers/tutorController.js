// Controller = tradutor entre HTTP e o service.
// Lê req (parâmetros, corpo), chama o service e devolve o status + JSON. Nenhuma regra de negócio aqui.
import * as tutorService from '../services/tutorService.js';

export async function listar(req, res) {
  res.json(await tutorService.listar());
}

export async function buscar(req, res) {
  res.json(await tutorService.buscar(req.params.id));
}

export async function criar(req, res) {
  res.status(201).json(await tutorService.criar(req.body));
}

export async function atualizar(req, res) {
  res.json(await tutorService.atualizar(req.params.id, req.body));
}

export async function remover(req, res) {
  await tutorService.remover(req.params.id);
  res.status(204).end();
}
