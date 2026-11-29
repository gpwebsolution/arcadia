/* =============================================================================
   ARCADIA - JOGOS DE ARCADE (parte 1)
   -----------------------------------------------------------------------------
   Todos usam o kit K (js/player.js): K.canvas cria o palco, K.loop roda o
   game loop em tempo real, K.keys/K.dir leem o teclado, K.pad monta controles
   de toque, K.addScore mexe no placar e K.over encerra a partida.

   Jogos deste arquivo: Pong, Quebra-Tijolos, Invasores do Espaco e Asteroides.
   Cobrinha, Passaro Saltitante e Dino Corredor ficam em arquivos proprios.
   ============================================================================= */
(function () {
const A = Arcadia;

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

})();
