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
