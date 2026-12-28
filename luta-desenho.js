// Desenho dos lutadores, poderes e arenas. Unidade = 1 metro da arena; o chão é y=0 e para cima é negativo.
import { desenharLutador as sprite } from './lutador.js';
const ESCURO = '#0c0a28';
const circ = (g, x, y, r, cor, borda = .07) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); if (borda) { g.lineWidth = borda * 2; g.strokeStyle = ESCURO; g.stroke() } g.fillStyle = cor; g.fill() };
// v = visual (lutador.js). O corpo é um sprite; por cima vão estrelas, escudo e o rastro do golpe
const RASTRO = { cima:[.75, -2.6, 1.3, 1.2, -1.2], dragao:[.7, -2.6, 1.6, 1.5, -1.5], giratorio:[.5, -2.2, 1.6, .7, -1.3], chute:[.4, -1.6, 1.7, .5, -.5], duplo:[.5, -2.3, 1.5, -1.4, .8], rasteira:[.2, -.3, 1.8, .15, -.5], direto:[.2, -2.3, 1.8, .25, -.25], gancho:[.3, -2.4, 1.4, .8, -.8] };
export function desenharLutador(g, f, i, x, chao, u, t, v){
  if (f.estado === 'soco' && f.mov === 'furacao') { g.save(); g.translate(x, chao); g.strokeStyle = 'rgba(194,240,255,.7)'; for (let k = 0; k < 6; k++) { g.lineWidth = u * .09; g.beginPath(); g.ellipse(Math.sin(t * 9 + k) * u * .12, -(.25 + k * .55) * u, (.7 + k * .17) * u, .2 * u, 0, t * 14 + k, t * 14 + k + 4); g.stroke() } g.restore() }
  const p = sprite(g, f, i, x, chao, u, t, v); g.save(); g.translate(x, chao - (f.y + p.sobe) * u); g.scale(u * f.dir, u);
  const [cx, cy] = f.estado === 'caido' || f.estado === 'queda' ? [-2.3, -.7] : p.cabeca, R = f.estado === 'soco' && RASTRO[f.mov];
  if (R && f.t > f.g.ini * .7 && f.t < f.g.fim + .06) { const q = Math.min(1, (f.t - f.g.ini * .7) / .1); g.beginPath(); g.arc(R[0], R[1], R[2], R[3], R[3] + (R[4] - R[3]) * q, R[4] < R[3]); g.arc(R[0] - .16, R[1], R[2] - .1, R[3] + (R[4] - R[3]) * q, R[3], R[4] > R[3]); g.fillStyle = f.mov === 'dragao' ? '#ffa300' : 'rgba(255,255,255,.8)'; g.fill() }
  if (f.estado === 'tonto' || f.estado === 'caido') for (let k = 0; k < 4; k++) { const a = t * 4 + k * 1.57; estrela(g, cx + Math.cos(a) * .6, cy - .55 + Math.sin(a) * .16, .14, '#ffec27') }
  if (f.defende) { g.beginPath(); g.arc(.2, -2, 1.45, -1.1, 1.1); g.lineWidth = .1; g.strokeStyle = f.guarda < 1.2 ? '#ff004d' : '#c2f0ff'; g.stroke() }
  if (f.estado === 'poder' && f.t < .35) desenharPoder(g, f.tipo, -.4, -1.5, .3 + f.t * 1.4, t);
  g.restore();
}

export function estrela(g, x, y, r, cor){ g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * .6283 - 1.57, q = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fillStyle = cor; g.fill() }
// No sistema de quem chama: x, y e raio na mesma unidade
export function desenharPoder(g, tipo, x, y, r, t){
  g.save(); g.translate(x, y); g.scale(r, r);
  if (tipo === 0) { circ(g, 0, 0, .75, '#ffec27', .06); circ(g, 0, 0, .45, '#fff', 0); g.strokeStyle = '#ffec27'; g.lineWidth = .12; g.lineJoin = 'miter'; for (let k = 0; k < 5; k++) { const a = k * 1.257 + Math.floor(t * 14) * .5; g.beginPath(); for (const [d, s] of [[.7, 0], [.95, .2], [1.1, -.15], [1.4, .1]]) g.lineTo(Math.cos(a + s) * d, Math.sin(a + s) * d); g.stroke() } }
  else if (tipo === 1) { ['#ff004d','#ffa300','#ffec27','#00e436','#29adff','#c2378f'].forEach((c, k) => { g.beginPath(); g.arc(0, .35, 1.15 - k * .16, 3.1416, 6.2832); g.lineWidth = .17; g.strokeStyle = c; g.stroke() }); for (const s of [-1, 1]) circ(g, s * .8, .4, .32, '#fff', 0); estrela(g, 0, -.2 + Math.sin(t * 12) * .1, .25, '#fff') }
  else if (tipo === 2) { const m = Math.sin(t * 14) * .06; g.scale(1 + m, 1 - m); circ(g, 0, 0, .95, 'rgba(79,209,90,.9)', .06); circ(g, -.3, -.35, .2, '#e6ffd8', 0); circ(g, .35, .3, .12, '#b6ff8a', 0) }
  else for (let k = 0; k < 4; k++) { const q = ((t * 3 + k / 4) % 1); g.globalAlpha = 1 - q * .6; g.beginPath(); g.arc(0, 0, .3 + q * .9, 0, 6.2832); g.lineWidth = .16; g.strokeStyle = k % 2 ? '#c9a6ff' : '#fff'; g.stroke() }
  g.restore();
}
// Três arenas, desenhadas uma vez só e guardadas
const ARENAS = [
  { ceu:['#2b1b52','#5a2a6e','#a83f6b','#e8694f','#ffa552'], sol:'#ffe08a', morro:['#4a2158','#33184a'], chao:['#a5603a','#8a4c2e'], linha:'#5e2f22' },
  { ceu:['#070720','#0f1140','#1b2166','#2b3a8c','#4059b5'], sol:'#f4f0e6', morro:['#141a4a','#0c0f33'], chao:['#3f4a78','#323b66'], linha:'#1d2347', noite:true },
  { ceu:['#1f8fd6','#45aae6','#74c4f0','#a5dcf7','#d6f1fb'], sol:'#fff6b0', morro:['#3aa35c','#247a49'], chao:['#e8c98a','#d9b36c'], linha:'#b08a4c' },
];
export function pintarArena(n, larg, alt, k){
  const cv = document.createElement('canvas'), a = ARENAS[n % 3], chao = alt * .7; cv.width = Math.max(1, Math.round(larg / k)); cv.height = Math.max(1, Math.round(alt / k));
  const g = cv.getContext('2d'); g.scale(1 / k, 1 / k);
  a.ceu.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, chao * i / 5, larg, chao / 5 + k) });
  circ(g, larg * .5, chao * .62, alt * .15, a.sol, 0);
  if (a.noite) { circ(g, larg * .5 + alt * .05, chao * .58, alt * .13, a.ceu[3], 0); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect((i * 7919 % 1000) / 1000 * larg, (i * 6101 % 1000) / 1000 * chao * .6, k, k) }
  a.morro.forEach((c, j) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, chao); for (let i = 0; i <= 40; i++) g.lineTo(larg * i / 40, chao - alt * (.1 - j * .05 + .055 * Math.abs(Math.sin(i * (.42 + j * .23) + n + j * 2)))); g.lineTo(larg, chao); g.fill() });
  for (let i = 0; i < 8; i++) { g.fillStyle = a.chao[i % 2]; const y = i / 8; g.fillRect(0, chao + (alt - chao) * y * y, larg, alt) }
  g.strokeStyle = a.linha; g.lineWidth = k; for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(larg/2 + i * larg * .05, chao); g.lineTo(larg/2 + i * larg * .13, alt); g.stroke() }
  return cv;
}
