#!/usr/bin/env node
/* =============================================================================
   ARCADIA — LINT DE CATÁLOGO E MANIFESTO (dev-only)
   -----------------------------------------------------------------------------
   Impede a reincidência do problema do Dino (jogo com itens inalcançáveis) e
   lojas genéricas/repetidas. Faz análise estática simples (regex) do código dos
   jogos; não executa o site.

   Limitações conhecidas:
   - a ligação código↔manifesto cobre apenas chamadas literais:
     K.shop.owns('id'), K.shop.equipped('tipo') e K.bump('metrica');
   - itens usados por comparação (ex.: skin === 'skin-neon') não são cruzados;
   - nomes de jogos/regras são lidos do catálogo via vm, não do HTML.

   Uso:
     cd tools && npm run lint
   ============================================================================= */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const GAMES_DIR = path.join(ROOT, 'js', 'games');
const SPECIAL_METRICS = new Set(['fase', 'recorde', 'plays', 'earned']);
const TIPOS = new Set(['skin', 'habilidade', 'modo', 'cenario', 'tema', 'consumivel']);
const CARRO = new Set(['snake', 'flappy', 'dino']);
const CUSTO = {
  skin: [50, 400],
  habilidade: [50, 600],
  modo: [100, 800],
  cenario: [50, 400],
  tema: [0, 800],
  consumivel: [20, 300]
};

const problems = [];
const fail = message => problems.push(message);

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

/* Carrega catalog.js e manifest.js num contexto isolado para reutilizar a
   mesma fonte de verdade do site. */
function loadArcadia() {
  const sandbox = { Arcadia: {}, console };
  sandbox.window = sandbox;
  vm.runInNewContext(read(path.join(ROOT, 'js', 'catalog.js')), sandbox, { filename: 'catalog.js' });
  vm.runInNewContext(read(path.join(ROOT, 'js', 'manifest.js')), sandbox, { filename: 'manifest.js' });
  return sandbox.Arcadia;
}

const A = loadArcadia();
const catalog = Array.isArray(A.catalog) ? A.catalog : [];
const rules = A.rules || {};
const manifests = A.manifests || {};

if (!catalog.length) fail('catálogo vazio ou ilegível');
if (!Object.keys(rules).length) fail('Arcadia.rules vazio ou ilegível');

/* Todos os arquivos de jogo, para localizar A.register('id'). */
const gameFiles = fs.readdirSync(GAMES_DIR)
  .filter(name => name.endsWith('.js'))
  .map(name => ({ name, file: path.join(GAMES_DIR, name), code: read(path.join(GAMES_DIR, name)) }));

const registerIndex = new Map();
for (const entry of gameFiles) {
  const regex = /A\.register\(\s*'([^']+)'/g;
  let match;
  while ((match = regex.exec(entry.code))) {
    if (registerIndex.has(match[1])) {
      fail('jogo "' + match[1] + '" registrado em mais de um arquivo (' +
        registerIndex.get(match[1]).name + ' e ' + entry.name + ')');
    } else {
      registerIndex.set(match[1], entry);
    }
  }
}

/* Isola o bloco de um jogo dentro de um arquivo com vários registros. */
function registrationSource(entry, id) {
  if (!entry) return '';
  const marker = "A.register('" + id + "'";
  const start = entry.code.indexOf(marker);
  if (start < 0) return '';
  const rest = entry.code.slice(start + marker.length);
  const next = rest.search(/\nA\.register\('/);
  return next < 0 ? rest : rest.slice(0, next);
}

/* -----------------------------------------------------------------------------
   1) Catálogo, regras e arquivos
   --------------------------------------------------------------------------- */
const seen = new Set();
for (const game of catalog) {
  if (!game || !game.id) { fail('linha de catálogo sem id'); continue; }
  if (seen.has(game.id)) fail('id duplicado no catálogo: ' + game.id);
  seen.add(game.id);

  if (!rules[game.id] || !String(rules[game.id]).trim()) {
    fail(game.id + ': sem Arcadia.rules');
  }
  if (!game.file) {
    fail(game.id + ': sem arquivo no catálogo');
    continue;
  }
  const file = path.join(GAMES_DIR, game.file + '.js');
  if (!fs.existsSync(file)) {
    fail(game.id + ': arquivo js/games/' + game.file + '.js não existe');
  } else if (!registerIndex.has(game.id)) {
    fail(game.id + ': A.register não encontrado em nenhum arquivo');
  } else if (registerIndex.get(game.id).name !== game.file + '.js') {
    fail(game.id + ': catálogo aponta para ' + game.file + '.js, mas o registro está em ' +
      registerIndex.get(game.id).name);
  }
}

for (const id of registerIndex.keys()) {
  if (!seen.has(id)) fail('A.register("' + id + '") sem linha no catálogo');
}

/* -----------------------------------------------------------------------------
   2) Manifestos migrados (com loja)
   --------------------------------------------------------------------------- */
const signatures = new Map();
const itemNames = new Map();

for (const [id, manifest] of Object.entries(manifests)) {
  if (!manifest || !manifest.loja) continue;

  const source = registrationSource(registerIndex.get(id), id);
  if (!source) fail(id + ': manifesto com loja, mas jogo não registrado');
  if (source.includes('buyTheme(') || source.includes('buyUpgrade(')) {
    fail(id + ': jogo migrado ainda usa THEMES/UPGRADES globais');
  }

  const curta = String(manifest.descricaoCurta || '');
  if (!curta || curta.length > 80) {
    fail(id + ': descricaoCurta ausente ou acima de 80 caracteres (' + curta.length + ')');
  }

  const tutorial = Array.isArray(manifest.tutorial) ? manifest.tutorial : [];
  if (tutorial.length < 3 || tutorial.length > 5) {
    fail(id + ': tutorial deve ter 3–5 passos (tem ' + tutorial.length + ')');
  }
  tutorial.forEach((step, index) => {
    const texto = typeof step === 'string' ? step : (step && step.texto);
    if (typeof texto !== 'string' || !texto.trim()) {
      fail(id + ': passo ' + (index + 1) + ' do tutorial sem texto');
      return;
    }
    if (texto.length > 90) {
      fail(id + ': passo ' + (index + 1) + ' do tutorial acima de 90 caracteres');
    }
    if (step && typeof step === 'object' && step.alvo != null && typeof step.alvo !== 'string') {
      fail(id + ': passo ' + (index + 1) + ' com "alvo" inválido (use seletor CSS)');
    }
  });

  const itens = Array.isArray(manifest.loja.itens) ? manifest.loja.itens : [];
  if (itens.length < 5) fail(id + ': loja com menos de 5 itens');
  if (!manifest.loja.moeda || !manifest.loja.moeda.nome) fail(id + ': loja sem moeda temática');

  const porTipo = {};
  const ids = new Set();
  for (const item of itens) {
    if (!item || !item.id) { fail(id + ': item sem id'); continue; }
    if (ids.has(item.id)) fail(id + ': item duplicado "' + item.id + '"');
    ids.add(item.id);

    if (!TIPOS.has(item.tipo)) fail(id + ': item "' + item.id + '" com tipo inválido "' + item.tipo + '"');
    porTipo[item.tipo] = (porTipo[item.tipo] || 0) + 1;

    const custo = Number(item.custo);
    if (!Number.isFinite(custo) || custo <= 0) {
      fail(id + ': item "' + item.id + '" com custo inválido (' + item.custo + ')');
    } else if (CUSTO[item.tipo]) {
      const [min, max] = CUSTO[item.tipo];
      if (custo < min || custo > max) {
        fail(id + ': item "' + item.id + '" custo ' + custo + ' fora da faixa ' + min + '–' + max);
      }
    }

    const nome = String(item.nome || '').trim().toLowerCase();
    if (!nome) fail(id + ': item "' + item.id + '" sem nome');
    else if (itemNames.has(nome)) {
      fail('nome de item repetido: "' + item.nome + '" em ' + itemNames.get(nome) + ' e ' + id);
    } else {
      itemNames.set(nome, id);
    }
  }

  const gameplay = (porTipo.habilidade || 0) + (porTipo.consumivel || 0);
  if (gameplay < 2) fail(id + ': menos de 2 itens de gameplay (habilidade/consumível)');
  if ((porTipo.modo || 0) < 1) fail(id + ': nenhum modo com trade-off');
  if ((porTipo.cenario || 0) + (porTipo.tema || 0) < 1) fail(id + ': nenhum cenário/tema');
  if (CARRO.has(id) && (porTipo.skin || 0) < 2) fail(id + ': carro-chefe precisa de 2 skins');

  const signature = itens.map(item => item.nome + ':' + item.custo).sort().join('|');
  if (signatures.has(signature)) {
    fail('loja idêntica em ' + signatures.get(signature) + ' e ' + id);
  } else {
    signatures.set(signature, id);
  }

  /* Código → manifesto: todo item consultado precisa existir. */
  const ownsRegex = /K\.shop\.owns\(\s*'([^']+)'\s*\)/g;
  let owns;
  while ((owns = ownsRegex.exec(source))) {
    if (!ids.has(owns[1])) fail(id + ': código usa K.shop.owns("' + owns[1] + '") sem item no manifesto');
  }
  const equippedRegex = /K\.shop\.equipped\(\s*'([^']+)'\s*\)/g;
  let equipped;
  while ((equipped = equippedRegex.exec(source))) {
    if (!TIPOS.has(equipped[1])) {
      fail(id + ': K.shop.equipped("' + equipped[1] + '") não é um tipo de item válido');
    }
  }

  /* Manifesto → código: desafios/conquistas só usam métricas emitidas. */
  const bumps = new Set();
  const bumpRegex = /K\.bump\(\s*'([^']+)'/g;
  let bump;
  while ((bump = bumpRegex.exec(source))) bumps.add(bump[1]);

  const usadas = new Set();
  const listas = [
    ['desafio', Array.isArray(manifest.desafios) ? manifest.desafios : []],
    ['conquista', Array.isArray(manifest.conquistas) ? manifest.conquistas : []]
  ];
  for (const [rotulo, lista] of listas) {
    for (const entry of lista) {
      const metrica = entry && entry.metrica;
      if (!metrica) { fail(id + ': ' + rotulo + ' sem métrica'); continue; }
      usadas.add(metrica);
      if (!SPECIAL_METRICS.has(metrica) && !bumps.has(metrica)) {
        fail(id + ': ' + rotulo + ' "' + (entry.id || '?') + '" usa métrica "' + metrica + '" que o jogo nunca emite');
      }
      if (!(Number(entry.alvo) > 0)) fail(id + ': ' + rotulo + ' "' + (entry.id || '?') + '" com alvo inválido');
    }
  }

  for (const metrica of bumps) {
    if (!usadas.has(metrica)) {
      fail(id + ': métrica "' + metrica + '" emitida por K.bump sem desafio/conquista');
    }
  }
}

/* -----------------------------------------------------------------------------
   3) Higiene de código
   --------------------------------------------------------------------------- */
const jsFiles = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else if (name.endsWith('.js')) jsFiles.push(full);
  }
})(path.join(ROOT, 'js'));

for (const file of jsFiles) {
  const code = read(file);
  const relative = path.relative(ROOT, file);
  if (/\bconsole\.log\s*\(/.test(code)) fail(relative + ': console.log esquecido');
  if (/\bdebugger\b/.test(code)) fail(relative + ': debugger esquecido');
}

/* -----------------------------------------------------------------------------
   Resultado
   --------------------------------------------------------------------------- */
if (problems.length) {
  console.error('Lint de manifesto: ' + problems.length + ' problema(s).');
  problems.forEach(problem => console.error('  ✗ ' + problem));
  process.exit(1);
}

const migrados = Object.keys(manifests).filter(id => manifests[id] && manifests[id].loja);
console.log('✓ catálogo (' + catalog.length + ' jogos, ' + registerIndex.size + ' registros)');
console.log('✓ regras e arquivos de jogo');
console.log('✓ manifestos migrados (' + migrados.length + ': ' + migrados.join(', ') + ')');
console.log('✓ lojas únicas, custos e tutorial');
console.log('✓ código ↔ manifesto (itens e métricas)');
console.log('✓ higiene (sem console.log/debugger)');
