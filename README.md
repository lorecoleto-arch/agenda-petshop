# 🐾 Agenda PetShop

Sistema web de agendamento de banho e tosa para petshop, com front-end, API REST, banco PostgreSQL em nuvem e login de usuários.

## 1. Capa e identificação

| | |
|---|---|
| **Sistema** | Agenda PetShop — agenda de banho e tosa |
| **Instituição** | Universidade de Ribeirão Preto — UNAERP |
| **Disciplina** | Programação para Web II |
| **Professor** | Thiago Nicola Cajuela Garcia |
| **Aplicação publicada** | <https://agenda-petshop-theta.vercel.app> |
| **Repositório GitHub** | <https://github.com/lorecoleto-arch/agenda-petshop> |

| Integrante | RA |
|---|---|
| Lorena Coleto | 842835 |
| Leticia Bemfica | 843937 |
| Pedro Henrique Barbosa Martins | 843044 |
| Samuel Jacinto Soares | 842870 |

## 2. Visão geral e escopo

### 2.1 Problema

Petshops pequenos costumam controlar banho e tosa em caderno ou pelo WhatsApp. Isso gera dois atendimentos marcados no mesmo horário, preço diferente para o mesmo serviço dependendo de quem atende e nenhuma visão do que foi feito e faturado no mês. O Agenda PetShop centraliza tutores, pets, serviços e agendamentos, e o próprio servidor impede os erros mais comuns (horário ocupado, fora do expediente, preço calculado na mão).

### 2.2 Público-alvo

Funcionários do petshop (recepção e atendimento), que marcam e acompanham os atendimentos, e o dono, que acompanha o resumo do mês. Todos os usuários logados trabalham sobre a mesma agenda.

### 2.3 Requisitos funcionais (RF)

| Código | Requisito |
|---|---|
| RF01 | Cadastrar usuário com nome, e-mail e senha. |
| RF02 | Fazer login com e-mail e senha e sair (logout); a sessão vale 7 dias. |
| RF03 | Bloquear o acesso às telas e à API de dados para quem não está logado. |
| RF04 | Cadastrar, listar, editar e excluir **tutores** (nome, telefone, e-mail). |
| RF05 | Cadastrar, listar, editar e excluir **pets** (nome, espécie, raça, porte), cada um ligado a um tutor. |
| RF06 | Listar os serviços com duração e preço por porte (P = base, M = +20%, G = +50%). |
| RF07 | Criar agendamento escolhendo pet, serviço e data/hora; o valor é calculado pelo porte e fica gravado. |
| RF08 | Recusar agendamento no passado, aos domingos, fora do horário 8h–18h ou sobreposto a outro. |
| RF09 | Concluir ou cancelar um agendamento (cancelar libera o horário). |
| RF10 | Mostrar a agenda por dia e um resumo: pendentes hoje, próximos, concluídos e faturado no mês. |
| RF11 | Impedir a exclusão de tutor que tem pets e de pet que tem histórico de agendamentos. |

### 2.4 Requisitos não funcionais (RNF)

| Código | Requisito |
|---|---|
| RNF01 | Aplicação pública em HTTPS na Vercel (região São Paulo), sem depender de localhost. |
| RNF02 | Banco PostgreSQL em nuvem (Neon, São Paulo) com conexão criptografada e certificado verificado (`sslmode=verify-full`). |
| RNF03 | Senhas guardadas só como hash **scrypt** com sal aleatório; o token de sessão é guardado no banco só como hash SHA-256. |
| RNF04 | Cookie de sessão `HttpOnly`, `Secure` e `SameSite=Lax` (protege contra roubo via XSS e contra CSRF). |
| RNF05 | Prevenção de SQL Injection: todas as consultas usam parâmetros (`$1, $2…`), nunca concatenação de texto do usuário. |
| RNF06 | Prevenção de XSS: o front escapa todo texto vindo do banco antes de colocar no HTML. |
| RNF07 | Validação nos dois lados: HTML5 + JavaScript no front e validação completa nos *services* do back-end. |
| RNF08 | Tabelas e colunas em `snake_case`, chave primária `id` e chaves estrangeiras `<tabela>_id`. |
| RNF09 | Nenhuma credencial no repositório: a senha do banco fica no `.env.local` (ignorado pelo Git) e nas variáveis da Vercel. |
| RNF10 | Regras de horário no fuso de Brasília, mesmo com o servidor em UTC. |
| RNF11 | Interface responsiva (computador e celular). |
| RNF12 | Testes automatizados da API (`npm test`, 23 testes) cobrindo regras de negócio, CRUD, validação e autenticação. |

## 3. Arquitetura do sistema

### 3.1 Diagrama

![Diagrama de arquitetura](docs/arquitetura.svg)

O navegador carrega as páginas (`login.html`, `index.html`) pela CDN da Vercel. Depois disso, toda ação da tela vira uma chamada `fetch` para `/api/...` em JSON. Na função Node.js da Vercel, o Express passa a requisição pelas camadas abaixo; só a camada *repositories* escreve SQL, e só o `config/database.js` conversa com o PostgreSQL no Neon.

| Camada (MVC) | Pasta | Responsabilidade |
|---|---|---|
| View | `public/` | HTML, CSS e JavaScript da tela. Não tem regra de negócio: mostra o que a API responde. |
| Controller | `src/routes/` | Mapa da API: método HTTP + URL → função do controller. Separa rotas públicas das protegidas. |
| Controller | `src/middlewares/` | `autenticar.js` exige sessão válida (401 sem login); `tratarErros.js` transforma erros em JSON. |
| Controller | `src/controllers/` | Lê a requisição (parâmetros, corpo), chama o service e devolve status HTTP + JSON. |
| Model | `src/services/` | Regras de negócio e validação (horário, conflito, preço, senha, sessão). Não conhece HTTP nem SQL. |
| Model | `src/repositories/` | Único lugar com SQL. Consultas sempre parametrizadas. |

### 3.2 Estrutura de diretórios

```
agenda-petshop/
├── database/
│   └── schema.sql            estrutura do banco usada pelo sistema
├── docs/
│   ├── schema.sql            cópia do schema para importação manual (igual ao de database/)
│   ├── arquitetura.svg       diagrama de arquitetura
│   ├── der.svg               diagrama entidade-relacionamento
│   ├── doc.html              fonte do PDF da documentação
│   ├── documentacao.pdf      esta documentação em PDF
│   ├── evidencias/           prints do sistema publicado
│   └── chrome.mjs            gera os prints e o PDF
├── public/                   VIEW (front-end estático)
│   ├── index.html            agenda, pets, tutores e serviços (exige login)
│   ├── login.html            entrar e criar conta
│   ├── css/style.css
│   └── js/
│       ├── api.js            única porta de saída para a API (fetch + JSON)
│       ├── app.js            tela principal
│       └── login.js          tela de login/cadastro
├── scripts/
│   └── preparar-banco.js     cria as tabelas e os dados de exemplo (npm run banco)
├── src/
│   ├── app.js                monta o Express (middlewares, rotas, estáticos)
│   ├── server.js             sobe o servidor no computador (npm start)
│   ├── config/               conexão com o banco, fuso horário, dados de exemplo
│   ├── routes/index.js       todas as rotas da API
│   ├── middlewares/          autenticar.js, tratarErros.js
│   ├── controllers/          auth, tutor, pet, servico, agendamento, saude
│   ├── services/             regras de negócio de cada entidade
│   ├── repositories/         SQL de cada tabela
│   └── utils/                validação, datas, hash de senha, AppError
├── tests/api.test.js         testes automatizados (npm test)
├── .env.example              modelo das variáveis de ambiente (sem segredos)
├── package.json
└── vercel.json               região e cabeçalhos de segurança da Vercel
```

## 4. Modelagem do banco de dados

### 4.1 Diagrama entidade-relacionamento

![DER](docs/der.svg)

Relacionamentos: **tutores 1:N pets**, **pets 1:N agendamentos**, **servicos 1:N agendamentos** e **usuarios 1:N sessoes**. O script completo está em [`docs/schema.sql`](docs/schema.sql).

### 4.2 Dicionário de dados

Todas as chaves primárias são `INTEGER GENERATED ALWAYS AS IDENTITY` (número gerado pelo banco).

**usuarios** — pessoas que podem entrar no sistema

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INTEGER | PK, NOT NULL | Identificador |
| nome | TEXT | NOT NULL | Nome do usuário |
| email | TEXT | NOT NULL, UNIQUE | E-mail de login (gravado em minúsculas) |
| senha_hash | TEXT | NOT NULL | Hash scrypt com sal: `scrypt$<sal>$<hash>` |
| criado_em | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Data do cadastro |

**sessoes** — logins ativos

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INTEGER | PK, NOT NULL | Identificador |
| usuario_id | INTEGER | FK → usuarios.id, NOT NULL, ON DELETE CASCADE | Dono da sessão |
| token_hash | TEXT | NOT NULL, UNIQUE | SHA-256 do token que está no cookie |
| criado_em | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Momento do login |
| expira_em | TIMESTAMP | NOT NULL | Fim da validade (login + 7 dias) |

**tutores** — donos dos pets

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INTEGER | PK, NOT NULL | Identificador |
| nome | TEXT | NOT NULL | Nome do tutor |
| telefone | TEXT | NOT NULL | Telefone de contato |
| email | TEXT | — (opcional) | E-mail de contato |

**pets**

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INTEGER | PK, NOT NULL | Identificador |
| nome | TEXT | NOT NULL | Nome do pet |
| especie | TEXT | NOT NULL, CHECK ('Cachorro', 'Gato') | Espécie |
| raca | TEXT | — (opcional) | Raça |
| porte | TEXT | NOT NULL, CHECK ('P', 'M', 'G') | Porte: define o preço |
| tutor_id | INTEGER | FK → tutores.id, NOT NULL, ON DELETE RESTRICT | Tutor dono do pet |

**servicos**

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INTEGER | PK, NOT NULL | Identificador |
| nome | TEXT | NOT NULL | Nome do serviço |
| preco_base | NUMERIC(10,2) | NOT NULL | Preço para porte P |
| duracao_min | INTEGER | NOT NULL | Duração em minutos |

**agendamentos**

| Coluna | Tipo | Restrições | Descrição |
|---|---|---|---|
| id | INTEGER | PK, NOT NULL | Identificador |
| pet_id | INTEGER | FK → pets.id, NOT NULL, ON DELETE RESTRICT | Pet atendido |
| servico_id | INTEGER | FK → servicos.id, NOT NULL | Serviço realizado |
| inicio | TIMESTAMP | NOT NULL | Início (horário de Brasília) |
| fim | TIMESTAMP | NOT NULL, CHECK (fim > inicio) | Fim (início + duração do serviço) |
| valor | NUMERIC(10,2) | NOT NULL | Preço congelado no momento do agendamento |
| status | TEXT | NOT NULL, DEFAULT 'agendado', CHECK ('agendado', 'concluido', 'cancelado') | Situação |
| observacao | TEXT | — (opcional) | Observação livre |

Restrição extra em **agendamentos**: `sem_sobreposicao EXCLUDE USING gist (tsrange(inicio, fim) WITH &&) WHERE (status = 'agendado')`. Mesmo que duas pessoas agendem no mesmo instante, o banco recusa o segundo horário sobreposto.

## 5. Documentação de rotas / endpoints

Base: `https://agenda-petshop-theta.vercel.app`. A API recebe e devolve JSON. Erros sempre vêm como `{ "erro": "mensagem" }`. "Login" = exige o cookie `sessao` (ou o cabeçalho `Authorization: Bearer <token>`); sem ele a resposta é **401**.

### 5.1 Páginas

| Método | Rota | Login | Resposta |
|---|---|---|---|
| GET | `/login.html` | Não | Tela de entrar / criar conta |
| GET | `/` | Sim* | Tela principal (agenda, pets, tutores, serviços) |

\* A página é estática; ao abrir, ela chama `GET /api/auth/me` e, sem sessão, redireciona para `/login.html`. Os dados só saem da API para quem está logado.

### 5.2 Autenticação

| Método | Rota | Login | Parâmetros | Resposta esperada |
|---|---|---|---|---|
| POST | `/api/auth/cadastro` | Não | corpo: `nome`, `email`, `senha` (8–72 caracteres) | **201** `{id, nome, email}` + cookie de sessão · 400 dados inválidos · 409 e-mail já cadastrado |
| POST | `/api/auth/login` | Não | corpo: `email`, `senha` | **200** `{id, nome, email}` + cookie de sessão · 401 e-mail ou senha incorretos |
| GET | `/api/auth/me` | Sim | — | **200** `{id, nome, email}` do usuário logado |
| POST | `/api/auth/logout` | Sim | — | **204** sessão apagada no banco e cookie removido |

### 5.3 Tutores

| Método | Rota | Login | Parâmetros | Resposta esperada |
|---|---|---|---|---|
| GET | `/api/tutores` | Sim | — | **200** lista de tutores com `total_pets` |
| GET | `/api/tutores/:id` | Sim | `id` na URL | **200** tutor · 400 id inválido · 404 não encontrado |
| POST | `/api/tutores` | Sim | corpo: `nome`, `telefone`, `email` (opcional) | **201** tutor criado · 400 dados inválidos |
| PUT | `/api/tutores/:id` | Sim | `id` + corpo igual ao POST | **200** tutor atualizado · 400 · 404 |
| DELETE | `/api/tutores/:id` | Sim | `id` na URL | **204** excluído · 404 · 409 tutor ainda tem pets |

### 5.4 Pets

| Método | Rota | Login | Parâmetros | Resposta esperada |
|---|---|---|---|---|
| GET | `/api/pets` | Sim | — | **200** lista de pets com `tutor_nome` e `tutor_telefone` |
| GET | `/api/pets/:id` | Sim | `id` na URL | **200** pet · 400 · 404 |
| POST | `/api/pets` | Sim | corpo: `nome`, `especie` (Cachorro/Gato), `raca` (opcional), `porte` (P/M/G), `tutor_id` | **201** pet criado · 400 · 404 tutor não existe |
| PUT | `/api/pets/:id` | Sim | `id` + corpo igual ao POST | **200** pet atualizado · 400 · 404 |
| DELETE | `/api/pets/:id` | Sim | `id` na URL | **204** excluído · 404 · 409 pet tem agendamentos |

### 5.5 Serviços e agendamentos

| Método | Rota | Login | Parâmetros | Resposta esperada |
|---|---|---|---|---|
| GET | `/api/servicos` | Sim | — | **200** serviços com `precos: {P, M, G}` |
| GET | `/api/agendamentos` | Sim | query opcional: `data` (AAAA-MM-DD), `status` | **200** lista com pet, tutor e serviço · 400 filtro inválido |
| GET | `/api/agendamentos/resumo` | Sim | — | **200** `{hoje_pendentes, proximos, concluidos_mes, faturado_mes}` |
| GET | `/api/agendamentos/:id` | Sim | `id` na URL | **200** agendamento · 400 · 404 |
| POST | `/api/agendamentos` | Sim | corpo: `pet_id`, `servico_id`, `inicio` (AAAA-MM-DDTHH:MM), `observacao` (opcional) | **201** agendamento com `valor` calculado · 400 passado/domingo/fora do horário · 404 · 409 horário ocupado |
| PATCH | `/api/agendamentos/:id/status` | Sim | `id` + corpo: `status` (concluido/cancelado) | **200** agendamento atualizado · 409 transição não permitida |

### 5.6 Monitoramento

| Método | Rota | Login | Resposta esperada |
|---|---|---|---|
| GET | `/api/saude` | Não | **200** `{status: "ok", ambiente, banco, horario_brasilia}`: confirma que o servidor e o banco respondem |

## 6. Guia de implantação (deploy)

**Pré-requisitos:** Node.js 24, Git, conta gratuita na [Vercel](https://vercel.com) e no [Neon](https://neon.tech).

1. **Baixar o código**
    ```bash
    git clone https://github.com/lorecoleto-arch/agenda-petshop.git
    cd agenda-petshop
    npm install
    ```
2. **Criar o banco na nuvem.** No Neon, crie um projeto (região *AWS São Paulo*) e copie a *connection string* (`postgresql://...?sslmode=require`).
3. **Importar o `schema.sql`.** Escolha uma das formas (todas são seguras para rodar de novo, porque usam `IF NOT EXISTS`):
    - no painel do Neon, abra **SQL Editor**, cole o conteúdo de `docs/schema.sql` e clique em **Run**; ou
    - pelo terminal: `psql "postgresql://...?sslmode=require" -f docs/schema.sql`; ou
    - com o projeto: crie o `.env.local` (passo 4) e rode `npm run banco` (cria as tabelas e os dados de exemplo).
4. **Configurar as variáveis de ambiente.**
    - No computador: copie `.env.example` para `.env.local` e preencha `DATABASE_URL`. O `.env.local` nunca vai para o GitHub (está no `.gitignore`).
    - Na Vercel: **Project → Settings → Environment Variables**, crie `DATABASE_URL` com a mesma connection string (ou use a integração Neon da Vercel, que cria a variável sozinha).
5. **Testar no computador (opcional).**
    ```bash
    npm test     # 23 testes automáticos com um PostgreSQL em memória
    npm start    # http://localhost:3000
    ```
    Sem `DATABASE_URL`, o `npm start` usa um PostgreSQL embutido (PGlite) com dados de exemplo e o usuário `demo@petshop.com` / `petshop123`.
6. **Publicar na Vercel.** Escolha uma das formas:
    - pelo site: **Add New → Project**, importe o repositório do GitHub, deixe *Framework Preset* = **Other**, sem comando de build, e clique em **Deploy**. Cada `git push` na branch `main` publica de novo; ou
    - pelo terminal: `npx vercel link` (uma vez) e depois `npx vercel deploy --prod`.

    A Vercel reconhece o Express pelo `src/app.js`, serve a pasta `public/` pela CDN e usa a região `gru1` (São Paulo) definida no `vercel.json`. Na primeira requisição, o servidor cria as tabelas que faltarem (por exemplo, `usuarios` e `sessoes`) sem apagar dados.
7. **Conferir.** Abra `https://<seu-projeto>.vercel.app/api/saude`: a resposta deve ser `{"status":"ok", ...}`. Depois abra a página principal, crie uma conta e use o sistema.

## 7. Evidências de funcionamento

Prints tirados do sistema publicado em <https://agenda-petshop-theta.vercel.app> (gerados com `node docs/chrome.mjs fotos`).

**Proteção de rota: abrir o sistema sem login leva à tela de login**
![Login](docs/evidencias/01-login-redirecionado.png)

**Cadastro de usuário**
![Cadastro de usuário](docs/evidencias/02-cadastro-usuario.png)

**Login com senha errada é recusado**
![Senha errada](docs/evidencias/03-login-senha-errada.png)

**Login com a conta criada**
![Login](docs/evidencias/04-login.png)

**Agenda depois do login (nome do usuário e botão Sair no topo)**
![Agenda](docs/evidencias/05-agenda-logado.png)

**Listagem de pets**
![Listagem de pets](docs/evidencias/06-listagem-pets.png)

**Cadastro de tutor: formulário preenchido**
![Cadastro de tutor](docs/evidencias/07-cadastro-tutor-formulario.png)

**Cadastro de tutor: tutor aparece na listagem**
![Tutor cadastrado](docs/evidencias/08-cadastro-tutor-listado.png)

**Edição de tutor: formulário em modo edição**
![Edição](docs/evidencias/09-edicao-tutor-formulario.png)

**Edição de tutor: telefone atualizado na listagem**
![Edição salva](docs/evidencias/10-edicao-tutor-salva.png)

**Exclusão de tutor: some da listagem**
![Exclusão](docs/evidencias/11-exclusao-tutor.png)

**Regra de negócio: o servidor recusa horário já ocupado**
![Horário ocupado](docs/evidencias/12-regra-horario-ocupado.png)
