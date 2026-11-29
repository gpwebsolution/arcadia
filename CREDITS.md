# CRÉDITOS E LICENÇAS — ARCADIA

O ARCADIA é um portal estático. Todo o código, a arte vetorial/canvas, os
efeitos sonoros sintetizados (WebAudio) e os textos são próprios do projeto,
salvo os itens abaixo.

## Fontes tipográficas

- **Outfit** — Google Fonts, licença SIL Open Font License 1.1.
- **Press Start 2P** — Google Fonts, licença SIL Open Font License 1.1.

Uso via `fonts.googleapis.com` apenas na apresentação. O site continua
funcionando com as fontes de sistema se a rede estiver indisponível.

## Bandeiras

- **flagcdn.com** — imagens de bandeiras usadas no Quiz de Bandeiras
  (`https://flagcdn.com/w160/<código>.png`). As bandeiras são de domínio
  público; o serviço de CDN é usado apenas como hospedagem das imagens.
  O jogo depende de rede para exibir as bandeiras; os demais jogos não.

## Marca

- `images/arcadia.png`, `images/arcadia-logo.png` e `images/arcadia-icon.png`:
  arte da marca ARCADIA, criada para o projeto.
- `images/gpweb.webp`: marca GPWeb, criada para o projeto.
- `images/capa.webp`: capa da Paciência, arte própria.

## Emojis

Os emojis exibidos na interface e nos cards são caracteres do sistema
operacional/dispositivo do jogador, não assets distribuídos pelo projeto.

## Áudio

Todos os efeitos sonoros são sintetizados em tempo real por WebAudio
(`js/common.js`). Não há arquivos de áudio de terceiros.

## Ferramentas de desenvolvimento

`tools/` usa Node.js e `playwright-core` apenas para testes locais/CI. Nada
dessa pasta é publicado nem necessário para o site funcionar.
