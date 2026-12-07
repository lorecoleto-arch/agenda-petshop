// Tratamento centralizado de erros: nenhum controller precisa de try/catch.
// O Express 5 também manda para cá os erros das funções async.
import AppError from '../utils/AppError.js';

// Códigos do PostgreSQL: o banco é a última barreira quando duas pessoas agem no mesmo instante
const ERROS_DO_BANCO = {
  '23P01': 'Horário ocupado: outra pessoa acabou de agendar neste horário',
  '23503': 'Este registro está ligado a outro, então a operação não pode ser feita',
  '23505': 'Já existe um registro com este valor',
};

export function rotaNaoEncontrada(req, res) {
  res.status(404).json({ erro: `Rota ${req.method} ${req.originalUrl} não existe` });
}

export function tratarErros(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ erro: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  if (ERROS_DO_BANCO[err.code]) {
    return res.status(409).json({ erro: ERROS_DO_BANCO[err.code] });
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno no servidor' });
}
