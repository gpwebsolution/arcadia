/* =============================================================================
   ARCADIA - JOGOS DE ARCADE (parte 1)
   -----------------------------------------------------------------------------
   Todos usam o kit K (js/player.js): K.canvas cria o palco, K.loop roda o
   game loop em tempo real, K.keys/K.dir leem o teclado, K.pad monta controles
   de toque, K.addScore mexe no placar e K.over encerra a partida.

   Jogos deste arquivo: Cobrinha, Pong, Quebra-Tijolos, Passaro Saltitante,
   Invasores do Espaco, Asteroides e Dino Corredor.
   ============================================================================= */
(function () {
const A = Arcadia;

// Cobrinha: campanha de 40 fases com biomas, obstáculos, caçador, portais,
// maçãs douradas e chefes a cada 10 fases. Cada bloco de 5 fases muda a regra.
A.register('snake', K => {
  K.canvas(480, 480); const { g, R, T } = K, N = 20, S = 24, C = A.campaign(K, 40);
  const survival = K.mode === 'survival';
  const diff = A.difficultyFactor(K.difficulty);
  const skin = K.shop.equipped('skin') || 'default';
  const modo = K.shop.equipped('modo');
  const cenario = K.shop.equipped('cenario');
  const hasMagnet = K.shop.owns('ima');
  const hasShield = K.shop.owns('escudo');
  const mult = modo === 'modo-noturno' ? 2 : 1;
  const wrap = modo === 'modo-jardim';

  /* Balanceamento central (ver docs/ECONOMIA.md). */
  const PASSO_BASE = 0.15, PASSO_MIN = 0.062, PASSO_POR_FASE = 0.0023;
  const CACADOR_PASSO = 3, CHEFE_PASSO = 4, BOSS_CADA = 10;

  /* Paletas dos biomas da campanha. Cenário/modo comprados têm prioridade. */
  const BIOMAS = [
    { ate: 9,  nome: 'Jardim',  chao: '#102a1c', alt: '#0d2418', luz: '#3ddc84', deco: '#1f5c3a' },
    { ate: 19, nome: 'Caverna', chao: '#241a12', alt: '#1c140e', luz: '#c98b4a', deco: '#4a3320' },
    { ate: 29, nome: 'Noite',   chao: '#0b1020', alt: '#0e1428', luz: '#7c5cff', deco: '#2b3a67' },
    { ate: 39, nome: 'Vulcão',  chao: '#2a0d0d', alt: '#210a0a', luz: '#ff6b2c', deco: '#5a1c12' },
    { ate: 40, nome: 'Cosmos',  chao: '#140a2a', alt: '#1b0f38', luz: '#ffd23f', deco: '#3a2a66' }
  ];

  let s, d, nd, f, t = 0, sp, need, got = 0, steps = 0;
  let rocks = [], hunter = null, portals = [], boss = null, rot = null;
  let shield = false, magnetT = 0, magnetUsed = false;
  let fails = Number(A.store.get('snake:fails', 0)) || 0;
  let help = fails >= 3;
  let goal = 'frutas', biome = BIOMAS[0], fruitCount = 0;
  let hintText = '', hintT = 0;
  const seen = {};

  /* Fundo desenhado uma vez por fase (evita 400 retângulos por quadro). */
  const bg = document.createElement('canvas'); bg.width = 480; bg.height = 480;
  const bgc = bg.getContext('2d');

  const hint = (text, secs) => { hintText = text; hintT = secs || 1.8; };
  const occupied = (x, y) => s.some(p => p.x === x && p.y === y) ||
    rocks.some(r => r.x === x && r.y === y) ||
    portals.some(p => p.x === x && p.y === y) ||
    (hunter && hunter.x === x && hunter.y === y) ||
    (boss && boss.x === x && boss.y === y) ||
    (rot && rot.x === x && rot.y === y) ||
    (f && f.x === x && f.y === y);

  const freeCell = predicate => {
    for (let i = 0; i < 400; i++) {
      const x = A.rand(0, N - 1), y = A.rand(0, N - 1);
      if (!occupied(x, y) && (!predicate || predicate(x, y))) return { x, y };
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!occupied(x, y) && (!predicate || predicate(x, y))) return { x, y };
    }
    return null;
  };

  const nearStart = (x, y) => y >= 8 && y <= 12 && x >= 5 && x <= 15;

  const paintBackground = () => {
    bgc.fillStyle = biome.chao; bgc.fillRect(0, 0, 480, 480);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      if ((i + j) % 2) { bgc.fillStyle = biome.alt; bgc.fillRect(i * S, j * S, S, S); }
    }
    bgc.globalAlpha = .55;
    for (let i = 0; i < 22; i++) {
      const x = (i * 73 + 19) % 456, y = (i * 101 + 37) % 456;
      bgc.fillStyle = biome.deco;
      if (biome.nome === 'Jardim') { bgc.fillRect(x, y, 3, 10); bgc.fillRect(x + 5, y + 3, 3, 7); }
      else if (biome.nome === 'Caverna') { bgc.fillRect(x, y, 12, 2); bgc.fillRect(x + 4, y + 4, 8, 2); }
      else { bgc.beginPath(); bgc.arc(x, y, i % 3 ? 1.6 : 2.6, 0, Math.PI * 2); bgc.fill(); }
    }
    bgc.globalAlpha = 1;
  };

  const placeFruit = type => {
    const cell = freeCell();
    if (!cell) return;
    f = { x: cell.x, y: cell.y, type: type || 'apple' };
  };

  const nextFruitType = () => {
    fruitCount++;
    if (goal === 'ouro' || goal === 'chefe') return fruitCount % 2 === 0 ? 'gold' : 'apple';
    return fruitCount % 4 === 0 ? 'gold' : 'apple';
  };

  const placeRot = () => {
    if (survival || goal === 'chefe' || C.level < 21) { rot = null; return; }
    const cell = freeCell((x, y) => Math.abs(x - s[0].x) + Math.abs(y - s[0].y) > 4);
    rot = cell ? { x: cell.x, y: cell.y, ttl: 9 } : null;
  };

  const addSurvivalRock = () => {
    if (rocks.length >= 10) return;
    const cell = freeCell((x, y) =>
      !nearStart(x, y) && Math.abs(x - s[0].x) + Math.abs(y - s[0].y) > 3
    );
    if (!cell) return;
    rocks.push(cell);
    K.burst(cell.x * S + 12, cell.y * S + 12, '#4c566a', 8, 2);
    hint('Uma pedra surgiu!', 1.2);
  };

  const build = () => {
    help = survival ? false : fails >= 3;
    const n = survival ? 3 : 3 + Math.min(4, Math.floor((C.level - 1) / 8));
    s = Array.from({ length: n }, (_, i) => ({ x: 10 - i, y: 10 }));
    d = { x: 1, y: 0 }; nd = d; t = 0; got = 0; steps = 0; fruitCount = 0;
    magnetT = 0; magnetUsed = false; shield = hasShield || help;
    sp = survival
      ? Math.max(PASSO_MIN, PASSO_BASE * (help ? 1.12 : 1)) / diff
      : Math.max(PASSO_MIN, PASSO_BASE - C.level * PASSO_POR_FASE) * (help ? 1.12 : 1) / diff;
    goal = survival ? 'survival' : C.level % BOSS_CADA === 0 ? 'chefe' : (C.level % 5 === 1 && C.level > 5 ? 'ouro' : 'frutas');
    need = survival ? Infinity : goal === 'chefe' ? 2 + Math.floor(C.level / BOSS_CADA)
      : goal === 'ouro' ? 2 + Math.floor(C.level / 10)
      : Math.min(14, 3 + Math.floor((C.level - 1) / 3));

    rocks = []; hunter = null; portals = []; boss = null; rot = null;
    const isBoss = goal === 'chefe';
    const baseRocks = survival ? 0 : isBoss ? 0 : C.level >= 6 ? Math.min(8, 2 + Math.floor((C.level - 6) / 4)) : 0;
    const rockCount = help ? Math.max(0, baseRocks - 1) : baseRocks;
    for (let i = 0; i < rockCount; i++) {
      const cell = freeCell((x, y) => !nearStart(x, y));
      if (cell) rocks.push(cell);
    }

    if (!survival) {
      if (!isBoss && !wrap && C.level >= 16 && (C.level < 20 || (C.level >= 25 && C.level < 30) || C.level >= 35)) {
        const a = freeCell((x, y) => Math.abs(x - s[0].x) + Math.abs(y - s[0].y) > 5);
        const b = a && freeCell((x, y) => Math.abs(x - a.x) + Math.abs(y - a.y) > 6);
        if (a && b) portals = [a, b];
      }

      if (isBoss) {
        const cell = freeCell((x, y) => Math.abs(x - s[0].x) + Math.abs(y - s[0].y) > 9);
        boss = { x: cell ? cell.x : N - 3, y: cell ? cell.y : 3, hp: need, cd: 0 };
      } else if (C.level >= 11) {
        const cell = freeCell((x, y) => Math.abs(x - s[0].x) + Math.abs(y - s[0].y) > 7);
        hunter = { x: cell ? cell.x : N - 2, y: cell ? cell.y : 2 };
      }

      if (C.level >= 21 && !isBoss) placeRot();
    }
    placeFruit(survival ? 'apple' : goal === 'frutas' ? 'apple' : 'gold');
    /* Na sobrevivência a primeira fruta nasce à frente para o jogador já
       começar crescendo, sem depender de sorte na posição inicial. */
    if (survival) f = { x: 14, y: 10, type: 'apple' };

    biome = survival ? BIOMAS[0] : (BIOMAS.find(item => item.ate >= C.level) || BIOMAS[BIOMAS.length - 1]);
    if (modo === 'modo-noturno') biome = { nome: 'Noite Estrelada', chao: '#070b16', alt: '#0c1224', luz: '#7c5cff', deco: '#2b3a67' };
    else if (cenario === 'cenario-outono') biome = { nome: 'Outono', chao: '#2a1608', alt: '#3a2110', luz: '#ff9f43', deco: '#5a3418' };
    paintBackground();

    if (survival) hint('Sobrevivência: coma e cresça até não caber.', 2.6);
    else if (help) hint('Modo calmo: mais devagar e escudo grátis.', 2.6);
    else if (boss && !seen.boss) { seen.boss = true; hint('Chefe! Colete maçãs douradas para feri-lo.', 2.6); }
    else if (goal === 'ouro' && !seen.ouro) { seen.ouro = true; hint('Colete maçãs douradas ⭐ para cumprir a meta.', 2.6); }
    else if (portals.length && !seen.portal) { seen.portal = true; hint('Portais teleportam a cobra.', 2.2); }
    else if (hunter && !seen.hunter) { seen.hunter = true; hint('Um caçador persegue você!', 2.2); }
    else if (rocks.length && !seen.rocks) { seen.rocks = true; hint('Pedras bloqueiam o caminho.', 2.2); }
    else if (rot && !seen.rot) { seen.rot = true; hint('Evite a maçã podre.', 2.2); }
  };

  const die = () => {
    if (survival) { K.over('Sobrevivência encerrada'); return; }
    fails = Math.min(9, fails + 1);
    A.store.set('snake:fails', fails);
    K.over('Fase ' + C.level + '/40');
  };

  const advancePhase = subtitle => {
    fails = 0; A.store.set('snake:fails', 0);
    C.advance(subtitle, build);
  };

  const defeatBoss = () => {
    K.addScore(150 * mult); K.bump('chefes'); A.sfx('win');
    K.confetti(80, true); K.shake(220);
    hint('Chefe derrotado!', 2);
    if (C.last) { C.finish('Campanha completa! 🏆'); return true; }
    advancePhase('Chefe derrotado!'); return true;
  };

  const collect = () => {
    const gold = f.type === 'gold';
    K.addScore((gold ? 25 : 10) * mult);
    K.bump('frutas');
    if (gold) K.bump('ouros');
    K.burst(f.x * S + 12, f.y * S + 12, gold ? '#ffd23f' : '#ff4d6d', gold ? 20 : 14, 3);
    A.sfx(gold ? 'perfect' : 'coin');

    if (survival) {
      got++;
      const addRock = (fruitCount + 1) % 10 === 0;
      placeFruit(nextFruitType());
      if (addRock) addSurvivalRock();
      sp = Math.max(PASSO_MIN, PASSO_BASE * Math.pow(0.985, fruitCount)) / diff;
      return false;
    }

    if (goal === 'chefe') {
      if (gold && boss) {
        boss.hp--;
        got++;
        K.shake(100);
        if (boss.hp <= 0) return defeatBoss();
        hint('Chefe ferido! Faltam ' + boss.hp + '.', 1.6);
      }
      placeFruit(nextFruitType());
      return false;
    }

    got += goal === 'ouro' ? (gold ? 1 : 0) : (gold ? 2 : 1);
    if (got >= need) {
      if (C.last) { C.finish('Campanha completa! 🏆'); return true; }
      advancePhase(gold ? 'Maçã dourada!' : 'Fase concluída');
      return true;
    }
    if (gold && !seen.gold) { seen.gold = true; hint('Maçã dourada vale mais!', 1.6); }
    placeFruit(nextFruitType());
    return false;
  };

  const eatRot = () => {
    got = Math.max(0, got - 1);
    K.setScore(Math.max(0, K.score - 5));
    while (s.length > 3) s.pop();
    A.sfx('hit'); K.shake(160);
    hint('Maçã podre! Progresso -1.', 1.8);
    placeRot();
  };

  const useMagnet = () => {
    if (!hasMagnet || magnetUsed || !s) return;
    magnetUsed = true; magnetT = 5; A.sfx('click');
    K.burst(s[0].x * S + 12, s[0].y * S + 12, '#ffd23f', 18, 3);
  };

  const stepEntity = (entity, ignoreRocks) => {
    if (!entity) return;
    const dx = Math.sign(s[0].x - entity.x), dy = Math.sign(s[0].y - entity.y);
    const options = Math.abs(s[0].x - entity.x) >= Math.abs(s[0].y - entity.y)
      ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
    for (const [mx, my] of options) {
      if (!mx && !my) continue;
      const nx = entity.x + mx, ny = entity.y + my;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      if (s.some(p => p.x === nx && p.y === ny)) continue;
      if (!ignoreRocks && rocks.some(r => r.x === nx && r.y === ny)) continue;
      if (portals.some(p => p.x === nx && p.y === ny)) continue;
      entity.x = nx; entity.y = ny;
      if (f && f.x === nx && f.y === ny) placeFruit(nextFruitType());
      if (rot && rot.x === nx && rot.y === ny) placeRot();
      return;
    }
  };

  build(); K.pad('arrows'); K.swipe();
  K.onKey(c => { const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; if (m && !(m[0] == -d.x && m[1] == -d.y)) nd = { x: m[0], y: m[1] }; });
  K.onKey(c => { if (c === 'KeyE') useMagnet(); });
  if (hasMagnet) K.actionButton('🧲', useMagnet, 'Ímã de Frutas (E)');

  K.loop(dt => {
    t += dt;
    if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
    if (hintT > 0) hintT = Math.max(0, hintT - dt);
    if (rot) { rot.ttl -= dt; if (rot.ttl <= 0) placeRot(); }

    if (t > sp) {
      t = 0; d = nd;
      let h = { x: s[0].x + d.x, y: s[0].y + d.y };
      if (wrap) { h.x = (h.x + N) % N; h.y = (h.y + N) % N; }
      else if (portals.length) {
        const portal = portals.find(p => p.x === h.x && p.y === h.y);
        if (portal) {
          const other = portals.find(p => p !== portal);
          h = { x: other.x, y: other.y };
          A.sfx('whoosh'); K.burst(other.x * S + 12, other.y * S + 12, '#7c5cff', 14, 3);
        }
      }

      const hitWall = h.x < 0 || h.y < 0 || h.x >= N || h.y >= N;
      const hitSelf = !hitWall && s.some(p => p.x === h.x && p.y === h.y);
      const hitRock = !hitWall && rocks.some(r => r.x === h.x && r.y === h.y);
      const hitHunter = !hitWall && hunter && hunter.x === h.x && hunter.y === h.y;
      const hitBoss = !hitWall && boss && boss.x === h.x && boss.y === h.y;

      if (hitWall || hitSelf || hitRock || hitHunter || hitBoss) {
        if (shield) {
          shield = false;
          if (s.length > 3) s.pop();
          const options = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([mx, my]) => {
            const nx = s[0].x + mx, ny = s[0].y + my;
            return nx >= 0 && ny >= 0 && nx < N && ny < N &&
              !s.some(p => p.x === nx && p.y === ny) &&
              !rocks.some(r => r.x === nx && r.y === ny) &&
              !(hunter && hunter.x === nx && hunter.y === ny) &&
              !(boss && boss.x === nx && boss.y === ny);
          });
          if (!options.length) return die();
          d = { x: options[0][0], y: options[0][1] }; nd = d;
          K.burst(s[0].x * S + 12, s[0].y * S + 12, '#00e0b8', 18, 3);
          K.shake(120); A.sfx('hit');
          hint('Escudo salvou você!', 1.4);
          return;
        }
        return die();
      }

      s.unshift(h);
      if (h.x === f.x && h.y === f.y) {
        if (collect()) return;
      } else s.pop();

      if (rot && h.x === rot.x && h.y === rot.y) eatRot();

      if (magnetT > 0 && f && s[0]) {
        const dx = Math.sign(s[0].x - f.x), dy = Math.sign(s[0].y - f.y);
        let nx = f.x, ny = f.y;
        if (dx && (!dy || Math.abs(s[0].x - f.x) >= Math.abs(s[0].y - f.y))) nx += dx;
        else if (dy) ny += dy;
        if (nx === s[0].x && ny === s[0].y) {
          f.x = nx; f.y = ny;
          if (collect()) return;
        } else if (!rocks.some(r => r.x === nx && r.y === ny) &&
                   !portals.some(p => p.x === nx && p.y === ny) &&
                   !(rot && rot.x === nx && rot.y === ny) &&
                   !s.some(p => p.x === nx && p.y === ny) &&
                   !(hunter && hunter.x === nx && hunter.y === ny) &&
                   !(boss && boss.x === nx && boss.y === ny)) {
          f.x = nx; f.y = ny;
        }
      }

      steps++;
      if (hunter && steps % CACADOR_PASSO === 0) stepEntity(hunter, false);
      if (boss) {
        boss.cd++;
        if (boss.cd >= CHEFE_PASSO) { boss.cd = 0; stepEntity(boss, true); }
      }
    }

    /* ------------------------------- DESENHO ------------------------------- */
    g.drawImage(bg, 0, 0, 480, 480);

    portals.forEach(p => {
      const pulse = 1 + Math.sin(performance.now() / 260 + p.x) * 0.12;
      g.globalAlpha = .35; K.C(p.x * S + 12, p.y * S + 12, 15 * pulse, biome.luz); g.globalAlpha = 1;
      K.C(p.x * S + 12, p.y * S + 12, 8, '#0b1020');
      K.C(p.x * S + 12, p.y * S + 12, 4, biome.luz);
    });

    rocks.forEach(r => {
      R(r.x * S + 2, r.y * S + 3, S - 4, S - 5, '#3b4252');
      R(r.x * S + 5, r.y * S + 6, S - 10, S - 12, '#4c566a');
      R(r.x * S + 8, r.y * S + 8, 4, 7, '#2e3440');
    });

    if (rot) {
      K.C(rot.x * S + 12, rot.y * S + 13, 10, '#4b2e5a');
      K.C(rot.x * S + 12, rot.y * S + 13, 7, '#6b3f7a');
      T('✖', rot.x * S + 12, rot.y * S + 13, 11, '#d8b4e2');
    }

    if (f) {
      const cx = f.x * S + 12, cy = f.y * S + 13;
      if (f.type === 'gold') {
        const pulse = 1 + Math.sin(performance.now() / 220) * 0.12;
        g.save(); g.translate(cx, cy); g.rotate(performance.now() / 900);
        g.fillStyle = '#ffd23f';
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 ? 5 * pulse : 10 * pulse;
          const a = i * Math.PI / 5;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.closePath(); g.fill(); g.restore();
        K.C(cx - 2, cy - 3, 2, '#fff8c2');
      } else {
        K.C(cx, cy, 9, '#ff4d6d');
        K.C(cx - 3, cy - 3, 2.5, '#ffb3c1');
        g.fillStyle = '#3ddc84'; g.fillRect(cx + 2, cy - 13, 7, 4);
        g.fillStyle = '#2a9d5c'; g.fillRect(cx + 7, cy - 15, 3, 6);
      }
    }

    if (hunter) {
      const hx = hunter.x * S + 12, hy = hunter.y * S + 12;
      K.C(hx, hy, 10, '#ff9f43');
      g.fillStyle = '#ff9f43';
      g.beginPath(); g.moveTo(hx - 8, hy - 7); g.lineTo(hx - 3, hy - 14); g.lineTo(hx, hy - 7); g.fill();
      g.beginPath(); g.moveTo(hx + 8, hy - 7); g.lineTo(hx + 3, hy - 14); g.lineTo(hx, hy - 7); g.fill();
      K.C(hx - 4, hy - 2, 2, '#fff'); K.C(hx + 4, hy - 2, 2, '#fff');
      K.C(hx - 4, hy - 2, 1, '#111'); K.C(hx + 4, hy - 2, 1, '#111');
    }

    if (boss) {
      const bx = boss.x * S + 12, by = boss.y * S + 12;
      const pulse = 1 + Math.sin(performance.now() / 300) * 0.08;
      g.globalAlpha = .3; K.C(bx, by, 18 * pulse, '#b967ff'); g.globalAlpha = 1;
      g.fillStyle = '#6b2fa0';
      g.beginPath(); g.roundRect(bx - 13, by - 13, 26, 26, 8); g.fill();
      K.C(bx - 5, by - 3, 3, '#fff'); K.C(bx + 5, by - 3, 3, '#fff');
      K.C(bx - 5, by - 3, 1.5, '#111'); K.C(bx + 5, by - 3, 1.5, '#111');
      T('👑', bx, by - 15, 13, '#ffd23f');
    }

    s.forEach((p, i) => {
      if (skin === 'skin-neon') g.fillStyle = `hsl(${100 - i * 1.5},100%,${62 - Math.min(i, 20) * 1.2}%)`;
      else if (skin === 'skin-royal') g.fillStyle = i ? `hsl(${45 - Math.min(i, 20) * .8},85%,${60 - Math.min(i, 20)}%)` : '#fff3b0';
      else g.fillStyle = i ? `hsl(${150 - i * 2},80%,${55 - Math.min(i, 20)}%)` : '#b8ffcf';
      g.beginPath(); g.roundRect(p.x * S + 1, p.y * S + 1, S - 2, S - 2, i ? 6 : 9); g.fill();
      if (i === 0) {
        const ex = d.x * 3, ey = d.y * 3;
        K.C(p.x * S + 12 + ex - (d.x ? 0 : 4), p.y * S + 12 + ey - (d.y ? 0 : 4), 2.4, '#fff');
        K.C(p.x * S + 12 + ex + (d.x ? 0 : 4), p.y * S + 12 + ey + (d.y ? 0 : 4), 2.4, '#fff');
        K.C(p.x * S + 12 + ex - (d.x ? 0 : 4), p.y * S + 12 + ey - (d.y ? 0 : 4), 1.2, '#111');
        K.C(p.x * S + 12 + ex + (d.x ? 0 : 4), p.y * S + 12 + ey + (d.y ? 0 : 4), 1.2, '#111');
      }
    });
    if (skin === 'skin-royal') T('👑', s[0].x * S + 12, s[0].y * S + 7, 11, '#fff');

    /* HUD */
    T(survival ? 'SOBREVIVÊNCIA' : 'FASE ' + C.level + '/40', 62, 16, 12, '#cfd4ff');
    const goalText = survival
      ? '🍎 ' + got
      : goal === 'chefe'
        ? '👑 ' + Math.max(0, boss ? boss.hp : 0)
        : goal === 'ouro' ? '⭐ ' + got + '/' + need : '🍎 ' + got + '/' + need;
    T(goalText, 418, 16, 12, goal === 'ouro' ? '#ffd23f' : '#fff');
    if (boss) {
      const w = 160, x = 240 - w / 2, y = 34;
      R(x, y, w, 8, 'rgba(0,0,0,.55)');
      R(x + 2, y + 2, (w - 4) * Math.max(0, boss.hp / need), 4, '#ff4d6d');
      T('CHEFE', 240, 48, 9, '#ff9f9f');
    }
    if (hasShield || (help && shield)) T('🛡️', 20, 460, 12, '#9aa0c8');
    if (hasMagnet) T(magnetUsed ? '🧲 usado' : 'E 🧲', 240, 462, 10, '#9aa0c8');
    T(biome.nome, 458, 460, 9, '#8b93b8', 'right');
    if (help) T('modo calmo', 22, 444, 9, '#3ddc84', 'left');
    if (hintT > 0) {
      const alpha = Math.min(1, hintT * 2);
      g.globalAlpha = alpha * .8; R(60, 292, 360, 30, '#0b1020'); g.globalAlpha = alpha;
      T(hintText, 240, 307, 15, '#ffd23f');
      g.globalAlpha = 1;
    }
  });
});

// Pong: 1 jogador contra a IA ou 2 jogadores locais. Quem chegar à meta vence.
A.register('pong', K => {
  K.canvas(640, 400); const { R, T, g } = K;
  const cfg = K.config, two = K.players === 2, target = Math.max(1, Number(cfg.target) || 7);
  const factor = A.difficultyFactor(cfg.difficulty);
  let py = 170, ay = 170, b, aiS = 3.2 * factor, s1 = 0, s2 = 0, trail = [];
  const serve = dir => { b = { x: 320, y: 200, vx: 5 * dir, vy: A.rf(-3, 3) }; trail = []; };
  const hud = () => {
    if (two) K.setScore(s1 + ' × ' + s2);
    else K.setScore(s1);
  };
  const win = () => {
    if (s1 >= target) K.over(two ? 'Jogador 1 venceu! 🎉' : 'Você venceu! 🎉', two ? undefined : s1, two);
    else if (s2 >= target) K.over(two ? 'Jogador 2 venceu! 🎉' : 'A IA venceu 🤖', two ? undefined : s1, two);
    else return false;
    return true;
  };
  serve(1); hud();
  K.on(K.cv, 'pointermove', e => { if (!two) py = A.clamp(K.pos(e).y - 30, 0, 340); });
  K.pad('ud');
  K.loop(() => {
    /* Jogador 1: WASD no modo 2P e setas/WASD no modo 1P. */
    const dy1 = two
      ? (K.raw.KeyS ? 1 : 0) - (K.raw.KeyW ? 1 : 0)
      : K.dir().y;
    py = A.clamp(py + dy1 * 7.5, 0, 340);

    /* Jogador 2 usa ↑/↓; no modo 1P a raquete direita é a IA. */
    if (two) ay = A.clamp(ay + ((K.keys.ArrowDown ? 1 : 0) - (K.keys.ArrowUp ? 1 : 0)) * 7.5, 0, 340);
    else {
      const aim = b.vx > 0 ? b.y - 30 : 200 - 30;
      ay += A.clamp(aim - ay, -aiS, aiS);
      ay = A.clamp(ay, 0, 340);
    }

    b.x += b.vx; b.y += b.vy; trail.push({ x: b.x, y: b.y }); if (trail.length > 10) trail.shift();
    if (b.y < 6 || b.y > 394) { b.vy *= -1; A.sfx('step'); }
    if (b.vx < 0 && b.x < 32 && b.x > 14 && b.y > py - 6 && b.y < py + 66) {
      b.vx = Math.min(11, -b.vx * 1.06); b.vy = (b.y - py - 30) / 6;
      A.sfx('hit'); K.burst(28, b.y, '#7c5cff', 10, 3);
    }
    if (b.vx > 0 && b.x > 608 && b.x < 626 && b.y > ay - 6 && b.y < ay + 66) {
      b.vx = -b.vx * 1.02; b.vy = (b.y - ay - 30) / 6;
      A.sfx('hit'); K.burst(612, b.y, '#00e0b8', 10, 3);
    }

    if (b.x < 0) {
      s2++; hud(); A.sfx('lose'); K.shake(180);
      if (win()) return;
      serve(1);
    }
    if (b.x > 640) {
      s1++; hud(); A.sfx('coin'); aiS = Math.min(6.2, aiS + .1 * factor);
      if (!two) K.addScore(0);
      if (win()) return;
      serve(-1);
    }

    R(0, 0, 640, 400, '#0b1020'); for (let i = 0; i < 400; i += 24) R(318, i, 4, 12, '#22305a');
    trail.forEach((p, i) => { g.globalAlpha = i / trail.length * .35; K.C(p.x, p.y, 7, '#fff'); }); g.globalAlpha = 1;
    R(16, py, 10, 60, '#7c5cff'); R(614, ay, 10, 60, '#00e0b8'); K.C(b.x, b.y, 7, '#fff');
    T(two ? 'P1 ' + s1 : 'VOCÊ ' + s1, 80, 24, 16, '#7c5cff');
    T(two ? 'P2 ' + s2 : 'IA ' + s2, 560, 24, 16, '#00e0b8');
    T('Primeiro a ' + target, 320, 24, 14, '#9aa0c8');
    T(two ? 'W/S' : '↑/↓ ou mouse', 80, 48, 12, '#66709d');
    T(two ? '↑/↓' : 'IA', 560, 48, 12, '#66709d');
  });
});

// Quebra-tijolos: campanha de 40 fases com padrões, fileiras e tijolos resistentes.
A.register('breakout', K => {
  K.canvas(480, 560); const { R, T } = K, C = A.campaign(K, 40);
  let px = 200, lives = 3, bricks, b, stuck = true;
  const mk = () => {
    bricks = [];
    const rows = 4 + Math.floor((C.level - 1) / 8), hp = C.level >= 25 ? 2 : 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 8; c++) {
      if (C.level > 8 && (r * 2 + c * 3 + C.level) % 13 == 0) continue;
      bricks.push({ x: 10 + c * 58, y: 50 + r * 24, alive: 1, hp, h: r * 40 });
    }
  };
  const resetBall = () => { b = { x: 240, y: 500, vx: 0, vy: 0 }; stuck = true; };
  const launch = () => { if (stuck) { stuck = false; b.vx = A.rf(-2.4, 2.4); b.vy = -(5.2 + C.level * .12); } };
  mk(); resetBall();
  K.on(K.cv, 'pointermove', e => { px = A.clamp(K.pos(e).x - 40, 0, 400); });
  K.on(K.cv, 'pointerdown', launch); K.onKey(c => { if (c == 'Space') launch(); }); K.pad('lr a');
  K.loop(() => {
    px = A.clamp(px + K.dir().x * 8, 0, 400);
    if (stuck) { b.x = px + 40; b.y = 530; } else {
      b.x += b.vx; b.y += b.vy;
      if (b.x < 6 || b.x > 474) { b.vx *= -1; b.x = A.clamp(b.x, 6, 474); }
      if (b.y < 6) b.vy = Math.abs(b.vy);
      if (b.vy > 0 && b.y > 524 && b.y < 542 && b.x > px - 4 && b.x < px + 84) { b.vy = -Math.abs(b.vy); b.vx = (b.x - px - 40) / 7; A.sfx('step'); }
      for (const k of bricks) if (k.alive && b.x > k.x && b.x < k.x + 54 && b.y > k.y && b.y < k.y + 20) {
        k.hp--; b.vy *= -1;
        if (k.hp <= 0) { k.alive = 0; K.addScore(10 + Math.floor(C.level / 4)); K.burst(k.x + 27, k.y + 10, `hsl(${k.h + 200},85%,62%)`, 10, 3); A.sfx('pop'); }
        else { K.addScore(4); K.burst(k.x + 27, k.y + 10, '#fff', 6, 2); A.sfx('step'); }
        break;
      }
      if (b.y > 570) { lives--; A.sfx('lose'); K.shake(240); if (!lives) return K.over('Fase ' + C.level + '/40'); resetBall(); }
    }
    if (!bricks.some(k => k.alive)) {
      K.addScore(50 + C.level * 5);
      if (C.last) return C.finish('Campanha completa! 🏆');
      C.advance('Mais tijolos e resistência', () => { lives = 3; mk(); resetBall(); }); return;
    }
    R(0, 0, 480, 560, '#0b1020');
    bricks.forEach(k => k.alive && (R(k.x, k.y, 54, 20, `hsl(${k.h + 200},80%,${k.hp > 1 ? 45 : 60}%)`), R(k.x + 4, k.y + 3, 46, 4, 'rgba(255,255,255,.25)')));
    R(px, 530, 80, 12, '#00e0b8'); K.C(b.x, b.y, 6, '#fff');
    T('♥'.repeat(lives), 50, 20, 16, '#ff4d6d'); T('Fase ' + C.level + '/40', 430, 20, 14, '#9aa0c8');
    if (stuck) T('Clique / Espaço para lançar', 240, 330, 18, '#9aa0c8');
  });
});

// Pássaro Saltitante: campanha de 40 fases com biomas, correntes de ar, canos
// móveis, penas douradas e o Corvo Rei a cada 10 fases. Sobrevivência é infinita.
A.register('flappy', K => {
  K.canvas(360, 560); const { R, T, g } = K, C = A.campaign(K, 40);
  const survival = K.mode === 'survival';
  const diff = A.difficultyFactor(K.difficulty);
  const skin = K.shop.equipped('skin') || 'default';
  const modo = K.shop.equipped('modo');
  const cenario = K.shop.equipped('cenario');
  const hasShield = K.shop.owns('escudo-penas');
  const hasWind = K.shop.owns('vento');
  const turbo = modo === 'modo-turbo';
  const nightMode = modo === 'modo-noite';
  const cloudMode = cenario === 'cenario-nuvens';
  const mult = nightMode ? 2 : turbo ? 3 : 1;

  /* Balanceamento central (ver docs/ECONOMIA.md). */
  const GRAVIDADE = 0.42, IMPULSO = -7.2, RAIO = 13;
  const CANO_W = 56, CANO_X = 80, CHAO = 520;
  const VENTO_MIN = 6, CANO_MOVEL_MIN = 11, BOSS_CADA = 10;
  const BOSS_GAP = 132, BOSS_GAP_MIN = 104;

  const BIOMAS = [
    { ate: 8,  nome: 'Campo',      ceu: '#6ec9d6', ceu2: '#a8e4e8', chao: '#ded895', grama: '#73bf2e', nuvem: true },
    { ate: 16, nome: 'Entardecer', ceu: '#ff9f6b', ceu2: '#ffd0a1', chao: '#c98b6a', grama: '#8a5a3a', sol: true },
    { ate: 24, nome: 'Noite',      ceu: '#0b1020', ceu2: '#22305a', chao: '#1a2035', grama: '#2b3a67', estrelas: true },
    { ate: 32, nome: 'Tempestade', ceu: '#39465a', ceu2: '#1d2633', chao: '#2a3038', grama: '#4a5568', chuva: true },
    { ate: 40, nome: 'Aurora',     ceu: '#1b0f38', ceu2: '#0b1020', chao: '#2a1a4a', grama: '#7c5cff', aurora: true }
  ];
  const NUVENS = [[40, 120, 26], [250, 90, 20], [180, 210, 32], [310, 300, 24]];

  let y = 250, v = 0, pipes = [], shots = [], t = 0, started = false, rot = 0;
  let got = 0, need = 0, sp = 2.6, gapHalf = 36, goal = 'canos', biome = BIOMAS[0];
  let shield = hasShield, windT = 0, windUsed = false, help = false;
  let boss = null, bossGapSize = BOSS_GAP, hintText = '', hintT = 0;
  let windDir = 0, windTimer = 150, spawnCd = 70, biomeLevel = 1;
  let fails = Number(A.store.get('flappy:fails', 0)) || 0;
  let seen = A.store.get('flappy:seen', null);
  if (!seen || typeof seen !== 'object') seen = {};
  let bgGrad = null;
  const trail = new Array(9).fill(250); let trailAt = 0;

  const hint = (text, secs) => { hintText = text; hintT = secs || 2.2; };
  const firstHint = (key, text) => {
    if (seen[key]) return;
    seen[key] = true;
    A.store.set('flappy:seen', seen);
    hint(text, 2.8);
  };
  const biomeFor = level => BIOMAS.find(item => item.ate >= level) || BIOMAS[BIOMAS.length - 1];
  const paintSky = () => {
    const c1 = nightMode ? '#0b1020' : biome.ceu;
    const c2 = nightMode ? '#22305a' : biome.ceu2;
    bgGrad = g.createLinearGradient(0, 0, 0, CHAO);
    bgGrad.addColorStop(0, c1);
    bgGrad.addColorStop(1, c2);
  };
  const pipeGap = p => A.clamp(
    p.baseGap + Math.sin(t * p.speed + p.phase) * p.amp,
    52 + gapHalf, CHAO - 44 - gapHalf
  );

  const build = () => {
    help = !survival && fails >= 3;
    y = 250; v = 0; pipes = []; shots = []; t = 0; started = false; rot = 0; got = 0;
    shield = hasShield || help; windT = 0; windUsed = false; windDir = 0; windTimer = 150;
    boss = null; spawnCd = 70;
    const level = survival ? 1 : C.level;
    goal = survival ? 'survival' : level % BOSS_CADA === 0 ? 'chefe' : level % 5 === 0 ? 'ouro' : 'canos';
    need = survival ? Infinity
      : goal === 'chefe' ? 3 + Math.floor(level / 20)
      : goal === 'ouro' ? 2 + Math.floor(level / 10)
      : 3 + Math.floor((level - 1) / 5);
    sp = (2.5 + (survival ? 0 : level) * .035) * (turbo ? 1.35 : 1) * (help ? .9 : 1) * diff;
    gapHalf = (Math.max(58, 80 - (survival ? 0 : level) * .55) + (help ? 14 : 0) +
      (diff < 1 ? 8 : diff > 1 ? -4 : 0)) / 2;
    biomeLevel = survival ? 1 : level;
    biome = biomeFor(biomeLevel);
    paintSky();
    if (goal === 'chefe') {
      bossGapSize = Math.max(BOSS_GAP_MIN, BOSS_GAP - (level - 10) * 1.2);
      boss = { x: 430, gap: 270, hp: need, max: need, counted: false, shoot: 90, side: 1 };
    }
    if (survival) firstHint('survival', 'Sobrevivência: cada 5 canos acelera o voo.');
    else if (help) hint('Modo calmo: voo mais leve e escudo grátis.', 2.8);
    else if (goal === 'chefe') firstHint('chefe', 'Chefe! Atravesse o vão do Corvo Rei para feri-lo.');
    else if (goal === 'ouro') firstHint('ouro', 'Fase de penas douradas: colete todas ⭐.');
    else if (level >= CANO_MOVEL_MIN) firstHint('movel', 'Canos móveis: acompanhe o vaivém.');
    else if (level >= VENTO_MIN) firstHint('vento', 'Correntes de ar empurram o pássaro.');
    else if (level >= 3) firstHint('pena', 'Pena dourada: bônus de pontos.');
  };

  const flap = () => {
    if (K.dead) return;
    started = true;
    v = IMPULSO * (help ? .9 : 1);
    A.sfx('step');
  };
  const useWind = () => {
    if (!hasWind || windUsed || K.dead) return;
    windUsed = true; windT = 4; A.sfx('whoosh');
    K.burst(CANO_X, y, '#d9f7ff', 16, 3);
  };
  const advancePhase = subtitle => {
    fails = 0; A.store.set('flappy:fails', 0);
    C.advance(subtitle, build);
  };
  const die = message => {
    if (survival) return K.over('Sobrevivência encerrada');
    fails = Math.min(9, fails + 1);
    A.store.set('flappy:fails', fails);
    return K.over(message || 'Fase ' + C.level + '/40');
  };
  const completePhase = subtitle => {
    if (survival) return false;
    if (C.last) { C.finish('Campanha completa! 🏆'); return true; }
    advancePhase(subtitle); return true;
  };
  const spawnPipe = () => {
    const min = 70 + gapHalf, max = CHAO - 60 - gapHalf;
    const moving = survival ? got >= 10 : C.level >= CANO_MOVEL_MIN;
    pipes.push({
      x: 370, baseGap: A.rand(min, max), gap: 0,
      amp: moving ? A.rand(14, 30) : 0,
      speed: A.rf(.018, .034), phase: A.rf(0, 6.28),
      ok: 0, taken: false,
      feather: survival
        ? got >= 5 && Math.random() < .3
        : goal === 'ouro' || (C.level >= 3 && Math.random() < .22)
    });
  };
  const hurtBoss = () => {
    boss.hp--; got++;
    K.addScore(10 * mult);
    A.sfx('perfect'); K.shake(160);
    K.burst(boss.x + 35, boss.gap, '#ffd23f', 20, 4);
    if (boss.hp <= 0) {
      K.bump('chefes');
      K.confetti(70, true);
      if (completePhase('Corvo Rei derrotado!')) return true;
    } else hint('Chefe ferido! Faltam ' + boss.hp + '.', 1.8);
    return false;
  };

  build();
  K.on(K.cv, 'pointerdown', flap);
  K.onKey(c => { if (c === 'Space' || c === 'ArrowUp') flap(); });
  K.onKey(c => { if (c === 'KeyE') useWind(); });
  K.pad('a');
  if (hasWind) K.actionButton('🪶', useWind, 'Vento a Favor (E)');

  K.loop(dt => {
    const k = Math.min(2, dt * 60);
    if (windT > 0) windT = Math.max(0, windT - dt);
    if (hintT > 0) hintT = Math.max(0, hintT - dt);

    /* Bioma da sobrevivência avança a cada 8 canos, como recompensa visual. */
    const level = survival ? Math.min(40, 1 + Math.floor(got / 8) * 8) : C.level;
    if (level !== biomeLevel) {
      biomeLevel = level;
      biome = biomeFor(level);
      paintSky();
    }

    if (!started) {
      y = 250 + Math.sin(performance.now() / 200) * 8;
      rot = 0;
      trail[trailAt] = y; trailAt = (trailAt + 1) % trail.length;
    } else {
      /* Correntes de ar: rajadas alternadas com calmaria, visíveis no HUD. */
      const windActive = !boss && (survival ? got >= 20 : C.level >= VENTO_MIN);
      if (windActive) {
        windTimer -= k;
        if (windTimer <= 0) {
          windDir = windDir ? 0 : A.pick([-1, 1]);
          windTimer = windDir ? A.rand(120, 200) : A.rand(90, 160);
          if (windDir) firstHint('vento', 'Corrente de ar! Ajuste o voo.');
        }
        if (windDir && windT <= 0) v += windDir * .06 * k;
      } else windDir = 0;

      const gravity = windT > 0 ? .2 : GRAVIDADE * (help ? .9 : 1) * (diff > 1 ? 1.05 : 1);
      v += gravity * k;
      y += v * k;
      rot = A.clamp(v * .06, -.55, 1.1);
      t += k;
      trail[trailAt] = y; trailAt = (trailAt + 1) % trail.length;

      /* Canos: o chefe substitui os canos comuns nas fases 10/20/30/40. */
      if (!boss) {
        spawnCd -= k;
        if (spawnCd <= 0) {
          spawnPipe();
          spawnCd = Math.max(56, 92 - (survival ? Math.min(32, got * 2) : C.level));
        }
      }
      for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= sp * k;
        p.gap = pipeGap(p);
        if (p.x < -90) pipes.splice(i, 1);
      }

      /* Pena dourada: bônus de pontos e progresso nas fases de coleta. */
      for (const p of pipes) {
        if (p.taken || !p.feather) continue;
        if (Math.hypot(CANO_X - (p.x + CANO_W / 2), y - p.gap) < RAIO + 10) {
          p.taken = true;
          K.addScore(5 * mult); K.bump('penas');
          K.burst(p.x + CANO_W / 2, p.gap, '#ffd23f', 16, 3);
          A.sfx('perfect');
          if (goal === 'ouro') {
            got++;
            if (got >= need && completePhase('Penas douradas coletadas!')) return;
          }
        }
      }

      for (const p of pipes) {
        if (!p.ok && p.x + CANO_W < CANO_X) {
          p.ok = 1;
          K.addScore(1 * mult); K.bump('canos');
          K.burst(CANO_X, y, '#ffd23f', 8, 2);
          A.sfx('coin');
          if (goal === 'canos' || survival) got++;
          if (survival) {
            if (got % 5 === 0) sp = Math.min(5.2, sp + .05);
            if (got === 10) firstHint('movel', 'Canos móveis a partir daqui.');
            if (got === 20) firstHint('vento', 'Correntes de ar a partir daqui.');
          } else if (goal === 'canos' && got >= need) {
            if (completePhase('Vãos menores e mais velocidade')) return;
          }
        }
        if (p.x > CANO_X + RAIO || p.x + CANO_W < CANO_X - RAIO) continue;
        if (y - RAIO < p.gap - gapHalf || y + RAIO > p.gap + gapHalf) {
          if (shield) {
            shield = false; p.x = -999;
            K.burst(CANO_X, y, '#00e0b8', 20, 4);
            K.shake(140); A.sfx('hit');
            hint('Escudo de penas salvou você!', 1.4);
          } else return die();
        }
      }

      /* Chefe: gate móvel com projéteis de pena. Cada travessia vale 1 dano. */
      if (boss) {
        boss.x -= sp * .8 * k;
        boss.gap = A.clamp(270 + Math.sin(t * .018 + 1) * 70, 130, CHAO - 130);
        const top = boss.gap - bossGapSize / 2;
        const bottom = boss.gap + bossGapSize / 2;
        boss.shoot -= k;
        if (boss.shoot <= 0 && boss.x < 390 && boss.x > -20) {
          boss.shoot = Math.max(52, 92 - (C.level - 10) * 1.4);
          boss.side = -boss.side;
          shots.push({
            x: boss.x + 18,
            y: boss.side < 0 ? top - 12 : bottom + 12,
            vx: -3.4 * (turbo ? 1.2 : 1),
            vy: boss.side * .25
          });
          A.sfx('whoosh');
        }
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.x += s.vx * k; s.y += s.vy * k;
          if (s.x < -20) { shots.splice(i, 1); continue; }
          if (Math.hypot(s.x - CANO_X, s.y - y) < RAIO + 6) {
            shots.splice(i, 1);
            if (shield) {
              shield = false;
              K.burst(CANO_X, y, '#00e0b8', 18, 4);
              K.shake(140); A.sfx('hit');
            } else return die();
          }
        }
        if (boss.x + 70 > CANO_X - RAIO && boss.x < CANO_X + RAIO &&
          (y - RAIO < top || y + RAIO > bottom)) {
          if (shield) {
            shield = false; y = boss.gap; v = -4;
            K.burst(CANO_X, y, '#00e0b8', 20, 4);
            K.shake(160); A.sfx('hit');
          } else return die();
        }
        if (!boss.counted && boss.x + 70 < CANO_X) {
          boss.counted = true;
          if (hurtBoss()) return;
        }
        if (boss.x < -90) {
          boss.x = 430; boss.counted = false;
        }
      }

      if (y > CHAO - RAIO || y < -20) return die();
    }

    /* ------------------------------- DESENHO ------------------------------- */
    g.fillStyle = bgGrad; g.fillRect(0, 0, 360, CHAO);

    if (biome.sol) {
      g.globalAlpha = .25; K.C(292, 92, 42, '#fff2c2'); g.globalAlpha = 1;
      K.C(292, 92, 26, '#fff6d8');
    }
    if (biome.estrelas || nightMode) {
      g.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 26; i++) {
        const sx = (i * 97 + 13) % 360, sy = (i * 53 + 7) % 420;
        g.fillRect(sx, sy, i % 4 ? 2 : 3, i % 4 ? 2 : 3);
      }
    }
    if (biome.aurora) {
      const cores = ['#3ddc84', '#7c5cff', '#00e0b8'];
      for (let i = 0; i < 3; i++) {
        g.globalAlpha = .12;
        g.fillStyle = cores[i];
        g.beginPath();
        g.moveTo(0, 120 + i * 34);
        for (let x = 0; x <= 360; x += 30) {
          g.lineTo(x, 120 + i * 34 + Math.sin(x * .02 + t * .02 + i) * 18);
        }
        g.lineTo(360, 0); g.lineTo(0, 0); g.closePath(); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (biome.nuvem || cloudMode) {
      g.globalAlpha = cloudMode ? .85 : .55;
      for (const [cx, cy, r] of NUVENS) {
        const x = ((cx - t * .35) % 420 + 420) % 420 - 30;
        K.C(x, cy, r, '#fff');
        K.C(x + r * .9, cy + 4, r * .75, '#fff');
        K.C(x - r * .9, cy + 5, r * .65, '#fff');
      }
      g.globalAlpha = 1;
    }
    if (biome.chuva) {
      g.strokeStyle = 'rgba(210,230,255,.55)'; g.lineWidth = 1;
      for (let i = 0; i < 30; i++) {
        const x = (i * 47 + t * 6) % 380 - 10, yy = (i * 83 + t * 9) % 520;
        g.beginPath(); g.moveTo(x, yy); g.lineTo(x - 4, yy + 12); g.stroke();
      }
    }
    if (windDir) {
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const x = ((i * 41 - t * 4 * windDir) % 400 + 400) % 400 - 20;
        const yy = 70 + (i * 47) % 420;
        g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 18, yy - windDir * 8); g.stroke();
      }
    }

    R(0, CHAO, 360, 40, biome.chao);
    R(0, CHAO, 360, 6, biome.grama);
    for (let i = 0; i < 12; i++) {
      const x = ((i * 37 - t * sp * .6) % 380 + 380) % 380 - 10;
      R(x, CHAO + 14 + (i % 3) * 6, 12, 2, 'rgba(0,0,0,.18)');
    }

    const pipeColor = biome.chuva || nightMode ? '#3f6b3a' : '#73bf2e';
    const capColor = biome.chuva || nightMode ? '#2c4d29' : '#558c22';
    for (const p of pipes) {
      const gap = p.gap;
      R(p.x, 0, CANO_W, gap - gapHalf, pipeColor);
      R(p.x - 4, gap - gapHalf - 20, CANO_W + 8, 20, capColor);
      R(p.x, gap + gapHalf, CANO_W, CHAO - (gap + gapHalf), pipeColor);
      R(p.x - 4, gap + gapHalf, CANO_W + 8, 20, capColor);
      R(p.x + 8, 4, 6, gap - gapHalf - 28, 'rgba(255,255,255,.18)');
      if (p.feather && !p.taken) {
        const fx = p.x + CANO_W / 2, fy = gap;
        const pulse = 1 + Math.sin(t * .12) * .12;
        g.save(); g.translate(fx, fy); g.rotate(Math.sin(t * .05) * .3);
        g.fillStyle = '#ffd23f';
        g.beginPath(); g.ellipse(0, 0, 7 * pulse, 11 * pulse, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#b8860b'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(0, 10); g.lineTo(0, -10); g.stroke();
        g.restore();
      }
    }

    if (boss) {
      const top = boss.gap - bossGapSize / 2, bottom = boss.gap + bossGapSize / 2;
      const bx = boss.x, bw = 70;
      R(bx, 0, bw, top, '#2a1740');
      R(bx, bottom, bw, CHAO - bottom, '#2a1740');
      R(bx + 8, 0, 6, top - 8, 'rgba(255,255,255,.08)');
      R(bx + 8, bottom + 8, 6, CHAO - bottom - 8, 'rgba(255,255,255,.08)');
      g.fillStyle = '#4a2a6a';
      for (let i = 0; i < 5; i++) {
        const sx = bx + 6 + i * 14;
        g.beginPath(); g.moveTo(sx, top); g.lineTo(sx + 7, top - 14); g.lineTo(sx + 14, top); g.fill();
        g.beginPath(); g.moveTo(sx, bottom); g.lineTo(sx + 7, bottom + 14); g.lineTo(sx + 14, bottom); g.fill();
      }
      K.C(bx + 18, top - 24, 8, '#ffd23f');
      K.C(bx + 52, top - 24, 8, '#ffd23f');
      K.C(bx + 18, top - 24, 4, '#111');
      K.C(bx + 52, top - 24, 4, '#111');
      g.fillStyle = '#ff9f43';
      g.beginPath(); g.moveTo(bx + 35, top - 8); g.lineTo(bx + 26, top + 6); g.lineTo(bx + 44, top + 6); g.fill();
      T('👑', bx + 35, top - 52, 20, '#ffd23f');
      const w = 160, x = 180 - w / 2, yy = 40;
      R(x, yy, w, 8, 'rgba(0,0,0,.5)');
      R(x + 2, yy + 2, (w - 4) * Math.max(0, boss.hp / boss.max), 4, '#ff4d6d');
    }

    for (const s of shots) {
      g.save(); g.translate(s.x, s.y); g.rotate(t * .2);
      g.fillStyle = '#c9a2ff';
      g.beginPath(); g.ellipse(0, 0, 4, 9, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }

    if (skin === 'skin-fenix' && !A.reduceMotion) {
      for (let i = 0; i < trail.length; i++) {
        const ty = trail[(trailAt + i) % trail.length];
        g.globalAlpha = (i + 1) / trail.length * .22;
        K.C(CANO_X - i * 3, ty, 10 - i * .7, i % 2 ? '#ffd23f' : '#ff6b2c');
      }
      g.globalAlpha = 1;
    }

    const bird = skin === 'skin-fenix' ? '#ff6b2c' : skin === 'skin-robo' ? '#7fb3ff' : '#ffd23f';
    const eye = skin === 'skin-robo' ? '#00e0b8' : '#fff';
    const beak = skin === 'skin-robo' ? '#ffd23f' : '#ff7b3a';
    const wing = started ? A.clamp(v * .7, -6, 6) : Math.sin(t * .12) * 3;
    g.save(); g.translate(CANO_X, y); g.rotate(rot);
    g.fillStyle = skin === 'skin-robo' ? '#4c7dff' : '#e0a800';
    g.beginPath(); g.ellipse(-5, wing * .4, 10, 5, wing * .08, 0, Math.PI * 2); g.fill();
    K.C(0, 0, RAIO, bird);
    K.C(6, -4, 4, eye); K.C(7, -4, 2, '#111');
    g.fillStyle = beak;
    g.beginPath(); g.moveTo(12, 0); g.lineTo(24, 3); g.lineTo(12, 6); g.fill();
    if (skin === 'skin-robo') R(-10, -5, 8, 3, '#00e0b8');
    if (skin === 'skin-fenix') K.C(-2, -9, 4, '#ffd23f');
    g.restore();

    if (shield) {
      g.globalAlpha = .35;
      K.C(CANO_X, y, RAIO + 7, '#00e0b8');
      g.globalAlpha = 1;
    }

    /* HUD */
    const phaseText = survival ? 'SOBREVIVÊNCIA' : 'FASE ' + C.level + '/40';
    T(phaseText, 10, 20, 12, 'rgba(0,0,0,.35)', 'left');
    T(phaseText, 9, 19, 12, '#fff', 'left');
    const goalText = goal === 'chefe' ? '👑 ' + (boss ? boss.hp : 0) + '/' + need
      : goal === 'ouro' ? '⭐ ' + got + '/' + need
      : goal === 'survival' ? '∞ ' + got
      : '🚩 ' + got + '/' + need;
    T(goalText, 350, 20, 12, '#fff', 'right');
    T(String(K.score), 181, 83, 46, 'rgba(0,0,0,.3)');
    T(String(K.score), 180, 82, 46, '#fff');
    T(biome.nome, 350, 540, 9, 'rgba(255,255,255,.75)', 'right');
    if (windDir && windT <= 0) T(windDir < 0 ? '↑ corrente' : '↓ corrente', 10, 40, 10, '#d9f7ff', 'left');
    if (hasShield) T(shield ? '🛡️' : '·', 338, 540, 12, '#fff');
    if (hasWind) T(windUsed ? '🪶 usado' : 'E 🪶', 10, 540, 10, '#fff', 'left');
    if (help) T('modo calmo', 10, 458, 9, '#3ddc84', 'left');
    if (hintT > 0) {
      const alpha = Math.min(1, hintT * 2);
      g.globalAlpha = alpha * .82; R(30, 300, 300, 30, '#0b1020'); g.globalAlpha = alpha;
      T(hintText, 180, 315, 13, '#ffd23f');
      g.globalAlpha = 1;
    }
    if (!started) {
      T('Toque para voar', 180, 330, 22, '#fff');
      T('Espaço também funciona', 180, 356, 11, 'rgba(255,255,255,.75)');
    }
  });
});

// Invasores do Espaco: 40 fases com formações, aliens resistentes e mais tiros.
A.register('invaders', K => {
  K.canvas(480, 560); const { R, T } = K, C = A.campaign(K, 40);
  let x = 220, shots = [], bombs = [], al = [], dir = 1, speed = 0.5, lives = 3, cd = 0, tick = 0;
  const spawn = () => {
    al = [];
    const rows = 4 + (C.level % 3), cols = C.level > 25 ? 9 : 8, gap = cols == 9 ? 44 : 48, hp = C.level > 20 ? 2 : 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (C.level > 12 && (r + c + C.level) % 17 == 0) continue;
      al.push({ x: 30 + c * gap, y: 40 + r * 34, r: Math.min(r, 3), hp, maxHp: hp, pts: 10 + (3 - Math.min(r, 3)) * 5 });
    }
    dir = 1; speed = Math.min(2.8, .45 + C.level * .055); tick = 0;
  };
  spawn(); K.pad('lr a');
  K.on(K.cv, 'pointermove', e => { x = A.clamp(K.pos(e).x - 18, 0, 444); });
  K.on(K.cv, 'pointerdown', e => { if (!shots.length || shots[shots.length - 1].y < 400) shots.push({ x: x + 18, y: 510 }); });
  K.loop(() => {
    x = A.clamp(x + K.dir().x * 6, 0, 444); cd--;
    if (K.keys.Space && cd <= 0) { shots.push({ x: x + 18, y: 510 }); cd = 18; A.sfx('step'); }
    shots.forEach(s => s.y -= 9); shots = shots.filter(s => s.y > -10);
    bombs.forEach(b => b.y += 3.4 + C.level * .045); bombs = bombs.filter(b => b.y < 580);
    let edge = false; al.forEach(a => { a.x += dir * speed; if (a.x < 6 || a.x + 34 > 474) edge = true; });
    if (edge) { dir *= -1; al.forEach(a => a.y += 12 + Math.min(8, C.level * .2)); }
    tick++; if (al.length && tick % Math.max(16, 58 - C.level) == 0) { const a = A.pick(al); bombs.push({ x: a.x + 17, y: a.y + 20 }); }
    for (const s of shots) for (const a of al) if (!a.dead && s.x > a.x && s.x < a.x + 34 && s.y > a.y && s.y < a.y + 24) {
      s.y = -50; a.hp--;
      if (a.hp <= 0) {
        a.dead = 1; K.addScore(a.pts); K.burst(a.x + 17, a.y + 12, ['#ff4d8d', '#ff9f43', '#7c5cff', '#00e0b8'][a.r], 12, 3); A.sfx('pop');
      } else { K.addScore(3); K.burst(a.x + 17, a.y + 12, '#fff', 6, 2); A.sfx('step'); }
    }
    al = al.filter(a => !a.dead);
    for (const b of bombs) if (b.y > 505 && b.x > x && b.x < x + 36) { b.y = 999; lives--; A.sfx('hit'); K.shake(220); if (!lives) return K.over('Fase ' + C.level + '/40'); }
    if (al.some(a => a.y > 480)) return K.over('Invadiram na fase ' + C.level);
    if (!al.length) {
      if (C.last) return C.finish('Campanha completa! 🏆');
      C.advance('Mais naves e resistência', () => { lives = Math.min(5, lives + 1); spawn(); }); return;
    }
    R(0, 0, 480, 560, '#05060f');
    al.forEach(a => {
      const c = a.hp > 1 ? '#ffd23f' : ['#ff4d8d', '#ff9f43', '#7c5cff', '#00e0b8'][a.r];
      R(a.x, a.y + 4, 34, 16, c); R(a.x + 4, a.y, 6, 6, c); R(a.x + 24, a.y, 6, 6, c); R(a.x + 8, a.y + 9, 4, 4, '#000'); R(a.x + 22, a.y + 9, 4, 4, '#000');
    });
    R(x, 520, 36, 12, '#00e0b8'); R(x + 15, 510, 6, 10, '#00e0b8');
    shots.forEach(s => R(s.x - 1, s.y, 3, 12, '#fff')); bombs.forEach(b => R(b.x - 2, b.y, 4, 12, '#ff4d6d'));
    T('♥'.repeat(lives), 50, 22, 16, '#ff4d6d'); T('Fase ' + C.level + '/40', 430, 22, 14, '#9aa0c8');
  });
});

// Asteroides: 40 fases com mais rochas, fragmentos e velocidade crescente.
A.register('asteroids', K => {
  K.canvas(560, 560); const { g, T } = K, C = A.campaign(K, 40);
  let sh = { x: 280, y: 280, a: -Math.PI / 2, vx: 0, vy: 0, inv: 120 }, bl = [], rk = [], cd = 0, lives = 3;
  const mkRock = (x, y, s) => ({ x, y, s, a: 0, vx: A.rf(-1.4, 1.4) * (1 + C.level * .015), vy: A.rf(-1.4, 1.4) * (1 + C.level * .015), p: Array.from({ length: 9 }, (_, i) => [i / 9 * 6.283, A.rf(.75, 1.15)]) });
  const spawn = () => { for (let i = 0; i < 3 + Math.min(10, C.level); i++) { const e = A.rand(0, 1); rk.push(mkRock(e ? A.rand(0, 120) : A.rand(440, 560), A.rand(0, 560), 3)); } };
  spawn(); K.pad('arrows a');
  const wrap = o => { o.x = (o.x + 560) % 560; o.y = (o.y + 560) % 560; };
  K.loop(() => {
    const k = K.keys; if (k.ArrowLeft) sh.a -= .07; if (k.ArrowRight) sh.a += .07;
    if (k.ArrowUp) { sh.vx += Math.cos(sh.a) * .14; sh.vy += Math.sin(sh.a) * .14; }
    sh.vx *= .993; sh.vy *= .993; sh.x += sh.vx; sh.y += sh.vy; wrap(sh); sh.inv--; cd--;
    if (k.Space && cd <= 0) { bl.push({ x: sh.x, y: sh.y, vx: Math.cos(sh.a) * 8 + sh.vx, vy: Math.sin(sh.a) * 8 + sh.vy, l: 60 }); cd = 12; A.sfx('step'); }
    bl.forEach(b => { b.x += b.vx; b.y += b.vy; b.l--; wrap(b); }); bl = bl.filter(b => b.l > 0);
    rk.forEach(r => { r.x += r.vx; r.y += r.vy; r.a += .01; wrap(r); });
    const add = [];
    for (const b of bl) for (const r of rk) if (!r.dead && Math.hypot(b.x - r.x, b.y - r.y) < r.s * 14) {
      r.dead = 1; b.l = 0; K.addScore(r.s == 3 ? 20 : r.s == 2 ? 50 : 100); K.burst(r.x, r.y, r.s == 1 ? '#ffd23f' : '#cfe3ff', r.s * 6, 3); A.sfx('pop');
      if (r.s > 1) for (let i = 0; i < 2; i++) add.push(mkRock(r.x, r.y, r.s - 1));
    }
    rk = rk.filter(r => !r.dead).concat(add);
    if (sh.inv < 0) for (const r of rk) if (Math.hypot(sh.x - r.x, sh.y - r.y) < r.s * 13 + 8) { lives--; A.sfx('hit'); K.shake(260); K.burst(sh.x, sh.y, '#ff4d6d', 24, 5); sh = { x: 280, y: 280, a: -Math.PI / 2, vx: 0, vy: 0, inv: 120 }; if (!lives) return K.over('Fase ' + C.level + '/40'); break; }
    if (!rk.length) {
      if (C.last) return C.finish('Campanha completa! 🏆');
      C.advance('Mais rochas e fragmentos', () => { lives = 3; sh = { x: 280, y: 280, a: -Math.PI / 2, vx: 0, vy: 0, inv: 120 }; bl = []; spawn(); }); return;
    }
    g.fillStyle = '#05060f'; g.fillRect(0, 0, 560, 560); g.strokeStyle = '#cfe3ff'; g.lineWidth = 2;
    rk.forEach(r => { g.beginPath(); r.p.forEach(([a, m], i) => { const X = r.x + Math.cos(a + r.a) * r.s * 14 * m, Y = r.y + Math.sin(a + r.a) * r.s * 14 * m; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.stroke(); });
    if (sh.inv < 0 || Math.floor(sh.inv / 6) % 2) { g.save(); g.translate(sh.x, sh.y); g.rotate(sh.a); g.strokeStyle = '#00e0b8'; g.beginPath(); g.moveTo(14, 0); g.lineTo(-10, 9); g.lineTo(-5, 0); g.lineTo(-10, -9); g.closePath(); g.stroke(); if (k.ArrowUp) { g.strokeStyle = '#ff9f43'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-16, 0); g.stroke(); } g.restore(); }
    g.fillStyle = '#fff'; bl.forEach(b => g.fillRect(b.x - 1.5, b.y - 1.5, 3, 3));
    T('♥'.repeat(lives), 50, 22, 16, '#ff4d6d'); T('Fase ' + C.level + '/40', 500, 22, 13, '#9aa0c8');
  });
});

// Dino Corredor: campanha de 40 fases com biomas, cactos, aves, pedras,
// crateras, meteoros e o Rex Sombrio a cada 10 fases. Sobrevivência infinita.
A.register('dino', K => {
  K.canvas(640, 300); const { R, T, g } = K, C = A.campaign(K, 40);
  const survival = K.mode === 'survival';
  const diff = A.difficultyFactor(K.difficulty);
  const skin = K.shop.equipped('skin') || 'default';
  const modo = K.shop.equipped('modo');
  const cenario = K.shop.equipped('cenario');
  const hasShield = K.shop.owns('escudo-fossil');
  const hasDouble = K.shop.owns('salto-duplo');
  const hasMagnet = K.shop.owns('ima-fosseis');
  const turbo = modo === 'modo-turbo';
  const nightMode = modo === 'modo-noite';
  const sunset = cenario === 'cenario-por-do-sol';
  const mult = nightMode ? 2 : turbo ? 3 : 1;

  /* Balanceamento central (ver docs/ECONOMIA.md). */
  const W = 640, H = 300, GROUND = 232, PLAYER_X = 110;
  const GRAV = .8, JUMP = 14.2, JUMP2 = 11.5;
  const STAND_H = 46, DUCK_H = 24, PW = 34;
  const BOSS_CADA = 10;

  const BIOMAS = [
    { ate: 8,  nome: 'Deserto',    ceu: '#f7d9a0', ceu2: '#ffe9c4', chao: '#c9a15a', chao2: '#a87c3f', montanha: '#e0b878', hud: '#3a2a1a', sol: true },
    { ate: 16, nome: 'Cânion',     ceu: '#ffb37b', ceu2: '#ffd9b0', chao: '#b5653a', chao2: '#8a4728', montanha: '#d98a5a', hud: '#3a1a10', sol: true },
    { ate: 24, nome: 'Noite',      ceu: '#0b1020', ceu2: '#22305a', chao: '#2a2438', chao2: '#1a1628', montanha: '#2b3a67', hud: '#ffffff', estrelas: true },
    { ate: 32, nome: 'Tempestade', ceu: '#8a6a4a', ceu2: '#5a4630', chao: '#7a5a3a', chao2: '#5a3f28', montanha: '#8a6a4a', hud: '#ffffff', areia: true },
    { ate: 40, nome: 'Aurora',     ceu: '#1b0f38', ceu2: '#0b1020', chao: '#3a2a5a', chao2: '#241a3a', montanha: '#4a3a6a', hud: '#ffffff', aurora: true }
  ];

  let y = 0, v = 0, duck = false, onGround = true;
  let obs = [], fossils = [], shots = [], t = 0, sp = 6, dist = 0, total = 0, bonus = 0;
  let goal = 0, need = 0, got = 0, goalType = 'distancia';
  let shield = hasShield, help = false, boss = null, bossSeg = 0;
  let hintText = '', hintT = 0, spawnCd = 80, fossilCd = 150, lastBump = 0;
  let magnetT = 0, magnetUsed = false, jumps = 0;
  let biomeLevel = 1, biome = BIOMAS[0], bgGrad = null;
  let fails = Number(A.store.get('dino:fails', 0)) || 0;
  let seen = A.store.get('dino:seen', null);
  if (!seen || typeof seen !== 'object') seen = {};
  const trail = new Array(8).fill(0); let trailAt = 0;

  const hint = (text, secs) => { hintText = text; hintT = secs || 2.2; };
  const firstHint = (key, text) => {
    if (seen[key]) return;
    seen[key] = true;
    A.store.set('dino:seen', seen);
    hint(text, 2.8);
  };
  const biomeFor = level => BIOMAS.find(item => item.ate >= level) || BIOMAS[BIOMAS.length - 1];
  const paletteFor = level => {
    let base = biomeFor(level);
    if (sunset) base = Object.assign({}, base, {
      nome: 'Pôr do Sol', ceu: '#ff9f6b', ceu2: '#ffd0a1', chao: '#c98b6a',
      chao2: '#8a5a3a', montanha: '#d98a5a', hud: '#3a1a10', sol: true,
      estrelas: false, areia: false, aurora: false
    });
    if (nightMode) base = Object.assign({}, base, {
      nome: 'Noite', ceu: '#0b1020', ceu2: '#22305a', chao: '#2a2438',
      chao2: '#1a1628', montanha: '#2b3a67', hud: '#ffffff', sol: false,
      estrelas: true, areia: false, aurora: false
    });
    return base;
  };
  const paintSky = () => {
    bgGrad = g.createLinearGradient(0, 0, 0, GROUND);
    bgGrad.addColorStop(0, biome.ceu);
    bgGrad.addColorStop(1, biome.ceu2);
  };

  const build = () => {
    help = !survival && fails >= 3;
    y = 0; v = 0; duck = false; onGround = true;
    obs = []; fossils = []; shots = []; t = 0; dist = 0; got = 0; bonus = 0;
    spawnCd = 80; fossilCd = 150; lastBump = 0;
    magnetT = 0; magnetUsed = false; jumps = 0;
    shield = hasShield || help; boss = null; bossSeg = 0;
    const level = survival ? 1 : C.level;
    goalType = survival ? 'survival' : level % BOSS_CADA === 0 ? 'chefe'
      : level % 5 === 0 ? 'fosseis' : 'distancia';
    need = survival ? Infinity
      : goalType === 'chefe' ? 3 + Math.floor(level / 20)
      : goalType === 'fosseis' ? 2 + Math.floor(level / 10)
      : 0;
    goal = goalType === 'distancia' ? 2400 + level * 120 : 0;
    sp = (6 + (survival ? 0 : level - 1) * .075) * (turbo ? 1.35 : 1) * (help ? .9 : 1) * diff;
    biomeLevel = survival ? 1 : level;
    biome = paletteFor(biomeLevel);
    paintSky();
    if (goalType === 'chefe') {
      bossSeg = 800 + level * 20;
      boss = { hp: need, max: need, next: bossSeg, throwCd: 80, side: 1 };
    }
    firstHint('start', 'Toque ou Espaço para pular. ↓ agacha.');
    if (survival) firstHint('survival', 'Sobrevivência: a corrida acelera com o tempo.');
    else if (help) hint('Modo calmo: corrida mais lenta e escudo grátis.', 2.8);
    else if (goalType === 'chefe') firstHint('chefe', 'Rex Sombrio! Corra até ele recuar.');
    else if (goalType === 'fosseis') firstHint('fosseis', 'Fase de fósseis: colete todos 🦴.');
    else if (level >= 26) firstHint('meteoro', 'Meteoros caem: desvie deles.');
    else if (level >= 16) firstHint('cratera', 'Crateras: pule para não cair.');
    else if (level >= 11) firstHint('pedra', 'Pedras rolam na pista.');
    else if (level >= 6) firstHint('ave', 'Aves voam baixo: agache para passar.');
  };

  const jump = () => {
    if (K.dead) return;
    if (onGround) {
      v = JUMP; onGround = false; jumps = 1;
      A.sfx('step'); K.burst(PLAYER_X, GROUND - 8, '#e8d6a8', 6, 2);
    } else if (hasDouble && jumps < 2) {
      v = JUMP2; jumps = 2;
      A.sfx('boost'); K.burst(PLAYER_X, GROUND - y - 16, '#00e0b8', 12, 3);
    }
  };
  const useMagnet = () => {
    if (!hasMagnet || magnetUsed || K.dead) return;
    magnetUsed = true; magnetT = 5;
    A.sfx('whoosh'); K.burst(PLAYER_X, GROUND - y - 24, '#ffd23f', 16, 3);
  };
  const advancePhase = subtitle => {
    fails = 0; A.store.set('dino:fails', 0);
    C.advance(subtitle, build);
  };
  const die = message => {
    if (survival) return K.over('Sobrevivência encerrada');
    fails = Math.min(9, fails + 1);
    A.store.set('dino:fails', fails);
    return K.over(message || 'Bateu na fase ' + C.level + '/40!');
  };
  const completePhase = subtitle => {
    if (survival) return false;
    if (C.last) { C.finish('Campanha completa! 🏆'); return true; }
    advancePhase(subtitle); return true;
  };
  const hit = source => {
    if (shield) {
      shield = false;
      if (source && source.type === 'pit') { y = 0; v = 0; onGround = true; }
      if (source) source.x = -999;
      K.burst(PLAYER_X, GROUND - y - 20, '#00e0b8', 20, 4);
      K.shake(160); A.sfx('hit');
      hint('Escudo de fóssil salvou você!', 1.4);
      return false;
    }
    die(); return true;
  };

  const spawnObstacle = () => {
    const level = survival ? 1 : C.level;
    const pool = ['cactus'];
    if (survival ? total > 800 : level >= 6) pool.push('bird');
    if (survival ? total > 1600 : level >= 11) pool.push('boulder');
    if (survival ? total > 2400 : level >= 16) pool.push('pit');
    if (survival ? total > 3200 : level >= 26) pool.push('meteor');
    const type = A.pick(pool);
    if (type === 'bird') {
      obs.push({ x: W + 30, w: 38, h: 22, y: A.pick([34, 78]), type, seed: A.rand(0, 9) });
    } else if (type === 'boulder') {
      obs.push({ x: W + 30, w: A.rand(38, 54), h: A.rand(36, 48), y: 0, type, spin: A.rf(0, 6.28) });
    } else if (type === 'pit') {
      obs.push({ x: W + 30, w: A.rand(36, 64), h: 0, y: 0, type });
    } else if (type === 'meteor') {
      obs.push({ x: W + 30, w: 22, h: 22, my: -30, vy: A.rf(3.8, 5.6), type });
    } else {
      obs.push({ x: W + 30, w: A.rand(20, 36), h: A.rand(36, 58), y: 0, type, seed: A.rand(0, 9) });
    }
  };
  const spawnFossil = () => {
    fossils.push({ x: W + 20, y: GROUND - A.rand(70, 120), taken: false, bob: A.rf(0, 6.28) });
  };

  build();
  K.on(K.cv, 'pointerdown', jump);
  K.onKey(c => { if (c === 'Space' || c === 'ArrowUp') jump(); });
  K.onKey(c => { if (c === 'KeyE') useMagnet(); });
  K.pad('ud a');
  if (hasMagnet) K.actionButton('🧲', useMagnet, 'Ímã de Fósseis (E)');

  K.loop(dt => {
    const k = Math.min(2, dt * 60);
    if (hintT > 0) hintT = Math.max(0, hintT - dt);
    if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);

    /* Bioma da sobrevivência avança a cada 800 m, como recompensa visual. */
    const level = survival ? Math.min(40, 1 + Math.floor(total / 8000) * 8) : C.level;
    if (level !== biomeLevel) {
      biomeLevel = level;
      biome = paletteFor(level);
      paintSky();
    }

    duck = !!K.keys.ArrowDown && onGround;
    if (!onGround && K.keys.ArrowDown) v -= 1.4 * k;
    y += v * k; v -= GRAV * k;
    if (y <= 0) { y = 0; v = 0; onGround = true; jumps = 0; }
    else onGround = false;

    if (survival) sp = Math.min(12, sp + .0007 * k);
    dist += sp * k; total += sp * k; t += k;
    if (total - lastBump >= 1000) { K.bump('metros', 100); lastBump = total; }
    K.setScore(Math.floor(total / 10) + bonus);
    trail[trailAt] = y; trailAt = (trailAt + 1) % trail.length;

    /* Obstáculos e fósseis. O chefe substitui os obstáculos comuns. */
    if (!boss) {
      spawnCd -= k;
      if (spawnCd <= 0) {
        spawnObstacle();
        spawnCd = Math.max(38, A.rand(60, 100) * (6 / sp) * (help ? 1.35 : 1));
      }
      fossilCd -= k;
      if (fossilCd <= 0) {
        spawnFossil();
        fossilCd = goalType === 'fosseis' ? A.rand(70, 110) : A.rand(170, 260);
      }
    }

    for (let i = obs.length - 1; i >= 0; i--) {
      const o = obs[i];
      o.x -= sp * k;
      if (o.type === 'meteor') {
        o.my += o.vy * k;
        if (o.my > GROUND - 6) {
          K.burst(o.x + 11, GROUND - 6, '#ff9f43', 12, 3);
          o.x = -999;
        }
      }
      if (o.x < -90) obs.splice(i, 1);
    }
    for (let i = fossils.length - 1; i >= 0; i--) {
      const f = fossils[i];
      f.x -= sp * k;
      if (magnetT > 0 && f.x < PLAYER_X + 280) {
        f.x += (PLAYER_X - f.x) * .12 * k;
        f.y += (GROUND - y - 30 - f.y) * .12 * k;
      }
      if (f.x < -40) fossils.splice(i, 1);
    }

    const ph = duck && onGround ? DUCK_H : STAND_H;
    const me = { x: PLAYER_X - PW / 2, y: GROUND - y - ph, w: PW, h: ph };

    for (const f of fossils) {
      if (f.taken) continue;
      if (me.x < f.x + 14 && me.x + me.w > f.x - 14 &&
        me.y < f.y + 12 && me.y + me.h > f.y - 12) {
        f.taken = true;
        bonus += 25 * mult;
        K.setScore(Math.floor(total / 10) + bonus);
        K.bump('fosseis');
        A.sfx('perfect'); K.burst(f.x, f.y, '#ffd23f', 16, 3);
        if (goalType === 'fosseis') {
          got++;
          if (got >= need && completePhase('Fósseis coletados!')) return;
        }
      }
    }

    for (const o of obs) {
      if (o.x === -999) continue;
      if (o.type === 'pit') {
        if (onGround && PLAYER_X + PW / 2 > o.x && PLAYER_X - PW / 2 < o.x + o.w) {
          if (hit(o)) return;
        }
        continue;
      }
      const oy = o.type === 'meteor' ? o.my : GROUND - o.y - o.h;
      if (me.x < o.x + o.w && me.x + me.w > o.x && me.y < oy + o.h && me.y + me.h > oy) {
        if (hit(o)) return;
      }
    }

    /* Rex Sombrio: persegue atrás e arremessa brasas. Cada trecho vence 1 HP. */
    if (boss) {
      boss.throwCd -= k;
      if (boss.throwCd <= 0) {
        boss.side = -boss.side;
        shots.push({
          x: 40,
          y: GROUND - (boss.side < 0 ? 18 : 64),
          vx: sp + 2.4, r: 9
        });
        boss.throwCd = Math.max(46, 96 - (C.level - 10) * 1.3);
        A.sfx('whoosh');
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.x += s.vx * k;
        if (s.x > W + 30) { shots.splice(i, 1); continue; }
        if (Math.hypot(s.x - PLAYER_X, s.y - (GROUND - y - ph / 2)) < s.r + PW / 2) {
          shots.splice(i, 1);
          if (hit({ x: -999 })) return;
        }
      }
      if (dist >= boss.next) {
        boss.hp--; boss.next += bossSeg;
        bonus += 50 * mult;
        K.setScore(Math.floor(total / 10) + bonus);
        K.shake(220); A.sfx('crash');
        K.burst(PLAYER_X, GROUND - y - 30, '#b967ff', 24, 4);
        hint('Rex recuou! Faltam ' + boss.hp + '.', 1.8);
        if (boss.hp <= 0) {
          K.bump('chefes');
          K.confetti(70, true);
          if (completePhase('Rex Sombrio derrotado!')) return;
        }
      }
    }

    if (goalType === 'distancia' && dist >= goal) {
      if (completePhase('Corrida concluída!')) return;
    }

    /* ------------------------------- DESENHO ------------------------------- */
    const hud = biome.hud || '#fff';
    g.fillStyle = bgGrad; g.fillRect(0, 0, W, GROUND);

    if (biome.sol) {
      g.globalAlpha = .28; K.C(540, 70, 44, '#fff2c2'); g.globalAlpha = 1;
      K.C(540, 70, 27, '#fff6d8');
    }
    if (biome.estrelas) {
      g.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 28; i++) {
        g.fillRect((i * 97 + 11) % W, (i * 53 + 9) % 190, i % 4 ? 2 : 3, i % 4 ? 2 : 3);
      }
    }
    if (biome.aurora) {
      const cores = ['#3ddc84', '#7c5cff', '#00e0b8'];
      for (let i = 0; i < 3; i++) {
        g.globalAlpha = .13; g.fillStyle = cores[i];
        g.beginPath(); g.moveTo(0, 80 + i * 28);
        for (let x = 0; x <= W; x += 32) g.lineTo(x, 80 + i * 28 + Math.sin(x * .02 + t * .02 + i) * 16);
        g.lineTo(W, 0); g.lineTo(0, 0); g.closePath(); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (biome.areia) {
      g.strokeStyle = 'rgba(255,230,180,.45)'; g.lineWidth = 1;
      for (let i = 0; i < 34; i++) {
        const x = (i * 43 - t * 7) % (W + 40) - 20, yy = (i * 67 + t * 2) % GROUND;
        g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 14, yy - 2); g.stroke();
      }
    }

    /* Montanhas em parallax: duas camadas baratas, sem alocação por quadro. */
    for (let layer = 0; layer < 2; layer++) {
      const factor = layer ? .32 : .16, height = layer ? 108 : 74;
      g.globalAlpha = layer ? .35 : .55;
      g.fillStyle = biome.montanha;
      g.beginPath(); g.moveTo(0, GROUND);
      const offset = (total * factor) % 160;
      for (let x = -160; x <= W + 160; x += 80) {
        g.lineTo(x - offset, GROUND - height + (Math.abs((x / 80) % 2) ? 16 : 0));
      }
      g.lineTo(W, GROUND); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;

    /* Chão em segmentos para abrir as crateras. */
    const pits = obs.filter(o => o.type === 'pit' && o.x !== -999).sort((a, b) => a.x - b.x);
    const drawGround = (x, w) => {
      if (w <= 0) return;
      R(x, GROUND, w, H - GROUND, biome.chao);
      R(x, GROUND, w, 5, biome.chao2);
    };
    let gx = 0;
    for (const p of pits) {
      if (p.x > gx) drawGround(gx, p.x - gx);
      gx = Math.max(gx, p.x + p.w);
      R(p.x, GROUND, p.w, H - GROUND, '#2a1a10');
      g.fillStyle = '#8a6a4a';
      for (let sx = p.x + 4; sx < p.x + p.w - 4; sx += 14) {
        g.beginPath(); g.moveTo(sx, H - 6); g.lineTo(sx + 7, H - 26); g.lineTo(sx + 14, H - 6); g.fill();
      }
    }
    drawGround(gx, W - gx);
    for (let i = 0; i < 14; i++) {
      const x = ((i * 61 - total * .6) % (W + 80) + W + 80) % (W + 80) - 40;
      R(x, GROUND + 16 + (i % 3) * 10, 14, 2, 'rgba(0,0,0,.16)');
    }

    /* Fósseis dourados. */
    for (const f of fossils) {
      if (f.taken) continue;
      const fy = f.y + Math.sin(t * .08 + f.bob) * 4;
      g.save(); g.translate(f.x, fy); g.rotate(Math.sin(t * .05 + f.bob) * .2);
      g.fillStyle = '#ffd23f';
      R(-10, -3, 20, 6, '#ffd23f');
      K.C(-10, -4, 5, '#ffd23f'); K.C(-10, 4, 5, '#ffd23f');
      K.C(10, -4, 5, '#ffd23f'); K.C(10, 4, 5, '#ffd23f');
      g.restore();
    }

    /* Obstáculos. */
    for (const o of obs) {
      if (o.x === -999) continue;
      if (o.type === 'cactus') {
        const base = GROUND, top = base - o.h;
        R(o.x + o.w / 2 - 5, top, 10, o.h, '#2f8f4e');
        R(o.x + 2, top + 12, 8, 6, '#2f8f4e');
        R(o.x + o.w - 10, top + 20, 8, 6, '#2f8f4e');
        R(o.x + o.w / 2 - 2, top + 6, 4, 10, '#63d68c');
        if (o.seed % 2) R(o.x + o.w / 2 - 2, top + 26, 4, 8, '#63d68c');
      } else if (o.type === 'boulder') {
        const cx = o.x + o.w / 2, cy = GROUND - o.h / 2;
        K.C(cx, cy, o.h / 2, '#7a6a58');
        K.C(cx - 5, cy - 5, o.h / 3.4, '#9a8a76');
        g.strokeStyle = '#5a4a3a'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(cx - 6, cy - 4); g.lineTo(cx + 2, cy + 3); g.lineTo(cx - 2, cy + 9); g.stroke();
      } else if (o.type === 'bird') {
        const by = GROUND - o.y - o.h;
        const flap = Math.sin(t * .35 + o.seed) * 8;
        g.fillStyle = '#5a4a6a';
        R(o.x + 10, by + 8, 20, 7, '#5a4a6a');
        K.C(o.x + 12, by + 10, 5, '#5a4a6a');
        g.beginPath(); g.moveTo(o.x + 12, by + 10); g.lineTo(o.x + 2, by + 10 - flap); g.lineTo(o.x + 20, by + 4); g.fill();
        g.beginPath(); g.moveTo(o.x + 16, by + 10); g.lineTo(o.x + 30, by + 10 - flap); g.lineTo(o.x + 22, by + 4); g.fill();
        K.C(o.x + 12, by + 8, 2, '#ffd23f');
        g.fillStyle = '#ff9f43';
        g.beginPath(); g.moveTo(o.x + 7, by + 10); g.lineTo(o.x, by + 12); g.lineTo(o.x + 7, by + 14); g.fill();
      } else if (o.type === 'meteor') {
        const cx = o.x + o.w / 2, cy = o.my + o.h / 2;
        g.globalAlpha = .35; K.C(cx, cy - 18, 8, '#ff9f43'); g.globalAlpha = 1;
        K.C(cx, cy, o.w / 2, '#ff6b2c');
        K.C(cx - 2, cy - 3, o.w / 3.2, '#ffd23f');
        R(cx - 2, cy - 26, 4, 18, '#ff9f43');
        g.globalAlpha = .25; K.C(cx, GROUND - 2, 12, '#000'); g.globalAlpha = 1;
      }
    }

    /* Rex Sombrio atrás do jogador. */
    if (boss) {
      const bx = -70, by = GROUND;
      g.fillStyle = '#2a1740';
      g.beginPath(); g.moveTo(bx + 30, by - 60); g.lineTo(bx - 20, by - 30); g.lineTo(bx + 20, by - 24); g.fill();
      R(bx + 30, by - 96, 64, 58, '#2a1740');
      R(bx + 78, by - 126, 44, 44, '#3a2140');
      R(bx + 104, by - 116, 24, 14, '#3a2140');
      g.fillStyle = '#ff4d6d';
      K.C(bx + 96, by - 112, 4, '#ff4d6d');
      K.C(bx + 116, by - 112, 4, '#ff4d6d');
      g.fillStyle = '#e8d6a8';
      for (let i = 0; i < 5; i++) {
        g.beginPath(); g.moveTo(bx + 108 + i * 4, by - 102); g.lineTo(bx + 110 + i * 4, by - 94); g.lineTo(bx + 112 + i * 4, by - 102); g.fill();
      }
      g.fillStyle = '#4a2a6a';
      for (let i = 0; i < 5; i++) {
        g.beginPath(); g.moveTo(bx + 34 + i * 12, by - 96); g.lineTo(bx + 40 + i * 12, by - 112); g.lineTo(bx + 46 + i * 12, by - 96); g.fill();
      }
      R(bx + 38, by - 40, 16, 40, '#2a1740');
      R(bx + 72, by - 40, 16, 40, '#2a1740');
      R(bx + 32, by - 8, 26, 8, '#2a1740');
      R(bx + 70, by - 8, 26, 8, '#2a1740');
      const w = 170, x = W / 2 - w / 2, yy = 14;
      R(x, yy, w, 8, 'rgba(0,0,0,.45)');
      R(x + 2, yy + 2, (w - 4) * Math.max(0, boss.hp / boss.max), 4, '#ff4d6d');
      T('REX SOMBRIO', W / 2, yy + 20, 9, hud);
    }

    /* Brasas do chefe. */
    for (const s of shots) {
      g.globalAlpha = .3; K.C(s.x - 8, s.y, s.r, '#ff6b2c'); g.globalAlpha = 1;
      K.C(s.x, s.y, s.r, '#ff6b2c');
      K.C(s.x + 2, s.y - 2, s.r * .5, '#ffd23f');
    }

    /* Dino do jogador. */
    const body = skin === 'skin-neon' ? '#00e0b8' : skin === 'skin-ouro' ? '#ffd23f' : '#3ddc84';
    const belly = skin === 'skin-neon' ? '#c9fff4' : skin === 'skin-ouro' ? '#fff3b0' : '#b8ffcf';
    const spike = skin === 'skin-neon' ? '#7c5cff' : skin === 'skin-ouro' ? '#b8860b' : '#ff9f43';
    const base = GROUND - y;
    const hh = duck && onGround ? DUCK_H : STAND_H;
    const top = base - hh;
    if (skin === 'skin-neon' && !A.reduceMotion) {
      for (let i = 0; i < trail.length; i++) {
        const ty = trail[(trailAt + i) % trail.length];
        g.globalAlpha = (i + 1) / trail.length * .2;
        R(PLAYER_X - 16 - i * 4, GROUND - ty - 18, 28, 16, '#00e0b8');
      }
      g.globalAlpha = 1;
    }
    if (duck && onGround) {
      g.fillStyle = body;
      g.beginPath(); g.roundRect(PLAYER_X - 18, top + 4, 38, hh - 4, 8); g.fill();
      R(PLAYER_X + 12, top + 2, 20, 16, body);
      K.C(PLAYER_X + 26, top + 8, 2.5, '#fff'); K.C(PLAYER_X + 27, top + 8, 1.2, '#111');
      R(PLAYER_X - 12, base - 6, 8, 6, body); R(PLAYER_X + 6, base - 6, 8, 6, body);
      g.fillStyle = spike;
      for (let i = 0; i < 3; i++) {
        g.beginPath(); g.moveTo(PLAYER_X - 12 + i * 9, top + 4); g.lineTo(PLAYER_X - 8 + i * 9, top - 4); g.lineTo(PLAYER_X - 4 + i * 9, top + 4); g.fill();
      }
    } else {
      g.fillStyle = body;
      g.beginPath(); g.moveTo(PLAYER_X - 16, top + 22); g.lineTo(PLAYER_X - 34, top + 12); g.lineTo(PLAYER_X - 16, top + 32); g.fill();
      g.beginPath(); g.roundRect(PLAYER_X - 16, top + 8, 32, hh - 14, 8); g.fill();
      R(PLAYER_X + 6, top, 22, 18, body);
      R(PLAYER_X + 18, top + 12, 10, 6, belly);
      K.C(PLAYER_X + 22, top + 6, 2.5, '#fff'); K.C(PLAYER_X + 23, top + 6, 1.2, '#111');
      g.fillStyle = spike;
      for (let i = 0; i < 4; i++) {
        g.beginPath(); g.moveTo(PLAYER_X - 12 + i * 8, top + 8); g.lineTo(PLAYER_X - 8 + i * 8, top - 2); g.lineTo(PLAYER_X - 4 + i * 8, top + 8); g.fill();
      }
      R(PLAYER_X - 10, base - 8, 7, 8, body); R(PLAYER_X + 4, base - 8, 7, 8, body);
      if (y > 8) { R(PLAYER_X - 10, base - 16, 7, 10, body); R(PLAYER_X + 4, base - 16, 7, 10, body); }
    }

    /* HUD */
    const phaseText = survival ? 'SOBREVIVÊNCIA' : 'FASE ' + C.level + '/40';
    T(phaseText, 10, 18, 12, hud, 'left');
    const goalText = goalType === 'chefe' ? '👑 ' + (boss ? boss.hp : 0) + '/' + need
      : goalType === 'fosseis' ? '🦴 ' + got + '/' + need
      : goalType === 'survival' ? '∞ ' + Math.floor(total / 10) + ' m'
      : '🏁 ' + Math.floor(dist / 10) + '/' + Math.floor(goal / 10) + ' m';
    T(goalText, 10, 38, 11, hud, 'left');
    T(String(K.score).padStart(5, '0'), W - 12, 22, 22, hud, 'right');
    T(biome.nome, W - 12, H - 10, 9, hud, 'right');
    if (shield) T('🛡️', 12, H - 10, 12, hud, 'left');
    if (hasDouble) T(jumps < 2 ? '2× ⤒' : '⤒', 42, H - 10, 9, hud, 'left');
    if (hasMagnet) T(magnetUsed ? '🧲 usado' : 'E 🧲', 74, H - 10, 9, hud, 'left');
    if (help) T('modo calmo', W / 2, H - 10, 9, '#3ddc84');
    if (hintT > 0) {
      const alpha = Math.min(1, hintT * 2);
      g.globalAlpha = alpha * .8; R(W / 2 - 170, 100, 340, 28, '#0b1020'); g.globalAlpha = alpha;
      T(hintText, W / 2, 114, 13, '#ffd23f');
      g.globalAlpha = 1;
    }

    /* Barra de progresso da fase. */
    let progress = 0;
    if (goalType === 'distancia') progress = Math.min(1, dist / goal);
    else if (goalType === 'fosseis') progress = Math.min(1, got / need);
    else if (goalType === 'chefe') progress = Math.min(1, (dist % bossSeg) / bossSeg);
    if (progress > 0) R(0, H - 5, W * progress, 3, '#3ddc84');
  });
});
})();
