# ECONOMIA — ARCADIA

Regra central: **progressão 100% individual**. Não existe carteira, bolsa, loja
ou desafio compartilhado entre jogos. Cada jogo tem sua chave `arc:econ:<id>` e
sua moeda temática — sem ícone genérico de fallback: a moeda vem do manifesto,
do mapa `CURRENCY` ou, por último, do ícone do próprio jogo (D-021).

## 1. Modelo de dados

```js
// arc:econ:<id>
{
  versao: 2,
  coins: 0,            // saldo atual
  earned: 0,           // total ganho (histórico)
  plays: 0,            // partidas iniciadas
  best: null,          // melhor resultado na economia
  owned: ['default'],  // temas antigos (compatibilidade)
  theme: 'default',    // tema antigo
  claims: [],          // desafios resgatados
  upgrades: [],        // melhorias antigas
  items: [],           // itens da loja nova comprados
  equipped: {},        // por tipo: skin, habilidade, modo, cenario, tema
  achievements: [],    // ids de conquistas desbloqueadas
  metrics: {},         // frutas, canos, fases, recorde...
  daily: { date, plays, wins, claimed, streak, lastClaim }
}
```

- Backup automático antes de migrar: `arc:backup`.
- Exportar/importar: Ajustes do jogo → “Exportar progresso”/“Importar progresso”.
- `localStorage` bloqueado: `A.store` mantém tudo em memória na aba e avisa de
  forma discreta; nada quebra.

## 2. Tipos de item

| Tipo | O que muda | Limite obrigatório |
|---|---|---|
| `skin` | visual do personagem | nenhum (cosmético) |
| `habilidade` | efeito de gameplay | 1× por fase/partida, duração curta |
| `modo` | regra/variação | trade-off explícito |
| `cenario` | cenário/tabuleiro | cosmético |
| `tema` | mesa/baralho | cosmético |
| `consumivel` | uso único | quantidade limitada |

Nenhuma habilidade pode encerrar a partida, dar vitória automática, vida
infinita ou multiplicador global. Modos que aumentam recompensa cobram algo.

## 3. Lojas dos pilotos

### Cobrinha — moeda “Maçãs Douradas” 🍎

| Item | Tipo | Custo | Efeito/limite |
|---|---|---:|---|
| Cobra Neon | skin | 90 | corpo luminoso |
| Cobra Real | skin | 220 | escamas douradas + coroa |
| Ímã de Frutas | habilidade | 260 | atrai a fruta por 5 s, 1×/fase (E ou 🧲) |
| Escudo de Escamas | habilidade | 380 | absorve 1 batida/fase e desvia |
| Jardim Zen | modo | 340 | paredes viram passagens |
| Noite Estrelada | modo | 460 | cenário escuro, pontos ×2 |
| Outono | cenário | 160 | tabuleiro em tons de outono |

**Fase 2 — campanha evolutiva.** A Cobrinha ganhou elementos por bloco de fases:
pedras (fase 6+), caçador que persegue a cabeça (fase 11+), portais (fases 16,
25 e 35+), maçã podre que tira 1 de progresso (fase 21+) e chefe nas fases 10,
20, 30 e 40. Maçãs douradas valem 2 de progresso e ferem o chefe. Biomas mudam a
cada 10 fases (Jardim, Caverna, Noite, Vulcão, Cosmos). A pontuação por maçã é
10, dourada 25 e chefe 150; a Noite Estrelada dobra os pontos. O caçador e o
chefe nunca andam para cima da cabeça: só matam se o jogador entrar neles, o que
mantém a morte previsível. As fases de chefe não têm pedras nem maçã podre.

**Ajuda adaptativa.** Após 3 mortes seguidas na mesma fase, a próxima tentativa
aplica “modo calmo”: velocidade 12% menor, uma pedra a menos e um escudo grátis.
A contagem fica em `arc:snake:fails` e zera ao concluir a fase. Não é anunciada
como recompensa nem altera moedas.

### Pássaro Saltitante — moeda “Penas de Ouro” 🪶

| Item | Tipo | Custo | Efeito/limite |
|---|---|---:|---|
| Pássaro Fênix | skin | 100 | penas em chamas |
| Pássaro Robô | skin | 230 | metal azul e LED |
| Escudo de Penas | habilidade | 280 | absorve 1 cano/fase |
| Vento a Favor | habilidade | 340 | queda leve por 4 s, 1×/fase |
| Voo Noturno | modo | 440 | céu noturno, pontos ×2 |
| Turbo | modo | 600 | canos 35% mais rápidos, pontos ×3 |
| Mar de Nuvens | cenário | 180 | céu claro com nuvens |

**Fase 2 — campanha evolutiva.** A campanha ganhou cinco biomas (Campo,
Entardecer, Noite, Tempestade e Aurora), penas douradas, correntes de ar
alternadas, canos móveis e o Corvo Rei nas fases 10/20/30/40. O chefe é um
gate móvel: atravesse o vão para causar 1 dano (3 a 5 travessias por chefe) e
desvie das penas lançadas. A fase de penas douradas (5/15/25/35) só avança
coletando as penas. O escudo absorve uma batida por fase; o Vento a Favor
reduz a queda por 4 s, uma vez por fase. A dificuldade nativa multiplica a
velocidade e amplia/reduz o vão.

**Ajuda adaptativa.** Após 3 mortes seguidas na mesma fase, a próxima tentativa
aplica “modo calmo”: 10% mais lento, vão 14 px maior e escudo grátis. A
contagem fica em `arc:flappy:fails` e zera ao concluir a fase.

**Sobrevivência.** Fase infinita, sem save de campanha. A cada 5 canos a
velocidade aumenta; canos móveis entram a partir de 10 e correntes de ar a
partir de 20. O recorde fica em `arc:best:flappy:survival`.

### Dino Corredor — moeda “Fósseis” 🦴

| Item | Tipo | Custo | Efeito/limite |
|---|---|---:|---|
| Dino Neon | skin | 100 | escamas luminosas com rastro |
| Dino Dourado | skin | 240 | escamas e espinhos dourados |
| Salto Duplo | habilidade | 220 | um segundo salto por pulo |
| Escudo Fóssil | habilidade | 300 | absorve 1 batida/fase e desvia o obstáculo |
| Ímã de Fósseis | habilidade | 320 | atrai fósseis por 5 s, 1×/fase (E ou 🧲) |
| Turbo Cretáceo | modo | 420 | corrida 35% mais rápida, pontos ×3 |
| Noite Cretácea | modo | 460 | cenário escuro, pontos ×2 |
| Pôr do Sol | cenário | 170 | céu alaranjado em todos os biomas |

**Fase 2 — campanha evolutiva.** A campanha tem cinco biomas (Deserto, Cânion,
Noite, Tempestade e Aurora). Aves entram na fase 6, pedras na 11, crateras na
16 e meteoros na 26. Fases múltiplas de 5 são de coleta de fósseis; fases
múltiplas de 10 são chefe. O Rex Sombrio persegue atrás e lança brasas; cada
trecho de 800 + fase × 20 unidades vence 1 HP (3 a 5 trechos). Fósseis valem
25 pontos e o chefe 50 por trecho. Noite Cretácea dobra e Turbo Cretáceo
triplica os pontos. O escudo absorve uma batida por fase; o ímã dura 5 s e é
usado uma vez por fase; o salto duplo permite um segundo salto por pulo.

**Ajuda adaptativa.** Após 3 mortes seguidas, a próxima tentativa aplica “modo
calmo”: corrida 10% mais lenta, mais espaço entre obstáculos e escudo grátis.
A contagem fica em `arc:dino:fails` e zera ao concluir a fase.

### Paciência — moeda “Moedas de Paciência” 🃏

| Item | Tipo | Custo | Efeito/limite |
|---|---|---:|---|
| Desfazer Estendido | habilidade | 60 | histórico de 240 → 400 jogadas |
| Reembaralho Extra | habilidade | 90 | +2 reembaralhamentos por fase |
| Veludo Verde | cenário | 120 | mesa de veludo |
| Mesa Clássica | modo | 180 | compra 1 carta; sem bônus de moedas |
| Mesa Zen | modo | 240 | reembaralhos infinitos |
| Mesa Vegas | modo | 300 | moedas ×2, mas compra sempre 3 cartas |

Os baralhos antigos (`arc:sol:decks`) continuam disponíveis na mesma loja.

## 3.1 Lote Cartas & Sorte (2026-11-29)

Oito jogos legados ganharam loja própria. Cada um tem 2 skins (70–180), 2
habilidades limitadas por partida, 1 modo com trade-off e 1 cenário (120–140).
Nos jogos de azar a loja não muda probabilidades nem paga dinheiro real.

| Jogo | Moeda | Habilidades | Modo (trade-off) |
|---|---|---|---|
| Vinte e Um | Fichas de 21 🂡 | Dica do Crupiê 220 · Contador de Cartas 240 | Mesa Tranquila 300 — apostas 5/10/20, prêmios menores |
| Guerra | Medalhas 🎖️ | Carta de Reserva 200 (anula 1 derrota) · Truque do Ás 240 (vira 1 empate) | Guerra Relâmpago 320 — 13 rodadas, +2 pts por vitória |
| Maior/Menor | Fichas 🃏 | Seguro Hi-Lo 220 (1 erro/fase) · Carta Congelada 260 (1 troca) | Maratona Hi-Lo 300 — 3 erros, 5 pts/acerto |
| Caça-Níquel | Fichas 🎰 | Histórico de Giros 160 · Contador de Prêmios 120 | Giro Relâmpago 220 — giro mais rápido |
| Porquinho | Moedas 🐷 | Segunda Chance 200 (1 não zera) · Colheita 220 (dobra guardar) | Corrida ao Curral 280 — alvo 30 |
| Cara ou Coroa | Moedas 🪙 | Cara da Sorte 200 (1 erro/fase) · Moeda em Dobro 240 (dobra 1 acerto) | Maratona da Moeda 300 — 3 erros, meta 10 |
| Roleta | Fichas 🎡 | Memória da Roda 200 (24 números) · Aposta Favorita 240 (repetir) | Roleta Veloz 280 — giro em 2,2 s |
| Dados Poker | Pontos 🎲 | Quarta Rolagem 240 (+1 rolagem) · Dado Reserva 220 (1 troca) | Sprint de Dados 300 — 1 rolagem, ×1,5 |

As skins custam 70–180 e os cenários 120–140; os efeitos completos estão no
manifesto. Esses oito ainda não entram na calibração de `tools/economy.mjs` —
a tabela da seção 4 cobre só os cinco jogos medidos.

## 4. Curva de ganho (medida em 2026-11-29)

Fórmula base por partida (`economy.award`): `6` + `14` se novo recorde +
`4` em história (`8` em campeonato) + `min(70, round(sqrt(pontos) * 1.6))`.
Cada fase avançada em `A.campaign` rende `12 + nível * 2` em silêncio. A
Paciência paga `14 + (fase + 2) * 2` por fase concluída.

Cenário casual usado na calibragem (`tools/economy.mjs`, 12 partidas por jogo):

| Jogo | Pontuação simulada | Fases/partida | Ganho por partida | 1º item | Item mediano | Item caro |
|---|---:|---:|---:|---:|---:|---:|
| Cobrinha | 24 | 3 | ~71 | 2 partidas | 4 partidas | 7 partidas |
| Pássaro Saltitante | 18 | 3 | ~71 | 2 partidas | 4 partidas | 9 partidas |
| Dino Corredor | 26 | 3 | ~72 | 2 partidas | 5 partidas | 7 partidas |
| Quebra-Tijolos | 220 | 3 | ~86 | 2 partidas | 3 partidas | 5 partidas |
| Paciência | 118 | 1 | ~30 | 2 partidas | 5 partidas | 9 partidas |

A ferramenta usa a **mesma** `A.economy.award` do site e soma os bônus de fase
da campanha; o relatório bruto fica em `tools/report-economy.json`. Metas da
seção 6.2: primeiro item em 2–3 partidas; item médio em ~10. A Paciência tem
partidas mais longas (5–10 min), por isso paga menos moedas por partida. Se a
fórmula ou os preços mudarem, rode `npm run economy` e atualize esta tabela —
nunca ajuste a fórmula global sem revisar os 74 jogos.

## 5. Desafios, conquistas e diário

- Desafios por jogo: 3 próprios nos pilotos; Cobrinha e Dino têm 5 (incluindo
  maçãs/fósseis e chefes); os oito do lote Cartas & Sorte têm 4. Sempre com
  métricas cumulativas e sem “hoje” no texto.
- Conquistas: 3 na Paciência e no lote Cartas & Sorte; Cobrinha, Pássaro e Dino
  têm 6 (primeiro marco, coleta, primeiro chefe, fase 10, fase 20 e campanha
  completa), com selo e data na aba “Conquistas” da loja.
- Desafio diário: 2 partidas concluídas no dia, recompensa de 40 moedas do jogo,
  sequência de dias (`streak`). A recompensa nunca sai da moeda do jogo jogado.
- O portal não mostra saldo nem loja; tudo fica na página do jogo.

## 5.1 Sobrevivência

- É uma fase única, sem save de campanha e sem entrada no ranking normal.
- O recorde fica em `arc:best:<id>:survival` e aparece na aba Sobrevivência.
- A partida ainda paga moedas pelo placar, como qualquer partida; não há
  recompensa extra de conclusão de campanha.

## 6. Regras de implementação

1. Comprar um item usa `spend(id, custo)`; nunca existe saldo negativo.
2. Itens ≥ 300 moedas pedem confirmação em dois toques (4 s para confirmar).
3. Itens já comprados viram “Usar”/“Em uso”; habilidades mostram “Comprada”.
4. Equipar um modo/skin/cenário grava em `equipped[tipo]` e aplica no próximo
   início de partida.
5. Nenhum item é vendido em dois jogos com o mesmo nome, preço e efeito.
6. A migração preserva `owned`, `theme`, `upgrades`, `claims` e `best`.
7. Não há compra com dinheiro real, anúncio ou loot box.
