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

    dino: {
      id: 'dino',
      nome: 'Dino Corredor',
      categoria: 'arcade',
      icone: '🦖',
      tags: ['clássico', 'campanha', 'corrida', 'toque'],
      descricaoCurta: 'Corra, colete fósseis e enfrente o Rex Sombrio.',
      descricaoLonga: 'Corra por 40 fases com cinco biomas próprios. Pule cactos, agache sob aves, desvie de pedras, crateras e meteoros, colete fósseis dourados e encare o Rex Sombrio a cada 10 fases. A dificuldade se adapta se você perder várias vezes seguidas.',
      dificuldade: 'média',
      duracaoTipica: '1–3 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        { texto: 'Toque na tela ou aperte Espaço/↑ para pular.', alvo: '.cv' },
        'Segure ↓ para agachar e passar sob as aves.',
        'Desvie de cactos, pedras, crateras e meteoros.',
        'Colete fósseis 🦴 para ganhar pontos extras.',
        'No chefe Rex Sombrio, corra até ele recuar.'
      ],
      loja: {
        moeda: { nome: 'Fósseis', icone: '🦴', cor: '#d9a520' },
        itens: [
          { id: 'skin-neon', tipo: 'skin', nome: 'Dino Neon', custo: 100, preview: 'linear-gradient(135deg,#00e0b8,#004d40)', desc: 'Escamas luminosas com rastro brilhante.' },
          { id: 'skin-ouro', tipo: 'skin', nome: 'Dino Dourado', custo: 240, preview: 'linear-gradient(135deg,#ffe066,#b8860b)', desc: 'Escamas douradas e espinhos de ouro.' },
          { id: 'escudo-fossil', tipo: 'habilidade', nome: 'Escudo Fóssil', custo: 300, preview: 'linear-gradient(135deg,#c9a15a,#5a3f28)', desc: 'Absorve uma batida por fase e desvia o obstáculo.' },
          { id: 'salto-duplo', tipo: 'habilidade', nome: 'Salto Duplo', custo: 220, preview: 'linear-gradient(135deg,#7fb3ff,#1d2f86)', desc: 'Um segundo salto no ar por pulo, útil para desviar de meteoros.' },
          { id: 'ima-fosseis', tipo: 'habilidade', nome: 'Ímã de Fósseis', custo: 320, preview: 'radial-gradient(circle,#ffd23f,#7a4d00)', desc: 'Atrai os fósseis por 5 s, uma vez por fase. Tecla E ou botão 🧲.' },
          { id: 'modo-turbo', tipo: 'modo', nome: 'Turbo Cretáceo', custo: 420, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Corrida 35% mais rápida, mas cada ponto vale 3×.' },
          { id: 'modo-noite', tipo: 'modo', nome: 'Noite Cretácea', custo: 460, preview: 'linear-gradient(135deg,#0b1020,#2b3a67)', desc: 'Céu noturno e pontos em dobro.' },
          { id: 'cenario-por-do-sol', tipo: 'cenario', nome: 'Pôr do Sol', custo: 170, preview: 'linear-gradient(135deg,#ff9f6b,#8a4728)', desc: 'Céu alaranjado com sol baixo em todos os biomas.' }
        ]
      },
      desafios: [
        { id: 'dino-metros', titulo: 'Maratonista', desc: 'Corra 500 metros no total', metrica: 'metros', alvo: 500, recompensa: 50 },
        { id: 'dino-fosseis', titulo: 'Paleontólogo', desc: 'Colete 20 fósseis no total', metrica: 'fosseis', alvo: 20, recompensa: 80 },
        { id: 'dino-chefe', titulo: 'Rex derrotado', desc: 'Derrote 1 chefe', metrica: 'chefes', alvo: 1, recompensa: 120 },
        { id: 'dino-fase10', titulo: 'Corredor experiente', desc: 'Alcance a fase 10 da campanha', metrica: 'fase', alvo: 10, recompensa: 90 },
        { id: 'dino-record', titulo: 'Novo recorde', desc: 'Bata seu recorde pessoal', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'dino-primeiro-fossil', nome: 'Primeiro fóssil', desc: 'Colete o primeiro fóssil.', metrica: 'fosseis', alvo: 1 },
        { id: 'dino-fosseis10', nome: 'Garimpeiro do cretáceo', desc: 'Colete 10 fósseis.', metrica: 'fosseis', alvo: 10 },
        { id: 'dino-chefe1', nome: 'Caçador de Rex', desc: 'Derrote o primeiro chefe.', metrica: 'chefes', alvo: 1 },
        { id: 'dino-fase10', nome: 'Pegada firme', desc: 'Chegue à fase 10.', metrica: 'fase', alvo: 10 },
        { id: 'dino-fase20', nome: 'Veterano da pista', desc: 'Chegue à fase 20.', metrica: 'fase', alvo: 20 },
        { id: 'dino-campanha', nome: 'Lenda do cretáceo', desc: 'Conclua as 40 fases.', metrica: 'fase', alvo: 40 }
      ]
    },

    breakout: {
      id: 'breakout',
      nome: 'Quebra-Tijolos',
      categoria: 'arcade',
      icone: '🧱',
      tags: ['clássico', 'campanha', 'reflexo', 'chefe'],
      descricaoCurta: 'Destrua tijolos, pegue itens e enfrente chefes.',
      descricaoLonga: 'Campanha de 40 fases com tijolos resistentes, explosivos, móveis, blindados, indestrutíveis e regenerativos. Quebre tijolos com núcleo para soltar multibola, raquete larga ou estreita, laser, bola de fogo, câmera lenta e vida extra. A cada 10 fases, um chefe com núcleo exposto e ondas de tiro. A loja traz rede de segurança, laser inicial, skins, cenários e o modo Caos.',
      dificuldade: 'média',
      duracaoTipica: '2–5 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        { texto: 'Mova a raquete com o mouse, as setas ou o toque.', alvo: '.cv' },
        'Clique, toque ou aperte Espaço para lançar a bola.',
        'Cada fase tem 3 vidas; quebrar tijolos dá pontos.',
        'Pegue itens que caem: multibola, laser, fogo e vida extra.',
        'Chefe a cada 10 fases: acerte o núcleo quando ele abrir.'
      ],
      loja: {
        moeda: { nome: 'Estilhaços', icone: '💠', cor: '#4c7dff' },
        itens: [
          { id: 'skin-neon', tipo: 'skin', nome: 'Bola Neon', custo: 120, preview: 'linear-gradient(135deg,#00e0b8,#004d40)', desc: 'Bola e raquete em verde neon com rastro luminoso.' },
          { id: 'skin-ouro', tipo: 'skin', nome: 'Bola Dourada', custo: 260, preview: 'linear-gradient(135deg,#ffe066,#b8860b)', desc: 'Bola e raquete douradas com brilho quente.' },
          { id: 'rede-seguranca', tipo: 'habilidade', nome: 'Rede de Segurança', custo: 320, preview: 'linear-gradient(135deg,#00e0b8,#075e58)', desc: 'Uma vez por fase, a última bola volta em vez de custar vida.' },
          { id: 'laser-inicial', tipo: 'habilidade', nome: 'Laser de Partida', custo: 240, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Começa cada fase com 6 s de laser na raquete.' },
          { id: 'modo-caos', tipo: 'modo', nome: 'Caos Total', custo: 420, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Sempre 3 bolas e 20% mais velocidade, mas cada ponto vale 1,5×.' },
          { id: 'cenario-aurora', tipo: 'cenario', nome: 'Aurora Boreal', custo: 160, preview: 'linear-gradient(135deg,#3ddc84,#0b3d2e)', desc: 'Fundo verde-azulado com brilho de aurora.' },
          { id: 'cenario-neon', tipo: 'cenario', nome: 'Circuito Neon', custo: 200, preview: 'linear-gradient(135deg,#7c5cff,#2b0a4a)', desc: 'Grade roxa de circuito eletrônico.' }
        ]
      },
      desafios: [
        { id: 'quebra-tijolos', titulo: 'Demolidor', desc: 'Quebre 200 tijolos no total', metrica: 'tijolos', alvo: 200, recompensa: 60 },
        { id: 'quebra-chefe', titulo: 'Caça-chefe', desc: 'Derrote 1 chefe', metrica: 'chefes', alvo: 1, recompensa: 150 },
        { id: 'quebra-itens', titulo: 'Coletor', desc: 'Pegue 10 itens que caem', metrica: 'itens', alvo: 10, recompensa: 80 },
        { id: 'quebra-fase10', titulo: 'Muralha quebrada', desc: 'Alcance a fase 10 da campanha', metrica: 'fase', alvo: 10, recompensa: 90 },
        { id: 'quebra-recorde', titulo: 'Novo recorde', desc: 'Bata seu recorde pessoal', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'quebra-primeiro', nome: 'Primeiro estilhaço', desc: 'Quebre o primeiro tijolo.', metrica: 'tijolos', alvo: 1 },
        { id: 'quebra-100', nome: 'Mestre da raquete', desc: 'Quebre 100 tijolos.', metrica: 'tijolos', alvo: 100 },
        { id: 'quebra-500', nome: 'Muralha zero', desc: 'Quebre 500 tijolos.', metrica: 'tijolos', alvo: 500 },
        { id: 'quebra-chefe1', nome: 'Núcleo exposto', desc: 'Derrote o primeiro chefe.', metrica: 'chefes', alvo: 1 },
        { id: 'quebra-itens25', nome: 'Colecionador de itens', desc: 'Pegue 25 itens.', metrica: 'itens', alvo: 25 },
        { id: 'quebra-fase20', nome: 'Veterano do quebra', desc: 'Chegue à fase 20.', metrica: 'fase', alvo: 20 }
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
    },

    /* ------------------------- LOTE CARTAS & SORTE ------------------------- */
    blackjack: {
      id: 'blackjack',
      nome: 'Vinte e Um',
      categoria: 'cartas',
      icone: '🂡',
      tags: ['cartas', 'cassino', 'fichas fictícias', 'raciocínio'],
      descricaoCurta: 'Chegue perto de 21, use dicas e conquiste fichas fictícias.',
      descricaoLonga: 'Mesa de vinte e um com fichas fictícias. Peça, pare ou dobre e tente bater a casa sem estourar. A loja vende baralhos, dicas do crupiê, contador de cartas e a Mesa Tranquila, com apostas menores. Nada aqui vale dinheiro real.',
      dificuldade: 'fácil',
      duracaoTipica: '2–5 min',
      controles: { teclado: false, toque: true, gamepad: false },
      tutorial: [
        'Escolha uma aposta de 10, 25 ou 50 fichas.',
        'Peça cartas para somar até 21 sem estourar.',
        'Pare quando estiver perto de 21 e deixe a casa jogar.',
        'Dobre a aposta antes de pedir a terceira carta.',
        'Blackjack natural paga mais; as fichas são fictícias.'
      ],
      loja: {
        moeda: { nome: 'Fichas de 21', icone: '🂡', cor: '#ff4d6d' },
        itens: [
          { id: 'skin-veludo', tipo: 'skin', nome: 'Baralho de Veludo', custo: 120, preview: 'linear-gradient(155deg,#7a1530,#2a0510)', desc: 'Verso de cartas em veludo vinho com filete dourado.' },
          { id: 'skin-neon', tipo: 'skin', nome: 'Baralho Neon', custo: 180, preview: 'linear-gradient(155deg,#00e0b8,#062b3a)', desc: 'Verso verde-neon com brilho de cassino moderno.' },
          { id: 'dica-crupier', tipo: 'habilidade', nome: 'Dica do Crupiê', custo: 220, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Mostra a jogada recomendada em cada mão. Não muda as cartas.' },
          { id: 'contador-cartas', tipo: 'habilidade', nome: 'Contador de Cartas', custo: 240, preview: 'linear-gradient(135deg,#7fb3ff,#1d2f86)', desc: 'Exibe a contagem de cartas altas e baixas já vistas na mesa.' },
          { id: 'modo-tranquila', tipo: 'modo', nome: 'Mesa Tranquila', custo: 300, preview: 'linear-gradient(135deg,#22e3c3,#04201f)', desc: 'Apostas de 5, 10 e 20 fichas: menos risco por mão, prêmios menores.' },
          { id: 'cenario-dourado', tipo: 'cenario', nome: 'Salão Dourado', custo: 140, preview: 'linear-gradient(135deg,#ffd23f,#7a4d00)', desc: 'Mesa em tons de ouro com reflexo quente.' }
        ]
      },
      desafios: [
        { id: 'bj-maos', titulo: 'Mãos de sobra', desc: 'Jogue 10 mãos no total', metrica: 'maos', alvo: 10, recompensa: 60 },
        { id: 'bj-vitorias', titulo: 'Bate-casa', desc: 'Vença 5 mãos no total', metrica: 'vitorias', alvo: 5, recompensa: 100 },
        { id: 'bj-blackjack', titulo: 'Vinte e um natural', desc: 'Faça 1 blackjack', metrica: 'blackjacks', alvo: 1, recompensa: 120 },
        { id: 'bj-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de fichas', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'bj-primeira', nome: 'Primeira mão', desc: 'Jogue a primeira mão.', metrica: 'maos', alvo: 1 },
        { id: 'bj-vitorias10', nome: 'Mesa dominada', desc: 'Vença 10 mãos.', metrica: 'vitorias', alvo: 10 },
        { id: 'bj-blackjack3', nome: 'Natural', desc: 'Faça 3 blackjacks.', metrica: 'blackjacks', alvo: 3 }
      ]
    },

    war: {
      id: 'war',
      nome: 'Guerra de Cartas',
      categoria: 'cartas',
      icone: '⚔️',
      tags: ['cartas', 'azar', 'rápido', 'um jogador'],
      descricaoCurta: 'Vire cartas, vença rodadas e use reforços de guerra.',
      descricaoLonga: 'Cada rodada vira uma carta para você e outra para a CPU; a maior leva o ponto. A loja traz baralhos, uma Carta de Reserva para anular uma derrota, o Truque do Ás para virar um empate e o modo Guerra Relâmpago, com menos rodadas e pontos em dobro.',
      dificuldade: 'fácil',
      duracaoTipica: '1–3 min',
      controles: { teclado: false, toque: true, gamepad: false },
      tutorial: [
        'Toque em Virar Cartas para revelar as duas cartas.',
        'A carta maior vence a rodada; o Ás vale 14.',
        'Empates não dão ponto e contam para desafios.',
        'Ao fim das rodadas, quem tiver mais pontos vence.',
        'Itens da loja podem anular uma derrota ou virar um empate.'
      ],
      loja: {
        moeda: { nome: 'Medalhas de Guerra', icone: '🎖️', cor: '#ffb020' },
        itens: [
          { id: 'skin-batalha', tipo: 'skin', nome: 'Baralho de Batalha', custo: 90, preview: 'linear-gradient(155deg,#7a4a12,#2a1504)', desc: 'Verso de cartas em couro e bronze.' },
          { id: 'skin-camuflado', tipo: 'skin', nome: 'Baralho Camuflado', custo: 170, preview: 'linear-gradient(155deg,#3d5a2a,#101a0a)', desc: 'Verso camuflado em tons de selva.' },
          { id: 'carta-reserva', tipo: 'habilidade', nome: 'Carta de Reserva', custo: 200, preview: 'linear-gradient(135deg,#7fb3ff,#1d2f86)', desc: 'Uma vez por partida, anula uma rodada perdida.' },
          { id: 'truque-as', tipo: 'habilidade', nome: 'Truque do Ás', custo: 240, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Uma vez por partida, transforma um empate em vitória.' },
          { id: 'modo-relampago', tipo: 'modo', nome: 'Guerra Relâmpago', custo: 320, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Metade das rodadas, mas cada vitória vale 2 pontos.' },
          { id: 'cenario-campo', tipo: 'cenario', nome: 'Campo de Batalha', custo: 130, preview: 'linear-gradient(135deg,#b45309,#2a1608)', desc: 'Mesa em tons de terra e fumaça.' }
        ]
      },
      desafios: [
        { id: 'war-rodadas', titulo: 'Linha de frente', desc: 'Jogue 50 rodadas no total', metrica: 'rodadas', alvo: 50, recompensa: 60 },
        { id: 'war-vitorias', titulo: 'General', desc: 'Vença 1 partida', metrica: 'vitorias', alvo: 1, recompensa: 90 },
        { id: 'war-empates', titulo: 'Empate técnico', desc: 'Veja 5 empates no total', metrica: 'empates', alvo: 5, recompensa: 80 },
        { id: 'war-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de rodadas vencidas', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'war-primeira', nome: 'Primeira rodada', desc: 'Jogue a primeira rodada.', metrica: 'rodadas', alvo: 1 },
        { id: 'war-vitoria', nome: 'Vitória da guerra', desc: 'Vença uma partida.', metrica: 'vitorias', alvo: 1 },
        { id: 'war-empates10', nome: 'Empate atrás de empate', desc: 'Veja 10 empates.', metrica: 'empates', alvo: 10 }
      ]
    },

    hilo: {
      id: 'hilo',
      nome: 'Maior ou Menor',
      categoria: 'cartas',
      icone: '🔼',
      tags: ['cartas', 'azar', 'sequência', 'rápido'],
      descricaoCurta: 'Acerte se a próxima carta é maior ou menor e mantenha a sequência.',
      descricaoLonga: 'Adivinhe se a próxima carta será maior ou menor que a atual. Cada acerto aumenta a sequência e os pontos; um erro encerra a rodada. A loja vende baralhos, um Seguro Hi-Lo, a Carta Congelada e o modo Maratona, com três erros permitidos.',
      dificuldade: 'média',
      duracaoTipica: '1–3 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Toque em Maior ou Menor para adivinhar a próxima carta.',
        'As setas ↑ e ↓ também fazem a escolha.',
        'Cada acerto vale 10 pontos e aumenta a sequência.',
        'Cartas iguais não dão ponto e não encerram a rodada.',
        'Um erro encerra a partida; o seguro pode salvar uma vez.'
      ],
      loja: {
        moeda: { nome: 'Fichas Hi-Lo', icone: '🔼', cor: '#4c7dff' },
        itens: [
          { id: 'skin-hilo', tipo: 'skin', nome: 'Baralho Hi-Lo', custo: 80, preview: 'linear-gradient(155deg,#0e6b6b,#032222)', desc: 'Verso em turquesa profundo.' },
          { id: 'skin-fluorescente', tipo: 'skin', nome: 'Baralho Fluorescente', custo: 160, preview: 'linear-gradient(155deg,#7c5cff,#2b0a4a)', desc: 'Verso roxo com brilho ultravioleta.' },
          { id: 'seguro-hilo', tipo: 'habilidade', nome: 'Seguro Hi-Lo', custo: 220, preview: 'linear-gradient(135deg,#3ddc84,#075e58)', desc: 'Uma vez por partida, um erro não encerra a rodada.' },
          { id: 'carta-congelada', tipo: 'habilidade', nome: 'Carta Congelada', custo: 260, preview: 'linear-gradient(135deg,#8fd8ff,#1d4f86)', desc: 'Uma vez por partida, troca a carta atual sem arriscar.' },
          { id: 'modo-maratona', tipo: 'modo', nome: 'Maratona Hi-Lo', custo: 300, preview: 'linear-gradient(135deg,#ff9f43,#7a3a00)', desc: 'Permite 3 erros, mas cada acerto vale 5 pontos em vez de 10.' },
          { id: 'cenario-cristal', tipo: 'cenario', nome: 'Mesa de Cristal', custo: 130, preview: 'linear-gradient(135deg,#8fd8ff,#3a6a8a)', desc: 'Mesa translúcida com reflexos azulados.' }
        ]
      },
      desafios: [
        { id: 'hilo-acertos', titulo: 'Boa leitura', desc: 'Acerte 25 cartas no total', metrica: 'acertos', alvo: 25, recompensa: 60 },
        { id: 'hilo-sequencia', titulo: 'Sequência de ouro', desc: 'Alcance uma sequência de 10', metrica: 'sequencia', alvo: 10, recompensa: 110 },
        { id: 'hilo-rodadas', titulo: 'Muitas cartas', desc: 'Veja 100 cartas no total', metrica: 'rodadas', alvo: 100, recompensa: 90 },
        { id: 'hilo-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de acertos', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'hilo-primeiro', nome: 'Primeiro acerto', desc: 'Acerte a primeira carta.', metrica: 'acertos', alvo: 1 },
        { id: 'hilo-seq5', nome: 'Sequência quente', desc: 'Alcance uma sequência de 5.', metrica: 'sequencia', alvo: 5 },
        { id: 'hilo-acertos100', nome: 'Vidente', desc: 'Acerte 100 cartas.', metrica: 'acertos', alvo: 100 }
      ]
    },

    slots: {
      id: 'slots',
      nome: 'Caça-Níquel',
      categoria: 'cartas',
      icone: '🎰',
      tags: ['cassino', 'azar', 'fichas fictícias', 'rápido'],
      descricaoCurta: 'Gire os rolos com fichas fictícias e tente o jackpot.',
      descricaoLonga: 'Caça-níquel de três rolos com fichas fictícias. Três símbolos iguais pagam alto e dois iguais devolvem 15 fichas. A loja vende gabinetes, histórico de giros, contador de prêmios e o modo Giro Relâmpago. As probabilidades nunca mudam: tudo aqui é simulação, sem dinheiro real.',
      dificuldade: 'fácil',
      duracaoTipica: '2–5 min',
      controles: { teclado: false, toque: true, gamepad: false },
      tutorial: [
        'Cada giro custa 10 fichas fictícias.',
        'Três símbolos iguais pagam conforme a tabela.',
        'Dois símbolos iguais devolvem 15 fichas.',
        'Use Sair e salvar para encerrar e guardar o saldo.',
        'A loja não altera as chances: só visual e conveniência.'
      ],
      loja: {
        moeda: { nome: 'Fichas do Cassino', icone: '🎰', cor: '#ffd23f' },
        itens: [
          { id: 'skin-retro', tipo: 'skin', nome: 'Gabinete Retrô', custo: 90, preview: 'linear-gradient(160deg,#8a4a12,#2a1504)', desc: 'Gabinete de madeira com detalhes em latão.' },
          { id: 'skin-neon', tipo: 'skin', nome: 'Gabinete Neon', custo: 150, preview: 'linear-gradient(160deg,#7c5cff,#120a2c)', desc: 'Gabinete escuro com luzes roxas e ciano.' },
          { id: 'historico-giros', tipo: 'habilidade', nome: 'Histórico de Giros', custo: 160, preview: 'linear-gradient(135deg,#7fb3ff,#1d2f86)', desc: 'Mostra os últimos 12 resultados ao lado dos rolos.' },
          { id: 'contador-premios', tipo: 'habilidade', nome: 'Contador de Prêmios', custo: 120, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Exibe quantas fichas você já ganhou nesta sessão.' },
          { id: 'modo-relampago', tipo: 'modo', nome: 'Giro Relâmpago', custo: 220, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Rolos giram mais rápido; as chances continuam iguais.' },
          { id: 'cenario-veludo', tipo: 'cenario', nome: 'Salão de Veludo', custo: 140, preview: 'linear-gradient(135deg,#7a1530,#2a0510)', desc: 'Salão em veludo vermelho e dourado.' }
        ]
      },
      desafios: [
        { id: 'slots-giros', titulo: 'Dedo quente', desc: 'Dê 50 giros no total', metrica: 'giros', alvo: 50, recompensa: 60 },
        { id: 'slots-premios', titulo: 'Sortudo', desc: 'Ganhe 10 giros no total', metrica: 'premios', alvo: 10, recompensa: 110 },
        { id: 'slots-jackpot', titulo: 'Jackpot', desc: 'Acerte três 7️⃣ uma vez', metrica: 'jackpots', alvo: 1, recompensa: 150 },
        { id: 'slots-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de fichas', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'slots-primeiro-giro', nome: 'Primeiro giro', desc: 'Dê o primeiro giro.', metrica: 'giros', alvo: 1 },
        { id: 'slots-primeiro-premio', nome: 'Primeiro prêmio', desc: 'Ganhe o primeiro giro.', metrica: 'premios', alvo: 1 },
        { id: 'slots-giros100', nome: 'Freguês do salão', desc: 'Dê 100 giros.', metrica: 'giros', alvo: 100 }
      ]
    },

    pig: {
      id: 'pig',
      nome: 'Porquinho (Pig)',
      categoria: 'cartas',
      icone: '🐷',
      tags: ['dados', 'azar', 'rodadas', 'um jogador'],
      descricaoCurta: 'Role o dado, guarde pontos e chegue primeiro ao alvo.',
      descricaoLonga: 'Role o dado e some os pontos da rodada, mas cuidado com o 1: ele zera o que você acumulou. Guarde antes de arriscar. A loja traz dados coloridos, Segunda Chance, Colheita do Porco e o modo Corrida ao Curral, com alvo menor.',
      dificuldade: 'fácil',
      duracaoTipica: '2–5 min',
      controles: { teclado: false, toque: true, gamepad: false },
      tutorial: [
        'Toque em Rolar para jogar o dado e somar pontos.',
        'Se tirar 1, perde os pontos da rodada.',
        'Toque em Guardar para somar os pontos ao seu total.',
        'Quem chegar primeiro ao alvo vence a partida.',
        'A CPU guarda os pontos quando já tem bastante.'
      ],
      loja: {
        moeda: { nome: 'Bolotas', icone: '🌰', cor: '#ff9f43' },
        itens: [
          { id: 'skin-rosa', tipo: 'skin', nome: 'Dado Cor-de-Rosa', custo: 70, preview: 'linear-gradient(145deg,#ffd6e7,#d1477a)', desc: 'Dado rosado com pintas brancas.' },
          { id: 'skin-dourado', tipo: 'skin', nome: 'Dado Dourado', custo: 150, preview: 'linear-gradient(145deg,#ffe066,#b8860b)', desc: 'Dado dourado com pintas escuras.' },
          { id: 'segunda-chance', tipo: 'habilidade', nome: 'Segunda Chance', custo: 200, preview: 'linear-gradient(135deg,#3ddc84,#075e58)', desc: 'Uma vez por partida, um 1 não zera os pontos da rodada.' },
          { id: 'colheita', tipo: 'habilidade', nome: 'Colheita do Porco', custo: 220, preview: 'linear-gradient(135deg,#ff9f43,#7a3a00)', desc: 'Uma vez por partida, dobra os pontos ao guardar.' },
          { id: 'modo-curral', tipo: 'modo', nome: 'Corrida ao Curral', custo: 280, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Alvo de 30 em vez de 50: partida mais curta e mais arriscada.' },
          { id: 'cenario-pomar', tipo: 'cenario', nome: 'Pomar ao Entardecer', custo: 120, preview: 'linear-gradient(135deg,#ff9f6b,#8a4728)', desc: 'Mesa em tons de pomar ao pôr do sol.' }
        ]
      },
      desafios: [
        { id: 'pig-rodadas', titulo: 'Mão na massa', desc: 'Jogue 30 rodadas no total', metrica: 'rodadas', alvo: 30, recompensa: 60 },
        { id: 'pig-vitorias', titulo: 'Porco campeão', desc: 'Vença 3 partidas', metrica: 'vitorias', alvo: 3, recompensa: 110 },
        { id: 'pig-pontos', titulo: 'Bolota cheia', desc: 'Guarde 100 pontos no total', metrica: 'pontos', alvo: 100, recompensa: 90 },
        { id: 'pig-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de pontos', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'pig-primeira-vitoria', nome: 'Primeira vitória', desc: 'Vença a primeira partida.', metrica: 'vitorias', alvo: 1 },
        { id: 'pig-pontos50', nome: 'Cofrinho', desc: 'Guarde 50 pontos.', metrica: 'pontos', alvo: 50 },
        { id: 'pig-vitorias10', nome: 'Fazendeiro', desc: 'Vença 10 partidas.', metrica: 'vitorias', alvo: 10 }
      ]
    },

    coinflip: {
      id: 'coinflip',
      nome: 'Cara ou Coroa',
      categoria: 'cartas',
      icone: '🪙',
      tags: ['moeda', 'azar', 'sequência', 'rápido'],
      descricaoCurta: 'Acerte cara ou coroa em sequência e bata seu recorde.',
      descricaoLonga: 'Escolha cara ou coroa antes de cada giro. Cada acerto aumenta a sequência; um erro encerra a rodada. A loja traz moedas dourada e de prata, Cara da Sorte, Moeda em Dobro e o modo Maratona, com três erros e meta de 10 acertos.',
      dificuldade: 'fácil',
      duracaoTipica: '1–3 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Toque em Cara ou Coroa para fazer sua escolha.',
        'As setas ← e → também escolhem.',
        'Cada acerto aumenta a sequência e vale 1 ponto.',
        'Um erro encerra a rodada e mostra o resultado.',
        'O recorde é a maior sequência de acertos.'
      ],
      loja: {
        moeda: { nome: 'Moedas da Sorte', icone: '🪙', cor: '#ffd23f' },
        itens: [
          { id: 'skin-dourada', tipo: 'skin', nome: 'Moeda Dourada', custo: 80, preview: 'linear-gradient(145deg,#fff7c7,#e8a400)', desc: 'Moeda em ouro polido com brilho quente.' },
          { id: 'skin-prata', tipo: 'skin', nome: 'Moeda de Prata', custo: 140, preview: 'linear-gradient(145deg,#f4f7ff,#8a97b8)', desc: 'Moeda em prata escovada com reflexo frio.' },
          { id: 'cara-sorte', tipo: 'habilidade', nome: 'Cara da Sorte', custo: 200, preview: 'linear-gradient(135deg,#3ddc84,#075e58)', desc: 'Uma vez por rodada, um erro não encerra a sequência.' },
          { id: 'moeda-dobro', tipo: 'habilidade', nome: 'Moeda em Dobro', custo: 240, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Uma vez por rodada, o próximo acerto vale 2 pontos.' },
          { id: 'modo-maratona', tipo: 'modo', nome: 'Maratona da Moeda', custo: 300, preview: 'linear-gradient(135deg,#4c7dff,#1d2f86)', desc: 'Permite 3 erros e exige 10 acertos para vencer.' },
          { id: 'cenario-estrelado', tipo: 'cenario', nome: 'Céu Estrelado', custo: 130, preview: 'linear-gradient(135deg,#0b1020,#2b3a67)', desc: 'Mesa noturna com estrelas ao fundo.' }
        ]
      },
      desafios: [
        { id: 'coin-acertos', titulo: 'Moeda quente', desc: 'Acerte 20 giros no total', metrica: 'acertos', alvo: 20, recompensa: 60 },
        { id: 'coin-sequencia', titulo: 'Sequência de ouro', desc: 'Alcance uma sequência de 10', metrica: 'sequencia', alvo: 10, recompensa: 110 },
        { id: 'coin-giros', titulo: 'Gire e gire', desc: 'Dê 50 giros no total', metrica: 'giros', alvo: 50, recompensa: 80 },
        { id: 'coin-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de sequência', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'coin-primeiro', nome: 'Primeiro acerto', desc: 'Acerte o primeiro giro.', metrica: 'acertos', alvo: 1 },
        { id: 'coin-seq5', nome: 'Cinco seguidos', desc: 'Alcance uma sequência de 5.', metrica: 'sequencia', alvo: 5 },
        { id: 'coin-acertos100', nome: 'Sorte grande', desc: 'Acerte 100 giros.', metrica: 'acertos', alvo: 100 }
      ]
    },

    roulette: {
      id: 'roulette',
      nome: 'Roleta',
      categoria: 'cartas',
      icone: '🎡',
      tags: ['cassino', 'azar', 'fichas fictícias', 'estratégia'],
      descricaoCurta: 'Aposte na roleta europeia com fichas fictícias e gire a roda.',
      descricaoLonga: 'Roleta europeia com 37 números e fichas fictícias. Aposte em cor, par/ímpar, faixa ou número e gire a roda. A loja vende rodas temáticas, memória da roda, aposta favorita e a Roleta Veloz. As probabilidades nunca mudam: é simulação, sem dinheiro real.',
      dificuldade: 'média',
      duracaoTipica: '3–8 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Escolha o valor da ficha e toque nas casas para apostar.',
        'Vermelho/preto e par/ímpar pagam 2×; número paga 36×.',
        'Toque em GIRAR para rodar a roda e resolver as apostas.',
        'Limpar devolve as fichas antes de girar.',
        'A loja não altera as chances; tudo é simulação.'
      ],
      loja: {
        moeda: { nome: 'Fichas da Roleta', icone: '🎡', cor: '#ff4d6d' },
        itens: [
          { id: 'skin-marfim', tipo: 'skin', nome: 'Roda de Marfim', custo: 100, preview: 'linear-gradient(155deg,#e8e2d0,#8a7f66)', desc: 'Roda clara com aro de marfim e detalhes dourados.' },
          { id: 'skin-neon', tipo: 'skin', nome: 'Roda Neon', custo: 180, preview: 'linear-gradient(155deg,#7c5cff,#2b0a4a)', desc: 'Roda escura com aro neon violeta.' },
          { id: 'memoria-roda', tipo: 'habilidade', nome: 'Memória da Roda', custo: 200, preview: 'linear-gradient(135deg,#7fb3ff,#1d2f86)', desc: 'Mostra os últimos 24 números em vez de 12.' },
          { id: 'aposta-favorita', tipo: 'habilidade', nome: 'Aposta Favorita', custo: 240, preview: 'linear-gradient(135deg,#ffd23f,#8a5a10)', desc: 'Guarda o layout da última aposta e permite repeti-la.' },
          { id: 'modo-veloz', tipo: 'modo', nome: 'Roleta Veloz', custo: 280, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'A roda gira mais rápido; as chances continuam iguais.' },
          { id: 'cenario-imperial', tipo: 'cenario', nome: 'Salão Imperial', custo: 140, preview: 'linear-gradient(135deg,#7a1530,#2a0510)', desc: 'Salão em vinho e ouro com lustres ao fundo.' }
        ]
      },
      desafios: [
        { id: 'roleta-giros', titulo: 'Roda viva', desc: 'Gire a roda 30 vezes', metrica: 'giros', alvo: 30, recompensa: 60 },
        { id: 'roleta-vitorias', titulo: 'Aposta certa', desc: 'Vença 10 giros no total', metrica: 'vitorias', alvo: 10, recompensa: 110 },
        { id: 'roleta-premios', titulo: 'Banca cheia', desc: 'Ganhe 500 fichas no total', metrica: 'premios', alvo: 500, recompensa: 120 },
        { id: 'roleta-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de fichas', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'roleta-primeiro-giro', nome: 'Primeiro giro', desc: 'Gire a roda uma vez.', metrica: 'giros', alvo: 1 },
        { id: 'roleta-primeira-vitoria', nome: 'Primeira aposta', desc: 'Vença um giro.', metrica: 'vitorias', alvo: 1 },
        { id: 'roleta-giros100', nome: 'Freguês da roleta', desc: 'Gire a roda 100 vezes.', metrica: 'giros', alvo: 100 }
      ]
    },

    dados: {
      id: 'dados',
      nome: 'Dados Poker',
      categoria: 'cartas',
      icone: '🎲',
      tags: ['dados', 'poker', 'combinação', 'raciocínio'],
      descricaoCurta: 'Role cinco dados e monte a melhor combinação de pôquer.',
      descricaoLonga: 'Role cinco dados até três vezes, segure os que quiser e escolha uma das oito categorias de pôquer. A loja traz dados de marfim e obsidiana, a Quarta Rolagem, o Dado Reserva e o modo Sprint, com uma rolagem por rodada e pontos maiores.',
      dificuldade: 'média',
      duracaoTipica: '3–6 min',
      controles: { teclado: true, toque: true, gamepad: false },
      tutorial: [
        'Toque em Rolar para jogar os cinco dados.',
        'Toque num dado para segurá-lo entre as rolagens.',
        'Você tem até 3 rolagens por rodada.',
        'Escolha uma categoria para marcar os pontos.',
        'Cada categoria só pode ser usada uma vez.'
      ],
      loja: {
        moeda: { nome: 'Dados de Ouro', icone: '🎲', cor: '#ffd23f' },
        itens: [
          { id: 'skin-marfim', tipo: 'skin', nome: 'Dados de Marfim', custo: 90, preview: 'linear-gradient(145deg,#fffaf0,#d8cdb4)', desc: 'Dados claros com pintas em marrom.' },
          { id: 'skin-obsidiana', tipo: 'skin', nome: 'Dados de Obsidiana', custo: 160, preview: 'linear-gradient(145deg,#3a3a4a,#0c0c14)', desc: 'Dados escuros com pintas prateadas.' },
          { id: 'quarta-rolagem', tipo: 'habilidade', nome: 'Quarta Rolagem', custo: 240, preview: 'linear-gradient(135deg,#7fb3ff,#1d2f86)', desc: 'Dá uma rolagem extra em cada rodada.' },
          { id: 'dado-reserva', tipo: 'habilidade', nome: 'Dado Reserva', custo: 220, preview: 'linear-gradient(135deg,#3ddc84,#075e58)', desc: 'Uma vez por partida, rerrola todos os dados não segurados.' },
          { id: 'modo-sprint', tipo: 'modo', nome: 'Sprint de Dados', custo: 300, preview: 'linear-gradient(135deg,#ff4d6d,#3a0512)', desc: 'Só uma rolagem por rodada, mas os pontos valem 1,5×.' },
          { id: 'cenario-cassino', tipo: 'cenario', nome: 'Cassino Real', custo: 140, preview: 'linear-gradient(135deg,#7a1530,#2a0510)', desc: 'Mesa de cassino em vinho e ouro.' }
        ]
      },
      desafios: [
        { id: 'dados-pontos', titulo: 'Mesa quente', desc: 'Marque 300 pontos no total', metrica: 'pontos', alvo: 300, recompensa: 70 },
        { id: 'dados-rodadas', titulo: 'Rodada completa', desc: 'Complete 8 rodadas no total', metrica: 'rodadas', alvo: 8, recompensa: 90 },
        { id: 'dados-yahtzee', titulo: 'Cinco iguais', desc: 'Faça 1 Yahtzee', metrica: 'yahtzees', alvo: 1, recompensa: 130 },
        { id: 'dados-record', titulo: 'Novo recorde', desc: 'Bata seu recorde de pontos', metrica: 'recorde', alvo: 1, recompensa: 70 }
      ],
      conquistas: [
        { id: 'dados-primeiro-yahtzee', nome: 'Yahtzee!', desc: 'Faça o primeiro Yahtzee.', metrica: 'yahtzees', alvo: 1 },
        { id: 'dados-rodadas8', nome: 'Mesa cheia', desc: 'Complete 8 rodadas.', metrica: 'rodadas', alvo: 8 },
        { id: 'dados-pontos500', nome: 'Mestre dos dados', desc: 'Marque 500 pontos.', metrica: 'pontos', alvo: 500 }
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
