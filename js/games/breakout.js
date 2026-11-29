/* =============================================================================
   ARCADIA — QUEBRA-TIJOLOS
   -----------------------------------------------------------------------------
   Campanha de 40 fases com tijolos resistentes, explosivos, indestrutíveis,
   móveis e regenerativos, itens que caem, chefes a cada 10 fases e modo
   Sobrevivência. Loja própria lida no manifesto (js/manifest.js).

   Usa o kit K (js/player.js): K.canvas, K.loop, K.dir, K.pad, K.shop, K.bump.
   ============================================================================= */
(function () {
const A = Arcadia;

A.register('breakout', K => {
  K.canvas(480, 560);
  const { R, T, g } = K;
  const C = A.campaign(K, 40);
  const survival = K.mode === 'survival';
  const diff = A.difficultyFactor(K.difficulty);
  const skin = K.shop.equipped('skin') || 'default';
  const modo = K.shop.equipped('modo');
  const cenario = K.shop.equipped('cenario');
  const hasNet = K.shop.owns('rede-seguranca');
  const hasLaser = K.shop.owns('laser-inicial');
  const chaos = modo === 'modo-caos';

  /* Balanceamento central. */
  const W = 480, H = 560;
  const PADDLE_Y = 530, PADDLE_H = 12, BASE_PW = 80;
  const BRICK_W = 54, BRICK_H = 20, COLS = 8;
  const BALL_R = 6, BASE_SPEED = 5.2, MAX_BALLS = 8;
  const BOSS_EVERY = 10;

  const SKINS = {
    default: { ball: '#ffffff', paddle: '#00e0b8', trail: 'rgba(255,255,255,' },
    'skin-neon': { ball: '#00e0b8', paddle: '#7c5cff', trail: 'rgba(0,224,184,' },
    'skin-ouro': { ball: '#ffd23f', paddle: '#b8860b', trail: 'rgba(255,210,63,' }
  };
  const CENARIOS = {
    default: { bg: '#0b1020', bg2: '#070a16', grid: '#141a28', text: '#9aa0c8', hue: 200 },
    'cenario-aurora': { bg: '#071a1f', bg2: '#04100f', grid: '#0d2a2e', text: '#9fe8d8', hue: 160 },
    'cenario-neon': { bg: '#14071f', bg2: '#0a0414', grid: '#24103a', text: '#d3a6ff', hue: 285 }
  };
  const look = SKINS[skin] || SKINS.default;
  const scene = CENARIOS[cenario] || CENARIOS.default;

  const DROP_TYPES = [
    { id: 'multiball', icon: '◉', color: '#7c5cff', label: 'Multibola!' },
    { id: 'wide', icon: '↔', color: '#00e0b8', label: 'Raquete larga!' },
    { id: 'narrow', icon: '↕', color: '#ff4d6d', label: 'Raquete estreita...' },
    { id: 'laser', icon: '✦', color: '#ffd23f', label: 'Laser ativo!' },
    { id: 'fire', icon: '🔥', color: '#ff9f43', label: 'Bola de fogo!' },
    { id: 'slow', icon: '⏱', color: '#4c7dff', label: 'Câmera lenta!' },
    { id: 'life', icon: '♥', color: '#ff4d6d', label: 'Vida extra!' }
  ];

  let px = 200, pw = BASE_PW, lives = 3;
  let bricks = [], balls = [], drops = [], shots = [], bullets = [];
  let boss = null, wave = 1, phaseClearing = false;
  let t = 0, slowT = 0, laserT = 0, laserCd = 0, wideT = 0, narrowT = 0, fireT = 0;
  let safety = hasNet, safetyUsed = false, hurtCd = 0;
  let hintText = '', hintT = 0, fails = Number(A.store.get('breakout:fails', 0)) || 0;
  let help = false, seen = A.store.get('breakout:seen', null);
  if (!seen || typeof seen !== 'object') seen = {};

  const hint = (text, secs) => { hintText = text; hintT = secs || 2.6; };
  const firstHint = (key, text) => {
    if (seen[key]) return;
    seen[key] = true;
    A.store.set('breakout:seen', seen);
    hint(text, 3);
  };
  const levelNow = () => survival ? wave : C.level;
  const scoreMult = () => chaos ? 1.5 : 1;
  const ballSpeed = () => {
    const base = (BASE_SPEED + (levelNow() - 1) * 0.07) * diff;
    return A.clamp(base * (chaos ? 1.2 : 1) * (help ? 0.88 : 1), 4, 9);
  };
  const paddleWidth = () => wideT > 0 ? 120 : narrowT > 0 ? 54 : BASE_PW;

  /* -------------------------------------------------------------------------
     MONTAGEM DE FASES
     ------------------------------------------------------------------------- */
  const brickColor = brick => {
    if (brick.type === 'indestructible') return '#5a6178';
    if (brick.type === 'explosive') return '#ff9f43';
    if (brick.type === 'regen') return '#3ddc84';
    if (brick.hp >= 3) return '#b06cff';
    if (brick.hp === 2) return '#4c7dff';
    return 'hsl(' + (scene.hue + brick.row * 24) + ',78%,60%)';
  };

  function addBrick(row, col, level, kind) {
    const x = 10 + col * 58;
    const y = 54 + row * 26;
    let type = 'normal', hp = 1, maxHp = 1;
    if (kind === 'tough') { type = 'tough'; hp = maxHp = 2; }
    else if (kind === 'armor') { type = 'armor'; hp = maxHp = 3; }
    else if (kind === 'explosive') { type = 'explosive'; }
    else if (kind === 'indestructible') { type = 'indestructible'; hp = maxHp = Infinity; }
    else if (kind === 'regen') { type = 'regen'; hp = maxHp = 2; }
    const movingRow = level >= 15 && row % 3 === 1;
    bricks.push({
      x, y, row, col, alive: true, type, hp, maxHp,
      core: false, exploding: false, regenT: 5,
      baseX: x, amp: movingRow ? 18 : 0, phase: row * 1.3 + col * 0.4
    });
  }

  function buildBricks(level) {
    const rows = Math.min(8, 4 + Math.floor((level - 1) / 8));
    let index = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < COLS; col++) {
        if (level > 8 && (row * 2 + col * 3 + level) % 13 === 0) { index++; continue; }
        let kind = 'normal';
        if (level >= 6 && index % 7 === 3) kind = 'tough';
        if (level >= 11 && index % 9 === 5) kind = 'explosive';
        if (level >= 16 && index % 11 === 7) kind = 'armor';
        if (level >= 21 && index % 13 === 9) kind = 'indestructible';
        if (level >= 25 && index % 17 === 11) kind = 'regen';
        addBrick(row, col, level, kind);
        index++;
      }
    }
    const destructible = bricks.filter(brick => brick.type !== 'indestructible');
    if (!destructible.length) addBrick(1, 3, level, 'normal');
    /* Núcleo: fase múltipla de 5 sempre tem; nas outras, chance pequena. */
    const cores = bricks.filter(brick => brick.type !== 'indestructible');
    if (cores.length && (level % 5 === 0 || Math.random() < 0.25)) {
      cores[Math.floor(cores.length / 2)].core = true;
    }
  }

  function buildBoss(level) {
    const tier = Math.max(1, Math.floor(level / BOSS_EVERY));
    boss = {
      x: W / 2 - 90, y: 62, w: 180, h: 88, dir: 1,
      hp: 6 + tier * 3, max: 6 + tier * 3, tier,
      coreT: 0, coreOpen: false, shootT: 1.1, flash: 0
    };
  }

  function spawnBall() {
    balls = [{ x: px + pw / 2, y: PADDLE_Y - BALL_R - 2, vx: 0, vy: 0, stuck: true }];
  }

  function build() {
    const level = levelNow();
    help = !survival && fails >= 3;
    bricks = []; balls = []; drops = []; shots = []; bullets = [];
    boss = null; phaseClearing = false;
    lives = 3; safety = hasNet; safetyUsed = false; hurtCd = 0;
    px = W / 2 - BASE_PW / 2; pw = BASE_PW;
    slowT = 0; laserT = hasLaser ? 6 : 0; laserCd = 0; wideT = 0; narrowT = 0; fireT = 0;
    if (level % BOSS_EVERY === 0 && !survival) buildBoss(level);
    else if (survival && wave % BOSS_EVERY === 0) buildBoss(level);
    else buildBricks(level);
    spawnBall();
    if (help) hint('Modo calmo: bola mais lenta e rede grátis.', 3);
    else if (boss) firstHint('boss', 'Chefe! Acerte o núcleo quando ele abrir.');
    else if (level >= 25) firstHint('regen', 'Tijolos verdes se regeneram.');
    else if (level >= 21) firstHint('indestructible', 'Tijolos cinza são indestrutíveis.');
    else if (level >= 16) firstHint('armor', 'Tijolos roxos aguentam três acertos.');
    else if (level >= 15) firstHint('moving', 'Alguns tijolos se movem.');
    else if (level >= 11) firstHint('explosive', 'Tijolos laranja explodem ao quebrar.');
    else if (level >= 6) firstHint('tough', 'Tijolos azuis precisam de dois acertos.');
    else if (level >= 5) firstHint('core', 'Tijolo com núcleo solta um item.');
    else firstHint('start', 'Mova a raquete e lance a bola.');
  }

  function resetBall() {
    balls = [{ x: px + pw / 2, y: PADDLE_Y - BALL_R - 2, vx: 0, vy: 0, stuck: true }];
    drops = []; bullets = [];
  }

  function launch() {
    if (K.dead) return;
    let launched = false;
    balls.forEach(ball => {
      if (!ball.stuck) return;
      const angle = A.rf(-0.7, 0.7);
      const speed = ballSpeed();
      ball.stuck = false;
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.abs(Math.cos(angle) * speed);
      launched = true;
    });
    if (launched) {
      A.sfx('pop');
      if (chaos) spawnExtraBalls(3 - balls.length);
    }
  }

  function spawnExtraBalls(amount) {
    const source = balls.find(ball => !ball.stuck) || { x: px + pw / 2, y: PADDLE_Y - 30 };
    for (let i = 0; i < amount && balls.length < MAX_BALLS; i++) {
      const angle = A.rf(-1.1, 1.1);
      const speed = ballSpeed();
      balls.push({
        x: source.x, y: source.y, stuck: false,
        vx: Math.sin(angle) * speed, vy: -Math.abs(Math.cos(angle) * speed)
      });
    }
  }

  function dropItem(x, y) {
    const type = A.pick(DROP_TYPES);
    drops.push({ x, y, vy: 2.2, type, spin: Math.random() * 6 });
  }

  function applyDrop(drop) {
    K.bump('itens', 1);
    A.sfx('coin');
    hint(drop.type.label, 1.8);
    if (drop.type.id === 'multiball') spawnExtraBalls(2);
    else if (drop.type.id === 'wide') { wideT = 10; narrowT = 0; }
    else if (drop.type.id === 'narrow') { narrowT = 8; wideT = 0; K.addScore(30); }
    else if (drop.type.id === 'laser') { laserT = 8; }
    else if (drop.type.id === 'fire') { fireT = 8; }
    else if (drop.type.id === 'slow') { slowT = 6; }
    else if (drop.type.id === 'life') { lives = Math.min(5, lives + 1); }
  }

  /* -------------------------------------------------------------------------
     DANO E COLISÕES
     ------------------------------------------------------------------------- */
  function explode(source) {
    if (source.exploding) return;
    source.exploding = true;
    for (const other of bricks) {
      if (other === source || !other.alive || other.type === 'indestructible') continue;
      const dx = (other.x + BRICK_W / 2) - (source.x + BRICK_W / 2);
      const dy = (other.y + BRICK_H / 2) - (source.y + BRICK_H / 2);
      if (Math.hypot(dx, dy) < 90) damageBrick(other, 2);
    }
    K.burst(source.x + BRICK_W / 2, source.y + BRICK_H / 2, '#ff9f43', 20, 4);
    A.sfx('crash');
  }

  function damageBrick(brick, amount) {
    if (!brick.alive) return;
    if (brick.type === 'indestructible') {
      A.sfx('hit');
      K.burst(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, '#9aa0c8', 5, 2);
      return;
    }
    brick.hp -= amount;
    if (brick.hp > 0) {
      A.sfx('step');
      K.burst(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, '#ffffff', 5, 2);
      return;
    }
    brick.alive = false;
    K.addScore(Math.round((10 + levelNow()) * scoreMult()));
    K.bump('tijolos', 1);
    A.sfx('pop');
    K.burst(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, brickColor(brick), 12, 3);
    if (brick.core) dropItem(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2);
    else if (levelNow() >= 5 && Math.random() < 0.05) {
      dropItem(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2);
    }
    if (brick.type === 'explosive') explode(brick);
  }

  function hitBrick(ball, brick) {
    if (!brick.alive) return false;
    if (ball.x + BALL_R < brick.x || ball.x - BALL_R > brick.x + BRICK_W) return false;
    if (ball.y + BALL_R < brick.y || ball.y - BALL_R > brick.y + BRICK_H) return false;

    const overlapX = Math.min(ball.x + BALL_R - brick.x, brick.x + BRICK_W - (ball.x - BALL_R));
    const overlapY = Math.min(ball.y + BALL_R - brick.y, brick.y + BRICK_H - (ball.y - BALL_R));

    damageBrick(brick, 1);
    /* Bola de fogo atravessa e não ricocheteia em tijolos destrutíveis. */
    if (fireT <= 0 || brick.type === 'indestructible') {
      if (overlapX < overlapY) ball.vx *= -1;
      else ball.vy *= -1;
    }
    return true;
  }

  function bossCore() {
    if (!boss) return null;
    return { x: boss.x + boss.w / 2 - 24, y: boss.y + 28, w: 48, h: 34 };
  }

  function damageBoss(amount) {
    if (!boss || !boss.coreOpen) return false;
    boss.hp -= amount;
    boss.flash = 0.18;
    A.sfx('hit');
    K.burst(boss.x + boss.w / 2, boss.y + 45, '#ff4d6d', 12, 3);
    if (boss.hp <= 0) {
      K.bump('chefes', 1);
      K.addScore(200 + boss.tier * 60);
      K.burst(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ffd23f', 30, 5);
      A.sfx('win');
      boss = null;
      clearPhase('Chefe derrotado!');
    }
    return true;
  }

  function hitBoss(ball) {
    if (!boss) return false;
    const core = bossCore();
    if (ball.x + BALL_R < boss.x || ball.x - BALL_R > boss.x + boss.w) return false;
    if (ball.y + BALL_R < boss.y || ball.y - BALL_R > boss.y + boss.h) return false;

    const onCore = boss.coreOpen &&
      ball.x > core.x - BALL_R && ball.x < core.x + core.w + BALL_R &&
      ball.y > core.y - BALL_R && ball.y < core.y + core.h + BALL_R;

    if (onCore) damageBoss(1);
    else A.sfx('step');
    ball.vy *= -1;
    return true;
  }

  /* -------------------------------------------------------------------------
     ATUALIZAÇÃO
     ------------------------------------------------------------------------- */
  function updateBricks(dt) {
    for (const brick of bricks) {
      if (brick.amp) brick.x = brick.baseX + Math.sin(t * 1.4 + brick.phase) * brick.amp;
      if (brick.type === 'regen' && brick.alive && brick.hp < brick.maxHp) {
        brick.regenT -= dt;
        if (brick.regenT <= 0) {
          brick.hp = Math.min(brick.maxHp, brick.hp + 1);
          brick.regenT = 5;
          K.burst(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, '#3ddc84', 6, 2);
        }
      }
    }
  }

  function updateBoss(dt) {
    if (!boss) return;
    const speed = 26 + boss.tier * 8;
    boss.x += boss.dir * speed * dt;
    if (boss.x < 12) { boss.x = 12; boss.dir = 1; }
    if (boss.x + boss.w > W - 12) { boss.x = W - 12 - boss.w; boss.dir = -1; }
    boss.coreT += dt;
    boss.coreOpen = (boss.coreT % 3.6) > 1.5;
    boss.flash = Math.max(0, boss.flash - dt);
    boss.shootT -= dt;
    if (boss.shootT <= 0) {
      boss.shootT = Math.max(0.65, 1.35 - boss.tier * 0.12);
      const originX = boss.x + boss.w / 2;
      bullets.push({
        x: originX, y: boss.y + boss.h,
        vx: A.clamp((px + pw / 2 - originX) / 90, -1.4, 1.4),
        vy: 3.1 + boss.tier * 0.25
      });
      A.sfx('step');
    }
  }

  function updateBalls(step) {
    for (let i = balls.length - 1; i >= 0; i--) {
      const ball = balls[i];
      if (ball.stuck) {
        ball.x = px + pw / 2;
        ball.y = PADDLE_Y - BALL_R - 2;
        continue;
      }
      const factor = slowT > 0 ? 0.55 : 1;
      const vx = ball.vx * factor;
      const vy = ball.vy * factor;
      const substeps = Math.max(1, Math.ceil(Math.hypot(vx, vy) * step / 7));
      let fell = false;

      for (let sub = 0; sub < substeps; sub++) {
        ball.x += vx * step / substeps;
        ball.y += vy * step / substeps;

        if (ball.x < BALL_R) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); }
        if (ball.x > W - BALL_R) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); }
        if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); }

        if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y &&
            ball.y + BALL_R <= PADDLE_Y + PADDLE_H + 6 &&
            ball.x > px - 4 && ball.x < px + pw + 4) {
          ball.y = PADDLE_Y - BALL_R;
          const offset = (ball.x - (px + pw / 2)) / (pw / 2);
          const speed = Math.min(9.5, Math.hypot(ball.vx, ball.vy) * 1.01);
          const angle = offset * 1.05;
          ball.vx = Math.sin(angle) * speed;
          ball.vy = -Math.abs(Math.cos(angle) * speed);
          A.sfx('step');
        }

        for (const brick of bricks) {
          if (hitBrick(ball, brick)) break;
        }
        if (boss) hitBoss(ball);

        if (ball.y > H + BALL_R) { fell = true; break; }
      }

      if (fell) {
        balls.splice(i, 1);
        A.sfx('lose');
      }
    }

    if (!balls.length) loseLife();
  }

  function updateDrops(step) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const drop = drops[i];
      drop.y += drop.vy * step;
      if (drop.y > H + 10) { drops.splice(i, 1); continue; }
      if (drop.y + 9 >= PADDLE_Y && drop.y - 9 <= PADDLE_Y + PADDLE_H &&
          drop.x > px - 8 && drop.x < px + pw + 8) {
        applyDrop(drop);
        drops.splice(i, 1);
      }
    }
  }

  function updateShots(step) {
    laserCd -= step / 60;
    if (laserT > 0) {
      laserT -= step / 60;
      if (laserCd <= 0) {
        laserCd = 0.38;
        shots.push({ x: px + 10, y: PADDLE_Y - 4, vy: -8 });
        shots.push({ x: px + pw - 10, y: PADDLE_Y - 4, vy: -8 });
        A.sfx('tick');
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const shot = shots[i];
      shot.y += shot.vy * step;
      if (shot.y < -10) { shots.splice(i, 1); continue; }

      let used = false;
      for (const brick of bricks) {
        if (!brick.alive) continue;
        if (shot.x > brick.x && shot.x < brick.x + BRICK_W &&
            shot.y > brick.y && shot.y < brick.y + BRICK_H) {
          damageBrick(brick, 1);
          used = true;
          break;
        }
      }
      if (!used && boss) {
        const core = bossCore();
        if (boss.coreOpen && shot.x > core.x && shot.x < core.x + core.w &&
            shot.y > core.y && shot.y < core.y + core.h) {
          damageBoss(1);
          used = true;
        }
      }
      if (!used) {
        for (let j = bullets.length - 1; j >= 0; j--) {
          if (Math.hypot(shot.x - bullets[j].x, shot.y - bullets[j].y) < 10) {
            bullets.splice(j, 1);
            used = true;
            break;
          }
        }
      }
      if (used) shots.splice(i, 1);
    }
  }

  function updateBullets(step) {
    hurtCd = Math.max(0, hurtCd - step / 60);
    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i];
      bullet.x += bullet.vx * step;
      bullet.y += bullet.vy * step;
      if (bullet.y > H + 10 || bullet.x < -10 || bullet.x > W + 10) {
        bullets.splice(i, 1);
        continue;
      }
      if (bullet.y + 7 >= PADDLE_Y && bullet.y - 7 <= PADDLE_Y + PADDLE_H &&
          bullet.x > px - 6 && bullet.x < px + pw + 6) {
        bullets.splice(i, 1);
        if (hurtCd <= 0) { hurtCd = 1.2; loseLife(); }
      }
    }
  }

  function loseLife() {
    if (K.dead) return;
    if (safety && !safetyUsed) {
      safetyUsed = true;
      resetBall();
      hint('Rede de segurança salvou!', 2.2);
      A.sfx('save');
      return;
    }
    lives--;
    A.sfx('lose');
    K.shake(240);
    bullets = [];
    if (lives <= 0) return die();
    resetBall();
  }

  function die() {
    if (survival) return K.over('Sobrevivência encerrada');
    fails = Math.min(9, fails + 1);
    A.store.set('breakout:fails', fails);
    return K.over('Bateu na fase ' + C.level + '/40!');
  }

  function clearPhase(message) {
    if (phaseClearing || K.dead) return;
    phaseClearing = true;
    K.addScore(50 + levelNow() * 5);
    if (survival) {
      wave++;
      K.banner('ONDA ' + wave, message || 'Mais tijolos e velocidade');
      setTimeout(build, 900);
      return;
    }
    fails = 0;
    A.store.set('breakout:fails', 0);
    if (C.last) return C.finish('Campanha completa! 🏆');
    C.advance(message || 'Novos tijolos e resistência', build);
  }

  function checkClear() {
    if (phaseClearing || boss) return;
    const remaining = bricks.some(brick => brick.alive && brick.type !== 'indestructible');
    if (!remaining) clearPhase();
  }

  /* -------------------------------------------------------------------------
     DESENHO
     ------------------------------------------------------------------------- */
  function drawBackground() {
    const gradient = g.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, scene.bg);
    gradient.addColorStop(1, scene.bg2);
    g.fillStyle = gradient;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = scene.grid;
    g.lineWidth = 1;
    for (let y = 40; y < H; y += 40) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }
  }

  function drawBoss() {
    if (!boss) return;
    const core = bossCore();
    R(boss.x, boss.y, boss.w, boss.h, boss.flash > 0 ? '#ff4d6d' : '#3a2a5a');
    R(boss.x + 6, boss.y + 6, boss.w - 12, boss.h - 12, '#241a3a');
    /* Olhos. */
    K.C(boss.x + boss.w * 0.32, boss.y + 22, 8, boss.coreOpen ? '#ff4d6d' : '#7c5cff');
    K.C(boss.x + boss.w * 0.68, boss.y + 22, 8, boss.coreOpen ? '#ff4d6d' : '#7c5cff');
    /* Núcleo exposto. */
    if (boss.coreOpen) {
      R(core.x, core.y, core.w, core.h, 'rgba(255,77,109,' + (0.55 + Math.sin(t * 8) * 0.25) + ')');
      R(core.x + 6, core.y + 6, core.w - 12, core.h - 12, '#ffd23f');
    } else {
      R(core.x, core.y, core.w, core.h, '#1a1228');
      T('🛡', core.x + core.w / 2, core.y + core.h / 2, 18, '#9aa0c8');
    }
    T('REX DE FERRO · ' + Math.max(0, boss.hp) + '/' + boss.max, W / 2, boss.y - 12, 12, scene.text);
  }

  function draw() {
    drawBackground();
    for (const brick of bricks) {
      if (!brick.alive) continue;
      const color = brickColor(brick);
      R(brick.x, brick.y, BRICK_W, BRICK_H, color);
      R(brick.x + 4, brick.y + 3, BRICK_W - 8, 4, 'rgba(255,255,255,.28)');
      if (brick.core) K.C(brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, 4, '#fff');
      if (brick.type === 'indestructible') T('■', brick.x + BRICK_W / 2, brick.y + BRICK_H / 2, 10, '#2a3040');
    }

    drawBoss();

    for (const drop of drops) {
      const pulse = 1 + Math.sin(t * 6 + drop.spin) * 0.12;
      K.C(drop.x, drop.y, 9 * pulse, drop.type.color);
      T(drop.type.icon, drop.x, drop.y, 12, '#0b1020');
    }

    for (const shot of shots) R(shot.x - 2, shot.y - 8, 4, 10, '#ffd23f');
    for (const bullet of bullets) K.C(bullet.x, bullet.y, 5, '#ff4d6d');

    R(px, PADDLE_Y, pw, PADDLE_H, look.paddle);
    R(px + 4, PADDLE_Y + 3, pw - 8, 3, 'rgba(255,255,255,.35)');

    for (const ball of balls) {
      if (!ball.stuck) {
        g.globalAlpha = 0.35;
        K.C(ball.x - ball.vx * 1.4, ball.y - ball.vy * 1.4, BALL_R * 0.8, look.ball);
        g.globalAlpha = 1;
      }
      K.C(ball.x, ball.y, BALL_R, fireT > 0 ? '#ff9f43' : look.ball);
    }

    T('♥'.repeat(Math.max(0, lives)), 46, 22, 16, '#ff4d6d');
    T(survival ? 'ONDA ' + wave : 'FASE ' + C.level + '/40', W - 60, 22, 13, scene.text);
    if (safety && !safetyUsed) T('🛡', 96, 22, 14, '#00e0b8');

    if (hintT > 0 && hintText) T(hintText, W / 2, 340, 15, '#ffffff');
    if (balls.some(ball => ball.stuck)) T('Clique / Espaço para lançar', W / 2, 300, 17, scene.text);
  }

  /* -------------------------------------------------------------------------
     ENTRADA E LOOP
     ------------------------------------------------------------------------- */
  K.on(K.cv, 'pointermove', event => {
    px = A.clamp(K.pos(event).x - pw / 2, 0, W - pw);
  });
  K.on(K.cv, 'pointerdown', launch);
  K.onKey(code => {
    if (code === 'Space' || code === 'ArrowUp') launch();
  });
  K.pad('lr a');

  build();
  K.loop(dt => {
    const step = A.clamp(dt * 60, 0.3, 2.5);
    t += dt;
    if (hintT > 0) hintT -= dt;
    if (slowT > 0) slowT -= dt;
    if (wideT > 0) wideT -= dt;
    if (narrowT > 0) narrowT -= dt;
    if (fireT > 0) fireT -= dt;

    pw = paddleWidth();
    px = A.clamp(px + K.dir().x * 8 * step, 0, W - pw);

    /* Entre ondas/fases a bola fica congelada; o próximo quadro reconstrói. */
    if (phaseClearing) { draw(); return; }

    updateBricks(dt);
    updateBoss(dt);
    updateBalls(step);
    if (K.dead) return;
    updateDrops(step);
    updateShots(step);
    updateBullets(step);
    if (K.dead) return;
    checkClear();
    draw();
  });
});
})();
