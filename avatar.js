// Personagem parecido com a pessoa, para o jogo a distância. A câmera mede o rosto aqui mesmo e sobram uns vinte números
// (proporções, tom de pele, cabelo); só eles viajam. Cada aparelho desenha o boneco a partir deles: nenhuma foto é enviada.
import { analisar } from './caretas.js';
import { motorVisao } from './carrega.js';
import { ImageSegmenter } from './vendor/vision_bundle.mjs';
export const AVATARES = [null, null, null, null]; // por jogador da partida: { t:características, normal, grito, dor, vence, retrato }
export const CABELOS = ['Bald', 'Short', 'Spiky', 'Curly', 'Long', 'Ponytail'], BARBAS = ['None', 'Stubble', 'Mustache', 'Full'], OCULOS = ['None', 'Square', 'Round', 'Shades'];
const N = 48, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rgb = c => [1,3,5].map(i => parseInt(c.slice(i, i+2), 16)), hex = v => '#' + v.map(x => lim(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('');
// medida média de um rosto e limites; o desenho exagera um pouco a diferença, como numa caricatura
const MEDIDAS = { larg:[.79,.7,.92], mandibula:[.8,.7,.92], olhoL:[.165,.13,.21], olhoA:[.05,.022,.085], olhoD:[.36,.31,.42], sobrA:[.12,.07,.18], sobrG:[0,-.35,.35], narizL:[.235,.17,.32], narizC:[.33,.26,.4], bocaL:[.32,.24,.42], labio:[.12,.05,.2] };
const COR = /^#[0-9a-f]{6}$/;
// Tudo o que chega pela internet passa por aqui
export function limpar(o){
  if (!o || typeof o !== 'object') return null; const r = {}; for (const [k, [m, a, b]] of Object.entries(MEDIDAS)) r[k] = Number.isFinite(o[k]) ? lim(o[k], a, b) : m;
  r.pele = COR.test(o.pele) ? o.pele : '#d99a6c'; r.corCabelo = COR.test(o.corCabelo) ? o.corCabelo : '#4a2c1a'; for (const [k, l] of [['cabelo', CABELOS], ['barba', BARBAS], ['oculos', OCULOS]]) r[k] = Number.isInteger(o[k]) && l[o[k]] ? o[k] : k === 'cabelo' ? 1 : 0;
  for (const [k, p] of [['volume', .3], ['franja', .3], ['compr', 0], ['risca', 0], ['sobr', 1]]) r[k] = Number.isFinite(o[k]) ? lim(o[k], k === 'risca' ? -1 : 0, k === 'sobr' ? 2 : 1) : p; return r;
}
// ---------- leitura do rosto ----------
let seg = null; const segmentador = () => seg ??= (async () => { const r = await fetch('./vendor/hair_segmenter.tflite'); if (!r.ok) throw Error('hair model'); return ImageSegmenter.createFromOptions(await motorVisao(), { baseOptions:{ modelAssetBuffer:new Uint8Array(await r.arrayBuffer()), delegate:'CPU' }, runningMode:'IMAGE', outputCategoryMask:true, outputConfidenceMasks:false }) })().catch(e => { console.warn(e); return null });
const mediana = l => [...l].sort((a, b) => a - b)[l.length >> 1];
function lerCabelo(video, l, s){ // máscara do cabelo num quadro alinhado ao rosto: a testa fica em v = -.5 e o queixo em v = .5
  const T = 256, E = T / 2.6, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently:true }), h = dist(l[10], l[152]), cx = (l[10].x + l[152].x) / 2, cy = (l[10].y + l[152].y) / 2, e = E / h, V0 = T * .46;
  g.fillStyle = '#777'; g.fillRect(0, 0, T, T); g.translate(T / 2, V0); g.rotate(-Math.atan2(l[263].y - l[33].y, l[263].x - l[33].x)); g.scale(e, e); g.translate(-cx, -cy); g.drawImage(video, 0, 0);
  const r = s.segment(c), m = r.categoryMask.getAsUint8Array(), W = r.categoryMask.width, H = r.categoryMask.height, im = g.getImageData(0, 0, T, T).data, cores = []; let max = 0; for (const v of m) if (v > max) max = v;
  const tem = (u, v) => { const x = Math.round((T/2 + u * E) / T * W), y = Math.round((V0 + v * E) / T * H); return x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] > 0 }, area = (u0, u1, v0, v1) => { let n = 0, q = 0; for (let u = u0; u <= u1; u += .02) for (let v = v0; v <= v1; v += .02) { q++; if (tem(u, v)) n++ } return n / q };
  for (let y = 0; y < T; y += 3) for (let x = 0; x < T; x += 3) if (max && m[(y / T * H | 0) * W + (x / T * W | 0)] > 0) { const i = (y * T + x) * 4; cores.push([im[i], im[i+1], im[i+2]]) }
  const q = { topo:0, franja:area(-.24, .24, -.46, -.3), esq:area(-.24, -.04, -.48, -.34), dir:area(.04, .24, -.48, -.34), volume:0, compr:-.2, cor:null }; r.close?.();
  for (let v = -.5; v > -1.1; v -= .02) { const a = area(-.15, .15, v, v); q.topo = Math.max(q.topo, a); if (a > .5) q.volume = -.5 - v } for (let v = -.2; v < 1.1; v += .04) if (area(-.62, -.36, v, v) > .16 || area(.36, .62, v, v) > .16) q.compr = v; else if (v > q.compr + .13) break;
  if (cores.length > 60) q.cor = [0,1,2].map(k => mediana(cores.map(p => p[k]))); return q;
}
export class Leitor { // junta alguns quadros de frente e de boca fechada e devolve as características
  constructor(){ this.l = []; this.ini = 0; this.ocupado = false; this.ultimo = null; segmentador() }
  get parte(){ return Math.min(1, this.l.length / 10) }
  async ler(video, l, agora){ // devolve as características quando termina; antes disso, null
    if (this.ocupado || !l || l === this.ultimo) return null; this.ultimo = l; this.ini ||= agora; const h = dist(l[10], l[152]), giro = dist(l[1], l[234]) / (dist(l[1], l[234]) + dist(l[1], l[454])), paciente = agora - this.ini < 5000;
    if (paciente && (giro < .36 || giro > .64 || dist(l[13], l[14]) / h > .05)) return null; const m = (a, b) => dist(l[a], l[b]) / h, sob = (d, f) => Math.atan2((l[d].y - l[f].y) / h, Math.abs(l[d].x - l[f].x) / h);
    this.l.push({ larg:m(234, 454), mandibula:dist(l[172], l[397]) / dist(l[234], l[454]), olhoL:(m(33, 133) + m(263, 362)) / 2, olhoA:(m(159, 145) + m(386, 374)) / 2, olhoD:(m(33, 263) + m(133, 362)) / 2, sobrA:(m(105, 159) + m(334, 386)) / 2, sobrG:(sob(107, 70) + sob(336, 300)) / 2, narizL:m(129, 358), narizC:m(168, 2), bocaL:m(61, 291), labio:m(0, 17) - m(13, 14) });
    if (this.l.length < 10) return null; this.ocupado = true; const r = {}; for (const k in MEDIDAS) r[k] = mediana(this.l.map(q => q[k])); const cor = analisar(video, l, .96); Object.assign(r, { pele:cor.pele, corCabelo:cor.cabelo, sobr:cor.sobr, barba:cor.barba > .75 ? 3 : cor.barba > .4 ? 1 : 0, cabelo:1, oculos:0 });
    try { const s = await segmentador(), q = s && lerCabelo(video, l, s); if (q) { const careca = q.topo < .4 && q.franja < .1; Object.assign(r, { volume:lim(q.volume / .45, 0, 1), franja:lim(q.franja * 1.3, 0, 1), risca:lim((q.dir - q.esq) * 1.6, -1, 1), compr:lim((q.compr - .1) / .7, 0, 1), cabelo:careca ? 0 : q.compr > .36 ? 4 : 1 }); if (q.cor && !careca) { const L = Math.max(...q.cor), k = L < 40 ? 46 / Math.max(12, L) : 1.12, M = (q.cor[0] + q.cor[1] + q.cor[2]) / 3; r.corCabelo = hex(q.cor.map(x => (M + (x - M) * 1.35) * k)) } } } catch (e) { console.warn(e) }
    return limpar(r);
  }
}
// ---------- desenho: 48 x 48, em pixel art ----------
const tom = (c, q) => hex(rgb(c).map(x => q > 1 ? x + (255 - x) * (q - 1) : x * q));
export function desenhar(t, pose = 'normal', pescoco = true){
  const px = Array.from({ length:N * N }, () => null), poe = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) px[y * N + x] = c }, caixa = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) poe(x + i, y + j, c) }, cada = f => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = f(x, y, x - 23.5, y - 26); if (c) px[y * N + x] = c } };
  const car = (k, f = 1.7) => { const [m, a, b] = MEDIDAS[k]; return lim((t[k] - m) / ((b - a) / 2) * f, -1.2, 1.2) }; // -1 a 1, exagerado
  const P = [tom(t.pele, 1.22), t.pele, tom(t.pele, .8), tom(t.pele, .58)], C = [tom(t.corCabelo, 1.25), t.corCabelo, tom(t.corCabelo, .68), tom(t.corCabelo, .45)], TRACO = tom(t.pele, .26), pelo = tom(t.corCabelo, .62);
  const wx = 12.4 + car('larg') * 1.9, hy = 16, mand = .62 + car('mandibula') * .2, vol = 1.5 + t.volume * 5, est = t.cabelo, longo = est === 4;
  const lado = dy => { const q = Math.abs(dy) / hy; if (q >= 1) return -1; return dy < 0 ? wx * Math.sqrt(1 - q ** 2.6) : wx * (1 - (1 - mand) * q ** 1.7) * Math.sqrt(1 - q ** 5) };
  // cabelo de trás
  if (longo) { const fim = 14 + t.compr * 7; cada((x, y, dx, dy) => dy > -12 && dy < fim && Math.abs(dx) < wx + 3.4 - Math.max(0, dy - fim + 4) * .6 ? C[Math.abs(dx) > wx + 1.5 && dx < 0 ? 1 : (x * 3 + (y >> 2)) % 5 ? 2 : 3] : null) }
  if (est === 5) cada((x, y, dx, dy) => ((dx - wx - 4) / 4) ** 2 + ((dy + 1 - (dx - wx) * .5) / 11) ** 2 < 1 ? C[dx < wx + 4 ? 1 : 2] : null);
  if (pescoco) { cada((x, y, dx) => y > 38 && Math.abs(dx) < 6 ? P[y < 43 ? 3 : 2] : null) }
  for (const s of [-1, 1]) cada((x, y, dx, dy) => { const a = (dx - s * (wx + .4)) / 2.6, b = (dy + .5) / 3.6; return a*a + b*b < 1 ? P[a*a + b*b < .3 ? 3 : s < 0 ? 1 : 2] : null }); // orelhas
  cada((x, y, dx, dy) => { const w = lado(dy); if (Math.abs(dx) >= w) return null; const l = dx / wx * .62 + dy / hy * .42; return P[l < -.52 ? 0 : l > .5 ? 2 : 1] });
  // barba
  const bocaY = 10 + car('narizC') * .8, bw = 4.6 + car('bocaL') * 1.6; if (t.barba) cada((x, y, dx, dy) => { const w = lado(dy); if (Math.abs(dx) >= w) return null; const bigode = dy > bocaY - 3.4 && dy < bocaY - .8 && Math.abs(dx) < bw + 1.4, cheia = dy > 3 && (Math.abs(dx) > wx * .74 || dy > bocaY + 2.4 || Math.abs(dx) > bw + 1.6 && dy > bocaY - 3); if (t.barba === 2 ? bigode : bigode || cheia) return t.barba === 1 ? (x + y) % 2 ? tom(t.pele, .66) : null : C[(x + y * 2) % 5 ? 2 : 3]; return null });
  // olhos e sobrancelhas
  const ex = 5.7 + car('olhoD') * 1.1, ow = Math.round(5 + car('olhoL') * 1), fecha = pose === 'dor', oh = fecha ? 1 : Math.round(lim(3.6 + car('olhoA') * 1.4 + (pose === 'grito' ? 1 : 0), 2, 6)), oy = 24;
  for (const s of [-1, 1]) {
    const cx = Math.round(23.5 + s * ex), x0 = cx - (ow >> 1); if (fecha) { for (let i = 0; i < ow; i++) poe(x0 + i, oy + (s < 0 ? i : ow - 1 - i) * .4, TRACO); for (let i = 1; i < ow; i++) poe(x0 + i, oy + 3 - (s < 0 ? i : ow - 1 - i) * .4, TRACO) }
    else if (pose === 'vence') { for (let i = 0; i < ow; i++) poe(x0 + i, oy + 1 - Math.round(Math.sin((i + .5) / ow * 3.14) * 2), TRACO) }
    else { caixa(x0, oy - (oh >> 1), ow, oh, '#fffaf2'); caixa(x0, oy - (oh >> 1) - 1, ow, 1, TRACO); caixa(cx - 1, oy - (oh >> 1), 3, oh, '#3a2418'); poe(cx, oy - (oh >> 1), '#ffffff'); poe(cx, oy, '#120a0a'); caixa(x0 + 1, oy + oh - (oh >> 1), ow - 2, 1, P[2]) }
    const g = car('sobrG', 1.4) * .22 + (pose === 'grito' ? .34 : pose === 'dor' ? -.35 : 0), sy = oy - (oh >> 1) - 3 - Math.round(car('sobrA') * 1.2) - (pose === 'vence' ? 1 : 0), sg = t.sobr > 1.12 ? 2 : 1; for (let i = -1; i < ow + 1; i++) { const longe = s < 0 ? ow - i : i + 1; for (let j = 0; j < sg; j++) poe(x0 + i, sy + j - Math.round((longe - ow / 2) * g), pelo) }
  }
  // nariz e boca
  const nw = Math.round(2.4 + car('narizL') * 1.1), ny = 30 + Math.round(car('narizC') * 1.4); caixa(24, 25, 1, ny - 26, P[2]); for (let i = -nw; i <= nw; i++) poe(23.5 + i, ny, P[Math.abs(i) === nw ? 3 : 2]); caixa(23, ny - 2, 2, 1, P[0]); poe(23.5 - nw + 1, ny, P[3]); poe(23.5 + nw - 1, ny, P[3]);
  const by = Math.round(26 + bocaY), w = Math.round(bw), lg = 1 + (car('labio') > .25) + (car('labio') > .95), LAB = hex(rgb(t.pele).map((x, i) => x * [.86, .52, .52][i]));
  if (pose === 'grito') { cada((x, y, dx) => (dx / (w * .95)) ** 2 + ((y - by) / 4.4) ** 2 < 1 ? (dx / (w * .95 - 1)) ** 2 + ((y - by) / 3.3) ** 2 < 1 ? y < by - 1 ? '#ffffff' : y > by + 1 ? '#e0566a' : '#4a0f1a' : LAB : null) }
  else if (pose === 'vence') { for (let i = -w - 1; i <= w + 1; i++) { const c = Math.round((1 - (i / (w + 1)) ** 2) * 3); for (let j = 0; j <= c; j++) poe(23.5 + i, by - 2 + j, j === c ? LAB : '#ffffff'); poe(23.5 + i, by - 2, TRACO) } }
  else if (pose === 'dor') { for (let i = -w; i <= w; i++) { poe(23.5 + i, by + (Math.abs(i) % 2), TRACO); poe(23.5 + i, by + 1 - (Math.abs(i) % 2), '#ffffff') } }
  else { for (let i = -w; i <= w; i++) { poe(23.5 + i, by - (Math.abs(i) === w ? 1 : 0), tom(LAB, .55)); if (Math.abs(i) < w - 1) { if (lg > 1) poe(23.5 + i, by - 1, LAB); for (let j = 1; j < lg + (lg === 1 ? 1 : 0); j++) poe(23.5 + i, by + j, LAB) } } }
  // cabelo da frente
  if (est) { const linha = (dx, x) => { const lado1 = Math.abs(dx) / wx, risca = t.risca * 5; return -hy + 3.4 + t.franja * 5.5 - Math.max(0, 1 - Math.abs(dx - risca) / 5) * 2.4 + lado1 ** 3 * 4 + (est === 2 ? (x % 4 < 2 ? 1.6 : -.6) : est === 3 ? Math.sin(x * 1.5) * 1.1 : (x % 5 ? 0 : 1)) };
    cada((x, y, dx, dy) => { const a = Math.atan2(dy + 5, dx), onda = est === 2 ? Math.abs(((a * 2.4 + 20) % 1) - .5) * 6 : est === 3 ? Math.sin(a * 13) * .9 + 1.2 : 0, R = ((dx / (wx + 1.6 + (est === 3 ? 1.4 : 0) + onda * .5)) ** 2 + ((dy + 5) / (11.4 + vol + onda)) ** 2) < 1, borda = Math.abs(dx) > wx - 1.7, desce = longo ? 13 : est === 3 ? 0 : -2;
      if (!(R && dy < linha(dx, x) || borda && Math.abs(dx) < wx + (longo ? 3.4 : 1.3) && dy > -9 && dy < desce)) return null; const l = dx / wx * .5 + (dy + 14) / 14; return C[est === 3 ? (x * 7 + y * 5) % 6 < 2 ? 0 : (x + y) % 3 ? 1 : 2 : l < -.32 && (x + (y >> 1)) % 6 > 1 ? 0 : l > .55 || (x + (y >> 2)) % 6 === 0 ? 2 : 1] }) }
  // óculos
  if (t.oculos) { const M = '#1c1c28', r = Math.max(4, (ow >> 1) + 2); for (const s of [-1, 1]) { const cx = Math.round(23.5 + s * ex); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = t.oculos === 2 ? Math.hypot(x, y) : Math.max(Math.abs(x), Math.abs(y) * 1.35); if (d <= r && d > r - 1.1) poe(cx + x, oy + y, M); else if (d <= r - 1 && t.oculos === 3) poe(cx + x, oy + y, x + y < -2 ? '#4a5a7a' : '#1a2030') } for (let x = r; x < wx - ex + 1; x++) poe(cx + s * x, oy - 1, M) } caixa(23, oy - 1, 2, 1, M); if (ex - r > 1) caixa(23.5 - ex + r, oy - 1, 2 * (ex - r) + 1, 1, M) }
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = px[y * N + x], vaz = (a, b) => a < 0 || b < 0 || a >= N || b >= N ? false : !px[b * N + a]; if (!q) continue; g.fillStyle = vaz(x-1, y) || vaz(x+1, y) || vaz(x, y-1) || vaz(x, y+1) ? '#1c1018' : q; g.fillRect(x, y, 1, 1) } return c;
}
export function montarAvatar(o){ const t = limpar(o); if (!t) return null; const r = { t, retrato:desenhar(t) }; for (const p of ['normal', 'grito', 'dor', 'vence']) r[p] = desenhar(t, p, false); return r }
// ---------- tela de criação ----------
export let meu = null; // características deste jogador, só na memória
const PELES = ['#ffdcc4', '#f2bf9a', '#d99a6c', '#b87746', '#8a5531', '#5c3722'], TINTAS = ['#1d1717', '#4a2c1a', '#7a4a26', '#b0582a', '#dcb050', '#b9b9c2', '#e0457a', '#3f8fe0'];
let fechar = null; export const fecharEditor = () => fechar?.();
const espera = ms => new Promise(r => setTimeout(r, ms));
export async function criarPersonagem(video, rostos, bip = () => {}, editar = false){
  fechar?.(); await document.fonts.load('8px "Press Start 2P"').catch(() => {});
  const el = document.createElement('div'); el.id = 'cabine'; el.className = 'feitio';
  el.innerHTML = `<p class="titulo"></p><div class="fotos"><canvas class="eu" width="64" height="64"></canvas><canvas class="boneco" width="48" height="48" role="img" aria-label="Your character"></canvas></div><p class="conta" role="status"></p><div class="ajustes" hidden></div><div class="fim" hidden><button class="ok">That's me!</button><button class="denovo">Scan again</button></div><p class="nota">Only this drawing goes online. Your photo never does.</p>`; document.body.append(el);
  const q = s => el.querySelector(s), ge = q('.eu').getContext('2d'), gb = q('.boneco').getContext('2d'), pinta = (p = 'normal') => { gb.clearRect(0, 0, N, N); gb.drawImage(desenhar(meu, p), 0, 0) }, vivo = () => el.isConnected;
  const ler = async () => { // mostra a câmera em pixels grandes enquanto mede; sem rosto, começa com um personagem comum
    q('.titulo').textContent = 'Making your character!'; q('.ajustes').hidden = q('.fim').hidden = true; q('.eu').hidden = false; gb.clearRect(0, 0, N, N); const L = new Leitor(), ini = performance.now(); let t = null, quadro = -1, alvo = null;
    while (vivo() && !t && performance.now() - ini < 14000) {
      if (video.currentTime !== quadro) { quadro = video.currentTime; const l = rostos.ler(video, 0); if (l) { const s = dist(l[10], l[152]) * 1.8, c = { x:(l[10].x + l[152].x) / 2, y:(l[10].y + l[152].y) / 2, s }; if (alvo) for (const k in c) alvo[k] += (c[k] - alvo[k]) * .3; else alvo = c; t = await L.ler(video, l, performance.now()) }
        const a = alvo ?? { x:video.videoWidth / 2, y:video.videoHeight / 2, s:video.videoHeight }; ge.save(); ge.fillStyle = '#0c0a28'; ge.fillRect(0, 0, 64, 64); ge.translate(64, 0); ge.scale(-1, 1); ge.drawImage(video, a.x - a.s/2, a.y - a.s/2, a.s, a.s, 0, 0, 64, 64); ge.restore();
        q('.conta').textContent = l || L.parte ? `Look at the camera ${Math.round(L.parte * 100)}%` : 'Show your face' }
      await new Promise(requestAnimationFrame);
    }
    if (!vivo()) return; q('.conta').textContent = ''; meu = t ?? limpar({}); bip(0); for (const p of ['grito', 'dor', 'vence', 'normal']) { if (!vivo()) return; pinta(p); await espera(330) }
  };
  const ajustar = () => {
    q('.titulo').textContent = 'Is it you?'; q('.eu').hidden = true; const caixa = q('.ajustes'), peles = [meu.pele, ...PELES.filter(c => c !== meu.pele)], tintas = [meu.corCabelo, ...TINTAS.filter(c => c !== meu.corCabelo)]; caixa.replaceChildren(); caixa.hidden = q('.fim').hidden = false;
    for (const [nome, k, lista] of [['Hair', 'cabelo', CABELOS], ['Hair color', 'corCabelo', tintas], ['Skin', 'pele', peles], ['Beard', 'barba', BARBAS], ['Glasses', 'oculos', OCULOS]]) {
      const b = document.createElement('button'), cor = lista === peles || lista === tintas; const mostra = () => { b.textContent = cor ? nome + ' ' : `${nome}: ${lista[meu[k]]}`; if (cor) { const s = document.createElement('i'); s.style.background = meu[k]; b.append(s) } }; mostra();
      b.onclick = () => { meu = { ...meu, [k]:cor ? lista[(lista.indexOf(meu[k]) + 1) % lista.length] : (meu[k] + 1) % lista.length }; if (k === 'cabelo' && meu.cabelo === 4) meu.compr = Math.max(.5, meu.compr); mostra(); pinta(); bip(1) }; caixa.append(b);
    }
  };
  await new Promise(async pronto => {
    fechar = () => { fechar = null; el.remove(); pronto() }; q('.ok').onclick = () => { bip(0); fechar?.() }; q('.denovo').onclick = async () => { await ler(); if (vivo()) ajustar() };
    if (!editar || !meu) await ler(); if (vivo()) { pinta(); ajustar() }
  });
  meu ??= limpar({}); return meu;
}
