# 02 — Backend: arquivos e responsabilidades

## Inicialização e autenticação

- [swagger.js](../../backend/swagger.js): gera a especificação e importa `server.js`; `npm start` o executa.
- [server.js](../../backend/server.js): Express, JSON, `cookie-parser`, CORS condicionado a `FRONTEND_ORIGIN`, Swagger em `/docs`, rotas e WebSocket na porta 5000.
- [loginMiddleware.js](../../backend/middleware/loginMiddleware.js): `gerarJWT(id)` assina token de uma hora; `autenticar(token)` verifica assinatura e busca usuário; `validar()` protege endpoints pelo cookie `token-pfs2`.
- [senhaService.js](../../backend/services/senhaService.js): `criarHash()` usa `scrypt` com salt; `verificarSenha()` compara hash e permite migração de senha antiga em texto após login.
- [database.js](../../backend/database/database.js): cria pool mysql2 na primeira utilização; métodos `ExecutaComando`, `ExecutaComandoNonQuery` e `ExecutaComandoLastInserted` executam SQL parametrizado. `maxIdle: 5` habilita a limpeza das conexões ociosas após 30 segundos.

## Rotas e controllers

| Rota | Controller / função |
|---|---|
| `POST /usuario` | [usuarioController.js](../../backend/controllers/usuarioController.js): `cadastrarUsuario()` valida e cadastra. |
| `GET /usuario/me`, `GET /usuario` | `obterAtual()` devolve a própria identidade; `obterTodos()` retorna nomes de participantes ativos das salas do usuário, sem e-mails. |
| `POST /login` | [loginController.js](../../backend/controllers/loginController.js): `validar()` confere credenciais e define cookie. |
| `GET/POST /sala`, `GET /sala/todas_salas`, `POST /sala/entrar`, `POST /sala/sair` | [salaController.js](../../backend/controllers/salaController.js): lista, cria, entra e sai; entrada inicia rodada se necessário. |
| `GET /participante/:salaId` | [participanteController.js](../../backend/controllers/participanteController.js): `obterParticipantesSala()` exige que o solicitante esteja ativo na sala. |
| `POST /blackjack/rodada`, `/apostar`, `/pedir-carta`, `/parar`, `/iniciar-distribuicao`, `/sair-rodada`, `/continuar`, `/cancelar-interrompida`; `GET /blackjack/estado/:salaId` | [blackjackController.js](../../backend/controllers/blackjackController.js) valida participação e coordena as ações. |
| `POST /rodada/:salaId`, `PATCH /rodada/encerrar/:rodadaId` | [rodadaController.js](../../backend/controllers/rodadaController.js) encaminha para o mesmo controlador de blackjack. |

As definições estão em [routes](../../backend/routes). O Swagger é gerado a partir dessas rotas; compare o comportamento real em caso de dúvida.

## Repositórios e entidades

- [usuarioRepository.js](../../backend/repositories/usuarioRepository.js): cadastro, busca por ID/e-mail, validação/migração de senha e nomes dos colegas de sala.
- [salaRepository.js](../../backend/repositories/salaRepository.js): cria/lista salas, insere participante com 1000 e registra saída.
- [participanteRepository.js](../../backend/repositories/participanteRepository.js): consulta participantes ativos e dispõe de consulta de elegibilidade.
- [blackjackRepository.js](../../backend/repositories/blackjackRepository.js): participantes, rodada, verificação do enum, cancelamento e transação de finalização.
- [rodadaRepository.js](../../backend/repositories/rodadaRepository.js) e [turnoRepository.js](../../backend/repositories/turnoRepository.js): consultas auxiliares; o fluxo principal atual da partida usa `BlackjackRepository`.
- [entities](../../backend/entities): classes para usuário, sala, participante, rodada, turno e carta. `CartaEntity.fromDeckApi()` converte a resposta externa; nem toda entidade é necessária em todas as consultas.

## Jogo, cartas e tempo real

- [rodadaBlackjack.js](../../backend/blackjack/rodadaBlackjack.js): `apostar`, `pedirCarta`, `parar`, `sairDaRodada`, `continuar`, `obterEstado`; métodos privados distribuem, avançam e finalizam. `#executar()` ordena ações assíncronas.
- [maoBlackjack.js](../../backend/blackjack/maoBlackjack.js): calcula pontos, ases, estouro e natural.
- [regrasBlackjack.js](../../backend/blackjack/regrasBlackjack.js): aposta, limite de saldo, decisão do dealer, resultado e lucro.
- [blackjackConfig.js](../../backend/blackjack/blackjackConfig.js): valores e nomes de fases/status. [erroBlackjack.js](../../backend/blackjack/erroBlackjack.js) contém erro com código e HTTP.
- [baralhoService.js](../../backend/services/baralhoService.js): `criarBaralho()`, `comprarCartas()` e adaptação ao modelo. [baralhoLocal.js](../../backend/blackjack/baralhoLocal.js) fornece cartas controladas aos testes, não substitui a API externa no fluxo normal.
- [websocket.js](../../backend/websocket.js): valida cookie/origem e pertencimento, recebe `entrar`, envia eventos e aguarda 30 segundos após a última desconexão antes de encerrar a participação na rodada. `server.js` conecta esse evento a `blackjackController.sairDaSala()`.

Os testes estão em [backend/test](../../backend/test); o teste de MySQL usa tabelas temporárias.
