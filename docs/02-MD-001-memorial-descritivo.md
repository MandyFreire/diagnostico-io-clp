# MD-001 Memorial descritivo

Revisão 0, 25/11/2026. Projeto exemplo para a bancada de teste. Os valores de ajuste da seção 6 são do projeto, não de norma, e os tempos foram reduzidos para caber na escala de tempo da bancada.

## 1. Objetivo

Definir como o sistema de transferência TQ-101 → TQ-102 opera, quais intertravamentos protegem os equipamentos e, principalmente, o que a lógica faz quando um sinal de campo deixa de ser confiável. Cada item numerado aqui vira uma linha da matriz de causa e efeito e pelo menos um caso do roteiro RT-001.

## 2. Referências

- NAMUR NE 43: limites de corrente para informação de falha em transmissores 4-20 mA (consultada via documentação Beckhoff).
- ISA-5.1: identificação e símbolos de instrumentação. ISA-5.2: diagramas lógicos binários.
- Rockwell PlantPAx, instruções PVLV e PMTR: referência de mercado para falha de válvula por fim de curso e falha de motor por retorno de operação.

## 3. Operação normal

**3.1 Nível do TQ-101.** A XV-101 abre com LT-101 ≤ 30 % e fecha com LT-101 ≥ 70 %. A XV-101 fica fechada se o LT-101 estiver inválido (5.1 ou 5.2) ou se houver falha ao abrir retida (5.4).

**3.2 P-101.** A bomba opera quando não há intertravamento ativo (4.1), não há falha ao partir retida (5.5) e o LT-101 válido indica mais de 10 %. Com o LT-101 inválido, essa condição de nível deixa de ser avaliada e a proteção contra nível baixo fica só com a LSLL-101, que é independente.

**3.3 FIC-101.** Controle PI da vazão de transferência, setpoint 5,0 m³/h, atuando na FV-101. Saída em 0 % (FV-101 fechada) com a P-101 parada ou com o intertravamento da LSHH-102 ativo.

## 4. Intertravamentos

**4.1** LSLL-101 atuada: desliga a P-101. LSHH-102 atuada: desliga a P-101 e leva a FV-101 a 0 %. Os dois ficam retidos até o rearme (seção 7).

## 5. Diagnóstico de I/O

**5.1 Sinal analógico fora da NE 43.** Corrente ≤ 3,6 mA ou ≥ 21,0 mA é sinal inválido. Entre 3,6 e 3,8 mA e entre 20,5 e 21,0 mA o valor é aceito e limitado à faixa. Ação: LT-101 inválido fecha a XV-101 (3.1); LT-102 inválido só gera alarme. Alarme retido até o rearme.

**5.2 LT-101 congelado.** Se o LT-101 variar menos de 0,2 ponto percentual numa janela de 15 s enquanto há evidência de fluxo no tanque (ZSO-101 indicando aberta, ou P-101 em operação com FT-101 acima de 1 m³/h), o LT-101 é tratado como inválido: alarme e XV-101 fechada. Limitação conhecida: se entrada e saída se equilibrarem de verdade, o diagnóstico pode alarmar sem falha.

**5.3 FT-101 fora da NE 43.** Alarme, FIC-101 vai para manual com a saída mantida no último valor. Retorna a automático só após rearme.

**5.4 XV-101.** Falha ao abrir: comando de abrir sem ZSO-101 em 10 s gera alarme, retira o comando e fica retida até o rearme. Falha ao fechar: comando de fechar sem ZSC-101 em 10 s gera alarme. ZSO-101 e ZSC-101 atuados juntos por 1 s geram alarme de fins de curso incoerentes. Limitação conhecida: a lógica não distingue "a válvula não abriu" de "a válvula abriu e o ZSO-101 não sinalizou"; as duas dão o mesmo alarme.

**5.5 P-101.** Falha ao partir: comando sem retorno de operação em 5 s gera alarme, retira o comando e fica retida até o rearme. Falha ao parar: retorno de operação presente 5 s depois de o comando ser retirado gera alarme.

**5.6 Discrepância LSLL-101 x LT-101.** LSLL-101 atuada com o LT-101 válido acima de 20 % por 3 s gera alarme de discrepância. A P-101 desliga do mesmo jeito: em caso de dúvida, a chave independente prevalece. Isso aceita um desligamento espúrio se a falha for da chave.

**5.7 Desvio de posição da FV-101.** Diferença maior que 10 pontos entre a saída da FIC-101 e o ZT-101 (válido) por 10 s gera alarme. Não há ação automática.

## 6. Parâmetros do projeto

| Parâmetro | Valor | Origem |
| --- | --- | --- |
| Limite inferior de sinal válido | > 3,6 mA | NAMUR NE 43 |
| Limite superior de sinal válido | < 21,0 mA | NAMUR NE 43 |
| Janela / banda de congelamento | 15 s / 0,2 ponto % | projeto (bancada) |
| Tempo de confirmação da XV-101 | 10 s | projeto (o PVLV usa 15 s como padrão) |
| Tempo de confirmação da P-101 | 5 s | projeto (o PMTR usa 15 s como padrão) |
| Desvio da FV-101 | 10 pontos por 10 s | projeto |
| Discrepância LSLL-101 x LT-101 | LT-101 > 20 % por 3 s | projeto |
| Liga/desliga da XV-101 | 30 % / 70 % | projeto |
| Nível mínimo operacional da P-101 | 10 % | projeto |

## 7. Rearme

Alarmes de diagnóstico e intertravamentos ficam retidos até um comando de rearme do operador. O rearme limpa as retenções; se a condição ainda existir, o alarme volta no ciclo seguinte.

## 8. Fora do escopo desta revisão

Diagnóstico da LSHH-102 (só é vigiada pelo próprio intertravamento), falha ao parar da P-101 no roteiro de teste, e qualquer função instrumentada de segurança: este é um exemplo de lógica de processo, não de SIS.
