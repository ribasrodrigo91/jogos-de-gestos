# Jogos de gestos

Seis joguinhos para duas pessoas, controlados pela câmera, direto no navegador:

- **Crazy Ball** (`index.html`): labirinto; mão, pinça, cabeça e boca. Um contra o outro ou juntos.
- **Munch Time** (`comilanca.html`): coma o que faz bem, escape da pimenta e do que não é comida.
- **Crazy Fight** (`luta.html`): luta de fliperama sem violência, com onze golpes. O personagem nasce da foto e dá para mudar cabelo, músculos, pele, roupa e enfeite.
- **Crazy Bikes** (`moto.html`): corrida em que se dirige inclinando o corpo, com socos e correntadas de desenho animado. Na capa, dá para escolher o trânsito e a dificuldade.
- **Crazy Shootout** (`tiro.html`): duelo 3D com armas de tinta; as mãos miram e a boca dispara.
- **Bubble Pop** (`bolhas.html`): estoure as bolhas com as mãos.

A Luta, a Moto e o Tiroteio têm modo para uma pessoa, contra a máquina.

Antes de jogar (menos na Moto), uma cabine tira a foto dos jogadores; na Crazy Ball, a bolinha é o rosto de quem joga.

A câmera e as fotos ficam no próprio aparelho: nada é enviado, e tudo some ao fechar ou recarregar a página.

No Mac: dois cliques em `Jogar.command`. Outros: `python3 -m http.server` nesta pasta e abra o endereço mostrado.
Testes: `node teste-fases.mjs`, `node teste-luta.mjs`, `node teste-moto.mjs` e `node teste-tiro.mjs`.
A trilha e os efeitos sonoros são sintetizados em `sons.js`, com as músicas escritas em `trilha.js`; o locutor é a voz em inglês do próprio aparelho.
Os ícones são pixel art própria, desenhada por código em `icones.js`; os lutadores, em `lutador.js`.

Ideias para os próximos jogos: [IDEIAS.md](IDEIAS.md).

Reconhecimento de mãos e rosto: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licença Apache 2.0), em `vendor/`.
Fonte: Press Start 2P, de CodeMan38 (licença OFL, em `vendor/PressStart2P-OFL.txt`).

Os jogos são em inglês; `README.md`, `IDEIAS.md` e os comentários do código, em português.
