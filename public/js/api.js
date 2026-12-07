// Única porta de saída do front para o back-end.
// Toda conversa é JSON via fetch; se o servidor responder erro, a mensagem dele vira uma exceção.
async function requisitar(metodo, url, corpo) {
  const resposta = await fetch(`/api${url}`, {
    method: metodo,
    headers: corpo ? { 'Content-Type': 'application/json' } : {},
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  // Sessão ausente ou vencida: volta para a tela de login
  if (resposta.status === 401 && !window.location.pathname.startsWith('/login')) {
    window.location.replace('/login.html');
    throw new Error('Faça login para continuar');
  }
  if (resposta.status === 204) return null;
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || 'Erro inesperado');
  return dados;
}

export const api = {
  cadastrar: (dados) => requisitar('POST', '/auth/cadastro', dados),
  entrar: (dados) => requisitar('POST', '/auth/login', dados),
  sair: () => requisitar('POST', '/auth/logout'),
  eu: () => requisitar('GET', '/auth/me'),

  resumo: () => requisitar('GET', '/agendamentos/resumo'),
  agendamentos: (data) => requisitar('GET', `/agendamentos?data=${encodeURIComponent(data)}`),
  criarAgendamento: (dados) => requisitar('POST', '/agendamentos', dados),
  alterarStatus: (id, status) => requisitar('PATCH', `/agendamentos/${id}/status`, { status }),

  pets: () => requisitar('GET', '/pets'),
  salvarPet: (dados) => dados.id
    ? requisitar('PUT', `/pets/${dados.id}`, dados)
    : requisitar('POST', '/pets', dados),
  removerPet: (id) => requisitar('DELETE', `/pets/${id}`),

  tutores: () => requisitar('GET', '/tutores'),
  salvarTutor: (dados) => dados.id
    ? requisitar('PUT', `/tutores/${dados.id}`, dados)
    : requisitar('POST', '/tutores', dados),
  removerTutor: (id) => requisitar('DELETE', `/tutores/${id}`),

  servicos: () => requisitar('GET', '/servicos'),
};
