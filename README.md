# Jogos de gestos

Três joguinhos para duas pessoas, controlados pela câmera, direto no navegador:

- **Bolinha Maluca** (`index.html`): labirinto; mão, pinça, cabeça e boca. Um contra o outro ou juntos.
- **Comilança** (`comilanca.html`): coma o que faz bem, escape da pimenta e do que não é comida.
- **Estoura Bolhas** (`bolhas.html`): estoure as bolhas com as mãos.

Antes de jogar, uma cabine tira a foto dos dois jogadores; na Bolinha Maluca, a bolinha é o rosto de quem joga.

A câmera e as fotos ficam no próprio aparelho: nada é enviado, e as fotos somem ao fechar ou recarregar a página.

No Mac: dois cliques em `Jogar.command`. Outros: `python3 -m http.server` nesta pasta e abra o endereço mostrado.
Teste das fases: `node teste-fases.mjs`.

Reconhecimento de mãos e rosto: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licença Apache 2.0), em `vendor/`.
Fonte: Press Start 2P, de CodeMan38 (licença OFL, em `vendor/PressStart2P-OFL.txt`).
