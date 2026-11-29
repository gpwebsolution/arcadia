/* =============================================================================
   ARCADIA — PERSISTÊNCIA VERSIONADA (save.js)
   -----------------------------------------------------------------------------
   Camada fina sobre o localStorage (js/common.js) que:
     • versiona os dados da economia por jogo;
     • faz backup automático antes de migrar;
     • nunca apaga o original se a migração falhar;
     • exporta/importa todo o progresso em um arquivo JSON.

   As chaves antigas continuam com o mesmo nome (arc:econ:<id>, arc:story:<id>,
   arc:best:<id>, arc:cfg:<id> etc.), então recordes e moedas não se perdem.
   ============================================================================= */
(function () {
  'use strict';

  const A = window.Arcadia;
  if (!A) return;

  const VERSAO = 2;
  const BACKUP_KEY = 'backup';

  const stateBase = () => ({
    versao: VERSAO,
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
    daily: { date: '', plays: 0, wins: 0, claimed: false, streak: 0, lastClaim: '' }
  });

  /* Normaliza um estado de economia antigo para o formato novo. */
  function migrarEcon(old) {
    const next = Object.assign(stateBase(), old || {});
    next.versao = VERSAO;
    next.owned = Array.isArray(next.owned) && next.owned.length ? next.owned : ['default'];
    next.claims = Array.isArray(next.claims) ? next.claims : [];
    next.upgrades = Array.isArray(next.upgrades) ? next.upgrades : [];
    next.items = Array.isArray(next.items) ? next.items : [];
    next.achievements = Array.isArray(next.achievements) ? next.achievements : [];
    next.equipped = next.equipped && typeof next.equipped === 'object' ? next.equipped : {};
    next.daily = Object.assign(
      { date: '', plays: 0, wins: 0, claimed: false, streak: 0, lastClaim: '' },
      next.daily && typeof next.daily === 'object' ? next.daily : {}
    );
    return next;
  }

  /* Fotografia dos dados atuais. O backup fica em arc:backup e é sobrescrito
     apenas quando uma nova migração/importação vai acontecer. */
  function backup() {
    const dados = {};
    A.store.keys().forEach(key => {
      if (key === BACKUP_KEY) return;
      dados[key] = A.store.get(key, null);
    });
    A.store.set(BACKUP_KEY, { at: Date.now(), versao: VERSAO, dados });
    return dados;
  }

  function migrar() {
    const keys = A.store.keys().filter(key => key.indexOf('econ:') === 0);
    if (!keys.length) return { ok: true, migrados: 0, falhas: [] };

    const pendentes = keys.filter(key => {
      const saved = A.store.get(key, null);
      return !saved || saved.versao !== VERSAO;
    });
    if (!pendentes.length) return { ok: true, migrados: 0, falhas: [] };

    backup();
    const falhas = [];
    let migrados = 0;

    pendentes.forEach(key => {
      try {
        const old = A.store.get(key, null);
        if (!old || typeof old !== 'object') return;
        A.store.set(key, migrarEcon(old));
        migrados++;
      } catch (error) {
        /* Mantém o dado original intacto e registra a falha. */
        falhas.push(key);
      }
    });

    return { ok: falhas.length === 0, migrados, falhas };
  }

  function exportar() {
    const dados = {};
    A.store.keys().forEach(key => {
      if (key === BACKUP_KEY) return;
      dados[key] = A.store.get(key, null);
    });
    return {
      app: 'arcadia',
      versao: VERSAO,
      exportadoEm: new Date().toISOString(),
      dados
    };
  }

  /* Gera o arquivo de progresso e dispara o download no navegador. */
  function baixar() {
    const pacote = exportar();
    const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'arcadia-progresso-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    return pacote;
  }

  function importar(texto) {
    let pacote;
    try {
      pacote = JSON.parse(String(texto || ''));
    } catch (error) {
      return { ok: false, msg: 'Arquivo inválido: não é um JSON do ARCADIA.' };
    }
    if (!pacote || pacote.app !== 'arcadia' || !pacote.dados || typeof pacote.dados !== 'object') {
      return { ok: false, msg: 'Arquivo inválido: formato de progresso não reconhecido.' };
    }

    backup();
    let total = 0;
    try {
      Object.keys(pacote.dados).forEach(key => {
        if (key === BACKUP_KEY || key.indexOf('arc:') === 0) return;
        A.store.set(key, pacote.dados[key]);
        total++;
      });
    } catch (error) {
      return { ok: false, msg: 'Não foi possível importar. O backup foi mantido.' };
    }

    const migracao = migrar();
    return {
      ok: migracao.ok,
      msg: migracao.ok
        ? 'Progresso importado: ' + total + ' registros.'
        : 'Progresso importado, mas alguns dados antigos não migraram. O backup foi mantido.'
    };
  }

  A.save = {
    versao: VERSAO,
    migrar,
    backup,
    exportar,
    baixar,
    importar,
    migrarEcon
  };

  /* Migração silenciosa ao abrir qualquer página. Falhas não apagam nada. */
  try {
    const resultado = migrar();
    if (!resultado.ok) {
      /* Aviso discreto: o jogador não perde nada e o backup está em arc:backup. */
      if (document.body) {
        const aviso = document.createElement('div');
        aviso.className = 'pw-msg bad';
        aviso.textContent = 'Alguns dados antigos não puderam ser migrados. Seu backup foi mantido.';
        document.body.appendChild(aviso);
        setTimeout(() => aviso.remove(), 4000);
      }
    }
  } catch (error) {
    /* Migração é opcional: nunca impede o jogo de abrir. */
  }
})();
