# Ideias para depois

Nada daqui está pronto. O que já dá para jogar está no `README.md`.

## 1. Jogo de fases (estilo Mario e Contra)

- Plataforma 2D antiga: andar, pular em blocos, pegar moedas, escapar de buracos e chegar à bandeira.
- 1 ou 2 jogadores **na mesma tela**, juntos contra a máquina.
- Personagens, fases e desenhos próprios, sem copiar os de outros jogos.
- Gestos a testar: inclinar o corpo anda, pular pula, abrir a boca atira (como no Tiroteio), agachar desvia.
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
- Moto: escolher a cor da moto e a pista antes de largar.
