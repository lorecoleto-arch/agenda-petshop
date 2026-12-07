// Ponto de entrada no computador: sobe o servidor HTTP (na nuvem, a Vercel usa o app.js).
// Diferente do PHP (o Apache executa o script do zero a cada requisição), aqui o processo
// Node fica vivo o tempo todo e atende todas as requisições no mesmo loop de eventos.
import app from './app.js';

const PORTA = process.env.PORT || 3000;

app.listen(PORTA, () => {
  console.log(`Agenda PetShop rodando em http://localhost:${PORTA}`);
});
