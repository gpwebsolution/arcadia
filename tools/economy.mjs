#!/usr/bin/env node
/* =============================================================================
   ARCADIA — CALIBRAÇÃO DA ECONOMIA (dev-only)
   -----------------------------------------------------------------------------
   Simula partidas casuais nos quatro jogos migrados usando a MESMA função de
   recompensa do site (A.economy.award) e os bônus de fase da campanha. Mede
   quantas partidas são necessárias para comprar o item mais barato, o item
   mediano e o mais caro de cada loja.

   O cenário é documentado em docs/ECONOMIA.md. O relatório gerado
   (tools/report-economy.json) serve para comparar com a tabela publicada.

   Uso:
     cd tools && npm run economy
   Requer Chrome/Chromium (mesmo caminho de verify.mjs).
   ============================================================================= */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};

/* Cenário casual: pontuação típica, fases concluídas por partida e se bate
   recorde com frequência. Ajuste aqui se o balanceamento dos jogos mudar. */
const SCENARIO = {
  snake: { score: 24, phases: 3, recordEvery: 3 },
  flappy: { score: 18, phases: 3, recordEvery: 3 },
  dino: { score: 26, phases: 3, recordEvery: 3 },
  breakout: { score: 220, phases: 3, recordEvery: 3 },
  solitaire: { score: 118, phases: 1, recordEvery: 4 }
};
const MATCHES = 12;

function startServer() {
  return new Promise(resolve => {
    const server = http.createServer((request, response) => {
      const url = new URL(request.url, 'http://localhost');
      let filePath = decodeURIComponent(url.pathname);
      if (filePath === '/' || filePath === '') filePath = '/index.html';
      const absolute = path.resolve(ROOT, '.' + filePath);
      if (!absolute.startsWith(ROOT)) {
        response.writeHead(403).end('forbidden');
        return;
      }
      fs.stat(absolute, (error, stat) => {
        if (error || !stat.isFile()) {
          response.writeHead(404).end('not found');
          return;
        }
        response.writeHead(200, {
          'Content-Type': MIME[path.extname(absolute).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        fs.createReadStream(absolute).pipe(response);
      });
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, base: 'http://127.0.0.1:' + server.address().port });
    });
  });
}

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ];
  return candidates.find(candidate => fs.existsSync(candidate));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function simulate(browser, base, id, scenario) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const problems = [];
  page.on('console', message => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('pageerror', error => problems.push('exceção: ' + error.message));
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch (error) {}
  });
  await page.goto(base + '/game.html?g=' + id, { waitUntil: 'load' });
  await page.waitForFunction(() => window.Arcadia && window.Arcadia.economy, null, { timeout: 15000 });

  const result = await page.evaluate(({ id, scenario, matches }) => {
    const A = window.Arcadia;
    const manifest = A.manifestFor(id);
    const costs = manifest.loja.itens.map(item => item.custo).sort((a, b) => a - b);
    const balances = [];
    let newBest = true;
    for (let match = 0; match < matches; match++) {
      A.economy.begin(id);
      A.economy.award(id, {
        score: scenario.score + match * 2,
        newBest,
        mode: 'story'
      });
      newBest = (match + 1) % scenario.recordEvery === 0;
      /* Bônus de campanha: cada fase concluída paga 12 + nível * 2. */
      for (let phase = 1; phase <= scenario.phases; phase++) {
        A.economy.earn(id, 12 + phase * 2, 'silent');
      }
      balances.push(A.economy.balance(id));
    }
    const matchesTo = cost => {
      const index = balances.findIndex(value => value >= cost);
      return index < 0 ? null : index + 1;
    };
    return {
      id,
      costs,
      balances,
      average: Math.round((balances[balances.length - 1] - balances[0]) / (balances.length - 1)),
      first: matchesTo(costs[0]),
      middle: matchesTo(costs[Math.floor(costs.length / 2)]),
      last: matchesTo(costs[costs.length - 1])
    };
  }, { id, scenario, matches: MATCHES });

  await context.close();
  assert(problems.length === 0, id + ': erros de console — ' + problems.join('; '));
  assert(result.balances.length === MATCHES, id + ': simulação incompleta');
  assert(result.average > 0, id + ': ganho médio zerado');
  assert(result.first != null && result.first <= 5, id + ': primeiro item demorou ' + result.first + ' partidas');
  assert(result.middle != null && result.middle <= 15, id + ': item mediano demorou ' + result.middle + ' partidas');
  return result;
}

const { server, base } = await startServer();
const executablePath = findChrome();
if (!executablePath) {
  console.error('Chrome/Chromium não encontrado. Defina CHROME_PATH.');
  process.exit(1);
}

const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
const rows = [];
try {
  for (const [id, scenario] of Object.entries(SCENARIO)) {
    const row = await simulate(browser, base, id, scenario);
    rows.push(row);
    console.log('✓ ' + id + ': média ' + row.average + ' moedas/partida · 1º item em ' +
      row.first + ' · mediano em ' + row.middle + ' · caro em ' + row.last);
  }
} finally {
  await browser.close();
  server.close();
}

fs.writeFileSync(path.join(__dirname, 'report-economy.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), matches: MATCHES, scenario: SCENARIO, rows }, null, 2) + '\n');

console.log('\n| Jogo | Ganho por partida | 1º item | Item mediano | Item caro |');
console.log('|---|---:|---:|---:|---:|');
for (const row of rows) {
  console.log('| ' + row.id + ' | ~' + row.average + ' | ' +
    (row.first == null ? '—' : row.first + ' partida(s)') + ' | ' +
    (row.middle == null ? '—' : row.middle + ' partida(s)') + ' | ' +
    (row.last == null ? '—' : row.last + ' partida(s)') + ' |');
}
console.log('\nResultado: tudo ok.');
