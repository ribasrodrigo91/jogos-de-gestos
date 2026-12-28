// Acha e segue um rosto por jogador, dando "zoom" na imagem da câmera.
// O detector sozinho só enxerga rostos grandes; a um passo e meio da tela eles somem.
import { modelo } from './carrega.js';
import { FaceLandmarker } from './vendor/vision_bundle.mjs';
const LADO = 320; // tamanho do recorte enviado ao detector
const meio = (a, b) => ({ x:(a.x + b.x) / 2, y:(a.y + b.y) / 2 });

export class Rostos {
  static async criar(arq){
    const dados = await modelo('face');
    const o = delegate => ({ baseOptions:{ modelAssetBuffer:dados, delegate }, runningMode:'IMAGE', numFaces:2,
      minFaceDetectionConfidence:.4, minFacePresenceConfidence:.4 });
    const r = new Rostos();
    try { r.det = await FaceLandmarker.createFromOptions(arq, o('GPU')) } catch { r.det = await FaceLandmarker.createFromOptions(arq, o('CPU')) }
    r.cv = new OffscreenCanvas(LADO, LADO); r.g = r.cv.getContext('2d');
    r.j = [0,1].map(() => ({ caixa:null, falhas:0, busca:0 }));
    return r;
  }
  // lado 0 = esquerda da tela (espelhada) = direita do vídeo. livre = o jogador pode cruzar o meio.
  // Devolve os pontos do rosto em pixels do vídeo, ou null.
  ler(video, lado, livre = false){
    const vw = video.videoWidth, vh = video.videoHeight, j = this.j[lado], x0 = this.solo ? 0 : lado ? 0 : vw / 2, lg = this.solo ? vw : vw / 2, outro = this.j[1-lado].caixa;
    let q;
    if (j.caixa) { const s = Math.max(vh * .2, Math.min(vh, j.caixa.tam * 2.6)); q = { x:j.caixa.x - s/2, y:j.caixa.y - s/2, s } }
    else { // varre a metade do jogador, um pedaço por quadro
      const n = j.busca++ % 7, s = n ? vh * .55 : vh, k = n - 1;
      q = n ? { x: x0 + (k % 3) / 2 * (lg - s), y: k < 3 ? vh * .08 : vh * .4, s } : { x: x0 + lg/2 - s/2, y:0, s };
    }
    this.g.fillStyle = '#777'; this.g.fillRect(0, 0, LADO, LADO);
    this.g.drawImage(video, q.x, q.y, q.s, q.s, 0, 0, LADO, LADO);
    let melhor = null;
    for (const l of this.det.detect(this.cv).faceLandmarks) {
      const p = l.map(m => ({ x: q.x + m.x * q.s, y: q.y + m.y * q.s })), c = meio(p[10], p[152]), tam = Math.hypot(p[10].x - p[152].x, p[10].y - p[152].y);
      const naMetade = lado ? c.x < vw * .53 : c.x > vw * .47;
      if (!livre && !this.solo && !naMetade) continue;
      if (outro && Math.hypot(outro.x - c.x, outro.y - c.y) < tam * .5) continue; // já é o rosto do outro jogador
      const d = j.caixa ? Math.hypot(c.x - j.caixa.x, c.y - j.caixa.y) : -tam;
      if (!melhor || d < melhor.d) melhor = { p, d, caixa:{ x:c.x, y:c.y, tam } };
    }
    if (melhor) { j.caixa = melhor.caixa; j.falhas = 0; return melhor.p }
    if (++j.falhas > 3) j.caixa = null;
    return null;
  }
}
