# RT-001 Roteiro de teste e resultados

Resultado: 13 de 13 casos passaram na execução final (25/11/2026, 20:03 a 20:07 UTC). Os critérios de aprovação foram escritos a partir do MD-001 antes de rodar, e o roteiro é executado por um script ([bancada/roteiro.js](../bancada/roteiro.js)), sem intervenção manual.

## Método

1. O simulador volta ao estado inicial, sem falhas, e o controlador recebe rearme.
2. Espera de estabilização e checagem da pré-condição: nenhum alarme ativo antes da falha.
3. A falha é injetada no simulador e o script mede o tempo até cada efeito esperado, lendo o controlador a cada 0,1 s.
4. O resultado é comparado com o critério do MD-001. A margem de até 1 s cobre o ciclo do controlador (0,1 s), o passo do simulador (0,1 s) e a amostragem.

O "nível real" citado em alguns casos vem do canal do instrutor do simulador. O controlador não enxerga esse valor.

![Simulador de campo no Node-RED](img/sim_lt101_falha.png)

## Resultados da execução final

| Teste | Causa | Caso | Critério (MD-001) | Medido | Resultado |
| --- | --- | --- | --- | --- | --- |
| T01 | — | Operação normal, 60 s | LT-101 entre 30% e 70% (tolerância de 3 pontos); FT-101 em 5,0 ± 0,5 m³/h; nenhum alarme | LT-101 de 28,4% a 71,4%; FT-101 de 5,00 a 5,00 m³/h; alarmes: 0 | PASSOU |
| T02 | C3 | LT-101 em 0 mA (fio rompido) | Alarme de falha de sinal do LT-101 em até 1 s; XV-101 comandada a fechar; P-101 mantém o estado | alarme em 0,2 s; XV-101 comando 0; P-101 comando 1→1 | PASSOU |
| T03 | C3 | LT-101 em 22 mA (acima de 21 mA) | Alarme de falha de sinal do LT-101 em até 1 s; XV-101 comandada a fechar; P-101 mantém o estado | alarme em 0,2 s; XV-101 comando 0; P-101 comando 1→1 | PASSOU |
| T04 | C4 | LT-101 congelado | Alarme de LT-101 congelado em até 15 s (janela) + 2 s; XV-101 comandada a fechar | alarme em 14,7 s; XV-101 comando 0; nível real 56,3%, LT-101 28,5% | PASSOU |
| T05 | C1 | Nível real cai com o LT-101 em falha | P-101 desliga em até 1 s após a LSLL-101; alarme de nível muito baixo | LSLL-101 atuou 18,0 s após a falha, nível real 4,9%; P-101 desligou 0,0 s depois | PASSOU |
| T06 | C11 | LSLL-101 atuada com LT-101 em nível normal | P-101 desliga em até 1 s (a chave prevalece); alarme de discrepância em até 3 s + 1 s | P-101 desligou em 0,1 s; discrepância em 3,0 s; LT-101 36,2% | PASSOU |
| T07 | C6 | XV-101 não abre | Alarme de falha ao abrir em 10 s ± 1 s após o comando; comando de abertura retirado | alarme 9,7 s após o comando; XV-101 comando 0; abertura real 0% | PASSOU |
| T08 | C6 | ZSO-101 não sinaliza (válvula abre) | Alarme de falha ao abrir em 10 s ± 1 s após o comando; comando de abertura retirado | alarme 9,7 s após o comando; XV-101 comando 0; abertura real 83% | PASSOU |
| T09 | C9 | P-101 sem confirmação de operação | Alarme de falha ao partir em 5 s ± 1 s; comando da P-101 retirado; FV-101 fechada (saída 0%) | alarme em 5,0 s; P-101 comando 0; saída FIC-101 0% | PASSOU |
| T10 | C5 | FT-101 em 0 mA (fio rompido) | Alarme de falha de sinal em até 1 s; FIC-101 vai para manual; saída mantida (± 1 ponto) | alarme em 0,1 s; FIC-101 manual; saída 50% → 50% | PASSOU |
| T11 | C12 | FV-101 travada com mudança de setpoint (5 → 8 m³/h) | Alarme de desvio de posição em até 10 s após o desvio passar de 10% (prazo total 13 s) | alarme em 10,0 s; saída 100%, ZT-101 50% | PASSOU |
| T12 | C2 | Nível muito alto no TQ-102 | P-101 desliga e FV-101 fecha em até 1 s; alarme de nível muito alto | LSHH-102 atuou com nível real 90,1%; P-101 e FV-101 em 0,0 s | PASSOU |
| T13 | C13 | LT-102 em 0 mA (fio rompido) | Alarme de falha de sinal em até 1 s; nenhuma ação na P-101 e na XV-101 | alarme em 0,1 s; P-101 comando 1→1 (XV-101 não registrada) | PASSOU |

Arquivos brutos: [resultados/](../resultados/).

## O que os casos mostram além do "passou"

- **T04:** o LT-101 congelou em 28,5%, abaixo do ponto de abertura. Sem o diagnóstico, a XV-101 ficaria aberta com o nível real subindo (56,3% no momento do alarme).
- **T07 e T08:** o mesmo alarme para duas falhas diferentes. No T08 a válvula tinha aberto 83% quando o comando foi retirado. A limitação já estava declarada no MD-001 (5.4), e o teste confirma o comportamento descrito.
- **T06:** a bomba parou com o tanque em nível normal, porque a chave prevalece. É a escolha registrada na C11, não um defeito.

## Histórico de execuções

| Execução | Resultado | O que aconteceu | Ação |
| --- | --- | --- | --- |
| 1 | 12 de 13 | T12 reprovado por erro do roteiro: a LSHH-102 atuou durante a estabilização e a amostragem perdeu o pulso. A lógica tinha desligado a P-101 no mesmo ciclo. | Roteiro do T12 corrigido (início em 85%, sem estabilização) |
| 2 | 13 de 13 | Nos casos T04 e T06 apareceu um alarme de falha de sinal herdado do caso anterior: o rearme chegou antes de o simulador atualizar o sinal. | Espera de 0,5 s antes do rearme e checagem de pré-condição em todo caso |
| 3 (final) | 13 de 13 | Pré-condição sem alarmes em todos os casos que a exigem | — |

Nenhuma das correções mexeu na lógica do controlador: os dois problemas estavam no procedimento de teste.

## Fora do roteiro nesta revisão

C7 (falha ao fechar da XV-101), C8 (fins de curso incoerentes) e C10 (falha ao parar da P-101) estão implementados mas não foram testados. Também não foi testado o retorno à normalidade depois de cada falha.
