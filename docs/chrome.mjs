// node chrome.mjs fotos | node chrome.mjs pdf
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const modo = process.argv[2];
const aqui = import.meta.dirname;
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=9377', `--user-data-dir=${perfil}`, '--window-size=1280,800', 'about:blank']);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let alvo;
for (let i = 0; i < 40 && !alvo; i++) {
  await dormir(250);
  try { alvo = (await (await fetch('http://127.0.0.1:9377/json')).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(alvo.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let n = 0;
const espera = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (espera.has(d.id)) espera.get(d.id)(d.result ?? d); });
const cmd = (method, params = {}) => new Promise((r) => { const id = ++n; espera.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
await cmd('Page.enable');

if (modo === 'fotos') {
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1180, height: 690, deviceScaleFactor: 2, mobile: false });
  await cmd('Page.navigate', { url: 'https://agenda-petshop-theta.vercel.app/' });
  await dormir(4000);
  const foto = async (nome) => fs.writeFileSync(path.join(aqui, nome), Buffer.from((await cmd('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await js(`document.querySelector('#dia-seguinte').click()`);
  await dormir(1500);
  await foto('agenda.png');
  await js(`(() => { const f = document.querySelector('#form-agendamento');
    f.pet_id.value = [...f.pet_id.options].find(o => o.text.startsWith('Bob')).value;
    f.pet_id.dispatchEvent(new Event('change'));
    f.inicio.value = document.querySelector('#filtro-data').value + 'T09:30'; f.requestSubmit(); })()`);
  await dormir(1800);
  await foto('conflito.png');
  console.log(await js(`document.querySelector('#aviso').textContent`));
} else {
  await cmd('Page.navigate', { url: pathToFileURL(path.join(aqui, 'doc.html')).href });
  await dormir(2000);
  const { data } = await cmd('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, generateTaggedPDF: true });
  fs.writeFileSync(path.join(aqui, 'doc.pdf'), Buffer.from(data, 'base64'));
}
await cmd('Browser.close');
ws.close();
chrome.kill();
