/* =============================================================================
   ARCADIA — MANIFESTO DOS JOGOS (manifest.js)
   -----------------------------------------------------------------------------
   Fonte de verdade "rica" de cada jogo: descrição longa, tags, tutorial
   declarativo, loja própria, desafios e conquistas.

   O catálogo antigo (catalog.js) continua funcionando. Jogos que ainda não
   foram migrados recebem um manifesto gerado automaticamente a partir da linha
   do catálogo, então nada quebra durante a transição.

   Carregado depois de catalog.js e antes de economy.js/player.js.
   ============================================================================= */
(function () {
  'use strict';

  const A = window.Arcadia;
  if (!A) return;

  /* Manifestos dos jogos piloto da Fase 1. Cada loja é exclusiva: nomes,
     preços e efeitos não se repetem entre jogos. */
  const MANIFESTS = {
    snake: {
      id: 'snake',
      nome: 'Cobrinha',
      categoria: 'arcade',
      icone: '🐍',
      tags: ['clássico', 'campanha', 'um jogador', 'deslize'],
      descricaoCurta: 'Coma maçãs, desvie de caçadores e derrote chefes.',
      descricaoLonga: 'Guie a cobra por 40 fases com biomas próprios. Coma maçãs, desvie de pedras, caçadores e maçãs podres, use portais e colete maçãs douradas para ferir o chefe a cada 10 fases. A dificuldade se adapta se você perder várias vezes seguidas.',
      dificuldade: 'fácil',
      duracaoTipica: '2–5 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Deslize o dedo ou use as setas para mover a cobra.',
        'Coma maçãs 🍎 para crescer e cumprir a meta da fase.',
        'Maçãs douradas ⭐ valem mais e ferem chefes.',
        'Desvie de pedras, do caçador e das maçãs podres.',
        'Não bata nas paredes nem no próprio corpo.'
      ],
      loja: {
        moeda: { nome: 'Maçãs Douradas', icone: '🍎', cor: '#ff5a5f' },
        itens: [
          { id: 'skin-neon', tipo: 'skin', nome: 'Cobra Neon', custo: 90, preview: 'linear-gradient(135deg,#00ffa3,#004d40)', desc: 'Corpo luminoso com rastro brilhante.' },
          { id: 'skin-royal', tipo: 'skin', nome: 'Cobra Real', custo: 220, preview: 'linear-gradient(135deg,#ffe066,#b8860b)', desc: 'Escamas douradas e coroa na cabeça.' },
          { id: 'ima', tipo: 'habilidade', nome: 'Ímã de Frutas', custo: 260, preview: 'radial-gradient(circle,#ffd23f,#7a4d00)', desc: 'Atrai a maçã por 5 s, uma vez por fase. Tecla E ou botão 🧲.' },
          { id: 'escudo', tipo: 'habilidade', nome: 'Escudo de Escamas', custo: 380, preview: 'linear-gradient(135deg,#00e0b8,#004d40)', desc: 'Absorve uma batida por fase e desvia para uma direção livre.' },
          { id: 'modo-jardim', tipo: 'modo', nome: 'Jardim Zen', custo: 340, preview: 'linear-gradient(135deg,#3ddc84,#0b3d2e)', desc: 'As paredes viram passagens; a cobra atravessa para o outro lado.' },
          { id: 'modo-noturno', tipo: 'modo', nome: 'Noite Estrelada', custo: 460, preview: 'linear-gradient(135deg,#0b1020,#2b3a67)', desc: 'Cenário escuro e pontos em dobro.' },
          { id: 'cenario-outono', tipo: 'cenario', nome: 'Outono', custo: 160, preview: 'linear-gradient(135deg,#b45309,#2a1608)', desc: 'Tabuleiro em tons de outono.' }
        ]
      },
      desafios: [
        { id: 'snake-frutas', titulo: 'Colheita', desc: 'Coma 20 frutas no total', metrica: 'frutas', alvo: 20, recompensa: 50 },
        { id: 'snake-ouros', titulo: 'Garimpo', desc: 'Coma 10 maçãs douradas no total', metrica: 'ouros', alvo: 10, recompensa: 80 },
        { id: 'snake-chefe', titulo: 'Caçador de chefes', desc: 'Derrote 1 chefe', metrica: 'chefes', alvo: 1, recompensa: 120 },
        { id: 'snake-fase5', titulo: 'Cobra crescida', desc: 'Alcance a fase 5 da campanha', metrica: 'fase', alvo: 5, recompensa: 90 },
        { id: 'snake-record', titulo: 'Novo recorde', desc: 'Bata seu recorde pessoal', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'snake-primeira', nome: 'Primeira maçã', desc: 'Coma a primeira fruta.', metrica: 'frutas', alvo: 1 },
        { id: 'snake-ouro10', nome: 'Garimpeiro', desc: 'Coma 10 maçãs douradas.', metrica: 'ouros', alvo: 10 },
        { id: 'snake-chefe1', nome: 'Primeiro chefe', desc: 'Derrote o primeiro chefe.', metrica: 'chefes', alvo: 1 },
        { id: 'snake-fase10', nome: 'Meio caminho', desc: 'Chegue à fase 10.', metrica: 'fase', alvo: 10 },
        { id: 'snake-fase20', nome: 'Explorador', desc: 'Chegue à fase 20.', metrica: 'fase', alvo: 20 },
        { id: 'snake-campanha', nome: 'Lenda da campanha', desc: 'Conclua as 40 fases.', metrica: 'fase', alvo: 40 }
      ]
    },

    flappy: {
      id: 'flappy',
      nome: 'Pássaro Saltitante',
      categoria: 'arcade',
      icone: '🐤',
      tags: ['clássico', 'campanha', 'toque', 'reflexo'],
      descricaoCurta: 'Voe entre canos, colete penas e derrote o Corvo Rei.',
      descricaoLonga: 'Um toque para bater as asas. Atravesse canos fixos e móveis, resista às correntes de ar, colete penas douradas e derrote o Corvo Rei a cada 10 fases. A campanha tem 40 fases e cinco biomas; a sobrevivência é infinita.',
      dificuldade: 'média',
      duracaoTipica: '1–3 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Toque na tela (ou aperte Espaço) para bater as asas.',
        'Passe pelo vão entre os canos sem encostar neles.',
        'Penas douradas ⭐ valem pontos extras e cumprem metas.',
        'Correntes de ar empurram o pássaro para cima ou para baixo.',
        'No chefe, atravesse o vão do Corvo Rei para feri-lo.'
      ],
      loja: {
        moeda: { nome: 'Penas de Ouro', icone: '🪶', cor: '#ffd23f' },
        itens: [
          { id: 'skin-fenix', tipo: 'skin', nome: 'Pássaro Fênix', custo: 100, preview: 'linear-gradient(135deg,#ff6b2c,#ffd23f)', desc: 'Penas em chamas e rastro de brasas.' },
          { id: 'skin-robo', tipo: 'skin', nome: 'Pássaro Robô', custo: 230, preview: 'linear-gradient(135deg,#7fb3ff,#00e0b8)', desc: 'Metal azul com olho de LED.' },
          { id: 'escudo-penas', tipo: 'habilidade', nome: 'Escudo de Penas', custo: 280, preview: 'linear-gradient(135deg,#00e0b8,#004d40)', desc: 'Absorve um cano por fase sem encerrar a partida.' },
          { id: 'vento', tipo: 'habilidade', nome: 'Vento a Favor', custo: 340, preview: 'linear-gradient(135deg,#d9f7ff,#4c7dff)', desc: 'Queda mais leve por 4 s, uma vez por fase. Tecla E ou botão 🪶.' },
          { id: 'modo-noite', tipo: 'modo', nome: 'Voo Noturno', custo: 440, preview: 'linear-gradient(135deg,#0b1020,#2b3a67)', desc: 'Céu noturno e pontos em dobro.' },
          { id: 'modo-turbo', tipo: 'modo', nome: 'Turbo', custo: 600, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Canos mais rápidos, mas cada ponto vale 3×.' },
          { id: 'cenario-nuvens', tipo: 'cenario', nome: 'Mar de Nuvens', custo: 180, preview: 'linear-gradient(135deg,#8fd8ff,#ffffff)', desc: 'Cenário claro com nuvens em movimento.' }
        ]
      },
      desafios: [
        { id: 'flappy-canos', titulo: 'Passagem limpa', desc: 'Passe por 20 canos no total', metrica: 'canos', alvo: 20, recompensa: 50 },
        { id: 'flappy-penas', titulo: 'Penas de ouro', desc: 'Colete 15 penas douradas no total', metrica: 'penas', alvo: 15, recompensa: 80 },
        { id: 'flappy-chefe', titulo: 'Corvo derrotado', desc: 'Derrote 2 chefes', metrica: 'chefes', alvo: 2, recompensa: 120 },
        { id: 'flappy-fase5', titulo: 'Voo alto', desc: 'Alcance a fase 10 da campanha', metrica: 'fase', alvo: 10, recompensa: 90 },
        { id: 'flappy-record', titulo: 'Novo recorde', desc: 'Bata seu recorde pessoal', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'flappy-primeiro', nome: 'Primeiro cano', desc: 'Passe pelo primeiro cano.', metrica: 'canos', alvo: 1 },
        { id: 'flappy-canos25', nome: 'Voo firme', desc: 'Passe por 25 canos.', metrica: 'canos', alvo: 25 },
        { id: 'flappy-penas10', nome: 'Colecionador', desc: 'Colete 10 penas douradas.', metrica: 'penas', alvo: 10 },
        { id: 'flappy-chefe1', nome: 'Caçador de corvos', desc: 'Derrote o primeiro chefe.', metrica: 'chefes', alvo: 1 },
        { id: 'flappy-fase10', nome: 'Asas firmes', desc: 'Chegue à fase 10.', metrica: 'fase', alvo: 10 },
        { id: 'flappy-campanha', nome: 'Voo lendário', desc: 'Conclua as 40 fases.', metrica: 'fase', alvo: 40 }
      ]
    },

    solitaire: {
      id: 'solitaire',
      nome: 'Paciência (Klondike)',
      categoria: 'cartas',
      icone: '🃏',
      tags: ['clássico', 'campanha', 'paciência', 'um jogador'],
      descricaoCurta: 'Monte as quatro fundações de Ás a Rei.',
      descricaoLonga: 'Toque numa carta e depois no destino, ou arraste a sequência. Monte as quatro fundações de Ás a Rei, use dicas e desfaça jogadas. A campanha tem 40 fases com baralhos e regras de compra diferentes.',
      dificuldade: 'média',
      duracaoTipica: '5–10 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Toque numa carta e depois no destino, ou arraste a sequência.',
        'Monte as quatro fundações de Ás a Rei, uma por naipe.',
        'Use 💡 para dica, ↶ para desfazer e ↻ para reiniciar a fase.'
      ],
      loja: {
        moeda: { nome: 'Moedas de Paciência', icone: '🃏', cor: '#3ddc84' },
        itens: [
          { id: 'reembaralho', tipo: 'habilidade', nome: 'Reembaralho Extra', custo: 90, preview: 'linear-gradient(135deg,#3ddc84,#075e58)', desc: '+2 reembaralhamentos em cada fase.' },
          { id: 'desfazer', tipo: 'habilidade', nome: 'Desfazer Estendido', custo: 60, preview: 'linear-gradient(135deg,#4c7dff,#1d2f86)', desc: 'Aumenta o histórico de desfazer para 400 jogadas.' },
          { id: 'modo-classico', tipo: 'modo', nome: 'Mesa Clássica', custo: 180, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Compra uma carta por vez em qualquer fase. Mais controle, sem bônus de moedas.' },
          { id: 'modo-vegas', tipo: 'modo', nome: 'Mesa Vegas', custo: 300, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Recompensa em moedas em dobro, mas compra sempre 3 cartas.' },
          { id: 'modo-zen', tipo: 'modo', nome: 'Mesa Zen', custo: 240, preview: 'linear-gradient(135deg,#22e3c3,#04201f)', desc: 'Reembaralhamentos infinitos, sem pressão.' },
          { id: 'cenario-veludo', tipo: 'cenario', nome: 'Veludo Verde', custo: 120, preview: 'linear-gradient(135deg,#0c3b24,#062015)', desc: 'Mesa de veludo com detalhes dourados.' }
        ]
      },
      desafios: [
        { id: 'sol-win3', titulo: 'Mãos firmes', desc: 'Conclua 3 fases no total', metrica: 'fases', alvo: 3, recompensa: 60 },
        { id: 'sol-fase10', titulo: 'Paciência de mestre', desc: 'Alcance a fase 10 da campanha', metrica: 'fase', alvo: 10, recompensa: 100 },
        { id: 'sol-record', titulo: 'Novo recorde', desc: 'Bata seu recorde pessoal', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'sol-primeira', nome: 'Primeira fundação', desc: 'Conclua a primeira fase.', metrica: 'fases', alvo: 1 },
        { id: 'sol-fase10', nome: 'Mesa arrumada', desc: 'Chegue à fase 10.', metrica: 'fase', alvo: 10 },
        { id: 'sol-campanha', nome: 'Paciência completa', desc: 'Conclua as 40 fases.', metrica: 'fase', alvo: 40 }
      ]
    }
  };

  A.manifests = MANIFESTS;

  /* Manifesto de emergência para jogos ainda não migrados. Usa a linha do
     catálogo e uma loja genérica, preservando o comportamento atual. */
  A.manifestFor = id => {
    if (MANIFESTS[id]) return MANIFESTS[id];
    const game = (A.catalog || []).find(item => item.id === id);
    if (!game) return null;
    return {
      id: game.id,
      nome: game.name,
      categoria: game.cat,
      icone: game.icon,
      tags: [],
      descricaoCurta: game.desc,
      descricaoLonga: game.desc,
      dificuldade: 'média',
      duracaoTipica: '2–5 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [],
      loja: null,
      desafios: [],
      conquistas: []
    };
  };
})();
