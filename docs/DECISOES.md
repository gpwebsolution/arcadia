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
