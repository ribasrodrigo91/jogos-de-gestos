// Desenho da corrida: estrada em perspectiva, cenários e motos. Cada jogador tem a sua "vista" (câmera).
import { PISTA, MEIA, VMAX, curva, altura, noChao } from './moto.js';
import { g, H, K, U, CORES, CREME, AMARELO, FUNDO, VERMELHO, escrever, caixa, estrela } from './arcade.js';
const SEG = 3, N = 58, CAM = 3.9, TAM = .8;
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i, i+2), 16)), memo = new Map();
export function mix(a, b, q){ const k = a + b + q; let v = memo.get(k); if (!v) { const x = rgb(a), y = rgb(b); v = '#' + x.map((n, i) => Math.round(n + (y[i] - n) * q).toString(16).padStart(2, '0')).join(''); memo.set(k, v) } return v }
const esc = (c, q) => mix(c, '#000000', q), cla = (c, q) => mix(c, '#ffffff', q);
const sorteado = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s) };
const TEMAS = [
  { nome:'Serra', ceu:['#2f6fd0','#4f93e0','#86bdee','#c5e3f4'], nevoa:'#b4cfd8', mato:['#5f9440','#578a3a'], terra:'#a58f60', pista:['#62646e','#5e606a'], morro:['#7f9fc0','#4d7a5a'], tipo:'pico' },
  { nome:'Deserto', ceu:['#3d2163','#a33d6c','#ee7a4a','#ffd07a'], nevoa:'#e8a06c', mato:['#cc8f50','#c48748'], terra:'#a96f40', pista:['#5f5661','#5a525c'], morro:['#b9617a','#8c3f4e'], tipo:'mesa', sol:'#fff0b0' },
  { nome:'Cidade', ceu:['#070a1e','#141646','#3a2a70','#a8447a'], nevoa:'#3f2d66', mato:['#262b45','#22273f'], terra:'#454a66', pista:['#3b3d52','#373a4e'], morro:['#251f55','#130f33'], tipo:'predio', sol:'#ff8fb8' },
];
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c };
// ---------- fundos: pintados uma vez, com pontilhado de videogame antigo ----------
const LF = 900, AF = 170, BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function pintarFundo(T){
  const c = tela(LF, AF), x = c.getContext('2d'), im = x.createImageData(LF, AF), P = 18, cores = Array.from({ length:P }, (_, k) => { const q = k / (P - 1) * 3, i = Math.min(2, q | 0); return rgb(mix(T.ceu[i], T.ceu[i+1], q - i)) });
  for (let j = 0; j < AF; j++) for (let i = 0; i < LF; i++) { const q = Math.min(P - 1, Math.floor(j / AF * (P - 1) + BAYER[(i & 3) + 4 * (j & 3)] / 16)), o = (j * LF + i) * 4; im.data.set(cores[q], o); im.data[o+3] = 255 }
  x.putImageData(im, 0, 0); const r = k => sorteado(k * 3.7 + T.ceu[0].length + T.nome.length);
  if (T.tipo === 'predio') for (let k = 0; k < 160; k++) { x.fillStyle = k % 5 ? '#8a90c8' : '#ffffff'; x.fillRect(r(k) * LF | 0, r(k + 500) * AF * .7 | 0, 1, 1) }
  if (T.sol) { x.fillStyle = mix(T.sol, T.ceu[3], .55); x.beginPath(); x.arc(LF / 2, AF * .72, 34, 0, 7); x.fill(); x.fillStyle = T.sol; x.beginPath(); x.arc(LF / 2, AF * .72, 27, 0, 7); x.fill() }
  if (T.tipo !== 'predio') for (let k = 0; k < 9; k++) { const cx = r(k + 20) * LF, cy = AF * (.12 + r(k + 40) * .4), s = 10 + r(k + 60) * 14; for (const [dy, cor] of [[3, mix(T.ceu[2], '#ffffff', .15)], [0, mix(T.ceu[3], '#ffffff', .65)]]) { x.fillStyle = cor; for (let b = -3; b <= 3; b++) { x.beginPath(); x.ellipse(cx + b * s * .55, cy + dy, s * .75, s * (.42 - Math.abs(b) * .08), 0, 0, 7); x.fill() } } }
  const camadas = T.morro.map((cor, n) => {
    const d = tela(LF, AF), y = d.getContext('2d'), alt = i => { const a = i / LF * 6.2832; let v = .5 + .24 * Math.sin(a * (3 + n * 2) + n) + .16 * Math.sin(a * (7 + n * 3) + 2) + .07 * Math.sin(a * 23) + .04 * Math.sin(a * 51); if (T.tipo === 'mesa') v = Math.round(Math.max(0, Math.min(1, (v - .5) * 3 + .5)) * 2) / 2 * .75 + .1 + .02 * Math.sin(a * 60); return v };
    if (T.tipo === 'predio') for (let i = 0, k = 0; i < LF; k++) { const w = 12 + r(k + n * 90) * 20 | 0, h = (n ? 16 : 30) + r(k + 200 + n * 90) * (n ? 42 : 66) | 0; y.fillStyle = cor; y.fillRect(i, AF - h, w - 1, h); y.fillStyle = cla(cor, .1); y.fillRect(i, AF - h, 2, h); for (let a = 0; a < h / 5; a++) for (let b = 0; b < w / 4 - 1; b++) if (r(k * 31 + a * 7 + b) > .62) { y.fillStyle = r(a + b + k) > .5 ? '#ffd97a' : '#6fb7ff'; y.fillRect(i + 3 + b * 4, AF - h + 3 + a * 5, 2, 2) } i += w }
    else for (let i = 0; i < LF; i++) { const a = alt(i), h = a * (n ? 44 : 84) | 0, sobe = alt(i + 2) > a, topo = AF - h; for (let j = topo; j < AF; j++) { const f = j - topo, rug = r((i >> 1) * 13 + (j >> 1) * 7); let q = sobe ? cla(cor, .13) : esc(cor, .16); if (rug > .72) q = cor; if (T.tipo === 'pico' && !n && h > 46 && f < (h - 46) * .55 + rug * 5) q = sobe ? '#ffffff' : '#c6d6ea'; if (T.tipo === 'mesa' && (f % 9) < 2) q = esc(cor, .24); if (T.tipo === 'pico' && n && rug > .5) q = esc(cor, .28); y.fillStyle = mix(q, T.nevoa, Math.min(.6, f / 110)); y.fillRect(i, j, 1, 1) } }
    return d;
  });
  return { c, camadas };
}
// ---------- enfeites da beira da estrada ----------
const R = 26;
function boneco(w, h, f){ const c = tela(w * R, h * R), x = c.getContext('2d'); x.scale(R, R); x.translate(w / 2, h); f(x); return { c, w, h } }
const pol = (x, cor, ...p) => { x.fillStyle = cor; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i+1]); x.fill() }, ret = (x, cor, a, b, w, h) => { x.fillStyle = cor; x.fillRect(a, b, w, h) };
const copa = (x, cor, cx, cy, rx, ry, n, s) => { for (const [q, dx, dy] of [[esc(cor, .45), .06, .12], [cor, 0, 0], [cla(cor, .22), -.16, -.2]]) for (let k = 0; k < n; k++) { const a = sorteado(k + s) * 6.28, d = Math.sqrt(sorteado(k * 3 + s + 9)) * (q === cor ? 1 : .95); if (q !== cor && k % 2) continue; x.fillStyle = q; x.beginPath(); x.ellipse(cx + Math.cos(a) * rx * d + dx * rx, cy + Math.sin(a) * ry * d + dy * ry, .34, .24, a, 0, 7); x.fill() } };
const pinheiro = s => boneco(4.4, 8, x => { ret(x, '#4a3222', -.22, -1.6, .44, 1.6); ret(x, '#6b4a30', -.22, -1.6, .16, 1.6); for (let k = 0; k < 6; k++) { const y = -1 - k * 1.1, w = 2.1 - k * .3; pol(x, '#1f4a2c', -w, y, 0, y - 2, w, y); pol(x, '#2f6b3a', -w, y, 0, y - 2, w * .1, y - .1); for (let j = 0; j < 7; j++) pol(x, j % 2 ? '#3f8447' : '#173a22', -w + j * w * .3, y, -w + j * w * .3 + .16, y - .5, -w + j * w * .3 + .3, y + .12) } });
const arvore = s => boneco(5.6, 6.6, x => { pol(x, '#4a3222', -.3, 0, -.16, -3.2, .22, -3.2, .34, 0); pol(x, '#74523a', -.3, 0, -.16, -3.2, 0, -3.2, -.06, 0); copa(x, '#3f7d35', 0, -4.2, 2.2, 1.7, 90, s) });
const moita = (cor, s) => boneco(2.6, 1.5, x => copa(x, cor, 0, -.65, .9, .45, 26, s));
const tufo = cor => boneco(.9, .5, x => { for (let k = 0; k < 7; k++) pol(x, k % 2 ? cla(cor, .2) : esc(cor, .25), -.32 + k * .09, 0, -.4 + k * .13, -.28 - (k % 3) * .08, -.24 + k * .09, 0) });
const cacto = boneco(3, 4.4, x => { const t = (a, b, w, h) => { x.fillStyle = '#1f5a3a'; x.beginPath(); x.roundRect(a, b, w, h, .3); x.fill(); x.fillStyle = '#3c8a55'; x.beginPath(); x.roundRect(a + .06, b + .05, w * .42, h - .1, .15); x.fill() }; t(-.36, -4.1, .74, 4.1); t(-1.25, -2.9, .45, 1.3); t(-1.2, -1.95, 1, .42); t(.8, -3.4, .45, 1.6); t(.3, -2.2, .9, .42) });
const pedra = cor => boneco(2.4, 1.6, x => { pol(x, esc(cor, .35), -1.1, 0, -.8, -.9, -.1, -1.4, .7, -1.1, 1.1, 0); pol(x, cor, -1.1, 0, -.8, -.9, -.1, -1.4, .1, -.6, -.2, 0); pol(x, cla(cor, .25), -.8, -.9, -.1, -1.4, .1, -.9, -.4, -.7) });
const poste = boneco(3, 7.2, x => { ret(x, '#3d2a1c', -.12, -7, .26, 7); ret(x, '#6d4d35', -.12, -7, .1, 7); ret(x, '#4a3424', -1.3, -6.5, 2.6, .18); for (const a of [-1.2, -.5, .5, 1.15]) ret(x, '#bcd4dc', a, -6.72, .12, .22) });
const luminaria = boneco(3.6, 7, x => { ret(x, '#14162c', -.1, -6.4, .2, 6.4); ret(x, '#4c5280', -.1, -6.4, .07, 6.4); ret(x, '#14162c', -.1, -6.5, 1.5, .14); const q = x.createRadialGradient(1.2, -6.2, 0, 1.2, -6.2, 1.1); q.addColorStop(0, 'rgba(255,230,150,.9)'); q.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = q; x.fillRect(0, -7, 2.4, 2); ret(x, '#fff3c4', .9, -6.4, .6, .16) });
const placa = d => boneco(3, 3.4, x => { ret(x, '#7d818c', -.9, -1.8, .14, 1.8); ret(x, '#7d818c', .76, -1.8, .14, 1.8); ret(x, '#1a1a1a', -1.4, -3.3, 2.8, 1.6); ret(x, '#f5c21c', -1.3, -3.2, 2.6, 1.4); for (const o of [-.6, .3]) pol(x, '#1a1a1a', (o - .15) * d + .15 * 0, -3, (o + .25) * d, -2.5, (o - .15) * d, -2, (o + .15) * d, -2, (o + .55) * d, -2.5, (o + .15) * d, -3) });
const celeiro = boneco(9, 7, x => { pol(x, '#8e2b25', -3.6, 0, -3.6, -3.4, -2.4, -5.4, 0, -6.4, 2.4, -5.4, 3.6, -3.4, 3.6, 0); for (let k = 0; k < 12; k++) ret(x, '#6f1f1c', -3.5 + k * .6, -3.4, .07, 3.4); pol(x, '#4b4f5c', -4, -3.3, -2.6, -5.7, 0, -6.8, 2.6, -5.7, 4, -3.3, 3.6, -3.2, 2.3, -5.3, 0, -6.3, -2.3, -5.3, -3.6, -3.2); ret(x, '#f1e8d8', -1.3, -2.8, 2.6, 2.8); ret(x, '#7a2622', -1.15, -2.65, 2.3, 2.65); x.strokeStyle = '#f1e8d8'; x.lineWidth = .14; x.beginPath(); x.moveTo(-1.15, -2.65); x.lineTo(1.15, 0); x.moveTo(1.15, -2.65); x.lineTo(-1.15, 0); x.stroke(); ret(x, '#2b1512', -.5, -4.7, 1, .9) });
const predio = (s, neon) => boneco(7, 13, x => { const h = 7 + sorteado(s) * 5.5; ret(x, '#0b0a20', -3.1, -h, 6.2, h); ret(x, '#1c1a44', -3.1, -h, 1.1, h); for (let a = 0; a < h / 1.1 - 2; a++) for (let b = 0; b < 5; b++) { const q = sorteado(s * 9 + a * 5 + b); ret(x, q > .55 ? (q > .8 ? '#8fd0ff' : '#ffd97a') : '#17163a', -1.8 + b * .95, -h + .6 + a * 1.1, .55, .6) } ret(x, neon, -2.9, -1.9, 5.8, .14); ret(x, mix(neon, '#000000', .55), -2.9, -1.75, 5.8, .5); ret(x, '#ffe7ad', -2.4, -1.2, 1.9, 1.2); ret(x, '#ffe7ad', .5, -1.2, 1.9, 1.2) });
const CARROS = ['#c22a34','#2f6fc4','#e2e4ea','#2e8c57','#d9a326'].map(c => boneco(2.7, 1.9, x => {
  ret(x, '#0f0f16', -1.05, -.42, .42, .42); ret(x, '#0f0f16', .63, -.42, .42, .42); pol(x, esc(c, .55), -1.18, -.25, -1.2, -.95, 1.2, -.95, 1.18, -.25); pol(x, c, -1.2, -.95, -1, -1.08, 1, -1.08, 1.2, -.95, 1.17, -.45, -1.17, -.45); pol(x, cla(c, .35), -1.18, -.95, -1, -1.08, 1, -1.08, 1.18, -.95);
  pol(x, esc(c, .25), -.95, -1.06, -.7, -1.68, .7, -1.68, .95, -1.06); pol(x, '#16233f', -.82, -1.1, -.62, -1.6, .62, -1.6, .82, -1.1); pol(x, '#6d90bb', -.7, -1.14, -.54, -1.55, -.2, -1.55, -.42, -1.14);
  for (const a of [-1.12, .7]) { ret(x, '#7a0c14', a, -.86, .42, .24); ret(x, '#ff3a3a', a + .04, -.83, .24, .12) } ret(x, '#f1ead2', -.3, -.72, .6, .2); ret(x, '#2a2c36', -1.18, -.42, 2.36, .14) }));
const FARDO = boneco(2.2, 1.5, x => { x.fillStyle = '#7c5a1c'; x.beginPath(); x.roundRect(-1, -1.15, 2, 1.15, .14); x.fill(); x.fillStyle = '#d6a83f'; x.beginPath(); x.roundRect(-.94, -1.1, 1.8, .98, .12); x.fill(); for (let k = 0; k < 70; k++) ret(x, k % 3 ? '#a97b26' : '#f3d57e', -.9 + sorteado(k) * 1.6, -1.06 + sorteado(k + 99) * .9, .05 + sorteado(k + 7) * .2, .04); for (const a of [-.5, .42]) ret(x, '#7a2e22', a, -1.1, .07, 1) });
let ativo = -1, F, S; // fundos e enfeites do cenário atual
function preparar(tema){
  if (ativo === tema) return; ativo = tema; F = pintarFundo(TEMAS[tema]);
  S = [{ grandes:[pinheiro(1), pinheiro(2), arvore(3), pinheiro(4), arvore(8)], raro:celeiro, poste, medios:[moita('#4c8a3c', 5), pedra('#8d8f94')], tufo:tufo('#4c7f33') },
    { grandes:[cacto, cacto, pedra('#b5714a'), cacto], raro:poste, poste, medios:[moita('#8f8a4a', 5), pedra('#b5714a')], tufo:tufo('#a5783c') },
    { grandes:[predio(1, '#ff2f92'), predio(2, '#29adff'), predio(3, '#ffec27'), predio(4, '#00e436')], poste:luminaria, medios:[moita('#2b4a55', 5)], tufo:tufo('#39406a') }][tema];
  S.placas = [placa(1), placa(-1)];
}
export const nomeTema = i => TEMAS[i].nome;
// ---------- câmera ----------
export const novaVista = quem => ({ quem, x0:0, w:0, camZ:-6, camX:0, dist:6, fundo:0, base:0, desvio:new Float32Array(N + 2), treme:0 });
let V;
export const usar = v => { V = v };
export function prepararVista(v){ V = v; v.base = Math.floor(v.camZ / SEG) * SEG; let dx = 0, x = 0; const q = (v.camZ - v.base) / SEG; for (let i = 0; i <= N + 1; i++) { v.desvio[i] = x - 0; dx += curva(v.base + i * SEG) * .055; x += dx } v.q = q; v.y0 = altura(v.camZ + 7.5) + CAM }
const foco = () => Math.min(V.w * 1.02, H * .74), horiz = () => H * .37;
export function lugar(x, y, z){ // mundo → tela desta vista (sem o x0)
  const dz = Math.max(.6, z - V.camZ), i = Math.max(0, Math.min(N, (z - V.base) / SEG)), k = Math.floor(i), d = V.desvio[k] + (V.desvio[k+1] - V.desvio[k]) * (i - k), s = foco() / dz;
  return { x: V.w/2 + (x - V.camX + d) * s, y: horiz() + (V.y0 - altura(z) - y) * s, s, dz };
}
const quad = (x1, y1, w1, x2, y2, w2, cor) => { g.fillStyle = cor; g.beginPath(); g.moveTo(x1 - w1, y1); g.lineTo(x1 + w1, y1); g.lineTo(x2 + w2, y2 + K); g.lineTo(x2 - w2, y2 + K); g.fill() };
function por(b, x, z, y = 0){ const l = lugar(x, y, z), w = b.w * l.s, h = b.h * l.s; if (l.x + w/2 < 0 || l.x - w/2 > V.w || w < K) return; g.imageSmoothingEnabled = w < b.c.width * K * .7; g.drawImage(b.c, l.x - w/2, l.y - h, w, h); g.imageSmoothingEnabled = true }
export function desenharMundo(m, tema, t, cpu, frente){
  preparar(tema); prepararVista(V); const T = TEMAS[tema], hz = horiz(), hf = hz + H * .1, e = hf / AF, W = V.w;
  g.imageSmoothingEnabled = false; g.drawImage(F.c, Math.max(0, (LF - W / e) / 2), 0, Math.min(LF, W / e), AF, 0, 0, W, hf);
  F.camadas.forEach((c, n) => { const larg = LF * e, x = ((-V.fundo * U * (.35 + n * .35)) % larg + larg) % larg; for (let a = x - larg; a < W; a += larg) g.drawImage(c, a, n * H * .01, larg, hf) }); g.imageSmoothingEnabled = true;
  caixa(0, hf - H * .035, W, H, mix(T.mato[0], T.nevoa, .8));
  const fila = Array.from({ length:N + 1 }, () => []), entra = (z, f) => { const i = Math.floor((z - V.base) / SEG); if (z - V.camZ > .9 && i >= 0 && i <= N) fila[i].push([z, f]) }, n0 = Math.round(V.base / SEG);
  for (let i = 0; i <= N; i++) {
    const n = n0 + i, z = n * SEG; if (n < -3) continue; const r = sorteado(n * 2 + 1), q = sorteado(n * 2 + 77);
    if (n % 4 === 0) for (const s of [-1, 1]) { const a = sorteado(n * 3 + s); entra(z + .1, () => por(a > .93 && S.raro ? S.raro : S.grandes[Math.floor(a * 97) % S.grandes.length], s * ((tema === 2 ? 13.5 : 10.5) + a * 8), z)) }
    if (n % 3 === 1) entra(z + .2, () => por(S.medios[Math.floor(q * 9) % S.medios.length], (r > .5 ? 1 : -1) * (8.6 + q * 7), z));
    if (i < 22) for (const s of [-1, 1]) entra(z + .3, () => por(S.tufo, s * (7.6 + sorteado(n * 5 + s) * 6), z));
    if (n % 9 === 0) entra(z + .15, () => por(S.poste, -8.4, z));
    const cv = curva(z + 24); if (n % 8 === 5 && Math.abs(cv) > .45) entra(z + .1, () => por(S.placas[cv > 0 ? 0 : 1], cv > 0 ? -7.9 : 7.9, z));
    const c0 = curva(z); if (Math.abs(c0) > .35) entra(z + .05, () => { const s = c0 > 0 ? -7.2 : 7.2, za = Math.max(z, V.camZ + 1), a = lugar(s, .85, za), b = lugar(s, .85, z + SEG), h = .32; g.fillStyle = '#8f96a6'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x, b.y + h * b.s); g.lineTo(a.x, a.y + h * a.s); g.fill(); g.strokeStyle = '#e4e8f0'; g.lineWidth = Math.max(K, a.s * .05); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); caixa(b.x - b.s * .07, b.y, b.s * .14, b.s * .85, '#5c6272') });
  }
  for (const q of m.coisas) if (!q.fora) entra(q.z, () => coisa(q, t));
  entra(PISTA, () => arco(PISTA, 'CHEGADA')); entra(6, () => arco(6, ''));
  m.p.forEach((p, i) => { if (p.moto) entra(p.moto.z, () => motoSolta(p, i, t)); entra(p.z + (i === V.quem ? -.01 : 0), () => pilotoNaPista(p, i, t, cpu[i])) });
  const chao = i => {
    const z0 = Math.max(V.camZ + .9, V.base + i * SEG), z1 = V.base + (i + 1) * SEG; if (z1 <= V.camZ + 1) return; const a = lugar(0, 0, z1), b = lugar(0, 0, z0), par = ((n0 + i) >> 1) & 1, f = Math.round(Math.pow(i / N, 1.7) * 16) / 20; if (b.y <= a.y - K) return;
    caixa(0, a.y, W, b.y - a.y + K, mix(T.mato[par], T.nevoa, f)); quad(a.x, a.y, a.s * (MEIA + 1.2), b.x, b.y, b.s * (MEIA + 1.2), mix(T.terra, T.nevoa, f)); quad(a.x, a.y, a.s * MEIA, b.x, b.y, b.s * MEIA, mix(T.pista[par], T.nevoa, f));
    if (i > 40) return; const branco = mix('#e8e8e0', T.nevoa, f);
    for (const l of [-3.9, -2.3, 2.3, 3.9]) quad(a.x + l * a.s, a.y, a.s * .28, b.x + l * b.s, b.y, b.s * .28, mix(esc(T.pista[par], .12), T.nevoa, f)); // marcas de pneu
    for (const l of [-MEIA + .35, MEIA - .35]) quad(a.x + l * a.s, a.y, a.s * .08, b.x + l * b.s, b.y, b.s * .08, branco);
    if (((n0 + i) & 3) < 2) quad(a.x, a.y, a.s * .1, b.x, b.y, b.s * .1, mix('#f2bf2c', T.nevoa, f));
  }, gente = i => fila[i].sort((a, b) => b[0] - a[0]).forEach(f => f[1]()), PERTO = 7;
  for (let i = N; i > PERTO; i--) { chao(i); g.globalAlpha = Math.min(1, (N - i + 1) / 7); gente(i); g.globalAlpha = 1 }
  for (let i = PERTO; i >= 0; i--) chao(i); for (let i = PERTO; i >= 0; i--) gente(i);
}
function arco(z, s){ const a = lugar(-MEIA - 1, 0, z), b = lugar(MEIA + 1, 0, z), h = a.s * 6.4, e = a.s * 1.5; for (const x of [a.x, b.x]) { caixa(x - a.s * .3, a.y - h, a.s * .6, h, '#8a90a0'); caixa(x - a.s * .3, a.y - h, a.s * .18, h, '#d5dae6') }
  const n = 16, w = (b.x - a.x) / n; for (const y of [0, e * 1.5]) for (let k = 0; k < n; k++) for (const j of [0, 1]) caixa(a.x + k * w, a.y - h + y * 1.35 + j * e * .2, w + K, e * .2 + K, (k + j) % 2 ? FUNDO : CREME); caixa(a.x, a.y - h + e * .4, b.x - a.x, e * 1.62, '#b01c30'); if (s && a.s > 8) escrever(s, (a.x + b.x) / 2, a.y - h + e * 1.2, a.s * 1.5, CREME, 'center', (b.x - a.x) * .9) }
function coisa(q, t){
  if (q.tipo === 'carro') { const l = lugar(q.x, 0, q.z); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(l.x, l.y, 1.35 * l.s, .18 * l.s, 0, 0, 7); g.fill(); return por(CARROS[q.cor], q.x, q.z) }
  if (q.tipo === 'fardo') return por(FARDO, q.x, q.z);
  const l = lugar(q.x, 0, q.z); g.save(); g.translate(l.x, l.y); g.scale(l.s, l.s);
  if (q.tipo === 'oleo') { for (const [w, h, c] of [[1.3, .26, '#0b0b12'], [.8, .13, '#3a2c66'], [.45, .06, '#7fb0c9']]) { g.fillStyle = c; g.beginPath(); g.ellipse(-(1.3 - w) * .3, 0, w, h, 0, 0, 7); g.fill() } }
  else if (q.tipo === 'rampa') { pol(g, '#3a2a1c', -1.65, .05, -1.4, -1, 1.4, -1, 1.65, .05); for (let k = 0; k < 5; k++) { const w = 1.56 - k * .045, y = -.18 - k * .19; ret(g, k % 2 ? '#9a6a3c' : '#b98350', -w, y, w * 2, .17) } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) pol(g, VERMELHO, s * (1 - k * .32), -.12, s * (.75 - k * .32), -.12, s * (.62 - k * .32), -.85, s * (.82 - k * .32), -.85) }
  else { const b = Math.sin(t * 5 + q.z) * .1; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 0, .5, .09, 0, 0, 7); g.fill(); g.translate(0, -1 + b); g.globalAlpha *= .3; g.fillStyle = q.tipo === 'nitro' ? '#5cc8ff' : AMARELO; g.beginPath(); g.arc(0, 0, .85 + b, 0, 7); g.fill(); g.globalAlpha = 1;
    if (q.tipo === 'nitro') { ret(g, '#0b1c3a', -.32, -.55, .64, 1.15); ret(g, '#1f7fd6', -.27, -.5, .54, 1.05); ret(g, '#8fd3ff', -.2, -.46, .12, .96); ret(g, '#c9ced8', -.13, -.75, .26, .22); pol(g, AMARELO, .1, -.35, -.18, .06, 0, .06, -.1, .4, .2, -.04, .02, -.04) } else elos(-.5, .3, .5, -.3, 5) }
  g.restore();
}
export function elos(x1, y1, x2, y2, n, arc = 0){ for (let k = 0; k <= n; k++) { const q = k / n, x = x1 + (x2 - x1) * q, y = y1 + (y2 - y1) * q - Math.sin(q * 3.14) * arc; g.beginPath(); g.ellipse(x, y, .13, .08, k % 2 ? .8 : -.8, 0, 7); g.lineWidth = .1; g.strokeStyle = '#14141c'; g.stroke(); g.lineWidth = .05; g.strokeStyle = k % 2 ? '#8f98a8' : '#f2f5fa'; g.stroke() } }
// ---------- moto e piloto ----------
const roupa = i => i ? { jaqueta:'#7a2f1c', calca:'#2b2a33', cor:CORES[1] } : { jaqueta:'#1f2c4e', calca:'#23252f', cor:CORES[0] };
function membro(p, w, cor){ g.lineCap = g.lineJoin = 'round'; for (const [l, c, d] of [[w + .1, '#0b0b14', 0], [w, cor, 0], [w * .3, cla(cor, .24), -w * .2]]) { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x + d, y + d * .4)); g.lineWidth = l; g.strokeStyle = c; g.stroke() } }
const bola = (x, y, r, cor) => { g.fillStyle = '#0b0b14'; g.beginPath(); g.arc(x, y, r + .05, 0, 7); g.fill(); g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = cla(cor, .4); g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .35, 0, 7); g.fill() };
function maquina(cor, z, freio){ // moto esportiva vista de trás; o chão é y=0
  g.fillStyle = '#0d0d13'; g.beginPath(); g.roundRect(-.2, -1, .4, 1, .16); g.fill(); g.fillStyle = '#262731'; g.beginPath(); g.roundRect(-.11, -.98, .2, .97, .08); g.fill();
  g.fillStyle = '#0d0d13'; for (let k = 0; k < 6; k++) { const y = -((k / 6 + z * .23) % 1 + 1) % 1; g.fillRect(-.17, y, .15, .05); g.fillRect(.02, y - .04, .15, .05) }
  for (const s of [-1, 1]) { pol(g, '#5b606e', s * .24, -.38, s * .32, -.38, s * .34, -1.1, s * .25, -1.1); pol(g, '#22242e', s * .3, -.95, s * .62, -1.05, s * .5, -1.6, s * .2, -1.6); pol(g, esc(cor, s > 0 ? .5 : .3), s * .28, -1.1, s * .56, -1.28, s * .5, -1.62, s * .2, -1.7); // carenagem lateral
    pol(g, '#3f434f', s * .3, -.52, s * .5, -.56, s * .56, -1.02, s * .38, -1.02); pol(g, '#c3c8d4', s * .33, -.55, s * .4, -.56, s * .46, -1, s * .4, -1); g.fillStyle = '#101018'; g.beginPath(); g.ellipse(s * .4, -.55, .1, .08, 0, 0, 7); g.fill() } // escapes
  pol(g, '#0b0b14', -.4, -1.56, -.27, -1.02, .27, -1.02, .4, -1.56, .2, -1.82, -.2, -1.82); pol(g, cor, -.35, -1.55, -.23, -1.06, 0, -1.06, 0, -1.78, -.18, -1.78); pol(g, esc(cor, .3), 0, -1.06, .23, -1.06, .35, -1.55, .18, -1.78, 0, -1.78); pol(g, cla(cor, .5), -.33, -1.56, -.27, -1.32, -.21, -1.32, -.2, -1.72);
  ret(g, '#5a0a10', -.2, -1.42, .4, .15); ret(g, freio ? '#ff6a5a' : '#ff2a2a', -.17, -1.4, .34, .1); g.fillStyle = 'rgba(255,60,50,.28)'; g.beginPath(); g.ellipse(0, -1.35, .38, .2, 0, 0, 7); g.fill();
  ret(g, '#e9e4d0', -.17, -1.2, .34, .17); ret(g, '#33343d', -.12, -1.14, .24, .05); for (const s of [-1, 1]) ret(g, '#ffa02a', s * .36 - .06, -1.38, .12, .08);
}
function guidao(){ g.lineCap = 'round'; for (const [w, c] of [[.13, '#0b0b14'], [.07, '#aab0bf']]) { g.beginPath(); g.moveTo(-.7, -1.86); g.lineTo(.7, -1.86); g.lineWidth = w; g.strokeStyle = c; g.stroke() } for (const s of [-1, 1]) { g.lineWidth = .05; g.strokeStyle = '#0b0b14'; g.beginPath(); g.moveTo(s * .6, -1.88); g.lineTo(s * .8, -2.12); g.stroke(); g.fillStyle = '#0b0b14'; g.beginPath(); g.ellipse(s * .84, -2.16, .16, .1, 0, 0, 7); g.fill(); g.fillStyle = '#a9d4ec'; g.beginPath(); g.ellipse(s * .84, -2.16, .11, .06, 0, 0, 7); g.fill() } }
function tronco(R, i, y0, y1, w){ // de y0 (ombros) a y1 (cintura)
  pol(g, '#0b0b14', -w - .06, y0 + .08, -w * .7, y0 - .1, w * .7, y0 - .1, w + .06, y0 + .08, w * .78, y1 + .05, -w * .78, y1 + .05); pol(g, R.jaqueta, -w, y0 + .1, -w * .65, y0 - .05, 0, y0 - .05, 0, y1, -w * .72, y1); pol(g, esc(R.jaqueta, .28), 0, y0 - .05, w * .65, y0 - .05, w, y0 + .1, w * .72, y1, 0, y1);
  const h = y1 - y0; pol(g, R.cor, -w * .95, y0 + h * .3, 0, y0 + h * .46, w * .95, y0 + h * .3, w * .92, y0 + h * .46, 0, y0 + h * .63, -w * .92, y0 + h * .46); ret(g, '#101018', -w * .72, y1 - .1, w * 1.44, .1); pol(g, cla(R.jaqueta, .25), -w * .9, y0 + .12, -w * .6, y0, -w * .4, y0, -w * .74, y0 + .2);
}
export function cabeca(i, x, y, r, frente = false, incl = 0){ // capacete: de costas na moto, com viseira quando ele se vira
  const cor = CORES[i]; g.save(); g.translate(x, y); g.rotate(incl); g.fillStyle = '#0b0b14'; g.beginPath(); g.ellipse(0, 0, r + .05, r * 1.08 + .05, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0, r, r * 1.08, 0, 0, 7); g.clip();
  g.fillStyle = esc(cor, .38); g.fillRect(-r, -r * 1.1, 2*r, 2.2*r); g.fillStyle = cor; g.beginPath(); g.ellipse(-r * .16, -r * .14, r * .9, r * .98, 0, 0, 7); g.fill(); g.fillStyle = cla(cor, .35); g.beginPath(); g.ellipse(-r * .4, -r * .5, r * .34, r * .26, -.6, 0, 7); g.fill();
  pol(g, CREME, -r * .2, -r * 1.1, r * .2, -r * 1.1, r * .13, r * .35, -r * .13, r * .35); pol(g, esc(cor, .6), -r * .07, -r * 1.1, r * .07, -r * 1.1, r * .04, r * .35, -r * .04, r * .35);
  if (frente) { g.fillStyle = '#0b0b14'; g.beginPath(); g.roundRect(-r * .8, -r * .35, r * 1.6, r * .68, r * .25); g.fill(); g.fillStyle = '#35557c'; g.beginPath(); g.roundRect(-r * .7, -r * .26, r * 1.4, r * .5, r * .18); g.fill(); pol(g, '#b8dcf4', -r * .55, -r * .2, -r * .1, -r * .2, -r * .3, r * .16, -r * .62, r * .16) }
  else { ret(g, '#14141c', -r, r * .62, 2*r, r * .5); ret(g, esc(cor, .55), -r * .5, r * .3, r, r * .12); for (const s of [-1, 1]) ret(g, '#14141c', s * r * .5 - r * .1, -r * .12, r * .2, r * .1) }
  g.restore();
}
const abre = (x, y, z) => { const l = lugar(x, 0, z); g.save(); g.translate(l.x, l.y); g.scale(l.s * TAM, l.s * TAM); g.fillStyle = 'rgba(0,0,0,.38)'; g.beginPath(); g.ellipse(0, 0, .72, .13, 0, 0, 7); g.fill(); g.translate(0, -y / TAM); return l };
function motoSolta(p, i, t){ // deitada, deslizando
  const M = p.moto, q = Math.min(1, M.t / .3); abre(M.x, M.y, M.z); g.translate(-M.lado * -.2, -.28 * q); g.rotate(-M.lado * (1.38 * q) + (M.v > 1 ? Math.sin(t * 30) * .06 : 0)); maquina(CORES[i], M.z, false); guidao(); g.restore();
}
function etiqueta(p, i, cpu, y){ if (i === V.quem) return; const l = lugar(p.x, y, p.z); if (l.s < 6) return; g.fillStyle = CORES[i]; g.beginPath(); g.moveTo(l.x - U*.014, l.y - U*.018); g.lineTo(l.x + U*.014, l.y - U*.018); g.lineTo(l.x, l.y); g.fill(); escrever(cpu ? 'CPU' : 'P' + (i + 1), l.x, l.y - U*.04, U*.04, CORES[i]) }
function pilotoNaPista(p, i, t, cpu){
  const R = roupa(i), dz = p.z - V.camZ; if (i !== V.quem && dz < 3) g.globalAlpha = Math.max(.15, (dz - .9) / 2.1); // não tampa a visão
  if (noChao(p)) { aPe(p, i, t, cpu, R); g.globalAlpha = 1; return }
  if (p.imune > 0 && Math.floor(t * 12) % 2) { g.globalAlpha = 1; return }
  const f = Math.min(1, p.v / VMAX), zonzo = p.estado === 'zonzo', G = p.golpe, inc = p.dir * .42 * (.4 + f * .6) - curva(p.z) * .1 + (zonzo ? Math.sin(t * 22) * .17 : 0); abre(p.x, p.y + (p.y ? 0 : Math.sin(t * 38 + i) * .012 * f), p.z); g.rotate(inc);
  if (p.nitro > 0) for (const x of [-.42, .42]) { const h = .7 + Math.random() * .6; for (const [w, c, q] of [[.17, '#2f8dff', 1], [.11, '#9fe0ff', .7], [.05, '#ffffff', .45]]) pol(g, c, x - w, -.55, x, -.55 + h * q, x + w, -.55) }
  guidao(); maquina(R.cor, p.z, p.v < 14);
  for (const s of [-1, 1]) { const ab = Math.max(0, p.dir * s) * .28; membro([[s * .2, -1.72], [s * (.6 + ab), -1.5 + ab * .5], [s * .44, -.95]], .27, R.calca); bola(s * .45, -.84, .11, '#15151d') } // joelho abre na curva
  const bate = G && Math.min(1, G.t / .1) * (G.t > (G.tipo === 'corrente' ? .5 : .26) ? .4 : 1), lx = p.dir * .14;
  for (const s of [-1, 1]) if (!(G && G.lado === s)) { membro([[s * .36 + lx, -2.42], [s * .72 + lx, -2.18], [s * .66, -1.9]], .24, R.jaqueta); bola(s * .66, -1.88, .13, '#1b1b24') }
  g.save(); g.translate(lx, 0); tronco(R, i, -2.6, -1.66, .44); g.restore();
  cabeca(i, lx * 1.4, -2.98, .38, false, -inc * .6);
  if (G) { const s = G.lado; membro([[s * .36 + lx, -2.45], [s * (.7 + .2 * bate), -2.5], [s * (.75 + .6 * bate), -2.45 - .15 * bate]], .25, R.jaqueta); bola(s * (.78 + .62 * bate), -2.47 - .15 * bate, .18, R.cor);
    if (G.tipo === 'corrente') { const a = G.t * 13 * s, x = s * 1.38; for (const r of [0, -.5]) { g.globalAlpha = r ? .35 : 1; elos(x, -2.6, x + Math.cos(a + r) * 2.1, -2.6 + Math.sin(a + r) * .9, 11, .2) } g.globalAlpha = 1 } }
  if (zonzo) for (let k = 0; k < 4; k++) estrela(Math.cos(t * 6 + k * 1.57) * .7, -3.55 + Math.sin(t * 6 + k * 1.57) * .15, .12, AMARELO);
  g.restore(); g.globalAlpha = 1; etiqueta(p, i, cpu, p.y + 2.95);
}
function aPe(p, i, t, cpu, R){
  const M = p.moto, lado = M.lado; abre(p.x, p.y, p.z);
  if (p.estado === 'caiu') { // rolando pelo asfalto
    const giro = p.v > .6 ? p.t * 10 * lado : Math.round(p.t * 10 * lado / 6.2832) * 6.2832 + 1.35 * lado; g.translate(0, -.75); g.rotate(giro); const b = Math.sin(t * 16) * .15;
    membro([[-.16, .45], [-.5, .8 + b], [-.62, 1.2]], .27, R.calca); membro([[.16, .45], [.45, .85 - b], [.75, 1.05]], .27, R.calca); bola(-.62, 1.25, .13, '#15151d'); bola(.8, 1.1, .13, '#15151d'); membro([[-.34, -.35], [-.75, -.6 - b], [-1, -.95]], .23, R.jaqueta); membro([[.34, -.35], [.8, -.5 + b], [1.05, -.8]], .23, R.jaqueta); bola(-1.02, -1, .13, '#1b1b24'); bola(1.08, -.85, .13, '#1b1b24');
    tronco(R, i, -.5, .5, .42); cabeca(i, 0, -.93, .38, true);
  } else { // correndo de volta para a moto
    const anda = p.t > .35, w = anda ? t * 15 : 0, a = anda ? Math.sin(w) : 0, c = anda ? Math.cos(w) : 0, pulo = anda ? Math.abs(Math.cos(w)) * .12 : 0; g.translate(0, -pulo); g.rotate(Math.max(-.2, Math.min(.2, (M.x - p.x) * .1)));
    for (const [s, q, k] of [[-1, a, c], [1, -a, -c]]) { const sobe = Math.max(0, k) * .4; membro([[s * .17, -1.1], [s * .24 + q * .16, -.62 - sobe * .4], [s * .2 + q * .22, -.12 - sobe]], .28, R.calca); bola(s * .2 + q * .22, -.1 - sobe, .14, '#15151d'); membro([[s * .4, -1.85], [s * .68, -1.55 + q * .18], [s * .55 + q * .1, -1.45 - q * .4]], .23, R.jaqueta); bola(s * .55 + q * .1, -1.45 - q * .4, .13, '#1b1b24') }
    tronco(R, i, -2.05, -1.05, .43); cabeca(i, 0, -2.42, .38, !anda || M.z < p.z);
    if (!anda) for (let k = 0; k < 4; k++) estrela(Math.cos(t * 6 + k * 1.57) * .7, -3 + Math.sin(t * 6 + k * 1.57) * .15, .13, AMARELO);
  }
  g.restore(); etiqueta(p, i, cpu, p.y + 2.5);
}
