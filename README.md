# Quebra-Cabeça

Jogo de quebra-cabeça para o navegador, pensado primeiro para o celular.

**Jogar:** https://welyngton.github.io/quebra-cabeca/

## Recursos

- 14 obras famosas em **domínio público** (pinturas e fotografias), carregadas do Wikimedia Commons.
- **Envie a sua imagem**: ela é processada só no navegador e nunca sai do aparelho.
- De **9 peças (3×3)** até 100 peças. O jogo calcula o máximo confortável para a tela
  (peças com pelo menos ~30 px de lado) e desativa as opções menores que isso.
- Peças com encaixes clássicos, bandeja rolável, imagem-guia opcional no tabuleiro,
  visualização da imagem completa, cronômetro e recorde por imagem.
- Fundo da mesa: **madeira** (padrão) ou **camurça verde, preta ou branca**.
- Funciona em retrato e paisagem, com toque ou mouse.

## Como jogar

Arraste as peças da bandeja para a mesa. Quando uma peça chega perto do lugar certo,
ela se encaixa sozinha. Deslize a bandeja de lado para ver mais peças.

## Desenvolvimento

Site estático, sem dependências nem etapa de build. Para rodar localmente:

```sh
npx http-server .     # ou: python3 -m http.server
```

Publicado pelo GitHub Pages a partir da branch `main`.

## Créditos das imagens

Todas as imagens do catálogo estão em domínio público e são servidas pelo
[Wikimedia Commons](https://commons.wikimedia.org/). A lista completa, com links para a página de
cada obra, está no botão **Créditos das imagens** do jogo e em [`js/catalog.js`](js/catalog.js).

| Obra | Autor | Ano |
|---|---|---|
| Mona Lisa | Leonardo da Vinci | c. 1503–1519 |
| A Noite Estrelada | Vincent van Gogh | 1889 |
| A Grande Onda de Kanagawa | Katsushika Hokusai | c. 1831 |
| Moça com Brinco de Pérola | Johannes Vermeer | c. 1665 |
| O Nascimento de Vênus | Sandro Botticelli | c. 1485 |
| O Beijo | Gustav Klimt | 1907–1908 |
| Impressão, Nascer do Sol | Claude Monet | 1872 |
| Os Girassóis | Vincent van Gogh | 1888 |
| O Viajante sobre o Mar de Névoa | Caspar David Friedrich | c. 1818 |
| O Grito | Edvard Munch | 1893 |
| A Bolinha Azul (Blue Marble) | Tripulação da Apollo 17 / NASA | 1972 |
| Nascer da Terra (Earthrise) | William Anders / NASA | 1968 |
| Mãe Migrante | Dorothea Lange | 1936 |
| Os Tetons e o Rio Snake | Ansel Adams | 1942 |
