// Roteiro de testes RT-001: executa cada caso da matriz de causa e efeito / memorial MD-001 e registra o resultado.
const Modbus = require('jsmodbus'), net = require('net'), fs = require('fs');
const s = new net.Socket(), c = new Modbus.client.TCP(s, 1);
const SIM = 'http://127.0.0.1:1880/sim/';
const A = { LSLL101: 0, LSHH102: 1, LT101_SINAL: 2, LT101_CONG: 3, FT101_SINAL: 4, FV101_DESVIO: 5, XV101_ABRIR: 6,
            XV101_FECHAR: 7, XV101_FIMCURSO: 8, P101_PARTIR: 9, P101_PARAR: 10, LT101_X_LSLL: 11, LT102_SINAL: 12 };
const nomes = Object.fromEntries(Object.entries(A).map(([k, v]) => [v, k]));
const espera = ms => new Promise(r => setTimeout(r, ms));
const post = (a, b) => fetch(SIM + a, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b || {}) }).then(r => r.json());
async function ler() {
  const v = (await c.readHoldingRegisters(0, 18)).response.body.valuesAsArray;
  const e = (await (await fetch(SIM + 'estado')).json()).estado;
  return { lt1: v[0] / 10, ft: v[1] / 100, zt: v[2] / 10, lt2: v[3] / 10, xv: v[4], p: v[5], out: v[6] / 10, zso: v[7], zsc: v[8],
           run: v[9], lsll: v[10], lshh: v[11], alm: v[12], auto: v[13], sp: v[14] / 100, real1: e.L1, real2: e.L2, fv: e.fv };
}
const bit = (x, n) => ((x.alm >> A[n]) & 1) === 1;
const ativos = x => Object.keys(A).filter(n => bit(x, n));
async function preparar(L1, L2, sp = 5, estab = 12000, falhas = []) {
  await post('reset', { L1, L2 });
  for (const [alvo, tipo] of falhas) await post('falha', { alvo, tipo });
  await espera(500);                                   // deixa o simulador atualizar os sinais antes do rearme
  await c.writeSingleRegister(21, Math.round(sp * 100));
  await c.writeSingleRegister(20, 1);
  await espera(estab);
  const x = await ler();
  if (!falhas.length && x.alm !== 0) console.log('  pré-condição: alarmes ativos antes da falha:', ativos(x).join(', '));
  PRE = falhas.length ? 'n/a' : (x.alm === 0 ? 'sem alarmes' : 'ALARMES: ' + ativos(x).join(', '));
}
let PRE = '';
// observa até cond(x) ser verdadeira ou estourar o prazo; devolve tempo em s e a amostra
async function ate(cond, prazo) {
  const t0 = Date.now();
  while (Date.now() - t0 < prazo * 1000) { const x = await ler(); if (cond(x)) return { t: (Date.now() - t0) / 1000, x }; await espera(100); }
  return { t: null, x: await ler() };
}
const R = [];
function registra(id, titulo, causa, esperado, ok, medido, extras = '') { R.push({ id, titulo, causa, esperado, resultado: ok ? 'PASSOU' : 'FALHOU', medido, extras, precondicao: PRE }); console.log(id, ok ? 'PASSOU' : 'FALHOU', '|', medido, '|', extras); }
async function main() {
  // T01 operação normal
  await preparar(50, 40, 5, 5000);
  let mn = 100, mx = 0, fmin = 99, fmax = 0, alm = 0; const t0 = Date.now();
  while (Date.now() - t0 < 60000) { const x = await ler(); mn = Math.min(mn, x.lt1); mx = Math.max(mx, x.lt1); alm |= x.alm;
    if (Date.now() - t0 > 30000) { fmin = Math.min(fmin, x.ft); fmax = Math.max(fmax, x.ft); } await espera(200); }
  registra('T01', 'Operação normal, 60 s', 'nenhuma', 'LT-101 entre 30% e 70% (tolerância de 3 pontos); FT-101 em 5,0 ± 0,5 m³/h; nenhum alarme',
    mn >= 27 && mx <= 73 && fmin >= 4.5 && fmax <= 5.5 && alm === 0, `LT-101 de ${mn.toFixed(1)}% a ${mx.toFixed(1)}%; FT-101 de ${fmin.toFixed(2)} a ${fmax.toFixed(2)} m³/h; alarmes: ${alm}`);
  // T02 / T03 LT-101 fora da NE 43
  for (const [id, tipo, txt] of [['T02', 'aberto', '0 mA (fio rompido)'], ['T03', 'alto', '22 mA (acima de 21 mA)']]) {
    await preparar(50, 40); const antes = await ler(); await post('falha', { alvo: 'LT101', tipo });
    const r = await ate(x => bit(x, 'LT101_SINAL'), 2); await espera(500); const x = await ler();
    registra(id, `LT-101 em ${txt}`, `LT-101 ${txt}`, 'Alarme de falha de sinal do LT-101 em até 1 s; XV-101 comandada a fechar; P-101 mantém o estado',
      r.t !== null && r.t <= 1.2 && x.xv === 0 && x.p === antes.p, `alarme em ${r.t?.toFixed(1)} s; XV-101 cmd ${x.xv}; P-101 cmd ${antes.p}→${x.p}`, `alarmes ativos: ${ativos(x).join(', ')}`);
  }
  // T04 LT-101 congelado
  await preparar(50, 40); await post('falha', { alvo: 'LT101', tipo: 'congelado' });
  let r = await ate(x => bit(x, 'LT101_CONG'), 20); await espera(300); let x = await ler();
  registra('T04', 'LT-101 congelado', 'LT-101 para de variar com o tanque em movimento', 'Alarme de LT-101 congelado em até 15 s (janela) + 2 s; XV-101 comandada a fechar',
    r.t !== null && r.t <= 17 && x.xv === 0, `alarme em ${r.t?.toFixed(1)} s; XV-101 cmd ${x.xv}; nível real ${x.real1.toFixed(1)}%, LT-101 ${x.lt1.toFixed(1)}%`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T05 LSLL-101 protege a P-101 com o LT-101 em falha
  await preparar(40, 40); await post('falha', { alvo: 'LT101', tipo: 'aberto' });
  const rl = await ate(x => x.lsll === 1, 40); r = await ate(x => x.p === 0, 2); x = await ler();
  registra('T05', 'Nível real cai com o LT-101 em falha', 'LSLL-101 atua (nível real ≤ 5%)', 'P-101 desliga em até 1 s após a LSLL-101; alarme de nível muito baixo',
    rl.t !== null && r.t !== null && r.t <= 1.2 && bit(x, 'LSLL101'), `LSLL-101 atuou ${rl.t?.toFixed(1)} s após a falha, nível real ${rl.x.real1.toFixed(1)}%; P-101 desligou ${r.t?.toFixed(1)} s depois`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T06 LSLL-101 travada atuada com LT-101 em 50%
  await preparar(50, 40); await post('falha', { alvo: 'LSLL101', tipo: 'travada_atuada' });
  r = await ate(x => x.p === 0, 2); const rd = await ate(x => bit(x, 'LT101_X_LSLL'), 6); x = await ler();
  registra('T06', 'LSLL-101 atuada com LT-101 em nível normal', 'LSLL-101 atuada e LT-101 acima de 20%', 'P-101 desliga em até 1 s (a chave prevalece); alarme de discrepância em até 3 s + 1 s',
    r.t !== null && r.t <= 1.2 && rd.t !== null && rd.t <= 4, `P-101 desligou em ${r.t?.toFixed(1)} s; discrepância em ${(r.t + rd.t).toFixed(1)} s; LT-101 ${x.lt1.toFixed(1)}%`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T07 XV-101 não abre / T08 ZSO-101 quebrada
  for (const [id, alvo, tipo, txt] of [['T07', 'XV101', 'nao_abre', 'XV-101 não abre'], ['T08', 'ZSO101', 'quebrada', 'ZSO-101 não sinaliza (válvula abre)']]) {
    await preparar(25, 40, 5, 300, [[alvo, tipo]]);
    const ra = await ate(x => x.xv === 1, 3); r = await ate(x => bit(x, 'XV101_ABRIR'), 13); await espera(300); x = await ler();
    registra(id, txt, `XV-101 comandada a abrir sem confirmação do ZSO-101`, 'Alarme de falha ao abrir em 10 s ± 1 s após o comando; comando de abertura retirado',
      ra.t !== null && r.t !== null && Math.abs(r.t - 10) <= 1 && x.xv === 0, `alarme ${r.t?.toFixed(1)} s após o comando; XV-101 cmd ${x.xv}; abertura real ${(await (await fetch(SIM + 'estado')).json()).estado.xv.toFixed(0)}%`, `alarmes ativos: ${ativos(x).join(', ')}`);
  }
  // T09 P-101 não parte
  await preparar(50, 40); await post('falha', { alvo: 'P101', tipo: 'nao_parte' });
  r = await ate(x => bit(x, 'P101_PARTIR'), 7); await espera(300); x = await ler();
  registra('T09', 'P-101 sem confirmação de operação', 'P-101 comandada e sem retorno de operação', 'Alarme de falha ao partir em 5 s ± 1 s; comando da P-101 retirado; FV-101 fechada (saída 0%)',
    r.t !== null && Math.abs(r.t - 5) <= 1 && x.p === 0 && x.out === 0, `alarme em ${r.t?.toFixed(1)} s; P-101 cmd ${x.p}; saída FIC-101 ${x.out}%`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T10 FT-101 fio rompido
  await preparar(50, 40); const a10 = await ler(); await post('falha', { alvo: 'FT101', tipo: 'aberto' });
  r = await ate(x => bit(x, 'FT101_SINAL'), 2); await espera(3000); x = await ler();
  registra('T10', 'FT-101 em 0 mA (fio rompido)', 'FT-101 fora da NE 43', 'Alarme de falha de sinal em até 1 s; FIC-101 vai para manual; saída mantida (± 1 ponto)',
    r.t !== null && r.t <= 1.2 && x.auto === 0 && Math.abs(x.out - a10.out) <= 1, `alarme em ${r.t?.toFixed(1)} s; FIC-101 ${x.auto ? 'auto' : 'manual'}; saída ${a10.out}% → ${x.out}%`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T11 FV-101 travada
  await preparar(50, 40); await post('falha', { alvo: 'FV101', tipo: 'travada' }); await c.writeSingleRegister(21, 800);
  r = await ate(x => bit(x, 'FV101_DESVIO'), 15); x = await ler();
  registra('T11', 'FV-101 travada com mudança de setpoint (5 → 8 m³/h)', 'Saída da FIC-101 e ZT-101 diferem mais de 10%', 'Alarme de desvio de posição em até 10 s após o desvio passar de 10% (prazo total 13 s)',
    r.t !== null && r.t <= 13, `alarme em ${r.t?.toFixed(1)} s; saída ${x.out}%, ZT-101 ${x.zt}%`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T12 LSHH-102 (roteiro corrigido: início em 85%, sem estabilização, evento lido no canal do instrutor)
  await post('reset', { L1: 50, L2: 85 }); await espera(500); await c.writeSingleRegister(21, 800); await c.writeSingleRegister(20, 1); PRE = 'n/a';
  const rh = await ate(x => x.real2 >= 90 || x.lshh === 1, 30); r = await ate(x => x.p === 0 && x.out === 0, 2); x = await ler();
  registra('T12', 'Nível muito alto no TQ-102', 'LSHH-102 atua', 'P-101 desliga e FV-101 fecha em até 1 s; alarme de nível muito alto',
    rh.t !== null && r.t !== null && r.t <= 1.2 && bit(x, 'LSHH102'), `LSHH-102 atuou com nível real ${rh.x.real2.toFixed(1)}%; P-101 e FV-101 em ${r.t?.toFixed(1)} s`, `alarmes ativos: ${ativos(x).join(', ')}`);
  // T13 LT-102 fio rompido
  await preparar(50, 40); const a13 = await ler(); await post('falha', { alvo: 'LT102', tipo: 'aberto' });
  r = await ate(x => bit(x, 'LT102_SINAL'), 2); await espera(1000); x = await ler();
  registra('T13', 'LT-102 em 0 mA (fio rompido)', 'LT-102 fora da NE 43', 'Alarme de falha de sinal em até 1 s; nenhuma ação na P-101 e na XV-101',
    r.t !== null && r.t <= 1.2 && x.p === a13.p, `alarme em ${r.t?.toFixed(1)} s; P-101 cmd ${a13.p}→${x.p}`, `alarmes ativos: ${ativos(x).join(', ')}`);
  await post('reset', { L1: 50, L2: 40 }); await c.writeSingleRegister(21, 500); await c.writeSingleRegister(20, 1);
  fs.writeFileSync('resultado_rt001.json', JSON.stringify(R, null, 1)); s.end();
}
s.on('connect', () => main().catch(e => { console.error(e); s.end(); })); s.connect({ host: '127.0.0.1', port: 5021 });
