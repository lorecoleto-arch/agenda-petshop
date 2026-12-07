// npm run banco        cria tabelas e dados de exemplo, sem apagar nada
// npm run banco:reset  APAGA tudo e recria os dados de exemplo com as datas de hoje
import '../src/config/fuso.js';
import { obterConexao } from '../src/config/database.js';
import { apagarTabelas, criarTabelas, popularDadosDeExemplo } from '../src/config/dados.js';

const banco = await obterConexao();
if (process.argv.includes('--reset')) await apagarTabelas(banco);
await criarTabelas(banco);
const inseriu = await popularDadosDeExemplo(banco);
console.log(inseriu
  ? 'Tabelas criadas e dados de exemplo inseridos.'
  : 'Tabelas conferidas; os dados existentes foram mantidos.');
await banco.fechar();
