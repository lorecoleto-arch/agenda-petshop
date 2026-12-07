// Lógica da tela: busca dados na API e desenha o HTML.
// Repare que as regras de negócio (horário, conflito, preço) NÃO estão aqui: quem decide é o servidor.
// O front só mostra o que o servidor respondeu, inclusive as mensagens de erro.
import { api } from './api.js';

const $ = (seletor) => document.querySelector(seletor);
const moeda = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const PORTE = { P: 'Pequeno', M: 'Médio', G: 'Grande' };

// Evita que um nome como <script> vire código na página (XSS)
const esc = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const hojeISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const estado = { data: hojeISO(), pets: [], tutores: [], servicos: [] };

// ---------------- aviso (toast) ----------------
let temporizador;
function avisar(mensagem, tipo = 'ok') {
  const el = $('#aviso');
  el.textContent = mensagem;
  el.className = `aviso visivel ${tipo}`;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => el.classList.remove('visivel'), tipo === 'erro' ? 5000 : 2800);
}

// Executa uma ação e mostra o erro do servidor, se houver
async function tentar(acao, sucesso) {
  try {
    await acao();
    if (sucesso) avisar(sucesso);
  } catch (e) {
    avisar(e.message, 'erro');
  }
}

// ---------------- abas ----------------
document.querySelectorAll('.aba').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('.aba').forEach((b) => b.classList.toggle('ativa', b === botao));
    document.querySelectorAll('.painel').forEach((p) =>
      p.classList.toggle('ativo', p.id === `aba-${botao.dataset.aba}`));
  });
});

// ---------------- agenda ----------------
async function carregarResumo() {
  const r = await api.resumo();
  $('#resumo').innerHTML = `
    <div class="cartao"><span>Pendentes hoje</span><strong>${r.hoje_pendentes}</strong></div>
    <div class="cartao"><span>Próximos atendimentos</span><strong>${r.proximos}</strong></div>
    <div class="cartao"><span>Concluídos no mês</span><strong>${r.concluidos_mes}</strong></div>
    <div class="cartao destaque"><span>Faturado no mês</span><strong>${moeda(r.faturado_mes)}</strong></div>`;
}

async function carregarAgenda() {
  $('#filtro-data').value = estado.data;
  const lista = await api.agendamentos(estado.data);
  const ul = $('#lista-agenda');
  if (!lista.length) {
    ul.innerHTML = '<li class="vazio">Nenhum atendimento neste dia.</li>';
    return;
  }
  ul.innerHTML = lista.map((a) => `
    <li class="item-agenda status-${a.status}">
      <div class="horario">${a.inicio.slice(11)}<small>até ${a.fim.slice(11)}</small></div>
      <div class="detalhe">
        <strong>${esc(a.pet_nome)} <span class="porte">${a.pet_porte}</span></strong>
        <span>${esc(a.servico_nome)} · ${moeda(a.valor)}</span>
        <small>${esc(a.tutor_nome)} · ${esc(a.tutor_telefone)}</small>
        ${a.observacao ? `<small class="obs">“${esc(a.observacao)}”</small>` : ''}
      </div>
      <div class="acoes">
        ${a.status === 'agendado'
          ? `<button class="btn btn-pequeno" data-status="concluido" data-id="${a.id}">Concluir</button>
             <button class="btn btn-pequeno btn-perigo" data-status="cancelado" data-id="${a.id}">Cancelar</button>`
          : `<span class="selo">${a.status === 'concluido' ? 'Concluído' : 'Cancelado'}</span>`}
      </div>
    </li>`).join('');
}

$('#lista-agenda').addEventListener('click', (e) => {
  const botao = e.target.closest('[data-status]');
  if (!botao) return;
  const status = botao.dataset.status;
  if (status === 'cancelado' && !confirm('Cancelar este agendamento?')) return;
  tentar(async () => {
    await api.alterarStatus(botao.dataset.id, status);
    await Promise.all([carregarAgenda(), carregarResumo()]);
  }, status === 'concluido' ? 'Atendimento concluído' : 'Agendamento cancelado');
});

function mudarDia(dias) {
  const [a, m, d] = estado.data.split('-').map(Number);
  const nova = new Date(a, m - 1, d + dias);
  nova.setMinutes(nova.getMinutes() - nova.getTimezoneOffset());
  estado.data = nova.toISOString().slice(0, 10);
  carregarAgenda();
}
$('#dia-anterior').addEventListener('click', () => mudarDia(-1));
$('#dia-seguinte').addEventListener('click', () => mudarDia(1));
$('#dia-hoje').addEventListener('click', () => { estado.data = hojeISO(); carregarAgenda(); });
$('#filtro-data').addEventListener('change', (e) => { if (e.target.value) { estado.data = e.target.value; carregarAgenda(); } });

const formAg = $('#form-agendamento');

function atualizarPrecoEstimado() {
  const pet = estado.pets.find((p) => p.id == formAg.pet_id.value);
  const servico = estado.servicos.find((s) => s.id == formAg.servico_id.value);
  $('#preco-estimado').innerHTML = pet && servico
    ? `Estimativa: <strong>${moeda(servico.precos[pet.porte])}</strong> · ${servico.duracao_min} min (porte ${PORTE[pet.porte].toLowerCase()})`
    : '';
}
formAg.pet_id.addEventListener('change', atualizarPrecoEstimado);
formAg.servico_id.addEventListener('change', atualizarPrecoEstimado);

formAg.addEventListener('submit', (e) => {
  e.preventDefault();
  const dados = Object.fromEntries(new FormData(formAg));
  tentar(async () => {
    const novo = await api.criarAgendamento(dados);
    formAg.inicio.value = '';
    formAg.observacao.value = '';
    estado.data = novo.inicio.slice(0, 10); // pula para o dia agendado
    await Promise.all([carregarAgenda(), carregarResumo()]);
  }, 'Agendamento criado!');
});

// ---------------- pets ----------------
function preencherSelects() {
  formAg.pet_id.innerHTML = estado.pets.map((p) =>
    `<option value="${p.id}">${esc(p.nome)} (${p.especie}, ${p.porte}) · ${esc(p.tutor_nome)}</option>`).join('');
  formAg.servico_id.innerHTML = estado.servicos.map((s) =>
    `<option value="${s.id}">${esc(s.nome)} · ${s.duracao_min} min</option>`).join('');
  $('#form-pet').tutor_id.innerHTML = estado.tutores.map((t) =>
    `<option value="${t.id}">${esc(t.nome)}</option>`).join('');
  atualizarPrecoEstimado();
}

async function carregarPets() {
  estado.pets = await api.pets();
  $('#tabela-pets').innerHTML = estado.pets.map((p) => `
    <tr>
      <td><strong>${esc(p.nome)}</strong></td>
      <td>${p.especie === 'Gato' ? '🐱' : '🐶'} ${p.especie}</td>
      <td>${esc(p.raca) || '—'}</td>
      <td>${PORTE[p.porte]}</td>
      <td>${esc(p.tutor_nome)}</td>
      <td class="acoes-tabela">
        <button class="btn-link" data-editar="${p.id}">Editar</button>
        <button class="btn-link perigo" data-remover="${p.id}">Excluir</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="6" class="vazio">Nenhum pet cadastrado.</td></tr>';
}

async function carregarTutores() {
  estado.tutores = await api.tutores();
  $('#tabela-tutores').innerHTML = estado.tutores.map((t) => `
    <tr>
      <td><strong>${esc(t.nome)}</strong></td>
      <td>${esc(t.telefone)}</td>
      <td>${esc(t.email) || '—'}</td>
      <td>${t.total_pets}</td>
      <td class="acoes-tabela">
        <button class="btn-link" data-editar="${t.id}">Editar</button>
        <button class="btn-link perigo" data-remover="${t.id}">Excluir</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="5" class="vazio">Nenhum tutor cadastrado.</td></tr>';
}

// Formulário de cadastro/edição reaproveitado por pets e tutores
function ligarCrud({ form, tabela, lista, salvar, remover, nome, recarregar }) {
  const titulo = form.querySelector('h2');
  const botaoCancelar = form.querySelector('[data-cancelar]');

  const limpar = () => {
    form.reset();
    form.id.value = '';
    titulo.textContent = titulo.dataset.titulo;
    botaoCancelar.hidden = true;
  };
  botaoCancelar.addEventListener('click', limpar);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dados = Object.fromEntries(new FormData(form));
    const editando = Boolean(dados.id);
    tentar(async () => {
      await salvar(dados);
      limpar();
      await recarregar();
    }, editando ? `${nome} atualizado` : `${nome} cadastrado`);
  });

  tabela.addEventListener('click', (e) => {
    const editar = e.target.closest('[data-editar]');
    const excluir = e.target.closest('[data-remover]');
    if (editar) {
      const item = lista().find((x) => x.id == editar.dataset.editar);
      Object.entries(item).forEach(([campo, valor]) => {
        if (form.elements[campo]) form.elements[campo].value = valor ?? '';
      });
      titulo.textContent = `Editando ${item.nome}`;
      botaoCancelar.hidden = false;
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (excluir && confirm(`Excluir este ${nome.toLowerCase()}?`)) {
      tentar(async () => {
        await remover(excluir.dataset.remover);
        await recarregar();
      }, `${nome} excluído`);
    }
  });
}

async function recarregarCadastros() {
  await Promise.all([carregarPets(), carregarTutores()]);
  preencherSelects();
}

ligarCrud({
  form: $('#form-pet'), tabela: $('#tabela-pets'), lista: () => estado.pets,
  salvar: api.salvarPet, remover: api.removerPet, nome: 'Pet', recarregar: recarregarCadastros,
});
ligarCrud({
  form: $('#form-tutor'), tabela: $('#tabela-tutores'), lista: () => estado.tutores,
  salvar: api.salvarTutor, remover: api.removerTutor, nome: 'Tutor', recarregar: recarregarCadastros,
});

// ---------------- serviços ----------------
async function carregarServicos() {
  estado.servicos = await api.servicos();
  $('#tabela-servicos').innerHTML = estado.servicos.map((s) => `
    <tr>
      <td><strong>${esc(s.nome)}</strong></td>
      <td>${s.duracao_min} min</td>
      ${['P', 'M', 'G'].map((p) => `<td>${moeda(s.precos[p])}</td>`).join('')}
    </tr>`).join('');
}

// ---------------- sessão ----------------
$('#sair').addEventListener('click', () => tentar(async () => {
  await api.sair();
  window.location.replace('/login.html');
}));

// ---------------- início ----------------
tentar(async () => {
  const usuario = await api.eu(); // sem sessão, o api.js manda para o login
  $('#usuario-nome').textContent = `Olá, ${usuario.nome.split(' ')[0]}`;
  document.body.classList.remove('aguardando-login');
  await Promise.all([carregarServicos(), carregarResumo(), carregarAgenda()]);
  await recarregarCadastros();
});
