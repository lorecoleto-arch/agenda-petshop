// Os servidores da nuvem usam UTC. As regras do petshop (8h às 18h, "horário que já passou")
// valem no horário de Brasília, então o fuso é fixado aqui, antes de qualquer data ser criada.
process.env.TZ = 'America/Sao_Paulo';
