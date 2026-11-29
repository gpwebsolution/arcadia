#!/usr/bin/env node
/* =============================================================================
   ARCADIA — TESTE DO PÁSSARO SALTITANTE (dev-only)
   -----------------------------------------------------------------------------
   Abre o jogo nos blocos que introduzem cada mecânica (penas douradas,
   correntes de ar, canos móveis, chefe e fase final), joga alguns toques e
   falha se houver erro de console, exceção ou canvas vazio. Também confere o
   manifesto (loja, tutorial, desafios e conquistas) e o modo Sobrevivência.

   Uso:
     cd tools && npm install && npm run flappy
   Requer Chrome/Chromium. Defina CHROME_PATH se necessário.
   ============================================================================= */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LEVELS = [1, 3, 6, 10, 11, 16, 20, 21, 30, 40];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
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
  return [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].find(candidate => fs.existsSync(candidate));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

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

async function openFlappy(browser, base, level, fails, reducedMotion = 'no-preference', mode = 'campaign', difficulty = 'normal') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
  await context.addInitScript(({ level, fails }) => {
    localStorage.setItem('arc:tut:flappy', 'true');
    localStorage.setItem('arc:cfg:flappy', JSON.stringify({ sound: false }));
    localStorage.setItem('arc:story:flappy', JSON.stringify({ level, completed: false, at: 1 }));
    localStorage.setItem('arc:flappy:fails', JSON.stringify(fails));
    localStorage.setItem('arc:econ:flappy', JSON.stringify({
      versao: 2, coins: 9999, earned: 0, plays: 0, best: null,
      owned: ['default'], theme: 'default', claims: [], upgrades: [],
      items: ['escudo-penas', 'vento'], equipped: { skin: 'skin-fenix', modo: 'default' },
      achievements: [], metrics: {},
      daily: { date: '', plays: 0, wins: 0, claimed: false, streak: 0, lastClaim: '' }
    }));
  }, { level, fails });

  const page = await context.newPage();
  await offlineRoute(page, base);
  const problems = [];
  page.on('console', message => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('pageerror', error => problems.push('exceção: ' + error.message));

  await page.goto(base + '/game.html?g=flappy', { waitUntil: 'load' });
  if (mode === 'survival') {
    await page.locator('[data-mode="survival"]').click();
  } else {
    const cont = page.locator('[data-mode="continue"]');
    if (await cont.count()) await cont.click();
    else await page.locator('[data-mode="new"]').first().click();
  }
  const diff = page.locator('[data-diff="' + difficulty + '"]');
  await diff.waitFor({ state: 'visible', timeout: 15000 });
  await diff.click();
  await page.waitForTimeout(400);
  return { context, page, problems };
}

async function playFor(page) {
  for (let i = 0; i < 22; i++) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(110);
  }
}

async function canvasHasPixels(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#stage canvas');
    if (!canvas) return false;
    const context = canvas.getContext('2d');
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let visible = 0;
    for (let i = 3; i < data.length; i += 4 * 997) if (data[i]) visible++;
    return visible > 10;
  });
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

let failed = 0;
try {
  for (const level of LEVELS) {
    const { context, page, problems } = await openFlappy(browser, base, level, 0);
    await playFor(page);

    try {
      assert(await canvasHasPixels(page), 'canvas vazio');
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ nível ' + level);
    } catch (error) {
      failed++;
      console.log('✗ nível ' + level + ' — ' + error.message);
    }
    await context.close();
  }

  /* Ajuda adaptativa: 3 mortes seguidas abrem o modo calmo. */
  {
    const { context, page, problems } = await openFlappy(browser, base, 10, 3);
    await playFor(page);
    try {
      assert(await canvasHasPixels(page), 'canvas vazio no modo calmo');
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ ajuda adaptativa (3 mortes)');
    } catch (error) {
      failed++;
      console.log('✗ ajuda adaptativa — ' + error.message);
    }
    await context.close();
  }

  /* Preferência por menos movimento: abre e desenha sem rastro de partículas. */
  {
    const { context, page, problems } = await openFlappy(browser, base, 11, 0, 'reduce');
    await playFor(page);
    try {
      assert(await canvasHasPixels(page), 'canvas vazio com menos movimento');
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ prefers-reduced-motion');
    } catch (error) {
      failed++;
      console.log('✗ prefers-reduced-motion — ' + error.message);
    }
    await context.close();
  }

  /* Sobrevivência: não grava progresso de campanha. */
  {
    const { context, page, problems } = await openFlappy(browser, base, 12, 0, 'no-preference', 'survival');
    await page.waitForTimeout(2500);
    try {
      const story = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('arc:story:flappy') || 'null')
      );
      assert(story && story.level === 12, 'sobrevivência alterou o progresso da campanha');
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ sobrevivência (campanha intacta)');
    } catch (error) {
      failed++;
      console.log('✗ sobrevivência — ' + error.message);
    }
    await context.close();
  }

  /* Dificuldade escolhida antes da partida fica salva na configuração. */
  {
    const { context, page, problems } = await openFlappy(browser, base, 1, 0, 'no-preference', 'campaign', 'hard');
    try {
      const config = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('arc:cfg:flappy') || '{}')
      );
      assert(config.difficulty === 'hard', 'dificuldade não foi persistida');
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ dificuldade persistida (difícil)');
    } catch (error) {
      failed++;
      console.log('✗ dificuldade — ' + error.message);
    }
    await context.close();
  }

  /* Manifesto: loja, tutorial, desafios e conquistas completos. */
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await offlineRoute(page, base);
    await page.goto(base + '/game.html?g=flappy', { waitUntil: 'load' });
    const manifest = await page.evaluate(() => {
      const m = window.Arcadia.manifestFor('flappy');
      return {
        itens: m.loja.itens.length,
        habilidades: m.loja.itens.filter(item => item.tipo === 'habilidade').length,
        modos: m.loja.itens.filter(item => item.tipo === 'modo').length,
        tutorial: m.tutorial.length,
        desafios: m.desafios.length,
        conquistas: m.conquistas.length
      };
    });
    try {
      assert(manifest.itens >= 6, 'menos de 6 itens');
      assert(manifest.habilidades >= 2, 'menos de 2 habilidades');
      assert(manifest.modos >= 1, 'nenhum modo de jogo');
      assert(manifest.tutorial >= 3, 'tutorial curto demais');
      assert(manifest.desafios >= 3, 'menos de 3 desafios');
      assert(manifest.conquistas >= 3, 'menos de 3 conquistas');
      console.log('✓ manifesto (' + manifest.itens + ' itens, ' + manifest.tutorial +
        ' passos, ' + manifest.desafios + ' desafios, ' + manifest.conquistas + ' conquistas)');
    } catch (error) {
      failed++;
      console.log('✗ manifesto — ' + error.message);
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(failed ? '\nResultado: ' + failed + ' falha(s).' : '\nResultado: tudo ok.');
process.exit(failed ? 1 : 0);
