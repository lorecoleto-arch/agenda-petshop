import * as saudeService from '../services/saudeService.js';

export async function verificar(req, res) {
  res.json(await saudeService.verificar());
}
