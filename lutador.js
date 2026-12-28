// Desenha os lutadores como sprites de 16 bits: cada músculo é uma forma com luz e sombra, reduzida a poucos tons e contornada pixel a pixel.
import { LUTADORES } from './luta.js';
const S = 26, LX = 172, LY = 146, CX = 80, CHAO = 134; // pixels por unidade, tamanho do quadro, onde ficam os pés
const cor = new Uint32Array(LX * LY), grupo = new Uint8Array(LX * LY), fundo = new Uint32Array(LX * LY);
const tela = document.createElement('canvas'); tela.width = LX; tela.height = LY; const ctx = tela.getContext('2d', { willReadFrequently:true }), img = ctx.createImageData(LX, LY), saida = new Uint32Array(img.data.buffer);
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i, i+2), 16)), u32 = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0, lerp = (a, b, q) => a.map((v, i) => Math.round(v + (b[i] - v) * q));
const cacheR = new Map(), CONTORNO = u32([24, 14, 30]);
function rampa(c){ let r = cacheR.get(c); if (!r) { const b = rgb(c); r = [lerp(b, [255,244,214], .42), b, lerp(b, [58,20,72], .34), lerp(b, [30,10,44], .62)].map(u32); cacheR.set(c, r) } return r }
let ordem = 0, vira = 1, tremeR = 0;
const X = x => CX + x * S * vira, Y = y => CHAO + y * S;
// Cápsula afilada com iluminação de esfera. k = grupo (linhas escuras aparecem entre grupos diferentes)
function parte(x1, y1, r1, x2, y2, r2, c, k = ++ordem, pelo = 0){
  const R = rampa(c), ax = X(x1), ay = Y(y1), bx = X(x2), by = Y(y2), a = r1 * S, b = r2 * S, dx = bx - ax, dy = by - ay, dd = dx*dx + dy*dy || 1e-6, M = Math.max(a, b) + 1 + pelo * S;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - M)), xf = Math.min(LX - 1, Math.ceil(Math.max(ax, bx) + M)), y0 = Math.max(0, Math.floor(Math.min(ay, by) - M)), yf = Math.min(LY - 1, Math.ceil(Math.max(ay, by) + M));
  for (let y = y0; y <= yf; y++) for (let x = x0; x <= xf; x++) {
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / dd)), ex = x - ax - dx * t, ey = y - ay - dy * t; let r = a + (b - a) * t; if (pelo) r += pelo * S * (Math.sin(Math.atan2(ey, ex) * 9 + (x + y) * .25) * .5); const d = ex*ex + ey*ey; if (d > r*r) continue;
    const nx = ex / r, ny = ey / r, l = -nx * .5 - ny * .58 + Math.sqrt(Math.max(0, 1 - d / (r*r))) * .64, i = y * LX + x; cor[i] = R[l > .86 ? 0 : l > .42 ? 1 : l > .08 ? 2 : 3]; grupo[i] = k;
  }
}
const oval = (x, y, rx, ry, c, k) => { const m = Math.min(rx, ry); rx > ry ? parte(x - rx + m, y, m, x + rx - m, y, m, c, k) : parte(x, y - ry + m, m, x, y + ry - m, m, c, k) };
function poli(pts, c, tom = 1, k = ++ordem){ // forma chapada: panos, faixas, cabelos pontudos
  const R = typeof c === 'number' ? c : rampa(c)[tom], P = pts.map(([x, y]) => [X(x), Y(y)]), y0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[1])))), yf = Math.min(LY - 1, Math.ceil(Math.max(...P.map(p => p[1]))));
  for (let y = y0; y <= yf; y++) { const xs = []; for (let i = 0; i < P.length; i++) { const [a, b] = P[i], [c2, d] = P[(i + 1) % P.length]; if (b <= y !== d <= y) xs.push(a + (y - b) / (d - b) * (c2 - a)) } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.round(xs[i])); x < Math.min(LX, Math.round(xs[i+1])); x++) { cor[y * LX + x] = R; grupo[y * LX + x] = k } }
}
function pt(x, y, w, h, c){ const v = typeof c === 'number' ? c : u32(rgb(c)), a = Math.round(X(x)), b = Math.round(Y(y)), q = vira > 0 ? a : a - w + 1; for (let j = b; j < b + h; j++) for (let i = q; i < q + w; i++) if (i >= 0 && j >= 0 && i < LX && j < LY) { cor[j * LX + i] = v; grupo[j * LX + i] = 255 } }
// articulação: dobra o membro no comprimento certo
function dobra(a, b, l1, l2, lado){ const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - .01, Math.hypot(dx, dy) || .01), q = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1*l1 + d*d - l2*l2) / (2 * l1 * d)))) * lado; return { meio:[a[0] + Math.cos(q + c) * l1, a[1] + Math.sin(q + c) * l1], fim:[a[0] + Math.cos(q) * d, a[1] + Math.sin(q) * d] } }

// ---------- opções do vestiário ----------
export const CABELOS = ['Curto', 'Espetado', 'Comprido', 'Moicano', 'Black', 'Careca'], CORPOS = ['Magrinho', 'Normal', 'Fortão', 'Gigante', 'Barrigudo', 'Cabeção'];
export const PELES = ['A sua', '#f2c39b', '#c98a5a', '#7a4a2e', '#5fc46a', '#5b8fe0'], ROUPAS = ['Quimono', 'Sem camisa', 'Regata', 'Herói', 'Terno', 'Ninja'], ACESSORIOS = ['Nada', 'Óculos', 'Bigodão', 'Viking', 'Coroa', 'Palhaço'];
const TRAJE = { // manga: 0 nu, 1 curta, 2 comprida
  Quimono:{ camisa:0, manga:1, calca:0, cinto:1, sapato:null, gola:1 }, 'Sem camisa':{ camisa:null, manga:0, calca:0, cinto:1, sapato:1 }, Regata:{ camisa:1, manga:0, calca:0, cinto:1, sapato:1, luva:1 },
  'Herói':{ camisa:0, manga:2, calca:0, cinto:1, sapato:1, capa:1, sunga:1 }, Terno:{ camisa:0, manga:2, calca:0, cinto:1, sapato:1, gravata:1 }, Ninja:{ camisa:0, manga:2, calca:0, cinto:1, sapato:0, mascara:1 },
};
const CORES = { Quimono:[['#f1ece0','#26263a'],['#4a78c8','#f0d040']], 'Sem camisa':[['#4f8a48','#7a4a2a'],['#c8402f','#3a3038']], Regata:[['#3f78c4','#f0ece2'],['#5a4a8c','#ffd23a']], 'Herói':[['#d8293c','#ffd12e'],['#1f6fd0','#ff5a4a']], Terno:[['#39405c','#c8283c'],['#7a5a8c','#38c8a0']], Ninja:[['#2e3450','#d8293c'],['#7a1f38','#ffd23a']] };
// visual de fábrica de cada lutador
const BASE = [
  { cabelo:1, corpo:2, pele:'#dba06c', roupa:0, acess:0, corCabelo:'#4a2c1a', faixa:'#e0283c' }, { cabelo:2, corpo:0, pele:'#c58452', roupa:2, acess:0, corCabelo:'#8a3a1e', faixa:'#ffd23a', mulher:true },
  { cabelo:5, corpo:1, pele:'#54cc5e', roupa:1, acess:0, corCabelo:'#2f9c49' }, { cabelo:5, corpo:3, pele:'#8f62d6', roupa:1, acess:0, corCabelo:'#f4e2b8' } ];
export function visual(tipo, { rosto, escolha, sombra, outro } = {}){ // junta o lutador, o que a câmera viu no rosto e o que foi escolhido no vestiário
  const v = { ...BASE[tipo], tipo, outro:!!outro, sombra:!!sombra, larg:1, sobr:1, barba:0 }, m = LUTADORES[tipo].tipo === 'monstro';
  if (rosto) { v.larg = rosto.larg; v.sobr = rosto.sobr; v.barba = rosto.barba; if (!m) { v.pele = rosto.pele; v.corCabelo = rosto.cabelo } }
  if (escolha) { for (const k of ['cabelo','corpo','roupa','acess']) if (escolha[k] != null) v[k] = escolha[k]; if (escolha.pele > 0) v.pele = PELES[escolha.pele]; if (m && escolha.cabelo != null && rosto) v.corCabelo = rosto.cabelo }
  const c = CORES[ROUPAS[v.roupa]][outro ? 1 : 0]; v.c1 = c[0]; v.c2 = c[1]; if (outro && !rosto && !m) v.corCabelo = '#d9a02b'; if (outro && m) v.pele = tipo === 2 ? '#4fb8e0' : '#d8704c';
  if (sombra) Object.assign(v, { pele:'#5a3a96', corCabelo:'#1c0f30', c1:'#241640', c2:'#e0284c', faixa:'#e0284c' }); return v;
}
// ---------- poses ----------
const mist = (a, b, q) => a + (b - a) * q, sua = q => q * q * (3 - 2 * q);
export function pose(f, t, v){
  const bal = Math.sin(t * 5) * .035, e = f.estado, p = { quadril:[0, -1.3 + bal * .4], peito:[.04, -2.02 + bal], cabeca:[.16, -2.86 + bal], frente:[.88, -2.18 + bal], tras:[.62, -1.92 + bal], pe1:[-.6, -.1], pe2:[.56, -.1], gira:0, sobe:0, expr:'normal' };
  const corpo = (dx, dy = 0) => { p.peito[0] += dx * .6; p.peito[1] += dy; p.cabeca[0] += dx; p.cabeca[1] += dy }, maos = (dx, dy) => { for (const k of ['frente','tras']) { p[k][0] += dx; p[k][1] += dy } };
  if (f.andando && f.y <= 0) { const w = t * 10; p.pe1 = [-.05 + Math.sin(w) * .62, -.1 - Math.max(0, Math.cos(w)) * .28]; p.pe2 = [-.05 - Math.sin(w) * .62, -.1 - Math.max(0, -Math.cos(w)) * .28] }
  if (f.y > 0) { p.pe1 = [-.42, -.62]; p.pe2 = [.3, -.5]; maos(.05, -.15) }
  if (f.agachado) { p.quadril = [-.12, -.72]; corpo(.12, .62); maos(.05, .6); p.pe1 = [-.62, -.1]; p.pe2 = [.55, -.1] }
  if (f.defende) { p.frente = [.55, -2.72]; p.tras = [.5, -2.3]; corpo(-.1); p.expr = 'dor' }
  if (e === 'soco') {
    const m = f.mov, G = f.g ?? { ini:.08, fim:.18, dur:.3 }, q = f.t < G.ini ? sua(f.t / G.ini) : f.t < G.fim ? 1 : Math.max(0, 1 - (f.t - G.fim) / (G.dur - G.fim)); p.expr = m === 'jab' ? 'normal' : 'grito'; p.q = q;
    const vai = (k, x, y) => { p[k] = [mist(p[k][0], x, q), mist(p[k][1], y, q)] };
    if (m === 'jab' || m === 'direto') { const k = f.golpe % 2 && m === 'jab' ? 'frente' : 'tras'; corpo(.28 * q); vai(k, m === 'direto' ? 1.75 : 1.62, -2.32); vai(k === 'frente' ? 'tras' : 'frente', .35, -2.25); p.pe1[0] -= .22 * q }
    else if (m === 'gancho') { corpo(.3 * q); vai('tras', 1.35, -2.62 + Math.sin(q * 3) * .15); p.tras[1] -= Math.sin(q * 3.14) * .3; vai('frente', .15, -2.1); p.pe1[0] -= .25 * q }
    else if (m === 'cima' || m === 'dragao') { const a = f.t < G.ini * .5 ? 1 : 0; if (a) { p.quadril[1] += .3; corpo(.1, .35) } corpo(.2 * q, -.1 * q); vai('frente', .95, -3.75); vai('tras', -.1, -1.75); p.pe2 = [mist(.56, .35, q), mist(-.1, m === 'dragao' ? -.8 : -.3, q)] }
    else if (m === 'duplo') { const a = Math.min(1, f.t / G.ini); if (a < 1) { p.frente = [.1, -3.4]; p.tras = [-.05, -3.35]; corpo(-.2) } else { corpo(.4 * q, .15 * q); p.frente = [1.5, -1.9 - (1 - q) * .3]; p.tras = [1.38, -1.75 - (1 - q) * .3] } }
    else if (m === 'chute') { corpo(-.32 * q); p.pe2 = [mist(.56, 1.75, q), mist(-.1, -1.95, q)]; vai('frente', .5, -2.3); vai('tras', -.5, -2.2) }
    else if (m === 'giratorio') { const a = Math.sin(Math.min(1, f.t / G.fim) * 3.1); corpo(-.35 * q); vira *= f.t < G.ini * .8 ? -1 : 1; p.pe2 = [mist(.56, 1.7, q), mist(-.1, -2.55, q)]; vai('frente', .2, -2.5); vai('tras', -.75, -2.3 - a * .1) }
    else if (m === 'rasteira') { p.quadril = [-.25, mist(-1.3, -.55, q)]; corpo(-.35 * q, .85 * q); p.pe2 = [mist(.56, 1.85, q), -.1]; p.pe1 = [-.35, -.1]; vai('tras', -.85, -.35); vai('frente', .2, -1.5) }
    else if (m === 'voadora') { p.quadril = [-.15, -1.35]; corpo(-.35, .12); p.pe2 = [1.6, -1.1]; p.pe1 = [.05, -.85]; p.frente = [.35, -2.1]; p.tras = [-.7, -2.3] }
    else if (m === 'furacao') { const w = f.t * 22; vira *= Math.cos(w) > 0 ? 1 : -1; p.frente = [1.5, -2.35]; p.tras = [-1.35, -2.3]; p.pe1 = [-.2, -.5]; p.pe2 = [1.1, -1.4]; p.sobe = .25 * q }
  } else if (e === 'poder') { if (f.t < .35) { corpo(-.15, .1); p.frente = [-.35, -1.55]; p.tras = [-.45, -1.4]; p.quadril[1] += .15 } else { corpo(.32); p.frente = [1.45, -1.95]; p.tras = [1.4, -1.68]; p.pe1[0] -= .25 } p.expr = 'grito' }
  else if (e === 'dor') { corpo(-.42, .05); p.frente = [.55, -2.6]; p.tras = [-.7, -2.35]; p.pe1[0] -= .1; p.expr = 'dor' }
  else if (e === 'tonto') { corpo(Math.sin(t * 6) * .22, .06); p.frente = [.5, -1.15]; p.tras = [-.35, -1.1]; p.expr = 'tonto' }
  else if (e === 'queda' || e === 'caido') { const k = Math.min(1, f.t / .22); p.gira = -1.45 * k; p.sobe = .28 * k; p.frente = [mist(.8, .75, k), mist(-2.1, -2.9, k)]; p.tras = [-.4, -2.7]; p.pe2 = [.5, -.35 - k * .3]; p.pe1 = [-.15, -.1]; p.expr = 'tonto'; if (e === 'queda' && f.t > .55) { const l = Math.min(1, (f.t - .55) / .25); p.gira *= 1 - l; p.sobe *= 1 - l } }
  else if (e === 'vence') { const s = Math.sin(t * 8) * .1; p.frente = [.75, -3.55 + s]; p.tras = [-.72, -3.5 - s]; p.sobe = Math.abs(Math.sin(t * 6)) * .25; p.expr = 'vence' }
  else if (e === 'toca') { corpo(.12); p.frente = [1.15, -2.85 + Math.sin(t * 8) * .05]; p.expr = 'vence' }
  return p;
}
// ---------- cabeça ----------
function rosto(v, hx, hy, r, ex, t){
  const pisca = Math.sin(t * 1.1 + v.tipo) > .985, P = '#1c1226', sob = rgb(v.corCabelo).reduce((a, b) => a + b) > 520 ? '#8a6a3a' : v.corCabelo, k = r / .38, o = (x, y) => [hx + x * k, hy + y * k];
  const olho = (x, y) => { const [a, b] = o(x, y); if (ex === 'tonto') { pt(a, b, 1, 1, P); pt(a + 2/S, b, 1, 1, P); pt(a + 1/S, b + 1/S, 1, 1, P); pt(a, b + 2/S, 1, 1, P); pt(a + 2/S, b + 2/S, 1, 1, P) } else if (ex === 'dor' || pisca) pt(a, b + 1/S, 3, 1, P); else if (ex === 'vence') { pt(a, b + 1/S, 1, 1, P); pt(a + 1/S, b, 1, 1, P); pt(a + 2/S, b + 1/S, 1, 1, P) } else { pt(a, b, 3, 3, v.sombra ? '#ff3a4a' : '#ffffff'); pt(a + 1/S, b, 2, 3, v.sombra ? '#ffd0d0' : P); pt(a + 1/S, b, 1, 1, '#ffffff') } };
  olho(.02, -.06); olho(.22, -.06); const br = ex === 'normal' || ex === 'grito' ? 1 : 0, g = v.sobr > 1.15 ? 2 : 1; { const [a, b] = o(-.02, -.17), [c] = o(.21, 0); pt(a, b - br * 0, 4, g, sob); pt(a + 3/S, b + br/S, 2, g, sob); pt(c, b + br/S, 4, g, sob); if (ex === 'dor') pt(a, b - 1/S, 2, 1, sob) }
  const [nx, ny] = o(.19, .06); pt(nx, ny, 1, 3, rampa(v.pele)[2]); pt(nx - 1/S, ny + 2/S, 2, 1, rampa(v.pele)[3]);
  if (v.barba > .3) { const [a, b] = o(-.12, .2); for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 || v.barba > .7) { const x = a + i/S, y = b + j/S; if (Math.hypot((x - hx) / r, (y - hy) / (r * 1.12)) < .93) pt(x, y, 1, 1, sob) } }
  const [mx, my] = o(.06, .22); if (ex === 'grito') { pt(mx, my - 1/S, 5, 5, P); pt(mx + 1/S, my + 1/S, 3, 2, '#d8485a'); pt(mx + 1/S, my - 1/S, 3, 1, '#ffffff') } else if (ex === 'vence') { pt(mx - 1/S, my, 7, 3, P); pt(mx, my, 5, 1, '#ffffff') } else if (ex === 'dor') { pt(mx, my, 5, 2, P); pt(mx, my, 5, 1, '#ffffff') } else if (ex === 'tonto') { pt(mx, my, 2, 1, P); pt(mx + 2/S, my + 1/S, 2, 1, P); pt(mx + 4/S, my, 1, 1, P) } else pt(mx, my, 4, 1, P);
}
function cabelo(v, hx, hy, r, t, atras){
  const c = v.corCabelo, k = r / .38, bal = Math.sin(t * 5) * .05 - (v.vx || 0) * .03; if (atras) { if (v.cabelo === 2) { const n = ++ordem; parte(hx - .2*k, hy - .1*k, .3*k, hx - .52*k + bal, hy + .45*k, .2*k, c, n); parte(hx - .5*k + bal, hy + .4*k, .19*k, hx - .62*k + bal * 2, hy + .95*k, .07*k, c, n) } else if (v.cabelo === 4) { const n = ++ordem; for (let a = 0; a < 9; a++) parte(hx - .06*k + Math.cos(a * .7) * .42*k, hy - .2*k + Math.sin(a * .7) * .4*k, .23*k, hx - .06*k + Math.cos(a * .7) * .42*k, hy - .2*k + Math.sin(a * .7) * .4*k, .23*k, c, n) } return }
  const n = ++ordem, capa = () => { parte(hx - .14*k, hy - .2*k, .31*k, hx + .1*k, hy - .3*k, .19*k, c, n); parte(hx - .3*k, hy - .1*k, .13*k, hx - .3*k, hy + .12*k, .08*k, c, n) };
  if (v.cabelo === 0) { capa(); for (const [a, b] of [[.0,-.2],[.14,-.22],[.27,-.24]]) poli([[hx + a*k - .1*k, hy - .36*k], [hx + a*k + .1*k, hy - .38*k], [hx + a*k + .1*k, hy + b*k]], c, 1, n) }
  else if (v.cabelo === 1) { capa(); for (const [a, b, w] of [[-.5,-.12,.16],[-.52,-.42,.17],[-.34,-.68,.17],[-.08,-.8,.17],[.18,-.74,.16],[.4,-.56,.14]]) { const q = Math.atan2(b + .1, a + .02), x = hx - .04*k + Math.cos(q) * .28*k, y = hy - .16*k + Math.sin(q) * .28*k, s = q + 1.57; poli([[x + Math.cos(s) * w*k, y + Math.sin(s) * w*k], [hx + a*k, hy + b*k], [x - Math.cos(s) * w*k, y - Math.sin(s) * w*k]], c, a < 0 ? 1 : 0, n) } }
  else if (v.cabelo === 2) { capa(); poli([[hx - .05*k, hy - .42*k], [hx + .36*k, hy - .36*k], [hx + .36*k, hy - .12*k], [hx + .2*k, hy - .24*k]], c, 0, n); parte(hx - .26*k, hy - .05*k, .1*k, hx - .24*k, hy + .22*k, .06*k, c, n) }
  else if (v.cabelo === 3) for (let a = 0; a < 7; a++) { const q = -2.9 + a * .36, x = hx + Math.cos(q) * .34*k, y = hy + Math.sin(q) * .38*k; poli([[x - .1*k, y + .04*k], [hx + Math.cos(q - .1) * .8*k, hy + Math.sin(q - .1) * .82*k], [x + .12*k, y + .04*k]], c, a % 2, n) }
  else if (v.cabelo === 4) { parte(hx - .14*k, hy - .3*k, .32*k, hx + .1*k, hy - .36*k, .24*k, c, n) } else pt(hx - .1*k, hy - .3*k, 3, 2, '#ffffff');
  if (v.faixa && v.cabelo !== 5 && !v.acess) { poli([[hx - .4*k, hy - .22*k], [hx + .37*k, hy - .26*k], [hx + .38*k, hy - .15*k], [hx - .4*k, hy - .1*k]], v.faixa, 1); const w = bal * 2; for (const s of [0, 1]) poli([[hx - .36*k, hy - .2*k], [hx - .82*k + w, hy - .16*k + s * .22 + w], [hx - .86*k + w, hy - .02*k + s * .22 + w], [hx - .36*k, hy - .08*k]], v.faixa, 1 + s) }
}
function acessorio(v, hx, hy, r){
  const k = r / .38, P = '#1c1226'; if (v.acess === 1) { poli([[hx - .06*k, hy - .1*k], [hx + .4*k, hy - .12*k], [hx + .38*k, hy + .08*k], [hx + .24*k, hy + .08*k], [hx + .19*k, hy - .02*k], [hx + .12*k, hy + .08*k], [hx - .04*k, hy + .08*k]], '#20202c', 1); pt(hx + .02*k, hy - .06*k, 2, 1, '#9fc8ff'); pt(hx + .26*k, hy - .06*k, 2, 1, '#9fc8ff'); poli([[hx - .34*k, hy - .07*k], [hx, hy - .08*k], [hx, hy - .03*k], [hx - .34*k, hy - .02*k]], '#20202c', 1) }
  else if (v.acess === 2) { const n = ++ordem, c = v.corCabelo; parte(hx + .16*k, hy + .15*k, .07*k, hx - .1*k, hy + .22*k, .05*k, c, n); parte(hx + .18*k, hy + .15*k, .07*k, hx + .42*k, hy + .22*k, .05*k, c, n) }
  else if (v.acess === 3) { const n = ++ordem; parte(hx - .16*k, hy - .3*k, .27*k, hx + .16*k, hy - .3*k, .25*k, '#9aa2b4', n); poli([[hx - .44*k, hy - .26*k], [hx + .42*k, hy - .28*k], [hx + .42*k, hy - .15*k], [hx - .44*k, hy - .13*k]], '#c9912e', 1); for (const s of [-1, 1]) { const m = ++ordem; parte(hx + s * .38*k, hy - .38*k, .11*k, hx + s * .6*k, hy - .56*k, .08*k, '#f1e6c8', m); parte(hx + s * .6*k, hy - .56*k, .08*k, hx + s * .56*k, hy - .86*k, .02*k, '#f1e6c8', m) } }
  else if (v.acess === 4) { poli([[hx - .36*k, hy - .3*k], [hx - .42*k, hy - .74*k], [hx - .2*k, hy - .5*k], [hx, hy - .82*k], [hx + .2*k, hy - .5*k], [hx + .42*k, hy - .74*k], [hx + .36*k, hy - .3*k]], '#ffcf2e', 1); poli([[hx - .36*k, hy - .36*k], [hx + .36*k, hy - .36*k], [hx + .36*k, hy - .28*k], [hx - .36*k, hy - .28*k]], '#ffcf2e', 2); pt(hx - .04*k, hy - .5*k, 3, 3, '#ff3a5a'); pt(hx - .26*k, hy - .45*k, 2, 2, '#3ac8ff'); pt(hx + .2*k, hy - .45*k, 2, 2, '#3ac8ff') }
  else if (v.acess === 5) { oval(hx + .26*k, hy + .08*k, .12*k, .12*k, '#ff3040'); const n = ++ordem; for (const [a, b] of [[-.42,-.2],[-.5,0],[-.38,.16]]) oval(hx + a*k, hy + b*k, .17*k, .17*k, '#ff8a2a', n) }
}
// ---------- corpo inteiro ----------
function humano(f, v, p, t){
  const T = TRAJE[ROUPAS[v.roupa]], pel = v.tipo === 3, m = [.8, 1, 1.24, 1.42, 1.12, .82][v.corpo] * (v.mulher ? .9 : 1), alt = v.corpo === 3 ? 1.06 : 1, pe = v.pele, c1 = v.c1, c2 = v.c2, cal = T.calca != null ? c1 : pe, cam = T.camisa === 0 ? c1 : T.camisa === 1 ? c2 : pe, sap = T.sapato == null ? pe : T.sapato ? '#5a3a28' : c1, luva = v.luva, q = p.quadril, o = p.peito, F = pel ? .05 : 0;
  const cabR = .38 * (v.corpo === 5 ? 1.55 : pel ? 1.12 : 1) * (v.mulher ? .95 : 1), hx = p.cabeca[0], hy = p.cabeca[1] * alt - (v.corpo === 5 ? .2 : 0);
  if (T.capa) { const w = Math.sin(t * 6) * .12 - (f.vx || 0) * f.dir * .05; poli([[o[0] - .1, o[1] - .42], [o[0] - .75 + w, q[1] + .2], [o[0] - .95 + w * 1.6, q[1] + .95], [o[0] - .2 + w, q[1] + .8], [o[0] + .1, o[1]]], c2, 2) }
  const braco = (mao, ombro, atras) => { const a = [o[0] + ombro, o[1] - .28 * alt], j = dobra(a, mao, .6, .58, atras ? 1 : 1), n = ++ordem, man = T.manga; const cb = man ? cam : pe, ca = man === 2 ? cam : pe;
    parte(...a, .16 * m, ...j.meio, .125 * m, cb, n, F); if (m > .95 && man !== 2) { const e = [(a[0] + j.meio[0]) / 2, (a[1] + j.meio[1]) / 2]; oval(e[0], e[1] - .03, .165 * m, .15 * m, man ? cam : pe, n) } parte(...j.meio, .13 * m, ...j.fim, .09 * m, ca, ++ordem, F); parte(a[0], a[1], .2 * m, a[0], a[1] + .05, .18 * m, man || T.camisa === 0 && !pel ? cam : pe, ++ordem, F);
    const g = f.estado === 'soco' && f.q0 ? .2 : .17; parte(j.fim[0] - .02, j.fim[1], .13, j.fim[0] - .12 * Math.cos(Math.atan2(j.fim[1] - j.meio[1], j.fim[0] - j.meio[0])), j.fim[1] - .12 * Math.sin(Math.atan2(j.fim[1] - j.meio[1], j.fim[0] - j.meio[0])), .12, '#f0ece2', ++ordem); oval(j.fim[0] + .05, j.fim[1], g * (pel ? 1.2 : 1), g * (pel ? 1.15 : .95), luva, ++ordem) };
  const perna = (pe1, s) => { const a = [q[0] + s * .15, q[1]], j = dobra(a, pe1, .64, .64, -1), n = ++ordem; parte(...a, .23 * Math.min(1.25, m), ...j.meio, .165 * m, cal, n, F); parte(...j.meio, .17 * m, j.fim[0], j.fim[1] - .12, .12 * m, cal, n, F); if (T.calca != null && !T.sunga) parte(j.fim[0], j.fim[1] - .2, .15 * m, j.fim[0], j.fim[1] - .16, .15 * m, cal, n); const h = ++ordem, ang = pe1[1] < -.9 ? .22 : 0; parte(j.fim[0] - .06, j.fim[1] - .02, .12, j.fim[0] + .24 - ang * .5, j.fim[1] + .02 - ang, .09, sap, h); if (T.sapato) parte(j.fim[0], j.fim[1] - .22, .14 * m, j.fim[0], j.fim[1] - .06, .12, sap, h) };
  braco(p.tras, .2 * m, true); cabelo(v, hx, hy, cabR, t, true); perna(p.pe1, -1);
  // tronco
  const n = ++ordem, cx = (q[0] + o[0]) / 2, cy = (q[1] + o[1]) / 2; parte(q[0], q[1] - .02, .27 * Math.min(1.2, m), q[0], q[1] - .12, .26 * m, T.sunga ? c2 : cal, n, F); perna(p.pe2, 1);
  const b = ++ordem; parte(q[0] + .01, q[1] - .24, .24 * m, cx, cy, .26 * m, cam, b, F); if (v.corpo === 4) oval(cx + .14, cy + .18, .44, .4, cam, b); parte(o[0] - .12 * m, o[1] - .1, .27 * m, o[0] + .12 * m, o[1] - .12, .27 * m, cam, b, F);
  if (T.camisa !== 0 || pel) { const w = T.camisa === 1 ? cam : pel ? '#c8a8f4' : pe; oval(o[0] - .06 * m, o[1] - .06, .19 * m, .15 * m, w, ++ordem); oval(o[0] + .24 * m, o[1] - .06, .16 * m, .15 * m, w, ++ordem); if (T.camisa == null && v.corpo !== 4) for (let k = 0; k < 3; k++) for (const s of [0, 1]) oval(cx + .02 + s * .17 * m, cy - .02 + k * .13, .08 * m, .065, pel ? '#c8a8f4' : pe, ++ordem) } // peitoral e tanquinho
  if (T.gola) { poli([[o[0] - .08, o[1] - .42], [o[0] + .12, o[1] + .08], [o[0] + .34, o[1] - .4]], pe, 1); poli([[o[0] - .16, o[1] - .42], [o[0] + .1, o[1] + .16], [o[0] + .16, o[1] + .06], [o[0] - .04, o[1] - .42]], c1, 2); poli([[o[0] + .3, o[1] - .42], [o[0] - .02, o[1] + .28], [o[0] + .1, o[1] + .3], [o[0] + .42, o[1] - .38]], c1, 0) }
  if (T.gravata) { poli([[o[0] + .02, o[1] - .42], [o[0] + .17, o[1] + .1], [o[0] + .36, o[1] - .42]], '#f4f0ea', 1); poli([[o[0] + .13, o[1] - .36], [o[0] + .24, o[1] - .36], [o[0] + .26, o[1] + .02], [o[0] + .18, o[1] + .14], [o[0] + .11, o[1] + .02]], c2, 1) }
  if (T.capa) { poli([[o[0] - .02, o[1] - .16], [o[0] + .34, o[1] - .16], [o[0] + .28, o[1] + .08], [o[0] + .16, o[1] + .18], [o[0] + .04, o[1] + .08]], c2, 1); pt(o[0] + .13, o[1] - .1, 2, 4, '#ffffff') }
  const cin = T.sunga ? '#ffd12e' : T.camisa === 1 ? '#5a3a28' : c2; poli([[q[0] - .3 * m, q[1] - .28], [q[0] + .3 * m, q[1] - .3], [q[0] + .3 * m, q[1] - .15], [q[0] - .3 * m, q[1] - .13]], cin, 1); if (T.gola) for (const s of [0, 1]) poli([[q[0] + .08, q[1] - .2], [q[0] + .2, q[1] - .2], [q[0] + .22 + s * .12 + Math.sin(t * 5) * .04, q[1] + .3 - s * .08], [q[0] + .1 + s * .14, q[1] + .32 - s * .08]], cin, 1 + s); else pt(q[0] + .06, q[1] - .27, 4, 3, '#ffe27a');
  parte(o[0] + .06, o[1] - .34, .14 * m, hx - .04, hy + cabR * .7, .13 * m, pe, ++ordem);
  // cabeça
  const h = ++ordem; if (pel) { parte(hx, hy, cabR * 1.22, hx, hy + .06, cabR * 1.18, pe, h, .12); for (const s of [-1, 1]) { const c = ++ordem; parte(hx + s * .26, hy - .36, .13, hx + s * .56, hy - .56, .1, v.corCabelo, c); parte(hx + s * .56, hy - .56, .1, hx + s * .5, hy - .98, .02, v.corCabelo, c) } parte(hx + .06, hy + .02, cabR * .86, hx + .06, hy + .08, cabR * .82, '#c8a8f4', ++ordem) }
  else { parte(hx - .02, hy - .06, cabR * .97 * v.larg, hx + .05, hy + .14 * cabR / .38, cabR * .8 * v.larg, pe, h); oval(hx - .14, hy + .04, .07, .1, pe, ++ordem) }
  if (T.mascara && !pel) poli([[hx - .4, hy + .08], [hx + .42, hy + .06], [hx + .34, hy + .4], [hx - .2, hy + .42]], c1, 1);
  rosto(v, hx, hy, cabR, p.expr, t); if (T.mascara && !pel) poli([[hx - .36, hy + .1], [hx + .4, hy + .09], [hx + .32, hy + .38], [hx - .2, hy + .4]], c1, 1); if (pel) for (const s of [0, 1]) poli([[hx + .02 + s * .2, hy + .26], [hx + .1 + s * .2, hy + .26], [hx + .06 + s * .2, hy + .42]], u32([255,255,255]));
  cabelo(v, hx, hy, cabR, t, false); acessorio(v, hx, hy, cabR); braco(p.frente, -.16 * m, false);
}
function gosma(f, v, p, t){
  const g = v.pele, q = p.quadril, o = p.peito, [hx, hy] = p.cabeca, w = [.82, 1, 1.12, 1.28, 1.4, 1][v.corpo], T = TRAJE[ROUPAS[v.roupa]], m = Math.sin(t * 5) * .04, cab = v.corpo === 5 ? 1.4 : 1;
  if (T.capa) { const k = Math.sin(t * 6) * .12; poli([[o[0], o[1] - .5], [o[0] - 1.1 + k, q[1] + .5], [o[0] - 1.2 + k, q[1] + 1], [o[0], q[1] + .8]], v.c2, 2) }
  const bra = (mao, s) => { const a = [o[0] + s, o[1] + .05], n = ++ordem, j = dobra(a, mao, .62, .62, 1); parte(...a, .17, ...j.meio, .13, g, n); parte(...j.meio, .13, ...j.fim, .11, g, n); oval(j.fim[0] + .04, j.fim[1], .2, .19, v.luva, ++ordem) };
  bra(p.tras, .2); for (const [pe, s] of [[p.pe1, -1], [p.pe2, 1]]) { const n = ++ordem; parte(q[0] + s * .3, q[1] + .5, .24, pe[0] * .85, pe[1] - .05, .18, g, n); parte(pe[0] * .85 - .05, pe[1], .13, pe[0] * .85 + .2, pe[1] + .02, .1, g, n) }
  const n = ++ordem; for (const s of [-1, 0, 1]) parte(q[0] + s * .42 * w, q[1] + .1, .34, q[0] + s * .45 * w, q[1] + .62 + (s ? m : -m), .22, g, n); parte(q[0], q[1] + .12, .7 * w + m, o[0], o[1] + .05, .6 * w, g, n); parte(o[0], o[1], .6 * w, hx, hy + .02, .5 * cab, g, n);
  for (const [a, b, r] of [[-.36,.3,.09],[.4,.1,.07],[.02,.5,.1],[-.2,-.25,.06]]) oval(q[0] + a * w, q[1] + b, r, r, '#c2ff9a', ++ordem);
  if (T.cinto && v.roupa !== 1) { poli([[q[0] - .7 * w, q[1] - .02], [q[0] + .7 * w, q[1] - .05], [q[0] + .7 * w, q[1] + .1], [q[0] - .7 * w, q[1] + .12]], v.c2, 1); pt(q[0] + .02, q[1] - .02, 5, 4, '#ffe27a') } if (T.gravata) poli([[o[0] + .1, o[1] - .1], [o[0] + .24, o[1] - .1], [o[0] + .28, o[1] + .35], [o[0] + .18, o[1] + .48], [o[0] + .08, o[1] + .35]], v.c2, 1);
  if (v.cabelo === 5 && !v.acess) for (const s of [-1, 1]) { const c = ++ordem, x = hx + s * .34 + Math.sin(t * 6 + s) * .05; parte(hx + s * .2, hy - .42 * cab, .06, x, hy - .82 * cab, .045, g, c); oval(x, hy - .88 * cab, .11, .11, '#c2ff9a', c) }
  cabelo(v, hx, hy, .46 * cab, t, true); if (v.cabelo === 4) parte(hx, hy, .46 * cab, hx, hy + .1, .46 * cab, g, ++ordem); rosto(v, hx, hy, .46 * cab, p.expr, t); if (v.cabelo !== 5) cabelo({ ...v, faixa:null }, hx, hy, .46 * cab, t, false); acessorio(v, hx, hy, .46 * cab); bra(p.frente, .1);
}
const LUVAS = ['#2f9fff', '#ff9a1a'];
// Desenha o lutador: x e chão em pixels da tela, u = pixels por unidade
export function desenharLutador(g, f, i, x, chao, u, t, v){
  cor.fill(0); grupo.fill(0); ordem = 0; vira = f.dir; const p = pose(f, t, v), k = u / S; v.luva = v.sombra ? '#ff2a4a' : LUVAS[i]; v.vx = (f.vx || 0) * f.dir; (v.tipo === 2 ? gosma : humano)(f, v, p, t);
  const PURO = u32([255,255,255]);
  for (let y = 0; y < LY; y++) for (let a = 0; a < LX; a++) {
    const n = y * LX + a, c = cor[n]; if (!c) { saida[n] = a && cor[n-1] || a < LX-1 && cor[n+1] || y && cor[n-LX] || y < LY-1 && cor[n+LX] ? CONTORNO : 0; continue }
    const G = grupo[n]; let borda = false; if (G !== 255) { const e = a < LX-1 ? grupo[n+1] : 0, d = a ? grupo[n-1] : 0, s = y < LY-1 ? grupo[n+LX] : 0, h = y ? grupo[n-LX] : 0; borda = e && e !== 255 && e > G || d && d !== 255 && d > G || s && s !== 255 && s > G || h && h !== 255 && h > G }
    saida[n] = borda ? (255 << 24 | ((c >> 16 & 255) * .38 | 0) << 16 | ((c >> 8 & 255) * .3 | 0) << 8 | ((c & 255) * .4 | 0)) >>> 0 : f.pisca ? PURO : c;
  }
  ctx.putImageData(img, 0, 0); g.save(); g.translate(x, chao); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, .03 * u, u * Math.max(.4, .85 - f.y * .12), u * .14, 0, 0, 6.2832); g.fill();
  if (v.sombra) { g.globalAlpha = .28; g.fillStyle = '#7a1fd1'; for (let q = 0; q < 5; q++) { g.beginPath(); g.arc(Math.sin(t * 3 + q * 2) * .6 * u, -(.6 + (t * .9 + q * .5) % 2.6) * u, .36 * u, 0, 7); g.fill() } g.globalAlpha = 1 }
  if (f.livreDe > 0 && f.estado !== 'dor' && f.estado !== 'queda' && Math.floor(t * 20) % 2) g.globalAlpha = .55;
  g.translate(0, -(f.y + p.sobe) * u); if (p.gira) { g.translate(0, -.35 * u * Math.abs(Math.sin(p.gira))); g.rotate(p.gira * f.dir) } g.imageSmoothingEnabled = false; g.drawImage(tela, -CX * k, -CHAO * k, LX * k, LY * k); g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.restore();
  return p;
}
