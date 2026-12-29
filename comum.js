// O que os três jogos dividem: nomes, texto de fliperama e a cabine de fotos.
import { icone } from './icones.js';
import { CARAS, TRACOS, analisar, recortar, previa, montar } from './caretas.js';
export const NOMES = ['Player 1', 'Player 2']; // esquerda, direita
export const FOTOS = [null, null];             // só na memória: somem ao fechar ou recarregar a página
export const ROSTOS = [null, null];            // só o rosto, nítido: vira a bolinha
const CORES = ['#29adff', '#ffa300'], PX = 64;
try { localStorage.removeItem('jogos-nomes') } catch {}

// A tela é desenhada em baixa resolução e ampliada; k = quantos pixels reais vale cada "pixelzão".
export const pixelao = altura => Math.max(1, altura / 360);

// No meio do texto, :nome: vira o ícone de mesmo nome (icones.js)
export function texto(g, k, s, x, y, tam, cor, al, max){
  const partes = String(s).split(/(:[a-z]+:)/).filter(Boolean).map(p => /^:[a-z]+:$/.test(p) ? { i:p.slice(1, -1) } : { s:p.toUpperCase() });
  let n = Math.max(1, Math.round(tam * .62 / k / 8)), larg; // a fonte só fica nítida em múltiplos de 8
  const lado = () => Math.round(n * 12 + 3) * k, medir = () => { g.font = `${n * 8 * k}px "Press Start 2P",monospace`; larg = 0; for (const p of partes) larg += p.l = p.i ? lado() : g.measureText(p.s).width; return larg };
  max ??= g.canvas.width * k; while (medir() > max && n > 1) n--;
  if (larg > max && /\S \S/.test(s)) { const t = String(s), m = t.length / 2; let c = -1; for (let i = t.indexOf(' '); i >= 0; i = t.indexOf(' ', i + 1)) if (Math.abs(i - m) < Math.abs(c - m)) c = i; if (c > 0) { const h = 7 * k; texto(g, k, t.slice(0, c), x, y - h, tam, cor, al, max); texto(g, k, t.slice(c + 1), x, y + h, tam, cor, al, max); return } } // tela estreita: duas linhas
  const reto = v => Math.round(v / k) * k;
  x = reto(al === 'center' ? x - larg / 2 : al === 'right' ? x - larg : x); const meio = y; y = reto(y + n * 4 * k);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; g.miterLimit = 2; g.lineWidth = 2 * k * Math.min(n, 3); g.strokeStyle = '#0c0a28'; g.fillStyle = cor;
  for (const p of partes) { if (p.i) icone(g, p.i, x + p.l / 2, meio, p.l); else { g.strokeText(p.s, x, y); g.fillText(p.s, x, y) } x += p.l }
}
export function icones(g, s, x, y, t){ const ns = s.match(/[a-z]+/g), l = t * 1.2; ns.forEach((nome, i) => icone(g, nome, x + (i - (ns.length - 1) / 2) * l * 1.02, y, l)) } // ':cima::punho:' lado a lado

export function foto(g, i, x, y, s){ // retrato com moldura
  const b = Math.max(2, s * .06);
  g.fillStyle = CORES[i]; g.fillRect(x - b, y - b, s + 2*b, s + 2*b);
  if (!FOTOS[i]) { g.fillStyle = '#0c0a28'; g.fillRect(x, y, s, s); return }
  g.imageSmoothingEnabled = false; g.drawImage(FOTOS[i], x, y, s, s); g.imageSmoothingEnabled = true;
}

// Recorta, espelha e reduz as cores, como um videogame antigo faria
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function retrato(g, video, q){
  g.save(); g.fillStyle = '#0c0a28'; g.fillRect(0, 0, PX, PX); g.translate(PX, 0); g.scale(-1, 1);
  g.drawImage(video, q.x - q.s/2, q.y - q.s/2, q.s, q.s, 0, 0, PX, PX); g.restore();
  const img = g.getImageData(0, 0, PX, PX), d = img.data;
  for (let p = 0; p < PX * PX; p++) {
    const ruido = (BAYER[(p % PX % 4) + 4 * ((p / PX | 0) % 4)] / 16 - .47) * 36;
    for (let c = 0; c < 3; c++) { const v = (d[p*4+c] - 128) * 1.15 + 136 + ruido; d[p*4+c] = Math.max(0, Math.min(5, Math.round(v / 51))) * 51 }
  }
  g.putImageData(img, 0, 0);
}

// Cabine: espera os rostos aparecerem, conta 3-2-1 e fotografa cada careta. Sem rosto, segue o jogo sem foto.
const POSES = { normal:'Brave face!', grito:'Mouth wide open!', dor:'Ouch face!', vence:'Champion face!' };
export async function fotografar(video, rostos, bip = () => {}, { poses = null, solo = false } = {}){
  await document.fonts.load('8px "Press Start 2P"').catch(() => {});
  const el = document.createElement('div'), quais = solo ? [0] : [0,1]; el.id = 'cabine';
  el.innerHTML = `<p class="titulo">${solo ? 'Your photo!' : 'Player photos!'}</p><div class="fotos">${quais.map(i => `<figure><canvas width="${PX}" height="${PX}"></canvas><figcaption>${NOMES[i]}</figcaption></figure>`).join('')}</div><p class="conta" role="status"></p>`;
  document.body.append(el);
  const telas = [...el.querySelectorAll('canvas')].map(c => c.getContext('2d', { willReadFrequently:true })), conta = el.querySelector('.conta'), titulo = el.querySelector('.titulo');
  const vw = video.videoWidth, vh = video.videoHeight, viu = [false, false], pontos = [null, null], alvo = [0,1].map(i => ({ x: solo ? vw / 2 : vw * (i ? .25 : .75), y: vh / 2, s: Math.min(vw / 2, vh) }));
  const brutos = [{}, {}], refs = [{}, {}], fila = poses ? [...poses] : [null];
  const inicio = performance.now(); let fim = 0, ultimo = -1, numero = 0, mostra = 0;
  await new Promise(pronto => (function quadro(){
    const agora = performance.now(), t = agora - inicio;
    if (video.currentTime !== ultimo) {
      ultimo = video.currentTime;
      for (const i of quais) {
        const l = rostos.ler(video, i);
        if (l) {
          const c = { x:(l[10].x + l[152].x) / 2, y:(l[10].y + l[152].y) / 2, s: Math.hypot(l[10].x - l[152].x, l[10].y - l[152].y) * 1.7 }, f = viu[i] ? .35 : 1;
          for (const k in c) alvo[i][k] += (c[k] - alvo[i][k]) * f;
          viu[i] = true; pontos[i] = l;
        }
        if (agora > mostra) retrato(telas[i], video, alvo[i]);
      }
    }
    const n = viu[0] + viu[1];
    if (!fim && ((n === quais.length && t > 1200) || (n && t > 8000))) fim = agora + (poses ? 3600 : 3000);
    if (!fim && t > 13000) return pronto();
    if (fim) {
      if (poses) titulo.textContent = POSES[fila[0]];
      const falta = Math.min(3, Math.ceil((fim - agora) / 1000));
      if (falta <= 0) {
        for (const i of quais) if (viu[i]) {
          if (!brutos[i].tirada) { const c = document.createElement('canvas'); c.width = c.height = PX; retrato(c.getContext('2d', { willReadFrequently:true }), video, alvo[i]); FOTOS[i] = c; ROSTOS[i] = nitido(video, alvo[i]); TRACOS[i] = analisar(video, pontos[i]); Object.defineProperty(brutos[i], 'tirada', { value:true, enumerable:false }) }
          if (poses) { brutos[i][fila[0]] = recortar(video, pontos[i], refs[i]); const p = previa(brutos[i][fila[0]]), g = telas[i]; if (p) { g.fillStyle = CORES[i]; g.fillRect(0, 0, PX, PX); g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0, PX, PX) } }
        }
        fila.shift(); if (!fila.length) return pronto();
        bip(0); numero = 0; mostra = agora + 1100; fim = agora + 4300; // mostra a pixel art e prepara a próxima
      } else if (agora > mostra) { if (falta !== numero) { numero = falta; bip(falta) } conta.textContent = falta } else conta.textContent = 'Nice!';
    } else conta.textContent = !solo && n === 1 ? `Where is ${NOMES[viu[0] ? 1 : 0]}?` : 'Show your face';
    requestAnimationFrame(quadro);
  })());
  for (const i of [0,1]) { if (!viu[i]) FOTOS[i] = ROSTOS[i] = CARAS[i] = TRACOS[i] = null; else if (poses) CARAS[i] = montar(brutos[i]) }
  if (viu[0] || viu[1]) { titulo.textContent = ''; el.classList.add('flash'); conta.textContent = solo ? 'All set!' : 'All set!'; bip(0); await new Promise(r => setTimeout(r, 1700)) }
  el.remove();
}
function nitido(video, q){ // recorte justo no rosto
  const c = document.createElement('canvas'), s = q.s * .74, r = c.getContext('2d');
  c.width = c.height = 200; r.translate(200, 0); r.scale(-1, 1); r.filter = 'contrast(1.12) saturate(1.2) brightness(1.08)';
  r.drawImage(video, q.x - s/2, q.y - s/2, s, s, 0, 0, 200, 200); return c;
}
