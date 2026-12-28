// O que os três jogos dividem: nomes, texto de fliperama e a cabine de fotos.
export const NOMES = ['Player 1', 'Player 2']; // esquerda, direita
export const FOTOS = [null, null];             // só na memória: somem ao fechar ou recarregar a página
export const ROSTOS = [null, null];            // só o rosto, nítido: vira a bolinha
const CORES = ['#29adff', '#ffa300'], PX = 64;
try { localStorage.removeItem('jogos-nomes') } catch {}

// A tela é desenhada em baixa resolução e ampliada; k = quantos pixels reais vale cada "pixelzão".
export const pixelao = altura => Math.max(1, altura / 360);

export function texto(g, k, s, x, y, tam, cor, al, max){
  s = String(s).toUpperCase();
  let n = Math.max(1, Math.round(tam * .62 / k / 8)), larg; // a fonte só fica nítida em múltiplos de 8
  const medir = () => { g.font = `${n * 8 * k}px "Press Start 2P",monospace`; return larg = g.measureText(s).width };
  while (medir() > max && n > 1) n--;
  const reto = v => Math.round(v / k) * k;
  x = reto(al === 'center' ? x - larg / 2 : al === 'right' ? x - larg : x); y = reto(y + n * 4 * k);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'miter'; g.miterLimit = 2;
  g.lineWidth = 2 * k * Math.min(n, 3); g.strokeStyle = '#0c0a28'; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y);
}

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

// Cabine: espera os rostos aparecerem, conta 3-2-1 e fotografa. Sem rosto, segue o jogo sem foto.
export async function fotografar(video, rostos, bip = () => {}){
  await document.fonts.load('8px "Press Start 2P"').catch(() => {});
  const el = document.createElement('div'); el.id = 'cabine';
  el.innerHTML = `<p class="titulo">Foto dos jogadores!</p><div class="fotos">${NOMES.map(n => `<figure><canvas width="${PX}" height="${PX}"></canvas><figcaption>${n}</figcaption></figure>`).join('')}</div><p class="conta" role="status"></p>`;
  document.body.append(el);
  const telas = [...el.querySelectorAll('canvas')].map(c => c.getContext('2d', { willReadFrequently:true })), conta = el.querySelector('.conta');
  const vw = video.videoWidth, vh = video.videoHeight, viu = [false, false], alvo = [0,1].map(i => ({ x: vw * (i ? .25 : .75), y: vh / 2, s: Math.min(vw / 2, vh) }));
  const inicio = performance.now(); let fim = 0, ultimo = -1, numero = 0;
  await new Promise(pronto => (function quadro(){
    const agora = performance.now(), t = agora - inicio;
    if (video.currentTime !== ultimo) {
      ultimo = video.currentTime;
      for (const i of [0,1]) {
        const l = rostos.ler(video, i);
        if (l) {
          const c = { x:(l[10].x + l[152].x) / 2, y:(l[10].y + l[152].y) / 2, s: Math.hypot(l[10].x - l[152].x, l[10].y - l[152].y) * 1.7 }, f = viu[i] ? .35 : 1;
          for (const k in c) alvo[i][k] += (c[k] - alvo[i][k]) * f;
          viu[i] = true;
        }
        retrato(telas[i], video, alvo[i]);
      }
    }
    const n = viu[0] + viu[1];
    if (!fim && ((n === 2 && t > 1200) || (n && t > 8000))) fim = agora + 3000;
    if (!fim && t > 13000) return pronto();
    if (fim) {
      const falta = Math.ceil((fim - agora) / 1000);
      if (falta <= 0) return pronto();
      if (falta !== numero) { numero = falta; bip(falta) }
      conta.textContent = falta;
    } else conta.textContent = n === 1 ? `Cadê o ${NOMES[viu[0] ? 1 : 0]}?` : 'Mostrem o rosto';
    requestAnimationFrame(quadro);
  })());
  for (const i of [0,1]) {
    FOTOS[i] = viu[i] ? telas[i].canvas : null; ROSTOS[i] = null;
    if (!viu[i]) continue;
    const c = document.createElement('canvas'), q = alvo[i], s = q.s * .74, r = c.getContext('2d'); // recorte justo no rosto
    c.width = c.height = 200; r.translate(200, 0); r.scale(-1, 1); r.filter = 'contrast(1.12) saturate(1.2) brightness(1.08)';
    r.drawImage(video, q.x - s/2, q.y - s/2, s, s, 0, 0, 200, 200); ROSTOS[i] = c;
  }
  if (viu[0] || viu[1]) { el.classList.add('flash'); conta.textContent = 'Prontos!'; bip(0); await new Promise(r => setTimeout(r, 1700)) }
  el.remove();
}
