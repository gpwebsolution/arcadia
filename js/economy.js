/* =============================================================================
   ARCADIA — ECONOMIA POR JOGO (economy.js)
   -----------------------------------------------------------------------------
   Cada jogo tem a SUA própria carteira de moedas, loja e desafios. Você ganha
   moedas jogando aquele jogo e só pode gastá-las nele. Jogos sem configuração
   aqui continuam usando apenas recordes/ranking.

   Tudo é salvo em localStorage com o prefixo "arc:econ:<id>".
   ============================================================================= */
(function () {
  'use strict';

  const A = window.Arcadia;
  if (!A) return;

  const store = A.store;
  const LOGO = 'images/gpweb.webp';
  const PREFIX = 'econ:';

  /* ---------------------------------------------------------------------------
     CATÁLOGO DE TEMAS (cosméticos) — cada compra muda a mesa/cenário do jogo.
     --------------------------------------------------------------------------- */
  const THEMES = [
    { id: 'default', name: 'Clássico', cost: 0, a: '#24356f', b: '#070a1a', accent: '#7c5cff', desc: 'Mesa escura com brilho azul.' },
    { id: 'neon', name: 'Neon', cost: 120, a: '#0e7d74', b: '#04201f', accent: '#22e3c3', desc: 'Verde neon com detalhes ciano.' },
    { id: 'gold', name: 'Ouro', cost: 220, a: '#8a6414', b: '#2a1a05', accent: '#ffd23f', desc: 'Mesa de ouro com brilho quente.' },
    { id: 'ruby', name: 'Rubi', cost: 320, a: '#8c1230', b: '#2a050d', accent: '#ff4d8d', desc: 'Vermelho profundo de cassino.' }
  ];

  /* ---------------------------------------------------------------------------
     JOGOS COM ECONOMIA PRÓPRIA
     A maioria do catálogo tem carteira própria. Cada jogo recebe uma moeda
     temática (nome, ícone e cor) para reforçar a identidade — nada de uma única
     moeda global genérica.
     --------------------------------------------------------------------------- */
  const ENABLED = new Set((A.catalog || []).map(game => game.id));

  const CURRENCY = {
    /* cartas & sorte */
    blackjack: { name: 'Fichas de 21', icon: '🂡', accent: '#ff4d6d' },
    war: { name: 'Medalhas de Guerra', icon: '🎖️', accent: '#ffb020' },
    hilo: { name: 'Fichas Hi-Lo', icon: '🔼', accent: '#4c7dff' },
    slots: { name: 'Fichas do Cassino', icon: '🎰', accent: '#ffd23f' },
    pig: { name: 'Bolotas', icon: '🌰', accent: '#ff9f43' },
    coinflip: { name: 'Moedas da Sorte', icon: '🪙', accent: '#ffd23f' },
    roulette: { name: 'Fichas da Roleta', icon: '🎡', accent: '#ff4d6d' },
    dados: { name: 'Dados de Ouro', icon: '🎲', accent: '#ffd23f' },
    solitaire: { name: 'Moedas de Paciência', icon: '🃏', accent: '#3ddc84' },
    /* tabuleiro */
    chess: { name: 'Coronéis', icon: '♞', accent: '#c9a227' },
    tictactoe: { name: 'Cruzes', icon: '⭕', accent: '#22e3c3' },
    connect4: { name: 'Discos', icon: '🔴', accent: '#ff4d6d' },
    reversi: { name: 'Pedras', icon: '⚫', accent: '#8fa3c8' },
    mastermind: { name: 'Pinos', icon: '🔐', accent: '#b05cff' },
    rps: { name: 'Emblemas', icon: '✂️', accent: '#ff9f43' },
    battleship: { name: 'Âncoras', icon: '⚓', accent: '#4c7dff' },
    mancala: { name: 'Sementes', icon: '🥜', accent: '#d9a520' },
    /* puzzle */
    '2048': { name: 'Cubos', icon: '🔢', accent: '#ffb020' },
    minesweeper: { name: 'Bandeiras', icon: '🚩', accent: '#ff4d6d' },
    memory: { name: 'Pares', icon: '🃏', accent: '#b05cff' },
    slide15: { name: 'Peças', icon: '🔲', accent: '#4c7dff' },
    lights: { name: 'Lâmpadas', icon: '💡', accent: '#ffd23f' },
    flood: { name: 'Gotas', icon: '🌊', accent: '#22b8ff' },
    hanoi: { name: 'Discos de Hanói', icon: '🗼', accent: '#ff9f43' },
    pegs: { name: 'Pinos', icon: '📍', accent: '#ff4d6d' },
    sudoku: { name: 'Números', icon: '🧮', accent: '#3ddc84' },
    match3: { name: 'Doces', icon: '🍬', accent: '#ff4d8d' },
    colorsort: { name: 'Frascos', icon: '🧪', accent: '#22e3c3' },
    sokoban: { name: 'Caixas', icon: '📦', accent: '#d9a520' },
    wordsearch: { name: 'Letras', icon: '🔎', accent: '#4c7dff' }
  };

  const CATEGORY_CURRENCY = {
    cartas: 'Fichas', tabuleiro: 'Moedas de mesa', puzzle: 'Gemas',
    arcade: 'Moedas', mente: 'Moedas', reflexo: 'Moedas', esportes: 'Moedas'
  };

  const CHALLENGES = [
    { id: 'play3', title: 'Aquecimento', desc: 'Jogue 3 partidas', metric: 'plays', target: 3, reward: 50, icon: '🎮' },
    { id: 'play10', title: 'Dedicado', desc: 'Jogue 10 partidas', metric: 'plays', target: 10, reward: 120, icon: '🔥' },
    { id: 'earn400', title: 'Colecionador', desc: 'Ganhe 400 moedas neste jogo', metric: 'earned', target: 400, reward: 180, icon: '💎' }
  ];

  /* Melhorias compradas só com as moedas do próprio jogo (100% grátis). */
  const UPGRADES = [
    { id: 'gain10', name: 'Renda +10%', icon: '📈', cost: 180, mult: .10, desc: 'Aumenta em 10% as moedas ganhas neste jogo.' },
    { id: 'record12', name: 'Bônus de recorde', icon: '🏅', cost: 260, record: 12, desc: '+12 moedas extras sempre que você bater um recorde.' },
    { id: 'luck6', name: 'Trevo do jogo', icon: '🍀', cost: 340, flat: 6, desc: '+6 moedas em toda partida concluída.' },
    { id: 'gain25', name: 'Renda +25%', icon: '🚀', cost: 520, mult: .25, requires: 'gain10', desc: 'Aumenta em 25% as moedas ganhas neste jogo.' }
  ];

  const lastGains = {};
  const meta = id => (A.catalog || []).find(game => game.id === id) || { id, name: id, icon: '🎮', cat: 'arcade' };

  function currency(id) {
    const manifest = A.manifestFor && A.manifestFor(id);
    if (manifest && manifest.loja && manifest.loja.moeda) {
      const moeda = manifest.loja.moeda;
      return {
        name: moeda.nome,
        icon: moeda.icone,
        accent: moeda.cor || 'hsl(' + (A.hue ? A.hue(id) : 260) + ' 85% 62%)'
      };
    }
    const custom = CURRENCY[id];
    if (custom) return custom;
    const m = meta(id);
    const base = CATEGORY_CURRENCY[m.cat] || 'Moedas';
    return {
      name: base + ' de ' + m.name,
      icon: m.icon,
      accent: 'hsl(' + (A.hue ? A.hue(id) : 260) + ' 85% 62%)'
    };
  }

  function currencyName(id) { return currency(id).name; }
  function currencyIcon(id) { return currency(id).icon; }
  function isEnabled(id) { return ENABLED.has(id); }

  function read(id) {
    const saved = store.get(PREFIX + id, null);
    const base = {
      versao: 2,
      coins: 0,
      earned: 0,
      plays: 0,
      best: null,
      owned: ['default'],
      theme: 'default',
      claims: [],
      upgrades: [],
      items: [],
      equipped: {},
      achievements: [],
      metrics: {},
      daily: { date: '', plays: 0, wins: 0, claimed: false, streak: 0, lastClaim: '' }
    };
    if (!saved || typeof saved !== 'object') return base;
    return Object.assign(base, saved, {
      owned: Array.isArray(saved.owned) && saved.owned.length ? saved.owned : ['default'],
      claims: Array.isArray(saved.claims) ? saved.claims : [],
      upgrades: Array.isArray(saved.upgrades) ? saved.upgrades : [],
      items: Array.isArray(saved.items) ? saved.items : [],
      achievements: Array.isArray(saved.achievements) ? saved.achievements : [],
      equipped: saved.equipped && typeof saved.equipped === 'object' ? saved.equipped : {},
      metrics: saved.metrics && typeof saved.metrics === 'object' ? saved.metrics : {},
      daily: Object.assign(
        { date: '', plays: 0, wins: 0, claimed: false, streak: 0, lastClaim: '' },
        saved.daily && typeof saved.daily === 'object' ? saved.daily : {}
      )
    });
  }

  /* ---------------------------------------------------------------------------
     LOJA PRÓPRIA DO JOGO (manifesto)
     --------------------------------------------------------------------------- */
  function manifestFor(id) {
    return A.manifestFor ? A.manifestFor(id) : null;
  }

  function shopFor(id) {
    const manifest = manifestFor(id);
    return manifest && manifest.loja ? manifest.loja : null;
  }

  function gameItems(id) {
    const shop = shopFor(id);
    return shop && Array.isArray(shop.itens) ? shop.itens : [];
  }

  function gameItem(id, itemId) {
    return gameItems(id).find(item => item.id === itemId) || null;
  }

  function owns(id, itemId) {
    return read(id).items.includes(itemId);
  }

  function equipped(id, type) {
    const state = read(id);
    if (state.equipped && state.equipped[type]) return state.equipped[type];
    if (type === 'tema' && id === 'solitaire') return currentThemeId(id);
    return null;
  }

  function equip(id, type, itemId) {
    const state = read(id);
    state.equipped[type] = itemId;
    write(id, state);
    if (type === 'tema' && id === 'solitaire') store.set('sol:deck', itemId);
    applyTheme(id);
    refresh(id);
    return { ok: true, msg: 'Item equipado!' };
  }

  function buyItem(id, itemId) {
    const item = gameItem(id, itemId);
    if (!item) return { ok: false, msg: 'Item inválido.' };
    if (owns(id, itemId)) {
      return equip(id, item.tipo, itemId);
    }
    if (!spend(id, item.custo)) return { ok: false, msg: 'Moedas insuficientes.' };
    const state = read(id);
    state.items = state.items.concat(itemId);
    if (item.tipo === 'skin' || item.tipo === 'modo' || item.tipo === 'cenario' || item.tipo === 'tema') {
      state.equipped[item.tipo] = itemId;
    }
    write(id, state);
    if (item.tipo === 'tema' && id === 'solitaire') store.set('sol:deck', itemId);
    A.sfx && A.sfx('win');
    applyTheme(id);
    refresh(id);
    return { ok: true, msg: item.nome + ' desbloqueado!' };
  }

  function upgradeBonus(id) {
    const owned = new Set(read(id).upgrades);
    return UPGRADES.reduce((total, upgrade) => {
      if (!owned.has(upgrade.id)) return total;
      if (upgrade.mult) total.mult += upgrade.mult;
      if (upgrade.flat) total.flat += upgrade.flat;
      if (upgrade.record) total.record += upgrade.record;
      return total;
    }, { mult: 0, flat: 0, record: 0 });
  }

  function write(id, state) { store.set(PREFIX + id, state); }

  function balance(id) { return isEnabled(id) ? read(id).coins : 0; }

  function themesFor(id) {
    if (id === 'solitaire' && Array.isArray(A.cardDecks) && A.cardDecks.length) {
      return A.cardDecks.map(deck => ({
        id: deck.id, name: deck.name, cost: deck.cost, accent: '#ffd23f',
        desc: 'Baralho temático para a Paciência.', deck
      }));
    }
    return THEMES;
  }

  function ownedThemes(id) {
    if (id === 'solitaire') {
      const list = store.get('sol:decks', ['classic']);
      return Array.isArray(list) ? list : ['classic'];
    }
    return read(id).owned;
  }

  function currentThemeId(id) {
    if (id === 'solitaire') return store.get('sol:deck', 'classic');
    return read(id).theme || 'default';
  }

  function currentTheme(id) {
    const list = themesFor(id);
    return list.find(theme => theme.id === currentThemeId(id)) || list[0];
  }

  /* ---------------------------------------------------------------------------
     MENSAGENS
     --------------------------------------------------------------------------- */
  function flash(message, ok) {
    if (!document.body) return;
    const el = document.createElement('div');
    el.className = 'pw-msg' + (ok ? '' : ' bad');
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  /* ---------------------------------------------------------------------------
     GANHAR / GASTAR
     --------------------------------------------------------------------------- */
  function earn(id, amount, reason) {
    if (!isEnabled(id)) return 0;
    const gain = Math.max(0, Math.round(Number(amount) || 0));
    if (!gain) return 0;
    const state = read(id);
    state.coins += gain;
    state.earned += gain;
    write(id, state);
    lastGains[id] = (lastGains[id] || 0) + gain;
    refresh(id);
    if (reason !== 'silent') flash('+' + gain + ' ' + currencyName(id), true);
    return gain;
  }

  function spend(id, amount) {
    const cost = Math.max(0, Math.round(Number(amount) || 0));
    const state = read(id);
    if (state.coins < cost) return false;
    state.coins -= cost;
    write(id, state);
    refresh(id);
    return true;
  }

  function begin(id) {
    if (!isEnabled(id)) return;
    const state = read(id);
    state.plays += 1;
    dailyState(state);
    const unlocked = checkAchievements(id, state);
    write(id, state);
    lastGains[id] = 0;
    refresh(id);
    unlocked.forEach(achievement => flash('🏅 ' + achievement.nome + ' desbloqueada!', true));
  }

  function award(id, info) {
    if (!isEnabled(id)) return 0;
    const state = read(id);
    const score = Math.max(0, Number(info && info.score) || 0);
    const newBest = !!(info && info.newBest);
    const mode = info && info.mode;
    let coins = 6;
    if (newBest) coins += 14;
    if (mode === 'story') coins += 4;
    else if (mode === 'championship') coins += 8;
    if (!(A.lowGames && A.lowGames.has(id))) coins += Math.min(70, Math.round(Math.sqrt(score) * 1.6));
    else if (newBest) coins += 20;
    const bonus = upgradeBonus(id);
    coins = Math.round(coins * (1 + bonus.mult)) + bonus.flat + (newBest ? bonus.record : 0);
    coins = Math.max(3, Math.min(180, coins));
    state.coins += coins;
    state.earned += coins;
    if (A.lowGames && A.lowGames.has(id)) {
      state.best = state.best == null ? score : Math.min(state.best, score);
    } else {
      state.best = Math.max(state.best || 0, score);
    }
    const daily = dailyState(state);
    daily.plays = (daily.plays || 0) + 1;
    if (newBest) {
      state.metrics.recorde = (state.metrics.recorde || 0) + 1;
      daily.wins = (daily.wins || 0) + 1;
    }
    const unlocked = checkAchievements(id, state);
    write(id, state);
    lastGains[id] = coins;
    refresh(id);
    unlocked.forEach(achievement => flash('🏅 ' + achievement.nome + ' desbloqueada!', true));
    flash('+' + coins + ' ' + currencyName(id) + ' por jogar', true);
    return coins;
  }

  function lastGain(id) { return Number(lastGains[id]) || 0; }

  /* ---------------------------------------------------------------------------
     MÉTRICAS, CONQUISTAS E DESAFIO DIÁRIO
     --------------------------------------------------------------------------- */
  const todayKey = () => {
    const now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
  };

  function dailyState(state) {
    const today = todayKey();
    if (state.daily.date !== today) {
      state.daily = {
        date: today,
        plays: 0,
        wins: 0,
        claimed: false,
        streak: state.daily.streak || 0,
        lastClaim: state.daily.lastClaim || ''
      };
    }
    return state.daily;
  }

  function metricValue(id, state, metric) {
    if (metric === 'fase') {
      const story = A.story ? A.story.get(id) : null;
      return story ? story.level : 1;
    }
    if (metric === 'recorde') return state.metrics.recorde || 0;
    if (metric === 'plays') return state.plays || 0;
    if (metric === 'earned') return state.earned || 0;
    return Number(state.metrics[metric]) || 0;
  }

  function checkAchievements(id, state) {
    const manifest = manifestFor(id);
    if (!manifest || !Array.isArray(manifest.conquistas)) return [];
    const unlocked = [];
    manifest.conquistas.forEach(achievement => {
      if (state.achievements.includes(achievement.id)) return;
      if (metricValue(id, state, achievement.metrica) >= achievement.alvo) {
        state.achievements.push(achievement.id);
        unlocked.push(achievement);
      }
    });
    return unlocked;
  }

  function bump(id, metric, amount) {
    if (!isEnabled(id)) return 0;
    const state = read(id);
    const delta = Number(amount == null ? 1 : amount) || 0;
    state.metrics[metric] = (Number(state.metrics[metric]) || 0) + delta;
    const unlocked = checkAchievements(id, state);
    write(id, state);
    refresh(id);
    unlocked.forEach(achievement => flash('🏅 ' + achievement.nome + ' desbloqueada!', true));
    return state.metrics[metric];
  }

  function dailyChallenge(id) {
    const state = read(id);
    dailyState(state);
    const target = 2;
    const value = Math.min(target, state.daily.plays || 0);
    return {
      id: 'daily',
      titulo: 'Partida do dia',
      desc: 'Conclua 2 partidas hoje neste jogo.',
      recompensa: 40,
      alvo: target,
      valor: value,
      concluido: value >= target,
      resgatado: state.daily.claimed,
      streak: state.daily.streak || 0
    };
  }

  function claimDaily(id) {
    const state = read(id);
    const daily = dailyState(state);
    const challenge = dailyChallenge(id);
    if (daily.claimed) return { ok: false, msg: 'Recompensa de hoje já resgatada.' };
    if (!challenge.concluido) return { ok: false, msg: 'Ainda falta progresso no desafio de hoje.' };

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = yesterday.getFullYear() + '-' + String(yesterday.getMonth() + 1).padStart(2, '0') + '-' +
      String(yesterday.getDate()).padStart(2, '0');
    daily.streak = daily.lastClaim === yKey ? (daily.streak || 0) + 1 : 1;
    daily.lastClaim = daily.date;
    daily.claimed = true;
    state.coins += challenge.recompensa;
    state.earned += challenge.recompensa;
    write(id, state);
    A.sfx && A.sfx('win');
    refresh(id);
    return { ok: true, msg: 'Desafio do dia resgatado: +' + challenge.recompensa + ' ' + currencyName(id) };
  }

  function manifestChallenges(id) {
    const manifest = manifestFor(id);
    if (manifest && Array.isArray(manifest.desafios) && manifest.desafios.length) {
      return manifest.desafios.map(challenge => ({
        id: challenge.id,
        title: challenge.titulo,
        desc: challenge.desc,
        metric: challenge.metrica,
        target: challenge.alvo,
        reward: challenge.recompensa,
        icon: '🎯',
        custom: true
      }));
    }
    return CHALLENGES;
  }

  /* ---------------------------------------------------------------------------
     LOJA / DESAFIOS
     --------------------------------------------------------------------------- */
  function buyTheme(id, themeId) {
    const list = themesFor(id);
    const theme = list.find(entry => entry.id === themeId);
    if (!theme) return { ok: false, msg: 'Tema inválido.' };

    const owned = ownedThemes(id);
    if (owned.includes(themeId)) {
      selectTheme(id, themeId);
      return { ok: true, msg: theme.name + ' selecionado!' };
    }
    if (!spend(id, theme.cost)) return { ok: false, msg: 'Moedas insuficientes.' };

    if (id === 'solitaire') {
      const decks = ownedThemes(id);
      store.set('sol:decks', decks.concat(themeId));
      store.set('sol:deck', themeId);
    } else {
      const state = read(id);
      state.owned = state.owned.concat(themeId);
      state.theme = themeId;
      write(id, state);
    }
    A.sfx && A.sfx('win');
    applyTheme(id);
    refresh(id);
    return { ok: true, msg: theme.name + ' desbloqueado!' };
  }

  function selectTheme(id, themeId) {
    if (id === 'solitaire') store.set('sol:deck', themeId);
    else {
      const state = read(id);
      state.theme = themeId;
      write(id, state);
    }
    applyTheme(id);
    refresh(id);
  }

  function buyUpgrade(id, upgradeId) {
    const upgrade = UPGRADES.find(entry => entry.id === upgradeId);
    if (!upgrade) return { ok: false, msg: 'Melhoria inválida.' };
    const state = read(id);
    if (state.upgrades.includes(upgradeId)) return { ok: false, msg: 'Melhoria já comprada.' };
    if (upgrade.requires && !state.upgrades.includes(upgrade.requires)) {
      return { ok: false, msg: 'Compre a melhoria anterior primeiro.' };
    }
    if (!spend(id, upgrade.cost)) return { ok: false, msg: 'Moedas insuficientes.' };
    const fresh = read(id);
    fresh.upgrades = fresh.upgrades.concat(upgradeId);
    write(id, fresh);
    A.sfx && A.sfx('win');
    refresh(id);
    return { ok: true, msg: upgrade.name + ' desbloqueada!' };
  }

  function claim(id, challengeId) {
    const challenge = manifestChallenges(id).find(entry => entry.id === challengeId);
    if (!challenge) return { ok: false, msg: 'Desafio inválido.' };
    const state = read(id);
    if (state.claims.includes(challengeId)) return { ok: false, msg: 'Recompensa já resgatada.' };
    const value = metricValue(id, state, challenge.metric);
    if (value < challenge.target) return { ok: false, msg: 'Ainda falta progresso.' };
    state.claims = state.claims.concat(challengeId);
    state.coins += challenge.reward;
    state.earned += challenge.reward;
    write(id, state);
    A.sfx && A.sfx('win');
    refresh(id);
    return { ok: true, msg: 'Recompensa resgatada!' };
  }

  /* ---------------------------------------------------------------------------
     APARÊNCIA / CENÁRIO
     --------------------------------------------------------------------------- */
  function applyTheme(id) {
    const theme = currentTheme(id);
    const root = document.documentElement;
    if (theme && theme.a) {
      root.style.setProperty('--scene-a', theme.a);
      root.style.setProperty('--scene-b', theme.b);
      root.style.setProperty('--scene-accent', theme.accent);
    }
    if (id === 'solitaire' && theme && theme.deck) store.set('sol:deck', theme.id);
  }

  /* ---------------------------------------------------------------------------
     INTERFACE: pílula no header, modal da loja e desafios
     --------------------------------------------------------------------------- */
  let modal = null;
  let modalGame = null;
  let modalTab = 'shop';
  let pendingBuy = null;
  let pendingTimer = 0;
  let releaseFocus = null;

  /* Itens caros pedem um segundo toque para confirmar. O estado fica só na
     memória: fechar a loja ou trocar de aba cancela a confirmação. */
  function askConfirm(key, cost) {
    if (cost < 300) return false;
    if (pendingBuy === key) {
      pendingBuy = null;
      clearTimeout(pendingTimer);
      return false;
    }
    pendingBuy = key;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(() => { pendingBuy = null; render(); }, 4000);
    return true;
  }

  function clearPending() {
    pendingBuy = null;
    clearTimeout(pendingTimer);
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'pw-wrap';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="pw-card" role="dialog" aria-modal="true" aria-labelledby="econTitle">' +
        '<div class="pw-head">' +
          '<div class="pw-brand"><span class="pw-emblem" data-econ-emblem>🎮</span><div>' +
            '<b id="econTitle" data-econ-title>Loja do jogo</b><small data-econ-sub>Moedas exclusivas deste jogo</small></div></div>' +
          '<div class="pw-wallet"><span data-econ-cur>✦</span> <b data-econ-wallet>0</b></div>' +
          '<button class="pw-x" type="button" aria-label="Fechar">✕</button>' +
        '</div>' +
        '<div class="pw-tabs" role="tablist">' +
          '<button type="button" data-etab="shop" class="on">🛒 Loja</button>' +
          '<button type="button" data-etab="quests">🏆 Desafios</button>' +
          '<button type="button" data-etab="achievements">🏅 Conquistas</button>' +
        '</div>' +
        '<div class="pw-body" data-econ-body></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal) close(); });
    modal.querySelector('.pw-x').onclick = close;
    modal.querySelectorAll('[data-etab]').forEach(button => {
      button.onclick = () => { modalTab = button.dataset.etab; clearPending(); render(); };
    });
    return modal;
  }

  function open(id, tab) {
    if (!isEnabled(id)) return;
    modalGame = id;
    modalTab = tab === 'quests' ? 'quests' : 'shop';
    clearPending();
    ensureModal();
    modal.hidden = false;
    document.body.classList.add('pw-open');
    applyTheme(id);
    render();
    if (releaseFocus) releaseFocus();
    releaseFocus = A.trapFocus(modal);
  }

  function close() {
    if (!modal) return;
    clearPending();
    modal.hidden = true;
    document.body.classList.remove('pw-open');
    if (releaseFocus) { releaseFocus(); releaseFocus = null; }
  }

  function render() {
    if (!modal || modal.hidden || !modalGame) return;
    const id = modalGame;
    const m = meta(id);
    const state = read(id);
    const themes = themesFor(id);
    const owned = ownedThemes(id);
    const selected = currentThemeId(id);

    const cur = currency(id);
    modal.style.setProperty('--econ-accent', cur.accent);
    modal.querySelector('[data-econ-emblem]').textContent = m.icon;
    modal.querySelector('[data-econ-title]').textContent = m.name;
    modal.querySelector('[data-econ-sub]').textContent = cur.name + ' · exclusivas deste jogo';
    modal.querySelector('[data-econ-cur]').textContent = cur.icon;
    modal.querySelectorAll('[data-econ-wallet]').forEach(el => { el.textContent = state.coins; });
    modal.querySelectorAll('[data-etab]').forEach(button => button.classList.toggle('on', button.dataset.etab === modalTab));

    const body = modal.querySelector('[data-econ-body]');
    const customShop = shopFor(id);

    if (modalTab === 'shop') {
      const typeIcons = { skin: '🎨', habilidade: '⚡', modo: '🎮', cenario: '🖼️', tema: '🃏', consumivel: '📦' };
      const typeNames = { skin: 'Visual', habilidade: 'Habilidade', modo: 'Modo', cenario: 'Cenário', tema: 'Tema', consumivel: 'Consumível' };
      const customHTML = customShop ? customShop.itens.map(item => {
        const isOwned = state.items.includes(item.id);
        const isOn = state.equipped[item.tipo] === item.id;
        const typeName = typeNames[item.tipo] || 'Item';
        const key = 'item:' + item.id;
        const missing = Math.max(0, item.custo - state.coins);
        const confirming = pendingBuy === key;
        const action = isOwned
          ? (item.tipo === 'habilidade'
              ? '<button class="pw-use" type="button" disabled>Comprada</button>'
              : '<button class="pw-use" type="button" data-equip-item="' + item.id + '" data-item-type="' + item.tipo + '"' + (isOn ? ' disabled' : '') + '>' + (isOn ? 'Em uso' : 'Usar') + '</button>')
          : missing
            ? '<button class="pw-buy pw-locked" type="button" disabled>Faltam ' + missing + '</button>'
            : '<button class="pw-buy' + (confirming ? ' pw-confirm' : '') + '" type="button" data-buy-item="' + item.id + '">' +
              (confirming ? 'Confirmar? ' : '') + item.custo + ' ' + cur.icon + '</button>';
        const icon = item.preview
          ? '<span class="pw-item-ico preview" style="background:' + item.preview + '">' + (typeIcons[item.tipo] || '✦') + '</span>'
          : '<span class="pw-item-ico">' + (typeIcons[item.tipo] || '✦') + '</span>';
        return '<div class="pw-item' + (isOn ? ' pw-item-on' : '') + '">' +
          icon +
          '<div class="pw-item-copy"><b>' + item.nome + ' <em>' + typeName + '</em></b>' +
          '<small>' + item.desc + '</small></div>' +
          '<div class="pw-item-side">' + action + '</div></div>';
      }).join('') : '';

      const showUpgrades = !customShop;
      const showThemes = !customShop || id === 'solitaire' || state.owned.length > 1;

      const upgradeHTML = showUpgrades ? UPGRADES.map(upgrade => {
        const isOwned = state.upgrades.includes(upgrade.id);
        const locked = upgrade.requires && !state.upgrades.includes(upgrade.requires);
        const requirement = locked ? ' Requer ' + (UPGRADES.find(entry => entry.id === upgrade.requires) || {}).name + '.' : '';
        const key = 'upgrade:' + upgrade.id;
        const missing = Math.max(0, upgrade.cost - state.coins);
        const confirming = pendingBuy === key;
        const action = isOwned
          ? '<button class="pw-use" type="button" disabled>Ativa</button>'
          : locked
            ? '<button class="pw-buy pw-locked" type="button" disabled>Bloqueada</button>'
            : missing
              ? '<button class="pw-buy pw-locked" type="button" disabled>Faltam ' + missing + '</button>'
              : '<button class="pw-buy' + (confirming ? ' pw-confirm' : '') + '" type="button" data-upgrade="' + upgrade.id + '">' +
                (confirming ? 'Confirmar? ' : '') + upgrade.cost + ' ' + cur.icon + '</button>';
        return '<div class="pw-item pw-upg' + (isOwned ? ' pw-item-on' : '') + '">' +
          '<span class="pw-item-ico">' + upgrade.icon + '</span>' +
          '<div class="pw-item-copy"><b>' + upgrade.name + (isOwned ? ' <em>ATIVA</em>' : '') + '</b>' +
          '<small>' + upgrade.desc + requirement + '</small></div>' +
          '<div class="pw-item-side">' + action + '</div></div>';
      }).join('') : '';

      const themeHTML = showThemes ? themes.map(theme => {
        const isOwned = owned.includes(theme.id);
        const isOn = selected === theme.id;
        const mini = theme.deck
          ? '<span class="deck-mini" style="--face:' + theme.deck.face + ';--back:' + theme.deck.back + '"><i></i></span>'
          : '<span class="econ-swatch" style="--a:' + theme.a + ';--b:' + theme.b + ';--c:' + theme.accent + '"></span>';
        const key = 'theme:' + theme.id;
        const missing = Math.max(0, theme.cost - state.coins);
        const confirming = pendingBuy === key;
        const action = isOwned
          ? '<button class="pw-use" type="button" data-use="' + theme.id + '"' + (isOn ? ' disabled' : '') + '>' + (isOn ? 'Em uso' : 'Usar') + '</button>'
          : missing
            ? '<button class="pw-buy pw-locked" type="button" disabled>Faltam ' + missing + '</button>'
            : '<button class="pw-buy' + (confirming ? ' pw-confirm' : '') + '" type="button" data-buy="' + theme.id + '">' +
              (confirming ? 'Confirmar? ' : '') + theme.cost + ' ' + cur.icon + '</button>';
        return '<div class="pw-item' + (isOn ? ' pw-item-on' : '') + '">' +
          '<span class="pw-item-ico">' + mini + '</span>' +
          '<div class="pw-item-copy"><b>' + theme.name + (isOn ? ' <em>ATIVO</em>' : '') + '</b>' +
          '<small>' + (theme.desc || 'Tema visual do jogo.') + '</small></div>' +
          '<div class="pw-item-side">' + action + '</div></div>';
      }).join('') : '';

      body.innerHTML =
        (customHTML ? '<div class="pw-sub">Loja exclusiva · ' + cur.name + '</div>' + customHTML : '') +
        (upgradeHTML ? '<div class="pw-sub">Melhorias permanentes</div>' + upgradeHTML : '') +
        (themeHTML ? '<div class="pw-sub">' + (id === 'solitaire' ? 'Baralhos' : 'Temas') + '</div>' + themeHTML : '');

      body.querySelectorAll('[data-buy-item]').forEach(button => {
        button.onclick = () => {
          const item = customShop && customShop.itens.find(entry => entry.id === button.dataset.buyItem);
          if (item && askConfirm('item:' + item.id, item.custo)) return render();
          const result = buyItem(id, button.dataset.buyItem);
          flash(result.msg, result.ok);
          render();
        };
      });
      body.querySelectorAll('[data-equip-item]').forEach(button => {
        button.onclick = () => {
          const result = equip(id, button.dataset.itemType, button.dataset.equipItem);
          flash(result.msg, result.ok);
          render();
        };
      });
      body.querySelectorAll('[data-upgrade]').forEach(button => {
        button.onclick = () => {
          const upgrade = UPGRADES.find(entry => entry.id === button.dataset.upgrade);
          if (upgrade && askConfirm('upgrade:' + upgrade.id, upgrade.cost)) return render();
          const result = buyUpgrade(id, button.dataset.upgrade);
          flash(result.msg, result.ok);
          render();
        };
      });
      body.querySelectorAll('[data-buy]').forEach(button => {
        button.onclick = () => {
          const theme = themes.find(entry => entry.id === button.dataset.buy);
          if (theme && askConfirm('theme:' + theme.id, theme.cost)) return render();
          const result = buyTheme(id, button.dataset.buy);
          flash(result.msg, result.ok);
          if (result.ok) applyTheme(id);
          render();
        };
      });
      body.querySelectorAll('[data-use]').forEach(button => {
        button.onclick = () => { selectTheme(id, button.dataset.use); render(); };
      });
    } else if (modalTab === 'achievements') {
      const manifest = manifestFor(id);
      const list = manifest && Array.isArray(manifest.conquistas) ? manifest.conquistas : [];
      body.innerHTML = list.length
        ? '<div class="pw-sub">Selos deste jogo</div>' + list.map(achievement => {
            const done = state.achievements.includes(achievement.id);
            return '<div class="pw-item' + (done ? ' pw-item-on' : '') + '">' +
              '<span class="pw-item-ico">' + (done ? '🏅' : '🔒') + '</span>' +
              '<div class="pw-item-copy"><b>' + achievement.nome + '</b>' +
              '<small>' + achievement.desc + '</small></div>' +
              '<div class="pw-item-side"><span class="pw-use" style="border:0;background:none">' +
              (done ? 'Conquistado' : 'Em andamento') + '</span></div></div>';
          }).join('')
        : '<div class="pw-empty"><b>Sem conquistas por aqui</b>Este jogo ainda não tem selos próprios.</div>';
    } else {
      const daily = dailyChallenge(id);
      const dailyHTML = '<div class="pw-quest' + (daily.resgatado ? ' done' : '') + '">' +
        '<span class="pw-q-ico">📅</span>' +
        '<div class="pw-q-copy"><b>Desafio do dia</b>' +
        '<small>' + daily.desc + ' · sequência ' + daily.streak + ' dia' + (daily.streak === 1 ? '' : 's') + '</small>' +
        '<span class="pw-q-bar"><i style="width:' + Math.round(daily.valor / daily.alvo * 100) + '%"></i></span>' +
        '<em>' + daily.valor + '/' + daily.alvo + ' · recompensa ' + daily.recompensa + ' ' + currencyIcon(id) + '</em></div>' +
        (daily.resgatado
          ? '<button class="pw-claim" type="button" disabled>✓</button>'
          : '<button class="pw-claim" type="button" data-claim-daily="1"' + (daily.concluido ? '' : ' disabled') + '>Resgatar</button>') +
        '</div>';

      const listHTML = manifestChallenges(id).map(challenge => {
        const value = Math.min(challenge.target, metricValue(id, state, challenge.metric));
        const percent = Math.round(value / challenge.target * 100);
        const claimed = state.claims.includes(challenge.id);
        const done = value >= challenge.target;
        return '<div class="pw-quest' + (claimed ? ' done' : '') + '">' +
          '<span class="pw-q-ico">' + (challenge.icon || '🎯') + '</span>' +
          '<div class="pw-q-copy"><b>' + challenge.title + '</b>' +
          '<small>' + challenge.desc + '</small>' +
          '<span class="pw-q-bar"><i style="width:' + percent + '%"></i></span>' +
          '<em>' + value + '/' + challenge.target + ' · recompensa ' + challenge.reward + ' ' + currencyIcon(id) + '</em></div>' +
          (claimed
            ? '<button class="pw-claim" type="button" disabled>✓</button>'
            : '<button class="pw-claim" type="button" data-claim="' + challenge.id + '"' + (done ? '' : ' disabled') + '>Resgatar</button>') +
          '</div>';
      }).join('');

      body.innerHTML = dailyHTML + listHTML;
      body.querySelectorAll('[data-claim]').forEach(button => {
        button.onclick = () => {
          const result = claim(id, button.dataset.claim);
          flash(result.msg, result.ok);
          render();
        };
      });
      body.querySelectorAll('[data-claim-daily]').forEach(button => {
        button.onclick = () => {
          const result = claimDaily(id);
          flash(result.msg, result.ok);
          render();
        };
      });
    }
  }

  /* ---------------------------------------------------------------------------
     HEADER
     --------------------------------------------------------------------------- */
  function mount(id) {
    if (!isEnabled(id)) return;
    const host = document.querySelector('.hdr-power') || document.querySelector('.top .wrap');
    if (!host || document.getElementById('econPill')) return;
    const m = meta(id);
    const cur = currency(id);
    const pill = document.createElement('button');
    pill.id = 'econPill';
    pill.className = 'econ-pill';
    pill.type = 'button';
    pill.title = cur.name + ' · loja e desafios de ' + m.name;
    pill.style.setProperty('--econ-accent', cur.accent);
    pill.innerHTML = '<span class="econ-ico">' + cur.icon + '</span><b data-econ-pill>0</b>';
    pill.onclick = () => open(id, 'shop');
    host.insertBefore(pill, host.firstChild);
    refresh(id);
  }

  function refresh(id) {
    if (!isEnabled(id)) return;
    const value = read(id).coins;
    const pill = document.querySelector('#econPill [data-econ-pill]');
    if (pill) pill.textContent = value;
    document.querySelectorAll('.pause-wallet b').forEach(el => { el.textContent = value; });
    if (modal && !modal.hidden && modalGame === id) {
      modal.querySelectorAll('[data-econ-wallet]').forEach(el => { el.textContent = value; });
    }
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal && !modal.hidden) {
      event.preventDefault();
      close();
    }
  });

  A.economy = {
    isEnabled,
    balance,
    earn,
    spend,
    begin,
    award,
    buyTheme,
    buyUpgrade,
    selectTheme,
    claim,
    claimDaily,
    dailyChallenge,
    bump,
    owns,
    equipped,
    equip,
    gameItems,
    gameItem,
    buyItem,
    read,
    open,
    close,
    mount,
    applyTheme,
    refresh,
    lastGain,
    themes: themesFor,
    ownedThemes,
    currentTheme,
    currency,
    currencyName,
    currencyIcon,
    challenges: CHALLENGES,
    upgrades: UPGRADES,
    logo: LOGO
  };
})();
