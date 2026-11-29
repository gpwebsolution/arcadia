# ECONOMIA — ARCADIA

Regra central: **progressão 100% individual**. Não existe carteira, bolsa, loja
ou desafio compartilhado entre jogos. Cada jogo tem sua chave `arc:econ:<id>` e
sua moeda temática.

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

## 4. Curva de ganho (estimativa calibrada)

Fórmula base por partida (`economy.award`): `6` + `14` se novo recorde +
`4` em história (`8` em campeonato) + `min(70, round(sqrt(pontos) * 1.6))`.
Cada fase avançada em `A.campaign` rende `12 + nível * 2` em silêncio. A
Paciência paga `14 + (fase + 2) * 2` por fase concluída.

Cenário casual usado na calibragem:

| Jogo | Ganho por partida (aprox.) | 1º item | Item médio | Item caro |
|---|---:|---:|---:|---:|
| Cobrinha (3 fases) | 80–95 | 90 (1–2 partidas) | 260 (~3) | 460 (~5) |
| Pássaro (3 fases) | 80–95 | 100 (1–2 partidas) | 280 (~3) | 600 (~6) |
| Paciência (3 fases) | 55–65 | 60 (1 partida) | 180 (~3) | 300 (~5) |

Metas da seção 6.2: primeiro item em 2–3 partidas; item médio em ~10. A
Paciência tem partidas mais longas (5–10 min), por isso os preços são mais
baixos em moedas. A tabela é uma estimativa; a Fase 5 deve confirmar com
partidas reais e ajustar apenas os custos, nunca a fórmula global sem revisar
os 74 jogos.

## 5. Desafios, conquistas e diário

- Desafios por jogo: 3 próprios nos pilotos; a Cobrinha tem 5 (incluindo
  maçãs douradas e chefes), sempre com métricas cumulativas e sem “hoje” no texto.
- Conquistas: 3 por piloto; a Cobrinha tem 6 (primeira maçã, garimpeiro, primeiro
  chefe, fase 10, fase 20 e campanha completa), com selo e data na aba
  “Conquistas” da loja.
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
