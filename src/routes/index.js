// Rotas = o "mapa" da API: qual método HTTP + qual URL chama qual função do controller.
// No MVC em PHP visto em aula isso equivale ao roteador que lê ?controller=...&action=...
import { Router } from 'express';
import * as tutorController from '../controllers/tutorController.js';
import * as petController from '../controllers/petController.js';
import * as servicoController from '../controllers/servicoController.js';
import * as agendamentoController from '../controllers/agendamentoController.js';
import * as saudeController from '../controllers/saudeController.js';
import * as authController from '../controllers/authController.js';
import { exigirLogin } from '../middlewares/autenticar.js';

const rotas = Router();

// ---------- rotas públicas ----------
rotas.get('/saude', saudeController.verificar);
rotas.post('/auth/cadastro', authController.cadastrar);
rotas.post('/auth/login', authController.entrar);

// ---------- daqui para baixo, só com login ----------
rotas.use(exigirLogin);

rotas.get('/auth/me', authController.eu);
rotas.post('/auth/logout', authController.sair);

rotas.get('/tutores', tutorController.listar);
rotas.get('/tutores/:id', tutorController.buscar);
rotas.post('/tutores', tutorController.criar);
rotas.put('/tutores/:id', tutorController.atualizar);
rotas.delete('/tutores/:id', tutorController.remover);

rotas.get('/pets', petController.listar);
rotas.get('/pets/:id', petController.buscar);
rotas.post('/pets', petController.criar);
rotas.put('/pets/:id', petController.atualizar);
rotas.delete('/pets/:id', petController.remover);

rotas.get('/servicos', servicoController.listar);

rotas.get('/agendamentos', agendamentoController.listar);
rotas.get('/agendamentos/resumo', agendamentoController.resumo);
rotas.get('/agendamentos/:id', agendamentoController.buscar);
rotas.post('/agendamentos', agendamentoController.criar);
rotas.patch('/agendamentos/:id/status', agendamentoController.alterarStatus);

export default rotas;
