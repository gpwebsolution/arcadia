#!/usr/bin/env node
/* =============================================================================
   ARCADIA — TESTE DE FUMAÇA (dev-only)
   -----------------------------------------------------------------------------
   Sobe um servidor estático local, abre a home e a página de cada jogo em um
   navegador headless (Chrome via Playwright) e falha se encontrar:
     • erro de console ou exceção não tratada;
     • resposta 404/500 de um arquivo do próprio site;
     • jogo que não inicializa em até 4 segundos após clicar em jogar.

   Uso:
     cd tools && npm install && npm run smoke
   Requer o Chrome/Chromium instalado. Defina CHROME_PATH se necessário.
   ============================================================================= */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INIT_TIMEOUT = 4000;
const CONCURRENCY = Number(process.env.SMOKE_CONCURRENCY || 4);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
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

function catalogIds() {
  const source = fs.readFileSync(path.join(ROOT, 'js/catalog.js'), 'utf8');
  const ids = [];
  for (const match of source.matchAll(/^\s*\['([^']+)',/gm)) ids.push(match[1]);
  return ids;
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

/* Teste offline: recursos externos (fontes, bandeiras) são respondidos localmente
   para não depender de rede nem gerar erro de console. */
const OFFLINE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64'
);

function offlineRoute(page, base) {
  return page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(base) || url.startsWith('data:')) return route.continue();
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

async function testPage(browser, base, target, isGame) {
  const problems = [];
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference'
  });
  const page = await context.newPage();

  await offlineRoute(page, base);

  page.on('console', message => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('pageerror', error => problems.push('exceção: ' + error.message));
  page.on('requestfailed', request => {
    if (request.url().startsWith(base)) {
      problems.push('requisição falhou: ' + request.url());
    }
  });
  page.on('response', response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      problems.push('HTTP ' + response.status() + ': ' + response.url());
    }
  });

  try {
    await page.goto(base + target, { waitUntil: 'load', timeout: 15000 });

    if (isGame) {
      const play = page.locator('#ov [data-mode]').first();
      await play.waitFor({ state: 'visible', timeout: INIT_TIMEOUT });
      await play.click({ timeout: INIT_TIMEOUT });

      const diff = page.locator('#ov [data-diff="normal"]');
      await diff.waitFor({ state: 'visible', timeout: INIT_TIMEOUT });
      await diff.click({ timeout: INIT_TIMEOUT });

      await page.waitForFunction(() => {
        const stage = document.getElementById('stage');
        return stage && stage.children.length > 0 && stage.textContent.trim().length >= 0 &&
          (stage.querySelector('canvas, .arena, .game-surface, .pz-board, .board, .card-table, .sol-board, .cv') ||
           stage.children.length > 0);
      }, null, { timeout: INIT_TIMEOUT });

      await page.waitForTimeout(250);
    } else {
      await page.waitForFunction(
        count => document.querySelectorAll('#grid .card').length === count,
        catalogIds().length,
        { timeout: INIT_TIMEOUT }
      );
    }
  } catch (error) {
    problems.push('não inicializou: ' + error.message.split('\n')[0]);
  } finally {
    await context.close();
  }

  return { target, problems };
}

async function runPool(items, worker) {
  const results = [];
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = items[index++];
      results.push(await worker(current));
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, next));
  return results;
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

const ids = catalogIds();
const targets = [{ target: '/index.html', isGame: false }].concat(
  ids.map(id => ({ target: '/game.html?g=' + id, isGame: true }))
);

console.log('ARCADIA smoke test — ' + ids.length + ' jogos + home');
const results = await runPool(targets, item => testPage(browser, base, item.target, item.isGame));

await browser.close();
server.close();

const failures = results.filter(result => result.problems.length);
const report = {
  generatedAt: new Date().toISOString(),
  games: ids.length,
  passed: results.length - failures.length,
  failed: failures.length,
  failures
};
fs.writeFileSync(path.join(__dirname, 'report-smoke.json'), JSON.stringify(report, null, 2));

for (const failure of failures) {
  console.log('\n✗ ' + failure.target);
  for (const problem of [...new Set(failure.problems)]) console.log('  - ' + problem);
}

console.log('\nResultado: ' + report.passed + ' ok, ' + report.failed + ' com problema.');
process.exit(failures.length ? 1 : 0);
