-- Estrutura do banco PostgreSQL. Pode rodar de novo sem apagar nada (IF NOT EXISTS).
-- Padrão de nomes: tabelas e colunas em snake_case, chave primária "id" e chaves estrangeiras "<tabela>_id".

-- Usuários do sistema (funcionários do petshop). A senha nunca é guardada: só o hash scrypt com sal.
CREATE TABLE IF NOT EXISTS usuarios (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  senha_hash  TEXT NOT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Sessões de login. O navegador guarda o token num cookie HttpOnly; o banco guarda só o hash SHA-256 dele.
CREATE TABLE IF NOT EXISTS sessoes (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_em   TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS tutores (
  id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome      TEXT NOT NULL,
  telefone  TEXT NOT NULL,
  email     TEXT
);

CREATE TABLE IF NOT EXISTS pets (
  id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome      TEXT NOT NULL,
  especie   TEXT NOT NULL CHECK (especie IN ('Cachorro', 'Gato')),
  raca      TEXT,
  porte     TEXT NOT NULL CHECK (porte IN ('P', 'M', 'G')),
  tutor_id  INTEGER NOT NULL REFERENCES tutores(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS servicos (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome         TEXT NOT NULL,
  preco_base   NUMERIC(10,2) NOT NULL,
  duracao_min  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS agendamentos (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pet_id      INTEGER NOT NULL REFERENCES pets(id) ON DELETE RESTRICT,
  servico_id  INTEGER NOT NULL REFERENCES servicos(id),
  inicio      TIMESTAMP NOT NULL,      -- horário de Brasília
  fim         TIMESTAMP NOT NULL,
  valor       NUMERIC(10,2) NOT NULL,  -- preço congelado no momento do agendamento
  status      TEXT NOT NULL DEFAULT 'agendado'
              CHECK (status IN ('agendado', 'concluido', 'cancelado')),
  observacao  TEXT,
  CHECK (fim > inicio),
  -- Trava da regra 4: mesmo que duas pessoas agendem no mesmo instante,
  -- o banco recusa o segundo atendimento que se sobrepõe.
  CONSTRAINT sem_sobreposicao
    EXCLUDE USING gist (tsrange(inicio, fim) WITH &&) WHERE (status = 'agendado')
);
