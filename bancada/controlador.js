// Controlador de teste da bancada TQ-101/TQ-102: faz o papel do CLP (ciclo de 100 ms).
// A lógica segue o memorial descritivo MD-001 e a matriz de causa e efeito. Cada bloco cita o item do memorial.
const Modbus = require('jsmodbus'), net = require('net');
const sock = new net.Socket(), campo = new Modbus.client.TCP(sock, 1);
const hr = Buffer.alloc(64), srv = new net.Server(); new Modbus.server.TCP(srv, { holding: hr }); srv.listen(5021);
const CICLO = 0.1;
// ---- parâmetros do projeto (valores de exemplo, ver memorial seção 6) ----
const P = { NE43_BAIXO: 3.6, NE43_ALTO: 21.0, CONG_JANELA: 15, CONG_BANDA: 0.2, XV_TEMPO: 10, P_TEMPO: 5,
            FV_DESVIO: 10, FV_TEMPO: 10, DISC_LSLL_LT: 20, DISC_TEMPO: 3, XV_ABRE: 30, XV_FECHA: 70, P_MIN: 10,
            KP: 5, TI: 3 };
hr.writeUInt16BE(500, 42);                                   // HR21: setpoint de vazão 5,00 m3/h
// ---- estado ----
const S = { xv: 0, p: 0, out: 0, integ: 0, fic_auto: 1, trava: {}, t: {}, hist: [] };
const A = { LSLL101: 0, LSHH102: 1, LT101_SINAL: 2, LT101_CONG: 3, FT101_SINAL: 4, FV101_DESVIO: 5, XV101_ABRIR: 6,
            XV101_FECHAR: 7, XV101_FIMCURSO: 8, P101_PARTIR: 9, P101_PARAR: 10, LT101_X_LSLL: 11, LT102_SINAL: 12 };
let alarmes = 0;
const temporiza = (nome, cond, seg) => { S.t[nome] = cond ? (S.t[nome] || 0) + CICLO : 0; return S.t[nome] >= seg - 1e-9; };
const ne43 = ma => ma > P.NE43_BAIXO && ma < P.NE43_ALTO;    // MD-001 5.1: fora disso, sinal inválido
const esc = (ma, max) => Math.min(max, Math.max(0, (ma - 4) / 16 * max));
async function ciclo() {
  try {
    const ir = (await campo.readInputRegisters(0, 4)).response.body.valuesAsArray.map(v => v / 1000);
    const di = (await campo.readDiscreteInputs(0, 5)).response.body.valuesAsArray;
    const [mLT1, mFT, mZT, mLT2] = ir, [zso, zsc, run, lsll, lshh] = di.map(Boolean);
    if (hr.readUInt16BE(40) === 1) { S.trava = {}; S.t = {}; S.hist = []; hr.writeUInt16BE(0, 40); }   // HR20: rearme
    const sp = hr.readUInt16BE(42) / 100;
    const ok1 = ne43(mLT1), okF = ne43(mFT), okZ = ne43(mZT), ok2 = ne43(mLT2);
    const lt1 = esc(mLT1, 100), ft = esc(mFT, 10), zt = esc(mZT, 100), lt2 = esc(mLT2, 100);
    // MD-001 5.2: LT-101 congelado (variação menor que a banda na janela, com fluxo no tanque)
    S.hist.push(lt1); if (S.hist.length > P.CONG_JANELA / CICLO) S.hist.shift();
    const comFluxo = zso || (run && ft > 1);
    const cheia = S.hist.length >= P.CONG_JANELA / CICLO;
    const congelado = ok1 && comFluxo && cheia && (Math.max(...S.hist) - Math.min(...S.hist)) < P.CONG_BANDA;
    if (congelado) S.trava.LT101_CONG = 1;
    const lt1Valido = ok1 && !S.trava.LT101_CONG;
    // MD-001 4.1 intertravamentos (travam até rearme)
    if (lsll) S.trava.LSLL101 = 1;
    if (lshh) S.trava.LSHH102 = 1;
    // MD-001 5.6: discrepância LSLL-101 x LT-101
    if (temporiza('disc', lsll && ok1 && lt1 > P.DISC_LSLL_LT, P.DISC_TEMPO)) S.trava.LT101_X_LSLL = 1;
    // MD-001 3.1 controle de nível do TQ-101 pela XV-101
    if (!lt1Valido || S.trava.XV101_ABRIR) S.xv = 0;
    else if (lt1 <= P.XV_ABRE) S.xv = 1; else if (lt1 >= P.XV_FECHA) S.xv = 0;
    // MD-001 5.4: XV-101 falha ao abrir / fechar / fim de curso
    if (temporiza('xvA', S.xv && !zso, P.XV_TEMPO)) { S.trava.XV101_ABRIR = 1; S.xv = 0; }
    if (temporiza('xvF', !S.xv && !zsc, P.XV_TEMPO)) S.trava.XV101_FECHAR = 1;
    if (temporiza('xvZ', zso && zsc, 1)) S.trava.XV101_FIMCURSO = 1;
    // MD-001 3.2 / 4.1: P-101
    const permissivo = !S.trava.LSLL101 && !S.trava.LSHH102 && !S.trava.P101_PARTIR;
    const nivelOk = lt1Valido ? lt1 > P.P_MIN : true;          // LT-101 inválido: proteção fica com a LSLL-101
    S.p = permissivo && nivelOk ? 1 : 0;
    // MD-001 5.5: P-101 falha ao partir / parar
    if (temporiza('pP', S.p && !run, P.P_TEMPO)) { S.trava.P101_PARTIR = 1; S.p = 0; }
    if (temporiza('pS', !S.p && run, P.P_TEMPO)) S.trava.P101_PARAR = 1;
    // MD-001 3.3 / 5.3: FIC-101
    if (!okF) { S.fic_auto = 0; S.trava.FT101_SINAL = 1; }      // manual com saída mantida
    else if (!S.trava.FT101_SINAL) S.fic_auto = 1;
    if (!run || S.trava.LSHH102) { S.out = 0; S.integ = 0; }
    else if (S.fic_auto) {
      const e = sp - ft; S.integ += e * CICLO / P.TI;
      S.integ = Math.max(-100 / P.KP, Math.min(100 / P.KP, S.integ));
      S.out = Math.max(0, Math.min(100, P.KP * (e + S.integ) * 10));
    }
    // MD-001 5.7: desvio de posição da FV-101
    if (temporiza('fv', okZ && Math.abs(zt - S.out) > P.FV_DESVIO, P.FV_TEMPO)) S.trava.FV101_DESVIO = 1;
    // alarmes de sinal (ativos enquanto a condição existe, e retidos até rearme)
    if (!ok1) S.trava.LT101_SINAL = 1;
    if (!ok2) S.trava.LT102_SINAL = 1;
    alarmes = 0; for (const k in A) if (S.trava[k]) alarmes |= (1 << A[k]);
    // saídas para o campo
    await campo.writeMultipleCoils(0, [S.xv === 1, S.p === 1]);
    await campo.writeSingleRegister(0, Math.round((4 + 16 * S.out / 100) * 1000));
    // tabela para o supervisório (HR0..17)
    const tab = [lt1 * 10, ft * 100, zt * 10, lt2 * 10, S.xv, S.p, S.out * 10, zso, zsc, run, lsll, lshh, alarmes,
                 S.fic_auto, sp * 100, !ok1 ? 1 : (S.trava.LT101_CONG ? 2 : 0), okF ? 0 : 1, ok2 ? 0 : 1];
    tab.forEach((v, i) => hr.writeUInt16BE(Math.round(Number(v)) & 0xffff, i * 2));
  } catch (e) { console.error('ciclo', e.message || e); }
}
sock.on('connect', () => { console.log('conectado ao campo simulado'); setInterval(ciclo, CICLO * 1000); });
sock.connect({ host: '127.0.0.1', port: 5020 });
