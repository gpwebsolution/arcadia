# Ferramentas de desenvolvimento (não publicadas)

Nada nesta pasta é necessário para o site funcionar. O ARCADIA publicado
continua sendo HTML/CSS/JS estático no GitHub Pages.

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
