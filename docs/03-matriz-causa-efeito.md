# Matriz de causa e efeito

Cada linha é uma causa do memorial MD-001; cada X é um efeito que a lógica tem que produzir. A última coluna diz qual caso do RT-001 verifica a linha. Três linhas ficaram sem teste nesta revisão, e isso está marcado.

| # | Causa | XV-101 fecha | P-101 desliga | FV-101 a 0 % | FIC-101 em manual | Alarme | Retido até rearme | MD-001 | Teste |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | LSLL-101 atuada | | X | X (pela 3.3) | | X | X | 4.1 | T05 |
| C2 | LSHH-102 atuada | | X | X | | X | X | 4.1 | T12 |
| C3 | LT-101 ≤ 3,6 mA ou ≥ 21,0 mA | X | | | | X | X | 5.1 | T02, T03 |
| C4 | LT-101 congelado com fluxo no tanque | X | | | | X | X | 5.2 | T04 |
| C5 | FT-101 ≤ 3,6 mA ou ≥ 21,0 mA | | | | X (saída mantida) | X | X | 5.3 | T10 |
| C6 | XV-101 sem ZSO-101 10 s após abrir | X (comando retirado) | | | | X | X | 5.4 | T07, T08 |
| C7 | XV-101 sem ZSC-101 10 s após fechar | | | | | X | X | 5.4 | não testado |
| C8 | ZSO-101 e ZSC-101 juntos por 1 s | | | | | X | X | 5.4 | não testado |
| C9 | P-101 sem retorno 5 s após comando | | X | X (pela 3.3) | | X | X | 5.5 | T09 |
| C10 | P-101 com retorno 5 s após desligar | | | | | X | X | 5.5 | não testado |
| C11 | LSLL-101 atuada e LT-101 válido > 20 % por 3 s | | X (pela C1) | | | X | X | 5.6 | T06 |
| C12 | Saída FIC-101 e ZT-101 diferem > 10 pontos por 10 s | | | | | X | X | 5.7 | T11 |
| C13 | LT-102 ≤ 3,6 mA ou ≥ 21,0 mA | | | | | X | X | 5.1 | T13 |

A linha C11 mostra uma escolha de projeto que precisa ser explícita: com chave e transmissor discordando, a bomba para. Quem decide isso é a análise de risco do processo; a matriz só deixa a decisão visível.
