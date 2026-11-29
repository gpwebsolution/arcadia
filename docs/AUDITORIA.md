# AUDITORIA — ARCADIA (Fase 0)

Data: 2026-11-28 · Base: `main` em `a62e446` + trabalho local da Fase 1
Método: leitura do código, `python3 -m http.server`, teste de fumaça headless
(Chrome/Playwright) nos 74 jogos e verificação automatizada de catálogo,
migração e pilotos (`tools/verify.mjs`).

## 1. Resultado da linha de base

| Verificação | Resultado |
|---|---|
| Home + 74 jogos abrem sem erro de console/exceção/404 | **75/75 ok** (`tools/report-smoke.json`) |
| Catálogo sem ids duplicados, com regras, manifesto e arquivo | **74/74 ok** |
| Migração de estado antigo (`arc:econ:*`) sem perda | **ok** |
| Pilotos Cobrinha/Pássaro/Paciência: tutorial, loja, compra, confirmação | **ok** |
| Jogo com `localStorage` bloqueado | **ok** (memória da aba) |
| Cobrinha da Fase 2 (níveis 1/6/10/11/16/21/40 + modo calmo) | **ok** (`npm run snake`) |

Reproduzir:

```bash
cd tools && npm install && npm run smoke && npm run verify && npm run snake
```

O que **não** foi testado nesta fase: aparelho celular real, Safari/Firefox,
áudio audível, 60 fps medido no painel de Performance, Lighthouse e
jogabilidade completa dos 74 jogos. Esses itens estão no `PLANO.md`.

### Atualização da Fase 2 (Cobrinha)

A Cobrinha deixou de ser apenas um piloto de loja/tutorial: a campanha agora
introduz pedras, caçador, portais, maçã podre, maçãs douradas e chefes a cada
10 fases, com biomas e metas alternadas. A causa do “travando a tela” continua
sendo as imagens gigantes do commit `a62e446` (corrigidas). O risco de
regressão agora inclui o estado adaptativo `arc:snake:fails`, que é local e
não afeta recordes, moedas ou outros jogos.

### Atualização da Fase 2 (Pássaro Saltitante)

O Pássaro também deixou de ser um piloto raso: a campanha ganhou cinco biomas,
penas douradas, correntes de ar, canos móveis e o Corvo Rei a cada 10 fases,
além de sobrevivência infinita e ajuda adaptativa. O teste `npm run flappy`
cobre os blocos de mecânica e o manifesto. O risco novo é local
(`arc:flappy:fails`/`arc:flappy:seen`) e não toca moedas, recordes ou campanha
de outros jogos.

## 2. Mapa de módulos

| Arquivo | Papel | Observações de risco |
|---|---|---|
| `index.html` / `game.html` | cascas estáticas | `game.html` carrega o jogo sob demanda |
| `css/style.css` | visual (~3.0 mil linhas) | componentes novos precisam de prefixo próprio |
| `js/common.js` | utilidades, `store`, som, efeitos, campanha, ranking | `store` agora degrada para memória |
| `js/catalog.js` | fonte da verdade (74 linhas) | formato de linha mantido por compatibilidade |
| `js/manifest.js` | manifesto rico dos pilotos + fallback | novo na Fase 1 |
| `js/save.js` | migração versionada, backup, exportar/importar | novo na Fase 1 |
| `js/economy.js` | carteira/loja/desafios **por jogo** | loja de manifesto + fallback legado |
| `js/powerups.js` | itens/renascimento antigos | não é carteira global; revisar na Fase 2 |
| `js/ui.js` | menu lateral, dock, atalhos | sem mudanças de contrato |
| `js/portal.js` | home (busca, filtros, destaque) | ainda sem capas por jogo |
| `js/player.js` | moldura + kit `K` | loop, pausa, tutorial, captura de teclado |
| `js/games/*.js` | 74 jogos | profundidade muito desigual |

## 3. Catálogo e profundidade

Distribuição: Arcade 23 · Puzzle 13 · Reflexos 11 · Cartas 9 · Tabuleiro 8 ·
Palavras & Mente 8 · Esportes & Corrida 2.

Profundidade (linhas por função de registro, aproximada):

- Substanciais: Futebol (~1000), Moto (~870), Paciência (~630), Xadrez (~584).
- Médios: Tron (~196), Roleta (~146), Wordle (~109), Flood (~108), Connect 4 (~102).
- Rasos: a maioria tem 30–60 linhas. Exemplos: Guerra 14, Vinte e Um 20,
  Maior ou Menor 21, Porquinho 21, Canhão 32, Come-Come 32, Pouso Lunar 32,
  Asteroides 34, Pong 69.

Consequência: os jogos rasos cumprem o contrato técnico, mas não a Definição de
Pronto da seção 8 (campanha evolutiva, loja própria, tutorial, conquistas).

## 4. Dívida técnica confirmada

1. **Campanhas cosméticas.** Em quase todos os jogos, `A.campaign` só muda
   velocidade/vão/meta. Não há inimigo, regra ou cenário novo por bloco.
2. **Lojas e desafios genéricos.** Fora dos 3 pilotos, `THEMES`/`UPGRADES` e
   `CHALLENGES` são iguais para todos. As melhorias só aumentam moedas.
3. **Ranking com rivais fictícios.** `Arcadia.ranking.bots` gera “rivais
   plausíveis” em torno do recorde. A UI agora rotula esses rivais como
   **META** e explica que são simulados; o texto antigo ainda precisa ser
   revisado em telas futuras.
4. **Home sem identidade visual por jogo.** Cards usam emoji; só a Paciência
   tem imagem. Não há capas 16:9/1:1.
5. **SEO fraco.** Todos os jogos vivem em `game.html?g=id`, com um único
   `<title>`/description. Não há páginas estáticas por jogo, sitemap, PWA ou SW.
6. **Explicação densa.** `Arcadia.rules` tem parágrafos longos. Os pilotos já
   ganharam tutorial interativo; o restante ainda depende do texto.
7. **Duas economias convivendo.** `powerups.js` ainda tem itens/renascimento
   antigos. Não há carteira global (bom), mas a relação entre os dois módulos
   precisa ser simplificada ou documentada na Fase 2.
8. **Performance.** Não há medição de fps. Canvas usa `devicePixelRatio` padrão
   do navegador; partículas de `K.burst` não têm pool, mas têm limite implícito
   por uso. Observador de mutação anima nós de DOM com throttle de 80 ms.

## 5. Causa do “travando a tela” (commit `a62e446`)

O commit `a62e446` (“travando a tela”) fez duas coisas:

1. Adicionou captura de teclado no palco (setas/Espaço/PageUp/PageDown/Home/End
   deixam de rolar a página enquanto a moldura está em foco).
2. Substituiu **as três imagens da marca** por arquivos de **4.249.912 bytes**
   cada (`arcadia.png`, `arcadia-logo.png`, `arcadia-icon.png`), todos com
   ~1254×1254 px. Antes, o logotipo tinha 208 KB.

Causa provável do travamento: as imagens gigantes são decodificadas no header,
no menu lateral e em outras telas. Em celular, isso significa ~12,7 MB de
download e três decodificações grandes no caminho crítico, com bloqueio de main
thread e pressão de memória. O sintoma é tela parada/travada ao abrir ou navegar.

Correção aplicada: imagens otimizadas para 192×192 (17 KB), 512×512 (68 KB) e
1024×1024 (185 KB), mantendo a proporção. A captura de teclado foi mantida, mas
agora está documentada e é liberada ao clicar fora da moldura.

Risco residual: a captura de teclado pode parecer “página travada” em desktop
se o jogador tentar rolar com as setas sem clicar fora do jogo. O comportamento
é intencional (evita rolagem acidental durante a partida) e será coberto por
teste manual na Fase 2.

## 6. Correções feitas na Fase 0/1

- Imagens da marca otimizadas (causa do travamento).
- `K.after` não consome mais o tempo pausado; pausa longa não dispara timers.
- Escudo da Cobrinha não inverte mais para dentro do próprio corpo.
- Tutorial recebe foco de teclado e `Escape`/`Enter` funcionam.
- Classes `pw-locked`/`pw-confirm` da loja ganharam estilo.
- `viewport` do jogo voltou a permitir zoom (acessibilidade).
- Loja da Paciência recalibrada para a duração real das partidas.
- Descrições de desafios deixaram de dizer “hoje” quando a métrica é total.

## 6.1 Fluxo de modos e dificuldade (2026-11-28)

- Toda partida passa por modo (Novo jogo / Continuar / Sobrevivência) e depois
  por dificuldade (Fácil / Normal / Difícil). A escolha fica em `arc:cfg:<id>`.
- Sobrevivência é uma fase única, não grava campanha e usa
  `arc:best:<id>:survival`; o ranking normal filtra partidas de sobrevivência.
- A Cobrinha ganhou dificuldade nativa e sobrevivência com crescimento contínuo.
- `npm run snake` cobre modo, dificuldade persistida e recorde separado.

## 7. Riscos de regressão

- **API compartilhada `K`**: `K.shop`, `K.bump`, `K.actionButton` são novos.
  Qualquer mudança futura precisa atualizar os 3 pilotos no mesmo commit.
- **Economia**: `arc:econ:<id>` ganhou `versao: 2`, `items`, `equipped`,
  `achievements`, `metrics`, `daily`. A migração preserva o original e cria
  `arc:backup`; nunca apagar dados em caso de falha.
- **Catálogo**: `catalogRows` continua sendo lido por portal/player. Migrar
  para manifesto completo sem manter o fallback quebraria os 71 jogos restantes.
- **Ranking**: o rótulo META depende de `row.bot`; qualquer novo ranking precisa
  manter a distinção entre bot e jogador. O ranking normal agora exclui
  `mode === 'survival'`; a visão Sobrevivência usa a chave de recorde própria.
- **Modos/dificuldade**: `A.campaign` trata `mode === 'survival'` como uma fase
  sem save; jogos que usam `C.advance`/`C.finish` precisam continuar checando
  `C.last`. O fallback de dificuldade global escala `dt` apenas em jogos sem
  `A.features[id].difficulty`.
- **Imagens**: manter o orçamento (logo ≤ 80 KB, ícone ≤ 20 KB, capas ≤ 40 KB).
