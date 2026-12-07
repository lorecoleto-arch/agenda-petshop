# 🐾 Agenda PetShop

Sistema web de agendamento de banho e tosa, publicado na nuvem. Programação para Web II (UNAERP), prof. Thiago Nicola Cajuela Garcia.

**Acesso:** https://agenda-petshop-theta.vercel.app

**Integrantes:** Lorena Coleto (842835) · Leticia Bemfica (843937) · Pedro Henrique Barbosa Martins (843044) · Samuel Jacinto Soares (842870)

| | |
|---|---|
| Servidor | Node.js 24 + Express 5, na Vercel (São Paulo) |
| Banco | PostgreSQL 18, no Neon (São Paulo) |
| Front-end | HTML + CSS + JavaScript puro |
| Arquitetura | rotas → controllers → services → repositories, com API REST |

## Comandos

- `npm install`: instala as dependências
- `npm start`: roda em http://localhost:3000 com um PostgreSQL local embutido (PGlite)
- `npm test`: testes automáticos
- `npm run banco`: cria as tabelas no banco da nuvem, sem apagar dados (precisa do `.env.local`)
- `npm run banco:reset`: **apaga tudo** no banco da nuvem e restaura os dados de exemplo
- `npx vercel deploy --prod`: publica uma nova versão

O arquivo `.env.local` tem a senha do banco: nunca enviar nem publicar.
