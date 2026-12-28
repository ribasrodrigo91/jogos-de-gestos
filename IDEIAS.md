# Ideias para depois

Nada daqui está pronto. O que já dá para jogar está no `README.md`.

## 1. Jogo de fases (estilo Mario e Contra)

- Plataforma 2D antiga: andar, pular em blocos, pegar moedas, escapar de buracos e chegar à bandeira.
- 1 ou 2 jogadores **na mesma tela**, juntos contra a máquina.
- Personagens, fases e desenhos próprios, sem copiar os de outros jogos.
- Gestos a testar: inclinar o corpo anda, pular pula, fechar a mão atira (como no Tiroteio), agachar desvia.
- Se um cair, volta numa bolha e o outro estoura para ele continuar.
- Já existe: três músicas em `trilha.js` (`aventura`), leitura de gestos em `gestos.js` e o desenhista de personagens em `lutador.js`.
- A decidir: quantas fases, se tem chefe no fim de cada mundo e se a tela anda sozinha para ninguém ficar para trás.

## 2. Luta: dois contra a máquina pela cidade (estilo Fighting Force)

- Os dois jogadores do mesmo lado, avançando por fases da cidade: rua, metrô, mercado, telhado.
- Ondas de adversários com pouca vida, um chefe por fase, objetos para pegar e comida que devolve vida.
- Aproveita os golpes de `luta.js`, o vestiário e os gritos. Precisa de regras novas: mais de dois lutadores e andar para o fundo da tela.
- Continua sem violência adulta: quem perde fica tonto e some.

## 3. Melhorias pequenas

- Funcionar sem internet depois da primeira vez, para não baixar tudo de novo.
- Guardar no aparelho o personagem montado no vestiário, para a próxima partida.
- Usar no Tiroteio e na Moto o personagem montado na Luta.
- Levar o jogo a distância (`rede.js`) para a Moto e a Luta.
- Moto: escolher a cor da moto e a pista antes de largar.

## 4. O que falta nas versões prontas (em ordem de importância)

- **Treino e calibragem:** o Tiroteio já tem o robô instrutor (`tiro-treino.js`); falta levar para os outros jogos. Antes de valer, cada jogador faz cada gesto uma vez e o jogo se ajusta ao tamanho e ao alcance dele.
- **Equilíbrio entre adulto e criança:** nível por jogador (Kid, Normal, Pro), que muda o dano, o tempo e a força da máquina.
- **Pausa automática** quando alguém sai da câmera, com volta em 3, 2, 1. Hoje a partida continua.
- **Tela sempre acesa:** sem tocar em nada, o celular ou o computador pode apagar a tela no meio do jogo.
- **Tela inicial de fliperama:** escolher o jogo por imagem, com a mão. Hoje são links de texto e a entrada já é um dos jogos.
- **Os três primeiros jogos no nível dos novos:** cenário e animação na Crazy Ball, na Munch Time e na Bubble Pop, e a escolha de 1 ou 2 jogadores na capa.
