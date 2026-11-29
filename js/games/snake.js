/* =============================================================================
   ARCADIA — COBRINHA
   -----------------------------------------------------------------------------
   Campanha de 40 fases com biomas, pedras, caçador, portais,
   maçã podre, maçãs douradas e chefes a cada 10 fases.

   Usa o kit K (js/player.js): K.canvas cria o palco, K.loop roda o game loop,
   K.keys/K.pad leem a entrada, K.shop/K.bump ligam a loja e as métricas.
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
})();
