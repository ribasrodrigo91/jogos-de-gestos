# Jogos de gestos

Seis joguinhos para duas pessoas, controlados pela câmera, direto no navegador. A página inicial (`index.html`) é um salão de fliperama para escolher o jogo:

- **Crazy Ball** (`bola.html`): labirinto; mão, pinça, cabeça e boca. Um contra o outro ou juntos.
- **Munch Time** (`comilanca.html`): coma o que faz bem, escape da pimenta e do que não é comida.
- **Crazy Fight** (`luta.html`): luta de fliperama sem violência, com onze golpes. O personagem nasce da foto e dá para mudar cabelo, músculos, pele, roupa e enfeite.
- **Crazy Bikes** (`moto.html`): corrida em que se dirige inclinando o corpo, com socos e correntadas de desenho animado. Na capa, dá para escolher o trânsito e a dificuldade.
- **Crazy Shootout** (`tiro.html`): tiroteio 3D futurista com armas de energia. Mão aberta mira, mão fechada dispara; chegar perto ou longe da câmera anda; o cotovelo direito dá martelada e o esquerdo troca de arma. A arma dupla usa as duas mãos. Um robô ensina cada gesto antes de começar. São três mapas, escolhidos no botão **Map** (na capa ou na sala); no **Pool party**, um quintal com piscina, todos nascem com a pistola e pegam as outras armas pelo chão. Também dá para jogar **a distância, até 4 pessoas**.
- **Bubble Pop** (`bolhas.html`): estoure as bolhas com as mãos.

A Luta, a Moto e o Tiroteio têm modo para uma pessoa, contra a máquina.

## Tiroteio a distância

1. Na capa do Crazy Shootout, escolha **Play online**. Aparece uma sala com um link.
2. Mande o link para até três pessoas. Cada uma joga no próprio aparelho, com a própria câmera.
3. Quem abriu a sala aperta **Start**. Robôs podem completar os lugares vazios.

Antes de entrar, o jogo cria um personagem parecido com você: mede no próprio aparelho o formato do rosto, o tom de pele e o cabelo e manda só essas medidas e cores (cerca de vinte valores). Cada aparelho desenha o boneco a partir delas. Dá para ajustar cabelo, pele, barba e óculos.

Quem abriu a sala precisa ficar com a página aberta: a partida roda no aparelho dele. Se alguém sair, um robô assume o lugar.
Os aparelhos se encontram pelo serviço público gratuito do [PeerJS](https://peerjs.com) e depois conversam direto entre si. Só passam movimentos do jogo e a descrição do seu personagem; nenhuma foto, vídeo ou som é enviado. Como em qualquer conexão direta, os aparelhos da sala enxergam o endereço de internet uns dos outros. Algumas redes de empresa e de celular podem bloquear a conexão.

## Fotos e privacidade

Antes de jogar (menos na Moto e no Tiroteio a distância), uma cabine tira a foto dos jogadores; na Crazy Ball, a bolinha é o rosto de quem joga.

A câmera e as fotos ficam no próprio aparelho: nunca são enviadas, e tudo some ao fechar ou recarregar a página.

No Mac: dois cliques em `Jogar.command`. Outros: `python3 -m http.server` nesta pasta e abra o endereço mostrado.
Testes: `node teste-fases.mjs`, `node teste-luta.mjs`, `node teste-moto.mjs` e `node teste-tiro.mjs`.
A trilha e os efeitos sonoros são sintetizados em `sons.js`, com as músicas escritas em `trilha.js`; o locutor é a voz em inglês do próprio aparelho.
Os ícones são pixel art própria, desenhada por código em `icones.js`; os lutadores, em `lutador.js`.

Ideias para os próximos jogos: [IDEIAS.md](IDEIAS.md).

Reconhecimento de mãos, rosto e corpo: [MediaPipe](https://github.com/google-ai-edge/mediapipe) (Google, licença Apache 2.0), em `vendor/`.
Conexão a distância: [PeerJS](https://github.com/peers/peerjs) 1.5.5 (licença MIT, em `vendor/peerjs-LICENSE.txt`), usada em `rede.js`.
Fonte: Press Start 2P, de CodeMan38 (licença OFL, em `vendor/PressStart2P-OFL.txt`).

Os jogos são em inglês; `README.md`, `IDEIAS.md` e os comentários do código, em português.
