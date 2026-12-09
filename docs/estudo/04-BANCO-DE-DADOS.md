# 04 — Banco de dados

O modelo local é [backend/database/banco.sql](../../backend/database/banco.sql). O script original da universidade não pôde ser baixado sem autenticação; compare-o antes de afirmar equivalência integral. Não aplique scripts sobre dados existentes sem examinar o esquema e fazer backup.

## Tabelas e relações

| Tabela | Chave primária | Chaves estrangeiras | Conteúdo |
|---|---|---|---|
| `tb_usuario` | `usu_id` | — | Nome, e-mail e hash de senha. |
| `tb_sala` | `sal_id` | `usu_id → tb_usuario` | Nome e criador da sala. |
| `tb_participante` | `par_id` | `sal_id → tb_sala`, `usu_id → tb_usuario` | Entrada, saída, ordem e saldo de uma participação. |
| `tb_rodada` | `rod_id` | `sal_id → tb_sala` | Início, fim e código do baralho externo. |
| `tb_aposta` | `apo_id` | `par_id → tb_participante`, `rod_id → tb_rodada` | Aposta individual gravada ao finalizar. |
| `tb_turno` | `tur_id` | `par_id → tb_participante`, `rod_id → tb_rodada` | Pontuação e resultado; `par_id` nulo representa o dealer. |
| `tb_carta` | `car_id` | `par_id → tb_participante`, `rod_id → tb_rodada` | Código, imagem, ordem, visibilidade, valor e naipe; `par_id` nulo representa o dealer. |

```mermaid
erDiagram
  tb_usuario ||--o{ tb_sala : cria
  tb_usuario ||--o{ tb_participante : participa
  tb_sala ||--o{ tb_participante : possui
  tb_sala ||--o{ tb_rodada : possui
  tb_rodada ||--o{ tb_aposta : registra
  tb_rodada ||--o{ tb_turno : registra
  tb_rodada ||--o{ tb_carta : registra
  tb_participante o|--o{ tb_turno : joga
  tb_participante o|--o{ tb_carta : recebe
  tb_participante ||--o{ tb_aposta : faz
```

## Consultas importantes

- `SalaRepository.entrarSala()` verifica sala e participação ativa; insere `par_saldo = 1000`. Ao sair, `sairSala()` preenche `par_dtsaida`.
- `BlackjackRepository.obterParticipantesAtivos()` busca participantes por sala e ordena pelo campo `par_ordem`, depois ID.
- `criarRodada()` grava início e `rod_codigobaralho`. `verificarEstrutura()` verifica se `tur_status` aceita `Parou`, `Empatou` e `Blackjack`.
- `finalizarRodada()` inicia transação, bloqueia a rodada com `SELECT ... FOR UPDATE`, rejeita uma rodada já finalizada, grava apostas e turnos, soma o lucro ao saldo, grava dealer/cartas e o fim. Em erro, faz rollback.
- `UsuarioRepository.obterTodos()` primeiro encontra salas ativas do solicitante e então retorna somente IDs e nomes de participantes ativos dessas salas.

O [banco.sql](../../backend/database/banco.sql) já contém os três status necessários. O teste usa uma tabela **temporária** com enum antigo e a altera apenas na própria conexão para verificar a detecção. Não existe nem é necessário para um banco novo o arquivo de migração antes mencionado no README.

## Cuidados

O saldo é da participação, não uma carteira global. Sair e entrar novamente cria outra participação com 1000; essa limitação está documentada, sem alterar a regra ambígua do enunciado. A rodada ativa fica em memória, não integralmente no banco. Todas as consultas aqui descritas são feitas com parâmetros; isso não significa que segurança ou concorrência estejam exaustivamente comprovadas.
