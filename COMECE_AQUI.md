# Comece aqui

Primeira vez por aqui? Calma, você não precisa entender o projeto inteiro para ver ele funcionando. São três níveis. Cada um funciona sozinho, e você para no que quiser.

| Nível | Tempo | Precisa de | O que você vê |
|---|---|---|---|
| 1. Ver o resultado | 5 min | Só o navegador | Os 13 casos de teste e o que cada um provocou |
| 2. Rodar a bancada | 15 min | Node.js | A tela de operação e os 13 casos rodando no seu computador |
| 3. Quebrar um sensor | 5 min | O mesmo do nível 2 | O alarme que aparece quando você corta um sinal |

**Uma palavra antes.** O processo é simples: uma bomba tira líquido de um tanque e manda para outro. A pergunta é o que a lógica faz quando o **sensor** falha, e não o processo. Um fio partido no medidor de nível não pode ser lido como tanque vazio.

## Nível 1. Ver o resultado

1. Abra o [relatório da última execução](https://mandyfreire.github.io/diagnostico-io-clp/), que o GitHub gera sozinho a cada mudança no projeto.
2. Escolha um caso e procure a linha dele na [matriz de causa e efeito](docs/03-matriz-causa-efeito.md). A matriz diz o que devia acontecer, e o relatório diz o que aconteceu.

## Nível 2. Rodar a bancada

1. Instale o Node.js 22 em [nodejs.org](https://nodejs.org/en/download).
2. Baixe o projeto. Quem usa Git faz `git clone https://github.com/MandyFreire/diagnostico-io-clp.git`. Quem não usa clica em **Code** e depois em **Download ZIP** aqui no GitHub, e descompacta.
3. Abra um terminal na pasta do projeto e instale:

   ```
   cd bancada
   npm install
   ```

4. Abra quatro terminais na pasta `bancada`, um para cada comando, nesta ordem:

   | Terminal | Comando | Papel |
   |---|---|---|
   | 1 | `npx node-red -s settings_sim.js` | O campo: tanques, bomba, válvulas e sensores |
   | 2 | `node controlador.js` | O CLP |
   | 3 | `npx node-red -s settings_hmi.js` | A tela de operação |
   | 4 | `node roteiro.js` | O teste |

5. Com os três primeiros rodando, abra http://localhost:1881/dashboard/transferencia e só depois inicie o quarto.

O roteiro leva cerca de 5 minutos. Deixe a tela aberta ao lado e veja os alarmes aparecerem enquanto cada falha é provocada. O esperado é passarem 13 de 13.

## Nível 3. Quebrar um sensor

Com os terminais 1, 2 e 3 abertos e o roteiro terminado, corte o sinal do medidor de nível LT-101.

Windows (PowerShell)
```
Invoke-RestMethod -Method Post -Uri http://localhost:1880/sim/falha -ContentType "application/json" -Body '{"alvo":"LT101","tipo":"aberto"}'
```

Mac ou Linux
```
curl -X POST http://localhost:1880/sim/falha -H "Content-Type: application/json" -d '{"alvo":"LT101","tipo":"aberto"}'
```

O sinal vai a 0 mA. A tela marca **FALHA DE SINAL** no LT-101 e abre o alarme, em vez de tratar aquele zero como tanque vazio. Para desfazer, use o mesmo comando com o endereço `http://localhost:1880/sim/limpar`. As outras falhas estão na [API do instrutor](README.md#api-do-instrutor-simulador).

## Deu ruim?

| Sintoma | O que fazer |
|---|---|
| Porta em uso | A bancada usa 1880, 1881, 5020 e 5021. Feche o que estiver nelas, principalmente outro Node-RED |
| `ECONNREFUSED` no roteiro ou no controlador | O terminal 1 ainda não terminou de abrir. Espere aparecer `Started flows` e tente de novo |
| O PowerShell bloqueia o `npm` ou o `npx` | Rode uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` e tente de novo |

## Por onde seguir

- [README.md](README.md), com a ideia central, a bancada e as limitações
- [MD-001](docs/02-MD-001-memorial-descritivo.md), o memorial que diz o que fazer em cada falha
- [RT-001](docs/05-RT-001-roteiro-e-resultados.md), o roteiro e o histórico de execuções
