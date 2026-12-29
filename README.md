# Diagnóstico de I/O na lógica: do P&ID ao teste

**Primeira vez por aqui?** Comece pelo [COMECE_AQUI.md](COMECE_AQUI.md). Em 5 minutos, sem instalar nada, você vê como cada falha de sinal vira um teste.

[![RT-001](https://github.com/MandyFreire/diagnostico-io-clp/actions/workflows/rt001.yml/badge.svg)](https://github.com/MandyFreire/diagnostico-io-clp/actions/workflows/rt001.yml) · [relatório da última execução](https://mandyfreire.github.io/diagnostico-io-clp/)

Projeto exemplo de diagnóstico de I/O em lógica de controle, com os documentos de engenharia e uma bancada de teste em software que verifica cada diagnóstico contra o memorial descritivo.

A ideia central: diagnóstico de I/O não é uma rotina acrescentada no fim do programa. Ele nasce nos documentos e desce até o teste:

1. **P&ID** mostra quais instrumentos existem e quais são independentes entre si.
2. **Memorial descritivo** diz o que a lógica faz em cada falha de sinal, com números.
3. **Matriz de causa e efeito** transforma cada item do memorial numa linha causa → efeito.
4. **Lógica** é escrita a partir da matriz, citando o item do memorial.
5. **Roteiro de teste** verifica cada linha da matriz contra um critério escrito antes de rodar.

## Documentos

| Documento | Conteúdo |
| --- | --- |
| [P&ID e lista de I/O](docs/01-pid-e-lista-io.md) | Processo TQ-101 → P-101 → FV-101 → TQ-102 e os 12 sinais |
| [MD-001 Memorial descritivo](docs/02-MD-001-memorial-descritivo.md) | Operação, intertravamentos e 7 diagnósticos de I/O |
| [Matriz de causa e efeito](docs/03-matriz-causa-efeito.md) | 13 causas, efeitos e o teste que verifica cada uma |
| [Diagramas lógicos](docs/04-diagramas-logicos.md) | Validação de sinal analógico e confirmação de comando |
| [RT-001 Roteiro e resultados](docs/05-RT-001-roteiro-e-resultados.md) | 13 casos automáticos e o histórico de execuções |

![P&ID simplificado](docs/img/pid.png)

## Diagnósticos implementados

- Sinal analógico fora da NAMUR NE 43 (≤ 3,6 mA ou ≥ 21,0 mA) no LT-101, FT-101 e LT-102.
- LT-101 congelado, só quando há evidência de fluxo no tanque.
- XV-101 sem confirmação de fim de curso no tempo (falha ao abrir / fechar, fins de curso incoerentes).
- P-101 sem retorno de operação no tempo (falha ao partir / parar).
- Discrepância entre a chave LSLL-101 e o LT-101.
- Desvio entre a saída da FIC-101 e a posição da FV-101 (ZT-101).
- FT-101 inválido leva a FIC-101 para manual com a saída mantida.

## Resultado

Execução final do RT-001: **13 de 13 casos passaram** (25/11/2026). As duas falhas encontradas ao longo das execuções foram do roteiro de teste, não da lógica, e estão registradas no [histórico](docs/05-RT-001-roteiro-e-resultados.md#histórico-de-execuções). Três linhas da matriz (C7, C8, C10) estão implementadas mas não foram testadas nesta revisão.

| Operação normal | LT-101 em 0 mA | LSLL-101 desliga a bomba |
| --- | --- | --- |
| ![](docs/img/ihm_normal.png) | ![](docs/img/ihm_lt101_falha.png) | ![](docs/img/ihm_lsll.png) |

## Bancada

Três programas conversam por Modbus TCP, como campo, CLP e supervisório:

| Parte | Arquivo | Porta |
| --- | --- | --- |
| Simulador de campo (processo, sinais em µA, injeção de falhas) | `bancada/flows_sim.json` | Modbus 5020; editor http://localhost:1880 |
| Controlador de teste (papel do CLP, ciclo de 100 ms) | `bancada/controlador.js` | Modbus 5021 |
| Supervisório | `bancada/flows_hmi.json` | http://localhost:1881/dashboard/transferencia |
| Roteiro RT-001 (13 casos, automático) | `bancada/roteiro.js` | grava `resultado_rt001.json` |

### Como rodar

Requer Node.js 20 ou mais novo (testado com Node.js 22).

```bash
cd bancada
npm install
npx node-red -s settings_sim.js   # terminal 1: simulador de campo
node controlador.js               # terminal 2: controlador
npx node-red -s settings_hmi.js   # terminal 3: supervisório (opcional)
node roteiro.js                   # terminal 4: roda os 13 casos (cerca de 5 min)
```

### Teste automático a cada alteração

O RT-001 também roda sozinho no GitHub Actions (`.github/workflows/rt001.yml`). A cada alteração no repositório, um servidor do GitHub sobe o simulador de campo e o controlador, executa os 13 casos e publica o [relatório](https://mandyfreire.github.io/diagnostico-io-clp/) no GitHub Pages. Se algum caso falhar, a execução fica vermelha e o selo no topo deste README muda.

É a mesma prática de integração contínua usada em software, aplicada à lógica de controle: nenhuma mudança na lógica passa sem que todos os diagnósticos sejam verificados de novo. Para rodar o mesmo fluxo localmente (Linux, macOS ou Git Bash): `bash bancada/rodar-rt001.sh`.

### API do instrutor (simulador)

- `POST /sim/reset` `{"L1":50,"L2":40}`: níveis iniciais e limpa falhas
- `POST /sim/falha` `{"alvo":"LT101","tipo":"aberto"}`. Tipos: `aberto` (0 mA), `alto` (22 mA), `congelado` para LT101, FT101, ZT101, LT102; `nao_abre` (XV101); `quebrada` (ZSO101); `nao_parte` (P101); `travada` (FV101); `travada_atuada` (LSLL101)
- `POST /sim/limpar`: remove as falhas
- `GET /sim/estado`

### Registradores do controlador (porta 5021, holding)

HR0 LT-101 %×10 · HR1 FT-101 m³/h×100 · HR2 ZT-101 %×10 · HR3 LT-102 %×10 · HR4 XV-101 comando · HR5 P-101 comando · HR6 saída FIC-101 %×10 · HR7 ZSO-101 · HR8 ZSC-101 · HR9 P-101 em operação · HR10 LSLL-101 · HR11 LSHH-102 · HR12 palavra de alarmes · HR13 FIC-101 auto (1) / manual (0) · HR14 setpoint ×100 · HR15–17 qualidade LT-101 / FT-101 / LT-102. Comandos: HR20 = 1 rearme; HR21 = setpoint de vazão ×100.

## Limitações

- O controlador é um programa escrito para o teste, não um CLP, e os sinais chegam por Modbus TCP, não por cartão. A bancada valida a lógica e o memorial, não o hardware, o tempo de varredura real nem o diagnóstico do próprio cartão.
- Tempos e limites do projeto (janela de 15 s, 10 s para a válvula, 5 s para a bomba) são valores de exemplo reduzidos para a bancada. Só os limites da NE 43 vêm de referência externa.
- Projeto exemplo de lógica de processo; não é função instrumentada de segurança (SIS).

## Referências

- [NAMUR NE 43, informações básicas (Beckhoff Information System)](https://infosys.beckhoff.com/content/1033/el31xx/4009211275.html)
- [AI523, diagnóstico (ABB, ajuda do AC500)](https://help.plc.abb.com/AI523_Diagnosis.html)
- [Process Valve, PVLV (Rockwell, Studio 5000 v38)](https://www.rockwellautomation.com/en-us/docs/studio-5000-logix-designer/38-01/contents-ditamap/instruction-set/plantpax-instructions/pvlv.html)
- [Process Motor, PMTR (Rockwell, Studio 5000 v38)](https://www.rockwellautomation.com/en-gb/docs/studio-5000-logix-designer/38-02/contents-ditamap/instruction-set/plantpax-instructions/pmtr.html)
- [ISA5.2, Binary Control Logic Diagrams for Process Operations (ISA)](https://www.isa.org/standards-and-publications/isa-standards/isa-standards-committees/isa5-2)
- [ANSI/ISA-5.1-2024 (ANSI Blog)](https://blog.ansi.org/ansi-isa-5-1-2024-instrumentation-symbols/)
- [Node-RED](https://nodered.org), [jsmodbus](https://www.npmjs.com/package/jsmodbus), [Node-RED Dashboard 2.0](https://dashboard.flowfuse.com)

## Autora

Amanda Freire, Senior Automation & Control Systems Engineer.

## Licença

MIT. Veja [LICENSE](LICENSE).
