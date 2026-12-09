# 08 — Roteiro de apresentação

## Preparação

- [ ] Confirmar Node.js, dependências instaladas, MySQL acessível e `.env` configurado sem revelar suas credenciais.
- [ ] Comparar [banco.sql](../../backend/database/banco.sql) ao modelo oficial quando o acesso da universidade estiver disponível. Não executar scripts em banco com dados existentes sem conferência e backup.
- [ ] Confirmar os status `Parou`, `Empatou`, `Blackjack` em `tb_turno`; o SQL local para instalação nova já os inclui.
- [ ] Verificar acesso à Deck of Cards API e `FRONTEND_ORIGIN` para a origem real do navegador.
- [ ] Iniciar uma instância do backend em `backend` com `npm start`; iniciar o frontend em `frontend` com `npm run dev`. Evitar portas já ocupadas e processos antigos; não matar processos de terceiros.
- [ ] Abrir `/docs` e a página inicial; verificar console/logs. Usar dois perfis de navegador diferentes e contas exclusivas de apresentação.
- [ ] Executar `npm test` no backend; para testar o MySQL temporário, no PowerShell: `$env:FIPP21_TEST_DB = "1"; npm test`. No frontend executar `npm run typecheck`, `npm run lint` e `npm run build` em ambiente que não compartilhe `.next` com servidor em execução.
- [ ] Memorizar as limitações em [09-ALTERACOES-FINAIS.md](09-ALTERACOES-FINAIS.md); não prometer recuperação automática após reinício.

## Demonstração

1. Mostrar a página institucional, entrar em cadastro e criar as duas contas em perfis independentes; mostrar login.
2. No usuário A, criar sala e mostrar seu código e a fase de aposta inicial. No usuário B, entrar pelo código: ele aguarda a próxima rodada porque A já iniciou a primeira.
3. Aposta de A e finalize sua mão com hit ou stand. Mostrar dealer, carta oculta antes do fim e resultado. O valor das cartas é aleatório.
4. Iniciar a próxima rodada com ambos ativos. Fazer apostas diferentes; demonstrar que apenas o jogador da vez pode agir. Usar hit e stand conforme as cartas permitirem. Mostrar atualização de cartas/turno ao vivo no outro perfil.
5. Mostrar dealer comprando até 16 e parando a partir de 17 **se as cartas daquela rodada permitirem observar**. Caso não permitam, explicar a regra em `RegrasBlackjack.dealerDeveComprar()` e os testes controlados, sem fingir ter observado.
6. Mostrar o resultado individual e explicar saldo líquido. O natural é aleatório: se não ocorrer, mostrar o teste controlado e o cálculo de aposta 50 → lucro 75.
7. Mostrar saída da sala, lista de salas do criador, logout e redirecionamento de página privada. Mostrar Swagger em `/docs`.
8. Se houver tempo, mostrar em `banco.sql` que `par_id` é nulo para dealer e no `BlackjackRepository.finalizarRodada()` onde se gravam aposta, cartas, turno e saldo.

## Alternativas em caso de falha

- **API externa indisponível:** conferir conexão. Uma entrada pode ter sido concluída mesmo com início da rodada falhando; a mensagem informa o participante. Consultar a sala e tentar `continuar` ou iniciar a rodada conforme o erro, sem criar contas repetidamente.
- **MySQL indisponível ou 500:** verificar logs e configuração, não expor `.env`; confirmar que a instância em uso é a atual. A limpeza de conexões ociosas foi corrigida, mas a origem específica dos erros da instância antiga não foi comprovada.
- **WebSocket caiu:** aguardar a reconexão automática; antes de 30 segundos o usuário pode retomar. Após esse prazo a mão pode ter parado e ele continua na sala para a próxima rodada.
- **Backend reiniciado:** não alegar retomada da rodada; usar o procedimento de cancelamento documentado no README somente nas condições permitidas.
- **Resultado aleatório não aparece:** apresentar testes determinísticos de blackjack e o teste MySQL em tabelas temporárias. Não modificar cartas ou dados de produção para forçar um resultado.
