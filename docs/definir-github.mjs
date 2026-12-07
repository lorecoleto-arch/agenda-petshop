// Troca o link provisório do GitHub pelo endereço real no README e na fonte do PDF.
//   node docs/definir-github.mjs https://github.com/usuario/agenda-petshop
import fs from 'node:fs';
import path from 'node:path';

const PROVISORIO = 'https://github.com/SEU-USUARIO/agenda-petshop';
const url = (process.argv[2] ?? '').trim().replace(/\.git$/, '').replace(/\/$/, '');
if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(url)) {
  console.error('Informe o endereço do repositório, ex.: https://github.com/usuario/agenda-petshop');
  process.exit(1);
}
const raiz = path.join(import.meta.dirname, '..');
for (const arquivo of ['README.md', 'docs/doc.html']) {
  const caminho = path.join(raiz, arquivo);
  const texto = fs.readFileSync(caminho, 'utf8');
  fs.writeFileSync(caminho, texto.replaceAll(PROVISORIO, url));
}
console.log(`Link do GitHub definido: ${url}`);
