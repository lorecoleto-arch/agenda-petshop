// Monta a aplicação Express: middlewares globais, arquivos estáticos (front) e rotas da API.
// Na nuvem a Vercel importa este arquivo; no computador quem chama é o server.js.
import './config/fuso.js';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import rotas from './routes/index.js';
import { tratarErros, rotaNaoEncontrada } from './middlewares/tratarErros.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');

app.use(express.json()); // transforma o corpo JSON da requisição em req.body

// Mostra cada chamada da API no terminal (na nuvem, aparece nos logs da Vercel)
app.use((req, res, next) => {
  req.body ??= {};
  const inicio = Date.now();
  res.on('finish', () => {
    if (req.originalUrl.startsWith('/api')) {
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - inicio}ms)`);
    }
  });
  next();
});

app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api', rotas);                                        // API REST (JSON)
app.use('/api', rotaNaoEncontrada);                            // /api/... que não existe
app.use(express.static(path.join(__dirname, '..', 'public'))); // View (na Vercel, a CDN entrega a pasta public)
app.use(tratarErros);                                          // sempre por último

export default app;
