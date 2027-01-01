// Mapa do Crazy Defuse: uma vila no deserto com dois locais de bomba. Grade de 1 m; cada letra é um quadrado.
// # casa · . chão · r chão coberto (túnel) · o passagem com viga · c caixote · C dois caixotes · b barril
export const LARG = 52, COMP = 42, VIGA = 2.75;
const G = new Array(LARG * COMP).fill('#'), cava = (c0, r0, c1, r1, t = '.') => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) G[r * LARG + c] = t };
// norte: defensores; sul: atacantes; A a leste, B a oeste
cava(20, 2, 31, 8); cava(31, 4, 38, 7); cava(13, 4, 20, 7); cava(37, 3, 49, 15); cava(2, 3, 14, 15); cava(23, 8, 28, 30); cava(28, 16, 41, 19); cava(38, 15, 41, 17); cava(10, 17, 23, 20); cava(10, 15, 13, 18);
cava(43, 15, 48, 34); cava(18, 33, 33, 39); cava(33, 34, 48, 38); cava(4, 34, 18, 38); cava(4, 15, 8, 34); cava(20, 21, 31, 27); cava(8, 25, 20, 28, 'r'); cava(4, 21, 8, 31, 'r'); cava(31, 22, 43, 25); cava(23, 30, 28, 33);
for (const a of [[23, 31, 28, 31], [23, 12, 28, 12], [43, 30, 48, 30], [43, 17, 48, 17], [34, 4, 34, 7], [17, 4, 17, 7], [33, 16, 33, 19], [18, 17, 18, 20], [34, 34, 34, 38], [37, 22, 37, 25]]) cava(...a, 'o');
export const CAIXAS = [['C', 41, 7], ['c', 43, 7], ['c', 46, 12], ['C', 38, 12], ['c', 44, 3, 3, 1], ['b', 49, 8, 1, 1], ['b', 49, 9, 1, 1], ['C', 7, 7], ['c', 5, 8], ['c', 11, 11], ['C', 3, 12], ['b', 14, 3, 1, 1], ['c', 7, 3, 3, 1],
  ['c', 23, 15], ['C', 27, 20, 2, 1], ['C', 20, 21], ['b', 31, 27, 1, 1], ['b', 30, 27, 1, 1], ['c', 24, 25, 2, 1], ['C', 47, 21], ['c', 43, 26, 2, 1], ['c', 36, 16, 1, 2], ['c', 14, 20, 2, 1], ['C', 20, 33, 2, 1], ['c', 31, 38], ['b', 4, 38, 1, 1], ['c', 7, 18, 2, 1], ['c', 24, 5, 3, 1], ['b', 12, 27, 1, 1], ['C', 41, 34, 2, 1]];
for (const [t, c, r, w = 2, d = 2] of CAIXAS) cava(c, r, c + w - 1, r + d - 1, t);
export const celula = (c, r) => c < 0 || r < 0 || c >= LARG || r >= COMP ? '#' : G[r * LARG + c];
const ruido = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s) };
const ALT = G.map((t, k) => t === '#' ? 4.6 + Math.floor(ruido((k % LARG) / 9 | 0, (k / LARG | 0) / 8 | 0) * 4) * .9 : t === 'c' ? 1.15 : t === 'C' ? 2.3 : t === 'b' ? 1.25 : 0);
export const alturaCel = (c, r) => c < 0 || r < 0 || c >= LARG || r >= COMP ? 9 : ALT[r * LARG + c], coberto = (c, r) => 'ro'.includes(celula(c, r));
export const col = x => Math.floor(x + LARG / 2), lin = z => Math.floor(z + COMP / 2), X = c => c - LARG / 2 + .5, Z = r => r - COMP / 2 + .5;
const zona = (nome, c0, r0, c1, r1) => ({ nome, x0:X(c0) - .5, x1:X(c1) + .5, z0:Z(r0) - .5, z1:Z(r1) + .5, x:(X(c0) + X(c1)) / 2, z:(Z(r0) + Z(r1)) / 2 });
export const LOCAIS = [zona('A', 43, 9, 47, 11), zona('B', 4, 10, 9, 13)];
export const noLocal = (x, z) => LOCAIS.findIndex(l => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1);
export const NASCE = [[[22, 36], [26, 36], [29, 36], [24, 38], [28, 38]], [[23, 3], [27, 3], [29, 6], [21, 6], [30, 3]]].map(l => l.map(([c, r]) => [X(c), Z(r)]));
// Onde os robôs ficam de guarda, por local: [coluna, linha, coluna para onde olha, linha]
export const GUARDA = [[[40, 9, 46, 16], [48, 5, 45, 15], [43, 5, 40, 15], [39, 15, 34, 18], [45, 14, 45, 20]], [[9, 6, 12, 15], [3, 10, 6, 16], [13, 9, 11, 17], [5, 6, 12, 15], [10, 14, 6, 19]]].map(l => l.map(([a, b, c, d]) => ({ x:X(a), z:Z(b), ox:X(c), oz:Z(d) })));
export const batePe = (x, z, r = .34) => { for (let c = col(x - r); c <= col(x + r); c++) for (let l = lin(z - r); l <= lin(z + r); l++) if (alturaCel(c, l) > 0) { const dx = x - Math.max(X(c) - .5, Math.min(X(c) + .5, x)), dz = z - Math.max(Z(l) - .5, Math.min(Z(l) + .5, z)); if (dx * dx + dz * dz < r * r) return true } return false };
// Raio pela grade: devolve { d, n } do primeiro obstáculo (parede, caixote, viga ou chão)
export function raio(ox, oy, oz, dx, dy, dz, max = 80){
  let c = col(ox), r = lin(oz), d = 0, n = [0, 1, 0]; const sc = Math.sign(dx) || 1, sr = Math.sign(dz) || 1, tc = Math.abs(1 / (dx || 1e-9)), tr = Math.abs(1 / (dz || 1e-9)); let ec = (dx > 0 ? X(c) + .5 - ox : ox - X(c) + .5) * tc, er = (dz > 0 ? Z(r) + .5 - oz : oz - Z(r) + .5) * tr;
  while (d < max) {
    const h = alturaCel(c, r), y = oy + dy * d, sai = Math.min(ec, er, max), ys = oy + dy * sai, viga = coberto(c, r);
    if (h > 0 && y < h && d > 0) return { d, n }; if (viga && y > VIGA && d > 0) return { d, n };
    if (h > 0 && dy < 0 && ys < h) return { d:(h - oy) / dy, n:[0, 1, 0] }; if (viga && dy > 0 && ys > VIGA) return { d:(VIGA - oy) / dy, n:[0, -1, 0] }; if (h <= 0 && dy < 0 && ys < 0) return { d:-oy / dy, n:[0, 1, 0] };
    if (ec < er) { d = ec; ec += tc; c += sc; n = [-sc, 0, 0] } else { d = er; er += tr; r += sr; n = [0, 0, -sr] }
  } return { d:max, n:null };
}
export function livre(ax, ay, az, bx, by, bz){ const x = bx - ax, y = by - ay, z = bz - az, l = Math.hypot(x, y, z) || 1e-6; return raio(ax, ay, az, x / l, y / l, z / l, l).d >= l - .02 }
const reto = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / .3); for (let k = 1; k <= n; k++) if (batePe(ax + (bx - ax) * k / n, az + (bz - az) * k / n, .4)) return false; return true };
// ---------- caminhos: distância de cada quadrado até o destino, guardada por destino ----------
const anda = (c, r) => alturaCel(c, r) === 0, aperto = G.map((_, k) => { const c = k % LARG, r = k / LARG | 0; return [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].some(([a, b]) => !anda(c + a, r + b)) ? 1.1 : 0 }), campos = new Map();
const V8 = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.42],[-1,-1,1.42],[1,-1,1.42],[-1,1,1.42]], vizinho = (c, r, [a, b]) => anda(c + a, r + b) && (!a || !b || anda(c + a, r) && anda(c, r + b));
export function campo(x, z){
  const c = col(x), r = lin(z), k0 = r * LARG + c; if (campos.has(k0)) return campos.get(k0); if (campos.size > 160) campos.delete(campos.keys().next().value);
  const d = new Float32Array(LARG * COMP).fill(1e6), baldes = [[k0]]; d[k0] = 0; for (let b = 0; b < baldes.length; b++) for (const k of baldes[b] ?? []) { if (d[k] < b - 1) continue; const C = k % LARG, R = k / LARG | 0; for (const v of V8) if (vizinho(C, R, v)) { const q = k + v[0] + v[1] * LARG, nd = d[k] + v[2] + aperto[q]; if (nd < d[q] - 1e-4) { d[q] = nd; const i = Math.floor(nd); (baldes[i] ??= []).push(q) } } }
  campos.set(k0, d); return d;
}
export const distancia = (x, z, X2, Z2) => campo(X2, Z2)[lin(z) * LARG + col(x)];
export function proximo(x, z, X2, Z2){ // ponto mais longe do caminho que dá para alcançar em linha reta
  if (Math.hypot(X2 - x, Z2 - z) < 12 && reto(x, z, X2, Z2)) return [X2, Z2]; const d = campo(X2, Z2); let c = col(x), r = lin(z), m = [X(c), Z(r)];
  for (let n = 0; n < 9; n++) { let b = d[r * LARG + c], v0 = null; for (const v of V8) if (vizinho(c, r, v) && d[(r + v[1]) * LARG + c + v[0]] < b) { b = d[(r + v[1]) * LARG + c + v[0]]; v0 = v } if (!v0) break; c += v0[0]; r += v0[1]; if (n && !reto(x, z, X(c), Z(r))) break; m = [X(c), Z(r)] } return m;
}
