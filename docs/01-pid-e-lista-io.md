# P&ID e lista de I/O

Projeto exemplo, feito para a bancada: o TQ-101 recebe alimentação pela XV-101 e a P-101 transfere para o TQ-102 com vazão controlada pela FIC-101. As chaves LSLL-101 e LSHH-102 são independentes dos transmissores, de propósito: o diagnóstico de um transmissor nunca depende dele mesmo.

![P&ID simplificado](img/pid.png)

*Símbolos simplificados no estilo ISA-5.1. Revisão 0, 25/11/2026.*

## Lista de I/O

| Tag | Descrição | Tipo | Faixa / lógica | Falha segura do elemento final | Diagnóstico previsto (MD-001) |
| --- | --- | --- | --- | --- | --- |
| LT-101 | Nível TQ-101 | AI 4-20 mA | 0 a 100 % | n/a | NE 43 (5.1); congelado (5.2); discrepância com LSLL-101 (5.6) |
| LSLL-101 | Nível muito baixo TQ-101 | DI | 1 = atuada (nível ≤ 5 %) | n/a | discrepância com LT-101 (5.6) |
| XV-101 | Válvula de entrada TQ-101 | DO | 1 = abrir | fecha | falha ao abrir / fechar (5.4) |
| ZSO-101 | XV-101 aberta | DI | 1 = aberta | n/a | fins de curso incoerentes (5.4) |
| ZSC-101 | XV-101 fechada | DI | 1 = fechada | n/a | fins de curso incoerentes (5.4) |
| P-101 | Bomba de transferência | DO | 1 = ligar | desliga | falha ao partir / parar (5.5) |
| P-101 RUN | Retorno de operação P-101 | DI | 1 = em operação | n/a | falha ao partir / parar (5.5) |
| FT-101 | Vazão de transferência | AI 4-20 mA | 0 a 10 m³/h | n/a | NE 43 (5.3) |
| FV-101 | Válvula de controle de vazão | AO 4-20 mA | 0 a 100 % | fecha | desvio de posição (5.7) |
| ZT-101 | Posição FV-101 | AI 4-20 mA | 0 a 100 % | n/a | usado no desvio de posição (5.7) |
| LT-102 | Nível TQ-102 | AI 4-20 mA | 0 a 100 % | n/a | NE 43 (5.1) |
| LSHH-102 | Nível muito alto TQ-102 | DI | 1 = atuada (nível ≥ 90 %) | n/a | sem diagnóstico próprio nesta revisão |

Na bancada, os sinais 4-20 mA chegam ao controlador como corrente em µA por Modbus TCP, para que os limites da NE 43 possam ser testados sem cartão físico. Num CLP real, essa leitura vem do cartão analógico, que normalmente também tem diagnóstico próprio de canal (o manual do AI523 da ABB, por exemplo, lista subfluxo, sobrefluxo e fio rompido).
