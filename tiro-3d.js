// Motor 3D do tiroteio (WebGL), no estilo dos videogames de 1998: poucos polígonos, texturas pequenas e pixels grandes.
import { cara, CARAS } from './caretas.js';
import { BLOCOS, LADO, ARMAS, olho } from './tiro.js';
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
  pintar('piso', 64, (g, p) => { p('#8b8f96', 0, 0, 64, 64); sujo(p, 500, 64, 64, ['#7f838a','#969aa1','#858990','#9a9ea5'], 1); for (const k of [0, 32]) { p('#5f636a', k, 0, 1, 64); p('#5f636a', 0, k, 64, 1); p('#a8acb3', k + 1, 0, 1, 64); p('#a8acb3', 0, k + 1, 64, 1) } });
  pintar('areia', 64, (g, p) => { p('#d9bb84', 0, 0, 64, 64); sujo(p, 600, 64, 64, ['#cfae74','#e2c795','#c9a66c','#dcc08c'], 2); for (let k = 0; k < 9; k++) p('#a88a58', sorte(k + 3) * 60 | 0, sorte(k + 33) * 60 | 0, 2, 1) });
  pintar('tijolo', 64, (g, p) => { p('#6a5a55', 0, 0, 64, 64); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const X = x * 16 + (y % 2) * 8, k = sorte(x * 7 + y * 13), c = k > .66 ? '#9a5a48' : k > .33 ? '#8c4f40' : '#a36350'; p(c, X + 1, y * 8 + 1, 14, 6); p('#b87a64', X + 1, y * 8 + 1, 14, 1); p('#6f3c30', X + 1, y * 8 + 6, 14, 1) } });
  pintar('barro', 64, (g, p) => { p('#c79d62', 0, 0, 64, 64); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const X = x * 32 + (y % 2) * 16, k = sorte(x * 7 + y * 13 + 4); p(k > .5 ? '#d2aa70' : '#c89f63', X + 1, y * 16 + 1, 30, 14); p('#e6c48c', X + 1, y * 16 + 1, 30, 1); p('#9b7643', X + 1, y * 16 + 15, 31, 1); p('#9b7643', X + 31, y * 16, 1, 16) } sujo(p, 130, 64, 64, ['#bd9359','#dab57d'], 5) });
  pintar('caixa', 32, (g, p) => { p('#a9743c', 0, 0, 32, 32); for (let k = 0; k < 4; k++) { p('#8a5a2a', 0, k * 8 + 7, 32, 1); p('#bd8849', 0, k * 8, 32, 1) } sujo(p, 70, 32, 32, ['#9a6833','#b57f44'], 7); g.strokeStyle = '#6b431d'; g.lineWidth = 5; g.beginPath(); g.moveTo(2, 30); g.lineTo(30, 2); g.stroke(); g.strokeStyle = '#c79354'; g.lineWidth = 3; g.stroke(); for (const [a, b, w, h] of [[0,0,32,4],[0,28,32,4],[0,0,4,32],[28,0,4,32]]) { p('#6b431d', a, b, w, h); p('#c99655', a + 1, b + 1, w - 2, h - 2) } for (const a of [1, 29]) for (const b of [1, 29]) p('#3a2512', a, b, 2, 2) });
  pintar('container', 32, (g, p) => { for (let k = 0; k < 8; k++) { p('#d8dde2', k * 4, 0, 1, 32); p('#b3bac2', k * 4 + 1, 0, 1, 32); p('#7f8790', k * 4 + 2, 0, 1, 32); p('#98a0a9', k * 4 + 3, 0, 1, 32) } p('#6a727b', 0, 0, 32, 2); p('#6a727b', 0, 30, 32, 2); sujo(p, 22, 32, 32, ['#8a6a50','#9a7a5c'], 3) });
  pintar('concreto', 32, (g, p) => { p('#a3a49e', 0, 0, 32, 32); sujo(p, 160, 32, 32, ['#969791','#aeafa9','#9c9d97'], 6); p('#c0c1bb', 0, 0, 32, 1); p('#75766f', 0, 31, 32, 1); for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#1a1a1a' : '#e8b81e'; g.fillRect(k * 8, 3, 8, 4) } });
  pintar('barril', 32, (g, p) => { p('#ffffff', 0, 0, 32, 32); for (const y of [0, 10, 20, 30]) { p('#9a9a9a', 0, y, 32, 1); p('#d5d5d5', 0, y + 1, 32, 1) } sujo(p, 40, 32, 32, ['#e2e2e2','#cfcfcf'], 8); p('#f5d020', 12, 13, 8, 6); p('#1a1a1a', 15, 14, 2, 4) });
  pintar('farda', 32, (g, p) => { p('#ffffff', 0, 0, 32, 32); sujo(p, 60, 32, 32, ['#b8b8b8','#8c8c8c','#d8d8d8'], 11); sujo(p, 40, 32, 32, ['#9c9c9c','#777777'], 77) });
  pintar('colete', 32, (g, p) => { p('#e4e4e4', 0, 0, 32, 32); for (const [x, y] of [[2,16],[12,16],[22,16]]) { p('#8a8a8a', x, y, 8, 11); p('#c4c4c4', x + 1, y + 1, 6, 9); p('#7a7a7a', x, y + 3, 8, 1) } p('#9a9a9a', 0, 13, 32, 1); p('#6a6a6a', 15, 0, 2, 14); p('#a8a8a8', 4, 3, 8, 6) });
  pintar('metal', 16, (g, p) => { p('#cfcfd6', 0, 0, 16, 16); p('#f4f4fa', 0, 0, 16, 2); p('#8d8d96', 0, 13, 16, 3); sujo(p, 14, 16, 16, ['#bcbcc4','#dadae2'], 4) });
  pintar('mancha', 32, (g, p) => { g.fillStyle = '#fff'; for (let k = 0; k < 15; k++) { const a = sorte(k + 1) * 6.28, d = k ? 4 + sorte(k + 40) * 10 : 0, r = k ? 1 + (1 - d / 15) * 4.5 : 8; g.beginPath(); g.arc(16 + Math.cos(a) * d, 16 + Math.sin(a) * d, r, 0, 7); g.fill() } });
  pintar('sombra', 32, g => { g.fillStyle = '#000'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill() });
  pintar('fogo', 32, g => { for (const [c, r] of [['#fff', 1]]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * .3927, q = (k % 2 ? 5 : 11 + sorte(k) * 5) * r; g.lineTo(16 + Math.cos(a) * q, 16 + Math.sin(a) * q) } g.fill() } });
  pintar('kit', 32, (g, p) => { p('#f4f4f4', 0, 0, 32, 32); p('#c8c8d0', 0, 29, 32, 3); p('#e02040', 13, 6, 6, 20); p('#e02040', 6, 13, 20, 6) });
  pintar('robo', 32, (g, p) => { p('#aeb6c4', 0, 0, 32, 32); p('#d5dbe6', 0, 0, 32, 3); p('#39404f', 4, 9, 24, 9); p('#ff2a3a', 7, 11, 6, 5); p('#ff2a3a', 19, 11, 6, 5); p('#ffd0d0', 8, 12, 2, 2); p('#ffd0d0', 20, 12, 2, 2); for (let k = 0; k < 6; k++) p('#39404f', 7 + k * 3, 22, 2, 5) });
  for (const [n, c, dia] of [['ceuDia', ['#3a86d8','#7db6ea','#cfe6f2','#f0dcb0'], true], ['ceuNoite', ['#05071a','#10143c','#2a2358','#4a2f62'], false]]) pintar(n, 64, (g, p) => {
    const G = g.createLinearGradient(0, 0, 0, 64); c.forEach((k, i) => G.addColorStop(i / 3 * .9, k)); g.fillStyle = G; g.fillRect(0, 0, 256, 64);
    if (dia) { for (let k = 0; k < 7; k++) for (let b = -2; b < 3; b++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(k * 37 + b * 4 + sorte(k) * 10, 14 + sorte(k + 5) * 18 + Math.abs(b), 7, 3 - Math.abs(b) * .7) } for (let x = 0; x < 256; x += 9) { const h = 6 + sorte(x) * 10; p('#cda66a', x, 64 - h, 9, h); p('#a8834c', x + 7, 64 - h, 2, h); p('#7a5a30', x + 3, 66 - h, 2, 3) } for (let k = 0; k < 6; k++) { p('#6b4a2a', 20 + k * 41, 42, 1, 22); for (const [a, b, w] of [[-4,41,9],[-5,43,4],[2,43,4]]) p('#3f7a3a', 20 + k * 41 + a, b, w, 2) } }
    else { for (let k = 0; k < 90; k++) p(k % 3 ? '#8a90c8' : '#fff', sorte(k) * 256 | 0, sorte(k + 200) * 44 | 0); g.fillStyle = '#e8ecff'; g.beginPath(); g.arc(150, 16, 6, 0, 7); g.fill(); for (let x = 0; x < 256; x += 12) { const h = 10 + sorte(x + 2) * 20; p('#0b0c24', x, 64 - h, 11, h); for (let k = 0; k < 6; k++) if (sorte(x + k * 5) > .5) p('#ffd97a', x + 2 + (k % 3) * 3, 66 - h + (k / 3 | 0) * 5, 1, 2) } }
  }, 256);
}
export function criar3D(){
  tela = document.createElement('canvas'); gl = tela.getContext('webgl', { antialias:false, preserveDrawingBuffer:true, alpha:false }); if (!gl) throw new Error('este aparelho não tem suporte a 3D (WebGL).');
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
  { nome:'Vila do deserto', piso:'areia', parede:'barro', ceu:'ceuDia', nevoa:'#e6cfa0', longe:52, container:'#c9703c', clara:'#ffffff' },
  { nome:'Depósito noturno', piso:'piso', parede:'tijolo', ceu:'ceuNoite', nevoa:'#191a3c', longe:30, container:'#3c7fc9', clara:'#c4c8ea' },
];
export const nomeMapa = i => MAPAS[i].nome;
function cenario(mapa, m, t, manchas){
  const T = MAPAS[mapa], c = T.clara; nev = rgb(T.nevoa); gl.uniform3f(L.nevoa, ...nev); gl.uniform1f(L.longe, 1e6);
  des('cil', sc(mv(I, 0, 9, 0), 120, 46, 120), T.ceu, '#ffffff', { brilho:1 }); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(L.longe, T.longe);
  cubo(I, 0, -.5, 0, LADO * 2 + 1, 1, LADO * 2 + 1, T.piso, c, { rep:.33 });
  for (const [x, z, w, d] of [[0, LADO + .5, LADO*2 + 2, 1], [0, -LADO - .5, LADO*2 + 2, 1], [LADO + .5, 0, 1, LADO*2 + 2], [-LADO - .5, 0, 1, LADO*2 + 2]]) { cubo(I, x, 1.9, z, w, 3.8, d, T.parede, c, { rep:.34 }); cubo(I, x, 3.9, z, w + .2, .24, d + .2, 'concreto', c, { rep:.25 }) }
  for (const b of BLOCOS) {
    if (b.t === 'container') { cubo(I, b.x, b.h/2, b.z, b.w, b.h, b.d, 'container', T.container, { rep:.5 }); for (const s of [-1, 1]) cubo(I, b.x + s * (b.w/2 + .01), b.h/2, b.z, .06, b.h * .9, .06, 'metal', '#8a8a92') }
    else if (b.t === 'caixa') for (let y = 0; y < b.h - .1; y += 1.15) cubo(I, b.x, y + .575, b.z, b.w, 1.15, b.d, 'caixa', c); else if (b.t === 'barril') des('cil', sc(mv(I, b.x, b.h/2, b.z), b.w, b.h, b.d), 'barril', b.x > 0 ? '#d0483c' : '#3c9a5a');
    else if (b.t === 'pilar') { cubo(I, b.x, b.h/2, b.z, b.w, b.h, b.d, T.parede, c, { rep:.34 }); cubo(I, b.x, 2.9, b.z, b.w + .1, .2, b.d + .1, 'liso', mapa ? '#ffe9a0' : '#8a5a2a', { brilho:mapa }) } else cubo(I, b.x, b.h/2, b.z, b.w, b.h, b.d, 'concreto', c, { rep:.87 });
  }
  gl.depthMask(false); for (const b of manchas) { let M = mv(I, b.x + b.n[0] * .015, b.y + b.n[1] * (.012 + b.k * .00005), b.z + b.n[2] * .015); M = b.n[1] ? rx(M, -Math.PI/2) : ry(M, Math.atan2(b.n[0], b.n[2])); des('placa', sc(rz(M, b.k * 2.4), b.g, b.g, 1), 'mancha', b.cor, { a:.94 }) } gl.depthMask(true);
  for (const k of m.kits) if (k.volta <= 0) { const M = ry(mv(I, k.x, .55 + Math.sin(t * 3) * .1, k.z), t * 1.5); cubo(M, 0, 0, 0, .62, .44, .34, 'kit', '#ffffff', { brilho:.5 }); cubo(M, 0, .26, 0, .2, .08, .08, 'liso', '#444444'); sombra(k.x, k.z, .8) }
}
function sombra(x, z, g){ gl.depthMask(false); des('placa', sc(rx(mv(I, x, .02, z), -Math.PI/2), g, g, 1), 'sombra', '#000000', { a:.38 }); gl.depthMask(true) }
// ---------- armas, viradas para +z, com o punho na origem ----------
const ESCURO = '#4a4c58', PRETO = '#2a2b33';
function arma(M, n, cor){
  if (n === 0) { cubo(M, 0, .06, .12, .075, .1, .36, 'metal', '#8a8d9a'); cubo(M, 0, -.05, -.01, .065, .18, .1, 'liso', PRETO); cubo(M, 0, .125, -.03, .03, .03, .04, 'liso', PRETO); cubo(M, 0, .125, .26, .02, .03, .03, 'liso', cor, { brilho:.7 }); cubo(M, 0, .06, .305, .05, .05, .03, 'liso', cor) }
  else if (n === 1) { cubo(M, 0, .05, .14, .09, .12, .5, 'metal', ESCURO); cubo(M, 0, .06, .5, .045, .05, .3, 'metal', '#777a88'); cubo(M, 0, .05, .4, .1, .1, .16, 'liso', PRETO); cubo(M, 0, -.09, -.02, .06, .18, .09, 'liso', PRETO); cubo(rx(mv(M, 0, -.12, .18), .2), 0, 0, 0, .06, .26, .11, 'metal', cor); cubo(M, 0, .03, -.2, .07, .12, .22, 'liso', PRETO); cubo(M, 0, .16, .1, .045, .07, .16, 'liso', PRETO); cubo(M, 0, .06, .655, .06, .06, .04, 'liso', cor) }
  else if (n === 2) { cubo(M, 0, .06, .1, .1, .12, .34, 'metal', '#6a5a4c'); cubo(M, 0, .09, .5, .06, .06, .56, 'metal', '#8a8d9a'); cubo(M, 0, .02, .46, .085, .075, .26, 'caixa', '#e0a060'); cubo(M, 0, -.03, -.18, .08, .15, .3, 'caixa', '#e0a060'); cubo(M, 0, .09, .79, .075, .075, .04, 'liso', cor) }
  else { cubo(M, 0, .1, .22, .2, .2, .8, 'metal', '#5c7a50'); cubo(M, 0, .1, .64, .25, .25, .08, 'liso', cor); cubo(M, 0, .1, -.2, .24, .24, .07, 'liso', PRETO); cubo(M, 0, -.1, .02, .07, .2, .09, 'liso', PRETO); cubo(M, 0, -.06, .34, .07, .16, .08, 'liso', PRETO); cubo(M, .13, .2, .16, .05, .12, .12, 'liso', PRETO); des('bola', sc(mv(M, 0, .1, .69), .19, .19, .19), 'liso', cor) }
}
function faca(M, cor){ cubo(M, 0, -.02, 0, .045, .06, .16, 'liso', PRETO); cubo(M, 0, 0, .09, .03, .12, .03, 'metal', '#999999'); cubo(M, 0, .01, .27, .02, .07, .34, 'metal', '#f0f4ff', { brilho:.3 }); cubo(M, 0, .01, .4, .024, .075, .1, 'liso', cor) }
const escuro = (c, q) => '#' + rgb(c).map(x => Math.round(x * q * 255).toString(16).padStart(2, '0')).join('');
// ---------- soldado ----------
const FARDA = ['#7c93b8', '#b89a6c'];
function soldado(p, i, t, cor, rival, cpu, v){
  const morto = p.estado === 'pintado', q = morto ? Math.min(1, p.t / .45) : 0, corre = Math.min(1, Math.hypot(p.vx, p.vz) / 4), w = p.anda * 2.6, b = p.baixo, pele = !cpu && CARAS[i]?.pele ? '#' + CARAS[i].pele.match(/\d+/g).map(n => (+n).toString(16).padStart(2, '0')).join('') : cpu ? '#8b93a3' : '#d99a6c', farda = FARDA[i];
  if (p.imune > 0 && !morto && Math.floor(t * 12) % 2) return; sombra(p.x, p.z, 1.3 + q);
  let M = ry(mv(I, p.x, 0, p.z), p.yaw); if (morto) M = rx(mv(M, 0, .16 * q, -.2 * q), -1.5 * q * (1 + Math.sin(Math.min(1, p.t * 2.2) * 9) * .06 * (1 - Math.min(1, p.t))));
  const bal = Math.abs(Math.sin(w)) * .05 * corre, quad = .92 - b * .42 + bal;
  for (const s of [-1, 1]) { const a = Math.sin(w) * s * .75 * corre + b * -1.25 * (s > 0 ? 1 : .35), j = Math.max(0, -Math.cos(w) * s) * .9 * corre + b * (s > 0 ? 1.45 : 1.75); let C = rx(mv(M, s * .14, quad, 0), a - (morto ? s * .25 : 0)); cubo(C, 0, -.22, 0, .21, .48, .24, 'farda', farda, { rep:2.2 }); C = rx(mv(C, 0, -.44, 0), j); cubo(C, 0, -.2, 0, .18, .42, .2, 'farda', escuro(farda, .85), { rep:2.2 }); cubo(C, 0, -.06, .1, .17, .16, .06, 'liso', PRETO); cubo(C, 0, -.42, .05, .2, .13, .32, 'liso', '#2b221c') }
  let T = rx(mv(M, 0, quad, 0), .06 + corre * .08 + b * .22); cubo(T, 0, .04, 0, .42, .18, .27, 'liso', '#3a3328'); cubo(T, 0, .34, 0, .48, .5, .28, 'farda', farda, { rep:2.2 }); cubo(T, 0, .36, .012, .52, .4, .34, 'colete', cor); cubo(T, 0, .4, -.24, .34, .36, .16, 'farda', escuro(farda, .7), { rep:2.2 }); for (const s of [-1, 1]) cubo(T, s * .3, .5, 0, .16, .18, .22, 'liso', escuro(cor, .8));
  for (const k of p.pingos ?? []) cubo(T, k[0], k[1], k[2] > 0 ? .19 : -.33, k[3], k[3], .015, 'mancha', rival); // tinta que grudou nele
  const mira = morto ? .5 : p.my + p.coice * .06, F = morto ? 1.2 : 0, R = p.rec > 0 ? Math.sin(p.rec * 9) * .25 - .3 : 0, fc = p.faca > 0 ? Math.sin((.5 - p.faca) / .5 * 3.14) : 0;
  let A = rx(mv(T, 0, .5, 0), -mira - .06 - b * .22 + R + F); const G = mv(A, -.1, -.1, .42 + fc * .3 - p.coice * .05);
  for (const s of [-1, 1]) { let B = rx(ry(mv(A, s * .29, 0, .02), s * -.5), -1.3); cubo(B, 0, -.22, 0, .14, .46, .15, 'farda', farda, { rep:2.2 }); cubo(B, 0, -.5, 0, .13, .14, .14, 'liso', '#2c2c33') }
  if (!morto) { if (fc) faca(G, rival === cor ? '#ffffff' : cor); else arma(G, p.arma, cor); if (p.coice > .55) { const f = .45 + sorte(t * 60 | 0) * .3; des('placa', sc(rz(mv(G, 0, .08, [.38, .74, .86, .8][p.arma]), t * 40), f, f, 1), 'fogo', cor, { brilho:1 }) } }
  // cabeça grande, com a careta do jogador
  const H = ry(rx(mv(T, 0, .86, .02), -.06 - b * .2 - mira * .5 + (morto ? -.3 : 0)), Math.sin(t * 1.3 + i) * .05), pose = morto || p.dor > 0 ? 'dor' : p.coice > .3 || fc ? 'grito' : v ? 'vence' : 'normal'; cubo(H, 0, -.2, 0, .18, .16, .18, 'liso', pele); cubo(H, 0, .06, 0, .44, .5, .42, 'liso', pele);
  const c = !cpu && cara(i, pose); if (c) { const n = 'cara' + i + pose; if (tex[n]?.fonte !== c) textura(n, c); des('placa', sc(mv(H, 0, .035, .216), .66, .66, 1), n, '#ffffff', { brilho:.45 }) } else if (cpu) cubo(H, 0, .05, .02, .46, .46, .42, 'robo', '#ffffff', { brilho:.2 }); else for (const s of [-1, 1]) cubo(H, s * .1, .08, .215, .07, .09, .02, 'liso', '#1a1420');
  cubo(H, 0, .3, -.02, .54, .2, .54, 'farda', escuro(cor, .8), { rep:2 }); cubo(H, 0, .22, .02, .58, .05, .62, 'liso', escuro(cor, .55)); cubo(H, 0, .06, -.2, .5, .34, .1, 'liso', escuro(cor, .6)); for (const s of [-1, 1]) cubo(H, s * .24, .06, 0, .05, .3, .12, 'liso', escuro(cor, .6));
}
// ---------- visão de cada jogador ----------
// vistas: [{ quem, x, w }] em pixels da tela pequena; ef = { manchas, cacos, bolas }
export function desenhar3D(m, vistas, larg, alt, mapa, t, cores, cpu, ef){
  if (tela.width !== larg || tela.height !== alt) { tela.width = larg; tela.height = alt } ligada = null;
  gl.enable(gl.SCISSOR_TEST); gl.uniform1i(L.s, 0);
  for (const v of vistas) {
    const p = m.p[v.quem], o = m.p[1 - v.quem]; gl.viewport(v.x, 0, v.w, alt); gl.scissor(v.x, 0, v.w, alt); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const asp = v.w / alt, fy = Math.min(1.25, 2 * Math.atan(Math.tan(.62) / Math.max(asp, .8) * (asp > 1.2 ? 1.25 : 1))), morto = p.estado === 'pintado', bal = Math.sin(p.anda * 2.6) * .035; let cam;
    if (morto) { const a = p.yaw + .5 + p.t * .25, d = 3.2; cam = camera(Math.max(-LADO + .3, Math.min(LADO - .3, p.x - Math.sin(a) * d)), 2.5, Math.max(-LADO + .3, Math.min(LADO - .3, p.z - Math.cos(a) * d)), a, -.42) } // vê a si mesmo caído
    else cam = camera(p.x, olho(p) + Math.abs(bal), p.z, p.yaw - p.mx * .35, p.my * .35 + p.coice * .012, (v.treme || 0) * Math.sin(t * 60) * .04 - (p.vx * -Math.cos(p.yaw) + p.vz * Math.sin(p.yaw)) * .004);
    v.VP = VP = mul(persp(fy, asp, .06, 160), cam); gl.uniformMatrix4fv(L.vp, false, VP); v.fy = fy; v.asp = asp;
    cenario(mapa, m, t, ef.manchas); soldado(o, 1 - v.quem, t, cores[1 - v.quem], cores[v.quem], cpu[1 - v.quem], m.fim === 1 - v.quem); if (morto) soldado(p, v.quem, t, cores[v.quem], cores[1 - v.quem], cpu[v.quem]);
    for (const b of m.balas) { const r = ARMAS[b.arma].raio ? .34 : .13; des('bola', sc(mv(I, b.x, b.y, b.z), r, r, r), 'liso', cores[b.dono], { brilho:.75 }) }
    for (const c of ef.cacos) if (Math.hypot(c.x - p.x, c.z - p.z) > 1.7 || morto) des('cubo', sc(ry(mv(I, c.x, c.y, c.z), c.a), c.g, c.g, c.g), 'liso', c.cor, { brilho:.45 });
    if (!morto) { // a própria arma, por cima de tudo
      gl.clear(gl.DEPTH_BUFFER_BIT); VP = persp(1, asp, .02, 20); gl.uniformMatrix4fv(L.vp, false, VP); gl.uniform1f(L.longe, 1e6); const cor = cores[v.quem], fc = p.faca > 0 ? Math.sin((.5 - p.faca) / .5 * 3.14) : 0, R = p.rec > 0 ? Math.sin(Math.min(1, (ARMAS[p.arma].rec - p.rec) * 4, p.rec * 4) * 1.57) : Math.max(0, p.espera > .3 && ARMAS[p.arma].cad < .3 ? .6 : 0);
      let M = ry(mv(I, Math.min(.27, asp * .26) + bal * .4 + p.mx * .1, -.27 - Math.abs(bal) * .3 - R * .16 + p.my * .1, -.62 + p.coice * .05), Math.PI); M = rx(ry(M, -p.mx * .8 - .04), -p.my * .8 - p.coice * .07 + R * .55); M = rz(M, R * .5); const manga = FARDA[v.quem];
      if (p.arma === 3 && !fc) M = sc(mv(M, .02, -.03, .1), .62, .62, .62);
      if (fc) { let F = ry(rx(mv(M, .1 + fc * .2, .06 + fc * .05, fc * .3), -.35 + fc * .5), .4 - fc * .7); faca(F, cor); cubo(F, 0, -.03, -.03, .1, .1, .12, 'liso', '#33333c'); cubo(F, .03, -.09, -.28, .12, .13, .42, 'farda', manga, { rep:4 }) }
      else { arma(M, p.arma, cor); cubo(M, 0, -.07, -.01, .095, .13, .13, 'liso', '#33333c'); cubo(rx(mv(M, -.03, -.13, -.2), -.35), 0, 0, 0, .13, .13, .42, 'farda', manga, { rep:4 });
        if (p.arma) { const y = p.rec > 0 ? -.2 * Math.abs(Math.sin(p.rec * 5)) : 0, z = [0, .4, .46, .34][p.arma]; cubo(M, .01, -.02 + y, z, .11, .1, .13, 'liso', '#33333c'); cubo(ry(rx(mv(M, .1, -.12 + y, z - .19), -.4), -.45), 0, 0, 0, .12, .12, .4, 'farda', manga, { rep:4 }) }
        if (p.coice > .55) { const f = .3 + sorte(t * 60 | 0) * .25; des('placa', sc(rz(mv(M, 0, .08, [.36, .72, .84, .78][p.arma]), t * 40), f, f, 1), 'fogo', cor, { brilho:1 }); des('placa', sc(rz(ry(mv(M, 0, .08, [.36, .72, .84, .78][p.arma]), Math.PI), t * 40), f, f, 1), 'fogo', cor, { brilho:1 }) } }
    }
    VP = v.VP;
  }
  gl.disable(gl.SCISSOR_TEST); return tela;
}
export function projetar(v, x, y, z){ const M = v.VP; if (!M) return null; const w = M[3]*x + M[7]*y + M[11]*z + M[15]; if (w < .1) return null; return { x:((M[0]*x + M[4]*y + M[8]*z + M[12]) / w + 1) / 2, y:(1 - (M[1]*x + M[5]*y + M[9]*z + M[13]) / w) / 2, w } }
// posição da mira na tela (0..1), a partir da câmera que acompanha um pouco a mão
export const miraNaTela = (v, p) => ({ x:.5 + Math.tan(p.mx * .65) / Math.tan(v.fy / 2) / v.asp / 2, y:.5 - Math.tan(p.my * .65) / Math.tan(v.fy / 2) / 2 });
