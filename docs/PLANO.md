# PLANO — ARCADIA

Atualizado em 2026-11-28. Ordem pensada para entregar valor sem quebrar o site
estático nem o progresso já salvo. Cada fase termina com smoke test verde.

## Fase 0 — Auditoria e linha de base (concluída)

Entregáveis:

- `docs/AUDITORIA.md` com mapa de módulos, dívida técnica, bugs e causa do
  travamento.
- `tools/smoke.mjs` + `tools/verify.mjs` (dev-only, Node/Playwright).
- Correção da causa do travamento (imagens de 4,2 MB → otimizadas).
- Correções de robustez: `K.after` pausável, escudo da Cobrinha, foco do
  tutorial, CSS da loja, viewport com zoom.

Aceite: 74 jogos + home sem erro de console; migração antiga preservada;
pilotos abrem, pausam, abrem loja e compram.

Estimativa usada: 1 dia de auditoria + 1 dia de correções.

## Fase 1 — Infraestrutura de produto (pilotos concluídos)

Status dos itens:

| Item | Status | Arquivo |
|---|---|---|
| Manifesto por jogo com fallback | feito | `js/manifest.js` |
| Persistência versionada + backup + exportar/importar | feito | `js/save.js`, `js/common.js` |
| Loja por jogo (itens, habilidades, modos, cenário) | feito nos 3 pilotos | `js/economy.js` |
| Tutorial declarativo na 1ª partida | feito nos 3 pilotos | `js/player.js`, `js/manifest.js` |
| Conquistas + desafio diário | feito nos 3 pilotos | `js/economy.js` |
| Rivais rotulados como META | feito | `js/player.js`, `css/style.css` |
| Acessibilidade/performance globais | parcial | zoom liberado; falta passe completo |

Pilotos: Cobrinha, Pássaro Saltitante, Paciência.

Critérios de aceite já verificados:

- 3 lojas diferentes, com ≥ 6 itens, ≥ 2 de gameplay e ≥ 1 modo.
- Itens de gameplay limitados por fase/partida (ímã, escudo, vento, desfazer,
  reembaralho) — nenhum torna o jogo trivial.
- Dados antigos migram sem perder moedas, recordes, temas, upgrades, desafios
  ou fase da campanha (`npm run verify`).
- Tutorial aparece só na 1ª partida e pode ser revisto nos Ajustes.
- Smoke test continua verde nos 71 jogos não migrados.

Pendências da Fase 1 (para fechar antes de replicar em massa):

1. Passe de acessibilidade: foco visível nos modais, `aria-label` nos botões só
   com ícone, contraste AA, `prefers-reduced-motion` nos efeitos de jogo.
2. Passe de performance: limitar `devicePixelRatio` a 2 no canvas, pool de
   partículas, medir fps em celular intermediário.
3. Teste manual em 360×640, 390×844, 768×1024 e 1366×768 nos 3 pilotos.
4. Revisar texto da loja/desafios e confirmar a curva de moedas com partidas
   reais (tabela em `docs/ECONOMIA.md`).

## Fase 2 — Dez jogos carro-chefe

Status em 2026-11-29: **4 de 10 concluídos**. O fluxo transversal de modos
(Novo jogo / Continuar / Sobrevivência) e a escolha de dificuldade antes da
partida também foram concluídos. A infraestrutura P1 (lint, CI, divisão do
`arcade1.js` e remoção do `powerups.js`) e os passes P2 (foco, efeitos,
partículas, tutorial com destaque e calibração) entraram em seguida.

| # | Jogo | Status | Entrega principal |
|---|---|---|---|
| 1 | Cobrinha | concluído | biomas, pedras, caçador, portais, maçã podre, chefes 10/20/30/40, metas alternadas, ajuda adaptativa |
| 2 | Pássaro Saltitante | concluído | 5 biomas, correntes de ar, canos móveis, penas douradas, Corvo Rei 10/20/30/40, ajuda adaptativa |
| 3 | Dino Corredor | concluído | 5 biomas, aves, pedras, crateras, meteoros, fósseis, Rex Sombrio 10/20/30/40, loja própria e ajuda adaptativa |
| 4 | Quebra-Tijolos | concluído | tijolos resistentes/explosivos/móveis/blindados/indestrutíveis/regenerativos, itens que caem, chefes 10/20/30/40, modo Caos, ajuda adaptativa |
| 5 | Blocos Caindo | pendente | — |
| 6 | Come-Come | pendente | — |
| 7 | Invasores do Espaço | pendente | — |
| 8 | 2048 | pendente | — |
| 9 | Sudoku | pendente | — |
| 10 | Termo | pendente | — |

Para cada jogo: manifesto completo, loja própria, tutorial, conquistas,
campanha com novidade mecânica a cada 5–10 fases, arte própria, áudio sintetizado
com variação, capa 16:9/1:1 e teste de 10 minutos no celular.

A Cobrinha, o Pássaro, o Dino e o Quebra-Tijolos ainda dependem de teste manual
em celular real e de capas 16:9/1:1 (previstas para a Fase 4, junto com a home
visual). O checklist da seção 8 foi aplicado aos quatro jogos; os itens não
executáveis neste ambiente estão em "Pendente de teste manual". Cada um tem
teste próprio (`npm run snake`, `npm run flappy`, `npm run dino`,
`npm run breakout`) cobrindo mecânica, sobrevivência, dificuldade, loja e
manifesto.

## Loop P3 — Lote Cartas & Sorte (concluído em 2026-11-29)

Primeiro lote do loop de jogos legados. Oito títulos de `js/games/cards.js`
ganharam manifesto rico, loja própria, tutorial, desafios, conquistas e efeitos
reais, sem sair do arquivo atual.

| Jogo | Moeda | Itens | Métricas |
|---|---|---:|---|
| Vinte e Um | Fichas de 21 | 6 | mãos, vitórias, blackjacks |
| Guerra | Medalhas | 6 | rodadas, vitórias, empates |
| Maior/Menor | Fichas | 6 | acertos, sequência, rodadas |
| Caça-Níquel | Fichas | 6 | giros, prêmios, jackpots |
| Porquinho | Moedas | 6 | rodadas, vitórias, pontos |
| Cara ou Coroa | Moedas | 6 | giros, acertos, sequência |
| Roleta | Fichas | 6 | giros, vitórias, prêmios |
| Dados Poker | Pontos | 6 | pontos, rodadas, yahtzees |

Padrão do lote: 2 skins, 2 habilidades limitadas por partida, 1 modo com
trade-off e 1 cenário. Nos jogos de azar (Vinte e Um, Caça-Níquel e Roleta) a
loja não altera probabilidades nem paga dinheiro real — vende cosméticos e
conveniência (dica, contador, histórico, repetir aposta). O teste
`npm run cards` abre os oito jogos, prova cosméticos, itens, modos e uma jogada,
compra/equipa todos os itens e valida o manifesto. A calibração de moedas
desses oito ainda não entra em `tools/economy.mjs`.

## Fase 1/P1 — Portões de qualidade (concluída em 2026-11-29)

| Item | Status | Arquivo |
|---|---|---|
| Lint de catálogo/manifesto | feito | `tools/lint-manifest.mjs` |
| CI em push/PR | feito | `.github/workflows/ci.yml` |
| Divisão do `arcade1.js` | feito | `js/games/snake.js`, `flappy.js`, `dino.js` |
| Decisão sobre `powerups.js` | feito (removido) | D-014 |
| Sincronização de documentação | feito | README, PLANO, BACKLOG, DECISOES, ECONOMIA |
| Assets WebP e duplicatas | feito | `images/capa.webp`, `images/gpweb.webp` |

O lint cruza código e manifesto por análise estática (limitações em
`tools/README.md`). O CI não afeta a publicação do GitHub Pages.

## Fase 1/P2 — Passes transversais (concluída em 2026-11-29)

| Item | Status | Arquivo |
|---|---|---|
| Foco preso e Escape nos modais | feito | `js/common.js` (`A.trapFocus`), `player.js`, `economy.js` |
| `aria-label` nos botões só-ícone | feito nos controles de pausa/loja | `js/player.js` |
| `prefers-reduced-motion` + "Reduzir efeitos" | feito | `js/common.js`, `js/player.js` |
| `devicePixelRatio` ≤ 2 no canvas de efeitos | feito | `js/common.js` |
| Pool de partículas do `K.burst` | feito | `js/player.js` |
| Tutorial com destaque de elemento | feito (D-017) | `js/player.js`, `css/style.css` |
| Calibração da economia medida | feito (D-018) | `tools/economy.mjs`, `docs/ECONOMIA.md` |

O foco preso cobre tutorial, Ajustes, aviso de saída e loja/desafios. O
`K.burst` tem teto de 240 partículas e reaproveita objetos. A calibração usa a
função real de recompensa; a média medida ficou em ~71 moedas/partida na
Cobrinha, Pássaro e Dino e ~30 na Paciência.

## Pendente de teste manual

Itens que o ambiente de desenvolvimento não consegue validar de verdade:

- toque, vibração, áudio e `safe-area` em aparelho real (Android/iOS);
- 60 fps em celular intermediário e medição de vazamento em 20 entradas/saídas;
- contraste AA, foco preso em todos os modais e leitura por leitor de tela;
- layout em 360×640, 390×844, 768×1024 e 1366×768 além do headless;
- calibração da curva de moedas com partidas reais;
- Lighthouse mobile das páginas home e de jogo.

Estimativa: 2–3 dias por jogo (20–30 dias).

## Fase 3 — Equilíbrio de categorias e jogos novos

Metas: mínimo 6 por categoria; Esportes & Corrida de 2 para ≥ 8; nova categoria
Estratégia; nova categoria Ocioso/Clicker.

Esportes: pênaltis, basquete, sinuca, boliche, minigolfe, tênis de mesa,
corrida de obstáculos, dardos.

Cartas/Tabuleiro com apelo brasileiro: Truco com IA, Dominó, Damas, jogo de
cartas com nome/arte próprios, Mahjong de pares.

Cada jogo novo nasce com manifesto, loja, tutorial, conquistas e capa.

Estimativa: 3–4 semanas.

## Fase 4 — Descoberta, retenção e PWA

- `tools/build-pages.mjs` gerando `/jogos/<id>/index.html` com title, description,
  Open Graph, canonical, JSON-LD e texto indexável.
- `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, service worker.
- Capas próprias (WebP ≤ 40 KB), `loading="lazy"`.
- Home com seções Novos, Populares no aparelho, Continue, Desafio do dia.
- Filtros por tags/duração/dificuldade.
- Compartilhar resultado (Web Share API + fallback).

Aceite: Lighthouse mobile ≥ 90 nas quatro categorias; instalável; offline nos
jogos que não dependem de rede.

Estimativa: 2 semanas.

## Fase 5 — Polimento e QA final

- Balanceamento, revisão de textos pt-BR, acessibilidade, código morto.
- Atualizar README, CREDITS, changelog.
- Smoke + verify + Lighthouse + teste em aparelho real.

Estimativa: 1 semana.

## Ordem de commits prevista

Fase 0:

1. `testes: adiciona smoke test headless dos 74 jogos`
2. `assets: otimiza imagens da marca e corrige travamento`
3. `player: torna timers pausáveis e corrige foco do tutorial`
4. `docs: registra auditoria e plano da fase 0`

Fase 1:

5. `manifesto: cria ficha rica por jogo com fallback`
6. `save: versiona economia com backup e importação`
7. `loja: adiciona itens exclusivos por jogo`
8. `tutorial: ensina na primeira partida`
9. `retencao: adiciona conquistas e desafio diário`
10. `pilotos: aprofunda cobrinha, pássaro e paciência`

Fase 2+ (um commit por jogo): `snake: refaz campanha com biomas e chefe`,
`flappy: refaz campanha com correntes de ar e Corvo Rei`, etc.

## Fora de escopo agora

Registrado em `docs/BACKLOG.md`: revisão visual da home, SEO/PWA, novos jogos,
compartilhamento, desafio do dia do portal, painel de performance e teste em
aparelho real.
