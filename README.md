# Jogos de gestos

Seis joguinhos para duas pessoas, controlados pela câmera, direto no navegador:

- **Bolinha Maluca** (`index.html`): labirinto; mão, pinça, cabeça e boca. Um contra o outro ou juntos.
- **Comilança** (`comilanca.html`): coma o que faz bem, escape da pimenta e do que não é comida.
- **Luta Maluca** (`luta.html`): luta de fliperama sem violência, com onze golpes. O personagem nasce da foto e dá para mudar cabelo, músculos, pele, roupa e enfeite.
- **Moto Maluca** (`moto.html`): corrida em que se dirige inclinando o corpo, com socos e correntadas de desenho animado.
- **Tiroteio Maluco** (`tiro.html`): duelo 3D com armas de tinta; as mãos miram e a boca dispara.
- **Estoura Bolhas** (`bolhas.html`): estoure as bolhas com as mãos.

A Luta, a Moto e o Tiroteio têm modo para uma pessoa, contra a máquina.

Antes de jogar (menos na Moto), uma cabine tira a foto dos jogadores; na Bolinha Maluca, a bolinha é o rosto de quem joga. Na Luta e no Tiroteio, também dá para gravar a própria voz, que vira os gritos do personagem.

A câmera, as fotos e as vozes ficam no próprio aparelho: nada é enviado, e tudo some ao fechar ou recarregar a página.

No Mac: dois cliques em `Jogar.command`. Outros: `python3 -m http.server` nesta pasta e abra o endereço mostrado.
Testes: `node teste-fases.mjs`, `node teste-luta.mjs`, `node teste-moto.mjs` e `node teste-tiro.mjs`.
A trilha e os efeitos sonoros são sintetizados em `sons.js`, com as músicas escritas em `trilha.js`; o locutor é a voz em inglês do próprio aparelho.

Ideias para os próximos jogos: [IDEIAS.md](IDEIAS.md).

Reconhecimento de mãos e rosto: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licença Apache 2.0), em `vendor/`.
Fonte: Press Start 2P, de CodeMan38 (licença OFL, em `vendor/PressStart2P-OFL.txt`).
