#!/usr/bin/env node
/* =============================================================================
   ARCADIA — TESTE DO LOTE CARTAS & SORTE (dev-only)
   -----------------------------------------------------------------------------
   Para cada jogo do lote (Vinte e Um, Guerra, Maior/Menor, Caça-Níquel,
   Porquinho, Cara ou Coroa, Roleta e Dados Poker):
   - abre o jogo com todos os itens comprados e cosméticos equipados;
   - prova que o cenário tinge a mesa e que a skin aplica seu gradiente;
   - confere o efeito visível dos itens de gameplay e do modo equipado;
   - joga uma ação básica e falha em erro de console/exceção;
   - valida a compra de cada item e o manifesto (loja, tutorial, desafios).

   Uso:
     cd tools && npm install && npm run cards
   Requer Chrome/Chromium. Defina CHROME_PATH se necessário.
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

/* Cada jogo traz todos os itens comprados, o último cosmético de cada tipo
   equipado e uma verificação específica do efeito visível. */
const GAMES = [
  {
    id: 'blackjack',
    items: ['skin-veludo', 'skin-neon', 'dica-crupier', 'contador-cartas', 'modo-tranquila', 'cenario-dourado'],
    equipped: { skin: 'skin-neon', modo: 'modo-tranquila', cenario: 'cenario-dourado' },
    skinVar: '--card-back',
    async check(page) {
      const bets = (await page.locator('.chip-bet').allTextContents()).join(' ');
      assert(/\b5\b/.test(bets), 'Mesa Tranquila não trocou as apostas');
      await page.locator('.chip-bet').first().click();
      await page.waitForTimeout(200);
      const msgs = (await page.locator('.gt-body .msg').allTextContents()).join(' ');
      assert(/Contagem/.test(msgs), 'contador de cartas não apareceu');
      assert(/Dica:/.test(msgs), 'dica do crupiê não apareceu');
    }
  },
  {
    id: 'war',
    items: ['skin-batalha', 'skin-camuflado', 'carta-reserva', 'truque-as', 'modo-relampago', 'cenario-campo'],
    equipped: { skin: 'skin-camuflado', modo: 'modo-relampago', cenario: 'cenario-campo' },
    skinVar: '--card-back',
    async check(page) {
      const score = await page.locator('.duel-score').innerText();
      assert(/\/13/.test(score), 'Guerra Relâmpago não reduziu as rodadas');
      const note = (await page.locator('.gt-note').allTextContents()).join(' ');
      assert(/Carta de Reserva/.test(note), 'Carta de Reserva não apareceu');
      assert(/Truque do Ás/.test(note), 'Truque do Ás não apareceu');
      await page.locator('button:has-text("Virar cartas")').click();
    }
  },
  {
    id: 'hilo',
    items: ['skin-hilo', 'skin-fluorescente', 'seguro-hilo', 'carta-congelada', 'modo-maratona', 'cenario-cristal'],
    equipped: { skin: 'skin-fluorescente', modo: 'modo-maratona', cenario: 'cenario-cristal' },
    skinVar: '--card-back',
    async check(page) {
      const note = (await page.locator('.gt-note').allTextContents()).join(' ');
      assert(/Seguro Hi-Lo/.test(note), 'Seguro Hi-Lo não apareceu');
      assert(await page.locator('button:has-text("Congelar")').count() >= 1, 'Carta Congelada não criou o botão');
      await page.locator('button:has-text("Maior")').first().click();
    }
  },
  {
    id: 'slots',
    items: ['skin-retro', 'skin-neon', 'historico-giros', 'contador-premios', 'modo-relampago', 'cenario-veludo'],
    equipped: { skin: 'skin-neon', modo: 'modo-relampago', cenario: 'cenario-veludo' },
    skinVar: '--slot-frame',
    async check(page) {
      const text = await page.locator('.gt-body').innerText();
      assert(/Últimos giros/.test(text), 'Histórico de Giros não apareceu');
      assert(/ganhos/i.test(text), 'Contador de Prêmios não apareceu');
      await page.locator('button:has-text("Girar")').click();
      await page.waitForTimeout(1400);
    }
  },
  {
    id: 'pig',
    items: ['skin-rosa', 'skin-dourado', 'segunda-chance', 'colheita', 'modo-curral', 'cenario-pomar'],
    equipped: { skin: 'skin-dourado', modo: 'modo-curral', cenario: 'cenario-pomar' },
    skinVar: '--dice-face',
    async check(page) {
      const text = await page.locator('.gt-body').innerText();
      assert(/Primeiro a 30/.test(text), 'Corrida ao Curral não mudou o alvo');
      assert(/Segunda Chance pronta/.test(text), 'Segunda Chance não apareceu');
      assert(/Colheita pronta/.test(text), 'Colheita do Porco não apareceu');
      await page.locator('button:has-text("Rolar")').first().click();
    }
  },
  {
    id: 'coinflip',
    items: ['skin-dourada', 'skin-prata', 'cara-sorte', 'moeda-dobro', 'modo-maratona', 'cenario-estrelado'],
    equipped: { skin: 'skin-prata', modo: 'modo-maratona', cenario: 'cenario-estrelado' },
    skinVar: '--coin-face',
    async check(page) {
      const text = await page.locator('.coin-panel').innerText();
      assert(/Cara da Sorte/.test(text), 'Cara da Sorte não apareceu');
      assert(/Moeda em Dobro/.test(text), 'Moeda em Dobro não apareceu');
      await page.locator('button:has-text("Cara")').first().click();
      await page.waitForTimeout(950);
    }
  },
  {
    id: 'roulette',
    items: ['skin-marfim', 'skin-neon', 'memoria-roda', 'aposta-favorita', 'modo-veloz', 'cenario-imperial'],
    equipped: { skin: 'skin-neon', modo: 'modo-veloz', cenario: 'cenario-imperial' },
    skinVar: null,
    async check(page) {
      assert(await page.locator('button:has-text("Repetir")').count() >= 1, 'Aposta Favorita não criou o botão');
      await page.locator('.rl-chip').first().click();
      await page.locator('.rl-b').first().click();
      await page.locator('button:has-text("GIRAR")').click();
      await page.waitForTimeout(2600);
    }
  },
  {
    id: 'dados',
    items: ['skin-marfim', 'skin-obsidiana', 'quarta-rolagem', 'dado-reserva', 'modo-sprint', 'cenario-cassino'],
    equipped: { skin: 'skin-obsidiana', modo: 'modo-sprint', cenario: 'cenario-cassino' },
    skinVar: '--dice-face',
    async check(page) {
      assert(await page.locator('button:has-text("Dado Reserva")').count() >= 1, 'Dado Reserva não criou o botão');
      const roll = await page.locator('button:has-text("Rolar")').first().innerText();
      assert(/\(2\)/.test(roll), 'Sprint + Quarta Rolagem não resultou em 2 rolagens');
      await page.locator('button:has-text("Rolar")').first().click();
    }
  }
];

async function openGame(browser, base, game) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const econ = Object.assign({}, ECON, { items: game.items, equipped: game.equipped });
  await context.addInitScript(({ id, econ }) => {
    localStorage.setItem('arc:tut:' + id, 'true');
    localStorage.setItem('arc:cfg:' + id, JSON.stringify({ sound: false }));
    localStorage.setItem('arc:econ:' + id, JSON.stringify(econ));
  }, { id: game.id, econ });

  const page = await context.newPage();
  await offlineRoute(page, base);
  const problems = [];
  page.on('console', message => {
    if (message.type() === 'error') problems.push('console: ' + message.text());
  });
  page.on('pageerror', error => problems.push('exceção: ' + error.message));

  await page.goto(base + '/game.html?g=' + game.id, { waitUntil: 'load' });
  const novo = page.locator('[data-mode="new"]');
  if (await novo.count()) await novo.first().click();
  const diff = page.locator('[data-diff="normal"]');
  if (await diff.count()) await diff.first().click();
  await page.locator('.gt-body').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(250);
  return { context, page, problems };
}

const SKIN_KEY = { '--card-back': 'card', '--dice-face': 'dice', '--coin-face': 'coin', '--slot-frame': 'slot' };

async function checkLook(page, game) {
  const look = await page.evaluate(() => {
    const felt = document.querySelector('.game-table');
    if (!felt) return null;
    return {
      mesa: felt.style.getPropertyValue('--table-a'),
      card: felt.style.getPropertyValue('--card-back'),
      dice: felt.style.getPropertyValue('--dice-face'),
      coin: felt.style.getPropertyValue('--coin-face'),
      slot: felt.style.getPropertyValue('--slot-frame')
    };
  });
  assert(look, 'mesa (.game-table) não encontrada');
  assert(look.mesa, 'cenário não tingiu a mesa');
  if (game.skinVar) assert(look[SKIN_KEY[game.skinVar]], 'skin não aplicou ' + game.skinVar);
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
  for (const game of GAMES) {
    const { context, page, problems } = await openGame(browser, base, game);
    try {
      await checkLook(page, game);
      await game.check(page);
      assert(problems.length === 0, problems.join('; '));
      console.log('✓ ' + game.id + ' (cosméticos, itens, modo e jogada)');
    } catch (error) {
      failed++;
      console.log('✗ ' + game.id + ' — ' + error.message);
    }
    await context.close();
  }

  /* Compra de todos os itens e equipamento do último cosmético de cada tipo. */
  {
    const context = await browser.newContext();
    const ids = GAMES.map(game => game.id);
    await context.addInitScript(({ ids, econ }) => {
      ids.forEach(id => {
        localStorage.setItem('arc:tut:' + id, 'true');
        localStorage.setItem('arc:econ:' + id, JSON.stringify(econ));
      });
    }, { ids, econ: ECON });
    const page = await context.newPage();
    await offlineRoute(page, base);
    await page.goto(base + '/game.html?g=blackjack', { waitUntil: 'load' });
    try {
      const result = await page.evaluate(ids => {
        const economy = window.Arcadia.economy;
        const out = {};
        for (const id of ids) {
          const manifest = window.Arcadia.manifestFor(id);
          const bought = manifest.loja.itens.map(item => ({
            id: item.id, tipo: item.tipo, ...economy.buyItem(id, item.id)
          }));
          const last = tipo => {
            const list = manifest.loja.itens.filter(item => item.tipo === tipo);
            return list.length ? list[list.length - 1].id : null;
          };
          out[id] = {
            bought,
            owned: manifest.loja.itens.every(item => economy.owns(id, item.id)),
            skin: economy.equipped(id, 'skin'),
            modo: economy.equipped(id, 'modo'),
            cenario: economy.equipped(id, 'cenario'),
            esperado: { skin: last('skin'), modo: last('modo'), cenario: last('cenario') }
          };
        }
        return out;
      }, GAMES.map(game => game.id));

      for (const id of Object.keys(result)) {
        const entry = result[id];
        const falhas = entry.bought.filter(item => !item.ok);
        assert(falhas.length === 0, id + ': itens não comprados: ' +
          falhas.map(item => item.id + ' (' + item.msg + ')').join(', '));
        assert(entry.owned, id + ': nem todo item ficou registrado');
        assert(entry.skin === entry.esperado.skin, id + ': skin não equipada');
        assert(entry.modo === entry.esperado.modo, id + ': modo não equipado');
        assert(entry.cenario === entry.esperado.cenario, id + ': cenário não equipado');
      }
      console.log('✓ loja (todos os itens dos 8 jogos comprados e equipados)');
    } catch (error) {
      failed++;
      console.log('✗ loja — ' + error.message);
    }
    await context.close();
  }

  /* Manifesto: loja, tutorial, desafios e conquistas de cada jogo do lote. */
  {
    const context = await browser.newContext();
    const page = await context.newPage();
    await offlineRoute(page, base);
    await page.goto(base + '/game.html?g=blackjack', { waitUntil: 'load' });
    try {
      const data = await page.evaluate(ids => ids.map(id => {
        const m = window.Arcadia.manifestFor(id);
        const count = tipo => m.loja.itens.filter(item => item.tipo === tipo).length;
        return {
          id,
          itens: m.loja.itens.length,
          habilidades: count('habilidade') + count('consumivel'),
          modos: count('modo'),
          cenarios: count('cenario') + count('tema'),
          skins: count('skin'),
          tutorial: m.tutorial.length,
          desafios: m.desafios.length,
          conquistas: m.conquistas.length
        };
      }), GAMES.map(game => game.id));

      for (const m of data) {
        assert(m.itens >= 5, m.id + ': menos de 5 itens');
        assert(m.habilidades >= 2, m.id + ': menos de 2 itens de gameplay');
        assert(m.modos >= 1, m.id + ': nenhum modo');
        assert(m.cenarios >= 1, m.id + ': nenhum cenário');
        assert(m.skins >= 2, m.id + ': menos de 2 skins');
        assert(m.tutorial >= 3 && m.tutorial <= 5, m.id + ': tutorial fora de 3–5 passos');
        assert(m.desafios >= 3, m.id + ': menos de 3 desafios');
        assert(m.conquistas >= 3, m.id + ': menos de 3 conquistas');
      }
      console.log('✓ manifesto (loja, tutorial, desafios e conquistas dos 8 jogos)');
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
