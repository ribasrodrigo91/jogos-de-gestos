// Motor 3D do tiroteio (WebGL): laboratório e posto avançado de ficção científica, com poucos polígonos, texturas pequenas e pixels grandes, como em 1998.
import { cara, CARAS } from './caretas.js';
import { AVATARES } from './avatar.js';
import { MAPAS as REGRAS, LADO, ARMAS, olho, altura } from './tiro.js';
const VS = `attribute vec3 p,n;attribute vec2 uv;uniform mat4 vp,m;uniform vec3 esc;uniform float rep;varying vec2 t;varying float luz,dist;varying float alt;
void main(){vec4 w=m*vec4(p,1.);gl_Position=vp*w;dist=gl_Position.w;alt=w.y;vec3 N=normalize(mat3(m)*(n/max(esc*esc,vec3(1e-4))));luz=.62+.38*max(0.,dot(N,normalize(vec3(.35,.8,-.45))))+.1*N.x;
vec2 e=abs(n.x)>.5?esc.zy:abs(n.y)>.5?esc.xz:esc.xy;t=rep>0.?uv*e*rep:uv;}`;
const FS = `precision mediump float;uniform sampler2D s;uniform vec4 cor;uniform vec3 nevoa;uniform float brilho,longe;varying vec2 t;varying float luz,dist,alt;
void main(){vec4 c=texture2D(s,t);if(c.a<.4)discard;vec3 k=c.rgb*cor.rgb*mix(luz*(.72+.28*clamp(alt*.9,0.,1.)),1.,brilho);float f=clamp((dist-7.)/longe,0.,1.);gl_FragColor=vec4(mix(k,nevoa,f*(1.-brilho*.7)),cor.a);}`;
// ---------- matrizes (colunas primeiro) ----------
const I = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const mul = (a, b) => { const r = new Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) r[c*4+l] = a[l]*b[c*4] + a[4+l]*b[c*4+1] + a[8+l]*b[c*4+2] + a[12+l]*b[c*4+3]; return r };
const mv = (M, x, y, z) => mul(M, [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]), ry = (M, a) => { const c = Math.cos(a), s = Math.sin(a); return mul(M, [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]) }, rx = (M, a) => { const c = Math.cos(a), s = Math.sin(a); return mul(M, [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]) }, rz = (M, a) => { const c = Math.cos(a), s = Math.sin(a); return mul(M, [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]) }, sc = (M, x, y, z) => mul(M, [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]);
const persp = (fy, asp, n, f) => { const t = 1 / Math.tan(fy / 2); return [t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0] };
// câmera em (x,y,z) olhando para yaw/pitch: +z do mundo quando yaw=0
const camera = (x, y, z, yaw, pit, rol = 0) => mv(ry(rx(rz(I, rol), -pit), Math.PI - yaw), -x, -y, -z);
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i, i+2), 16) / 255);

let gl, tela, L = {}, malhas = {}, tex = {}, VP = I, nev = [0,0,0], longe = 30;
const sorte = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s) };
function malha(v){ const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { b, n:v.length / 8 } }
const face = (a, b, c, d, n) => [[a,0,1],[b,1,1],[c,1,0],[a,0,1],[c,1,0],[d,0,0]].flatMap(([p, u, v]) => [...p, ...n, u, v]);
function criarMalhas(){
  const h = .5; malhas.cubo = malha([...face([-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h],[0,0,1]), ...face([h,-h,-h],[-h,-h,-h],[-h,h,-h],[h,h,-h],[0,0,-1]), ...face([h,-h,h],[h,-h,-h],[h,h,-h],[h,h,h],[1,0,0]), ...face([-h,-h,-h],[-h,-h,h],[-h,h,h],[-h,h,-h],[-1,0,0]), ...face([-h,h,h],[h,h,h],[h,h,-h],[-h,h,-h],[0,1,0]), ...face([-h,-h,-h],[h,-h,-h],[h,-h,h],[-h,-h,h],[0,-1,0])]);
  malhas.placa = malha(face([-h,-h,0],[h,-h,0],[h,h,0],[-h,h,0],[0,0,1]));
  const cil = [], bola = [], N = 10, P = (a, y, r = .5) => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let k = 0; k < N; k++) { const a = k / N * 6.2832, b = (k + 1) / N * 6.2832, m = (a + b) / 2; for (const [p, u, v] of [[P(a,-h),k,1],[P(b,-h),k+1,1],[P(b,h),k+1,0],[P(a,-h),k,1],[P(b,h),k+1,0],[P(a,h),k,0]]) cil.push(...p, Math.sin(m), 0, Math.cos(m), u / N * 2, v); for (const p of [P(a,h), P(b,h), [0,h,0]]) cil.push(...p, 0, 1, 0, .1, .1) }
  for (let k = 0; k < 8; k++) for (let j = 0; j < 5; j++) { const q = (a, e) => { const n = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; return [...n.map(x => x * .5), ...n, .5, .5] }, a = k / 8 * 6.2832, b = (k + 1) / 8 * 6.2832, e = (j / 5 - .5) * 3.1416, f = ((j + 1) / 5 - .5) * 3.1416; for (const v of [q(a,e), q(b,e), q(b,f), q(a,e), q(b,f), q(a,f)]) bola.push(...v) }
  malhas.cil = malha(cil); malhas.bola = malha(bola);
}
function textura(nome, fonte){
  const t = tex[nome]?.t ?? gl.createTexture(), pot = (fonte.width & fonte.width - 1) === 0 && (fonte.height & fonte.height - 1) === 0; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.NEAREST_MIPMAP_LINEAR : gl.NEAREST); for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (pot) gl.generateMipmap(gl.TEXTURE_2D); tex[nome] = { t, fonte };
}
function pintar(nome, n, f, w = n){ const c = document.createElement('canvas'); c.width = w; c.height = n; const g = c.getContext('2d'); f(g, (cor, x, y, w = 1, h = 1) => { g.fillStyle = cor; g.fillRect(x, y, w, h) }); textura(nome, c) }
const sujo = (p, n, w, h, cores, s) => { for (let k = 0; k < n; k++) p(cores[k % cores.length], sorte(k + s) * w | 0, sorte(k * 3 + s + 50) * h | 0, 1 + (sorte(k + 9) * 3 | 0), 1 + (sorte(k + 19) * 2 | 0)) };
function criarTexturas(){
  pintar('liso', 4, (g, p) => p('#fff', 0, 0, 4, 4));
  pintar('piso', 64, (g, p) => { p('#7d8794', 0, 0, 64, 64); sujo(p, 380, 64, 64, ['#76808d','#858f9c','#798390'], 1); for (const x of [0, 32]) for (const y of [0, 32]) { p('#4c5562', x, y, 32, 1); p('#4c5562', x, y, 1, 32); p('#a4aebb', x + 1, y + 1, 30, 1); p('#a4aebb', x + 1, y + 1, 1, 30); for (const a of [3, 28]) for (const b of [3, 28]) p('#525b68', x + a, y + b, 2, 2) } for (let k = 0; k < 6; k++) p('#5b6471', 36 + k * 4, 38, 2, 20) });
  pintar('solo', 64, (g, p) => { p('#54406e', 0, 0, 64, 64); sujo(p, 620, 64, 64, ['#4a3763','#5f4a7c','#6a5488','#443159'], 2); for (let k = 0; k < 12; k++) { const x = sorte(k + 3) * 60 | 0, y = sorte(k + 33) * 60 | 0; p('#35264a', x, y, 4, 2); p('#7f68a0', x, y - 1, 3, 1) } for (let k = 0; k < 5; k++) p('#48e0c0', sorte(k + 71) * 62 | 0, sorte(k + 91) * 62 | 0, 1, 1) });
  pintar('painel', 64, (g, p) => { p('#a9b3bf', 0, 0, 64, 64); sujo(p, 160, 64, 64, ['#a2acb8','#b1bbc6'], 5); for (const x of [0, 32]) { p('#5a6472', x, 0, 2, 64); p('#cfd8e1', x + 2, 0, 1, 64) } p('#5a6472', 0, 0, 64, 2); p('#cfd8e1', 0, 2, 64, 1); p('#6b7583', 0, 22, 64, 1); p('#2a3140', 0, 42, 64, 7); for (let k = 0; k < 8; k++) p(k % 2 ? '#1c2230' : '#f0a81e', k * 8, 43, 8, 5); p('#2a3140', 8, 28, 18, 10); p('#46e0ff', 10, 30, 9, 2); p('#2f9fc0', 10, 34, 13, 1); p('#6fe87a', 22, 30, 2, 2); for (let k = 0; k < 4; k++) p('#5a6472', 40, 28 + k * 3, 16, 1); p('#8993a0', 0, 52, 64, 12); p('#6b7583', 0, 52, 64, 1) });
  pintar('rocha', 64, (g, p) => { p('#4d3d66', 0, 0, 64, 64); for (let k = 0; k < 40; k++) { const x = sorte(k) * 60 | 0, y = sorte(k + 60) * 60 | 0, w = 6 + (sorte(k + 7) * 12 | 0), h = 4 + (sorte(k + 17) * 7 | 0); p(['#58476f','#443459','#63517c'][k % 3], x, y, w, h); p('#776493', x, y, w, 1); p('#33264a', x, y + h, w, 1) } let x = 30; for (let y = 0; y < 64; y++) { x += Math.round(sorte(y + 5) * 2.4 - 1.2); p('#1f8f80', x - 1, y, 4, 1); p('#5cffd8', x, y, 2, 1) } });
  pintar('caixa', 32, (g, p) => { p('#6d7889', 0, 0, 32, 32); sujo(p, 50, 32, 32, ['#667182','#758091'], 7); for (const [a, b, w, h] of [[0,0,32,3],[0,29,32,3],[0,0,3,32],[29,0,3,32]]) { p('#3b4454', a, b, w, h) } p('#a2adbd', 3, 3, 26, 1); p('#a2adbd', 3, 3, 1, 26); p('#465061', 8, 8, 16, 16); p('#1c2432', 9, 9, 14, 14); p('#ffffff', 11, 15, 10, 2); p('#cfefff', 15, 11, 2, 10); for (const a of [0, 26]) for (const b of [0, 26]) { p('#c8901c', a, b, 6, 6); p('#f0c040', a + 1, b + 1, 4, 4); p('#3b2c10', a + 2, b + 2, 2, 2) } });
  pintar('reator', 32, (g, p) => { p('#c3cad4', 0, 0, 32, 32); for (let k = 0; k < 4; k++) { p('#8a94a2', k * 8, 0, 2, 32); p('#e8edf3', k * 8 + 2, 0, 1, 32); p('#737d8b', k * 8 + 4, 4, 2, 6); p('#737d8b', k * 8 + 4, 22, 2, 6) } p('#4c5563', 0, 0, 32, 3); p('#4c5563', 0, 29, 32, 3); p('#1b2230', 0, 13, 32, 6); for (let k = 0; k < 8; k++) p('#ffffff', k * 4 + 1, 15, 2, 2) });
  pintar('concreto', 32, (g, p) => { p('#87919f', 0, 0, 32, 32); sujo(p, 110, 32, 32, ['#7f8997','#909aa8'], 6); p('#c3ccd7', 0, 0, 32, 1); p('#4a5361', 0, 31, 32, 1); p('#2a3140', 0, 2, 32, 6); for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#1c2230' : '#f0a81e'; g.fillRect(k * 8, 3, 8, 4) } p('#5a6472', 15, 9, 1, 22) });
  pintar('barril', 32, (g, p) => { p('#ffffff', 0, 0, 32, 32); for (const y of [0, 26]) { p('#59636f', 0, y, 32, 6); p('#8f99a5', 0, y, 32, 1); p('#39424e', 0, y + 5, 32, 1) } for (let k = 0; k < 14; k++) p(k % 2 ? '#e4ffe8' : '#c8d8cc', sorte(k + 2) * 30 | 0, 8 + sorte(k + 22) * 15 | 0, 2, 2); p('#d0dcd4', 4, 6, 2, 20); p('#d0dcd4', 20, 6, 2, 20) });
  pintar('farda', 32, (g, p) => { p('#ffffff', 0, 0, 32, 32); for (const y of [0, 11, 22]) { p('#8d8d95', 0, y, 32, 1); p('#d8d8de', 0, y + 5, 32, 2) } p('#a5a5ad', 15, 0, 2, 32); sujo(p, 26, 32, 32, ['#e4e4ea','#cfcfd6'], 11) });
  pintar('colete', 32, (g, p) => { p('#f0f0f0', 0, 0, 32, 32); p('#ffffff', 2, 1, 28, 2); p('#a8a8a8', 0, 20, 32, 1); p('#c8c8c8', 0, 21, 32, 11); for (const x of [3, 21]) { p('#8c8c8c', x, 6, 8, 9); p('#dcdcdc', x + 1, 7, 6, 7) } p('#3a3f4c', 12, 5, 8, 12); p('#6a6a6a', 15, 21, 2, 11); for (const x of [4, 24]) p('#777777', x, 24, 4, 4) });
  pintar('metal', 16, (g, p) => { p('#cfcfd6', 0, 0, 16, 16); p('#f4f4fa', 0, 0, 16, 2); p('#8d8d96', 0, 13, 16, 3); sujo(p, 14, 16, 16, ['#bcbcc4','#dadae2'], 4) });
  pintar('marca', 32, (g, p) => { const im = g.createImageData(32, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const dx = x - 15.5, dy = y - 15.5, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy) * (1 + .22 * Math.sin(a * 5 + 1) + .14 * Math.sin(a * 9)), i = (y * 32 + x) * 4, v = d < 4 ? 255 : d < 7.5 ? 215 : d < 9.5 ? 130 : 40; im.data.set([v, v, v, d < 12 && (d < 10.5 || (x + y) % 2) ? 255 : 0], i) } g.putImageData(im, 0, 0) }); // queimadura: miolo aceso, borda escura
  pintar('sombra', 32, g => { g.fillStyle = '#000'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill() });
  pintar('fogo', 32, g => { for (const [c, r] of [['#fff', 1]]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * .3927, q = (k % 2 ? 5 : 11 + sorte(k) * 5) * r; g.lineTo(16 + Math.cos(a) * q, 16 + Math.sin(a) * q) } g.fill() } });
  pintar('kit', 32, (g, p) => { p('#2c3646', 0, 0, 32, 32); p('#55647a', 0, 0, 32, 2); p('#18202c', 0, 29, 32, 3); p('#5cff9a', 13, 6, 6, 20); p('#5cff9a', 6, 13, 20, 6); p('#e0ffec', 14, 8, 2, 16) });
  pintar('robo', 32, (g, p) => { p('#aeb6c4', 0, 0, 32, 32); p('#d5dbe6', 0, 0, 32, 3); p('#39404f', 4, 9, 24, 9); p('#ff2a3a', 7, 11, 6, 5); p('#ff2a3a', 19, 11, 6, 5); p('#ffd0d0', 8, 12, 2, 2); p('#ffd0d0', 20, 12, 2, 2); for (let k = 0; k < 6; k++) p('#39404f', 7 + k * 3, 22, 2, 5) });
  // quintal com piscina
  const azulejos = (nome, n, passo, junta, cores, s) => pintar(nome, n, (g, p) => { p(junta, 0, 0, n, n); for (let x = 0; x < n; x += passo) for (let y = 0; y < n; y += passo) { p(cores[sorte(x * 3 + y * 7 + s) * cores.length | 0], x + 1, y + 1, passo - 1, passo - 1); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 1, y + 1, passo - 1, 1) } });
  azulejos('deque', 64, 16, '#a8977c', ['#e6d8bd','#dfcfb1','#eadfc8','#d9c9aa'], 1); azulejos('azulejo', 32, 8, '#d3f1f7', ['#4fb3d6','#3f9fc8','#62c0de','#3a93bd'], 2);
  pintar('muro', 64, (g, p) => { p('#ead9b4', 0, 0, 64, 64); sujo(p, 200, 64, 64, ['#e3d0a8','#f1e3c4','#dcc79c'], 3); p('#c9b388', 0, 0, 64, 2); for (let x = 0; x < 64; x += 8) for (const y of [36, 44]) { p('#f4efe0', x, y, 8, 8); p((x + y) / 4 % 4 ? '#2f86b5' : '#4fb3d6', x + 1, y + 1, 7, 7) } p('#b39c70', 0, 34, 64, 2); p('#b39c70', 0, 52, 64, 2); p('#cdb78d', 0, 54, 64, 10) });
  pintar('madeira', 32, (g, p) => { p('#b07a42', 0, 0, 32, 32); sujo(p, 70, 32, 32, ['#a56f39','#bb8550'], 8); for (const y of [0, 8, 16, 24]) { p('#6f4722', 0, y, 32, 1); p('#c99558', 0, y + 1, 32, 1) } for (let k = 0; k < 32; k++) p('#8a5a2c', k, k, 3, 3); for (const [a, b, w, h] of [[0,0,32,4],[0,28,32,4],[0,0,4,32],[28,0,4,32]]) p('#8a5a2c', a, b, w, h); for (const a of [1, 29]) for (const b of [1, 29]) p('#e8d9b0', a, b, 2, 2) });
  pintar('listra', 32, (g, p) => { for (let k = 0; k < 4; k++) { p('#fff4e0', k * 8, 0, 4, 32); p('#e2574c', k * 8 + 4, 0, 4, 32) } });
  pintar('agua', 64, (g, p) => { p('#2fa8d8', 0, 0, 64, 64); for (let k = 0; k < 26; k++) { const x = sorte(k) * 64, y = sorte(k + 40) * 64; g.strokeStyle = k % 3 ? '#6fd0ee' : '#c9f4ff'; for (const [a, b] of [[0,0],[-64,0],[0,-64],[-64,-64]]) { g.beginPath(); g.ellipse(x + a + 32, y + b + 32, 5 + sorte(k + 9) * 6, 3 + sorte(k + 19) * 4, sorte(k) * 3, 0, 4.6); g.stroke() } } });
  pintar('folha', 32, (g, p) => { for (let y = 0; y < 32; y++) { const w = Math.sin((y + 2) / 34 * 3.14) * 13; for (let x = -w | 0; x <= w; x++) if ((y + Math.abs(x)) % 5 < 4 || Math.abs(x) < 2) p(Math.abs(x) < 1 ? '#a8d45a' : (y + Math.abs(x)) % 5 ? '#3f9a46' : '#2c7a3a', 16 + x, y) } });
  pintar('ceuDia', 64, (g, p) => { const G = g.createLinearGradient(0, 0, 0, 64); ['#2f7fd0','#5aa9e6','#a4d8f5','#fdf0d0'].forEach((k, i) => G.addColorStop(i / 3 * .92, k)); g.fillStyle = G; g.fillRect(0, 0, 256, 64); for (let k = 0; k < 11; k++) { const x = sorte(k + 4) * 230, y = 10 + sorte(k + 14) * 26; for (let j = 0; j < 5; j++) { const a = x + j * 5, h = 2 + Math.round(Math.sin((j + .8) / 5.6 * 3.14) * 4); p('#ffffff', a, y - h, 6, h); p('#d8ebf7', a, y, 6, 1) } } for (let x = 0; x < 256; x += 5) { const h = 5 + Math.abs(Math.sin(x / 23)) * 7 + sorte(x) * 3; p('#5f9f78', x, 64 - h, 5, h); p('#7fbb8c', x, 64 - h, 5, 1) } }, 256);
  for (const [n, c, lab] of [['ceuLab', ['#0a1420','#16283a','#24425a','#3a6478'], true], ['ceuFora', ['#120a34','#3b1a66','#8a3a86','#f08a6a'], false]]) pintar(n, 64, (g, p) => {
    const G = g.createLinearGradient(0, 0, 0, 64); c.forEach((k, i) => G.addColorStop(i / 3 * .9, k)); g.fillStyle = G; g.fillRect(0, 0, 256, 64);
    if (lab) { for (let x = 0; x < 256; x += 16) { p('#0c1824', x, 0, 3, 64); p('#33566e', x + 3, 0, 1, 64); const h = 14 + sorte(x) * 18; p('#13222f', x + 4, 64 - h, 12, h); for (let k = 0; k < 9; k++) if (sorte(x + k * 7) > .45) p(sorte(x + k) > .75 ? '#ffb84a' : '#6fe4ff', x + 6 + (k % 3) * 3, 67 - h + (k / 3 | 0) * 5, 2, 2) } for (let y = 8; y < 40; y += 12) { p('#0c1824', 0, y, 256, 2); p('#3d6680', 0, y + 2, 256, 1) } for (let x = 8; x < 256; x += 32) { p('#dffaff', x, 4, 14, 2); p('#7fd8f0', x, 6, 14, 1) } }
    else { for (let k = 0; k < 110; k++) p(k % 3 ? '#b7a0e0' : '#fff', sorte(k) * 256 | 0, sorte(k + 200) * 40 | 0); for (const [x, y, a, b, d] of [[60, 20, 12, '#ffcf9a', '#d88a6a'], [186, 12, 5, '#9af0e0', '#4fa8a8']]) { g.fillStyle = d; g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(x - a * .18, y - a * .18, a * .8, 0, 7); g.fill() } p('#ffe6c8', 40, 21, 40, 1); p('#c98a78', 42, 22, 36, 1); for (let x = 0; x < 256; x += 7) { const h = 6 + sorte(x + 2) * 9 + Math.abs(Math.sin(x / 19)) * 12; p('#2a1748', x, 64 - h, 7, h); p('#4d2c70', x, 64 - h, 7, 1) } for (let k = 0; k < 9; k++) { const x = 12 + k * 28 + sorte(k) * 8 | 0; p('#2fd8c0', x, 50, 2, 14); p('#a0fff0', x, 48, 1, 14) } }
  }, 256);
}
export function criar3D(){
  tela = document.createElement('canvas'); gl = tela.getContext('webgl', { antialias:false, preserveDrawingBuffer:true, alpha:false }); if (!gl) throw new Error('this device does not support 3D (WebGL).');
  const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o) } gl.linkProgram(P); gl.useProgram(P);
  for (const u of ['vp','m','esc','rep','s','cor','nevoa','brilho','longe']) L[u] = gl.getUniformLocation(P, u); for (const a of ['p','n','uv']) { L['a' + a] = gl.getAttribLocation(P, a); gl.enableVertexAttribArray(L['a' + a]) }
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); criarMalhas(); criarTexturas(); return tela;
}
let ligada = null;
function des(ma, M, t, cor = '#ffffff', { rep = 0, brilho = 0, a = 1 } = {}){
  const o = malhas[ma]; if (ligada !== o) { ligada = o; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(L.ap, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(L.an, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(L.auv, 2, gl.FLOAT, false, 32, 24) }
  gl.bindTexture(gl.TEXTURE_2D, tex[t].t); gl.uniformMatrix4fv(L.m, false, M); gl.uniform3f(L.esc, Math.hypot(M[0], M[1], M[2]), Math.hypot(M[4], M[5], M[6]), Math.hypot(M[8], M[9], M[10])); gl.uniform1f(L.rep, rep); gl.uniform4f(L.cor, ...rgb(cor), a); gl.uniform1f(L.brilho, brilho); gl.drawArrays(gl.TRIANGLES, 0, o.n);
}
const cubo = (M, x, y, z, w, h, d, t = 'liso', cor = '#ffffff', o) => des('cubo', sc(mv(M, x, y, z), w, h, d), t, cor, o);
const MAPAS = [
  { nome:'Reactor lab', piso:'piso', parede:'painel', ceu:'ceuLab', nevoa:'#1d3647', longe:48, reator:'#dfe6ee', luz:'#4ae4ff', tanque:'#5cf07a', clara:'#eef4fa' },
  { nome:'Alien outpost', piso:'solo', parede:'rocha', ceu:'ceuFora', nevoa:'#7a3a72', longe:46, reator:'#a58cc8', luz:'#5cffd8', tanque:'#ff6ad0', clara:'#e8dcff' },
  { nome:'Pool party', parede:'muro', ceu:'ceuDia', nevoa:'#cfe6ee', longe:90, luz:'#ffd23e', clara:'#ffffff', quintal:true },
];
export const nomeMapa = i => MAPAS[i].nome;
function cenario(mapa, m, t, manchas){
  const T = MAPAS[mapa], c = T.clara; nev = rgb(T.nevoa); gl.uniform3f(L.nevoa, ...nev); gl.uniform1f(L.longe, 1e6);
  des('cil', sc(mv(I, 0, 9, 0), 120, 46, 120), T.ceu, '#ffffff', { brilho:1 }); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(L.longe, T.longe);
  const R = REGRAS[mapa]; if (T.quintal) fundoPiscina(R.piscina); else cubo(I, 0, -.5, 0, LADO * 2 + 1, 1, LADO * 2 + 1, T.piso, c, { rep:.33 });
  for (const [x, z, w, d] of [[0, LADO + .5, LADO*2 + 2, 1], [0, -LADO - .5, LADO*2 + 2, 1], [LADO + .5, 0, 1, LADO*2 + 2], [-LADO - .5, 0, 1, LADO*2 + 2]]) { cubo(I, x, 1.9, z, w, 3.8, d, T.parede, c, { rep:.34 }); cubo(I, x, 3.9, z, w + .2, .24, d + .2, ...(T.quintal ? ['liso', '#c4693f'] : ['concreto', c, { rep:.25 }])) }
  const pulsa = .5 + .5 * Math.sin(t * 3), aceso = { brilho:1 };
  if (T.quintal) enfeites(t); else for (const x of [-9, -3, 3, 9]) for (const s of [-1, 1]) { cubo(I, x, 3.1, s * (LADO - .06), 2.6, .12, .1, 'liso', T.luz, aceso); cubo(I, s * (LADO - .06), 3.1, x, .1, .12, 2.6, 'liso', T.luz, aceso) }
  for (const b of R.blocos) {
    if (T.quintal) { moveis(b, t); continue }
    if (b.t === 'reator') { // núcleo de energia girando dentro da carcaça
      cubo(I, b.x, .45, b.z, b.w, .9, b.d, 'reator', T.reator, { rep:.5 }); cubo(I, b.x, b.h - .2, b.z, b.w, .4, b.d, 'reator', T.reator, { rep:.5 }); for (const s of [-1, 1]) cubo(I, b.x + s * (b.w/2 - .5), b.h/2, b.z, 1, b.h, b.d * .98, 'reator', T.reator, { rep:.5 });
      cubo(I, b.x, 1.5, b.z, b.w - 2, 1.3, b.d * .5, 'liso', escuro(T.luz, .28 + pulsa * .14), aceso); for (let k = 0; k < 4; k++) { const a = t * 1.6 + k * 1.57; des('bola', sc(mv(I, b.x + Math.cos(a) * 1.15, 1.5 + Math.sin(t * 2 + k) * .2, b.z + Math.sin(a) * .75), .34, .34, .34), 'liso', T.luz, aceso) } for (const s of [-1, 1]) cubo(I, b.x, 1.5, b.z + s * b.d * .27, b.w - 2, .08, .04, 'liso', '#ffffff', aceso)
    } else if (b.t === 'caixa') for (let y = 0; y < b.h - .1; y += 1.15) { cubo(I, b.x, y + .575, b.z, b.w, 1.15, b.d, 'caixa', c); cubo(I, b.x, y + 1.02, b.z, b.w + .02, .05, b.d + .02, 'liso', escuro(T.luz, .55 + pulsa * .35), aceso) }
    else if (b.t === 'tanque') { des('cil', sc(mv(I, b.x, b.h/2, b.z), b.w * .92, b.h, b.d * .92), 'barril', T.tanque, { brilho:.35 + pulsa * .25 }); for (const y of [.09, b.h - .08]) des('cil', sc(mv(I, b.x, y, b.z), b.w, .18, b.d), 'metal', '#8a94a2') }
    else if (b.t === 'pilar') { cubo(I, b.x, b.h/2, b.z, b.w * .8, b.h, b.d * .8, 'reator', T.reator, { rep:.34 }); cubo(I, b.x, .3, b.z, b.w, .6, b.d, 'metal', '#6d7889'); for (let k = 0; k < 3; k++) { const q = Math.max(0, Math.sin(t * 4 - k * 1.1)); cubo(I, b.x, 1.4 + k * 1.1, b.z, b.w, .16, b.d, 'liso', escuro(T.luz, .35 + q * .65), aceso) } }
    else { cubo(I, b.x, b.h/2, b.z, b.w, b.h, b.d, 'concreto', c, { rep:.87 }); cubo(I, b.x, b.h + .02, b.z, b.w * .96, .05, .12, 'liso', T.luz, aceso) }
  }
  gl.depthMask(false); for (const b of manchas) { let M = mv(I, b.x + b.n[0] * .015, b.y + b.n[1] * (.012 + b.k * .00005), b.z + b.n[2] * .015); M = b.n[1] ? rx(M, -Math.PI/2) : ry(M, Math.atan2(b.n[0], b.n[2])); des('placa', sc(rz(M, b.k * 2.4), b.g, b.g, 1), 'marca', b.cor, { a:.94, brilho:.6 }) } gl.depthMask(true);
  for (const k of m.kits) if (k.volta <= 0) { const M = ry(mv(I, k.x, .55 + Math.sin(t * 3) * .1, k.z), t * 1.5); cubo(M, 0, 0, 0, .62, .44, .34, 'kit', '#ffffff', { brilho:.5 }); cubo(M, 0, .26, 0, .2, .08, .08, 'liso', '#444444'); sombra(k.x, k.z, .8) }
  for (const k of m.chao) if (k.volta <= 0) { // armas para pegar; as da piscina boiam
    const q = R.piscina, boia = altura(R, k.x, k.z) < q.agua, y = boia ? q.agua + Math.sin(t * 2 + k.x) * .04 : 0; if (boia) { for (let n = 0; n < 10; n++) { const a = n * .6283; des('bola', sc(mv(I, k.x + Math.cos(a) * .5, y + .04, k.z + Math.sin(a) * .5), .36, .24, .36), 'liso', n % 2 ? '#ffffff' : '#ff5a5a') } } else { sombra(k.x, k.z, 1.1); des('cil', sc(mv(I, k.x, .02, k.z), 1.15, .03, 1.15), 'liso', escuro(T.luz, .75 + pulsa * .25), { brilho:.8 }) }
    const M = rx(ry(mv(I, k.x, y + .5 + Math.sin(t * 2.4 + k.z) * .06, k.z), t * 1.1 + k.x), -.25), g = k.a === 3 ? 1.15 : 1.5; for (const l of ARMAS[k.a].dupla ? [-.13, .13] : [0]) arma(sc(mv(M, l * g, 0, -.2), g, g, g), ARMAS[k.a].dupla ? 0 : k.a, COR_ARMA[k.a], t);
  }
}
const COR_ARMA = ['#ffffff', '#38a8ff', '#ff8a2e', '#b45cff', '#ff5ab0'];
// ---------- quintal com piscina ----------
function fundoPiscina(P){
  const anel = (x, z, X, Z, y, h, tx, rep) => { for (const s of [-1, 1]) { cubo(I, 0, y - h/2, s * (z + Z) / 2, X * 2, h, Z - z, tx, '#ffffff', { rep }); cubo(I, s * (x + X) / 2, y - h/2, 0, X - x, h, z * 2, tx, '#ffffff', { rep }) } }, L2 = LADO + .5;
  anel(P.x, P.z, L2, L2, 0, 1, 'deque', .33); anel(P.x, P.z, P.x + .3, P.z + .3, .012, .05, 'liso', 0); // borda clara
  for (let k = 0; k < 3; k++) { const a = P.degrau * k / 3, b = P.degrau * (k + 1) / 3; anel(P.x - b, P.z - b, P.x - a, P.z - a, -P.fundo * (k + 1) / 3, .5, 'azulejo', .8) } cubo(I, 0, -P.fundo - .25, 0, P.x * 2, .5, P.z * 2, 'azulejo', '#d8f2fa', { rep:.8 });
}
function agua(P, t){ // por cima de quem está dentro: meio transparente
  gl.depthMask(false); for (const [y, a, s] of [[0, .5, 1], [.012, .2, -1]]) { const M = sc(rx(mv(I, 0, P.agua + y + Math.sin(t * 1.4) * .015, 0), -Math.PI/2), P.x * 2, P.z * 2, 1); des('placa', M, 'agua', s > 0 ? '#ffffff' : '#d8ffff', { rep:.16 + s * .02 + Math.sin(t * .5) * .002 * s, a, brilho:.35 }) } gl.depthMask(true);
}
function coqueiro(x, z, h, t){
  let M = rz(mv(I, x, 3, z), Math.sin(x * 3) * .1); for (let k = 0; k < 4; k++) cubo(M, 0, (k + .5) * h/4, 0, .42 - k * .05, h/4, .42 - k * .05, 'liso', k % 2 ? '#9a7146' : '#87613a'); M = mv(M, 0, h, 0);
  for (let k = 0; k < 7; k++) { const a = k * .8976 + x, v = Math.sin(t * 1.1 + k + x) * .05; const F = rx(ry(M, a), 1.15 + v); des('placa', sc(mv(F, 0, .95, 0), 1.1, 2, 1), 'folha', '#ffffff', { brilho:.25 }); des('placa', sc(mv(rx(mv(F, 0, 1.85, 0), .7), 0, .7, 0), .9, 1.5, 1), 'folha', '#d8f0c8', { brilho:.2 }) } for (let k = 0; k < 3; k++) des('bola', sc(mv(M, Math.cos(k * 2.1) * .28, -.15, Math.sin(k * 2.1) * .28), .32, .34, .32), 'liso', '#7a5230');
}
function enfeites(t){ for (const [x, z, h] of [[-9, 15.5, 3.4], [3, 16, 4.4], [15.5, 5, 3.6], [16, -8, 4.2], [9, -15.5, 3.4], [-3, -16, 4.4], [-15.5, -5, 3.6], [-16, 8, 4.2]]) coqueiro(x, z, h, t) }
function moveis(b, t){
  const ponta = Math.sign(b.z) || 1;
  if (b.t === 'caixote') for (let y = 0; y < b.h - .1; y += 1.15) cubo(I, b.x, y + .575, b.z, b.w, 1.15, b.d, 'madeira');
  else if (b.t === 'coluna') { des('cil', sc(mv(I, b.x, b.h/2, b.z), b.w * .78, b.h, b.d * .78), 'liso', '#f3e8d2'); cubo(I, b.x, .25, b.z, b.w, .5, b.d, 'azulejo', '#ffffff', { rep:.8 }); cubo(I, b.x, b.h - .2, b.z, b.w * 1.15, .4, b.d * 1.15, 'liso', '#c4693f'); cubo(I, b.x, 3.1, b.z, b.w * .86, .16, b.d * .86, 'liso', '#2f86b5') }
  else if (b.t === 'canteiro') { cubo(I, b.x, .42, b.z, b.w, .84, b.d, 'azulejo', '#ffffff', { rep:.8 }); cubo(I, b.x, .85, b.z, b.w + .06, .08, b.d + .06, 'liso', '#f3e8d2'); for (let k = 0; k < 9; k++) { const x = b.x + (k - 4) * .44; des('bola', sc(mv(I, x, .95, b.z + (k % 2 - .5) * .2), .62, .46, .66), 'liso', k % 2 ? '#3f9a46' : '#57b257'); des('bola', sc(mv(I, x + .1, 1.13, b.z + (k % 3 - 1) * .2), .15, .13, .15), 'liso', ['#ff5a8a','#ffd23e','#ffffff'][k % 3], { brilho:.4 }) } }
  else if (b.t === 'ilha') { des('cil', sc(mv(I, b.x, 0, b.z), b.w * 1.05, b.h * 2, b.d * 1.05), 'azulejo', '#ffffff'); des('cil', sc(mv(I, b.x, b.h, b.z), b.w * 1.15, .1, b.d * 1.15), 'liso', '#f3e8d2'); for (let k = 0; k < 8; k++) { const q = (t * .9 + k / 8) % 1, a = k * 2.4; des('bola', sc(mv(I, b.x + Math.cos(a) * q * .8, b.h + .1 + Math.sin(q * 3.14) * .8, b.z + Math.sin(a) * q * .8), .13, .16, .13), 'liso', '#c9f4ff', { brilho:.6, a:.8 }) } } // chafariz
  else if (b.t === 'cabine') { cubo(I, b.x, 1.2, b.z, b.w, 2.4, b.d, 'listra', '#ffffff', { rep:.5 }); cubo(I, b.x, 2.5, b.z, b.w * 1.1, .22, b.d * 1.1, 'liso', '#c4693f'); const s = Math.sign(b.x); cubo(I, b.x - s * b.w/2, .95, b.z, .05, 1.8, .9, 'liso', '#2f86b5'); cubo(I, b.x - s * (b.w/2 + .03), .95, b.z + .3, .05, .1, .1, 'liso', '#ffd23e') }
  else { // espreguiçadeira; uma em cada par tem guarda-sol
    for (const x of [-.36, .36]) for (const z of [-.8, .8]) cubo(I, b.x + x, .15, b.z + z, .08, .3, .08, 'liso', '#8a5a2c'); cubo(I, b.x, .33, b.z, b.w, .1, b.d, 'liso', '#fff4e0'); cubo(I, b.x, .4, b.z - ponta * .2, b.w * .8, .06, b.d * .72, 'liso', Math.abs(b.x) > 4 ? '#ff7a59' : '#2fa8d8'); cubo(rx(mv(I, b.x, .52, b.z + ponta * .72), ponta * -.6), 0, 0, 0, b.w, .1, .66, 'liso', '#fff4e0');
    if (Math.abs(b.x) > 4) { const x = b.x - Math.sign(b.x), z = b.z + ponta * .5; cubo(I, x, 1.3, z, .07, 2.6, .07, 'liso', '#f3e8d2'); for (let k = 0; k < 4; k++) des('cil', sc(mv(I, x, 2.4 + k * .13, z), 2.5 - k * .62, .14, 2.5 - k * .62), 'liso', k % 2 ? '#ffffff' : '#e2574c') }
  }
}
function sombra(x, z, g, y = 0){ gl.depthMask(false); des('placa', sc(rx(mv(I, x, y + .02, z), -Math.PI/2), g, g, 1), 'sombra', '#000000', { a:.38 }); gl.depthMask(true) }
// ---------- armas, viradas para +z, com o punho na origem ----------
const ESCURO = '#4a5364', PRETO = '#232936', PRATA = '#c4ccd8';
function arma(M, n, cor, t = 0, forca = 0){ // forca: 0 a 1, o quanto a arma está acesa (disparo)
  const A = { brilho:1 }, luz = (x, y, z, w, h, d) => cubo(M, x, y, z, w, h, d, 'liso', cor, A), miolo = (z, r) => des('bola', sc(mv(M, 0, .07, z), r, r, r), 'liso', forca > .3 ? '#ffffff' : cor, A);
  if (n === 0) { cubo(M, 0, .07, .1, .08, .1, .34, 'metal', PRATA); cubo(M, 0, -.05, -.01, .065, .18, .1, 'liso', PRETO); luz(0, .07, .12, .086, .03, .2); cubo(M, 0, .07, .3, .1, .12, .05, 'metal', ESCURO); luz(0, .07, .33, .05, .05, .02); cubo(M, 0, .14, .02, .03, .04, .12, 'liso', PRETO) }
  else if (n === 1) { cubo(M, 0, .06, .1, .11, .14, .46, 'metal', PRATA); cubo(M, 0, .15, .1, .05, .05, .3, 'liso', PRETO); for (let k = 0; k < 4; k++) { cubo(M, 0, .07, .38 + k * .08, .1 - k * .008, .1 - k * .008, .035, 'metal', ESCURO); luz(0, .07, .42 + k * .08, .055, .055, .045) } cubo(M, 0, .07, .7, .08, .08, .04, 'metal', PRATA); cubo(M, 0, -.09, -.02, .06, .18, .09, 'liso', PRETO); cubo(rx(mv(M, 0, -.1, .2), .2), 0, 0, 0, .06, .2, .12, 'liso', cor, { brilho:.8 }); cubo(M, 0, .04, -.2, .08, .12, .2, 'metal', ESCURO); luz(.058, .08, .06, .006, .04, .22); luz(-.058, .08, .06, .006, .04, .22) }
  else if (n === 2) { cubo(M, 0, .06, .08, .13, .15, .36, 'metal', ESCURO); for (const s of [-1, 1]) { cubo(M, s * .055, .1, .5, .035, .06, .56, 'metal', PRATA); cubo(M, s * .055, .02, .5, .035, .04, .5, 'metal', PRATA) } for (let k = 0; k < 3; k++) luz(0, .06, .36 + k * .16 + (forca ? sorte(t * 40 + k | 0) * .05 : 0), .1, .02, .02); miolo(.24, .13); cubo(M, 0, -.08, -.05, .07, .18, .1, 'liso', PRETO); cubo(M, 0, .02, -.22, .08, .13, .22, 'metal', PRATA) }
  else { cubo(M, 0, .1, .1, .2, .2, .5, 'metal', PRATA); cubo(M, 0, .1, -.18, .24, .24, .1, 'metal', ESCURO); luz(0, .21, .1, .06, .03, .36); for (let k = 0; k < 3; k++) { const a = k * 2.094 + t * (.8 + forca * 9), x = Math.sin(a) * .14, y = Math.cos(a) * .14; cubo(rz(mv(M, x, .1 + y, .52), -a), 0, 0, 0, .05, .06, .42, 'metal', ESCURO); luz(x * .8, .1 + y * .8, .72, .035, .035, .06) } const q = .15 + Math.sin(t * 7) * .02 + forca * .08; des('bola', sc(mv(M, 0, .1, .58), q, q, q), 'liso', forca > .3 ? '#ffffff' : cor, A); cubo(M, 0, -.1, .02, .07, .2, .09, 'liso', PRETO); cubo(M, 0, -.06, .3, .07, .16, .08, 'liso', PRETO) }
}
function faca(M, cor){ const A = { brilho:1 }; cubo(M, 0, 0, .16, .05, .05, .62, 'metal', ESCURO); cubo(M, 0, 0, .3, .06, .06, .1, 'liso', cor, A); cubo(M, 0, .02, .5, .17, .36, .19, 'metal', PRATA); for (const s of [-1, 1]) cubo(M, 0, .02 + s * .2, .5, .2, .06, .22, 'liso', cor, A); cubo(M, 0, .02, .5, .19, .06, .2, 'liso', '#ffffff', A) } // martelo de energia
const escuro = (c, q) => '#' + rgb(c).map(x => Math.round(x * q * 255).toString(16).padStart(2, '0')).join('');
// ---------- jogador de armadura ----------
const FARDA = ['#5d6c86', '#7d6c5a', '#5a7a64', '#7c5c70'];
function soldado(p, i, t, cor, rival, cpu, v, piso = 0){
  const morto = p.estado === 'caido', q = morto ? Math.min(1, p.t / .45) : 0, corre = Math.min(1, Math.hypot(p.vx, p.vz) / 4), w = p.anda * 2.6, b = p.baixo, av = !cpu && AVATARES[i], pele = av ? av.t.pele : !cpu && CARAS[i]?.pele ? '#' + CARAS[i].pele.match(/\d+/g).map(n => (+n).toString(16).padStart(2, '0')).join('') : cpu ? '#8b93a3' : '#d99a6c', farda = FARDA[i];
  if (p.imune > 0 && !morto && Math.floor(t * 12) % 2) return; sombra(p.x, p.z, 1.3 + q, piso);
  let M = ry(mv(I, p.x, p.y, p.z), p.yaw); if (morto) M = rx(mv(M, 0, .16 * q, -.2 * q), -1.5 * q * (1 + Math.sin(Math.min(1, p.t * 2.2) * 9) * .06 * (1 - Math.min(1, p.t))));
  const bal = Math.abs(Math.sin(w)) * .05 * corre, quad = .92 - b * .42 + bal;
  for (const s of [-1, 1]) { const a = Math.sin(w) * s * .75 * corre + b * -1.25 * (s > 0 ? 1 : .35), j = Math.max(0, -Math.cos(w) * s) * .9 * corre + b * (s > 0 ? 1.45 : 1.75); let C = rx(mv(M, s * .14, quad, 0), a - (morto ? s * .25 : 0)); cubo(C, 0, -.22, 0, .21, .48, .24, 'farda', farda, { rep:2.2 }); C = rx(mv(C, 0, -.44, 0), j); cubo(C, 0, -.2, 0, .18, .42, .2, 'farda', escuro(farda, .85), { rep:2.2 }); cubo(C, 0, -.06, .1, .17, .16, .06, 'liso', PRETO); cubo(C, 0, -.42, .05, .2, .13, .32, 'metal', '#4a5364') }
  let T = rx(mv(M, 0, quad, 0), .06 + corre * .08 + b * .22); cubo(T, 0, .04, 0, .42, .18, .27, 'metal', '#4a5364'); cubo(T, 0, .34, 0, .48, .5, .28, 'farda', farda, { rep:2.2 }); cubo(T, 0, .36, .012, .52, .4, .34, 'colete', cor); cubo(T, 0, .4, -.24, .34, .36, .16, 'farda', escuro(farda, .7), { rep:2.2 }); for (const s of [-1, 1]) cubo(T, s * .3, .5, 0, .16, .18, .22, 'liso', escuro(cor, .8));
  cubo(T, 0, .42, .185, .13, .13, .03, 'liso', morto ? '#30343e' : cor, { brilho:1 }); cubo(T, 0, .42, -.33, .16, .2, .03, 'liso', morto ? '#30343e' : cor, { brilho:1 });
  for (const k of p.pingos ?? []) cubo(T, k[0], k[1], k[2] > 0 ? .195 : -.335, k[3], k[3], .015, 'marca', k[4] ?? rival, { brilho:.6 }); // queimaduras na armadura
  const mira = morto ? .5 : p.my + p.coice * .06, F = morto ? 1.2 : 0, R = p.rec > 0 ? Math.sin(p.rec * 9) * .25 - .3 : 0, fc = p.faca > 0 ? Math.sin((.5 - p.faca) / .5 * 3.14) : 0;
  let A = rx(mv(T, 0, .5, 0), -mira - .06 - b * .22 + R + F); const G = mv(A, -.1, -.1, .42 + fc * .3 - p.coice * .05);
  for (const s of [-1, 1]) { let B = rx(ry(mv(A, s * .29, 0, .02), s * -.5), -1.3); cubo(B, 0, -.22, 0, .14, .46, .15, 'farda', farda, { rep:2.2 }); cubo(B, 0, -.5, 0, .13, .14, .14, 'liso', '#2c2c33') }
  if (!morto) { if (fc) faca(G, rival === cor ? '#ffffff' : cor); else for (const h of ARMAS[p.arma].dupla ? ['', '2'] : ['']) { const n = ARMAS[p.arma].dupla ? 0 : p.arma, D = ARMAS[p.arma].dupla ? mv(G, h ? .32 : -.12, 0, 0) : G; arma(D, n, cor, t, p['coice' + h]); if (p['coice' + h] > .55) { const f = .45 + sorte(t * 60 | 0) * .3; des('placa', sc(rz(mv(D, 0, .08, [.38, .76, .82, .8][n]), t * 40), f, f, 1), 'fogo', cor, { brilho:1 }) } } }
  // cabeça grande, com a careta do jogador
  const H = ry(rx(mv(T, 0, .86, .02), -.06 - b * .2 - mira * .5 + (morto ? -.3 : 0)), Math.sin(t * 1.3 + i) * .05), pose = morto || p.dor > 0 ? 'dor' : p.coice > .3 || fc ? 'grito' : v ? 'vence' : 'normal'; cubo(H, 0, -.2, 0, .18, .16, .18, 'liso', pele); if (av) return cabeca(H, av, pose, i, cor); cubo(H, 0, .06, 0, .44, .5, .42, 'liso', pele);
  const c = !cpu && cara(i, pose); if (c) { const n = 'cara' + i + pose; if (tex[n]?.fonte !== c) textura(n, c); des('placa', sc(mv(H, 0, .035, .216), .66, .66, 1), n, '#ffffff', { brilho:.45 }) } else if (cpu) cubo(H, 0, .05, .02, .46, .46, .42, 'robo', '#ffffff', { brilho:.2 }); else cubo(H, 0, .07, .19, .4, .26, .08, 'liso', morto ? '#30343e' : escuro(cor, .55 + Math.abs(Math.sin(t * 2)) * .25), { brilho:1 });
  const cas = escuro(cor, .92); cubo(H, 0, .33, -.02, .52, .14, .52, 'colete', cas); cubo(H, 0, .07, -.2, .52, .5, .16, 'colete', cas); cubo(H, 0, .38, -.04, .1, .1, .44, 'liso', escuro(cor, .6)); for (const s of [-1, 1]) { cubo(H, s * .26, .06, -.02, .06, .4, .4, 'metal', '#6d7889'); des('bola', sc(mv(H, s * .3, .06, 0), .1, .2, .2), 'liso', cor, { brilho:.8 }) } cubo(H, 0, -.2, .1, .4, .1, .26, 'metal', '#6d7889') // capacete aberto na frente: a careta aparece dentro
}
// Personagem do jogo a distância: rosto desenhado na frente, cabelo em blocos e um fone na cor do jogador (sem capacete, para dar para reconhecer)
function cabeca(H, av, pose, i, cor){
  const t = av.t, c = av[pose] ?? av.normal, n = 'avatar' + i + pose; if (tex[n]?.fonte !== c) textura(n, c); const pelo = t.corCabelo, somb = escuro(pelo, .72), est = t.cabelo, topo = est ? .3 + t.volume * .085 : .28;
  const bola = (x, y, z, w, h, d, cor) => des('bola', sc(mv(H, x, y, z), w, h, d), 'liso', cor);
  bola(0, .03, -.01, .43, .52, .4, t.pele); if (est) bola(0, .09, -.07, .47, 2 * (topo - .09), .42, est === 4 ? pelo : somb); // crânio e cabelo arredondados, por trás do desenho
  if (est === 2) for (let k = 0; k < 6; k++) cubo(rz(mv(H, (k % 3 - 1) * .11, topo - (k % 3 === 1 ? .03 : .07), k > 2 ? -.2 : -.06), (1 - k % 3) * .4), 0, 0, 0, .08, .14, .08, 'liso', k % 2 ? pelo : somb);
  if (est === 3) for (let k = 0; k < 9; k++) bola((k % 3 - 1) * .15, topo - (k % 3 === 1 ? .08 : .14) - (k > 5 ? .1 : 0), .02 - (k / 3 | 0) * .13, .19, .19, .19, k % 2 ? pelo : somb);
  if (est === 4) { const h = .3 + t.compr * .14; cubo(H, 0, .06 - h / 2, -.17, .48, h, .12, 'liso', somb); for (const s of [-1, 1]) cubo(H, s * .235, .08 - h / 2, -.03, .05, h, .2, 'liso', pelo) }
  if (est === 5) { bola(0, .24, -.29, .15, .15, .15, cor); cubo(rx(mv(H, 0, .21, -.34), .25), 0, -.18, 0, .13, .38, .11, 'liso', pelo) }
  des('placa', sc(mv(H, 0, .045, .2), .84, .84, 1), n, '#ffffff', { brilho:.45 });
  cubo(H, 0, topo + .01, -.1, .3, .04, .08, 'metal', '#4a5364'); for (const s of [-1, 1]) { cubo(rz(mv(H, s * .2, (topo + .06) / 2 + .04, -.1), s * .42), 0, 0, 0, .035, topo * .9, .07, 'metal', '#4a5364'); des('bola', sc(mv(H, s * .265, .02, -.06), .1, .2, .2), 'liso', cor, { brilho:.8 }) }
}
// ---------- visão de cada jogador ----------
// vistas: [{ quem, x, w }] em pixels da tela pequena; ef = { manchas, cacos, bolas }
export function desenhar3D(m, vistas, larg, alt, mapa, t, cores, cpu, ef){
  if (tela.width !== larg || tela.height !== alt) { tela.width = larg; tela.height = alt } ligada = null;
  gl.enable(gl.SCISSOR_TEST); gl.uniform1i(L.s, 0);
  for (const v of vistas) {
    const p = m.p[v.quem]; gl.viewport(v.x, 0, v.w, alt); gl.scissor(v.x, 0, v.w, alt); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const asp = v.w / alt, fy = Math.min(1.25, 2 * Math.atan(Math.tan(.62) / Math.max(asp, .8) * (asp > 1.2 ? 1.25 : 1))), morto = p.estado === 'caido', bal = Math.sin(p.anda * 2.6) * .035; let cam;
    if (morto) { const a = p.yaw + .5 + p.t * .25, d = 3.2; cam = camera(Math.max(-LADO + .3, Math.min(LADO - .3, p.x - Math.sin(a) * d)), 2.5, Math.max(-LADO + .3, Math.min(LADO - .3, p.z - Math.cos(a) * d)), a, -.42) } // vê a si mesmo caído
    else cam = camera(p.x, olho(p) + Math.abs(bal), p.z, p.yaw - p.mx * .35, p.my * .35 + p.coice * .012, (v.treme || 0) * Math.sin(t * 60) * .04 - (p.vx * -Math.cos(p.yaw) + p.vz * Math.sin(p.yaw)) * .004);
    v.VP = VP = mul(persp(fy, asp, .06, 160), cam); gl.uniformMatrix4fv(L.vp, false, VP); v.fy = fy; v.asp = asp;
    cenario(mapa, m, t, ef.manchas); m.p.forEach((o, i) => { if (i !== v.quem || morto) soldado(o, i, t, cores[i], cores[v.quem], cpu[i], m.fim === i, altura(m.R, o.x, o.z)) });
    for (const b of m.balas) {
      const cor = cores[b.dono]; if (ARMAS[b.arma].raio) { const r = .34 + Math.sin(t * 30) * .05; des('bola', sc(mv(I, b.x, b.y, b.z), r * .6, r * .6, r * .6), 'liso', '#ffffff', { brilho:1 }); for (let k = 0; k < 3; k++) { const a = t * 12 + k * 2.09; des('bola', sc(mv(I, b.x + Math.cos(a) * r * .8, b.y + Math.sin(a * 1.3) * r * .6, b.z + Math.sin(a) * r * .8), .13, .13, .13), 'liso', cor, { brilho:1 }) } continue }
      const h = Math.hypot(b.vx, b.vz), M = rx(ry(mv(I, b.x, b.y, b.z), Math.atan2(b.vx, b.vz)), -Math.atan2(b.vy, h)), l = [.8, .65, .4, .4, .6][b.arma]; cubo(M, 0, 0, 0, .1, .1, l, 'liso', cor, { brilho:1 }); cubo(M, 0, 0, .04, .05, .05, l, 'liso', '#ffffff', { brilho:1 })
    }
    for (const c of ef.cacos) if (Math.hypot(c.x - p.x, c.z - p.z) > 1.7 || morto) des('cubo', sc(ry(mv(I, c.x, c.y, c.z), c.a), c.g, c.g, c.g), 'liso', c.cor, { brilho:1 });
    if (m.R.piscina) agua(m.R.piscina, t);
    if (!morto) { // a própria arma, por cima de tudo
      gl.clear(gl.DEPTH_BUFFER_BIT); VP = persp(1, asp, .02, 20); gl.uniformMatrix4fv(L.vp, false, VP); gl.uniform1f(L.longe, 1e6); const cor = cores[v.quem], fc = p.faca > 0 ? Math.sin((.5 - p.faca) / .5 * 3.14) : 0, R = p.rec > 0 ? Math.sin(Math.min(1, (ARMAS[p.arma].rec - p.rec) * 4, p.rec * 4) * 1.57) : Math.max(0, p.espera > .3 && ARMAS[p.arma].cad < .3 ? .6 : 0);
      const manga = FARDA[v.quem], dupla = ARMAS[p.arma].dupla && !fc;
      for (const h of dupla ? ['', '2'] : ['']) {
        const l = h ? -1 : 1, mx = p['mx' + h], my = p['my' + h], co = p['coice' + h], n = dupla ? 0 : p.arma; let M = ry(mv(I, l * Math.min(.27, asp * .26) + bal * .4 + mx * .1, -.27 - Math.abs(bal) * .3 - R * .16 + my * .1, -.62 + co * .05), Math.PI); M = rx(ry(M, -mx * .8 - .04 * l), -my * .8 - co * .07 + R * .55); M = rz(M, R * .5 * l);
        if (n === 3 && !fc) M = sc(mv(M, .02, -.03, .1), .62, .62, .62);
        if (fc) { let F = ry(rx(mv(M, .1 + fc * .2, .16 + fc * .05, fc * .3), -1.1 + fc * 1.5), .4 - fc * .7); faca(F, cor); cubo(F, 0, -.03, -.03, .1, .1, .12, 'liso', '#33333c'); cubo(F, .03, -.09, -.28, .12, .13, .42, 'farda', manga, { rep:4 }); continue }
        arma(M, n, cor, t, co); cubo(M, 0, -.07, -.01, .095, .13, .13, 'liso', '#33333c'); cubo(rx(mv(M, -.03 * l, -.13, -.2), -.35), 0, 0, 0, .13, .13, .42, 'farda', manga, { rep:4 });
        if (n) { const y = p.rec > 0 ? -.2 * Math.abs(Math.sin(p.rec * 5)) : 0, z = [0, .4, .46, .34][n]; cubo(M, .01, -.02 + y, z, .11, .1, .13, 'liso', '#33333c'); cubo(ry(rx(mv(M, .1, -.12 + y, z - .19), -.4), -.45), 0, 0, 0, .12, .12, .4, 'farda', manga, { rep:4 }) }
        if (co > .55) { const f = .3 + sorte(t * 60 | 0) * .25, z = [.36, .72, .84, .78][n]; des('placa', sc(rz(mv(M, 0, .08, z), t * 40), f, f, 1), 'fogo', cor, { brilho:1 }); des('placa', sc(rz(ry(mv(M, 0, .08, z), Math.PI), t * 40), f, f, 1), 'fogo', cor, { brilho:1 }) }
      }
    }
    VP = v.VP;
  }
  gl.disable(gl.SCISSOR_TEST); return tela;
}
export function projetar(v, x, y, z){ const M = v.VP; if (!M) return null; const w = M[3]*x + M[7]*y + M[11]*z + M[15]; if (w < .1) return null; return { x:((M[0]*x + M[4]*y + M[8]*z + M[12]) / w + 1) / 2, y:(1 - (M[1]*x + M[5]*y + M[9]*z + M[13]) / w) / 2, w } }
// posição da mira na tela (0..1), a partir da câmera que acompanha um pouco a mão
export const miraNaTela = (v, p, h = '') => ({ x:.5 + Math.tan(p['mx' + h] - p.mx * .35) / Math.tan(v.fy / 2) / v.asp / 2, y:.5 - Math.tan(p['my' + h] - p.my * .35) / Math.tan(v.fy / 2) / 2 });

// ---------- robô instrutor: faz o gesto para o jogador copiar, como num espelho ----------
// pose: { mira:{ x, y, fechada }, outra:0..1, outraFechada, inclina:-1..1, baixo:0..1, perto:-1..1, pulo:0..1, cotD:0..1, cotE:0..1, feliz }. A mão da mira fica à direita da tela, como a do jogador.
export function desenharInstrutor(larg, alt, pose, t){
  if (tela.width !== larg || tela.height !== alt) { tela.width = larg; tela.height = alt } ligada = null; gl.disable(gl.SCISSOR_TEST); gl.uniform1i(L.s, 0); gl.viewport(0, 0, larg, alt); gl.clearColor(.05, .09, .16, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(L.nevoa, .05, .09, .16); gl.uniform1f(L.longe, 9); const asp = larg / alt; VP = mul(persp(asp < .9 ? 1.05 : .82, asp, .06, 60), camera(0, 1.3, 2.75, Math.PI, -.02)); gl.uniformMatrix4fv(L.vp, false, VP);
  const luz = '#4ae4ff', A = { brilho:1 }; cubo(I, 0, -.06, 0, 7, .1, 7, 'piso', '#8fa4bc', { rep:.5 }); des('cil', sc(mv(I, 0, .02, 0), 1.9, .08, 1.9), 'metal', '#6d7889'); des('cil', sc(mv(I, 0, .05, 0), 1.7, .06, 1.7), 'liso', escuro(luz, .4 + .15 * Math.sin(t * 3)), A); cubo(I, 0, 1.6, -2.2, 7, 3.4, .1, 'painel', '#7f93aa', { rep:.4 });
  const y = 1 - pose.baixo * .5 + Math.sin(t * 2.4) * .015 + pose.pulo * .32, M = mv(I, pose.inclina * .28, 0, pose.perto * .85);
  for (const s of [-1, 1]) { const j = pose.baixo; let P = rx(mv(M, s * .17 - pose.inclina * .28 * .9, y - .28, 0), -j * 1.05); cubo(P, 0, -.2, 0, .15, .42, .17, 'metal', '#8f9bad'); P = rx(mv(P, 0, -.4, 0), j * 1.75); cubo(P, 0, -.2, 0, .13, .4, .15, 'metal', '#6d7889'); des('bola', sc(mv(P, 0, 0, .03), .19, .19, .19), 'liso', luz, { brilho:.8 }); cubo(P, 0, -.42, .06, .19, .1, .32, 'metal', '#c4ccd8') }
  const T = rz(mv(M, 0, y - .22, 0), -pose.inclina * .3); cubo(T, 0, 0, 0, .4, .16, .26, 'metal', '#6d7889'); cubo(T, 0, .34, 0, .56, .5, .32, 'colete', '#ffffff', { brilho:.3 }); cubo(T, 0, .38, .165, .17, .17, .03, 'liso', pose.feliz ? '#5cff9a' : luz, A);
  const braco = (lado, mx, my, fechada, cor, alto = 0) => { // do ombro até a mão, com cotovelo
    const ox = lado * .34, oy = .52, mist = (a, b) => a + (b - a) * alto; mx = mist(mx, lado * .16); my = mist(my, .42); const ex = mist((mx + ox) / 2 + lado * .16, lado * .74), ey = mist(Math.min(my, oy) - .2, .62), ez = .06; if (alto > .6) des('bola', sc(mv(T, ex, ey, ez), .3, .3, .3), 'liso', cor, { brilho:1, a:.55 }); des('bola', sc(mv(T, ox, oy, 0), .24, .24, .24), 'metal', '#c4ccd8');
    const osso = (a, b, w, c) => { const v = b.map((q, k) => q - a[k]), l = Math.hypot(...v); cubo(rx(ry(mv(T, ...a.map((q, k) => (q + b[k]) / 2)), Math.atan2(v[0], v[2])), -Math.asin(v[1] / l)), 0, 0, 0, w, w, l, 'metal', c, { brilho:.3 }) }; osso([ox, oy, 0], [ex, ey, ez], .12, '#8f9bad'); osso([ex, ey, ez], [mx, my - .06, .32], .11, '#6d7889'); des('bola', sc(mv(T, ex, ey, ez), .14, .14, .14), 'metal', '#c4ccd8');
    const K = mv(T, mx, my, .34); cubo(K, 0, 0, 0, .19, .2, .09, 'liso', '#fff6e4', { brilho:.55 }); cubo(K, 0, -.13, 0, .15, .07, .11, 'liso', cor, { brilho:.7 }); // luva clara, para a mão aparecer bem
    if (fechada) { for (let k = 0; k < 4; k++) cubo(K, (k - 1.5) * .049, .05, .07, .043, .1, .08, 'liso', '#ead9b8', { brilho:.4 }); cubo(K, 0, -.03, .09, .16, .05, .06, 'liso', '#cfc0a4') } else { for (let k = 0; k < 4; k++) cubo(rz(mv(K, (k - 1.5) * .052, .1, 0), -(k - 1.5) * .1), 0, .08, 0, .04, .17 - Math.abs(k - 1.5) * .02, .05, 'liso', '#fff6e4', { brilho:.55 }); cubo(rz(mv(K, -lado * .1, .0, .01), lado * .9), 0, .06, 0, .045, .14, .05, 'liso', '#e8dcc6') }
  };
  braco(1, .52 + pose.mira.x * .2, .72 + pose.mira.y * .16, pose.mira.fechada, '#ffc52e', pose.cotD); const o = pose.outra; braco(-1, -.46 - .06 * (1 - o) + (o ? pose.mira.x * .2 : 0), .02 + o * .72, pose.outraFechada, '#ff7ab8', pose.cotE); if (pose.outraFechada && Math.floor(t * 12 + 1) % 2) des('placa', sc(rz(mv(T, -.46 + pose.mira.x * .2, .8, .22), t * 30), .85, .85, 1), 'fogo', '#ff7ab8', { brilho:1 });
  if (pose.mira.fechada && Math.floor(t * 12) % 2) des('placa', sc(rz(mv(T, .52 + pose.mira.x * .2, .78 + pose.mira.y * .16, .22), t * 30), .85, .85, 1), 'fogo', '#ffc52e', { brilho:1 });
  const H = rz(mv(T, 0, .84, .02), -pose.inclina * .28); cubo(H, 0, -.2, 0, .14, .12, .14, 'metal', '#6d7889'); cubo(H, 0, .08, 0, .54, .46, .42, 'colete', '#ffffff', { brilho:.3 }); cubo(H, 0, .08, .215, .46, .36, .02, 'liso', '#101a2c'); const pisca = t % 3.4 < .13 ? .02 : .1;
  for (const s of [-1, 1]) { cubo(H, s * .11, .15, .23, .09, pisca, .02, 'liso', luz, A); cubo(H, s * .3, .08, 0, .06, .2, .2, 'metal', '#ffc52e') } const b = 0; cubo(H, 0, -.02, .23, .12 + b * .02 + (pose.feliz ? .06 : 0), .025 + b * .11, .02, 'liso', b > .3 ? '#ff6a8a' : luz, A); cubo(H, 0, .37, 0, .03, .14, .03, 'metal', '#8f9bad'); des('bola', sc(mv(H, 0, .46, 0), .1, .1, .1), 'liso', pose.feliz ? '#5cff9a' : '#ff5a6a', A);
  return tela;
}
