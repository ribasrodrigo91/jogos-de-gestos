// As músicas, escritas à mão e tocadas por sintetizadores (sons.js não usa nenhum arquivo de áudio).
// Baixo, bateria e guitarra: 16 passos por compasso. Baixo: 0-9, a, b = semitons acima do acorde; + = oitava; _ = quarta abaixo.
// Guitarra: x = abafada, o = aberta, - = segura. Melodia: 8 notas por compasso, "-" segura, "." pausa.
// forma: o que toca em cada volta (b baixo, d bateria, g guitarra ou acordes, m melodia)
const ROCK = ['bdg', 'bdgm', 'bdgm', 'bd', 'bdgm', 'dg'], ELETRO = ['bd', 'bdgm', 'bdgm', 'bdg', 'bm', 'bdgm'], LOFI = ['bdg', 'bdgm', 'bdgm', 'dg'];
export const MUSICAS = {
  // rock pesado
  luta: [
    { kit:'rock', bpm:148, forma:ROCK, acordes:'Em Em G A Em Em C D', bumbo:'x..x..x.x..x..x.', caixa:'....x.......x...', prato:'x.x.x.x.x.x.x.x.', baixo:'0.00.00+0.00a.7.', guitarra:'x.xx.xxoo-xxo-o-',
      m:['E5 - G5 E5 A#5 A5 G5 E5','D5 E5 - . B4 D5 E5 -','G5 - B5 G5 D6 - B5 .','A5 - C#6 A5 E5 - . .','E5 G5 A5 A#5 - A5 G5 -','B5 - A5 G5 E5 - D5 .','C5 E5 G5 - C6 B5 G5 -','F#5 - A5 - D6 - . .'] },
    { kit:'rock', bpm:118, forma:ROCK, acordes:'Dm Dm F G Dm Dm A# C', bumbo:'x..x..x...x.....', caixa:'....x..x....x..x', prato:'xxx.xxx.xxx.xxx.', baixo:'0..0+.a0..3.5.67', guitarra:'o--x..xx.xx.o-o-',
      m:['D5 . F5 D5 G5 - F5 D5','C5 D5 - . A4 - . .','C5 . F5 - A5 - G5 F5','G5 - B5 G5 D5 - . .','D6 - C6 A5 G5 A5 - .','F5 G5 G#5 G5 F5 D5 - .','A#4 D5 F5 - A#5 - A5 F5','G5 - E5 C5 E5 G5 . .'] },
    { kit:'rock', bpm:176, forma:ROCK, acordes:'Am Am F G Am C F E', bumbo:'x.x...x.x.x...x.', caixa:'....x.......x...', prato:'x.x.x.x.x.x.x.x.', baixo:'0.0.0.0.0.0.7.+.', guitarra:'x.x.x.x.o---o---',
      m:['A5 - - E5 A5 B5 C6 -','B5 A5 - E5 - . . .','A5 - F5 A5 C6 - A5 -','B5 - G5 B5 D6 - . .','E6 - C6 A5 B5 C6 - A5','G5 - E5 G5 C6 - . .','F5 A5 C6 - A5 F5 A5 -','G#5 - B5 - E6 - . .'] },
  ],
  // eletrônico com rock: o baixo manda
  moto: [
    { kit:'rock', bpm:172, forma:['bdg', 'bdgm', 'bd', 'bdgm', 'bdgm'], acordes:'A A D A E D A E', bumbo:'x..x..x.x..x..x.', caixa:'....x.......x...', prato:'x.x.x.x.x.x.x.x.', baixo:'0.0.4.7.9.a.9.7.', guitarra:'x.x.xxx.x.x.o-o-',
      m:['A5 - C6 C#6 - A5 E5 -','G5 A5 - E5 C5 C#5 A4 -','D5 F5 F#5 - A5 - D6 -','C6 A5 G5 E5 - . . .','E5 G5 G#5 - B5 - E6 -','D6 - A5 F#5 D5 - . .','C6 C#6 A5 E5 G5 A5 - .','B5 - G#5 - E5 - . .'] },
    { kit:'eletro', bpm:132, forma:ELETRO, acordes:'Em Em C D Em Em G A', bumbo:'x...x...x...x...', caixa:'....x.......x...', prato:'..x...x...x...x.', baixo:'0.0+.00+0.0+.a7_', guitarra:'o--x..x.o--x..o-',
      m:['E5 . . G5 . . B5 -','A5 G5 . E5 - . . .','C6 . . B5 . . G5 -','A5 . F#5 . D5 - . .','E6 . . D6 . . B5 -','G5 A5 A#5 A5 G5 E5 . .','B5 . . D6 . . G5 -','A5 - C#6 - E6 - . .'] },
    { kit:'eletro', bpm:142, forma:ELETRO, acordes:'Am Am F G Am Am Dm E', bumbo:'x...x...x...x.x.', caixa:'....x..x....x...', prato:'x.xxx.xxx.xxx.xx', baixo:'00+00+0+a.a07.7+', guitarra:'x.xx..x.o---x.x.',
      m:['A5 . C6 . E6 - D6 C6','B5 C6 A5 - E5 - . .','F5 . A5 . C6 - A5 .','B5 - G5 . D6 - . .','C6 . E6 . A5 - C6 .','B5 A5 G5 A5 E5 - . .','F5 A5 D6 - C6 A5 F5 -','G#5 - B5 - E6 - . .'] },
  ],
  // tensão: industrial
  tiro: [
    { kit:'eletro', bpm:126, forma:ELETRO, acordes:'Em Em C B Em Em Am B', bumbo:'x...x...x...x..x', caixa:'....x.......x...', prato:'x.xxx.xxx.xxx.xx', baixo:'00.00.0+00.03.1.', guitarra:'o---....x.x.o---',
      m:['E5 - . . B4 - . .','G5 F#5 E5 - . . . .','C5 - . E5 G5 - . .','F#5 - D#5 - B4 - . .','E5 - . . B5 - . .','A5 G5 F#5 - E5 - . .','C5 E5 A5 - G5 - E5 .','D#5 - F#5 - B5 - . .'] },
    { kit:'rock', bpm:140, forma:ROCK, acordes:'Cm Cm G# A# Cm Cm Fm G', bumbo:'x.x...x...x.x...', caixa:'....x.......x..x', prato:'x...x...x...x...', baixo:'0.0.+.0.a.0.7.5.', guitarra:'x.x.o---x.x.o-o-',
      m:['C5 . D#5 . G5 - F5 D#5','D5 - C5 - . . . .','G#5 - G5 D#5 C5 - . .','D5 F5 A#5 - . . . .','C6 . A#5 . G5 - F5 D#5','F5 F#5 G5 - C5 - . .','F5 - G#5 - C6 - . .','B5 - G5 - D5 - . .'] },
  ],
  menu: [{ kit:'rock', bpm:104, forma:['bd', 'bdg', 'bdgm', 'bdgm'], acordes:'Em G A C Em G D D', bumbo:'x..x....x.x.....', caixa:'....x.......x...', prato:'x.x.x.x.x.x.x.x.', baixo:'0..0..+.0..0a.7.', guitarra:'o-----x.o---x.x.',
      m:['E5 - - . G5 A5 - .','B5 - A5 G5 - . . .','A5 - - . C#6 - A5 .','G5 - E5 - . . . .','E5 - G5 - B5 - - .','D6 - B5 G5 - . . .','A5 - - F#5 - - D5 -','- - . . . . . .'] }],
  // aventura: videogame de 8 bits
  aventura: [
    { kit:'chip', bpm:152, forma:['bdgm', 'bdgm', 'bdg', 'bdm'], acordes:'C F G C Am Dm G C', bumbo:'x.....x.x.......', caixa:'....x.......x...', prato:'x.xxx.xxx.xxx.xx', baixo:'0...7...+...7.5.', guitarra:'..x...x...x...x.',
      m:['G5 . E5 G5 . C6 - .','A5 . F5 A5 C6 - A5 .','B5 G5 . D5 G5 . B5 -','C6 - G5 . E5 - . .','A5 . C6 E6 . C6 A5 .','F5 A5 . D6 - A5 F5 .','G5 . B5 . D6 . F6 .','E6 - C6 - . G5 C6 .'] },
    { kit:'chip', bpm:138, forma:['bdg', 'bdgm', 'bdgm', 'bdm'], acordes:'Am Am F G Am C Dm E', bumbo:'x..x..x...x.....', caixa:'....x.......x..x', prato:'x.x.x.x.x.x.x.x.', baixo:'0.0.+.0.0.7.+.7.', guitarra:'x..x..x.x..x..x.',
      m:['A4 C5 E5 . A5 - G5 E5','D5 E5 - . C5 - . .','F5 . A5 . C6 - A5 F5','G5 - D5 . B4 - . .','A5 G5 A5 . E5 - C5 .','G5 E5 G5 . C6 - . .','D5 F5 A5 - F5 D5 . .','E5 - G#5 - B5 - . .'] },
    { kit:'eletro', bpm:144, forma:ELETRO, acordes:'Dm Dm A# C Dm F Gm A', bumbo:'x...x...x...x...', caixa:'....x.......x...', prato:'..x...x...x...x.', baixo:'0.+.0.+.0.+.7.5.', guitarra:'x.x.x.x.o---x.x.',
      m:['D5 . F5 . A5 - G5 F5','E5 F5 D5 - A4 - . .','A#4 D5 F5 . A#5 - . .','G5 - E5 . C5 - . .','D6 . C6 . A5 - F5 .','C6 A5 . F5 A5 - . .','G5 A#5 D6 - A#5 G5 . .','A5 - C#6 - E6 - . .'] },
  ],
  // lofi: para os jogos tranquilos
  calma: [
    { kit:'lofi', bpm:80, forma:LOFI, acordes:'Dm7 G7 Cj7 Am7 Dm7 G7 Em7 A7', bumbo:'x......x..x.....', caixa:'....x.......x...', prato:'x.x.x.x.x.x.x.x.', baixo:'0.....0...7..a..', guitarra:'o-----....o-----',
      m:['A5 - F5 - . . E5 D5','F5 - - . D5 . . .','G5 - E5 . B4 - . .','C5 . E5 . . . . .','F5 - A5 - C6 - A5 .','B5 - - G5 - . . .','G5 . E5 . D5 E5 - .','C#5 - - - . . . .'] },
    { kit:'lofi', bpm:88, forma:LOFI, acordes:'Fj7 Em7 Dm7 Cj7 Fj7 G7 Am7 Am7', bumbo:'x..x......x.....', caixa:'....x.......x..x', prato:'x.x.x.xxx.x.x.x.', baixo:'0..0....7...+.7.', guitarra:'o---..o-----....',
      m:['C6 . A5 . E5 - . .','D5 . G5 - B5 . . .','A5 - F5 . D5 . F5 .','E5 - - . . . . .','A5 . C6 . E6 - C6 .','D6 - B5 . G5 - . .','C6 - A5 . E5 . G5 .','A5 - - - . . . .'] },
    { kit:'lofi', bpm:76, forma:LOFI, acordes:'Cj7 Am7 Fj7 G7 Em7 Am7 Dm7 G7', bumbo:'x.....x...x.....', caixa:'....x.......x...', prato:'x...x...x...x.x.', baixo:'0.....7...0.....', guitarra:'o-------..o-----',
      m:['E5 - G5 - B5 - . .','A5 - G5 E5 . . . .','C5 - E5 - A5 - G5 .','D5 - - - . . . .','G5 . B5 . D6 - B5 .','C6 - A5 - E5 . . .','F5 - D5 . A5 - F5 .','G5 - - - . . . .'] },
  ],
};
