// Gera as evidências e o PDF da documentação usando o Chrome (ou Edge) instalado, sem dependências.
//   node docs/chrome.mjs fotos [url]   tira os prints do sistema publicado (padrão: URL de produção)
//   node docs/chrome.mjs pdf           converte docs/doc.html em docs/documentacao.pdf
// O modo "fotos" cria uma conta de evidência e um tutor de teste; o tutor é excluído no fim (é o print de exclusão).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PRODUCAO = 'https://agenda-petshop-theta.vercel.app';
const modo = process.argv[2];
const base = (process.argv[3] ?? PRODUCAO).replace(/\/$/, '');
const aqui = import.meta.dirname;
const pastaFotos = path.join(aqui, 'evidencias');

const exe = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => fs.existsSync(p));
if (!exe) {
  console.error('Chrome ou Edge não encontrado.');
  process.exit(1);
}

const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=9377', `--user-data-dir=${perfil}`,
  '--no-first-run', '--no-default-browser-check', '--window-size=1280,800',
  ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank']);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 60 && !alvo; i++) {
  await dormir(250);
  try { alvo = (await (await fetch('http://127.0.0.1:9377/json')).json()).find((t) => t.type === 'page'); } catch {}
}
if (!alvo) {
  console.error('Não foi possível abrir o navegador.');
  chrome.kill();
  process.exit(1);
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let n = 0;
const espera = new Map();
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (espera.has(d.id)) espera.get(d.id)(d.result ?? d);
});
const cmd = (method, params = {}) => new Promise((r) => { const id = ++n; espera.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(`Erro na página: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
  return r.result?.value;
};
await cmd('Page.enable');

async function abrir(url) {
  await cmd('Page.navigate', { url });
  await dormir(3500);
}

// Espera até a condição ser verdadeira na página (ou desiste depois de ~10 s)
async function aguardar(condicao, descricao) {
  for (let i = 0; i < 40; i++) {
    if (await js(`Boolean(${condicao})`)) return;
    await dormir(250);
  }
  throw new Error(`Tempo esgotado esperando: ${descricao}`);
}

async function foto(nome) {
  await dormir(350);
  const { data } = await cmd('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(pastaFotos, nome), Buffer.from(data, 'base64'));
  console.log('  print:', nome);
}

// Preenche campos de um formulário disparando os eventos que a página escuta
const preencher = (seletorForm, campos) => js(`(() => {
  const f = document.querySelector(${JSON.stringify(seletorForm)});
  for (const [nome, valor] of Object.entries(${JSON.stringify(campos)})) {
    f.elements[nome].value = valor;
    f.elements[nome].dispatchEvent(new Event('input', { bubbles: true }));
    f.elements[nome].dispatchEvent(new Event('change', { bubbles: true }));
  }
})()`);
const clicar = (seletor) => js(`document.querySelector(${JSON.stringify(seletor)}).click()`);
const enviar = (seletorForm) => js(`document.querySelector(${JSON.stringify(seletorForm)}).requestSubmit()`);
const aviso = () => js(`document.querySelector('#aviso')?.textContent`);

try {
  if (modo === 'fotos') {
    fs.mkdirSync(pastaFotos, { recursive: true });
    await cmd('Emulation.setDeviceMetricsOverride', { width: 1180, height: 690, deviceScaleFactor: 2, mobile: false });
    console.log(`Tirando prints de ${base}`);

    const carimbo = Date.now().toString(36);
    const conta = { nome: 'Evidência Documentação', email: `evidencia.${carimbo}@exemplo.com`, senha: 'Documentacao2026' };

    // 1) Proteção de rota: abrir a agenda sem login manda para a tela de login
    await abrir(`${base}/`);
    await aguardar(`location.pathname.startsWith('/login')`, 'redirecionar para o login');
    await foto('01-login-redirecionado.png');

    // 2) Cadastro de usuário
    await clicar('[data-modo="cadastrar"]');
    await preencher('#form-cadastrar', { nome: conta.nome, email: conta.email, senha: conta.senha, confirmar: conta.senha });
    await foto('02-cadastro-usuario.png');
    await enviar('#form-cadastrar');
    await aguardar(`location.pathname === '/' && document.querySelector('#usuario-nome')?.textContent`, 'entrar após cadastro');

    // 3) Logout e login com a conta criada
    await clicar('#sair');
    await aguardar(`location.pathname.startsWith('/login')`, 'voltar ao login após sair');
    await dormir(800);
    await preencher('#form-entrar', { email: conta.email, senha: 'senha-errada' });
    await enviar('#form-entrar');
    await aguardar(`document.querySelector('#form-entrar [data-erro]').textContent`, 'erro de senha');
    await foto('03-login-senha-errada.png');
    await preencher('#form-entrar', { email: conta.email, senha: conta.senha });
    await foto('04-login.png');
    await enviar('#form-entrar');
    await aguardar(`location.pathname === '/' && document.querySelector('#usuario-nome')?.textContent`, 'entrar');
    await aguardar(`document.querySelector('#tabela-pets tr')`, 'carregar dados');
    await clicar('#dia-seguinte');
    await dormir(1500);
    await foto('05-agenda-logado.png');

    // 4) Listagem de pets e de tutores
    await clicar('[data-aba="pets"]');
    await foto('06-listagem-pets.png');

    // 5) Cadastro de tutor (Create)
    await clicar('[data-aba="tutores"]');
    const tutor = { nome: `Tutor Teste ${carimbo}`, telefone: '(16) 90000-0000', email: 'tutor.teste@exemplo.com' };
    await preencher('#form-tutor', tutor);
    await foto('07-cadastro-tutor-formulario.png');
    await enviar('#form-tutor');
    await aguardar(`[...document.querySelectorAll('#tabela-tutores td')].some(td => td.textContent === ${JSON.stringify(tutor.nome)})`, 'tutor na lista');
    await foto('08-cadastro-tutor-listado.png');
    console.log('  aviso:', await aviso());

    // 6) Edição (Update)
    const linhaDoTutor = `[...document.querySelectorAll('#tabela-tutores tr')].find(tr => tr.textContent.includes(${JSON.stringify(tutor.nome)}))`;
    await js(`${linhaDoTutor}.querySelector('[data-editar]').click()`);
    await dormir(700);
    await js(`window.scrollTo(0, 0)`);
    await preencher('#form-tutor', { telefone: '(16) 98888-7777' });
    await foto('09-edicao-tutor-formulario.png');
    await enviar('#form-tutor');
    await aguardar(`${linhaDoTutor}?.textContent.includes('(16) 98888-7777')`, 'tutor atualizado');
    await foto('10-edicao-tutor-salva.png');
    console.log('  aviso:', await aviso());

    // 7) Exclusão (Delete). O confirm() do navegador é aceito automaticamente pelo script.
    await js(`window.confirm = () => true`);
    await js(`${linhaDoTutor}.querySelector('[data-remover]').click()`);
    await aguardar(`!${linhaDoTutor}`, 'tutor excluído');
    await foto('11-exclusao-tutor.png');
    console.log('  aviso:', await aviso());

    // 8) Regra de negócio: tentativa de agendar num horário ocupado
    await clicar('[data-aba="agenda"]');
    await dormir(500);
    const resultado = await js(`(async () => {
      const lista = [...document.querySelectorAll('#lista-agenda .item-agenda.status-agendado .horario')];
      if (!lista.length) return 'sem agendamentos neste dia';
      const hora = lista[0].firstChild.textContent.trim();
      const f = document.querySelector('#form-agendamento');
      f.inicio.value = document.querySelector('#filtro-data').value + 'T' + hora;
      f.requestSubmit();
      return 'tentou ' + hora;
    })()`);
    console.log('  conflito:', resultado);
    await dormir(1500);
    await foto('12-regra-horario-ocupado.png');

    await clicar('#sair');
    await dormir(1500);
    console.log('Prints salvos em docs/evidencias');
  } else if (modo === 'pdf') {
    await abrir(pathToFileURL(path.join(aqui, 'doc.html')).href);
    const { data } = await cmd('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, generateTaggedPDF: true });
    fs.writeFileSync(path.join(aqui, 'documentacao.pdf'), Buffer.from(data, 'base64'));
    console.log('PDF gerado em docs/documentacao.pdf');
  } else {
    console.log('Use: node docs/chrome.mjs fotos [url]  |  node docs/chrome.mjs pdf');
  }
} catch (erro) {
  console.error('Falhou:', erro.message);
  process.exitCode = 1;
} finally {
  await cmd('Browser.close').catch(() => {});
  ws.close();
  chrome.kill();
}
