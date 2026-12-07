import * as servicoService from '../services/servicoService.js';

export async function listar(req, res) {
  res.json(await servicoService.listar());
}
