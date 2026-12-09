# Auditoria técnica e funcional — FIPP21

Data: 08/12/2026. Escopo: diagnóstico; nenhuma regra de produção foi alterada.

## Resumo executivo

**O projeto não está pronto para entrega.** O backend executado isoladamente completou duas rodadas com MySQL e Deck of Cards API reais, mas o ambiente já aberto apresentou erros HTTP 500 em cadastro, login e criação de sala. Também foi reproduzida a reinicialização do saldo ao sair e voltar à mesma sala. Há exposição de dados de outras salas e usuários autenticados, além de uma migração referenciada que não está no repositório.

**Conformidade estrita: 8/28 grupos obrigatórios totalmente aprovados (28,6%).** O denominador é a matriz M01–M28 abaixo; cada grupo tem o mesmo peso apenas para este indicador, não para uma nota acadêmica. A aprovação corresponde aos casos efetivamente verificados, não garante ausência de falhas. Os outros 20 grupos estão parcialmente atendidos; nenhum foi classificado como totalmente não implementado. Um grupo parcial pode conter um problema reprovado. O percentual é conservador e não equivale à porcentagem de funcionalidades implementadas.

**Contagem controlada de testes:** 36 resultados: 34 aprovados, 1 reprovado e 1 bloqueado. Essa contagem inclui uma execução dos 13 testes Node com MySQL habilitado (12 aprovados e 1 reprovado), 19 verificações determinísticas adicionais, typecheck, lint e duas tentativas de build isolado (webpack aprovado; Turbopack bloqueado pela montagem de dependências). A execução padrão adicional de `npm test` teve 12 aprovados e 1 ignorado e não é somada novamente. As sondagens HTTP, navegador e WebSocket abaixo são evidências adicionais, não integrantes dessa contagem. Os 28 grupos obrigatórios foram ao menos parcialmente examinados; **0 grupos obrigatórios ficaram inteiramente não testados**. Há **18 cenários complementares não testados ou bloqueados**, enumerados em N01–N18; testes parciais não comprovam o requisito inteiro.

### Ambiente e metodologia

- Enunciado textual fornecido pelo solicitante; o script/modelo original da universidade exige autenticação e não pôde ser comparado. O [banco.sql](backend/database/banco.sql) do projeto foi examinado, mas não é prova de equivalência ao original.
- Node 26.14.0 e npm 11.5.2; dependências já instaladas. Não houve reinstalação. TypeScript e ESLint passaram.
- A aplicação já existente em `localhost:3000`/`:5000` foi testada sem reiniciar seus processos. Um backend adicional, com o mesmo código, variáveis do projeto e MySQL configurado, foi iniciado temporariamente em `127.0.0.1:15021`, sem substituir a instância existente, e encerrado após os testes.
- Foram criadas contas e salas identificadas como `AUDITORIA` exclusivamente para testes. Elas permanecem no banco: nenhuma exclusão foi feita. Consultas ao banco foram limitadas a metadados e dados dos próprios testes; o teste MySQL existente usou tabelas temporárias.
- O navegador foi usado para páginas públicas e cadastro/login. Tentativas de abrir dois contextos independentes pela ferramenta disponível foram interrompidas com `Target page, context or browser has been closed`; multiplayer foi exercitado com dois clientes HTTP e WebSocket, **não** com dois navegadores completos.
- A API externa respondeu `200` à criação de baralho e à compra de duas cartas, com 50 restantes. O teste de serviço existente simula `fetch`; não é, isoladamente, prova da integração real.
- A compilação webpack de uma cópia isolada do frontend passou. O build padrão Turbopack não pôde ser validado nessa cópia porque recusou o `node_modules` ligado por junction fora da raiz. Isso é limitação do método de isolamento, não prova de defeito do build normal. Não se executou build diretamente sobre o `.next` compartilhado.

## Evidências de execução

1. `backend: npm test`: 12 aprovados e 1 ignorado. Com `FIPP21_TEST_DB=1`: 12 aprovados e 1 reprovado por `ENOENT` de `backend/database/ajustes_blackjack.sql`, antes das asserções de persistência do teste.
2. `frontend: npm run typecheck` e `npm run lint`: sucesso. Build isolado com `npx next build --webpack`: sucesso.
3. Na instância isolada, dois cadastros retornaram 201; duplicado 409; dados inválidos 400; senha incorreta 404; logins 200; o hash do usuário de teste no MySQL tinha prefixo `scrypt:`. Token inválido retornou 401.
4. Sala de teste 11: criação e entrada dos dois jogadores retornaram 201; entrada repetida 409; código negativo 400. O segundo jogador entrou durante a rodada inicial, que continha apenas o primeiro. Na rodada seguinte havia dois jogadores. Apostas negativas, zero e acima do saldo retornaram 400; ação fora do turno retornou 409 `NAO_E_SUA_VEZ`. Duas rodadas terminaram e as duas saídas retornaram 200.
5. Na primeira rodada real, a segunda carta do dealer recebida durante o jogo foi exatamente `{"visivel":false}`. A aposta de 50 manteve o saldo exibido em 1000 até a resolução; após uma derrota, o saldo foi 950. Isso mostra contabilização líquida na finalização, não débito imediato.
6. Consulta da sala 11 ao MySQL: rodadas 24 e 25 finalizadas, ambas com código de baralho; respectivamente 1 e 2 apostas, um turno de dealer com `par_id` nulo em cada rodada e três cartas de dealer em cada uma. Não foi feita comparação integral de todos os valores e saldos persistidos.
7. Dois clientes WebSocket autenticados receberam `inscrito`. Em outro teste, usuário não participante recebeu `erro`, enquanto o participante inscrito recebeu `participante_entrou` com o ID correto da sala. O transporte é **WebSocket nativo (`ws`)**, não Socket.IO; o enunciado exige WebSocket, não Socket.IO.
8. Duas entradas simultâneas do mesmo usuário em uma sala retornaram 201 e 409, com um participante registrado nessa execução. Isso não prova ausência de corrida.
9. Usuário autenticado fora de uma sala de teste recebeu HTTP 200 na lista de participantes dela, enquanto o estado do blackjack retornou 403. A listagem geral de usuários retornou 200 e continha a propriedade de e-mail.
10. Na sala 13, um jogador terminou com 950, saiu e entrou novamente: resposta 201, novo participante e saldo 1000. Foram usados apenas dados de teste.
11. Na instância já aberta, cadastro em navegador falhou uma vez com “Erro interno no servidor!” e depois passou; outra conta cadastrada pelo navegador recebeu “Erro do servidor (500)” no login. Chamadas separadas ao backend existente também produziram 500 para cadastro, credenciais inválidas e criação de sala; outras chamadas de cadastro/login passaram. A causa não foi identificada; não se pode atribuir esses erros ao código atual sem examinar os logs e a configuração do processo existente.
12. Sem cookie, `/usuario/me`, `/usuario`, `/sala`, `/participante/1` e `/blackjack/estado/1` retornaram 401; `/lobby` redirecionou para `/login`. `/docs` retornou 200. Preflight da origem local retornou 204 com CORS e credenciais permitidas.
13. Página inicial em navegador, viewport de 375 px: título “Puxa uma cadeira e vem pro 21.”, sem overflow horizontal observado e sem imagens quebradas observadas. A página de cadastro também foi inspecionada em 375 px. Isso não substitui uma auditoria visual completa.
14. As 19 verificações puras cobriram múltiplos ases; blackjack natural versus 21 posterior; saldo 10/10,01; dealer em 16, 17 e soft 17; vitória, derrota, empate, estouros, natural e empate entre naturais; rejeição de cinco apostas inválidas. Para aposta 50: lucro comum +50, natural +75, empate 0 e derrota -50. São cenários determinísticos em memória, não testes financeiros transacionais completos.

## Matriz de conformidade

Status: **APROVADO**, **PARCIALMENTE ATENDIDO**, **REPROVADO**, **NÃO IMPLEMENTADO**, **BLOQUEADO**, **NÃO TESTADO**. A coluna evidência refere-se à seção anterior.

| ID | Requisito obrigatório | Implementação | Teste realizado | Evidência | Status |
|---|---|---|---|---|---|
| M01 | Cadastro | Controller e formulário | Navegador e REST, válidos/inválidos/duplicado | 3, 11 | PARCIALMENTE ATENDIDO |
| M02 | Login | JWT, formulário e contexto | Login válido/inválido | 3, 11 | PARCIALMENTE ATENDIDO |
| M03 | Página institucional pública | Página inicial | Navegador e viewport móvel | 13 | APROVADO |
| M04 | Criar sala | REST e lobby | Criação na instância isolada e existente | 4, 11 | PARCIALMENTE ATENDIDO |
| M05 | Exibir salas do usuário | `GET /sala`, lobby | Código inspecionado; criação e retorno ao lobby não concluídos no navegador | 4, 11 | PARCIALMENTE ATENDIDO |
| M06 | Entrar por código | REST e lobby | Código válido, negativo e duplicado via REST | 4 | PARCIALMENTE ATENDIDO |
| M07 | Iniciar ao entrar | Entrada inicia rodada | REST real; instância existente instável | 4, 11 | PARCIALMENTE ATENDIDO |
| M08 | Entrada durante jogo aguarda próxima rodada | Snapshot de participantes por rodada | Dois jogadores, próxima rodada | 4 | APROVADO |
| M09 | Participante começa com 1000 | Inserção do participante | Estado real inicial e reentrada | 5, 10 | APROVADO |
| M10 | Apenas saldo superior a 10 joga | Filtro no modelo da rodada | Limites puros 10/10,01; não testado com saldo real baixo | 14 | PARCIALMENTE ATENDIDO |
| M11 | Apostas individuais antes da distribuição | API, fase e validação | Duas apostas e entradas inválidas; débito não é imediato | 4, 5 | PARCIALMENTE ATENDIDO |
| M12 | Duas cartas por jogador e dealer, uma oculta | Distribuição e serialização | Caso real de ocultação e teste simulado | 5, 1 | PARCIALMENTE ATENDIDO |
| M13 | Pontuação numérica, figuras e ases | Entidade de carta e mão | Testes determinísticos de valores e ases | 1, 14 | APROVADO |
| M14 | Hit e stand | Ações REST e botões | Stand real; hit no teste simulado | 1, 4 | PARCIALMENTE ATENDIDO |
| M15 | Turnos sequenciais | Fila e validação de vez | Ação fora do turno real retornou 409 | 4 | APROVADO |
| M16 | Estouro do jogador perde | Resolução de mão | Testes determinísticos incluindo ambos estourados | 1, 14 | APROVADO |
| M17 | Dealer compra até 16 e para a partir de 17 | Regra automática | 16, 17 e soft 17 determinísticos | 14 | APROVADO |
| M18 | Vitória 1:1, derrota e empate | Cálculo de lucro e transação | Cenários puros e uma derrota real; persistência completa não comprovada | 5, 6, 14 | PARCIALMENTE ATENDIDO |
| M19 | Natural paga 3:2 | Detecção e cálculo | Natural e empate de naturais determinísticos; transação real específica não comprovada | 14 | PARCIALMENTE ATENDIDO |
| M20 | Múltiplas rodadas e vencedores independentes | Controlador de rodada | Duas rodadas reais; múltiplos resultados no teste simulado | 4, 6, 1 | PARCIALMENTE ATENDIDO |
| M21 | Sair da sala | Endpoint e botão | Saída REST real; abandono no turno não testado | 4 | PARCIALMENTE ATENDIDO |
| M22 | Baralho externo novo por rodada | `BaralhoService` | Criação/compra reais e códigos persistidos; unicidade entre códigos não conferida | 6, metodologia | PARCIALMENTE ATENDIDO |
| M23 | Modelo de banco fornecido; dealer com `par_id` nulo | SQL e repositório | Metadados e turnos/cartas reais; original da universidade indisponível | 6, metodologia | PARCIALMENTE ATENDIDO |
| M24 | Node/Express e API REST | Rotas Express | Requisições HTTP reais | 3–6 | APROVADO |
| M25 | Swagger | Swagger UI/autogen | `/docs` HTTP 200; contratos não comparados integralmente | 12 | PARCIALMENTE ATENDIDO |
| M26 | Middleware JWT no backend | Cookie e `jwt.verify` | Ausência/token inválido 401; expiração não exercitada | 3, 12 | PARCIALMENTE ATENDIDO |
| M27 | WebSocket backend e frontend | `ws` e cliente WebSocket | Inscrição e evento reais por clientes; interface multiplayer bloqueada | 7, metodologia | PARCIALMENTE ATENDIDO |
| M28 | Next/React, middleware de navegação e Context API | Proxy Next e `AuthProvider` | Página pública, redirecionamento e inspeção; sessão completa bloqueada pelo 500 | 11–13 | PARCIALMENTE ATENDIDO |

O enunciado não define limite numérico de participantes nem impõe Socket.IO. Assim, “sala lotada” não tem resultado esperado específico e não foi classificada como requisito obrigatório. O botão de distribuição antecipada, cancelamento de rodada interrompida e aposta mínima de 10 são comportamentos adicionais da implementação, não requisitos explícitos.

## Problemas encontrados

### P01 — Erros 500 intermitentes no ambiente existente — P1

- **Requisitos:** M01, M02, M04 e fluxos dependentes. **Evidência:** 11; na instância isolada os mesmos tipos de operação passaram.
- **Reprodução:** no frontend em `localhost:3000`, cadastrar uma conta de teste e tentar login; repetir operações REST de cadastro/criação. Nas tentativas observadas, algumas respostas foram 500, outras tiveram sucesso.
- **Esperado:** operações válidas concluídas consistentemente; credencial inválida rejeitada sem erro interno. **Observado:** cadastro ou login exibiu erro interno; criação de sala também retornou 500 em uma tentativa.
- **Possível causa:** não determinada. Os logs e variáveis efetivamente carregadas pelo processo já em execução não foram inspecionados; diferenças entre essa instância e a instância isolada são apenas hipótese.
- **Referências:** [database.js](backend/database/database.js#L14), [loginController.js](backend/controllers/loginController.js#L11), [salaController.js](backend/controllers/salaController.js#L30).
- **Correção sugerida:** obter logs correlacionados ao horário e às requisições, comparar configuração carregada e conexões MySQL, reproduzir com a inicialização documentada e corrigir a causa antes da apresentação.

### P02 — Reentrada restaura 1000 créditos — P1

- **Requisitos:** integridade de saldo e elegibilidade M09/M10; cenário financeiro adicional exigido pela auditoria. **Evidência:** 10.
- **Reprodução:** entrar em sala de teste, perder uma aposta de 50, sair e entrar novamente. **Esperado:** para preservar a integridade financeira da mesma mesa, não aumentar o saldo de 950 sem ganho. **Observado:** criado outro participante com saldo 1000.
- **Causa provável:** [salaRepository.js](backend/repositories/salaRepository.js#L43) insere um novo participante com 1000 em toda entrada, em vez de recuperar o saldo anterior.
- **Ressalva:** o enunciado fixa 1000 para cada participante, mas não explicita a política de saldo entre saídas e reentradas. O aumento é reproduzido; a política pretendida deve ser confirmada. Sob a política atual também se pode contornar a restrição de saldo baixo ao recriar a participação.
- **Correção sugerida:** definir e documentar o escopo do saldo; se deve persistir por usuário/sala, preservar o saldo em reentrada e garantir atualização atômica.

### P03 — Dados de participantes e e-mails disponíveis a terceiros autenticados — P1

- **Requisitos:** autorização e isolamento, M27; cenário de segurança adicional. **Evidência:** 9.
- **Reprodução:** criar duas contas e uma sala; sem entrar nela, chamar `GET /participante/{id}` com o cookie da segunda conta. Chamar também `GET /usuario`. **Esperado:** apenas membros autorizados recebem os dados necessários da sala e não se divulga a lista geral de e-mails sem necessidade. **Observado:** lista da sala retornou 200, inclusive dados do participante; a listagem de usuários inclui e-mails.
- **Possível causa:** [participanteController.js](backend/controllers/participanteController.js#L10) não verifica associação à sala; [participanteRepository.js](backend/repositories/participanteRepository.js#L11) usa `select *`; [usuarioRepository.js](backend/repositories/usuarioRepository.js#L28) retorna todos os e-mails. O frontend usa a lista global para nomes em [page.tsx](frontend/src/app/sala/%5Bid%5D/page.tsx#L59).
- **Correção sugerida:** verificar pertencimento no backend, retornar apenas campos necessários e obter nomes dos participantes autorizados sem divulgar o cadastro global.

### P04 — Migração documentada e teste de integração ausentes — P1

- **Requisitos:** infraestrutura e M23. **Evidência:** 1.
- **Reprodução:** executar `FIPP21_TEST_DB=1` com MySQL acessível e `npm test`. **Esperado:** teste de persistência e rollback executado; script documentado disponível. **Observado:** `ENOENT` ao ler a migração referida em [banco.test.js](backend/test/banco.test.js#L28) e [README.md](README.md#L70).
- **Possível causa:** arquivo não incluído no repositório. O [banco.sql](backend/database/banco.sql) atual já inclui `Parou`, `Empatou` e `Blackjack`; o banco observado também os possui. Portanto, **não** se conclui que um banco novo necessariamente precise da migração, mas um banco antigo pode precisar de ajuste e o teste continua quebrado.
- **Correção sugerida:** disponibilizar e validar uma migração segura para bancos antigos ou atualizar o teste/documentação para o modelo efetivo, sem executar scripts destrutivos em bancos existentes.

### P05 — Desconexão pode deixar a rodada aguardando — P1, risco estático

- **Requisitos:** disponibilidade multiplayer, M14/M15/M27. **Evidência:** inspeção de [websocket.js](backend/websocket.js#L49) e [rodadaBlackjack.js](backend/blackjack/rodadaBlackjack.js#L125).
- **Reprodução proposta, não executada:** com dois jogadores e a vez do primeiro, fechar sua conexão sem sair voluntariamente e observar se o segundo consegue progredir.
- **Esperado:** política explícita para reconectar, desistir ou encerrar o turno sem bloqueio permanente. **Observado no código:** o fechamento do WebSocket limpa o temporizador; a lógica de saída da rodada é acionada por saída explícita, não pelo fechamento. Não há demonstração dinâmica de deadlock nesta auditoria.
- **Correção sugerida:** definir tratamento de desconexão com reconexão e prazo seguro, preservando a autoridade do servidor e evitando encerrar o jogador por perda transitória.

### P06 — Reinício perde estado da rodada em andamento — P1

- **Requisitos:** continuidade de rodadas e demonstração, M20. **Evidência estática:** [blackjackController.js](backend/controllers/blackjackController.js#L11), [README.md](README.md#L89).
- **Reprodução proposta, não executada no ambiente compartilhado:** iniciar rodada e reiniciar o backend. **Esperado:** continuidade ou recuperação clara e consistente. **Observado no código/documentação:** estado em memória; após reinício, a rodada não é retomada e requer cancelamento, sem pagamento.
- **Possível causa:** persistência somente na finalização. **Correção sugerida:** persistir estado suficiente para recuperação ou demonstrar e documentar explicitamente o cancelamento e sua política financeira.

### P07 — Verificação de duplicidade não é atômica — P2, risco estático

- **Requisitos:** cadastro e entrada consistentes, M01/M06. **Evidência:** 8; metadados MySQL não mostraram índice único em e-mail ou participante ativo.
- **Reprodução proposta:** enviar várias requisições simultâneas de cadastro com o mesmo e-mail ou entrada com o mesmo usuário. **Esperado:** no máximo um registro válido. **Observado:** uma tentativa concorrente de entrada produziu 201/409 e apenas um registro; essa execução não reproduziu falha.
- **Possível causa:** verificação e inserção separadas em [usuarioController.js](backend/controllers/usuarioController.js#L30) e [salaRepository.js](backend/repositories/salaRepository.js#L52), sem restrição de unicidade correspondente.
- **Correção sugerida:** implementar garantia de unicidade e transação/controle de concorrência no banco, com testes concorrentes repetíveis e migração segura.

### P08 — Aposta mínima adicional e saldo não debitado durante a rodada — P2

- **Requisitos:** M11 e transparência financeira. **Evidência:** 5, 14.
- **Reprodução:** consultar estado após apostar 50 com saldo 1000; tentar apostar 9 com saldo suficiente. **Esperado:** as regras e saldo disponível devem ser inequívocos. **Observado:** saldo continua 1000 até a resolução e a aposta 9 é rejeitada; o enunciado não define mínimo de aposta de 10.
- **Possível causa:** [blackjackConfig.js](backend/blackjack/blackjackConfig.js#L7) fixa o mínimo e [rodadaBlackjack.js](backend/blackjack/rodadaBlackjack.js#L68) registra a aposta sem descontá-la imediatamente. A contabilização líquida final pode ser matematicamente correta; não se concluiu pagamento incorreto por essa evidência.
- **Correção sugerida:** alinhar o mínimo com o professor e distinguir saldo total, aposta comprometida e saldo disponível, ou debitar e devolver de forma transacional.

### P09 — Capacidade do baralho não é limitada — P2, risco estático

- **Requisitos:** M12/M22. **Reprodução proposta:** reunir mais de 25 apostadores em uma rodada. **Esperado:** o sistema deve comunicar e tratar a capacidade do baralho. **Observado no código:** [rodadaBlackjack.js](backend/blackjack/rodadaBlackjack.js#L284) solicita `2 × apostadores + 2` cartas de um baralho de 52; a entrada em [salaRepository.js](backend/repositories/salaRepository.js#L43) não impõe limite. Com 26 apostadores a distribuição inicial exigiria 54 cartas.
- **Possível causa:** capacidade física não validada antes da rodada. **Correção sugerida:** estabelecer e informar uma capacidade segura, inclusive para compras posteriores, ou tratar esgotamento conforme política acordada. O enunciado não especifica um limite de sala.

## Cenários complementares sem comprovação

Os seguintes 18 cenários foram **não testados**, salvo quando indicados como bloqueados. Eles não representam 18 falhas:

| ID | Cenário | Estado / motivo |
|---|---|---|
| N01 | JWT realmente expirado e renovação | NÃO TESTADO |
| N02 | Logout e persistência de sessão após reload no frontend autenticado | BLOQUEADO pelo login 500 na tentativa de navegador |
| N03 | Dois navegadores independentes sincronizados | BLOQUEADO pela criação de contextos da ferramenta |
| N04 | Hit real no frontend e carregamento das imagens de cartas | BLOQUEADO pelo fluxo autenticado |
| N05 | Reconexão durante turno e recuperação visual | NÃO TESTADO |
| N06 | Abandono durante o próprio turno e turno alheio | NÃO TESTADO |
| N07 | Fechar todas as conexões ou saída de todos durante uma partida real | NÃO TESTADO |
| N08 | Repetição rápida de apostas e cliques em múltiplas abas | NÃO TESTADO |
| N09 | Múltiplas salas e ausência de eventos cruzados em rede real | NÃO TESTADO |
| N10 | Mensagens WebSocket duplicadas e manipulação maliciosa ampla | NÃO TESTADO |
| N11 | Várias rodadas consecutivas e esgotamento de baralho | NÃO TESTADO |
| N12 | Pagamento duplicado, rollback e concorrência no MySQL real | BLOQUEADO pelo teste MySQL que falha antes das asserções |
| N13 | Pagamento real de natural, empate e múltiplos vencedores com cartas controladas | NÃO TESTADO; casos puros não substituem integração |
| N14 | Indisponibilidade real de MySQL ou API externa | NÃO TESTADO para não interromper serviços compartilhados |
| N15 | Reiniciar backend e cancelar rodada interrompida | NÃO TESTADO para não interferir nos serviços existentes |
| N16 | SQL injection, XSS e CSRF por execução abrangente | NÃO TESTADO; consultas principais inspecionadas usam parâmetros, o que não equivale a auditoria completa |
| N17 | Responsividade e acessibilidade de todas as telas; console/logs completos | PARCIALMENTE examinado em páginas públicas; restante NÃO TESTADO |
| N18 | Build padrão Turbopack em ambiente isolado fiel e contrato integral Swagger | BLOQUEADO / NÃO TESTADO; ver metodologia |

Não houve evidência suficiente para afirmar compatibilidade com o script original, ausência de falhas de segurança, confiabilidade do multiplayer sob carga, nem conformidade integral de todos os pagamentos persistidos. O teste de Socket.IO não se aplica ao transporte implementado.

## Avaliação acadêmica

- Podem gerar perda de pontos: indisponibilidade intermitente no fluxo público/restrito, integridade de saldo na reentrada, proteção insuficiente dos dados de salas, banco/migração não reproduzível e cobertura incompleta da persistência.
- Antes da apresentação: investigar e resolver P01; definir e corrigir a política de P02; restringir P03; tornar o setup e o teste MySQL reproduzíveis em P04; demonstrar uma partida completa com dois navegadores no ambiente de entrega.
- Maiores riscos ao vivo: erro 500 no login/criação, rodada bloqueada por desconexão, reinício do servidor durante o jogo e falta de comprovação do pagamento no banco.
- Implementados mas não comprovados de ponta a ponta: reconexão, logout, expiração JWT, recuperação pós-reinício, múltiplos vencedores com persistência e reprodução integral do esquema original.
- **Pronto para entrega: não**, até resolver os bloqueios relevantes e repetir os testes no ambiente definitivo. Não foram atribuídos pesos de avaliação nem nota oficial.

## Plano de correção priorizado

1. Investigar os 500 na instância existente com logs e configuração real; repetir cadastro, login, criação e partida integral.
2. Definir o saldo por usuário/sala e impedir reentrada de produzir créditos indevidos quando a política exigir persistência.
3. Exigir autorização por sala e reduzir dados retornados aos clientes.
4. Corrigir documentação/migração e fazer o teste MySQL de transação, rollback e pagamento único passar em banco temporário.
5. Definir e testar desconexão, reconexão e recuperação após reinício sem prejudicar outros jogadores.
6. Garantir unicidade atômica de usuários e participações e testar concorrência.
7. Alinhar aposta mínima e semântica de saldo; tratar capacidade do baralho.
8. Executar os cenários N01–N18, incluindo testes E2E reais com duas sessões independentes, build padrão em ambiente isolado fiel e comparação com o modelo oficial quando autorizado.
