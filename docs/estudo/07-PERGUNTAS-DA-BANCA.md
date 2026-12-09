# 07 — Perguntas para praticar

Leia também [arquitetura](01-ARQUITETURA.md), [backend](02-BACKEND.md), [banco](04-BANCO-DE-DADOS.md) e [regras](05-REGRAS-BLACKJACK.md). Responda primeiro sem olhar e depois confira os arquivos indicados.

## Básico

1. **Qual é o objetivo?** Criar contas, entrar em salas e jogar 21 contra o dealer; os créditos são fictícios. Veja [page.tsx](../../frontend/src/app/page.tsx).
2. **Quem são os adversários?** Cada jogador compete individualmente contra o dealer, não contra os demais.
3. **Quais tecnologias compõem o projeto?** Next/React no frontend; Node/Express, MySQL, JWT, Swagger e WebSocket no backend; Deck of Cards API para as cartas.
4. **Que páginas são públicas?** Início, cadastro e login. As páginas do lobby e da sala são protegidas por [proxy.ts](../../frontend/src/proxy.ts).
5. **Como alguém cria uma conta?** O formulário envia nome, e-mail e senha para `POST /usuario`; o backend valida e grava hash em `tb_usuario`.
6. **Como acontece o login?** `POST /login` confere a senha e emite JWT e cookie `token-pfs2`; o contexto busca os dados em `/usuario/me`.
7. **Por que há um cookie HTTP-only?** Para o navegador enviá-lo automaticamente às requisições sem permitir leitura direta pela API JavaScript de cookies. O endpoint também devolve o token no JSON.
8. **Qual o saldo inicial?** 1000 para cada nova participação, conforme `SalaRepository.entrarSala()`.
9. **Quem pode jogar a rodada?** Participante ativo com saldo superior a 10 no início da rodada.
10. **Como entrar em uma sala?** Pelo código numérico no lobby, enviado em `POST /sala/entrar`.
11. **O criador entra automaticamente?** A interface, depois de criar, chama a entrada. `POST /sala` sozinho apenas cria a sala.
12. **Quando o jogo começa?** A entrada chama `entrarNaSala()`, que inicia uma rodada quando necessário e possível.
13. **O que acontece se outro jogador chegar depois?** Aguarda a próxima rodada; a rodada atual já capturou seus participantes.
14. **Que ações o jogador tem?** Pedir carta e parar. A UI as envia por REST e o servidor verifica a vez.
15. **Quanto vale uma figura?** 10; `CartaEntity.valorDaCartaApi()` converte os valores da API.
16. **Quanto vale o ás?** Começa em 11; `MaoBlackjack.calcular()` o reduz para 1 quando necessário para melhorar a mão sem estourar.
17. **Quando o jogador estoura?** Quando seus pontos ultrapassam 21; perde a aposta mesmo se o dealer também estourar.
18. **Qual a regra do dealer?** Comprar até 16 e parar a partir de 17, inclusive soft 17.
19. **O que é natural?** Duas cartas iniciais somando 21; se vencedor, o lucro é 1,5 vez a aposta.
20. **O que é empate?** O lucro líquido é zero; a aposta é devolvida no resultado econômico.

## Intermediário

21. **Como a página de mesa obtém os dados?** `carregarParticipantes()` e `atualizarRodada()` em [sala/[id]/page.tsx](../../frontend/src/app/sala/%5Bid%5D/page.tsx) consultam a API; eventos WebSocket atualizam o estado.
22. **O que faz o Context API?** [auth.tsx](../../frontend/src/contexts/auth.tsx) compartilha usuário, carregamento, erro, login e logout entre componentes.
23. **O que protege as páginas?** `proxy()` consulta o backend antes de permitir `/lobby` e `/sala`; o backend também protege seus próprios endpoints.
24. **Qual a diferença entre REST e WebSocket aqui?** REST executa ações e consultas; o WebSocket nativo informa eventos e estados aos inscritos da sala.
25. **Que biblioteca WebSocket é usada?** `ws` no backend e `WebSocket` nativo no navegador; não é Socket.IO.
26. **Como uma conexão se inscreve?** Envia `{tipo: \"entrar\", salaId}` após autenticar pelo cookie; o servidor consulta se o usuário está ativo na sala.
27. **Como a carta oculta é protegida?** `RodadaBlackjack.obterEstado()` serializa a carta fechada apenas como `{visivel: false}`.
28. **Quem compra as cartas?** `BaralhoService`, pelo backend, usa a Deck of Cards API. Uma rodada recebe um novo código de baralho.
29. **Por que existe `BaralhoLocal`?** Para cenários controlados nos testes; o fluxo normal usa a API externa.
30. **Que tabelas guardam o jogo?** `tb_sala`, `tb_participante`, `tb_rodada`, `tb_aposta`, `tb_turno` e `tb_carta`; usuários ficam em `tb_usuario`.
31. **Como o dealer é representado no banco?** Cartas e turno do dealer usam `par_id` nulo.
32. **Quando se grava uma aposta?** No banco, durante a finalização transacional; até então está na memória da rodada.
33. **Quando o saldo é alterado?** A variação líquida é calculada na rodada e persistida ao final; a aposta não é debitada imediatamente do saldo exibido.
34. **Qual o lucro para aposta 50 numa vitória comum?** +50, saldo final 1050 a partir de 1000; retorno bruto equivalente 100.
35. **Qual o lucro para natural com aposta 50?** +75, saldo final 1075; retorno bruto equivalente 125.
36. **Como a ordem dos turnos é protegida?** `#validarVez()` compara o participante com `#jogadorDaVez()` antes de hit ou stand.
37. **Por que há fila por rodada?** `#executar()` encadeia promessas para serializar ações assíncronas, inclusive compras de cartas.
38. **O que faz `SELECT ... FOR UPDATE`?** Na finalização, bloqueia a linha da rodada enquanto se verifica se já terminou e se gravam os resultados na transação.
39. **Como se evita expor e-mails?** `UsuarioRepository.obterTodos()` retorna somente IDs e nomes de participantes ativos das salas do solicitante.
40. **Como a lista de participantes é protegida?** `ParticipanteController.obterParticipantesSala()` responde 403 se o solicitante não estiver ativo naquela sala.

## Avançado

41. **O que ocorre se o dealer e o jogador tiverem natural?** `resolverResultado()` retorna empate antes de calcular o pagamento de natural.
42. **Um 21 com três cartas é natural?** Não; `ehBlackjack` exige exatamente duas cartas e 21 pontos.
43. **Como são tratados vários ases?** Começam valendo 11 e são reduzidos, um a um, em 10 pontos até o total ser adequado ou não haver mais ases redutíveis.
44. **O que acontece numa falha da API na distribuição?** A fase permanece em apostas; `continuar()` permite tentar novamente. Não se promete recuperação para todo tipo de falha externa.
45. **E se a compra do dealer falhar?** O endpoint `continuar` pode retomar; há teste controlado verificando que o lucro não é aplicado duas vezes.
46. **Como impedir gravação duplicada de resultados?** A promessa de salvamento é compartilhada em memória e o banco bloqueia/verifica `rod_dtfim` antes de persistir.
47. **O que a transação salva?** Apostas, turnos, cartas, variação de saldo e data de fim; em falha ocorre rollback.
48. **O que ocorre ao reiniciar o backend durante a rodada?** O estado em memória é perdido; não há retomada. O participante pode cancelar a rodada interrompida se ela não tiver dados gravados, como descrito no README.
49. **O que ocorre se a conexão cair?** Após 30 segundos sem conexão inscrita do mesmo usuário na sala, a rodada encerra sua participação: remove-o da fase de apostas ou para sua mão; ele continua na sala.
50. **E se outra aba estiver conectada?** O temporizador verifica as conexões ativas e não encerra a participação; uma reinscrição cancela a espera.
51. **Por que o pool ganhou `maxIdle`?** A versão instalada do mysql2 só agenda limpeza de conexões ociosas quando `maxIdle < connectionLimit`; antes os 30 segundos configurados não eram efetivos.
52. **Isso provou a causa de todos os 500?** Não. A falha de configuração e a limpeza corrigida foram verificadas, mas os logs do processo antigo não estavam disponíveis para confirmar a causa de cada 500.
53. **Por que o pool é criado sob demanda?** Evita criar pools e temporizadores para repositórios instanciados mas não utilizados; [database.js](../../backend/database/database.js) inicializa ao acessar `conexao`.
54. **O enunciado especifica aposta mínima de 10?** Não. O código a impõe como escolha adicional; deve ser discutida com a banca se questionada.
55. **Há limite explícito de participantes?** Não no enunciado nem no código de entrada. Um baralho tem 52 cartas, logo mesas grandes podem esgotá-lo; é limitação documentada.
56. **O saldo é mantido quando se sai e volta?** Não: é inserida nova participação com 1000. O enunciado não define claramente persistência entre participações; a política requer decisão.
57. **Há garantia absoluta contra entrada simultânea duplicada?** Não. O código consulta e insere separadamente, sem restrição única específica; um teste concorrente passou, mas não prova ausência de corrida.
58. **O sistema suporta várias instâncias do backend simultaneamente?** A rodada ativa vive no `Map` de um processo; sem sincronização externa, não se deve afirmar suporte distribuído.
59. **Como testar sem alterar tabelas existentes?** `FIPP21_TEST_DB=1` executa [banco.test.js](../../backend/test/banco.test.js) usando tabelas temporárias na própria conexão; exige MySQL acessível.
60. **O esquema local é certamente o original da universidade?** Não foi possível baixar o original sem autenticação; o modelo local e o banco configurado foram examinados, mas a comparação oficial permanece pendente.
