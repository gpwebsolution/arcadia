#!/usr/bin/env node
/* =============================================================================
   ARCADIA — VERIFICAÇÃO DE PRODUTO (dev-only)
   -----------------------------------------------------------------------------
   Complementa o teste de fumaça com o que ele não cobre:
     1. Catálogo: ids únicos, arquivo do jogo presente, register, regras e
        manifesto para todos os jogos.
     2. Migração: um estado antigo de localStorage mantém moedas, recorde,
        itens, temas, upgrades, desafios e progresso de campanha.
     3. Pilotos da Fase 1: tutorial na primeira partida, loja própria, compra,
        confirmação de item caro e ausência de tutorial na segunda partida.
     4. localStorage bloqueado: o jogo abre e roda usando a memória da aba.

   Uso:
     cd tools && npm install && npm run verify
   Requer o Chrome/Chromium instalado. Defina CHROME_PATH se necessário.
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

const OFFLINE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64'
);

/* Teste offline: recursos externos são respondidos localmente. */
function offlineRoute(page) {
  return page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith('http://127.0.0.1') || url.startsWith('data:')) return route.continue();
    const type = route.request().resourceType();
    if (type === 'image') {
      return route.fulfill({ status: 200, contentType: 'image/png', body: OFFLINE_PNG });
    }
    if (type === 'stylesheet') {
      return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
    }
    return route.fulfill({ status: 204, body: '' });
  });
}

function watchProblems(page) {
  const problems = [];
  page.on('console', message => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('pageerror', error => problems.push('exceção: ' + error.message));
  return problems;
}

async function newPage(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await offlineRoute(page);
  const problems = watchProblems(page);
  return { context, page, problems };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/* Fluxo atual: escolher modo -> escolher dificuldade -> iniciar. */
async function startNormal(page) {
  await page.locator('#ov [data-mode]').first().click();
  const diff = page.locator('#ov [data-diff="normal"]');
  await diff.waitFor({ state: 'visible', timeout: 15000 });
  await diff.click();
}

async function testCatalog(browser, base) {
  const { context, page, problems } = await newPage(browser);
  await page.goto(base + '/index.html', { waitUntil: 'load' });
  const data = await page.evaluate(() => {
    const A = window.Arcadia;
    return {
      catalog: A.catalog.map(game => game.id),
      rules: Object.keys(A.rules || {}),
      manifests: A.catalog.map(game => !!A.manifestFor(game.id))
    };
  });
  await context.close();

  assert(problems.length === 0, 'home com erros: ' + problems.join('; '));
  const seen = new Set();
  for (const id of data.catalog) {
    assert(!seen.has(id), 'id duplicado no catálogo: ' + id);
    seen.add(id);
    assert(data.rules.includes(id), 'sem Arcadia.rules: ' + id);
    const index = data.catalog.indexOf(id);
    assert(data.manifests[index], 'sem manifesto: ' + id);
  }

  /* Confere no disco que cada arquivo de jogo realmente existe. */
  const source = fs.readFileSync(path.join(ROOT, 'js/catalog.js'), 'utf8');
  for (const match of source.matchAll(/^\s*\['([^']+)',\s*'[^']*',\s*'[^']*',\s*'[^']*',\s*'[^']*',\s*'[^']*',\s*'([^']+)'/gm)) {
    const file = path.join(ROOT, 'js/games', match[2] + '.js');
    assert(fs.existsSync(file), 'arquivo ausente para ' + match[1] + ': ' + file);
  }

  return data.catalog.length;
}

async function testMigration(browser, base) {
  const { context, page, problems } = await newPage(browser);
  await page.addInitScript(() => {
    localStorage.setItem('arc:econ:snake', JSON.stringify({
      coins: 500,
      earned: 120,
      plays: 4,
      best: 30,
      owned: ['default', 'neon'],
      theme: 'neon',
      claims: ['play3'],
      upgrades: ['gain10']
    }));
    localStorage.setItem('arc:best:snake', JSON.stringify(42));
    localStorage.setItem('arc:story:snake', JSON.stringify({ level: 7, completed: false, at: 1 }));
    localStorage.setItem('arc:cfg:snake', JSON.stringify({ sound: false }));
  });
  await page.goto(base + '/game.html?g=snake', { waitUntil: 'load' });
  const result = await page.evaluate(() => {
    const A = window.Arcadia;
    const state = A.economy.read('snake');
    const backup = A.store.get('backup', null);
    return {
      versao: state.versao,
      coins: state.coins,
      earned: state.earned,
      plays: state.plays,
      best: state.best,
      owned: state.owned,
      theme: state.theme,
      claims: state.claims,
      upgrades: state.upgrades,
      story: A.story.get('snake'),
      sound: A.getGameConfig('snake').sound,
      bestKey: A.store.get('best:snake', null),
      backupKeys: backup && backup.dados ? Object.keys(backup.dados) : []
    };
  });
  await context.close();

  assert(problems.length === 0, 'migração com erros: ' + problems.join('; '));
  assert(result.versao === 2, 'estado migrado não tem versão 2');
  assert(result.coins === 500, 'moedas perdidas na migração');
  assert(result.earned === 120, 'total ganho perdido na migração');
  assert(result.plays === 4, 'partidas perdidas na migração');
  assert(result.best === 30 && result.bestKey === 42, 'recorde perdido na migração');
  assert(result.owned.includes('neon') && result.theme === 'neon', 'tema comprado perdido');
  assert(result.claims.includes('play3') && result.upgrades.includes('gain10'), 'compras antigas perdidas');
  assert(result.story.level === 7, 'progresso de campanha perdido');
  assert(result.sound === false, 'configuração do jogo perdida');
  assert(result.backupKeys.includes('econ:snake'), 'backup automático não foi criado');

  return result;
}

async function skipTutorial(page) {
  for (let i = 0; i < 6; i++) {
    const next = page.locator('.tut-layer [data-tut-next]');
    if (!(await next.count())) break;
    try {
      await next.click({ timeout: 2000 });
    } catch (error) {
      break;
    }
    await page.waitForTimeout(220);
  }
  await page.waitForTimeout(260);
}

async function testPilot(browser, base, id, expensive) {
  const { context, page, problems } = await newPage(browser);
  await page.addInitScript(gid => {
    localStorage.setItem('arc:econ:' + gid, JSON.stringify({
      coins: 999, earned: 0, plays: 0, best: null,
      owned: ['default'], theme: 'default', claims: [], upgrades: []
    }));
  }, id);
  await page.goto(base + '/game.html?g=' + id, { waitUntil: 'load' });
  await startNormal(page);
  await page.waitForTimeout(400);

  const tutorialShown = await page.locator('.tut-layer').count();
  assert(tutorialShown === 1, id + ': tutorial não apareceu na primeira partida');
  await skipTutorial(page);
  const tutorialFlag = await page.evaluate(gid => window.Arcadia.store.get('tut:' + gid, false), id);
  assert(tutorialFlag === true, id + ': tutorial não foi marcado como visto');

  const running = await page.locator('#stage canvas, #stage .sol, #stage .game-surface').count();
  assert(running > 0, id + ': jogo não montou a superfície');

  await page.locator('#pause').click();
  await page.waitForTimeout(150);
  assert(await page.locator('.pause-badge.show').count() === 1, id + ': pausa não abriu');
  await page.locator('#pauseShop').click();
  await page.waitForTimeout(200);
  assert(await page.locator('.pw-item').count() >= 6, id + ': loja com menos de 6 itens');

  /* Compra o primeiro item disponível. */
  const firstBuy = page.locator('[data-buy-item]').first();
  assert(await firstBuy.count() === 1, id + ': loja sem botão de compra de item');
  await firstBuy.click();
  await page.waitForTimeout(150);
  const firstItem = await page.evaluate(gid => {
    const state = JSON.parse(localStorage.getItem('arc:econ:' + gid) || '{}');
    return state.items || [];
  }, id);
  assert(firstItem.length === 1, id + ': primeira compra não foi salva');

  /* Item caro exige confirmação: o primeiro toque não compra. */
  const expensiveBtn = page.locator('[data-buy-item="' + expensive + '"]');
  assert(await expensiveBtn.count() === 1, id + ': item caro não encontrado na loja');
  const before = firstItem.length;
  await expensiveBtn.click();
  await page.waitForTimeout(120);
  const mid = await page.evaluate(gid => (JSON.parse(localStorage.getItem('arc:econ:' + gid) || '{}').items || []).length, id);
  assert(mid === before, id + ': item caro comprou sem confirmação');
  const confirmBtn = page.locator('[data-buy-item="' + expensive + '"]');
  assert((await confirmBtn.textContent()).includes('Confirmar'), id + ': confirmação não foi exibida');
  await confirmBtn.click();
  await page.waitForTimeout(150);
  const after = await page.evaluate(gid => (JSON.parse(localStorage.getItem('arc:econ:' + gid) || '{}').items || []), id);
  assert(after.includes(expensive), id + ': item caro não foi comprado após confirmação');

  await page.locator('[data-etab="achievements"]').click();
  await page.waitForTimeout(120);
  assert(await page.locator('.pw-item').count() >= 3, id + ': menos de 3 conquistas na aba');

  await page.locator('[data-etab="quests"]').click();
  await page.waitForTimeout(120);
  assert((await page.locator('.pw-body').textContent()).includes('Desafio do dia'), id + ': desafio diário ausente');
  assert(await page.locator('.pw-quest').count() >= 4, id + ': menos de 3 desafios próprios + diário');

  await page.locator('.pw-x').click();
  await page.waitForTimeout(100);

  /* Recarrega: o tutorial já visto não deve reaparecer. */
  await page.reload({ waitUntil: 'load' });
  await startNormal(page);
  await page.waitForTimeout(350);
  assert(await page.locator('.tut-layer').count() === 0, id + ': tutorial reapareceu na segunda partida');

  await context.close();
  assert(problems.length === 0, id + ' com erros: ' + problems.join('; '));
}

async function testBlockedStorage(browser, base) {
  const { context, page, problems } = await newPage(browser);
  await page.addInitScript(() => {
    try {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new Error('localStorage bloqueado para teste'); }
      });
    } catch (error) {}
  });
  await page.goto(base + '/game.html?g=snake', { waitUntil: 'load' });
  await startNormal(page);
  await page.waitForTimeout(400);
  await skipTutorial(page);
  const running = await page.locator('#stage canvas').count();
  await context.close();
  assert(running > 0, 'jogo não abriu com localStorage bloqueado');
  assert(problems.length === 0, 'localStorage bloqueado gerou erro: ' + problems.join('; '));
}

const { server, base } = await startServer();
const chrome = findChrome();
if (!chrome) {
  console.error('Chrome não encontrado. Defina CHROME_PATH apontando para o executável.');
  process.exit(2);
}

const browser = await chromium.launch({
  executablePath: chrome,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--mute-audio']
});

const report = { generatedAt: new Date().toISOString(), checks: [], failures: [] };
const run = async (name, fn) => {
  try {
    const detail = await fn();
    report.checks.push({ name, ok: true, detail: detail == null ? '' : detail });
    console.log('✓ ' + name + (detail == null ? '' : ' — ' + JSON.stringify(detail)));
  } catch (error) {
    report.checks.push({ name, ok: false, detail: error.message });
    report.failures.push({ name, detail: error.message });
    console.log('✗ ' + name + ' — ' + error.message);
  }
};

await run('catálogo completo', async () => (await testCatalog(browser, base)) + ' jogos');
await run('migração de dados antigos', async () => { await testMigration(browser, base); });
await run('piloto snake', async () => { await testPilot(browser, base, 'snake', 'modo-jardim'); });
await run('piloto flappy', async () => { await testPilot(browser, base, 'flappy', 'vento'); });
await run('piloto solitaire', async () => { await testPilot(browser, base, 'solitaire', 'modo-vegas'); });
await run('localStorage bloqueado', async () => { await testBlockedStorage(browser, base); });

await browser.close();
server.close();

fs.writeFileSync(path.join(__dirname, 'report-verify.json'), JSON.stringify(report, null, 2));
console.log('\nResultado: ' + (report.checks.length - report.failures.length) + ' ok, ' + report.failures.length + ' com problema.');
process.exit(report.failures.length ? 1 : 0);
