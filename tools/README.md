# Ferramentas de desenvolvimento (não publicadas)

Nada nesta pasta é necessário para o site funcionar. O ARCADIA publicado
continua sendo HTML/CSS/JS estático no GitHub Pages.

Os testes rodam offline: requisições externas (Google Fonts e `flagcdn.com`) são
respondidas localmente para não depender de rede nem gerar falso negativo. Eles
também percorrem o fluxo atual de modo -> dificuldade -> jogo e conferem o
recorde separado do modo Sobrevivência.

## Requisitos

- Node.js 18+
- Google Chrome/Chromium instalado (ou `CHROME_PATH` apontando para o binário)

## Instalação

```bash
cd tools
npm install
```

## Teste de fumaça

```bash
npm run smoke
```

Sobe um servidor local, abre a home e `game.html?g=<id>` dos 74 jogos em Chrome
headless e falha se houver:

- erro de console ou exceção não tratada;
- resposta 404/500 de arquivo do próprio site;
- jogo que não inicializa em até 4 segundos.

Relatório: `report-smoke.json` (ignorado pelo git).

## Verificação de produto

```bash
npm run verify
```

Confere:

1. catálogo sem ids duplicados, com regras, manifesto e arquivo de jogo;
2. migração de um estado antigo de `localStorage` sem perder moedas, recorde,
   itens, temas, upgrades, desafios ou progresso de campanha;
3. pilotos Cobrinha/Pássaro/Paciência: tutorial na 1ª partida, pausa, loja com
   ≥ 6 itens, compra, confirmação de item caro e tutorial oculto na 2ª partida;
4. abertura do jogo com `localStorage` bloqueado.

Relatório: `report-verify.json` (ignorado pelo git).

## Teste da Cobrinha (Fase 2)

```bash
npm run snake
```

Abre a Cobrinha nos níveis que introduzem cada mecânica (1, 6, 10, 11, 16, 21 e
40), simula toques de teclado e falha se houver erro de console, exceção ou
canvas vazio. Também valida o modo calmo após 3 mortes seguidas e confere o
manifesto (≥ 6 itens, tutorial, desafios e conquistas).

## Teste do Pássaro Saltitante (Fase 2)

```bash
npm run flappy
```

Abre o Pássaro nos níveis que introduzem cada mecânica (1, 3, 6, 10, 11, 16,
20, 21, 30 e 40), simula toques e falha se houver erro de console, exceção ou
canvas vazio. Também valida o modo calmo, `prefers-reduced-motion`, o modo
Sobrevivência sem alterar a campanha, a dificuldade persistida e o manifesto
(≥ 6 itens, ≥ 2 habilidades, ≥ 1 modo, tutorial, desafios e conquistas).

## Variáveis de ambiente

- `CHROME_PATH`: caminho do Chrome/Chromium.
- `SMOKE_CONCURRENCY`: paralelismo do smoke (padrão 4).

## Lighthouse (manual)

Com o site servido localmente (`python3 -m http.server` na raiz):

```bash
npx lighthouse http://localhost:8000/index.html --preset=desktop --view
npx lighthouse "http://localhost:8000/game.html?g=snake" --view
```

Use a aba mobile do Lighthouse para o critério da Fase 4 (≥ 90 em Performance,
Acessibilidade, Boas práticas e SEO).
