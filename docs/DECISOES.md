# DECISÕES — ARCADIA

Formato: contexto → decisão → consequência.

## D-001 — Manifesto convive com `catalogRows`

**Contexto:** o catálogo antigo é lido por home, player, economia e testes.
Trocar o formato de uma vez quebraria 71 jogos.

**Decisão:** manter `catalogRows` e `Arcadia.catalog`; criar `js/manifest.js`
com `A.manifestFor(id)` que devolve o manifesto rico quando existe e um
manifesto de emergência derivado do catálogo quando não existe.

**Consequência:** os pilotos evoluem sem regressão; a migração pode ser feita
jogo a jogo. O fallback não tem loja/tutorial/conquistas.

## D-002 — Economia versionada sem trocar as chaves

**Contexto:** jogadores já têm `arc:econ:<id>`, `arc:best:<id>`,
`arc:story:<id>` e `arc:cfg:<id>` salvos.

**Decisão:** manter exatamente as mesmas chaves e adicionar `versao: 2` ao
estado da economia. Antes de migrar, gravar uma fotografia em `arc:backup`.
Falha de migração mantém o original e avisa de forma discreta.

**Consequência:** nenhum dado é apagado; o jogador pode exportar/importar JSON
para trocar de aparelho. Dados antigos continuam legíveis por `economy.read`.

## D-003 — Loja declarada no manifesto, não no código do jogo

**Contexto:** `THEMES`/`UPGRADES` globais tornavam todas as lojas iguais.

**Decisão:** cada jogo declara `loja.moeda` e `loja.itens` no manifesto. O jogo
consome os efeitos via `K.shop.owns/equipped/item`; a economia cuida de compra,
equipar, saldo e persistência. Jogos não migrados continuam com a loja antiga.

**Consequência:** lojas têm identidade própria e o código do jogo fica simples.
Toda habilidade precisa ser lida no início da partida (comprar no meio exige
reiniciar para aplicar).

## D-004 — Tipos de item e limites de balanceamento

**Contexto:** “+10% de moedas” não muda a experiência.

**Decisão:** aceitar `skin`, `habilidade`, `modo`, `cenario`, `tema` e
`consumivel`. Habilidades têm recarga por fase/partida, duração curta e/ou
limite de uso. Modos alteram regra e podem aumentar recompensa, mas cobram algo
(mais velocidade, compra de 3 cartas etc.).

**Consequência:** comprar muda o jogo de verdade. O balanceamento fica
documentado em `docs/ECONOMIA.md` e precisa ser revisto na Fase 5.

## D-005 — Tutorial declarativo com flag por jogo

**Contexto:** regras em parágrafo não ensinam em 20 segundos.

**Decisão:** `tutorial: [passo, ...]` no manifesto, 3–5 passos curtos, exibido
na primeira partida e controlado por `arc:tut:<id>`. O jogo pausa por baixo; o
jogador pode pular ou rever nos Ajustes.

**Consequência:** onboarding uniforme e barato. O tutorial não destaca um
elemento específico da tela (versão futura pode evoluir para `alvo`).

## D-006 — Rivais do ranking são rotulados como META

**Contexto:** `Arcadia.ranking.bots` gera rivais plausíveis em torno do recorde.

**Decisão:** manter os rivais como metas de progressão, mas marcá-los com o selo
**META** e explicar que são simulados. Não apresentar como jogadores reais.

**Consequência:** honestidade sem precisar de backend. Leaderboard real só
existe se houver servidor no futuro.

## D-007 — Imagens otimizadas e captura de teclado explícita

**Contexto:** o commit `a62e446` colocou três PNGs de 4,2 MB e adicionou captura
de setas/Espaço no palco. O sintoma relatado foi “travando a tela”.

**Decisão:** otimizar as imagens (192/512/1024 px, 17/68/185 KB) e manter a
captura de teclado apenas enquanto a moldura está em foco, liberando ao clicar
fora. O zoom do navegador foi reabilitado.

**Consequência:** o caminho crítico de carregamento deixou de decodificar
~12,7 MB. A rolagem por teclado continua previsível fora do jogo.

## D-008 — Ferramentas de desenvolvimento fora do runtime

**Contexto:** a restrição proíbe build/dependências no site publicado.

**Decisão:** `tools/` é dev-only, com Node + Playwright, e nada ali é necessário
para o site funcionar. `tools/node_modules` e relatórios ficam no `.gitignore`.

**Consequência:** testes automatizados sem violar o GitHub Pages estático.

## D-009 — Paciência mantém baralhos legados

**Contexto:** a Paciência já vendia baralhos em `arc:sol:decks`/`arc:sol:deck`.

**Decisão:** a loja nova usa itens de gameplay/cenário e a seção de baralhos
continua funcionando com as chaves antigas. O item de cenário “Veludo Verde”
é aplicado por classe CSS.

**Consequência:** nenhum baralho comprado é perdido. A loja da Paciência é a
única que combina dois catálogos (itens + baralhos).

## D-010 — Cobrinha da Fase 2: mecânicas por bloco e ajuda adaptativa

**Contexto:** a campanha de 40 fases da Cobrinha só mudava velocidade e meta.
A Definição de Pronto da Fase 2 pede novidade mecânica real a cada bloco,
chefe a cada 10 fases e dificuldade adaptativa leve.

**Decisão:** a Cobrinha passou a ter elementos introduzidos por bloco —
pedras (6+), caçador (11+), portais (16, 25 e 35+), maçã podre (21+) e chefe
(10, 20, 30 e 40) —, metas alternadas (frutas, maçãs douradas e chefe) e cinco
biomas. Caçador e chefe não se movem para cima da cabeça; a colisão só acontece
quando o jogador entra neles. Após 3 mortes seguidas na mesma fase, a próxima
tentativa ganha “modo calmo” (12% mais lenta, uma pedra a menos e escudo grátis),
controlado por `arc:snake:fails` e zerado ao concluir a fase.

**Consequência:** a campanha ensina uma regra nova sem parágrafos e sem tornar
o jogo trivial. O estado adaptativo é local, não mexe em moedas e não afeta
outros jogos. As métricas novas (`ouros`, `chefes`) alimentam desafios e
conquistas próprios. A dificuldade precisa ser confirmada em teste manual na
Fase 5.

## D-011 — Modos e dificuldade antes da partida

**Contexto:** a dificuldade só aparecia nos Ajustes de 8 jogos, e não havia um
fluxo único de Novo jogo / Continuar / Sobrevivência. A Cobrinha precisava de
um modo de uma fase com recorde próprio, sem mexer na campanha salva.

**Decisão:** todo jogo passa por duas telas antes de iniciar: (1) modo — Novo
jogo, Continuar (só em campanha com progresso) e Sobrevivência — e (2)
dificuldade Fácil/Normal/Difícil. A escolha é persistida em `arc:cfg:<id>` e
também aparece nos Ajustes. "Novo jogo" em campanha pede confirmação quando há
fase > 1 salva. Sobrevivência é uma fase única, não grava `arc:story:<id>` e usa
o recorde separado `arc:best:<id>:survival`; o ranking normal ignora partidas
de sobrevivência e a aba Ranking ganhou a visão Sobrevivência. Jogos com
dificuldade própria usam o fator nativo; os demais recebem um multiplicador
global de `dt` (0,88 no Fácil e 1,12 no Difícil) como fallback.

**Consequência:** nenhum progresso antigo é apagado e o recorde de sobrevivência
não se mistura ao da campanha. O fallback global é sutil em jogos de passo fixo;
a integração profunda de cada um fica para a Fase 2/5. A Cobrinha usa a
dificuldade nativa para velocidade e a sobrevivência para crescer até bater.

## D-012 — Pássaro da Fase 2: biomas, correntes de ar e Corvo Rei

**Contexto:** a campanha do Pássaro só reduzia o vão e aumentava a velocidade.
A Definição de Pronto da Fase 2 pede novidade mecânica a cada bloco, chefe a
cada 10 fases e dificuldade adaptativa leve.

**Decisão:** a campanha passou a ter cinco biomas (Campo, Entardecer, Noite,
Tempestade e Aurora), penas douradas (fases 5/15/25/35), correntes de ar
alternadas (fase 6+), canos móveis (fase 11+) e o Corvo Rei (10/20/30/40). O
chefe é um gate móvel: cada travessia causa 1 dano e lança penas; a colisão
só mata quando o pássaro toca o corpo, não o vão. A dificuldade nativa usa
`K.difficulty` (fácil/normal/difícil) e a sobrevivência é infinita, com
recorde em `arc:best:flappy:survival`. Após 3 mortes seguidas, o “modo calmo”
reduz 10% da velocidade, aumenta o vão e dá escudo grátis, controlado por
`arc:flappy:fails`.

**Consequência:** o jogo ensina uma regra nova sem parágrafos, tem chefe
próprio e não torna a compra de itens obrigatória. O teste `npm run flappy`
cobre os blocos de mecânica, a sobrevivência, a dificuldade e o manifesto.
A dificuldade e o balanceamento ainda precisam de teste manual na Fase 5.

## D-013 — Dino da Fase 2: manifesto fechado, loja própria e Rex Sombrio

**Contexto:** o Dino foi reescrito no código com biomas, fósseis, chefes e
consultas a `K.shop.owns/equipped`, mas não tinha entrada em `js/manifest.js`.
A loja caía no manifesto de emergência (`loja: null`), então escudo, salto
duplo, ímã, modos e cenário eram inalcançáveis. As métricas `metros`, `fosseis`
e `chefes` não alimentavam desafios nem conquistas, e não havia teste próprio.

**Decisão:** criar o manifesto `dino` casando exatamente com os ids já usados no
código: skins `skin-neon`/`skin-ouro`; habilidades `escudo-fossil`,
`salto-duplo` e `ima-fosseis`; modos `modo-turbo` e `modo-noite`; cenário
`cenario-por-do-sol`. A moeda é **Fósseis 🦴**. O tutorial tem 5 passos, há 5
desafios e 6 conquistas ligados a `metros`, `fosseis`, `chefes`, `fase` e
`recorde`. `Arcadia.features.dino` habilita dificuldade nativa e as regras
foram reescritas em tópicos. O teste `npm run dino` cobre os blocos de
mecânica, ajuda adaptativa, sobrevivência, dificuldade, compra/equipamento de
todos os itens e o manifesto.

**Consequência:** o Dino cumpre a mesma Definição de Pronto de Cobrinha e
Pássaro, e o novo `npm run lint` impede que um jogo volte a referenciar item
inexistente ou métrica sem uso. O salto duplo é limitado a um segundo salto por
pulo; o escudo absorve uma batida por fase; o ímã dura 5 s e é usado uma vez por
fase. O balanceamento ainda precisa de teste manual em celular na Fase 5.

## D-014 — `powerups.js` removido; economia única por jogo

**Contexto:** `js/powerups.js` (840 linhas) descrevia itens, bolsa, vida extra,
vida infinita, renascimento e desafios compartilhados. O arquivo já estava
neutralizado por um `return` no topo e não era carregado por `index.html` nem
por `game.html`, mas continuava no repositório e no BACKLOG como sistema
concorrente.

**Decisão:** remover o arquivo. A única progressão é a de `js/economy.js`, com
chave `arc:econ:<id>`, moeda própria e itens declarados no manifesto. Não há
vida infinita, renascimento automático, drops compartilhados nem carteira
global.

**Consequência:** o código morto e a ambiguidade documental somem; nenhum dado
salvo do jogador é afetado, pois as chaves antigas de economia continuam as
mesmas e a migração segue em `js/save.js`.

## D-015 — `arcade1.js` dividido por jogo

**Contexto:** `arcade1.js` tinha 1668 linhas com 7 jogos. Abrir Pong baixava
também Cobrinha, Pássaro e Dino (mais de 1.500 linhas desnecessárias).

**Decisão:** extrair Cobrinha, Pássaro Saltitante e Dino para
`js/games/snake.js`, `js/games/flappy.js` e `js/games/dino.js`, cada um com seu
próprio IIFE e `A.register`. O campo `arquivo` do catálogo aponta para o novo
arquivo. `arcade1.js` mantém Pong, Quebra-Tijolos, Invasores e Asteroides.

**Consequência:** o carregamento passa a baixar apenas o jogo aberto. O
`lint-manifest` confere que o arquivo do catálogo contém o `A.register` do id.
Novos arquivos de jogo com mais de ~600 linhas devem seguir o mesmo critério.

## D-016 — Efeitos reduzidos configuráveis e pool de partículas

**Contexto:** `A.reduceMotion` era lido uma única vez no carregamento a partir
de `prefers-reduced-motion`. Quem não expõe a media query (ou quer menos efeitos
mesmo com o sistema animado) não tinha como desligar tremor, confete e
partículas. `K.burst` também criava e descartava objetos a cada batida.

**Decisão:** `A.reduceMotion` passa a ser mutável; `A.setReduceMotion(valor)`
guarda a escolha em `arc:reduceFx` e os Ajustes ganham o interruptor "Reduzir
efeitos" (vale para todos os jogos). `K.burst` usa um pool fixo de até 240
partículas e remove as mortas por troca com a última (sem `splice` no meio).
O canvas de efeitos já limita `devicePixelRatio` a 2.

**Consequência:** o jogador controla os efeitos sem depender do sistema; o
número de partículas tem teto e a pressão no coletor de lixo cai. O tutorial
e os testes continuam funcionando, e `npm run snake/flappy/dino` cobre o
caminho com `prefers-reduced-motion`.

## D-017 — Tutorial com destaque opcional de elemento

**Contexto:** o D-005 deixou o destaque de elementos da tela como versão futura.
O tutorial centralizado não mostrava onde ficava o canvas ou os controles.

**Decisão:** cada passo do tutorial pode ser uma string (comportamento antigo)
ou `{ texto, alvo }`, sendo `alvo` um seletor CSS. Quando existe e é encontrado,
o fundo do tutorial fica transparente e um recorte iluminado (`.tut-spot`)
destaca o elemento, reposicionado no resize. Sem alvo, o tutorial continua
centralizado. O `lint-manifest` valida texto e tipo de `alvo`. O Dino usa o
canvas (`.cv`) no primeiro passo como demonstração.

**Consequência:** os jogos podem apontar para a área de jogo ou para um botão
sem duplicar lógica no player. Nenhum manifesto antigo precisa mudar.

## D-018 — Calibração da economia medida por ferramenta

**Contexto:** a tabela de `docs/ECONOMIA.md` era uma estimativa manual e não
refletia a fórmula real depois dos ajustes dos pilotos.

**Decisão:** `tools/economy.mjs` simula 12 partidas casuais nos quatro jogos
migrados chamando a mesma `A.economy.award` do site e somando os bônus de fase
da campanha. O cenário (pontuação, fases e frequência de recorde) fica no topo
da ferramenta; o relatório bruto vai para `report-economy.json`. A tabela do
`ECONOMIA.md` passa a usar os valores medidos e `npm run economy` entra no
`npm test`.

**Consequência:** mudanças de fórmula ou preço quebram o teste ou exigem
atualizar a tabela no mesmo commit. A simulação não substitui o teste manual
de ritmo no celular, que segue em "Pendente de teste manual".

## D-019 — Quebra-Tijolos como quarto carro-chefe

**Contexto:** o Quebra-Tijolos tinha 45 linhas em `arcade1.js`, sem loja,
tutorial, desafios, chefes ou itens que caem. Era um dos jogos mais rasos do
catálogo e abria baixando o arquivo inteiro de arcade.

**Decisão:** extrair o jogo para `js/games/breakout.js` e reescrevê-lo como
campanha de 40 fases. Tijolos comuns, resistentes, blindados, explosivos,
móveis, indestrutíveis e regenerativos; núcleos que soltam itens (multibola,
raquete larga/estreita, laser, bola de fogo, câmera lenta e vida extra); chefe
com núcleo exposto e ondas de tiro a cada 10 fases; modo Sobrevivência com
ondas infinitas. A loja tem 7 itens: 2 skins, rede de segurança, laser
inicial, modo Caos, 2 cenários. Métricas `tijolos`, `itens` e `chefes`
alimentam 5 desafios e 6 conquistas. O teste `npm run breakout` cobre níveis
1/5/6/10/11/15/16/21/25/40, ajuda adaptativa, menos movimento, sobrevivência,
dificuldade, compra de todos os itens e manifesto.

**Consequência:** o jogo cumpre a Definição de Pronto e passa a baixar só o
próprio arquivo. A simulação da economia ganhou a linha do Quebra-Tijolos. O
balanceamento fino (chefes e itens) ainda depende de teste manual em celular.

## D-020 — Lote Cartas & Sorte com loja própria sem alterar probabilidades

**Contexto:** oito jogos de `js/games/cards.js` (Vinte e Um, Guerra,
Maior/Menor, Caça-Níquel, Porquinho, Cara ou Coroa, Roleta e Dados Poker) não
tinham manifesto, loja, tutorial, desafios nem conquistas, apesar de já terem
regras e economia básica.

**Decisão:** cada um recebeu manifesto completo com 6 itens (2 skins, 2
habilidades limitadas por partida, 1 modo com trade-off e 1 cenário), tutorial
de 5 passos, 4 desafios e 3 conquistas. Os efeitos leem `K.shop.owns`/
`K.shop.equipped` e alimentam métricas próprias via `K.bump`. O helper
`shopLook` aplica cenário (`--table-a`/`--table-b`) e skin (`--card-back`,
`--dice-face`, `--coin-face`, `--slot-frame`). Nos jogos de azar a loja não
mexe em probabilidades: dica, contador, histórico e repetir aposta são
conveniência. `tools/cards.mjs` (`npm run cards`) cobre cosméticos, itens,
modos, uma jogada, compra/equipamento e manifesto dos oito.

**Consequência:** o lote cumpre a Definição de Pronto sem novos arquivos de
jogo e entra no `npm test`. A calibração de moedas desses títulos fica para
quando forem incluídos em `tools/economy.mjs`.

## D-021 — Moeda própria do jogo, sem o 🪙 genérico

**Contexto:** a Paciência e outros jogos exibiam o ícone genérico 🪙 como
“fallback” de moeda, mesmo quando o manifesto define uma moeda temática (a
Paciência usa 🃏). Isso quebrava a identidade por jogo e confundia o preço dos
baralhos com uma moeda que não era a do jogo.

**Decisão:** remover o fallback de moeda em `js/economy.js`. `currency()` usa a
moeda do manifesto, depois o mapa `CURRENCY` e, por fim, o nome da categoria com
o **ícone do próprio jogo** — nunca um 🪙 genérico. A home da Paciência, o HUD,
o prêmio de fase, os botões de aposta do Vinte e Um e os atalhos de loja no hub
e na pausa passam a usar `A.economy.currencyIcon(id)`. O 🪙 só aparece onde é a
moeda real do jogo (Cara ou Coroa).

**Consequência:** cada jogo mostra sua moeda (🃏 na Paciência, 🂡 no Vinte e Um,
🎖️ na Guerra etc.). Dados antigos de `owned`/`theme` continuam preservados; a
mudança é só de exibição.
