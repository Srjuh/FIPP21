# 01 — Arquitetura: mapa para estudar

Leia nesta ordem: este mapa, [regras](05-REGRAS-BLACKJACK.md), [fluxos](06-FLUXOS-DO-SISTEMA.md), [perguntas](07-PERGUNTAS-DA-BANCA.md) e [roteiro](08-ROTEIRO-APRESENTACAO.md). Use os demais documentos para consultar detalhes.

## Visão geral

```mermaid
flowchart LR
    B[Navegador React] -->|HTTP /api/backend| N[Next.js]
    N -->|rewrite HTTP| E[Express]
    B -->|WebSocket /ws| E
    E -->|SQL parametrizado| M[(MySQL)]
    E -->|criar baralho e comprar cartas| D[Deck of Cards API]
```

O navegador apresenta páginas e envia intenções; o **backend decide** se a ação é permitida, calcula pontuação e resultados. O Next encaminha HTTP por [next.config.ts](../../frontend/next.config.ts). O WebSocket é uma conexão separada, nativa, implementada com `ws`, não Socket.IO. O frontend usa `WebSocket` do navegador.

## Responsabilidades

| Parte | Responsabilidade real |
|---|---|
| [frontend/src/app](../../frontend/src/app) | Páginas pública, cadastro, login, lobby e mesa. |
| [frontend/src/contexts/auth.tsx](../../frontend/src/contexts/auth.tsx) | Estado do usuário e operações de sessão no React. |
| [frontend/src/proxy.ts](../../frontend/src/proxy.ts) | Valida a sessão antes de abrir `/lobby` e `/sala`. |
| [backend/server.js](../../backend/server.js) | Configura Express, CORS, cookies, Swagger, rotas e servidor HTTP/WebSocket. |
| [backend/routes](../../backend/routes) | Associa método e URL ao middleware e ao controller. |
| [backend/controllers](../../backend/controllers) | Valida entradas, coordena jogo, repositórios e respostas HTTP. |
| [backend/blackjack](../../backend/blackjack) | Mantém a rodada em memória e aplica as regras. |
| [backend/repositories](../../backend/repositories) | Executa consultas e grava o resultado no MySQL. |
| [backend/services](../../backend/services) | Integra baralho externo e hash de senha. |
| [backend/websocket.js](../../backend/websocket.js) | Autentica conexões, autoriza inscrição e envia eventos por sala. |

## Estado e persistência

`BlackjackController` guarda as rodadas ativas em um `Map` no processo. A rodada é criada no banco ao iniciar; cartas, apostas, turnos e variação do saldo são gravados juntos ao finalizar, em `BlackjackRepository.finalizarRodada()`. Logo, o banco **não** contém o estado completo de uma rodada ainda em andamento. Em caso de reinício, a rodada interrompida não é retomada; há cancelamento explícito, sujeito às condições descritas no [README](../../README.md).

Cada rodada obtém novo `deck_id` da API externa. Chamadas REST realizam apostas e jogadas; o WebSocket distribui notificações e estados já preparados pelo servidor, sem expor a carta oculta.

## Pontos para defender

1. JWT assinado identifica o usuário; o cookie HTTP-only é enviado junto às requisições. O backend também retorna o token no JSON de login.
2. O frontend faz validação de navegação, mas autorização e turno são verificados novamente no backend.
3. Uma fila de promessas por rodada serializa ações. Isso não transforma o estado em distribuído entre servidores.
4. O modelo local está em [banco.sql](../../backend/database/banco.sql); o arquivo oficial da universidade não estava acessível sem autenticação durante a auditoria.
