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

Status em 2026-11-28: **2 de 10 concluídos**. O fluxo transversal de modos
(Novo jogo / Continuar / Sobrevivência) e a escolha de dificuldade antes da
partida também foram concluídos nesta data.

| # | Jogo | Status | Entrega principal |
|---|---|---|---|
| 1 | Cobrinha | concluído | biomas, pedras, caçador, portais, maçã podre, chefes 10/20/30/40, metas alternadas, ajuda adaptativa |
| 2 | Pássaro Saltitante | concluído | 5 biomas, correntes de ar, canos móveis, penas douradas, Corvo Rei 10/20/30/40, ajuda adaptativa |
| 3 | Dino Corredor | próximo | — |
| 4 | Quebra-Tijolos | pendente | — |
| 5 | Blocos Caindo | pendente | — |
| 6 | Come-Come | pendente | — |
| 7 | Invasores do Espaço | pendente | — |
| 8 | 2048 | pendente | — |
| 9 | Sudoku | pendente | — |
| 10 | Termo | pendente | — |

Para cada jogo: manifesto completo, loja própria, tutorial, conquistas,
campanha com novidade mecânica a cada 5–10 fases, arte própria, áudio sintetizado
com variação, capa 16:9/1:1 e teste de 10 minutos no celular.

A Cobrinha e o Pássaro ainda dependem de teste manual em celular real e de capas
16:9/1:1 (previstas para a Fase 4, junto com a home visual). O checklist da
seção 8 foi aplicado aos dois jogos; os itens não executáveis neste ambiente
estão anotados no relatório da fase. O Pássaro ganhou teste próprio
(`npm run flappy`) cobrindo os blocos de mecânica, sobrevivência, dificuldade e
manifesto.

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
