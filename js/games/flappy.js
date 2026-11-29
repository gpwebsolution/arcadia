/* =============================================================================
   ARCADIA — PÁSSARO SALTITANTE
   -----------------------------------------------------------------------------
   Campanha de 40 fases com biomas, correntes de ar, canos móveis,
   penas douradas e o Corvo Rei a cada 10 fases. Sobrevivência infinita.

   Usa o kit K (js/player.js): K.canvas cria o palco, K.loop roda o game loop,
   K.keys/K.pad leem a entrada, K.shop/K.bump ligam a loja e as métricas.
   ============================================================================= */
(function () {
const A = Arcadia;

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
})();
