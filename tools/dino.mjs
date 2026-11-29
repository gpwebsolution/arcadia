#!/usr/bin/env node
/* =============================================================================
   ARCADIA — TESTE DO DINO CORREDOR (dev-only)
   -----------------------------------------------------------------------------
   Abre o Dino nos blocos que introduzem cada mecânica (aves, pedras, crateras,
   meteoros, fósseis, chefe e fase final), joga alguns toques e falha se houver
   erro de console, exceção ou canvas vazio. Também confere o manifesto, a
   compra de cada item da loja e os modos Sobrevivência/dificuldade.

   Uso:
     cd tools && npm install && npm run dino
   Requer Chrome/Chromium. Defina CHROME_PATH se necessário.
   ============================================================================= */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LEVELS = [1, 5, 6, 10, 11, 16, 20, 21, 26, 30, 40];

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

const ECON = {
  versao: 2, coins: 9999, earned: 0, plays: 0, best: null,
  owned: ['default'], theme: 'default', claims: [], upgrades: [],
  items: [], equipped: {}, achievements: [], metrics: {},
  daily: { date: '', plays: 0, wins: 0, claimed: false, streak: 0, lastClaim: '' }
};

async function openDino(browser, base, options = {}) {
  const level = options.level || 1;
  const fails = options.fails || 0;
  const mode = options.mode || 'campaign';
  const difficulty = options.difficulty || 'normal';
  const reducedMotion = options.reducedMotion || 'no-preference';
  const econ = Object.assign({}, ECON, {
    items: options.items || [],
    equipped: options.equipped || {}
  });

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
  await context.addInitScript(({ level, fails, econ }) => {
    localStorage.setItem('arc:tut:dino', 'true');
    localStorage.setItem('arc:cfg:dino', JSON.stringify({ sound: false }));
    localStorage.setItem('arc:story:dino', JSON.stringify({ level, completed: false, at: 1 }));
    localStorage.setItem('arc:dino:fails', JSON.stringify(fails));
    localStorage.setItem('arc:econ:dino', JSON.stringify(econ));
  }, { level, fails, econ });

  const page = await context.newPage();
  await offlineRoute(page, base);
  const problems = [];
  page.on('console', message => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('pageerror', error => problems.push('exceção: ' + error.message));

  await page.goto(base + '/game.html?g=dino', { waitUntil: 'load' });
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
  const keys = ['Space', 'Space', 'ArrowDown', 'Space', 'ArrowUp', 'ArrowDown'];
  for (let i = 0; i < 24; i++) {
    await page.keyboard.press(keys[i % keys.length]);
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
    const { context, page, problems } = await openDino(browser, base, { level });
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

  /* Ajuda adaptativa: 3 mortes seguidas devem abrir o modo calmo. */
  {
    const { context, page, problems } = await openDino(browser, base, { level: 10, fails: 3 });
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

  /* Preferência por menos movimento. */
  {
    const { context, page, problems } = await openDino(browser, base, { level: 11, reducedMotion: 'reduce' });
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

  /* Sobrevivência: uma fase, recorde próprio e progresso da campanha intacto. */
  {
    const { context, page, problems } = await openDino(browser, base, {
      level: 10, mode: 'survival', difficulty: 'normal'
    });
    await playFor(page);
    try {
      const story = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('arc:story:dino') || 'null')
      );
      assert(story && story.level === 10, 'sobrevivência alterou o progresso da campanha');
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
    const { context, page, problems } = await openDino(browser, base, { level: 1, difficulty: 'hard' });
    try {
      const config = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('arc:cfg:dino') || '{}')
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

  /* Itens de gameplay: ímã mostra o botão de ação e o escudo/salto duplo
     abrem a partida sem erro. */
  {
    const { context, page, problems } = await openDino(browser, base, {
      level: 6,
      items: ['escudo-fossil', 'salto-duplo', 'ima-fosseis'],
      equipped: { skin: 'skin-neon', modo: 'modo-turbo', cenario: 'cenario-por-do-sol' }
    });
    await playFor(page);
    try {
      const action = await page.locator('.pb-action').count();
      assert(action >= 1, 'botão do ímã não apareceu');
      assert(await canvasHasPixels(page), 'canvas vazio com itens');
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ itens de gameplay (ímã, escudo e salto duplo)');
    } catch (error) {
      failed++;
      console.log('✗ itens de gameplay — ' + error.message);
    }
    await context.close();
  }

  /* Loja: cada item é comprável e os cosméticos/modos são equipados. */
  {
    const context = await browser.newContext();
    await context.addInitScript(econ => {
      localStorage.setItem('arc:tut:dino', 'true');
      localStorage.setItem('arc:econ:dino', JSON.stringify(econ));
    }, Object.assign({}, ECON));
    const page = await context.newPage();
    await offlineRoute(page, base);
    await page.goto(base + '/game.html?g=dino', { waitUntil: 'load' });
    try {
      const result = await page.evaluate(() => {
        const economy = window.Arcadia.economy;
        const manifest = window.Arcadia.manifestFor('dino');
        const bought = [];
        for (const item of manifest.loja.itens) {
          const outcome = economy.buyItem('dino', item.id);
          bought.push({ id: item.id, tipo: item.tipo, ok: outcome.ok, msg: outcome.msg });
        }
        return {
          bought,
          owned: manifest.loja.itens.every(item => economy.owns('dino', item.id)),
          skin: economy.equipped('dino', 'skin'),
          modo: economy.equipped('dino', 'modo'),
          cenario: economy.equipped('dino', 'cenario')
        };
      });
      const failures = result.bought.filter(entry => !entry.ok);
      assert(failures.length === 0, 'itens não comprados: ' +
        failures.map(entry => entry.id + ' (' + entry.msg + ')').join(', '));
      assert(result.owned, 'nem todo item ficou registrado como comprado');
      assert(result.skin === 'skin-ouro', 'skin não foi equipada');
      assert(result.modo === 'modo-noite', 'modo não foi equipado');
      assert(result.cenario === 'cenario-por-do-sol', 'cenário não foi equipado');
      console.log('✓ loja (8 itens comprados e equipados)');
    } catch (error) {
      failed++;
      console.log('✗ loja — ' + error.message);
    }
    await context.close();
  }

  /* Manifesto: loja/tutorial/desafios/conquistas do Dino completos. */
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await offlineRoute(page, base);
    await page.goto(base + '/game.html?g=dino', { waitUntil: 'load' });
    const manifest = await page.evaluate(() => {
      const m = window.Arcadia.manifestFor('dino');
      return {
        itens: m.loja.itens.length,
        habilidades: m.loja.itens.filter(item => item.tipo === 'habilidade').length,
        modos: m.loja.itens.filter(item => item.tipo === 'modo').length,
        cenarios: m.loja.itens.filter(item => item.tipo === 'cenario').length,
        skins: m.loja.itens.filter(item => item.tipo === 'skin').length,
        tutorial: m.tutorial.length,
        desafios: m.desafios.length,
        conquistas: m.conquistas.length
      };
    });
    try {
      assert(manifest.itens >= 6, 'menos de 6 itens');
      assert(manifest.habilidades >= 2, 'menos de 2 habilidades');
      assert(manifest.modos >= 1, 'nenhum modo de jogo');
      assert(manifest.cenarios >= 1, 'nenhum cenário');
      assert(manifest.skins >= 2, 'menos de 2 skins');
      assert(manifest.tutorial >= 4 && manifest.tutorial <= 5, 'tutorial fora de 4–5 passos');
      assert(manifest.desafios >= 4, 'menos de 4 desafios');
      assert(manifest.conquistas >= 5, 'menos de 5 conquistas');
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
