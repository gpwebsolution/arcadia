/* =============================================================================
   ARCADIA — DINO CORREDOR
   -----------------------------------------------------------------------------
   Campanha de 40 fases com biomas, cactos, aves, pedras, crateras,
   meteoros e o Rex Sombrio a cada 10 fases. Sobrevivência infinita.

   Usa o kit K (js/player.js): K.canvas cria o palco, K.loop roda o game loop,
   K.keys/K.pad leem a entrada, K.shop/K.bump ligam a loja e as métricas.
   ============================================================================= */
(function () {
const A = Arcadia;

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
