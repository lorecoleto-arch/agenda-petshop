// Tela de login e cadastro. A validação aqui é só para ajudar quem digita:
// o servidor valida tudo de novo, porque o front pode ser contornado.
import { api } from './api.js';

const formEntrar = document.querySelector('#form-entrar');
const formCadastrar = document.querySelector('#form-cadastrar');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Quem já está logado vai direto para a agenda
api.eu().then(() => window.location.replace('/')).catch(() => {});

document.querySelectorAll('[data-modo]').forEach((botao) => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('[data-modo]').forEach((b) => b.classList.toggle('ativa', b === botao));
    formEntrar.hidden = botao.dataset.modo !== 'entrar';
    formCadastrar.hidden = botao.dataset.modo !== 'cadastrar';
    (formEntrar.hidden ? formCadastrar : formEntrar).querySelector('input').focus();
  });
});

function mostrarErro(form, mensagem) {
  form.querySelector('[data-erro]').textContent = mensagem;
}

function validar(form) {
  const d = Object.fromEntries(new FormData(form));
  if ('nome' in d && !d.nome.trim()) return 'Informe seu nome';
  if (!EMAIL.test(d.email.trim())) return 'Informe um e-mail válido';
  if (d.senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres';
  if ('confirmar' in d && d.senha !== d.confirmar) return 'As senhas não conferem';
  return null;
}

async function enviar(form, acao) {
  const problema = validar(form);
  if (problema) return mostrarErro(form, problema);
  mostrarErro(form, '');
  const botao = form.querySelector('button[type="submit"]');
  botao.disabled = true;
  try {
    const { nome, email, senha } = Object.fromEntries(new FormData(form));
    await acao({ nome, email: email.trim(), senha });
    window.location.replace('/');
  } catch (e) {
    mostrarErro(form, e.message);
  } finally {
    botao.disabled = false;
  }
}

formEntrar.addEventListener('submit', (e) => { e.preventDefault(); enviar(formEntrar, api.entrar); });
formCadastrar.addEventListener('submit', (e) => { e.preventDefault(); enviar(formCadastrar, api.cadastrar); });
