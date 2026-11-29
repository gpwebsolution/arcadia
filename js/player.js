/* =============================================================================
   ARCADIA — PÁGINA DO JOGO + KIT DOS JOGOS (player.js)
   -----------------------------------------------------------------------------
   Este arquivo tem duas partes:

   1) A.createKit(...) — uma "caixa de ferramentas" passada para cada jogo.
      Ela cuida de placar, recorde, loop, canvas, teclado, toque, sons e efeitos.
      Todos os arquivos em js/games/ usam esse kit (abreviado como K).

   2) A lógica da própria página game.html:
      lê o ?g=id da URL, carrega o script do jogo sob demanda, monta o HUD,
      mostra as telas de início/fim e as sugestões de outros jogos.
   ============================================================================= */
(function () {
  'use strict';

  const A = Arcadia;
  const $ = id => document.getElementById(id);

  /* Teclas WASD são traduzidas para as setas equivalentes. */
  const CANONICAL_KEYS = {
    KeyA: 'ArrowLeft', KeyD: 'ArrowRight', KeyW: 'ArrowUp', KeyS: 'ArrowDown'
  };

  /* ===========================================================================
     CRIAÇÃO DO KIT
     `options` contém:
       id        -> id do jogo (usado no recorde);
       stage     -> elemento onde o jogo é desenhado;
       padHost   -> elemento onde os botões de toque são montados;
       setScore  -> função que atualiza o placar no HUD;
       setBest   -> função que atualiza o recorde no HUD;
       popScore  -> animação do placar;
       showOver  -> função que mostra a tela de fim de jogo;
       config    -> configuração efetiva desta partida (pode ter overrides);
       story     -> true quando o progresso da campanha deve ser salvo;
       mode      -> quick | story | championship | duo;
       phaseGate -> tela mostrada entre fases no modo História.
     =========================================================================== */
  A.createKit = function (options) {
    const config = options.config || A.getGameConfig(options.id);
    const survival = options.survival === true || options.mode === 'survival';
    const bestKey = 'best:' + options.id + (survival ? ':survival' : '');
    const K = {
      root: options.stage,
      keys: {},                       /* teclas canônicas (setas) pressionadas */
      raw: {},                        /* teclas pelo code original (W, A, S, D...) */
      config,                         /* configurações salvas deste jogo */
      difficulty: config.difficulty,
      diffFactor: A.difficultyFactor(config.difficulty),
      diffScale: Number(options.diffScale) || 1,
      players: Number(config.players) || 1,
      score: 0,
      bestKey,
      best: A.store.get(bestKey, null),
      low: false,                     /* true = menor pontuação é melhor */
      fmt: n => n,                    /* formatação do placar (pode ser trocada) */
      paused: false,
      dead: false,
      _off: [],                       /* funções para remover listeners */
      _t: [],                         /* timers para limpar no destroy */
      _raf: 0,
      _parts: [],                     /* partículas internas do canvas */
      _partPool: [],                  /* pool reaproveitado por K.burst */
      id: options.id,
      mode: options.mode || 'quick',
      survival,
      story: !!options.story,
      phaseGate: options.phaseGate || null,
      onRevive: options.onRevive || null,
      fx: A.fx,
      sfx: A.sfx
    };

    /* -------------------------------------------------------------------------
       Listeners com limpeza automática. Use K.on(alvo, evento, função).
       ------------------------------------------------------------------------- */
    K.on = (target, eventName, handler, opts) => {
      target.addEventListener(eventName, handler, opts);
      K._off.push(() => target.removeEventListener(eventName, handler, opts));
    };

    /* setTimeout que respeita pausa e fim de jogo.
       Enquanto o jogo estiver pausado (menu, tutorial, aba em segundo plano),
       o tempo restante é preservado e o callback só dispara ao retomar. */
    K.after = (fn, ms) => {
      const total = Math.max(0, Number(ms) || 0);
      let deadline = performance.now() + total;
      let pausedAt = K.paused ? performance.now() : 0;
      let timer = 0;

      const schedule = delay => {
        timer = setTimeout(tick, Math.max(0, delay));
        K._t.push(timer);
      };

      const tick = () => {
        const index = K._t.indexOf(timer);
        if (index >= 0) K._t.splice(index, 1);
        if (K.dead) return;

        /* Pausado: apenas verifica de tempos em tempos se pode retomar. */
        if (K.paused) {
          if (!pausedAt) pausedAt = performance.now();
          schedule(100);
          return;
        }

        /* Ao retomar, o tempo pausado não conta para o cronômetro. */
        if (pausedAt) {
          deadline += performance.now() - pausedAt;
          pausedAt = 0;
        }

        const remaining = deadline - performance.now();
        if (remaining <= 0) { fn(); return; }
        schedule(remaining);
      };

      schedule(total);
      return timer;
    };

    /* setInterval que respeita pausa e fim de jogo. */
    K.every = (fn, ms) => {
      const timer = setInterval(() => {
        if (!K.dead && !K.paused) fn();
      }, ms);
      K._t.push(timer);
      return timer;
    };

    /* -------------------------------------------------------------------------
       PLACAR E RECORDE
       ------------------------------------------------------------------------- */
    K.setScore = value => {
      K.score = value;
      options.setScore(K.fmt(value));
    };

    K.addScore = value => {
      const gained = Number(value) || 0;
      K.setScore(K.score + gained);
      if (gained) options.popScore && options.popScore(gained);
    };

    /* Atalhos de efeitos visuais. */
    K.shake = ms => A.fx.shake(K.root, ms);
    K.confetti = (n, burst) => A.fx.confetti(n, burst);

    /* Pequena explosão de partículas dentro do canvas (efeito de jogo).
       Usa um pool fixo para não criar lixo de memória a cada batida. */
    K.burst = (x, y, color, n, speed) => {
      if (A.reduceMotion) return;
      n = n || 12;
      speed = speed || 3;
      const MAX_PARTS = 240;
      for (let i = 0; i < n; i++) {
        if (K._parts.length >= MAX_PARTS) break;
        const angle = Math.random() * Math.PI * 2;
        const velocity = speed * (0.35 + Math.random());
        const particle = K._partPool.pop() || {};
        particle.x = x;
        particle.y = y;
        particle.vx = Math.cos(angle) * velocity;
        particle.vy = Math.sin(angle) * velocity - 1;
        particle.life = 0.35 + Math.random() * 0.5;
        particle.max = 0.85;
        particle.c = color || A.pick(['#ffd23f', '#ff4d6d', '#00e0b8', '#fff']);
        K._parts.push(particle);
      }
    };

    /* Faixa grande de texto que aparece rapidamente (nível, onda, marco...). */
    K.banner = (title, subtitle) => {
      const banner = A.el('div', 'k-banner',
        `<b>${title}</b>${subtitle ? `<small>${subtitle}</small>` : ''}`, K.root);
      setTimeout(() => banner.classList.add('out'), 1200);
      setTimeout(() => banner.remove(), 1750);
    };

    /* -------------------------------------------------------------------------
       SALVAMENTO DO RECORDE
       Jogos com K.low = true guardam a MENOR pontuação (tempo, tentativas...).
       ------------------------------------------------------------------------- */
    K.setBest = () => options.setBest(K.best == null ? '–' : K.fmt(K.best));

    K.submit = score => {
      const better = K.best == null || (K.low ? score < K.best : score > K.best);
      if (better && score !== 0 || (better && K.low)) {
        K.best = score;
        A.store.set(K.bestKey, score);
        K.setBest();
        return true;
      }
      return false;
    };

    /* Para o loop e todos os timers/listeners. */
    K.stop = () => {
      cancelAnimationFrame(K._raf);
      K._t.forEach(timer => {
        clearTimeout(timer);
        clearInterval(timer);
      });
    };

    /* -------------------------------------------------------------------------
       FIM DE JOGO
       Mostra a tela final (com recorde, confete etc.) e encerra o jogo.
       `nosave` evita salvar recorde em casos especiais.
       ------------------------------------------------------------------------- */
    K.over = (message, score, nosave) => {
      if (K.dead) return;
      if (score != null) K.setScore(score);


      K.dead = true;
      K.stop();

      const newBest = nosave ? false : K.submit(K.score);
      if (!nosave && A.economy) {
        A.economy.award(options.id, { score: K.score, newBest, mode: options.mode });
      }
      A.gameHistory.push(options.id, {
        score: K.score,
        text: K.fmt(K.score),
        low: !!K.low,
        mode: options.mode || 'quick',
        message: message || 'Fim de jogo',
        name: A.player ? A.player.name() : 'Você',
        at: Date.now()
      });
      A.sfx(newBest ? 'win' : 'lose');

      if (nosave) {
        setTimeout(() => options.showOver(
          message || 'Fim de jogo', K.fmt(K.score), false, K.fmt(K.best)
        ), 450);
        return;
      }

      setTimeout(() => options.showOver(
        message || 'Fim de jogo', K.fmt(K.score), newBest, K.fmt(K.best)
      ), 450);
    };

    /* Remove tudo que foi criado pelo jogo ao reiniciar/trocar de jogo. */
    K.destroy = () => {
      K.dead = true;
      K.stop();
      K._off.forEach(remove => remove());
      K.root.innerHTML = '';
      options.padHost.innerHTML = '';
    };

    /* -------------------------------------------------------------------------
       LOOP PRINCIPAL
       `fn(dt)` recebe o tempo em segundos desde o último quadro.
       O delta é limitado a 0,05 s para evitar saltos quando a aba volta do fundo.
       ------------------------------------------------------------------------- */
    K.loop = fn => {
      let last = performance.now();

      const frame = now => {
        if (K.dead) return;
        const dt = Math.min(0.05, (now - last) / 1000) * K.diffScale;
        last = now;

        if (!K.paused) {
          fn(dt);
          K._fxDraw && K._fxDraw(dt);
        }
        K._raf = requestAnimationFrame(frame);
      };

      K._raf = requestAnimationFrame(frame);
    };

    /* -------------------------------------------------------------------------
       TECLADO
       K.onKey(fn) chama fn(código, evento) uma vez por tecla pressionada.
       K.keys[código] fica 1 enquanto a tecla está segurada.
       ------------------------------------------------------------------------- */
    K.onKey = fn => K.on(window, 'keydown', event => {
      /* Pausado ou encerrado: o jogo não deve reagir nem bloquear a página. */
      if (K.dead || K.paused) return;

      const code = CANONICAL_KEYS[event.code] || event.code;

      /* O bloqueio da rolagem por setas/espaço fica centralizado no player
         (que só bloqueia enquanto o palco está em foco). Assim, clicar fora
         da moldura devolve a rolagem normal ao navegador. */
      if (!event.repeat) fn(code, event);
    });

    K.on(window, 'keydown', event => {
      K.keys[CANONICAL_KEYS[event.code] || event.code] = 1;
    });

    K.on(window, 'keyup', event => {
      delete K.keys[CANONICAL_KEYS[event.code] || event.code];
    });

    /* Mantém também o código original de cada tecla. Isso permite dois
       jogadores no mesmo teclado (WASD x setas) sem que um bloqueie o outro. */
    K.on(window, 'keydown', event => { K.raw[event.code] = 1; });
    K.on(window, 'keyup', event => { delete K.raw[event.code]; });

    /* Se a janela perde o foco, "solta" todas as teclas. */
    K.on(window, 'blur', () => { K.keys = {}; K.raw = {}; });

    /* Direção atual do teclado: {x: -1|0|1, y: -1|0|1}. */
    K.dir = () => ({
      x: (K.keys.ArrowRight ? 1 : 0) - (K.keys.ArrowLeft ? 1 : 0),
      y: (K.keys.ArrowDown ? 1 : 0) - (K.keys.ArrowUp ? 1 : 0)
    });

    /* -------------------------------------------------------------------------
       CANVAS RESPONSIVO
       Cria um canvas com resolução lógica w×h e o escala para caber na tela,
       sem distorcer e sem passar de 1.6×.
       Também expõe os atalhos de desenho: K.R, K.C e K.T.
       ------------------------------------------------------------------------- */
    K.canvas = (w, h) => {
      const canvas = A.el('canvas', 'cv', null, K.root);
      canvas.width = w;
      canvas.height = h;

      const fit = () => {
        const availableWidth = Math.max(240, K.root.clientWidth - 28);
        const top = K.root.getBoundingClientRect().top;
        const availableHeight = Math.max(260, innerHeight - Math.max(0, top) - 150);
        const scale = Math.min(availableWidth / w, availableHeight / h, 1.6);
        canvas.style.width = Math.floor(w * scale) + 'px';
        canvas.style.height = Math.floor(h * scale) + 'px';
      };

      fit();
      K.on(window, 'resize', fit);

      K.cv = canvas;
      const context = K.g = canvas.getContext('2d');
      K.W = w;
      K.H = h;

      /* Desenha as partículas de K.burst a cada quadro. */
      K._fxDraw = dt => {
        if (!K._parts.length) return;

        for (let i = K._parts.length - 1; i >= 0; i--) {
          const particle = K._parts[i];
          particle.life -= dt;
          if (particle.life <= 0) {
            /* Troca com a última e devolve ao pool: sem splice no meio. */
            K._parts[i] = K._parts[K._parts.length - 1];
            K._parts.pop();
            if (K._partPool.length < 240) K._partPool.push(particle);
            continue;
          }
          particle.x += particle.vx;
          particle.y += particle.vy;
          particle.vy += 0.12;
          particle.vx *= 0.98;
          context.globalAlpha = Math.max(0, particle.life / particle.max);
          context.fillStyle = particle.c;
          context.beginPath();
          context.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
          context.fill();
        }
        context.globalAlpha = 1;
      };

      /* Atalhos de desenho:
         R = retângulo, C = círculo, T = texto. */
      K.R = (x, y, rw, rh, color) => {
        context.fillStyle = color;
        context.fillRect(x, y, rw, rh);
      };

      K.C = (x, y, radius, color) => {
        context.fillStyle = color;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();
      };

      K.T = (text, x, y, size, color, align) => {
        context.fillStyle = color || '#fff';
        context.font = '700 ' + (size || 20) + 'px Outfit,sans-serif';
        context.textAlign = align || 'center';
        context.textBaseline = 'middle';
        context.fillText(text, x, y);
      };

      /* Faixa xadrez usada como linha de chegada em corridas e plataformas. */
      K.checker = (x, y, w, h, cell = 12, colorA = '#fff', colorB = '#111') => {
        cell = Math.max(4, cell);
        for (let row = 0; row * cell < h; row++) {
          for (let col = 0; col * cell < w; col++) {
            context.fillStyle = (row + col) % 2 ? colorB : colorA;
            context.fillRect(
              x + col * cell,
              y + row * cell,
              Math.min(cell, w - col * cell),
              Math.min(cell, h - row * cell)
            );
          }
        }
      };

      /* Converte a posição do mouse/toque para coordenadas do canvas. */
      K.pos = event => {
        const rect = canvas.getBoundingClientRect();
        const point = event.touches
          ? (event.touches[0] || event.changedTouches[0])
          : event;
        return {
          x: (point.clientX - rect.left) * w / rect.width,
          y: (point.clientY - rect.top) * h / rect.height
        };
      };

      return { c: canvas, g: K.g, w, h };
    };

    /* -------------------------------------------------------------------------
       CONTROLES DE TOQUE
       kind: 'arrows' | 'lr' | 'ud' | 'a'
       É possível combinar, por exemplo: 'lr a'.
       Cada botão simula uma tecla real do teclado.
       ------------------------------------------------------------------------- */
    K.pad = kind => {
      const touchMode = K.config.touchControls || 'auto';
      if (touchMode === 'off') return;
      if (touchMode !== 'always' && !A.touch) return; /* desktop: só se o jogador pedir */

      const wrap = A.el('div', 'pad', null, options.padHost);

      const makeKey = (code, label, parent) => {
        const button = A.el('button', 'pb', label, parent);
        const emit = type => window.dispatchEvent(new KeyboardEvent(type, { code }));

        button.addEventListener('pointerdown', event => {
          event.preventDefault();
          emit('keydown');
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(type =>
          button.addEventListener(type, () => emit('keyup'))
        );
      };

      const group = A.el('div', 'pg', null, wrap);
      const parts = kind.split(' ');

      if (parts.includes('arrows')) {
        makeKey('ArrowLeft', '◀', group);
        makeKey('ArrowUp', '▲', group);
        makeKey('ArrowDown', '▼', group);
        makeKey('ArrowRight', '▶', group);
      }
      if (parts.includes('lr')) {
        makeKey('ArrowLeft', '◀', group);
        makeKey('ArrowRight', '▶', group);
      }
      if (parts.includes('ud')) {
        makeKey('ArrowUp', '▲', group);
        makeKey('ArrowDown', '▼', group);
      }
      if (parts.includes('a')) {
        makeKey('Space', '●', A.el('div', 'pg', null, wrap));
      }
      if (parts.includes('wasd')) {
        const wasdGroup = A.el('div', 'pg', null, wrap);
        makeKey('KeyW', 'W', wasdGroup);
        makeKey('KeyA', 'A', wasdGroup);
        makeKey('KeyS', 'S', wasdGroup);
        makeKey('KeyD', 'D', wasdGroup);
      }
      if (parts.includes('arrows') && parts.includes('wasd')) wrap.classList.add('duo');
    };

    /* -------------------------------------------------------------------------
       LOJA DO JOGO
       Acesso somente-leitura aos itens comprados/equipados no jogo atual.
       ------------------------------------------------------------------------- */
    K.shop = {
      owns: itemId => A.economy ? A.economy.owns(options.id, itemId) : false,
      equipped: type => A.economy ? A.economy.equipped(options.id, type) : null,
      item: itemId => A.economy ? A.economy.gameItem(options.id, itemId) : null,
      items: () => A.economy ? A.economy.gameItems(options.id) : []
    };

    /* Atualiza uma métrica do jogo (frutas, canos, fases...) usada por
       desafios e conquistas. */
    K.bump = (metric, amount) => {
      if (A.economy) A.economy.bump(options.id, metric, amount);
    };

    /* Botão de habilidade opcional ao lado dos controles de toque. */
    K.actionButton = (label, handler, title) => {
      const button = A.el('button', 'pb pb-action', label, options.padHost);
      button.type = 'button';
      button.title = title || label;
      button.setAttribute('aria-label', title || label);
      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        handler();
      });
      return button;
    };

    /* -------------------------------------------------------------------------
       GESTOS DE DESLIZAR
       Converte um swipe em uma tecla de seta. Cada jogo decide se usa.
       ------------------------------------------------------------------------- */
    K.swipe = () => {
      let start = null;

      K.on(K.root, 'touchstart', event => {
        start = event.touches[0];
      }, { passive: true });

      K.on(K.root, 'touchend', event => {
        if (!start) return;

        const end = event.changedTouches[0];
        const dx = end.clientX - start.clientX;
        const dy = end.clientY - start.clientY;
        start = null;

        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;

        const code = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft')
          : (dy > 0 ? 'ArrowDown' : 'ArrowUp');

        window.dispatchEvent(new KeyboardEvent('keydown', { code }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code }));
      }, { passive: true });
    };

    return K;
  };

  /* ===========================================================================
     LÓGICA DA PÁGINA
     =========================================================================== */

  /* Lê o id do jogo na URL (?g=id) e encontra os metadados no catálogo. */
  const gameId = new URLSearchParams(location.search).get('g');
  const meta = A.catalog.find(game => game.id === gameId);

  /* Se o id não existir, volta para a home. */
  if (!meta) {
    location.replace('index.html');
    return;
  }

  /* Título da aba, matiz das cores e textos informativos. */
  document.title = meta.name + ' · ' + A.SITE.name;
  document.documentElement.style.setProperty('--h', A.hue(gameId));

  $('gname').innerHTML = `<span>${meta.icon}</span> ${meta.name}`;
  $('ginfo').textContent = meta.desc;
  $('ghow').textContent = meta.how + '\n\n' + (A.rules[gameId] || '');
  $('gcat').textContent = (A.cats[meta.cat] || {}).name || '';

  /* Atualiza a meta description (bom para compartilhamento/SEO). */
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', meta.desc);

  const overlay = $('ov');
  const stage = $('stage');
  const padHost = $('padhost');

  /* Cenário de mesa com a marca GPWeb (PNG transparente) e as cores do tema
     escolhido na loja do próprio jogo. */
  function applyScene() {
    stage.dataset.game = gameId;
    stage.dataset.cat = meta.cat;
    const root = document.documentElement;
    if (!root.style.getPropertyValue('--scene-a')) {
      const h = A.hue(gameId);
      root.style.setProperty('--scene-a', 'hsl(' + h + ' 70% 26%)');
      root.style.setProperty('--scene-b', '#070a1a');
      root.style.setProperty('--scene-accent', 'hsl(' + h + ' 90% 62%)');
    }
    if (A.economy) A.economy.applyTheme(gameId);
    if (!stage.querySelector('.stage-scene')) {
      const scene = document.createElement('div');
      scene.className = 'stage-scene';
      scene.dataset.cat = meta.cat;
      scene.innerHTML = '<img src="images/gpweb.webp" alt="" aria-hidden="true">';
      stage.appendChild(scene);
    }
  }

  if (A.economy) A.economy.mount(gameId);

  let kit = null;
  let pausedByUser = false;
  let pauseBadge = null;
  let lastStart = { mode: 'quick' };
  let stageFocused = false;

  /* Regras detalhadas e recursos de configuração disponíveis neste jogo. */
  const rules = A.rules[gameId] || meta.how;
  const features = A.features[gameId] || {};
  const manifest = A.manifestFor ? A.manifestFor(gameId) : null;

  /* ===========================================================================
     ABA DE CONFIGURAÇÕES DO JOGO
     ---------------------------------------------------------------------------
     Som e volume são aplicados na hora. Modo de jogo, dificuldade, duração e
     voltas são lidos quando a partida começa; por isso o botão "Aplicar e
     reiniciar" aparece após qualquer mudança desse tipo.
     =========================================================================== */
  const cfgWrap = $('cfg');
  const cfgBody = $('cfgBody');
  const cfgTitle = $('cfgTitle');
  let cfgNeedsRestart = false;

  const NUMERIC_SETTINGS = ['players', 'target', 'minutes', 'laps'];

  function switchRow(key, title, detail) {
    const checked = A.getGameConfig(gameId)[key] ? 'checked' : '';
    return `
      <label class="set-row">
        <span class="set-copy"><b>${title}</b><small>${detail}</small></span>
        <span class="switch"><input type="checkbox" data-bool="${key}" ${checked}><i></i></span>
      </label>`;
  }

  function segmentedRow(key, title, detail, options) {
    const current = String(A.getGameConfig(gameId)[key]);
    return `
      <div class="set-row col">
        <span class="set-copy"><b>${title}</b><small>${detail}</small></span>
        <div class="seg" data-seg="${key}">
          ${options.map(([value, label]) => `
            <button type="button" class="${String(value) === current ? 'on' : ''}" data-value="${value}">${label}</button>
          `).join('')}
        </div>
      </div>`;
  }

  function renderSettings() {
    const config = A.getGameConfig(gameId);
    cfgTitle.textContent = 'Ajustes · ' + meta.name;

    let html = `
      <div class="set-group">
        <h3>Som e efeitos</h3>
        ${switchRow('sound', 'Som deste jogo', 'Desliga apenas os efeitos deste jogo; o site continua com som.')}
        <div class="set-row col">
          <span class="set-copy"><b>Volume dos efeitos</b><small>${Math.round(config.volume * 100)}%</small></span>
          <input class="range" type="range" min="0" max="1" step="0.05" value="${config.volume}" data-range="volume" aria-label="Volume dos efeitos">
        </div>
        ${switchRow('vibrate', 'Vibrar ao levar dano', 'Usa a vibração do celular quando o aparelho permite.')}
        <label class="set-row">
          <span class="set-copy"><b>Reduzir efeitos</b><small>Desliga tremor, partículas e confete em todos os jogos.</small></span>
          <span class="switch"><input type="checkbox" data-reduce-fx ${A.reduceMotion ? 'checked' : ''}><i></i></span>
        </label>
        ${segmentedRow('touchControls', 'Controles na tela', 'Auto mostra só em celulares e tablets.', [['auto', 'Auto'], ['always', 'Sempre'], ['off', 'Desligado']])}
      </div>`;

    html += `<div class="set-group"><h3>Partida</h3>`;
    html += segmentedRow('difficulty', 'Dificuldade', 'Muda o ritmo e a pressão do jogo. Vale para a próxima partida.', [['easy', 'Fácil'], ['normal', 'Normal'], ['hard', 'Difícil']]);
    if (features.players) {
      html += segmentedRow('players', 'Modo de jogo', 'No modo 2 jogadores, a disputa é local no mesmo aparelho.', [['1', '1 jogador'], ['2', '2 jogadores']]);
    }
    if (features.target) {
      html += segmentedRow('target', 'Meta de pontos', 'Quem chegar primeiro vence a partida.', [['3', '3'], ['5', '5'], ['7', '7'], ['11', '11']]);
    }
    if (features.minutes) {
      html += segmentedRow('minutes', 'Duração', 'Tempo de cada partida de futebol.', [['1', '1 min'], ['2', '2 min'], ['3', '3 min']]);
    }
    if (features.laps) {
      html += segmentedRow('laps', 'Voltas', 'Quantas voltas completar em cada circuito.', [['3', '3'], ['5', '5'], ['8', '8']]);
    }
    if (features.weather) {
      html += segmentedRow('weather', 'Clima do estádio', 'Muda a iluminação e o visual da partida.', [['day', 'Dia'], ['night', 'Noite'], ['rain', 'Chuva']]);
    }
    if (features.traffic) {
      html += segmentedRow('traffic', 'Trânsito', 'Densidade de carros e caminhões na rodovia.', [['light', 'Leve'], ['normal', 'Normal'], ['heavy', 'Pesado']]);
    }
    if (features.tournament) {
      html += switchRow('tournament', 'Modo campeonato', 'Três partidas com adversários cada vez mais fortes.');
    }
    html += `</div>`;

    const best = A.store.get('best:' + gameId, null);
    html += `
      <div class="set-group">
        <h3>Progresso</h3>
        <div class="set-row">
          <span class="set-copy"><b>Recorde salvo</b><small>Guardado apenas neste navegador.</small></span>
          <b class="set-best">${best == null ? '–' : best}</b>
        </div>
        ${manifest && manifest.tutorial && manifest.tutorial.length ? '<button class="set-action" type="button" id="cfgTutorial">Rever tutorial</button>' : ''}
        <button class="set-action" type="button" id="cfgExport">Exportar progresso</button>
        <button class="set-action" type="button" id="cfgImport">Importar progresso</button>
        <input type="file" id="cfgImportFile" accept="application/json,.json" hidden>
        <button class="set-danger" type="button" id="cfgClearBest">Apagar recorde</button>
        ${storyGame ? '<button class="set-danger" type="button" id="cfgClearStory">Zerar progresso da história</button>' : ''}
      </div>
      <p class="set-note" id="cfgNote">Som, volume e vibração valem na hora. As outras opções são aplicadas ao reiniciar.</p>`;

    cfgBody.innerHTML = html;
    cfgNeedsRestart = false;

    cfgBody.querySelectorAll('[data-bool]').forEach(input => {
      input.addEventListener('change', () => {
        A.setGameConfig(gameId, { [input.dataset.bool]: input.checked });
        if (kit) kit.config = A.getGameConfig(gameId);
        if (input.dataset.bool === 'sound' || input.dataset.bool === 'vibrate') return;
        markRestart();
      });
    });

    const reduceFx = cfgBody.querySelector('[data-reduce-fx]');
    if (reduceFx) reduceFx.addEventListener('change', () => {
      A.setReduceMotion(reduceFx.checked);
      A.sfx('click');
    });

    cfgBody.querySelectorAll('[data-seg]').forEach(group => {
      group.addEventListener('click', event => {
        const button = event.target.closest('button[data-value]');
        if (!button) return;
        const key = group.dataset.seg;
        let value = button.dataset.value;
        if (NUMERIC_SETTINGS.includes(key)) value = Number(value);
        A.setGameConfig(gameId, { [key]: value });
        group.querySelectorAll('button').forEach(item => item.classList.toggle('on', item === button));
        if (kit) {
          kit.config = A.getGameConfig(gameId);
          kit.players = Number(kit.config.players) || 1;
          kit.difficulty = kit.config.difficulty;
          kit.diffFactor = A.difficultyFactor(kit.config.difficulty);
          const native = !!(A.features[gameId] && A.features[gameId].difficulty);
          kit.diffScale = native ? 1 : ({ easy: 0.88, normal: 1, hard: 1.12 }[kit.config.difficulty] || 1);
        }
        A.sfx('click');
        markRestart();
      });
    });

    cfgBody.querySelector('[data-range="volume"]').addEventListener('input', event => {
      const volume = Number(event.target.value);
      A.setGameConfig(gameId, { volume });
      const label = event.target.closest('.set-row').querySelector('small');
      if (label) label.textContent = Math.round(volume * 100) + '%';
      if (kit) kit.config = A.getGameConfig(gameId);
    });

    $('cfgClearBest').onclick = () => {
      A.store.set('best:' + gameId, null);
      if (kit) { kit.best = null; kit.setBest(); }
      renderSettings();
      A.sfx('click');
    };

    const clearStory = $('cfgClearStory');
    if (clearStory) clearStory.onclick = () => {
      A.story.reset(gameId);
      renderSettings();
      A.sfx('click');
    };

    const tutorialBtn = $('cfgTutorial');
    if (tutorialBtn) tutorialBtn.onclick = () => {
      A.store.set(tutorialKey(), false);
      closeSettings();
      start();
    };

    $('cfgExport').onclick = () => {
      if (A.save) A.save.baixar();
      A.sfx('click');
    };

    $('cfgImport').onclick = () => $('cfgImportFile').click();

    $('cfgImportFile').onchange = event => {
      const file = event.target.files && event.target.files[0];
      if (!file || !A.save) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = A.save.importar(reader.result);
        if (result.ok) {
          closeSettings();
          location.reload();
        } else {
          const note = $('cfgNote');
          if (note) note.textContent = result.msg;
        }
      };
      reader.readAsText(file);
    };
  }

  function markRestart() {
    cfgNeedsRestart = true;
    const note = $('cfgNote');
    if (note) note.textContent = 'Há mudanças de partida para aplicar. Toque em "Aplicar e reiniciar".';
  }

  let releaseSettingsFocus = null;

  function openSettings() {
    renderSettings();
    cfgWrap.hidden = false;
    document.body.classList.add('cfg-open');
    if (releaseSettingsFocus) releaseSettingsFocus();
    releaseSettingsFocus = A.trapFocus(cfgWrap);
    A.sfx('click');
  }

  function closeSettings() {
    cfgWrap.hidden = true;
    document.body.classList.remove('cfg-open');
    if (releaseSettingsFocus) { releaseSettingsFocus(); releaseSettingsFocus = null; }
  }

  $('cfgClose').onclick = closeSettings;
  cfgWrap.addEventListener('click', event => { if (event.target === cfgWrap) closeSettings(); });
  addEventListener('keydown', event => { if (event.key === 'Escape' && !cfgWrap.hidden) closeSettings(); });
  $('cfgReset').onclick = () => { A.resetGameConfig(gameId); renderSettings(); markRestart(); };
  $('cfgRestart').onclick = () => { closeSettings(); start(); };

  /* ---------------------------------------------------------------------------
     HUD: placar e recorde.
     O placar ganha um "pop" e, para ganhos maiores, um texto flutuante "+N".
     --------------------------------------------------------------------------- */
  const hud = {
    setScore: value => { $('sc').textContent = value; },
    setBest: value => { $('bs').textContent = value; }
  };

  let lastPop = 0;
  hud.popScore = amount => {
    const now = performance.now();
    if (now - lastPop < 160) return;
    lastPop = now;

    const scoreElement = $('sc');
    A.fx.pop(scoreElement);

    if (amount >= 5) {
      const rect = scoreElement.getBoundingClientRect();
      A.fx.floatText('+' + amount, rect.left + rect.width / 2, rect.top - 4, '#3ddc84');
    }
  };

  /* ---------------------------------------------------------------------------
     TELA DE INÍCIO (overlay)
     --------------------------------------------------------------------------- */
  const storyGame = A.storyGames.has(gameId);
  const MODE_NAMES = {
    quick: 'Partida rápida',
    story: 'História',
    survival: 'Sobrevivência',
    championship: 'Campeonato',
    duo: '2 jogadores'
  };

  function modeName(mode) {
    return MODE_NAMES[mode] || 'Partida';
  }

  /* ---------------------------------------------------------------------------
     HOME ESPECIAL DA PACIÊNCIA
     Carteira de moedas + loja de baralhos. Fica na tela inicial do jogo, antes
     dos modos, para o jogador ver o que ganhou e personalizar as cartas.
     --------------------------------------------------------------------------- */
  function solitaireHome() {
    const decks = A.cardDecks || [];
    if (!decks.length) return null;
    const cur = A.economy ? A.economy.currency('solitaire') : { icon: '🃏', name: 'Moedas de Paciência' };

    let unlocked = new Set(A.store.get('sol:decks', ['classic']));
    unlocked.add('classic');
    let selected = A.store.get('sol:deck', 'classic');
    if (!unlocked.has(selected)) {
      selected = 'classic';
      A.store.set('sol:deck', selected);
    }
    let hostEl = null;
    let asking = null;
    let timer = 0;

    const inner = () => `
      <div class="hub-sol-top">
        <span class="sol-wallet">${cur.icon} <b data-coins>${A.economy ? A.economy.balance('solitaire') : 0}</b> ${cur.name}</span>
        <small>Ganhe moedas ao concluir fases e troque por baralhos.</small>
      </div>
      <div class="hub-label" style="margin:12px 0 6px">Seu baralho</div>
      <div class="hub-decks">
        ${decks.map(deck => {
          const owned = unlocked.has(deck.id);
          return `<button type="button" class="deck-swatch ${owned ? 'owned' : ''} ${selected === deck.id ? 'on' : ''}"
            data-deck="${deck.id}"
            style="--face:${deck.face};--back:${deck.back};--ink:${deck.ink};--red:${deck.red}">
            <span class="deck-mini"><i></i></span>
            <span class="deck-copy"><b>${deck.name}</b><small>${owned ? (selected === deck.id ? 'Em uso' : 'Trocar') : cur.icon + ' ' + deck.cost}</small></span>
          </button>`;
        }).join('')}
      </div>`;

    function paint() {
      if (!hostEl) return;
      hostEl.innerHTML = inner();
      bind();
    }

    function bind() {
      if (!hostEl) return;
      hostEl.querySelectorAll('.deck-swatch').forEach(button => {
        button.onclick = () => choose(button.dataset.deck, button);
      });
    }

    function choose(deckId, button) {
      const deck = decks.find(item => item.id === deckId);
      if (!deck) return;

      if (unlocked.has(deckId)) {
        selected = deckId;
        A.store.set('sol:deck', deckId);
        A.economy?.selectTheme('solitaire', deckId);
        A.sfx('click');
        paint();
        return;
      }

      if (asking !== deckId) {
        asking = deckId;
        clearTimeout(timer);
        paint();
        const fresh = Array.from(hostEl.querySelectorAll('.deck-swatch'))
          .find(item => item.dataset.deck === deckId);
        if (fresh) {
          fresh.classList.add('ask');
          const label = fresh.querySelector('small');
          if (label) label.textContent = 'Comprar por ' + deck.cost + '?';
        }
        A.sfx('click');
        timer = setTimeout(() => { asking = null; paint(); }, 3600);
        return;
      }

      const bought = A.economy
        ? A.economy.buyTheme('solitaire', deckId)
        : { ok: false, msg: 'Loja indisponível.' };

      if (!bought.ok) {
        asking = null;
        A.sfx('hit');
        A.fx.shake(button);
        const label = button.querySelector('small');
        if (label) label.textContent = 'Faltam moedas';
        setTimeout(paint, 900);
        return;
      }

      unlocked = new Set(A.store.get('sol:decks', ['classic']));
      unlocked.add('classic');
      unlocked.add(deckId);
      A.store.set('sol:decks', Array.from(unlocked));
      A.store.set('sol:deck', deckId);
      selected = deckId;
      asking = null;
      clearTimeout(timer);
      A.sfx('win');
      A.fx.confetti(90, true);
      paint();
    }

    return {
      html: `<div class="hub-sol" data-sol-home>${inner()}</div>`,
      mount(root) {
        hostEl = root.querySelector('[data-sol-home]');
        bind();
      }
    };
  }

  function showStart() {
    overlay.hidden = false;

    const progress = storyGame ? A.story.get(gameId) : null;
    const storyLevel = progress ? progress.level : 1;
    const storyDone = !!(progress && progress.completed);
    const storyPct = storyDone ? 100 : Math.round((storyLevel - 1) / 40 * 100);
    const hasStoryProgress = storyGame && progress && !storyDone && storyLevel > 1;
    const survivalBest = A.store.get('best:' + gameId + ':survival', null);
    const survivalSub = survivalBest == null
      ? 'Uma fase, recorde próprio'
      : 'Recorde: ' + A.rankText(gameId, survivalBest);
    const category = A.cats[meta.cat] || { name: '', icon: '' };
    const homeExtras = gameId === 'solitaire' ? solitaireHome() : null;
    const econ = A.economy && A.economy.isEnabled(gameId) ? A.economy.currency(gameId) : null;
    const walletHTML = econ ? `
      <div class="hub-wallet" style="--econ-accent:${econ.accent}">
        <span class="hub-wallet-ico">${econ.icon}</span>
        <span class="hub-wallet-copy"><small>${econ.name}</small><b>${A.economy.balance(gameId)}</b></span>
        <span class="hub-wallet-actions">
          <button type="button" class="hub-wallet-btn" data-hub="econ">🛒 Loja</button>
          <button type="button" class="hub-wallet-btn ghost" data-hub="econ-quests">🏆 Desafios</button>
        </span>
      </div>` : '';

    const modes = [];

    if (storyGame) {
      if (hasStoryProgress) {
        modes.push(`<button class="mode-card pri m-story" data-mode="continue" type="button">
          <i>▶</i><span><b>Continuar</b><small>Fase ${storyLevel} de 40 · progresso salvo</small></span><em>›</em>
        </button>`);
        modes.push(`<button class="mode-card m-quick" data-mode="new" type="button">
          <i>🔄</i><span><b>Novo jogo</b><small>Fase 1 · substitui o progresso salvo</small></span>
        </button>`);
      } else if (storyDone) {
        modes.push(`<button class="mode-card pri m-story" data-mode="new" type="button">
          <i>🔄</i><span><b>Novo jogo</b><small>Campanha concluída · começar da fase 1</small></span><em>›</em>
        </button>`);
      } else {
        modes.push(`<button class="mode-card pri m-story" data-mode="new" type="button">
          <i>📖</i><span><b>Novo jogo</b><small>Começa a campanha na fase 1</small></span><em>›</em>
        </button>`);
      }
    } else {
      modes.push(`<button class="mode-card pri m-quick" data-mode="new" type="button">
        <i>▶</i><span><b>Novo jogo</b><small>Partida rápida</small></span><em>›</em>
      </button>`);
    }

    modes.push(`<button class="mode-card m-survival" data-mode="survival" type="button">
      <i>♾️</i><span><b>Sobrevivência</b><small>${survivalSub}</small></span>
    </button>`);

    if (features.tournament) {
      modes.push(`<button class="mode-card m-champ" data-mode="championship" type="button">
        <i>🏆</i><span><b>Campeonato</b><small>Três partidas eliminatórias</small></span>
      </button>`);
    }
    if (features.players) {
      modes.push(`<button class="mode-card m-duo" data-mode="duo" type="button">
        <i>👥</i><span><b>2 jogadores</b><small>Disputa local no mesmo aparelho</small></span>
      </button>`);
    }

    overlay.innerHTML = `
      <div class="box hub">
        <div class="hub-head">
          <div class="bigico">${meta.icon}</div>
          <div class="hub-title">
            <span class="hub-cat">${category.icon} ${category.name}</span>
            <h2>${meta.name}</h2>
          </div>
          <a class="hub-home" href="index.html" aria-label="Voltar para todos os jogos">✕</a>
        </div>
        <p>${meta.desc}</p>
        ${walletHTML}
        ${homeExtras ? homeExtras.html : ''}
        ${storyGame ? `
          <div class="hub-story">
            <div class="hub-story-top"><b>📖 Modo História</b><span>${storyDone ? 'Concluído' : 'Fase ' + storyLevel + '/40'}</span></div>
            <div class="hub-progress"><i style="width:${storyPct}%"></i></div>
            <small>Seu progresso fica salvo neste navegador. Ao perder, você recomeça a fase atual — nunca do início.</small>
          </div>` : ''}
        <div class="hub-label">Escolha o modo</div>
        <div class="hub-modes">${modes.join('')}</div>
        <div class="hub-label">Extras</div>
        <div class="hub-tools">
          ${A.economy && A.economy.isEnabled(gameId) ? '<button type="button" class="hub-tool" data-hub="econ"><i>' + A.economy.currencyIcon(gameId) + '</i><span><b>Loja do jogo</b><small>Moedas e temas exclusivos</small></span></button>' : ''}
          <button type="button" class="hub-tool" data-hub="ranking"><i>🏅</i><span><b>Ranking</b><small>Melhores resultados</small></span></button>
          <button type="button" class="hub-tool" data-hub="history"><i>🕘</i><span><b>Histórico</b><small>Partidas anteriores</small></span></button>
          <button type="button" class="hub-tool" data-hub="settings" id="ovcfg"><i>⚙</i><span><b>Ajustes</b><small>Som, volume, modos e progresso</small></span></button>
        </div>
        <details class="ov-rules">
          <summary>Como jogar</summary>
          <p>${meta.how}<br><br>${rules}</p>
        </details>
        <div class="hub-foot">
          <a href="index.html">← Todos os jogos</a>
          <span>${category.icon} ${category.name}</span>
        </div>
      </div>`;

    const rulesBox = overlay.querySelector('.ov-rules');
    if (rulesBox && matchMedia('(max-width: 700px)').matches) rulesBox.open = false;

    if (homeExtras) homeExtras.mount(overlay);

    overlay.querySelectorAll('[data-mode]').forEach(button => {
      button.onclick = () => {
        const mode = button.dataset.mode;
        if (mode === 'new') startNewGame();
        else if (mode === 'continue') showDifficulty('story');
        else showDifficulty(mode);
      };
    });
    overlay.querySelectorAll('[data-hub]').forEach(button => {
      button.onclick = () => {
        if (button.dataset.hub === 'settings') openSettings();
        else if (button.dataset.hub === 'econ') A.economy?.open(gameId, 'shop');
        else if (button.dataset.hub === 'econ-quests') A.economy?.open(gameId, 'quests');
        else showInfoPanel(button.dataset.hub);
      };
    });
  }

  /* Passo de dificuldade antes de qualquer partida. A escolha é persistida
     na configuração do jogo, então vale também para o modo Sobrevivência. */
  function showDifficulty(mode, extra) {
    overlay.hidden = false;
    const config = A.getGameConfig(gameId);
    const current = config.difficulty || 'normal';
    const label = mode === 'quick' ? 'Novo jogo' : modeName(mode);
    const options = [
      ['easy', '🌱', 'Fácil', 'Mais devagar, com ajuda extra.'],
      ['normal', '⚖️', 'Normal', 'Experiência padrão.'],
      ['hard', '🔥', 'Difícil', 'Mais rápido e sem ajuda.']
    ];
    overlay.innerHTML = `
      <div class="box hub">
        <div class="hub-head">
          <div class="bigico">${meta.icon}</div>
          <div class="hub-title">
            <span class="hub-cat">${meta.name}</span>
            <h2>Escolha a dificuldade</h2>
          </div>
          <a class="hub-home" href="index.html" aria-label="Voltar para todos os jogos">✕</a>
        </div>
        <p>${label} · a dificuldade fica salva nos Ajustes deste jogo.</p>
        <div class="hub-label">Dificuldade</div>
        <div class="hub-modes">
          ${options.map(([value, icon, title, desc]) => `
            <button class="mode-card ${value === current ? 'pri' : ''}" data-diff="${value}" type="button">
              <i>${icon}</i><span><b>${title}</b><small>${desc}</small></span>
            </button>`).join('')}
        </div>
        <div class="ov-actions">
          <button class="btn ghost" id="diffBack" type="button">← Voltar</button>
        </div>
      </div>`;

    overlay.querySelectorAll('[data-diff]').forEach(button => {
      button.onclick = () => {
        const difficulty = button.dataset.diff;
        A.setGameConfig(gameId, { difficulty });
        A.sfx('click');
        start(Object.assign({ mode }, extra || {}));
      };
    });
    const back = $('diffBack');
    if (back) back.onclick = showStart;
  }

  /* "Novo jogo" em campanha pede confirmação se já existe progresso salvo. */
  function startNewGame() {
    if (!storyGame) {
      showDifficulty('quick');
      return;
    }
    const progress = A.story.get(gameId);
    const hasSaved = progress && !progress.completed && progress.level > 1;
    if (hasSaved) {
      confirmLeave({
        icon: '🔄',
        tag: 'NOVO JOGO',
        title: 'Começar da fase 1?',
        text: 'O progresso salvo da fase ' + progress.level + ' será substituído. Para manter, use Continuar.',
        stay: 'Manter progresso',
        go: 'Começar do zero',
        onGo: () => showDifficulty('story', { resetStory: true })
      });
    } else {
      showDifficulty('story', { resetStory: true });
    }
  }

  function showInfoPanel(kind, scope = 'normal') {
    overlay.hidden = false;
    const entries = A.gameHistory.get(gameId);
    const survival = kind === 'ranking' && scope === 'survival';
    const best = A.store.get('best:' + gameId + (survival ? ':survival' : ''), null);
    const title = kind === 'ranking' ? '🏅 Ranking' : '🕘 Histórico';
    let body = '';

    if (kind === 'ranking') {
      const rank = A.ranking.list(gameId, scope);
      const hasYou = rank.rows.some(row => row.you);
      const bestText = best == null ? '–' : A.rankText(gameId, best);
      body = `
        <div class="hub-tabs">
          <button type="button" class="hub-tab ${scope === 'normal' ? 'on' : ''}" data-rank-scope="normal">Normal</button>
          <button type="button" class="hub-tab ${scope === 'survival' ? 'on' : ''}" data-rank-scope="survival">Sobrevivência</button>
        </div>
        <div class="hub-name">
          <label for="rankName"><span>Seu nome no ranking</span>
            <input id="rankName" type="text" maxlength="14" placeholder="Escolha um nome…"
              value="${A.esc(A.player.raw())}" autocomplete="off" spellcheck="false">
          </label>
          <button class="gb pri" id="rankNameSave" type="button">Salvar</button>
        </div>
        <div class="hub-record"><span>${survival ? 'Recorde de sobrevivência' : 'Recorde salvo'}</span><b>${bestText}</b></div>
        <div class="hub-rank-list">
          ${rank.rows.map((row, index) => `
            <div class="hub-row ${row.you ? 'you' : ''} ${row.place <= 3 ? 'top' + row.place : ''}" style="--i:${index}">
              <b class="rank">${row.place}º</b>
              <span class="pname">${A.esc(row.name)}${row.you ? '<em>VOCÊ</em>' : row.bot ? '<em class="bot">META</em>' : ''}</span>
              <small class="pscore">${row.text}</small>
            </div>`).join('')}
        </div>
        <p class="rank-note">${survival
          ? 'O ranking de sobrevivência é separado e não altera o progresso da campanha. As METAs são simuladas.'
          : !rank.hasName
            ? 'Escolha um nome para aparecer no ranking. Os adversários marcados como META são simulados pelo jogo.'
            : hasYou
              ? 'Seu nome aparece no ranking de todos os jogos. As METAs são simuladas — não são jogadores reais.'
              : 'Nome salvo! Jogue uma partida para entrar no ranking. As METAs são simuladas.'}</p>`;
    } else {
      body = entries.length
        ? entries.map(entry => `
          <div class="hub-row">
            <b>${entry.text}</b>
            <span>${entry.message}</span>
            <small>${modeName(entry.mode)} · ${new Date(entry.at).toLocaleDateString('pt-BR')}</small>
          </div>`).join('')
        : '<p class="hub-empty">Nenhuma partida registrada ainda.</p>';
    }

    overlay.innerHTML = `
      <div class="box hub">
        <div class="hub-head">
          <div class="bigico">${meta.icon}</div>
          <div class="hub-title"><span class="hub-cat">${meta.name}</span><h2>${title}</h2></div>
        </div>
        <div class="hub-list">${body}</div>
        <div class="ov-actions">
          <button class="btn" id="hubBack" type="button">← Voltar ao menu</button>
          ${kind === 'history' && entries.length ? '<button class="btn ghost" id="hubClear" type="button">Apagar histórico</button>' : ''}
        </div>
      </div>`;

    const nameInput = $('rankName');
    if (nameInput) {
      const saveName = () => {
        const name = A.player.set(nameInput.value);
        nameInput.value = name;
        A.sfx('coin');
        A.fx.pop(nameInput);
        setTimeout(() => showInfoPanel('ranking'), 120);
      };
      $('rankNameSave').onclick = saveName;
      nameInput.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          saveName();
        }
      });
    }

    overlay.querySelectorAll('[data-rank-scope]').forEach(button => {
      button.onclick = () => showInfoPanel('ranking', button.dataset.rankScope);
    });

    $('hubBack').onclick = showStart;
    const clear = $('hubClear');
    if (clear) clear.onclick = () => {
      A.gameHistory.clear(gameId);
      showInfoPanel('history');
    };
  }

  /* ---------------------------------------------------------------------------
     TELA DE FIM DE JOGO
     Mostra recorde, botão de jogar de novo e link para a home.
     --------------------------------------------------------------------------- */
  function showOver(message, score, newBest, best) {
    overlay.hidden = false;
    const story = lastStart.mode === 'story';
    const survival = lastStart.mode === 'survival';
    const econ = A.economy && A.economy.isEnabled(gameId) ? A.economy.currency(gameId) : null;
    const gain = econ ? A.economy.lastGain(gameId) : 0;
    const balance = econ ? A.economy.balance(gameId) : 0;
    const econHTML = econ ? `
      <div class="ov-econ" style="--econ-accent:${econ.accent}">
        <span class="ov-econ-ico">${econ.icon}</span>
        <span class="ov-econ-copy"><small>${econ.name}</small><b>${balance}</b></span>
        ${gain ? `<em>+${gain}</em>` : ''}
        <span class="ov-econ-actions">
          <button class="btn ghost" id="overShop" type="button">🛒 Loja</button>
          <button class="btn ghost" id="overQuests" type="button">🏆 Desafios</button>
        </span>
      </div>` : '';
    overlay.innerHTML = `
      <div class="box">
        ${newBest ? '<span class="badge">NOVO RECORDE!</span>' : ''}
        <h2>${message}</h2>
        <div class="sc">${score}</div>
        <p>${survival ? 'Recorde de sobrevivência' : 'Recorde'}: ${best == null ? '–' : best}</p>
        ${econHTML}
        <div class="ov-actions">
          <button class="btn" id="again" type="button">↻ ${story ? 'Repetir fase' : 'Jogar de novo'}</button>
          <button class="btn ghost" id="overMenu" type="button">☰ Menu do jogo</button>
        </div>
        <a class="btn ghost" href="index.html">Mais jogos</a>
      </div>`;
    $('again').onclick = () => start();
    $('overMenu').onclick = returnToHub;
    const overShop = $('overShop');
    if (overShop) overShop.onclick = () => A.economy?.open(gameId, 'shop');
    const overQuests = $('overQuests');
    if (overQuests) overQuests.onclick = () => A.economy?.open(gameId, 'quests');

    if (newBest) setTimeout(() => A.fx.confetti(190, true), 140);
    else A.fx.shake($('frame'));
  }

  /* ---------------------------------------------------------------------------
     CARREGAMENTO SOB DEMANDA
     O script do jogo só é baixado quando o jogador começa a jogar.
     Isso deixa a home mais leve.
     --------------------------------------------------------------------------- */
  function loadGameScript() {
    return new Promise((resolve, reject) => {
      if (A.games[gameId]) return resolve();

      const script = document.createElement('script');
      script.src = 'js/games/' + meta.file + '.js';
      script.onload = () => A.games[gameId]
        ? resolve()
        : reject(new Error('jogo não registrado'));
      script.onerror = () => reject(new Error('arquivo não encontrado'));
      document.head.appendChild(script);
    });
  }

  /* ---------------------------------------------------------------------------
     TUTORIAL INTERATIVO
     Aparece só na primeira partida de cada jogo (flag arc:tut:<id>). O jogo
     fica pausado por baixo; cada toque em "Próximo" avança um passo curto.
     --------------------------------------------------------------------------- */
  const tutorialKey = () => 'tut:' + gameId;

  function maybeShowTutorial(activeKit) {
    const steps = manifest && Array.isArray(manifest.tutorial) ? manifest.tutorial : [];
    if (!steps.length || A.store.get(tutorialKey(), false)) return;
    if (activeKit) activeKit.paused = true;

    let step = 0;
    const layer = A.el('div', 'tut-layer');
    layer.innerHTML = `
      <div class="tut-spot" data-tut-spot hidden></div>
      <div class="tut-card" role="dialog" aria-modal="true" aria-labelledby="tutTitle">
        <span class="tut-tag">TUTORIAL RÁPIDO</span>
        <div class="tut-ico">${meta.icon}</div>
        <h2 id="tutTitle">${meta.name}</h2>
        <p data-tut-text></p>
        <div class="tut-dots" data-tut-dots></div>
        <div class="tut-actions">
          <button class="btn ghost" data-tut-skip type="button">Pular</button>
          <button class="btn" data-tut-next type="button">Próximo</button>
        </div>
      </div>`;
    document.body.appendChild(layer);
    requestAnimationFrame(() => layer.classList.add('show'));

    const text = layer.querySelector('[data-tut-text]');
    const dots = layer.querySelector('[data-tut-dots]');
    const nextBtn = layer.querySelector('[data-tut-next]');
    const spot = layer.querySelector('[data-tut-spot]');
    let releaseFocus = A.trapFocus(layer, { initial: nextBtn });

    /* Destaca um elemento da tela (campo opcional `alvo` do manifesto).
       Sem alvo, o tutorial continua centralizado como antes. */
    function paintSpotlight(target) {
      const element = target ? document.querySelector(target) : null;
      if (!element) {
        layer.classList.remove('spotlight');
        spot.hidden = true;
        return;
      }
      const rect = element.getBoundingClientRect();
      layer.classList.add('spotlight');
      spot.hidden = false;
      spot.style.left = Math.max(4, rect.left - 6) + 'px';
      spot.style.top = Math.max(4, rect.top - 6) + 'px';
      spot.style.width = Math.max(24, rect.width + 12) + 'px';
      spot.style.height = Math.max(24, rect.height + 12) + 'px';
    }

    function currentStep() {
      const raw = steps[step];
      return typeof raw === 'string' ? { texto: raw } : (raw || { texto: '' });
    }

    const onResize = () => paintSpotlight(currentStep().alvo);
    addEventListener('resize', onResize);

    function paint() {
      const current = currentStep();
      text.textContent = current.texto;
      dots.innerHTML = steps.map((_, index) =>
        '<i class="' + (index === step ? 'on' : '') + '"></i>').join('');
      nextBtn.textContent = step === steps.length - 1 ? 'Começar' : 'Próximo';
      paintSpotlight(current.alvo);
      A.sfx('click');
    }

    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        finish();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        advance();
      }
    }

    function finish() {
      removeEventListener('keydown', onKey, true);
      removeEventListener('resize', onResize);
      if (releaseFocus) { releaseFocus(); releaseFocus = null; }
      A.store.set(tutorialKey(), true);
      layer.classList.remove('show');
      setTimeout(() => layer.remove(), 220);
      if (activeKit && !activeKit.dead) activeKit.paused = false;
      A.sfx('click');
    }

    function advance() {
      step++;
      if (step >= steps.length) finish();
      else paint();
    }

    layer.querySelector('[data-tut-skip]').onclick = finish;
    nextBtn.onclick = advance;
    addEventListener('keydown', onKey, true);
    paint();
  }

  /* ---------------------------------------------------------------------------
     INÍCIO / REINÍCIO
     Destrói o kit anterior, limpa o palco e cria um novo kit.
     --------------------------------------------------------------------------- */
  function start(options) {
    if (options && options.mode) lastStart = { mode: options.mode };

    const isRevive = !!(options && options.revive);
    const session = Object.assign({ mode: 'quick' }, lastStart);
    if (session.mode === 'story' && !storyGame) session.mode = 'quick';
    if (session.mode === 'story' && options && options.resetStory) A.story.reset(gameId);
    lastStart = { mode: session.mode };

    const config = A.getGameConfig(gameId);
    if (session.mode === 'championship') config.tournament = true;
    if (session.mode === 'duo') config.players = 2;

    /* Sobrevivência é uma fase única, sem save de campanha. Jogos que já têm
       dificuldade própria não recebem o multiplicador global de ritmo. */
    const survival = session.mode === 'survival';
    const nativeDifficulty = !!(A.features[gameId] && A.features[gameId].difficulty);
    const diffScale = nativeDifficulty ? 1 : ({ easy: 0.88, normal: 1, hard: 1.12 }[config.difficulty] || 1);

    loadGameScript().then(() => {
      if (kit) kit.destroy();

      closeSettings();
      overlay.hidden = true;
      stageFocused = true;
      stage.innerHTML = '';
      padHost.innerHTML = '';
      pausedByUser = false;
      pauseBadge = null;
      $('pause').textContent = '⏸';
      applyScene();

      /* Ativa o contexto de som/configuração deste jogo. */
      A.activeGame = gameId;
      A.applyActiveConfig();
      A.activeConfig = config;

      /* Superfície de jogo para categorias de tabuleiro leve (puzzle, palavras,
         reflexos e esportes). Cartas e tabuleiro já têm a própria mesa; arcade
         usa o palco inteiro para o canvas. */
      let surface = stage;
      if (!['cartas', 'tabuleiro', 'arcade'].includes(meta.cat)) {
        surface = document.createElement('div');
        surface.className = 'game-surface';
        surface.dataset.cat = meta.cat;
        surface.dataset.game = gameId;
        stage.appendChild(surface);
      }

      kit = A.createKit({
        id: gameId,
        stage: surface,
        padHost,
        config,
        story: session.mode === 'story',
        mode: session.mode,
        survival,
        diffScale,
        phaseGate: showPhaseGate,
        onRevive: () => start({ revive: true }),
        setScore: hud.setScore,
        setBest: hud.setBest,
        popScore: hud.popScore,
        showOver
      });

      kit.setBest();
      kit.setScore(0);
      A.pushRecent(gameId);
      A.ui?.refresh?.();
      if (!isRevive && A.economy) A.economy.begin(gameId);
      A.sfx('click');

      try {
        A.games[gameId](kit);
        maybeShowTutorial(kit);
      } catch (error) {
        console.error(error);
        stage.innerHTML = '<p class="msg">Ops! Erro ao iniciar o jogo.</p>';
      }
    }).catch(error => {
      console.error(error);
      stage.innerHTML = '<p class="msg">Erro: ' + error.message + '</p>';
    });
  }

  function showPhaseGate(info) {
    overlay.hidden = false;
    overlay.innerHTML = `
      <div class="box hub phase-gate">
        <span class="badge">FASE CONCLUÍDA</span>
        <div class="bigico">${meta.icon}</div>
        <h2>Fase ${info.level} de ${info.total}!</h2>
        <p>${info.subtitle || 'Próxima fase liberada.'}</p>
        <div class="hub-progress"><i style="width:${Math.round(info.level / info.total * 100)}%"></i></div>
        <div class="ov-actions">
          <button class="btn" id="nextPhase" type="button">▶ Próxima fase</button>
          <button class="btn ghost" id="phaseMenu" type="button">☰ Menu do jogo</button>
        </div>
      </div>`;
    $('nextPhase').onclick = () => {
      overlay.hidden = true;
      info.onNext();
    };
    $('phaseMenu').onclick = returnToHub;
  }

  function returnToHub() {
    closeSettings();
    if (kit) kit.destroy();
    kit = null;
    pausedByUser = false;
    pauseBadge = null;
    stageFocused = false;
    $('pause').textContent = '⏸';
    stage.innerHTML = '';
    padHost.innerHTML = '';
    showStart();
  }

  /* ---------------------------------------------------------------------------
     SAIR DA PARTIDA COM AVISO ANIMADO
     Em vez de um confirm() seco, mostramos um cartão com entrada suave,
     ícone flutuante e duas opções claras. O jogo fica pausado enquanto o
     aviso está aberto, então nenhuma fase é perdida por acidente.
     --------------------------------------------------------------------------- */
  let leaveLayer = null;

  function gameRunning() {
    return !!(kit && !kit.dead);
  }

  function confirmLeave(options) {
    if (leaveLayer) return;
    A.sfx('click');

    const wasPaused = kit ? kit.paused : false;
    if (kit) kit.paused = true;

    const layer = A.el('div', 'leave-layer');
    layer.innerHTML = `
      <div class="leave-card" role="dialog" aria-modal="true" aria-labelledby="leaveTitle">
        <div class="leave-ico">${options.icon || '🚪'}</div>
        <span class="leave-tag">${options.tag || 'UM INSTANTE'}</span>
        <h2 id="leaveTitle">${options.title || 'Abandonar a fase?'}</h2>
        <p>${options.text || 'A fase atual será abandonada. O progresso das fases concluídas continua salvo.'}</p>
        <div class="leave-actions">
          <button class="btn" id="leaveStay" type="button">${options.stay || 'Continuar jogando'}</button>
          <button class="btn ghost leave-go" id="leaveGo" type="button">${options.go || 'Sair para a home'}</button>
        </div>
      </div>`;
    const host = document.fullscreenElement || document.body;
    host.appendChild(layer);
    leaveLayer = layer;
    requestAnimationFrame(() => layer.classList.add('show'));
    const releaseFocus = A.trapFocus(layer, { initial: layer.querySelector('#leaveStay') });

    const remove = () => {
      layer.classList.remove('show');
      setTimeout(() => {
        layer.remove();
        if (leaveLayer === layer) leaveLayer = null;
      }, 280);
    };

    function cleanup() {
      removeEventListener('keydown', onKey, true);
      releaseFocus();
    }
    function stay() {
      cleanup();
      if (kit && !wasPaused && !kit.dead) kit.paused = false;
      remove();
    }

    layer.querySelector('#leaveStay').onclick = stay;
    layer.querySelector('#leaveGo').onclick = () => {
      cleanup();
      A.sfx('click');
      remove();
      setTimeout(() => { if (options.onGo) options.onGo(); }, 120);
    };
    layer.addEventListener('click', event => {
      if (event.target === layer) stay();
    });

    function onKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        stay();
      }
    }
    addEventListener('keydown', onKey, true);
    setTimeout(() => layer.querySelector('#leaveStay')?.focus({ preventScroll: true }), 80);
  }

  function requestHome(href) {
    const target = href || 'index.html';
    if (!gameRunning()) {
      location.href = target;
      return;
    }
    confirmLeave({
      icon: '🏠',
      tag: 'SAINDO DA MESA',
      title: 'Voltar para a home?',
      text: 'A fase em andamento será abandonada. Seu progresso salvo e suas moedas continuam intactos.',
      stay: 'Continuar jogando',
      go: 'Sair para a home',
      onGo: () => { location.href = target; }
    });
  }

  /* Sempre que alguém tentar sair para a home durante uma partida, pedimos
     confirmação — inclusive pelos atalhos do menu, logo e dock. */
  document.addEventListener('click', event => {
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (!/^(\.\/)?index\.html(?:#.*)?$/.test(href)) return;
    if (!gameRunning() || leaveLayer) return;
    event.preventDefault();
    requestHome(href);
  }, true);

  /* ---------------------------------------------------------------------------
     PAUSA
     O loop do kit para enquanto pausado. A aba escondida pausa sozinha; ao
     voltar, retoma apenas se o jogador não tiver pausado manualmente.
     --------------------------------------------------------------------------- */
  const pauseBtn = $('pause');

  function updatePauseUI() {
    const paused = !!(kit && kit.paused && !kit.dead);
    pauseBtn.textContent = paused ? '▶' : '⏸';
    pauseBtn.setAttribute('aria-label', paused ? 'Continuar jogo' : 'Pausar jogo');

    if (paused) {
      if (!pauseBadge) {
        const pauseEcon = A.economy && A.economy.isEnabled(gameId) ? A.economy.currency(gameId) : null;
        const pauseWallet = pauseEcon
          ? `<span class="pause-wallet" style="--econ-accent:${pauseEcon.accent}"><i>${pauseEcon.icon}</i><b>${A.economy.balance(gameId)}</b><small>${pauseEcon.name}</small></span>`
          : '';
        pauseBadge = A.el('div', 'pause-badge',
          '<b>PAUSADO</b>' + pauseWallet +
          '<div class="pause-actions">' +
          '<button class="btn" id="pauseResume" type="button" title="Continuar" aria-label="Continuar">▶</button>' +
          '<button class="btn ghost" id="pauseSettings" type="button" title="Ajustes" aria-label="Ajustes">⚙</button>' +
          (A.economy && A.economy.isEnabled(gameId) ? '<button class="btn ghost" id="pauseShop" type="button" title="Loja do jogo" aria-label="Loja do jogo">' + A.economy.currencyIcon(gameId) + '</button>' : '') +
          (A.economy && A.economy.isEnabled(gameId) ? '<button class="btn ghost" id="pauseQuests" type="button" title="Desafios do jogo" aria-label="Desafios do jogo">🏆</button>' : '') +
          '<button class="btn ghost" id="pauseRestart" type="button" title="Reiniciar" aria-label="Reiniciar">↻</button>' +
          '<button class="btn ghost" id="pauseMenu" type="button" title="Menu do jogo" aria-label="Menu do jogo">☰</button>' +
          '<button class="btn ghost" id="pauseHome" type="button" title="Início" aria-label="Início">🏠</button>' +
          '</div>', stage);
        pauseBadge.querySelector('#pauseResume').onclick = event => {
          event.stopPropagation();
          setPaused(false, true);
        };
        pauseBadge.querySelector('#pauseSettings').onclick = event => {
          event.stopPropagation();
          openSettings();
        };
        const pauseShop = pauseBadge.querySelector('#pauseShop');
        if (pauseShop) pauseShop.onclick = event => {
          event.stopPropagation();
          A.economy?.open(gameId, 'shop');
        };
        const pauseQuests = pauseBadge.querySelector('#pauseQuests');
        if (pauseQuests) pauseQuests.onclick = event => {
          event.stopPropagation();
          A.economy?.open(gameId, 'quests');
        };
        pauseBadge.querySelector('#pauseRestart').onclick = event => {
          event.stopPropagation();
          start();
        };
        pauseBadge.querySelector('#pauseMenu').onclick = event => {
          event.stopPropagation();
          confirmLeave({
            icon: '☰',
            tag: 'MENU DO JOGO',
            title: 'Voltar ao menu do jogo?',
            text: 'A fase em andamento será abandonada. As fases concluídas continuam salvas.',
            stay: 'Continuar jogando',
            go: 'Voltar ao menu',
            onGo: returnToHub
          });
        };
        pauseBadge.querySelector('#pauseHome').onclick = event => {
          event.stopPropagation();
          requestHome('index.html');
        };
      }
      pauseBadge.classList.add('show');
    } else if (pauseBadge) {
      pauseBadge.classList.remove('show');
    }
  }

  function setPaused(value, byUser) {
    if (!kit || kit.dead) return;
    if (byUser) pausedByUser = value;
    kit.paused = value;
    updatePauseUI();
    if (value) A.sfx('click');
  }

  function togglePause() {
    if (!kit || kit.dead || !overlay.hidden || leaveLayer) return;
    setPaused(!kit.paused, true);
  }

  pauseBtn.onclick = togglePause;

  /* ---------------------------------------------------------------------------
     BOTÕES DO HUD: pausa e tela cheia.
     Ajustes, som, reinício e menu ficam centralizados no menu de pausa, para
     não repetir os mesmos comandos no HUD e nas telas do jogo.
     --------------------------------------------------------------------------- */
  $('full').onclick = () => {
    const frame = $('frame');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (frame.requestFullscreen) frame.requestFullscreen();
  };

  const homeBtn = $('home');
  if (homeBtn) homeBtn.onclick = () => requestHome('index.html');

  /* Pausa o jogo quando a aba fica em segundo plano. */
  document.addEventListener('visibilitychange', () => {
    if (!kit || kit.dead) return;
    if (document.hidden) {
      kit.paused = true;
      updatePauseUI();
    } else if (!pausedByUser) {
      kit.paused = false;
      updatePauseUI();
    }
  });

  /* ---------------------------------------------------------------------------
     CAPTURA DO TECLADO NO PALCO
     Enquanto uma partida está ativa e o jogador clicou na moldura do jogo, as
     setas e o espaço NÃO podem rolar a página. Isso vale para todos os jogos,
     inclusive os que leem o teclado direto do kit (como o Pong), que não passam
     por K.onKey. Clicar fora da moldura devolve a rolagem normal ao navegador,
     então dá para ler a página sem sair da partida.
     --------------------------------------------------------------------------- */
  const frameEl = $('frame');
  const SCROLL_KEYS = new Set([
    'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'Space', ' ', 'PageUp', 'PageDown', 'Home', 'End'
  ]);

  function typingInField(target) {
    if (!target) return false;
    const tag = (target.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  /* Clicar dentro da moldura ativa a captura de teclado do jogo. */
  frameEl.addEventListener('pointerdown', () => { stageFocused = true; }, true);

  /* Clicar em qualquer lugar fora da moldura libera a rolagem por teclado. */
  document.addEventListener('pointerdown', event => {
    if (!frameEl.contains(event.target)) stageFocused = false;
  }, true);

  /* Usa a fase de captura para chegar antes dos handlers do próprio jogo. */
  addEventListener('keydown', event => {
    if (!stageFocused || !gameRunning()) return;
    if (!overlay.hidden || !cfgWrap.hidden || leaveLayer) return;
    if (typingInField(event.target)) return;
    if (!SCROLL_KEYS.has(event.code) && !SCROLL_KEYS.has(event.key)) return;
    event.preventDefault();
  }, { capture: true });

  /* Enter inicia/reinicia; P pausa/continua. */
  addEventListener('keydown', event => {
    if (event.key === 'Enter' && !overlay.hidden && cfgWrap.hidden) {
      const button = overlay.querySelector('button');
      if (button) button.click();
    }
    if ((event.key === 'p' || event.key === 'P') && cfgWrap.hidden) {
      togglePause();
    }
  });

  /* ---------------------------------------------------------------------------
     SUGESTÕES DA MESMA CATEGORIA
     Até 6 jogos aleatórios, com animação em cascata nos cards.
     --------------------------------------------------------------------------- */
  const related = A.shuffle(
    A.catalog.filter(game => game.cat === meta.cat && game.id !== gameId)
  ).slice(0, 6);

  $('rel').innerHTML = related.map((game, index) => `
    <a class="card" style="--h:${A.hue(game.id)};--i:${index}" href="game.html?g=${game.id}">
      <div class="thumb"><span class="ico">${game.icon}</span></div>
      <div class="meta"><b>${game.name}</b></div>
    </a>`).join('');

  /* ---------------------------------------------------------------------------
     MICROANIMAÇÕES AUTOMÁTICAS
     Jogos feitos com DOM (tabuleiros, cartas, células) não precisam chamar
     nada manualmente: o MutationObserver detecta mudanças e aplica o "pop".
     --------------------------------------------------------------------------- */
  const lastFx = new WeakMap();

  const animateNode = element => {
    if (!element || element.nodeType !== 1) return;
    const now = performance.now();
    if (now - (lastFx.get(element) || 0) < 80) return;
    lastFx.set(element, now);
    A.fx.pop(element);
  };

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        const parent = mutation.target.parentElement;
        if (parent && parent.matches('.cellb,.pcard,.rl-b,.rl-h')) animateNode(parent);
      } else if (mutation.type === 'childList') {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;
          if (node.matches('.cellb,.pcard')) animateNode(node);
          node.querySelectorAll && node.querySelectorAll('.cellb,.pcard').forEach(animateNode);
        });
      } else if (mutation.type === 'attributes') {
        const target = mutation.target;
        if (target.matches('.cellb,.rl-b')) animateNode(target);
      }
    }
  });

  observer.observe(stage, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['style']
  });

  /* A bolsa avisa quando uma fase foi liberada por item (Pular Fase). */
  document.addEventListener('arcadia:refresh-hub', () => {
    if (gameRunning()) returnToHub();
    else showStart();
  });

  /* Abre a tela inicial. O jogo só começa quando o jogador clica em JOGAR. */
  showStart();
})();
