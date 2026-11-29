# BACKLOG — itens fora do escopo imediato

Registrados durante a Fase 0/1 para não entrar de surpresa no meio de uma fase.

## Produto

- Revisar a home com identidade visual por jogo (capas 16:9 e 1:1).
- Seções “Novos”, “Populares no seu aparelho”, “Continue” e “Desafio do dia”.
- Filtros por tags, duração e dificuldade.
- Páginas estáticas `/jogos/<id>/index.html` com SEO, Open Graph e JSON-LD.
- `sitemap.xml`, `robots.txt`, `manifest.webmanifest` e service worker.
- Compartilhar resultado (Web Share API + fallback para texto/imagem).
- Desafio diário do portal com semente por data (além do diário por jogo).
- Perfil do jogo com conquistas fora da loja (página dedicada).
- Revisão de tom/ortografia dos textos antigos de regras.

## Jogabilidade

- Aprofundar os 10 carro-chefe da Fase 2. **Cobrinha concluída**; próximos:
  Pássaro Saltitante, Dino Corredor, Quebra-Tijolos, Blocos Caindo, Come-Come,
  Invasores do Espaço, 2048, Sudoku e Termo.
- Novos jogos de esportes, cartas/tabuleiro e categorias Estratégia/Ocioso.
- Dificuldade adaptativa leve após derrotas repetidas (já na Cobrinha).
- Fluxo de Novo jogo / Continuar / Sobrevivência e escolha de dificuldade antes
  da partida: **concluído**; falta integração profunda nos jogos de passo fixo.
- Chefes/fases especiais a cada 10 fases (já na Cobrinha).
- Revisar `powerups.js` e sua relação com `economy.js` (itens antigos e
  renascimento) para evitar dois sistemas concorrentes.
- Capas 16:9/1:1 da Cobrinha e teste manual em celular real.

## Técnico

- Medir 60 fps em celular intermediário e limitar `devicePixelRatio` a 2.
- Pool de partículas para `K.burst`.
- Teste de vazamento: entrar/sair 20 vezes e comparar listeners/memória.
- Teste de lógica pura para Xadrez, Sudoku, Paciência e geradores de fase.
- Lighthouse mobile nas páginas home e de jogo.
- Teste manual em aparelho real (toque, vibração, áudio, safe-area).
- Revisar acessibilidade: foco visível, contraste AA, `aria-label`, modais com
  foco preso e `prefers-reduced-motion` nos efeitos de jogo.
- Substituir `console.error` de fluxo esperado por mensagem amigável (o smoke
  test falha de propósito em erro de console; manter apenas erros reais).

## Conteúdo e licenças

- Criar `CREDITS.md` quando entrarem assets livres/terceiros.
- Documentar a atribuição das fontes Google Fonts e do `flagcdn.com`.
- Substituir gradualmente emojis de card por arte própria.
