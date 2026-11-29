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

## Lint de catálogo e manifesto

```bash
npm run lint
```

Falha se um jogo do catálogo não tem `A.register`, `Arcadia.rules` ou arquivo
correspondente; se o código usa `K.shop.owns('id')` ou `K.bump('metrica')` sem
item/métrica no manifesto; se desafio/conquista usa métrica que o jogo não
emite; se duas lojas são idênticas, repetem nome de item ou fogem das faixas de
custo; se o tutorial sai de 3–5 passos ou passa de 90 caracteres; ou se há
`console.log`/`debugger` em `js/`.

Limitações: a análise é estática e literal. Itens usados por comparação (ex.:
`skin === 'skin-neon'`) não são cruzados, e o script não executa o site. Passos
de tutorial podem ser texto ou `{ texto, alvo }`, onde `alvo` é um seletor CSS
destacado pelo tutorial.

## Calibração da economia

```bash
npm run economy
```

Simula 12 partidas casuais em Cobrinha, Pássaro, Dino, Quebra-Tijolos e
Paciência usando a mesma `A.economy.award` do site e os bônus de fase da
campanha. Mede o ganho médio por partida e em quantas partidas o jogador compra
o item mais barato, o mediano e o mais caro. O cenário fica no topo de
`economy.mjs` e a tabela publicada em `docs/ECONOMIA.md` deve ser atualizada
quando a fórmula mudar. Relatório: `report-economy.json` (ignorado pelo git).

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

## Teste do Dino Corredor (Fase 2)

```bash
npm run dino
```

Abre o Dino nos níveis que introduzem cada mecânica (aves, pedras, crateras,
meteoros, fósseis, chefe e fase final), simula toques e falha se houver erro de
console, exceção ou canvas vazio. Também valida o modo calmo, o
`prefers-reduced-motion`, a sobrevivência sem alterar a campanha, a dificuldade
persistida, a compra e o equipamento dos 8 itens da loja e o manifesto
(≥ 6 itens, ≥ 2 habilidades, ≥ 1 modo, ≥ 1 cenário, ≥ 2 skins, desafios e
conquistas).

## Teste do Quebra-Tijolos (Fase 2)

```bash
npm run breakout
```

Abre o Quebra-Tijolos nos níveis que introduzem cada mecânica (núcleo,
tijolos resistentes, chefe, explosivos, móveis, blindados, indestrutíveis,
regenerativos e fase final), simula lançamento e movimento da raquete e falha
se houver erro de console, exceção ou canvas vazio. Também valida o modo calmo,
`prefers-reduced-motion`, a sobrevivência sem alterar a campanha, a dificuldade
persistida, a compra/equipamento dos 7 itens da loja e o manifesto (≥ 6 itens,
≥ 2 habilidades, ≥ 1 modo, ≥ 1 cenário, ≥ 2 skins, ≥ 4 desafios e ≥ 5
conquistas).

## Teste do lote Cartas & Sorte (P3)

```bash
npm run cards
```

Abre os oito jogos do lote (Vinte e Um, Guerra, Maior/Menor, Caça-Níquel,
Porquinho, Cara ou Coroa, Roleta e Dados Poker) com todos os itens comprados e
cosméticos equipados. Confere que o cenário tinge a mesa, que a skin aplica seu
gradiente, que os itens de gameplay e o modo equipado aparecem, joga uma ação
básica e falha em erro de console/exceção. Também compra/equipa todos os itens
de cada loja e valida o manifesto (≥ 6 itens, ≥ 2 habilidades, ≥ 1 modo,
≥ 1 cenário, ≥ 2 skins, tutorial de 3–5 passos, ≥ 3 desafios e ≥ 3 conquistas).

## Pacote completo e CI

```bash
npm test
```

Roda `lint`, `smoke`, `verify`, `snake`, `flappy`, `dino`, `breakout`, `cards`
e `economy` em sequência. O workflow `.github/workflows/ci.yml` executa
`npm ci && npm test` em todo push/PR no Ubuntu com o Chrome do runner. O GitHub
Pages continua publicando a branch sem depender do CI.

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
