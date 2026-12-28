// Transforma cada careta fotografada em pixel art: recorta o rosto, reforça os traços e reduz a uma paleta própria do jogador.
export const LADO = 48;
export const CARAS = [null, null]; // por jogador: { normal, grito, dor, vence, sombra:{…}, pele } — só na memória
const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const SOBR = [[70,63,105,66,107],[336,296,334,293,300]], OLHOS = [[33,160,158,133],[362,385,387,263]], LABIO = [61,37,0,267,291,405,17,181], DENTRO = [78,81,13,311,308,402,14,178];
const tela = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// l = 478 pontos do rosto em pixels do vídeo; ref guarda a proporção da primeira careta (boca aberta não pode encolher o rosto)
export function recortar(video, l, ref){
  const G = 4, c = tela(LADO * G), g = c.getContext('2d'), a = l[33], b = l[263], d = dist(a, b), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  ref.prop ??= dist(l[10], l[152]) / d; const e = LADO * .78 / (d * ref.prop);
  g.imageSmoothingQuality = 'high'; g.setTransform(G, 0, 0, G, 0, 0); g.translate(LADO / 2, LADO * .42); g.scale(-e, e); g.rotate(-Math.atan2(b.y - a.y, b.x - a.x)); g.translate(-mx, -my);
  g.drawImage(video, 0, 0);
  const linha = (ks, fecha) => { g.beginPath(); ks.forEach(k => g.lineTo(l[k].x, l[k].y)); if (fecha) g.closePath() }; g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = 'rgba(25,12,20,.42)'; g.lineWidth = 1.9 / e; SOBR.forEach(s => { linha(s); g.stroke() }); // sobrancelhas, olhos e boca mais marcados
  g.strokeStyle = 'rgba(20,10,20,.6)'; g.lineWidth = 1.1 / e; OLHOS.forEach(s => { linha(s); g.stroke() });
  g.strokeStyle = 'rgba(120,20,30,.4)'; g.lineWidth = 1 / e; linha(LABIO, true); g.stroke(); if (dist(l[13], l[14]) > d * .12) { g.fillStyle = 'rgba(40,5,15,.35)'; linha(DENTRO, true); g.fill() }
  g.globalCompositeOperation = 'destination-in'; g.beginPath(); for (const k of OVAL) { const y = l[k].y - my, q = l[k].y < my ? 1.16 : 1.04; g.lineTo(mx + (l[k].x - mx) * 1.05, my + y * q) } g.closePath(); g.fillStyle = '#000'; g.fill();
  const p = tela(LADO), h = p.getContext('2d', { willReadFrequently:true }); h.imageSmoothingQuality = 'high'; h.drawImage(c, 0, 0, LADO, LADO);
  return h.getImageData(0, 0, LADO, LADO);
}
const luz = (r, g, b) => r * .3 + g * .59 + b * .11;
function paletaDe(imgs, n){
  const px = []; for (const im of imgs) for (let i = 0; i < im.data.length; i += 4) if (im.data[i+3] > 128) px.push([im.data[i], im.data[i+1], im.data[i+2]]);
  px.sort((a, b) => luz(...a) - luz(...b)); if (!px.length) return null;
  const v = q => luz(...px[Math.min(px.length - 1, px.length * q | 0)]), pre = v(.03), bra = v(.97), k = Math.min(2.2, 205 / Math.max(40, bra - pre));
  const ajusta = c => { const L = luz(...c), N = (L - pre) * k + 26; return c.map(x => Math.max(0, Math.min(255, N + (x - L) * k * 1.2))) }; // equilibra a luz da sala e aviva a cor
  const aj = px.map(ajusta); let cs = Array.from({ length:n }, (_, i) => aj[Math.floor((i + .5) / n * aj.length)].slice());
  const perto = c => { let m = 0, d = 1e9; cs.forEach((q, i) => { const e = (q[0]-c[0])**2 * .3 + (q[1]-c[1])**2 * .59 + (q[2]-c[2])**2 * .3; if (e < d) { d = e; m = i } }); return m };
  for (let r = 0; r < 8; r++) { const s = cs.map(() => [0,0,0,0]); for (const c of aj) { const q = s[perto(c)]; q[0] += c[0]; q[1] += c[1]; q[2] += c[2]; q[3]++ } cs = s.map((q, i) => q[3] ? [q[0]/q[3], q[1]/q[3], q[2]/q[3]] : cs[i]) }
  return { cor: c => cs[perto(ajusta(c))], ajusta };
}
function pintar(im, pal){
  const c = tela(LADO), g = c.getContext('2d'), o = g.createImageData(LADO, LADO), d = im.data, cheio = (x, y) => x >= 0 && y >= 0 && x < LADO && y < LADO && d[(y * LADO + x) * 4 + 3] > 128;
  for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { if (!cheio(x, y)) continue; const i = (y * LADO + x) * 4, q = pal.cor([d[i], d[i+1], d[i+2]]), borda = !cheio(x-1, y) || !cheio(x+1, y) || !cheio(x, y-1) || !cheio(x, y+1) ? .5 : 1; for (let k = 0; k < 3; k++) o.data[i+k] = q[k] * borda; o.data[i+3] = 255 }
  g.putImageData(o, 0, 0); return c;
}
export const previa = im => { const p = paletaDe([im], 14); return p && pintar(im, p) };
export function montar(brutos){ // { pose: ImageData } → caras com a mesma paleta
  const pal = paletaDe(Object.values(brutos), 16); if (!pal) return null; const r = { sombra:{} };
  for (const k in brutos) { r[k] = pintar(brutos[k], pal); const s = tela(LADO), g = s.getContext('2d'); g.drawImage(r[k], 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(48,8,96,.62)'; g.fillRect(0, 0, LADO, LADO); r.sombra[k] = s }
  const d = Object.values(brutos)[0].data, s = [0,0,0,0]; // tom de pele: das bochechas
  for (const x0 of [13, 32]) for (let y = 25; y < 31; y++) for (let x = x0; x < x0 + 4; x++) { const i = (y * LADO + x) * 4; if (d[i+3] > 128) { s[0] += d[i]; s[1] += d[i+1]; s[2] += d[i+2]; s[3]++ } }
  if (s[3]) r.pele = `rgb(${pal.ajusta([s[0]/s[3], s[1]/s[3], s[2]/s[3]]).map(Math.round).join()})`;
  return r;
}
export function cara(i, pose, sombra){ const c = CARAS[i]; if (!c) return null; const q = sombra ? c.sombra : c; return q[pose] ?? q.normal }

// O que o personagem herda da pessoa: tom de pele, cor do cabelo, largura do rosto, sobrancelha e barba
export const TRACOS = [null, null];
export function analisar(video, l, clareia = 1.22){
  const c = tela(96), g = c.getContext('2d', { willReadFrequently:true }), h = dist(l[10], l[152]), x0 = l[1].x - h, y0 = l[1].y - h * 1.1, e = 96 / (2 * h); g.drawImage(video, x0, y0, 2*h, 2*h, 0, 0, 96, 96); const im = g.getImageData(0, 0, 96, 96).data;
  const cor = (pts, r = 2) => { const v = []; for (const p of pts) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const a = Math.round((p.x - x0) * e) + x, b = Math.round((p.y - y0) * e) + y; if (a >= 0 && b >= 0 && a < 96 && b < 96) { const i = (b * 96 + a) * 4; v.push([im[i], im[i+1], im[i+2]]) } } v.sort((a, b) => luz(...a) - luz(...b)); return v.length ? v[v.length >> 1] : [120, 90, 70] };
  const pele = cor([l[50], l[280], l[151]]), Lp = luz(...pele), cima = q => ({ x:l[10].x + (l[10].x - l[152].x) * q, y:l[10].y + (l[10].y - l[152].y) * q }), cab = cor([cima(.09), cima(.14)], 3), sob = cor([l[105], l[334], l[66], l[296]], 1), queixo = cor([l[199], l[200], l[208], l[428]], 1);
  // a luz da sala engana: a claridade vai para uma faixa de personagem e a cor é avivada
  const alvo = Math.max(95, Math.min(205, Lp * clareia)), hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''), p = pele.map(x => alvo + (x - Lp) * (alvo / Math.max(40, Lp)) * 1.3);
  if (p[0] < p[2] + 25) { p[0] = Math.min(250, alvo * 1.18); p[1] = alvo * .95; p[2] = alvo * .72 } // foto azulada ou cinza
  const escuro = luz(...cab) < Lp * .82 ? cab : sob, Lc = luz(...escuro), k = Math.max(1, 46 / Math.max(8, Lc)); // sem contraste acima da testa: usa a cor da sobrancelha
  return { pele:hex(p), cabelo:hex(escuro.map(x => Lc * k + (x - Lc) * k * 1.4)), larg:Math.max(.9, Math.min(1.13, dist(l[234], l[454]) / h / .78)), sobr:Math.max(.8, Math.min(1.5, .7 + (1 - luz(...sob) / Lp) * 1.5)), barba:Math.max(0, Math.min(1, ((1 - luz(...queixo) / Lp) - .16) * 2.6)) };
}
