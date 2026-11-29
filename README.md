# 🕹 ARCADIA — portal de 74 jogos (HTML + CSS + JS puro)

Sem login, sem build, sem dependências. Funciona direto no **GitHub Pages**.
Recordes, favoritos, "recentes" e o progresso de cada jogo ficam salvos no
`localStorage` do navegador.

## ⭐ Destaques de estúdio
- **Cobrinha (Fase 2)** — campanha de 40 fases com 5 biomas, pedras, caçador,
  portais, maçãs podres, maçãs douradas e chefes nas fases 10/20/30/40. Ajuda
  adaptativa após derrotas seguidas e loja com habilidades exclusivas.
- **Pássaro Saltitante (Fase 2)** — 5 biomas, penas douradas, correntes de ar,
  canos móveis e o Corvo Rei nas fases 10/20/30/40. Sobrevivência infinita,
  dificuldade nativa e ajuda adaptativa após 3 quedas seguidas.
- **Dino Corredor (Fase 2)** — 5 biomas, cactos, aves, pedras, crateras,
  meteoros, fósseis dourados e o Rex Sombrio nas fases 10/20/30/40. Salto
  duplo, escudo fóssil, ímã e sobrevivência infinita com loja própria.
- **Quebra-Tijolos (Fase 2)** — 40 fases com tijolos resistentes, explosivos,
  móveis, blindados, indestrutíveis e regenerativos; itens que caem (multibola,
  laser, bola de fogo, câmera lenta, vida extra), chefes com núcleo exposto a
  cada 10 fases, modo Caos e sobrevivência com recorde próprio.
- **Lote Cartas & Sorte (P3)** — Vinte e Um, Guerra, Maior/Menor, Caça-Níquel,
  Porquinho, Cara ou Coroa, Roleta e Dados Poker ganharam loja própria,
  tutorial, desafios, conquistas e efeitos reais. Nos jogos de azar a loja é só
  cosmético/conveniência: nada muda as probabilidades nem vale dinheiro real.
- **Futebol de Campo** — estádio com torcida animada, gramado listrado, goleiros
  que se esticam, chute carregado, pique com stamina, IA com ataque/defesa,
  clima (dia/noite/chuva), modo 2 jogadores e campeonato de 3 rodadas com gol de ouro.
- **Moto Veloz** — 3 circuitos (cidade, deserto e neon), estrada sinuosa com curvas
  reais, nitro, boost pads, combo de quase-acidente, carros e caminhões, faíscas,
  fumaça e HUD completo.
- **Campanhas de 40 fases** nos jogos de arcade e nos puzzles de progressão: metas, dificuldade crescente e tela de vitória ao completar a fase 40.
- **Pausa em qualquer jogo** pelo botão ⏸ ou pela tecla `P`.
- **Ajustes por jogo**: som, volume, vibração, controles de toque, dificuldade,
  duração, voltas, clima do estádio e densidade do trânsito.

## 🧭 Produto (Fase 1)
- **Modos antes da partida**: Novo jogo, Continuar (quando há progresso salvo) e
  Sobrevivência (uma fase, com recorde próprio e sem alterar a campanha). Depois
  do modo, o jogador escolhe Fácil, Normal ou Difícil; a escolha fica salva nos
  Ajustes daquele jogo.
- **Tutorial interativo** na primeira partida de cada jogo migrado, com opção de
  pular e de rever nos Ajustes.
- **Loja própria por jogo** nos carro-chefe Cobrinha, Pássaro Saltitante, Dino
  Corredor, Quebra-Tijolos e Paciência e no lote Cartas & Sorte (Vinte e Um,
  Guerra, Maior/Menor, Caça-Níquel, Porquinho, Cara ou Coroa, Roleta e Dados
  Poker): skins, habilidades com recarga, modos de jogo e cenários exclusivos.
- **Conquistas** e **desafio diário** com sequência de dias, sempre pagos na
  moeda do jogo jogado.
- **Rivais do ranking rotulados como META**: são metas simuladas, não jogadores
  reais.
- **Exportar/importar progresso** em JSON nos Ajustes (troca de aparelho sem
  backend).
- **Persistência versionada** com backup automático antes de migrar; dados
  antigos nunca são apagados.

## 🎒 Progressão 100% individual
- **Não existe carteira, bolsa, loja ou desafios globais do site.** Cada jogo
  tem a própria moeda, a própria loja e os próprios desafios.
- **Também não existe vida infinita, renascimento automático, multiplicador
  global de pontos nem drops compartilhados.** Qualquer melhoria pertence ao
  jogo em que foi comprada e só vale ali.
- A home não mostra saldo, loja nem desafios: tudo aparece apenas dentro da
  página do jogo, com a moeda daquele jogo.

## 🪙 Economia por jogo
- **Cada jogo tem a própria carteira** (`arc:econ:<id>`), com saldo, ganhos, partidas, recorde, temas e desafios resgatados.
- As moedas do jogo são ganhas ao terminar partidas e ao concluir fases; o valor depende do placar, do recorde e do modo (história/campeonato).
- **Loja do jogo** no header (pílula 🪙), no menu pré-jogo e na pausa: skins, habilidades, modos e cenários exclusivos nos jogos migrados. Jogos ainda não migrados usam os temas de mesa antigos. Na Paciência, a loja também vende baralhos.
- **Desafios próprios**: jogos migrados têm metas ligadas às métricas reais; os demais usam jogar 3/10 partidas e acumular moedas. Tudo pago na moeda do jogo.
- O cenário de cada partida usa a marca **GPWEB** como mesa de fundo, tingida pelo tema escolhido e pela categoria do jogo.
- A home não mostra saldo, bolsa, loja nem desafios: esses elementos existem só no jogo, com a moeda daquele jogo.

## Como publicar no GitHub Pages
1. Crie um repositório no GitHub e envie **o conteúdo desta pasta** (o `index.html` precisa ficar na raiz).
2. No repositório: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`**.
3. Em ~1 minuto o site estará em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

> **O que é o `.nojekyll`?** É um arquivo vazio (0 bytes) na raiz do projeto. Ele diz ao
> GitHub Pages para **não processar o site com Jekyll**. Assim os arquivos são publicados
> exatamente como estão, sem build, sem demora e sem ignorar pastas/arquivos que começam
> com `_` ou `.`. Ele não afeta o funcionamento local; pode manter sem medo.

> Para testar localmente: `python3 -m http.server` dentro da pasta e abra `http://localhost:8000`.
> (Abrir o `index.html` com duplo clique também funciona, exceto a página do jogo, que carrega scripts dinamicamente — prefira o servidor local.)

## Navegação e visual
- **Logotipo oficial** (`images/arcadia-logo.png`) no header e no menu lateral, com favicon próprio.
- **Header fixo** no topo com busca instantânea (atalho `/`).
- **Menu lateral animado** (hambúrguer) com Início, Favoritos, Recentes, Jogo aleatório e todas as categorias.
- **Dock fixo no rodapé** (celular) com cinco atalhos, pensado para toque (com área segura do iPhone).
- **Barra de progresso** de rolagem no topo, cards com entrada em cascata e animações de feedback.
- Tudo responsivo, inclusive em telas pequenas, e respeitando `prefers-reduced-motion`.

## Estrutura
```
index.html          → home (destaque do dia, busca, categorias, favoritos, recentes)
game.html           → página que carrega qualquer jogo (?g=id)
.nojekyll           → arquivo vazio que desativa o Jekyll no GitHub Pages
images/
  gpweb.webp        → marca GPWEB transparente usada como cenário/mesa (≤ 40 KB)
  capa.webp         → capa da Paciência (WebP ≤ 40 KB)
  arcadia.png       → logotipo original (fonte)
  arcadia-logo.png  → logotipo otimizado usado no header e no menu lateral
  arcadia-icon.png  → ícone/favicon gerado a partir do logotipo
css/style.css       → todo o visual (inclui a seção de navegação avançada)
js/common.js        → utilidades, som (WebAudio), favoritos, efeitos e store
js/catalog.js       → LISTA DE JOGOS (nome, ícone, descrição, controles, arquivo)
js/manifest.js      → ficha rica por jogo (tutorial, loja, desafios, conquistas)
js/save.js          → migração versionada, backup e exportar/importar progresso
js/ui.js            → menu lateral, dock inferior, progresso de scroll e atalhos
js/portal.js        → lógica da home (filtros, busca e hash da URL)
js/economy.js       → carteira/loja/desafios por jogo, temas de mesa e cenário da marca
js/player.js        → moldura do jogo + "kit" (loop, teclado, toque, canvas, placar)
docs/               → auditoria, plano, decisões, economia e backlog
tools/              → testes dev-only (Node/Playwright); não vão para o site
js/games/
  arcade1.js  arcade2.js  arcade3.js   → jogos de ação (canvas)
  snake.js  flappy.js  dino.js  breakout.js → carro-chefe da Fase 2 (arquivos próprios)
  puzzle1.js  puzzle2.js               → 13 puzzles
  board.js                             → 8 jogos de tabuleiro (com IA, inclui Xadrez)
  mente.js                             → 8 jogos de palavras/conhecimento
  reflex.js                            → 11 jogos de reflexo/clicker
  cards.js                             → 9 jogos de cartas/sorte (8 com loja própria)
  sports.js                            → Futebol de Campo e Moto Veloz (canvas avançado)
```

## Controles dos jogos em destaque
**Futebol de Campo**
- J1: `WASD` move, `Shift` esquerdo corre, segure `Espaço` para carregar o chute.
- J2: setas movem, `Shift` direito corre, segure `Enter` para carregar o chute.
- No celular, o direcional e o botão ● aparecem automaticamente.
- Torneio: 3 partidas eliminatórias; empate leva à prorrogação com gol de ouro.

**Moto Veloz**
- `← →` ou `A D` desviam, `↑` acelera, `↓` freia e `Espaço` usa o nitro.
- No celular, deslize para trocar de faixa e use os botões ◀ ▶ ●.
- Complete as voltas de cada circuito; passar raspando nos carros aumenta o combo.

## Adicionando um jogo novo
1. Em qualquer arquivo de `js/games/` (ou um novo), registre:
```js
Arcadia.register('meujogo', K => {
  K.canvas(480, 480);               // cria um canvas que se ajusta à tela
  K.loop(dt => {                    // game loop (dt em segundos)
    K.R(0, 0, 480, 480, '#000');    // K.R retângulo, K.C círculo, K.T texto
    if (K.keys.ArrowLeft) { /* ... */ }
  });
  // K.addScore(10)  K.over('Fim!')  K.sfx('coin')  K.pad('arrows')  K.swipe()
});
```
2. Adicione uma linha em `js/catalog.js` apontando para o arquivo.

Recursos do kit `K`: `setScore/addScore`, `over(msg, score, naoSalvar)`, `low=true` (menor pontuação é melhor), `fmt`, `onKey`, `keys`, `dir()`, `pad()` (botões de toque), `swipe()`, `after/every` (timers com limpeza automática), `pos(e)` (coordenadas no canvas).

## Jogos com loja e tutorial próprios
Os manifestos ficam em `js/manifest.js`. O jogo acessa o que foi comprado pelo
kit, sem falar com o `localStorage` diretamente:

```js
const skin = K.shop.equipped('skin');     // id do item equipado
const temIma = K.shop.owns('ima');        // item comprado?
K.bump('frutas');                          // alimenta desafios/conquistas
K.actionButton('🧲', usarIma, 'Ímã (E)'); // botão de habilidade no toque
```

Ao adicionar um item, declare `loja.moeda` e `loja.itens` no manifesto, use o
efeito no jogo e registre o balanceamento em `docs/ECONOMIA.md`. Itens de
gameplay precisam de limite por fase/partida; cosméticos não.

## Testes (desenvolvimento)
Nada em `tools/` é necessário para o site publicado.

```bash
cd tools && npm install
npm run smoke    # home + 74 jogos em Chrome headless
npm run verify   # catálogo, migração, lojas e tutorial dos pilotos
npm run snake    # blocos de mecânica da Cobrinha + ajuda adaptativa
npm run flappy   # blocos de mecânica do Pássaro + sobrevivência
npm run dino     # blocos de mecânica do Dino + loja + sobrevivência
npm run breakout # blocos de mecânica do Quebra-Tijolos + loja + sobrevivência
npm run cards    # lote Cartas & Sorte: cosméticos, itens, modos, loja e manifesto
npm run economy  # calibração medida da curva de moedas dos jogos migrados
npm run lint     # catálogo, manifesto, lojas únicas e código ↔ manifesto
npm test         # lint + smoke + verify + 4 carro-chefe + cards + economia
```

O CI em `.github/workflows/ci.yml` roda `npm test` em todo push/PR. Nada em
`tools/` ou no CI é necessário para o site publicado.

Detalhes e Lighthouse em `tools/README.md`. Auditoria, plano e decisões ficam
em `docs/`.

## Observações
- O Quiz de Bandeiras usa imagens de `flagcdn.com` (precisa de internet). Os demais jogos funcionam offline.
- Fontes, bandeiras e arte própria estão creditadas em `CREDITS.md`.
- As fontes vêm do Google Fonts; sem internet o site usa fontes do sistema.
- Se o navegador bloquear o `localStorage`, o jogo continua funcionando na aba
  com armazenamento em memória e avisa de forma discreta.
