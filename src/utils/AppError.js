// Erro "esperado" da aplicação: carrega junto o status HTTP que deve voltar para o cliente.
// Ex.: throw new AppError('Horário já ocupado', 409)
export default class AppError extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}
