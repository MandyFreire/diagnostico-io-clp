// Gera o relatório do RT-001 a partir de resultado_rt001.json.
// Saídas: site/index.html (página publicada no GitHub Pages), site/resultado_rt001.json
// e o resumo em Markdown do job (quando roda no GitHub Actions).
// Sai com código 1 se algum caso falhou ou se faltou caso: é isso que deixa o teste vermelho.
const fs = require('fs'), path = require('path');

const ESPERADOS = 13;
const entrada = process.argv[2] || 'resultado_rt001.json';
const saida = process.argv[3] || path.join(__dirname, '..', 'site');

const casos = fs.existsSync(entrada) ? JSON.parse(fs.readFileSync(entrada, 'utf8')) : [];
const passou = casos.filter(c => c.resultado === 'PASSOU').length;
const ok = casos.length === ESPERADOS && passou === ESPERADOS;

const commit = (process.env.GITHUB_SHA || 'local').slice(0, 7);
const repo = process.env.GITHUB_REPOSITORY || 'MandyFreire/diagnostico-io-clp';
const run = process.env.GITHUB_RUN_ID ? `https://github.com/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}` : '';
const quando = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

const linhas = casos.map(c => `
      <tr>
        <td class="id">${esc(c.id)}</td>
        <td><b>${esc(c.titulo)}</b><div class="sub">${esc(c.esperado)}</div></td>
        <td>${esc(c.medido)}<div class="sub">${esc(c.extras)}</div></td>
        <td><span class="tag ${c.resultado === 'PASSOU' ? 'ok' : 'nok'}">${esc(c.resultado)}</span></td>
      </tr>`).join('');

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RT-001 · diagnostico-io-clp</title>
<style>
  :root { --bg:#ffffff; --panel:#f6f8fa; --text:#1f2328; --sub:#59636e; --line:#d0d7de;
          --ok:#059669; --okbg:#d1fae5; --nok:#cf222e; --nokbg:#ffebe9; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#0d1117; --panel:#161b22; --text:#e6edf3; --sub:#8b949e; --line:#30363d;
            --ok:#10b981; --okbg:#064e3b; --nok:#f85149; --nokbg:#490202; } }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 "Segoe UI",Helvetica,Arial,sans-serif; }
  main { max-width:1000px; margin:0 auto; padding:32px 20px 48px; }
  h1 { margin:0 0 4px; font-size:26px; }
  .sub { color:var(--sub); font-size:13px; }
  .card { display:flex; gap:24px; align-items:center; flex-wrap:wrap; background:var(--panel);
          border:1px solid var(--line); border-radius:12px; padding:18px 22px; margin:24px 0; }
  .big { font-size:34px; font-weight:700; color:${ok ? 'var(--ok)' : 'var(--nok)'}; }
  table { width:100%; border-collapse:collapse; }
  th, td { text-align:left; vertical-align:top; padding:10px 8px; border-bottom:1px solid var(--line); }
  th { font-size:13px; color:var(--sub); font-weight:600; }
  td.id { font-family:Consolas,Menlo,monospace; white-space:nowrap; }
  .tag { display:inline-block; padding:2px 10px; border-radius:999px; font-size:12px; font-weight:700; }
  .tag.ok { color:var(--ok); background:var(--okbg); } .tag.nok { color:var(--nok); background:var(--nokbg); }
  a { color:var(--ok); }
</style>
</head>
<body>
<main>
  <h1>RT-001 · Diagnóstico de I/O na lógica</h1>
  <div class="sub">Roteiro executado automaticamente pelo GitHub Actions a cada alteração do repositório.</div>

  <div class="card">
    <div class="big">${passou} de ${ESPERADOS}</div>
    <div>
      <div><b>${ok ? 'Todos os casos passaram' : 'Há casos que falharam ou não rodaram'}</b></div>
      <div class="sub">Commit ${esc(commit)} · ${esc(quando)}${run ? ` · <a href="${run}">log da execução</a>` : ''}</div>
    </div>
  </div>

  <table>
    <thead><tr><th>Caso</th><th>O que se espera</th><th>O que foi medido</th><th>Resultado</th></tr></thead>
    <tbody>${linhas || '<tr><td colspan="4">Nenhum resultado gerado.</td></tr>'}
    </tbody>
  </table>

  <p class="sub">A bancada valida a lógica e o memorial descritivo, não o hardware.
  Detalhes em <a href="https://github.com/${repo}">github.com/${repo}</a>.</p>
</main>
</body>
</html>
`;

fs.mkdirSync(saida, { recursive: true });
fs.writeFileSync(path.join(saida, 'index.html'), html);
fs.writeFileSync(path.join(saida, 'resultado_rt001.json'), JSON.stringify(casos, null, 1));

const md = [`## RT-001: ${passou} de ${ESPERADOS} casos passaram`, '', '| Caso | Teste | Resultado | Medido |', '| --- | --- | --- | --- |',
  ...casos.map(c => `| ${c.id} | ${c.titulo} | ${c.resultado} | ${String(c.medido).replace(/\|/g, '/')} |`)].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);

process.exit(ok ? 0 : 1);
