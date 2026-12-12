# Quebra-Cabeça

Jogo de quebra-cabeça para o navegador, pensado primeiro para o celular.

**Jogar:** https://welyngton.github.io/quebra-cabeca/

## Recursos

- 14 obras famosas (pinturas e fotografias), carregadas do Wikimedia Commons pela API dele.
- **Use a sua imagem** (botão no cabeçalho): ela é aberta só no navegador, não sai do aparelho
  e não é armazenada no aplicativo.
- De **9 peças (3×3)** até 100 peças no celular; em telas maiores, também **250, 500 e 1000**.
  O jogo calcula o máximo confortável para a tela e desativa as opções que ficariam pequenas demais.
  A imagem nunca é cortada: a grade e o tamanho das peças se ajustam à proporção dela.
- **Baldes**: crie baldes com nome e cor para separar as peças por categoria (céu, bordas…)
  e arraste peças até a aba do balde. Há um atalho para separar as bordas.
- Som (sintetizado, com botão para desligar) e brilho de estrelinhas a cada encaixe, com combo
  para encaixes em sequência e confete na vitória. A cor das peças não muda ao encaixar.
- Peças com encaixes clássicos, bandeja rolável, imagem-guia opcional (começa desligada),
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

Publicado pelo GitHub Pages.

## Créditos das imagens

As imagens do catálogo estão em domínio público e são servidas pelo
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
| Pão de Açúcar, Rio de Janeiro | Marc Ferrez | década de 1870 |
| O Grito | Edvard Munch | 1893 |
| A Bolinha Azul (Blue Marble) | Tripulação da Apollo 17 / NASA | 1972 |
| Nascer da Terra (Earthrise) | William Anders / NASA | 1968 |
| Mãe Migrante | Dorothea Lange | 1936 |
| Einstein mostrando a língua¹ | Arthur Sasse (INS) | 1951 |

¹ Domínio público nos EUA (publicada sem aviso de copyright); pode ter restrições em outros países.
