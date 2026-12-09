# 06 — Fluxos completos

Todos os caminhos abaixo são relativos à raiz do projeto. Abreviações: **UI** = frontend; **WS** = evento de WebSocket. Ações são REST; WS transmite eventos.

```mermaid
sequenceDiagram
  participant U as Navegador
  participant N as Next
  participant E as Express
  participant D as Deck API
  participant M as MySQL
  U->>N: POST /api/backend/blackjack/apostar
  N->>E: POST /blackjack/apostar + cookie
  E->>E: autentica, verifica sala e registra aposta
  E->>D: compra cartas quando apostas terminam
  E-->>U: estado HTTP e evento WS rodada
  U->>E: hit ou stand via Next
  E->>D: compra, se necessário
  E->>M: transação ao finalizar
  E-->>U: resultado e evento rodada
```

## Cadastro e login

1. **Cadastro:** `AuthForm.enviar()` em [auth-form.tsx](../../frontend/src/components/auth-form.tsx) → `api()` / rewrite Next → `POST /usuario` em [usuarioRoute.js](../../backend/routes/usuarioRoute.js) → `UsuarioController.cadastrarUsuario()` → `UsuarioRepository.cadastrarUsuario()` → `senhaService.criarHash()` → `INSERT tb_usuario`. Não emite WS.
2. **Login:** `AuthForm.enviar()` → `AuthProvider.login()` → `POST /login` → `LoginController.validar()` → `UsuarioRepository.obterPorEmailSenha()` → `SELECT tb_usuario`, possível atualização do hash legado → `LoginMiddleware.gerarJWT()` e cookie. O frontend consulta `GET /usuario/me`. Não emite WS.

## Sala e rodada

3. **Criar sala:** `LobbyPage.criar()` em [lobby/page.tsx](../../frontend/src/app/lobby/page.tsx) → `POST /sala` → `SalaController.criarSala()` → `SalaRepository.criarSala()` → `INSERT tb_sala`. A UI chama em seguida `entrar()`; criar isoladamente não inscreve o criador.
4. **Entrar:** `LobbyPage.entrar()` → `POST /sala/entrar` → `SalaController.entrarSala()` → `SalaRepository.entrarSala()` → `SELECT tb_sala/tb_participante` e `INSERT tb_participante` com saldo 1000. Emite `participante_entrou`; chama `BlackjackController.entrarNaSala()`. Se o início falhar, a entrada já ocorreu e a resposta contém `participanteId`.
5. **Iniciar:** `#iniciar()` em [blackjackController.js](../../backend/controllers/blackjackController.js) verifica rodada e enum, busca participantes, chama `BaralhoService.criarBaralho()`, insere `tb_rodada` e cria `RodadaBlackjack` em memória. Emite `rodada`. `POST /blackjack/rodada` inicia a próxima; `POST /rodada/:salaId` usa o mesmo fluxo.

## Aposta, distribuição e jogadas

6. **Aposta:** formulário `apostar()` da página da sala → `executar()` → `POST /blackjack/apostar` → controller `apostar()`/`#jogar()` → `RodadaBlackjack.apostar()` → `RegrasBlackjack.validarAposta()`. Aposta fica na memória até a finalização; emite `rodada`.
7. **Distribuição:** após todos apostarem, `#distribuir()` chama `comprarVarias()` do baralho da rodada, que usa `BaralhoService.comprarCartas()` e a API externa. Atribui cartas, oculta uma do dealer e escolhe primeiro turno; não insere cartas no banco ainda. `POST /blackjack/iniciar-distribuicao` pode antecipar.
8. **Hit:** botão → `POST /blackjack/pedir-carta` → controller `pedirCarta()`/`#jogar()` → `RodadaBlackjack.pedirCarta()` → `#validarVez()` e `#darCarta()` → API externa. `MaoBlackjack` calcula pontos; estouro encerra a mão. Evento `rodada`; banco só ao finalizar.
9. **Stand:** botão → `POST /blackjack/parar` → `parar()` no controller e rodada → `#validarVez()`, status `Parou`, `#avancar()`. Evento `rodada`.
10. **Dealer:** quando não há jogador ativo, `#finalizar()` revela carta e chama `RegrasBlackjack.dealerDeveComprar()`; compras vêm da mesma API/baralho. Compara cada mão e calcula o lucro.
11. **Finalização e saldo:** `#jogar()` chama `#salvarSeFinalizada()` → `BlackjackRepository.finalizarRodada()` → transação de `tb_aposta`, `tb_turno`, `tb_carta`, atualização `tb_participante.par_saldo` e `tb_rodada.rod_dtfim`. WS `rodada` contém estado final. A transação também é acionada por saída que finalize a rodada.
12. **Sair:** botão → `POST /sala/sair` → `SalaController.sairSala()` → `BlackjackController.sairDaSala()`/`RodadaBlackjack.sairDaRodada()` → `SalaRepository.sairSala()` atualiza `par_dtsaida`; remove a inscrição e emite `participante_saiu`. Se a conexão cair sem saída, o backend aguarda 30 segundos e encerra apenas a participação na rodada, não a participação na sala.

Todas as rotas privadas passam por `LoginMiddleware.validar()`. Os nomes dos arquivos de suporte e testes estão em [02-BACKEND.md](02-BACKEND.md).
