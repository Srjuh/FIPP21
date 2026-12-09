# 09 — Alterações e validação desta etapa

Referência histórica: [AUDITORIA_FIPP21.md](../../AUDITORIA_FIPP21.md). A auditoria original foi preservada; as evidências abaixo são posteriores.

## Mudanças realizadas

| Problema | Solução, arquivos e motivo para defesa |
|---|---|
| P01: 500 intermitentes | [database.js](../../backend/database/database.js): pool criado sob demanda e `maxIdle: 5` com `connectionLimit: 50`. Na versão instalada do mysql2, a limpeza só é agendada se `maxIdle` for menor que o limite; antes `idleTimeout: 30000` não era efetivo. Teste real: 1 conexão livre após consulta e 0 após 32 segundos. **A origem específica dos 500 do processo antigo não foi comprovada**, pois seus logs não estavam acessíveis. Não houve retry automático de escrita, que poderia duplicar operações. |
| P04: arquivo SQL inexistente | [banco.test.js](../../backend/test/banco.test.js) não lê mais uma migração ausente; altera apenas um enum de tabela temporária no teste. [README.md](../../README.md) e mensagem de [blackjackController.js](../../backend/controllers/blackjackController.js) apontam ao modelo local. O `banco.sql` de instalação nova já contém os status; não alteramos banco real nem presumimos compatibilidade com o script oficial inacessível. |
| P03: exposição | [participanteController.js](../../backend/controllers/participanteController.js) exige membro ativo; [participanteRepository.js](../../backend/repositories/participanteRepository.js) seleciona apenas campos usados pela interface; [usuarioRepository.js](../../backend/repositories/usuarioRepository.js), [usuarioController.js](../../backend/controllers/usuarioController.js) e [usuarioRoute.js](../../backend/routes/usuarioRoute.js) limitam nomes a colegas ativos e não devolvem e-mails. O frontend e sua aparência foram preservados. |
| P05: desconexão | Reproduziu-se turno parado após fechar a conexão. [websocket.js](../../backend/websocket.js) espera 30 segundos após a última conexão; reinscrição cancela a espera e outra aba ativa impede a ação. [server.js](../../backend/server.js) conecta a expiração a `BlackjackController.sairDaSala()`, reutilizando a lógica de rodada. O usuário continua na sala. Não se adicionou persistência de sessão complexa. |
| Testes | [controllers.test.js](../../backend/test/controllers.test.js), [websocket.test.js](../../backend/test/websocket.test.js) e [banco.test.js](../../backend/test/banco.test.js) cobrem autorização, reconexão/múltiplas abas e transação com vitória, derrota e empate. |

## Validação executada

- Backend: no PowerShell, `$env:FIPP21_TEST_DB = "1"; npm test`: **15 aprovados**, inclusive MySQL com tabelas temporárias, rollback e rejeição de pagamento duplicado.
- Frontend: `npm run typecheck`, `npm run lint` e `npm run build` padrão Turbopack passaram; o build usou uma cópia isolada com dependências locais para não alterar o servidor compartilhado.
- Instância isolada do código atualizado e MySQL configurado: três contas exclusivas, duas na sala, cadastro, login, validação de JWT inválido/expirado, aposta inválida, duas rodadas multiplayer, hit, stand, ordem, eventos WebSocket, 30 segundos de desconexão, persistência de dealer e apostas e baralhos distintos. A API de cartas e Swagger responderam.
- Teste adicional com proxy TCP local, usando uma conexão de teste ao MySQL configurado: simulou-se a interrupção silenciosa de uma conexão ociosa. A configuração anterior manteve uma conexão livre e a próxima consulta falhou com `PROTOCOL_CONNECTION_LOST`; a configuração corrigida descartou a conexão e a próxima consulta passou. O teste reproduz um mecanismo plausível para os 500, mas não identifica o erro efetivamente ocorrido no processo antigo, cujos logs não estavam disponíveis.
- Em navegador: cadastro, login, reload de sessão, criação de sala, conexão ao vivo, aposta e hit com término; outra conta entrou via REST e apareceu na interface em tempo real. Saída e logout foram exercitados; acesso posterior ao lobby redirecionou ao login. Foram observados avisos de `scroll-behavior` do Next e uma requisição 403 em trânsito ao sair da sala.
- Simulação visual adicional: duas páginas simultâneas, com contas distintas e cookies separados por origens locais diferentes, compartilharam a mesma sala e receberam eventos ao vivo. A segunda conta entrou durante a rodada e aguardou a seguinte. Na rodada seguinte, as apostas foram 50 e 80; A obteve blackjack natural, B pediu carta e parou; o dealer chegou a 18. Os dois clientes exibiram saldos finais de 1.025 e 920, respectivamente. Ambos saíram da sala e encerraram a sessão.
- As duas páginas usaram **o mesmo contexto de navegador**, com origens locais diferentes e um proxy temporário; não foram dois perfis completos. O proxy de desenvolvimento apresentou falhas de conexão HMR do Next, separadas do WebSocket do jogo, que esteve conectado nas duas páginas. Repita a demonstração com dois perfis no ambiente final.
- Contas e salas exclusivas de teste foram criadas no banco configurado e não foram apagadas. Nenhum dado preexistente foi removido.
- Os processos compartilhados que já estavam nas portas 3000/5000 não foram reiniciados nem atualizados em memória. Para usar as alterações, reinicie a aplicação de forma controlada no ambiente de apresentação.

## Revalidação dos 28 grupos da auditoria

“Parcial” significa que um caso foi verificado, mas não todas as combinações/ambientes. As verificações com cartas determinísticas não substituem a API real; a API real foi exercitada separadamente.

| ID | Resultado nesta etapa |
|---|---|
| M01 | Cadastro válido no navegador e REST; duplicado REST; inválido na auditoria anterior. |
| M02 | Login no navegador e em três clientes REST; senha errada e JWT inválido/expirado no backend. |
| M03 | Página institucional observada no navegador; responsividade não exaustiva. |
| M04 | Criação pelo navegador e REST na instância atualizada. |
| M05 | Listagem própria verificada por REST; lobby aberto no navegador. |
| M06 | Entrada por código nas duas páginas, duplicidade e código inválido via REST. |
| M07 | Primeira entrada iniciou fase de apostas em instância atualizada. |
| M08 | Segundo participante aguardou a rodada seguinte, validado em REST e nas duas páginas. |
| M09 | Saldo inicial 1000 observado em REST/UI. |
| M10 | Limite 10/10,01 verificado em teste determinístico da auditoria; não simulado saldo baixo real nesta etapa. |
| M11 | Apostas distintas, inválida e saldos observados; débito é líquido ao final. |
| M12 | Duas cartas e dealer oculto verificados em partida real/teste controlado. |
| M13 | Ases e valores verificados nos testes determinísticos existentes e da auditoria. |
| M14 | Hit e stand reais por clientes REST e pelo navegador. |
| M15 | Ação fora de turno retornou 409 em partida real. |
| M16 | Estouro exercitado no navegador e em teste controlado. |
| M17 | Regra 16/17 verificada deterministicamente na auditoria; dealer jogou em partidas reais. |
| M18 | Vitória, derrota e empate persistidos em tabelas temporárias MySQL; não foram todos forçados com baralho externo. |
| M19 | Natural e 3:2 verificados em teste controlado, MySQL temporário e rodada real nas duas páginas. |
| M20 | Várias rodadas reais; múltiplos resultados controlados no teste MySQL. |
| M21 | Saída via navegador e REST. |
| M22 | Deck API real usada; códigos de rodadas finalizadas eram distintos. |
| M23 | Tabelas e dealer nulo verificados no MySQL configurado; equivalência com original oficial permanece bloqueada. |
| M24 | Express/REST executados em instância isolada. |
| M25 | `/docs` respondeu 200; contratos Swagger não foram comparados integralmente. |
| M26 | JWT ausente/inválido/expirado rejeitado; login válido. |
| M27 | Dois clientes WebSocket inscritos, atualização nas duas páginas e desconexão real após 30 segundos; dois perfis completos pendentes. |
| M28 | Next, contexto, navegação protegida, reload e logout exercitados; duas páginas com origens distintas no mesmo contexto; build/tipos/lint passaram. |

## Limitações deliberadamente não corrigidas

- **P02:** reentrada cria participação nova com 1000. O enunciado não especifica persistência do saldo após saída; mantida a regra existente até decisão do professor.
- **P06:** rodada em memória não sobrevive ao reinício; há cancelamento condicionado. Persistência completa exigiria mudança arquitetural fora do pedido.
- **P07:** consultas de duplicidade e inserções não são uma garantia atômica sob concorrência; não há mudança de esquema sem necessidade comprovada para a apresentação.
- **P08:** aposta mínima de 10 é adicional e saldo é atualizado pelo lucro líquido ao final. Mantida a regra existente; explicar explicitamente à banca.
- **P09:** não há limite de participantes, mas o baralho é limitado a 52 cartas; mesas grandes podem esgotá-lo. O enunciado não define limite numérico.
- A política de 30 segundos pressupõe que o cliente tenha conseguido se inscrever no WebSocket; uma falha antes da primeira inscrição não cria esse temporizador.

## Para defender

Explique o que foi **observado**, o que é teste com cartas simuladas e o que permanece hipótese. Em especial, não afirme que a alteração do pool provou a causa de todos os 500, que dois perfis completos de navegador foram testados, ou que o modelo oficial foi comparado. Uma rodada é autoritativa no backend, mas ainda fica na memória de uma única instância.
