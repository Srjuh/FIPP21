# 05 — Blackjack implementado

Fontes: [blackjackConfig.js](../../backend/blackjack/blackjackConfig.js), [regrasBlackjack.js](../../backend/blackjack/regrasBlackjack.js), [maoBlackjack.js](../../backend/blackjack/maoBlackjack.js) e [rodadaBlackjack.js](../../backend/blackjack/rodadaBlackjack.js).

## Preparação

Cada nova participação recebe 1000. `jogadorPodeJogar()` exige saldo **maior que 10**; o construtor de `RodadaBlackjack` exclui os demais. A rodada captura participantes no início: quem entra depois espera a próxima. Ela inicia na fase `Apostas`.

`validarAposta()` aceita no máximo duas casas, valor finito, não superior ao saldo e mínimo de 10. **O mínimo de aposta é uma escolha adicional da implementação**, não um valor especificado no enunciado. Cada jogador aposta uma vez. Quando todos apostam, `#distribuir()` compra duas cartas por apostador e duas para o dealer; também existe botão de distribuição antecipada, que exclui quem ainda não apostou.

O saldo exibido não é debitado no momento da aposta: no final é aplicada a **variação líquida**. Por exemplo, saldo 1000, aposta 50: vitória comum termina com 1050; derrota, 950; empate, 1000; natural vencedor, 1075. Em termos de retorno bruto, correspondem a 100, 0, 50 e 125 respectivamente.

## Pontos e ações

`CartaEntity.valorDaCartaApi()` converte números, figuras para 10 e ás para 11. `MaoBlackjack.calcular()` soma cartas e reduz um ás de 11 para 1 enquanto o total ultrapassar 21. Exemplos: Ás + Ás + 9 = 21; Ás + Rei = natural 21; Ás + 5 + 5 = 21, mas não natural.

`#validarVez()` só permite a ação do jogador atual. `pedirCarta()` compra pela API; acima de 21 marca `Estourou` e aplica perda. Ao atingir 21, para automaticamente. `parar()` encerra a jogada. `#executar()` serializa as ações da rodada.

O estado enviado em `obterEstado()` mostra apenas `{visivel: false}` para a carta fechada do dealer. Quando todos acabam, `#finalizar()` revela as cartas e compra enquanto o dealer tiver 16 ou menos; para com 17 ou mais, inclusive soft 17. Uma opção interna antecipa a finalização quando o dealer tem natural.

## Resultado

`resolverResultado()` compara cada mão individualmente: estouro do jogador perde mesmo se o dealer estourar; natural contra natural empata; natural vence uma mão 21 posterior; dealer estourado perde para jogadores não estourados. `calcularLucro()` devolve +1×, +1,5×, 0 ou -1× a aposta. `BlackjackRepository.finalizarRodada()` persiste esse lucro junto aos detalhes.

**Exemplo com dois jogadores:** A aposta 50 e para com 19; B aposta 75 e estoura; dealer para com 18. A ganha 50 líquidos, B perde 75, independentemente um do outro. Se o dealer estourar, A ainda vence e B continua perdendo.

## Verificação

[blackjack.test.js](../../backend/test/blackjack.test.js) cobre resultados e distribuição com cartas controladas; [banco.test.js](../../backend/test/banco.test.js) verifica persistência em tabelas temporárias MySQL. A API real é usada pelo [baralhoService.js](../../backend/services/baralhoService.js) e foi exercitada separadamente na simulação.
