// Todos os ícones dos jogos, em pixel art original. Cada um é uma lista de formas numa grade de 24 x 24, com a mesma luz e o mesmo contorno
// dos lutadores, desenhada direto no tamanho pedido: os pixels do ícone têm sempre o tamanho dos pixels do jogo.
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i, i+2), 16)), u32 = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0, lerp = (a, b, q) => a.map((v, i) => Math.round(v + (b[i] - v) * q));
const RAMPAS = {}, rampa = c => RAMPAS[c] ??= [lerp(rgb(c), [255,248,224], .5), rgb(c), lerp(rgb(c), [58,20,72], .32), lerp(rgb(c), [30,10,44], .58)].map(u32), CONTORNO = u32([24,14,30]);
let n = 24, cor, grupo, ordem = 0;
const un = i => (i + .5 - 1) / (n - 2) * 24; // pixel → grade, com 1 pixel de folga para o contorno
const varre = f => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) f(un(i), un(j), j * n + i) };
const tomDe = (nx, ny) => { const l = -nx * .5 - ny * .58 + Math.sqrt(Math.max(0, 1 - nx*nx - ny*ny)) * .64; return l > .84 ? 0 : l > .36 ? 1 : l > .02 ? 2 : 3 };
// E = elipse, C = cápsula que afina, P = placa com borda clara e escura, L = traço liso, D = ponto liso. k junta formas num grupo só
const E = (x, y, rx, ry, c, k = ++ordem, rot = 0) => { const R = rampa(c), s = Math.sin(rot), q = Math.cos(rot); varre((a, b, i) => { const dx = a - x, dy = b - y, u = (dx * q + dy * s) / rx, v = (-dx * s + dy * q) / ry; if (u*u + v*v <= 1) { cor[i] = R[tomDe(u * q - v * s, u * s + v * q)]; grupo[i] = k } }); return k };
const C = (x1, y1, r1, x2, y2, r2, c, k = ++ordem) => { const R = rampa(c), dx = x2 - x1, dy = y2 - y1, dd = dx*dx + dy*dy || 1e-6; varre((a, b, i) => { const t = Math.max(0, Math.min(1, ((a - x1) * dx + (b - y1) * dy) / dd)), r = r1 + (r2 - r1) * t, u = (a - x1 - dx * t) / r, v = (b - y1 - dy * t) / r; if (u*u + v*v <= 1) { cor[i] = R[tomDe(u, v)]; grupo[i] = k } }); return k };
const pontos = s => s.split(' ').map(p => p.split(',').map(Number));
const dentro = (P, x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d };
const P = (s, c, k = ++ordem) => { const Q = pontos(s), R = rampa(c), p = 24 / (n - 2); varre((x, y, i) => { if (dentro(Q, x, y)) { cor[i] = R[!dentro(Q, x, y - p) || !dentro(Q, x - p, y) ? 0 : !dentro(Q, x, y + p) || !dentro(Q, x + p, y) ? 2 : 1]; grupo[i] = k } }); return k };
const L = (s, w, c) => { const Q = pontos(s), v = u32(rgb(c)), m = Math.max(w / 2, 12 / (n - 2) * .95); varre((x, y, i) => { for (let j = 0; j + 1 < Q.length; j++) { const [a, b] = Q[j], dx = Q[j+1][0] - a, dy = Q[j+1][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx*dx + dy*dy || 1e-6))); if (Math.hypot(x - a - dx * t, y - b - dy * t) <= m) { cor[i] = v; grupo[i] = 255; return } } }) };
const D = (x, y, r, c) => L(`${x},${y} ${x},${y}`, r * 2, c);
const olho = (x, y, r = 1.5) => { D(x, y, r, '#ffffff'); D(x + r * .25, y + r * .15, r * .55, '#1c1226') };

const LUVA = '#f4ead8', AZUL = '#2f7fe0', VERM = '#e23a3a', VERDE = '#3fb04a', FOLHA = '#2f8f3a', OURO = '#ffc52e', PELE = '#eeb07c', CAB = '#5a3420', METAL = '#8b93a8', PRETO = '#33343f', MAD = '#9a5a30', SOMB = '#1c1226';
const rosto = rot => { const s = Math.sin(rot), q = Math.cos(rot), g = (x, y) => [12 + x * q - y * s, 12.5 + x * s + y * q]; E(...g(0, -1.5), 9, 9.2, CAB, undefined, rot); E(...g(0, 1), 7.8, 8.4, PELE, undefined, rot); C(...g(-6, -5), 2.4, ...g(6, -5), 2.4, CAB); return g };
const seta = (dx, dy) => { const g = (a, b) => `${12 + dx * a - dy * b},${12 + dy * a + dx * b}`; P([g(-9, -3), g(0, -3), g(0, -8), g(10, 0), g(0, 8), g(0, 3), g(-9, 3)].join(' '), OURO) };
const estrela = (x, y, r, c) => P(Array.from({ length:10 }, (_, i) => { const a = i * .6283 - 1.5708, q = i % 2 ? r * .48 : r; return (x + Math.cos(a) * q).toFixed(2) + ',' + (y + Math.sin(a) * q).toFixed(2) }).join(' '), c);
const folhinha = (x, y, s = 1) => { C(x, y, .8, x + s, y - 3, .6, MAD); E(x + 3.2 * s, y - 2.6, 2.6, 1.4, VERDE, undefined, -.4 * s) };
const ICONES = {
  // gestos
  mao(){ const k = E(12, 15.5, 6.2, 5.6, LUVA); C(7, 17, 2, 2.8, 12, 1.7, LUVA); C(8, 12.5, 1.9, 6.6, 5, 1.7, LUVA); C(11, 11.5, 1.9, 10.8, 3, 1.8, LUVA); C(14.2, 11.5, 1.9, 15, 3.6, 1.7, LUVA); C(17, 13, 1.8, 19, 6.4, 1.5, LUVA); E(12, 15.8, 5.4, 4.8, LUVA, k); P('7.5,20 16.5,20 16.5,23.5 7.5,23.5', AZUL) },
  punho(){ C(12, 17, 4, 12, 20, 4, LUVA); E(12, 11, 7.6, 7.4, LUVA); for (const x of [6.4, 10.1, 13.8, 17.4]) C(x, 5.6, 2, x, 10, 2, LUVA); C(7, 13.4, 2.2, 14.6, 12.8, 2.1, LUVA); P('7,20 17,20 17,23.5 7,23.5', AZUL) },
  soco(){ C(18, 18, 4, 21, 21, 3.5, AZUL); E(12.5, 12.5, 8.8, 8, LUVA); for (const [x, y] of [[4.8,8.6],[8.8,6.2],[13.2,5.6],[17.4,7]]) C(x, y, 2.5, x + .8, y + 4, 2.3, LUVA); C(6.5, 16.6, 2.4, 14, 16.4, 2.4, LUVA); L('1,3 3.4,5.2', 1, OURO); L('7,.6 7.8,2.6', 1, OURO); L('.8,14 2.6,13.6', 1, OURO) },
  dois(){ for (const [x, y] of [[6.4,9],[17.6,15]]) { E(x, y, 5.4, 5, LUVA); for (const d of [-3.6, -1.2, 1.2, 3.6]) C(x + d, y - 4, 1.4, x + d, y - 1.6, 1.3, LUVA); C(x - 3, y + 2.4, 1.5, x + 2, y + 2.2, 1.5, LUVA) } },
  pinca(){ E(16.5, 14.5, 6, 6.4, LUVA); for (const y of [12, 15.4, 18.6]) C(19, y, 1.7, 14, y + .6, 1.6, LUVA); C(15, 9.6, 2.2, 6, 6.8, 1.8, LUVA); C(13.5, 17.6, 2.3, 5.6, 15, 1.9, LUVA); L('3,9.4 5,10', .9, OURO); L('2.4,12.4 4.4,12', .9, OURO) },
  afasta(){ for (const s of [-1, 1]) { const x = 12 + s * 6; E(x, 16, 4.6, 4.8, LUVA); for (const d of [-2.6, 0, 2.6]) C(x + d, 12.6, 1.4, x + d, 14.8, 1.4, LUVA); P([[2,5],[6,1],[6,3.6],[10.5,3.6],[10.5,6.4],[6,6.4],[6,9]].map(([a, b]) => `${s < 0 ? a : 24 - a},${b}`).join(' '), OURO) } },
  cabeca(){ const g = rosto(.5); olho(...g(-3, .8), 1.5); olho(...g(3, .8), 1.5); const a = g(-2.4, 5), b = g(0, 6), c = g(2.4, 5); L(`${a} ${b} ${c}`, 1, SOMB) },
  boca(){ rosto(0); olho(9, 11, 1.6); olho(15, 11, 1.6); D(12, 17, 3.1, SOMB); D(12, 18.4, 1.5, '#d8485a') },
  cima(){ seta(0, -1) }, baixo(){ seta(0, 1) }, esq(){ seta(-1, 0) }, dir(){ seta(1, 0) },
  lados(){ P('.5,12 7,5 7,9.4 17,9.4 17,5 23.5,12 17,19 17,14.6 7,14.6 7,19', OURO) },
  sobe(){ P('12,4 21,18 3,18', OURO) }, desce(){ P('3,6 21,6 12,20', OURO) },
  perto(){ C(15, 15, 2.2, 21, 21, 2.4, MAD); E(9.5, 9.5, 8.6, 8.6, METAL); E(9.5, 9.5, 6.4, 6.4, '#8fd0f4'); L('6,8.4 8.4,5.8', 1.2, '#ffffff') },
  gira(){ P('2,8 15,8 15,16 2,16', PRETO); P('3.6,9.4 13.4,9.4 13.4,14.6 3.6,14.6', '#6fc4f0'); L('17,4 20.5,6 21.5,11 20,17', 1.8, OURO); P('16.5,15 23.5,16.6 18.4,21.8', OURO) },
  // geral
  trofeu(){ for (const s of [-1, 1]) { const x = 12 + s * 7.4; E(x, 7.6, 3.8, 4.2, OURO); D(x, 7.6, 1.7, '#7a4a1a') } P('5,2 19,2 18,10 15,14 9,14 6,10', OURO); C(12, 14, 1.6, 12, 18, 1.4, OURO); P('6.5,18 17.5,18 18.5,22.5 5.5,22.5', MAD); estrela(12, 7.4, 3.4, '#fff3b8') },
  joinha(){ C(10.5, 12, 2.6, 12, 4, 2.2, LUVA); E(12.5, 15.4, 6.6, 6, LUVA); for (const y of [11.6, 14.6, 17.6, 20.2]) C(13.4, y, 1.7, 18, y, 1.6, LUVA); P('2,11 7,11 7,22 2,22', AZUL) },
  toque(){ for (const s of [-1, 1]) { const x = 12 + s * 6, c = s < 0 ? AZUL : '#f08a24'; C(x + s * 5, 17.5, 2.6, x + s * 2, 15, 3, c); E(x, 13.4, 4.9, 4.6, LUVA); for (const d of [-2.8, 0, 2.8]) C(x + s * -3.4, 13 + d, 1.5, x, 13 + d, 1.4, LUVA) } for (const l of ['12,1 12,6', '6.5,2.4 8.6,6.6', '17.5,2.4 15.4,6.6']) L(l, 1.3, OURO) },
  bandeira(){ C(4, 2, 1.2, 4, 23, 1.2, METAL); const k = P('5,2.5 22,2.5 22,15.5 5,15.5', '#f6f2ea'); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if ((i + j) % 2) P(`${5 + i * 4.25},${2.5 + j * 4.33} ${9.25 + i * 4.25},${2.5 + j * 4.33} ${9.25 + i * 4.25},${6.83 + j * 4.33} ${5 + i * 4.25},${6.83 + j * 4.33}`, '#30303c', k) },
  robo(){ C(12, 1.8, 1, 12, 6, .8, METAL); E(12, 2.4, 2, 2, VERM); P('4,6 20,6 20,18 4,18', '#9fb0c8'); P('1.5,10 4,10 4,15 1.5,15', METAL); P('20,10 22.5,10 22.5,15 20,15', METAL); D(8.5, 10.6, 2, '#1c1226'); D(15.5, 10.6, 2, '#1c1226'); D(8.5, 10.6, 1, '#6ff0ff'); D(15.5, 10.6, 1, '#6ff0ff'); P('7,14 17,14 17,16.4 7,16.4', PRETO); P('7,18.6 17,18.6 18.5,23 5.5,23', METAL) },
  estrela(){ estrela(12, 12.6, 11.6, OURO); D(9.6, 12, 1.1, SOMB); D(14.4, 12, 1.1, SOMB); L('10,15.4 12,16.4 14,15.4', .9, SOMB) },
  certo(){ P('1.5,1.5 22.5,1.5 22.5,22.5 1.5,22.5', '#2fae48'); L('6,12.4 10.4,17 18,7.4', 3.2, '#ffffff') },
  // luta
  cabelo(){ E(12, 14, 7.6, 8, PELE); const k = C(5.5, 12, 2.8, 8, 7, 4, CAB); C(8, 7, 4, 16, 7, 4, CAB, k); C(18.5, 12, 2.8, 16, 7, 4, CAB, k); for (const [x, y] of [[4,1.6],[9,.4],[14.6,.4],[20,2.2]]) P(`${x - .4},${y} ${x + 3},7.5 ${x - 3},7.5`, CAB, k); olho(9.4, 14.4, 1.3); olho(14.6, 14.4, 1.3); L('10,18.6 14,18.6', .9, SOMB) },
  musculo(){ C(4, 19, 3.6, 15, 18.6, 4.4, PELE); C(17, 18, 3.8, 18, 9, 2.8, PELE); E(10.6, 14.4, 5, 4.4, PELE); E(16.4, 6, 4, 3.8, PELE); for (const y of [4.2, 6.4, 8.4]) C(12.6, y, 1.2, 16, y, 1.2, PELE); L('9,12.6 11,11.8', .8, '#ffe6c8') },
  tinta(){ E(11.5, 12.5, 10.5, 9.4, '#c98a52'); D(15.6, 16.8, 2, SOMB); for (const [x, y, c] of [[5.4,12.4,'#f2c39b'],[8.2,7.4,'#7a4a2e'],[13.6,6,'#5fc46a'],[18,9.6,'#5b8fe0'],[8,17.4,'#e8536a']]) E(x, y, 2.3, 2, c) },
  camisa(){ P('8,2.5 16,2.5 23,7.5 20,13 17.5,11.4 17.5,22.5 6.5,22.5 6.5,11.4 4,13 1,7.5', '#4a9be8'); P('8.6,2.5 15.4,2.5 12,6.6', PELE); estrela(12, 14.4, 3.8, OURO) },
  coroa(){ P('2.5,19 1.5,6 7,12 12,3 17,12 22.5,6 21.5,19', OURO); P('2.5,17.6 21.5,17.6 21.5,22 2.5,22', '#e8a01e'); E(12, 15, 2, 2.2, VERM); E(6, 16, 1.4, 1.5, '#4ac0ff'); E(18, 16, 1.4, 1.5, '#4ac0ff'); for (const [x, y] of [[1.8,5.4],[12,2.6],[22.2,5.4]]) E(x, y, 1.6, 1.6, '#fff0b0') },
  // moto
  corrente(){ for (const [x, y, r] of [[5.4,5.4,.785],[12,12,.785],[18.6,18.6,.785]]) { E(x, y, 5.4, 3.5, '#b4bccc', undefined, r); E(x, y, 2.9, 1.3, SOMB, undefined, r) } C(7.6, 7.6, 1.3, 9.8, 9.8, 1.3, '#dfe4ec'); C(14.2, 14.2, 1.3, 16.4, 16.4, 1.3, '#dfe4ec') },
  // tiro (armas de energia)
  pistola(){ P('8,11 14,11 12,21.5 5.6,21.5', PRETO); P('2.5,4.6 19,4.6 19,11.6 2.5,11.6', '#c4ccd8'); L('5,8 16,8', 1.8, '#3ad8ff'); P('18.4,3.4 21.6,3.4 21.6,12.8 18.4,12.8', METAL); L('22.8,8 22.8,8', 2, '#e8ffff') },
  metralhadora(){ P('.8,8 6,8 6,14 .8,16', METAL); P('5,6 13.6,6 13.6,13 5,13', '#c4ccd8'); for (const x of [14.4, 17.6, 20.8]) { P(`${x},5.6 ${x + 1.8},5.6 ${x + 1.8},13 ${x},13`, METAL); L(`${x + 2.4},8 ${x + 2.4},10.8`, 1, '#3ad8ff') } P('8.4,13 12.4,13 14,21.6 9.8,21.6', '#ffb02e'); P('4.6,13 7.4,13 6,19 3.2,19', PRETO); L('6.4,9.2 12,9.2', 1.6, '#3ad8ff') },
  espingarda(){ P('.6,11 6,8 8,13 1.6,18.6', METAL); P('6,6.6 12,6.6 12,14.6 6,14.6', '#c4ccd8'); C(12, 7.6, 1.3, 22.6, 7.6, 1.3, METAL); C(12, 13.4, 1.3, 22.6, 13.4, 1.3, METAL); L('12.6,10.6 14.6,9.4 16.4,11.8 18.4,9.4 20.4,11.8 22.4,10.4', 1.1, '#3ad8ff'); E(9, 10.6, 2, 2.2, '#3ad8ff'); L('7.6,15.6 8.6,18.6 10.8,15.6', 1.2, PRETO) },
  lanca(){ C(3, 12, 3.6, 11, 12, 4, '#c4ccd8'); P('6,15.6 10,15.6 9,22 5.4,22', PRETO); for (const [a, b] of [[7.4, 4.4], [16.6, 19.6]]) C(12, a, 1.6, 21, b, 1.3, METAL); E(17.6, 12, 4.2, 4.2, '#a45aff'); D(16.4, 10.8, 1.3, '#f4e4ff'); L('4,9.4 10,9.4', 1.2, '#a45aff') },
  // bolinha
  labios(){ P('1,12 7,6.4 10.4,6.4 12,8 13.6,6.4 17,6.4 23,12 12,13.4', '#e23a5a'); P('1,12 12,12.6 23,12 17.4,18.4 12,19.6 6.6,18.4', '#f0506e'); L('3,12.2 12,13 21,12.2', 1.3, '#5a1028'); L('8,16.4 11,17.2', 1, '#ffb0c0') },
  // prêmios das bolhas
  dino(){ const v = '#4fb85a'; C(6, 18, 3, 1.6, 21, 1, v); E(10, 15.6, 6.6, 5.8, v); C(12.6, 12, 3.6, 15, 7, 3.6, v); C(15, 6.4, 4, 19.4, 7.4, 3, v); E(11, 17, 3.8, 3.8, '#c8eca0'); C(7.6, 19, 2, 7.6, 22, 2, v); C(13, 19, 2, 13, 22, 2, v); C(15, 13.4, 1.2, 18, 14, 1, v); for (const [x, y] of [[10.6,4.4],[8.4,8.6],[4.6,11.6]]) P(`${x - 2},${y} ${x + 1.8},${y - 1.8} ${x + 1.6},${y + 2.4}`, '#f08a24'); olho(16, 5.4, 1.5); L('16.6,9.2 21.6,8.8', .9, SOMB) },
  foguete(){ P('9,17 15,17 14,21 12,24 10,21', '#ff8a1e'); P('10.6,17 13.4,17 12,21.4', '#ffe45a'); P('3,20.5 7.6,11 8.4,18', VERM); P('21,20.5 16.4,11 15.6,18', VERM); E(12, 10.4, 5.2, 9.6, '#e8ecf4'); P('8.2,5 15.8,5 12,.4', VERM); E(12, 10, 2.9, 2.9, METAL); E(12, 10, 1.9, 1.9, '#5ac0f4') },
  bola(){ E(12, 12, 11, 11, '#f4f4f0'); P('12,8 15.8,10.8 14.4,15.2 9.6,15.2 8.2,10.8', PRETO); for (const l of ['12,8 12,3', '15.8,10.8 20.6,9.2', '14.4,15.2 17.4,19.6', '9.6,15.2 6.6,19.6', '8.2,10.8 3.4,9.2']) L(l, .8, PRETO); for (const [x, y] of [[12,1.9],[21.4,8.8],[17.8,20.4],[6.2,20.4],[2.6,8.8]]) D(x, y, 1.7, '#33343f') },
  melancia(){ P('1,7 23,7 21,15 16.6,20 12,21.4 7.4,20 3,15', '#2f9a3e'); P('3,7 21,7 19.2,14 15.6,18 12,19 8.4,18 4.8,14', '#e8f4c0'); P('4,7 20,7 18.2,13.4 15,17 12,17.8 9,17 5.8,13.4', '#ef4a56'); for (const [x, y] of [[8,9.6],[12,9],[16,9.6],[10,13],[14,13]]) D(x, y, .8, SOMB) },
  polvo(){ const v = '#b45ad8'; for (const [x, a] of [[4,1.6],[8,6.4],[12,12],[16,17.6],[20,22.4]]) C(8 + (x - 4) * .5, 13, 2.4, a, 21.6, 1.5, v); E(12, 9.4, 8.6, 8.4, v); olho(8.8, 10, 2); olho(15.2, 10, 2); L('10.4,14 12,15 13.6,14', .9, SOMB); D(8, 4.6, 1, '#e8c0f8') },
  leao(){ for (let a = 0; a < 11; a++) E(12 + Math.cos(a * .571) * 7.6, 12 + Math.sin(a * .571) * 7.6, 3.8, 3.8, '#b85a1e', 1); ordem = 2; E(12, 12.4, 7.4, 7.2, '#f4b43c'); E(12, 15.4, 3.8, 2.9, '#fce0a0'); olho(9, 11, 1.5); olho(15, 11, 1.5); P('10.4,13 13.6,13 12,15', CAB); L('12,15 12,16.4 10,17.2', .8, SOMB); L('12,16.4 14,17.2', .8, SOMB) },
  pizza(){ P('12,23.4 2.4,5.4 21.6,5.4', '#ffcf4a'); C(3, 4.6, 2.6, 21, 4.6, 2.6, '#c9803a'); for (const [x, y] of [[8,9.4],[15,9],[12,14.6]]) E(x, y, 2.2, 2, '#d83a30'); D(11.6, 10.6, .8, FOLHA); D(9.6, 13, .7, FOLHA); D(13.4, 18.4, .7, FOLHA) },
  carro(){ P('6,10 8.4,4.4 16,4.4 19,10', '#b8e4f8'); P('1,10 22,10 23.4,13 23.4,18 1,18', VERM); L('12,5 12,10', 1.2, VERM); for (const x of [6, 18]) { E(x, 18, 3.7, 3.7, PRETO); E(x, 18, 1.7, 1.7, '#d4dae4') } D(21.8, 13, 1.1, '#ffe45a'); D(2.2, 13, .9, '#ff9a5a'); L('8,13 10.4,13', .9, '#ffd8c8') },
  sapo(){ const v = '#5cc04a'; E(12, 15, 10.4, 7.6, v); E(6.4, 7, 4, 4, v); E(17.6, 7, 4, 4, v); olho(6.4, 6.6, 2.4); olho(17.6, 6.6, 2.4); L('5,15.4 9,17.8 15,17.8 19,15.4', 1.1, '#1e5a26'); E(12, 20.4, 5, 2, '#d0f0a0'); D(4.4, 14, 1, '#ff9ab0'); D(19.6, 14, 1, '#ff9ab0') },
  morango(){ const k = E(8.4, 11, 6.2, 5.6, VERM); E(15.6, 11, 6.2, 5.6, VERM, k); P('2.8,13 21.2,13 12,23.4', VERM, k); E(12, 13, 7, 6.6, VERM, k); for (const [x, y] of [[7,11],[12,12],[17,11],[9.4,15.6],[14.6,15.6],[12,19]]) D(x, y, .75, '#ffe08a'); P('12,7.6 4.6,8.4 7,4.6 10.6,4 12,.8 13.4,4 17,4.6 19.4,8.4', VERDE) },
  cacto(){ const v = '#3f9e48'; C(4.4, 9, 2.2, 4.6, 13, 2.2, v); C(4.6, 13.6, 2.2, 11, 15, 2.2, v); C(19.6, 7, 2.2, 19.4, 11, 2.2, v); C(19.4, 11.6, 2.2, 13, 13.4, 2.2, v); C(12, 5, 3.9, 12, 19, 3.9, v); for (const [x, y] of [[10.6,6],[13.4,9],[10.6,12],[13.4,16],[4,10],[20,8.6]]) L(`${x},${y} ${x},${y + 1.2}`, .8, '#e8ffd0'); E(12, 1.9, 2.2, 1.7, '#ff6aa8'); P('6,19 18,19 16.6,23.6 7.4,23.6', '#c8703a') },
  // comidas
  brocolis(){ C(12, 14, 3, 12, 21, 2.6, '#9ad070'); C(12, 15, 1.8, 6.6, 12, 1.6, '#9ad070'); C(12, 15, 1.8, 17.4, 12, 1.6, '#9ad070'); for (const [x, y, r] of [[5.4,10,4.2],[18.6,10,4.2],[8.6,5.8,4.4],[15.4,5.8,4.4],[12,10,4.6]]) E(x, y, r, r, FOLHA) },
  cenoura(){ C(9.4, 14, 1.4, 5, 21, .4, '#f08020'); C(14.6, 8.6, 4.4, 4, 21.6, .9, '#f58a22'); for (const l of ['12,8 14.4,10.6', '9.4,11.6 12,13.8', '7,15.4 9,17']) L(l, .8, '#b8540e'); for (const [x, y] of [[14.6,1.6],[19,3],[22.4,7.6]]) C(17, 6.6, 1.3, x, y, 1.2, VERDE) },
  alface(){ for (const [x, y] of [[5,9],[8,4.8],[13.4,3.8],[18.4,7],[19.6,12.6],[4.6,14.6],[17,17.6],[7.4,18.4]]) E(x, y, 4.2, 4.2, '#5cb848', 1); ordem = 2; E(12, 11.6, 7.4, 8, '#8ed860'); C(12, 9, 1, 12, 21, 2, '#e4f8c0'); L('12,12 8,8.6', .9, '#e4f8c0'); L('12,12 16,8.6', .9, '#e4f8c0'); L('12,16 7.6,13.6', .9, '#e4f8c0'); L('12,16 16.4,13.6', .9, '#e4f8c0') },
  tomate(){ E(12, 13.6, 10.4, 9.2, '#e8402e'); P('12,8.6 5,7.4 9.4,4.8 10.6,1.6 12,4 13.4,1.6 14.6,4.8 19,7.4', VERDE); D(6.6, 11, 1.2, '#ffb8a0') },
  milho(){ C(12, 5, 4.4, 12, 16, 5.2, '#ffd23a'); for (let y = 2.4; y < 17; y += 3) for (const x of [8.6, 12, 15.4]) D(x + (y % 2 ? .3 : 0), y, .7, '#e09a18'); P('12,23.4 4,19 2,8.6 7,12.6 10,18', VERDE); P('12,23.4 20,19 22,8.6 17,12.6 14,18', FOLHA) },
  pepino(){ C(5, 17.6, 4, 18.6, 6, 3.8, '#3f9a3e'); for (const [x, y] of [[7,18.6],[11,14.6],[14.4,11.6],[17.6,7.6],[8.6,14]]) D(x, y, .7, '#bff08a'); E(5, 18, 3.4, 3.4, '#d8f4a8'); for (const [x, y] of [[4,17],[6,17.4],[5,19.6]]) D(x, y, .6, '#8ac060') },
  maca(){ const k = E(8.4, 13.6, 6.8, 8.4, '#e0303a'); E(15.6, 13.6, 6.8, 8.4, '#e0303a', k); E(12, 14, 7.4, 8, '#e0303a', k); L('5,10.6 6.6,8.8', 1.5, '#ffc0b8'); folhinha(12, 7) },
  banana(){ const k = C(4.4, 6, 2, 7, 14, 3.5, '#ffd83a'); C(7, 14, 3.5, 13, 18.4, 3.6, '#ffd83a', k); C(13, 18.4, 3.6, 21, 18, 1.8, '#ffd83a', k); C(4, 2.6, 1.2, 4.4, 5, 1.6, '#8a6a20'); D(22, 17.8, 1.1, '#5a4018'); L('8,11.4 10.4,15 14.6,17 18.6,17.2', .8, '#c89a1a') },
  uva(){ C(12, 1.6, 1, 12, 6, 1, MAD); E(16.4, 4, 3.4, 2, VERDE, undefined, -.3); for (const [x, y] of [[5.4,9],[10,8.4],[14.4,8.4],[18.8,9],[7.6,13],[12,13],[16.4,13],[9.8,17],[14.2,17],[12,20.8]]) E(x, y, 2.8, 2.8, '#8a4ad0') },
  laranja(){ E(12, 13.4, 9.8, 9.6, '#ff9420'); for (const [x, y] of [[8,17],[14,18.6],[17.6,13],[12,13.6]]) D(x, y, .6, '#d06a08'); folhinha(12, 5) },
  ovo(){ E(12, 13, 8.4, 10.4, '#f8ecd8') ; D(8.6, 8.4, 1.4, '#ffffff'); D(15, 17, .7, '#d8b890'); D(11, 19, .6, '#d8b890'); D(16, 11, .6, '#d8b890') },
  peixe(){ P('17,12 23.4,5.4 23.4,18.6', '#3a88d8'); P('8,7 14,2.4 16,8', '#3a88d8'); E(10.4, 12, 9.4, 6.4, '#5ab0f0'); L('8,8 9,12 8,16', .9, '#2a68b0'); olho(5, 10.6, 1.6); for (const [x, y] of [[12.4,10],[15.4,12],[12.4,14]]) L(`${x},${y - 1} ${x + 1},${y} ${x},${y + 1}`, .7, '#d0ecff') },
  frango(){ C(14, 15, 1.8, 20, 20.4, 1.7, '#f6ecd8'); E(20.8, 19, 1.9, 1.9, '#f6ecd8'); E(19.2, 21.6, 1.9, 1.9, '#f6ecd8'); E(9.4, 9.8, 8.8, 7.4, '#c8702c', undefined, .75); L('5,8 7.4,5.4', 1.4, '#f4b878') },
  arroz(){ for (const [x, y, r] of [[7,10,4],[12,7,5],[17,10,4],[12,11,5]]) E(x, y, r, r, '#fbf8f0', 1); ordem = 2; for (const [x, y] of [[9,7],[13,5.4],[15.4,9],[8,10],[12,9.4]]) L(`${x},${y} ${x + 1},${y - .5}`, .7, '#c8c0b0'); P('1.4,12 22.6,12 19.6,19 15.4,22.4 8.6,22.4 4.4,19', '#3a78c8'); L('4,15 20,15', 1, '#ffffff') },
  queijo(){ P('1,12 15,3.6 23,10 23,12', '#ffe680'); P('1,12 23,12 23,21 1,21', '#ffc832'); for (const [x, y, r] of [[6,16,1.9],[13,18,1.6],[18.4,15,2.1]]) D(x, y, r, '#c88a14') },
  leite(){ P('6.5,8 17.5,8 17.5,23 6.5,23', '#f6f8fc'); P('6.5,8 9.4,3.6 14.6,3.6 17.5,8', '#4a9be8'); P('9,1 15,1 15,4 9,4', '#f6f8fc'); P('6.5,12 17.5,12 17.5,18 6.5,18', '#4a9be8'); D(12, 15, 1.9, '#ffffff') },
  agua(){ const k = E(12, 15, 7.6, 7.6, '#3aa4f0'); P('12,.8 18.4,11.4 5.6,11.4', '#3aa4f0', k); E(12, 14.6, 7, 7.4, '#3aa4f0', k); L('8,15 9,18 11,19.4', 1.3, '#d8f4ff') },
  rosquinha(){ E(12, 13, 11, 9.8, '#d89a50'); E(12, 11.6, 10, 8.2, '#ff7ab8'); E(12, 11.8, 3.6, 2.9, '#a86a30'); D(12, 12.4, 1.8, SOMB); for (const [x, y, c] of [[5,9,'#ffffff'],[8.6,6,'#ffe45a'],[14.6,5.6,'#6fe0ff'],[18.6,9,'#ffffff'],[17.6,14,'#ffe45a'],[6.4,14,'#6fe0ff'],[12,17,'#ffffff']]) L(`${x},${y} ${x + 1.2},${y + .8}`, .9, c) },
  pirulito(){ C(12, 14, 1, 12, 23, 1, '#f4f0ea'); E(12, 8.6, 8.4, 8.4, '#ff5a9a'); L('12,8.6 14,7.4 14,10 11,11 8.6,8.6 10.4,5 14.6,4.2 17.4,7.6 16.4,12.4 12,14', 1.2, '#fff0f6') },
  batata(){ for (const [x, y] of [[6,4],[9,1.6],[12,3],[15,1.4],[18,4]]) P(`${x - 1.4},${y} ${x + 1.4},${y} ${x + 1.2},14 ${x - 1.2},14`, '#ffd04a'); P('3.4,9.6 8,12 16,12 20.6,9.6 18.6,23 5.4,23', VERM); E(12, 17.4, 2.6, 2.6, OURO) },
  chocolate(){ P('4,1.6 20,1.6 20,14 4,14', '#7a4426'); for (const x of [4, 9.33, 14.66]) for (const y of [1.6, 6.6]) P(`${x + .5},${y + .5} ${x + 4.8},${y + .5} ${x + 4.8},${y + 4.6} ${x + .5},${y + 4.6}`, '#8f5430'); P('3,12 6,10.6 9,12.4 12,10.6 15,12.4 18,10.6 21,12 21,23 3,23', '#c83a50'); L('6,17.6 18,17.6', 1.6, OURO) },
  pimenta(){ const k = C(16, 8, 4, 11, 15, 3.4, '#e02a1e'); C(11, 15, 3.4, 2.4, 20.6, .6, '#e02a1e', k); L('14,7.4 12.4,10.6', 1.2, '#ffb0a0'); E(17, 5.6, 4, 2.6, VERDE, undefined, .4); C(18, 4, 1.1, 21, 1.4, .9, FOLHA) },
  meia(){ const k = P('8,2 17,2 17,13 8,13', '#f4f0ea'); C(12.5, 13.6, 4.5, 12, 16, 4.6, '#f4f0ea', k); C(12, 17, 4.6, 5.6, 19, 3.9, '#f4f0ea', k); P('7.6,1.4 17.4,1.4 17.4,4.6 7.6,4.6', VERM); L('8.4,8 16.6,8', 1.5, AZUL); L('8.4,11 16.6,11', 1.5, VERM); E(4.4, 19.6, 2.9, 3, VERM); D(15, 17.4, 1.6, AZUL) },
  sabao(){ P('2,11 6,8 22,8 22,17 18,20.6 2,20.6', '#6fd0c0'); L('6,14.6 15,14.6', 1.4, '#e0fff8'); for (const [x, y, r] of [[6,4.6,2.8],[12,3,2.2],[17.6,4.4,3]]) { E(x, y, r, r, '#c8f0ff'); D(x - r * .3, y - r * .3, r * .28, '#ffffff') } },
  tenis(){ P('2,7 8,7 11,11 20,14 22.4,17.4 2,17.4', AZUL); P('1.4,17 22.8,17 22.8,20.6 1.4,20.6', '#f6f6f2'); P('16,13 20,14 22.4,17 16.4,17', '#f6f6f2'); for (const l of ['8.6,9.4 11,8.4', '10.4,11.2 12.6,10', '12.6,12.4 14.6,11.2']) L(l, 1, '#ffffff'); L('4,11 7,14.6 11,14.6', 1.2, OURO) },
  pilha(){ P('9,1 15,1 15,4 9,4', METAL); P('6,3.6 18,3.6 18,23 6,23', PRETO); P('6,3.6 18,3.6 18,10 6,10', '#e8902a'); L('10,7 14,7', 1.1, '#ffffff'); L('12,5 12,9', 1.1, '#ffffff'); P('13.4,11.6 9,17.4 11.8,17.4 10.6,21.8 15,15.6 12.4,15.6', '#ffe45a') },
  lapis(){ P('4.4,15.4 16,3.8 20.2,8 8.6,19.6', '#ffc52e'); P('16,3.8 18,1.8 22.2,6 20.2,8', '#ff7a9a'); P('15,4.8 16.6,3.2 20.8,7.4 19.2,9', METAL); P('4.4,15.4 8.6,19.6 2,22', '#f4d4a4'); P('3,18.8 5.2,21 1.6,22.4', SOMB); L('7,17.4 17.6,6.6', .8, '#d08a10') },
  papel(){ P('4,8 15,8 15,22 4,22', '#f6f4ee'); P('12,7 20,7 21,20 18.6,18.6 16.4,20.6 14,19.4', '#ffffff'); E(12, 7, 8.4, 4.8, '#f6f4ee'); E(12, 7, 3.4, 2, '#b08a5c'); D(12, 7.2, 1.3, SOMB) },
  fogo(){ P('12,.8 15.6,6 19.4,8 20.6,14.6 17,21 12,23 7,21 3.4,14.6 5.6,9.4 8.4,11 9,5.4', '#ff5a1e'); P('12,8 15,12 16.4,16.6 14.4,20.6 12,21.6 9.6,20.6 7.6,16.6 10,14', '#ffb02e'); P('12,14.4 13.8,17.6 12,20.8 10.2,17.6', '#fff0a0') },
};
export const NOMES_ICONES = Object.keys(ICONES);
const guardados = new Map();
export function sprite(nome, lado){ // canvas lado x lado, em pixels do jogo
  lado = Math.max(8, Math.min(120, Math.round(lado))); const id = nome + lado; let c = guardados.get(id); if (c) return c;
  n = lado; cor = new Uint32Array(n * n); grupo = new Uint8Array(n * n); ordem = 0; if (!ICONES[nome]) throw Error('ícone não existe: ' + nome); ICONES[nome]();
  c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), s = new Uint32Array(im.data.buffer);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, v = cor[i], viz = [x ? i - 1 : -1, x < n-1 ? i + 1 : -1, y ? i - n : -1, y < n-1 ? i + n : -1];
    if (!v) { s[i] = viz.some(j => j >= 0 && cor[j]) ? CONTORNO : 0; continue }
    const G = grupo[i], borda = n >= 15 && G !== 255 && viz.some(j => j >= 0 && grupo[j] > G && grupo[j] !== 255); s[i] = borda ? (255 << 24 | ((v >> 16 & 255) * .5 | 0) << 16 | ((v >> 8 & 255) * .42 | 0) << 8 | ((v & 255) * .5 | 0)) >>> 0 : v }
  g.putImageData(im, 0, 0); guardados.set(id, c); return c;
}
// Desenha centrado em x, y com tamanho t (na unidade de quem chama), acompanhando os pixels da tela
export function icone(g, nome, x, y, t){ const m = g.getTransform(), c = sprite(nome, t * Math.hypot(m.a, m.b)), liso = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  if (!m.b) { const px = 1 / m.a, w = c.width * px; g.drawImage(c, Math.round((x - w/2) * m.a + m.e) * px - m.e * px, Math.round((y - w/2) * m.d + m.f) * px - m.f * px, w, w) } else g.drawImage(c, x - t/2, y - t/2, t, t); g.imageSmoothingEnabled = liso }
// Na página: <i class="ic" data-i="soco"></i>
export function iconesDaPagina(raiz = document){ const base = innerHeight <= 520 ? 20 : 16; for (const e of raiz.querySelectorAll('.ic')) { const c = sprite(e.dataset.i, base); e.style.backgroundImage = `url(${c.toDataURL()})`; e.setAttribute('aria-hidden', 'true') } }
if (typeof document !== 'undefined') iconesDaPagina();
