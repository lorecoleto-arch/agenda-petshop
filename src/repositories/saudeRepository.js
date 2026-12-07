import { consultarUm } from '../config/database.js';

export async function versaoDoBanco() {
  return (await consultarUm("SELECT current_setting('server_version') AS versao")).versao;
}
