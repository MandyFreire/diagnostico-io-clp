# Diagramas lógicos

Dois diagramas cobrem a maior parte dos diagnósticos: a validação de um sinal analógico e a confirmação de um comando por retorno de campo. Os blocos são simplificados, no espírito da ISA-5.2 (E, OU, NÃO, atraso e retenção), sem pretender reproduzir a simbologia exata da norma.

![Validação do LT-101](img/logica-1-validacao-lt101.png)

O congelamento só vale com evidência de fluxo: sem essa condição, um tanque parado de verdade seria confundido com transmissor travado. A saída fica retida até o rearme, para o operador ver que algo aconteceu mesmo que o sinal volte.

![Falha ao confirmar comando](img/logica-2-confirmacao-comando.png)

A mesma estrutura serve para a XV-101 (10 s, retorno pelo ZSO-101) e para a P-101 (5 s, retorno de operação). Ao reter a falha, a lógica retira o comando, o que evita deixar uma saída energizada para um equipamento que não responde.
