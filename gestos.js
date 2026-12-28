// Lê mãos e rosto de cada jogador e traduz em gestos. Usado pela Luta e pela Moto.
// Cada jogador tem o seu recorte com "zoom": de longe, a mão fechada some quando se olha a imagem inteira.
import { modelo, motorVisao, etapa } from './carrega.js';
import { HandLandmarker, PoseLandmarker } from './vendor/vision_bundle.mjs';
import { Rostos } from './rosto.js';
const BOCA = .13;      // menor = basta abrir pouco a boca
const CABECA = 11;     // graus de inclinação que contam como andar
const PULO = .42;      // quanto a cabeça sobe (em alturas de rosto) para contar como pulo
const AGACHA = .5;     // quanto desce para contar como agachar
const LADO = 512;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), lim = (v, a, b) => Math.max(a, Math.min(b, v));
// soco, pulo, poder e ergue valem uma vez: o jogo lê e apaga
const novoJogador = () => ({ duplo:false, ultimaMao:null, soco:false, pulo:false, poder:false, ergue:0, andar:0, inclina:0, agacha:false, defende:false, boca:false, punho:false, punhos:0, maos:0,
  cotE:false, cotD:false, cotN:{ '-1':0, '1':0 }, mira:null, frente:0, abertas:0, recarrega:false, estocada:false, separou:-1e9, baseT:null, base:null, baseX:null, alto:false, erguida:{ '-1':false, '1':false }, ultimoSoco:-1e9, visto:-1e9, rostoVisto:-1e9, luz:{} });

export class Gestos {
  static async criar({ corpo } = {}){ // corpo: também procura ombros e cotovelos (só o Tiroteio usa)
    const arq = await motorVisao(), dados = await modelo('hand'), s = new Gestos();
    const o = delegate => ({ baseOptions:{ modelAssetBuffer:dados, delegate }, runningMode:'VIDEO', numHands:2, minHandDetectionConfidence:.4, minHandPresenceConfidence:.4, minTrackingConfidence:.4 });
    const novo = async () => { try { return await HandLandmarker.createFromOptions(arq, o('GPU')) } catch { return HandLandmarker.createFromOptions(arq, o('CPU')) } };
    s.det = []; for (const n of [1, 2]) { await etapa(`Learning to see hands ${n}/2`); s.det.push(await novo()) } await etapa('Learning to see faces'); s.rosto = await Rostos.criar(arq);
    if (corpo) { await etapa('Learning to see elbows'); const d = await modelo('pose'), q = delegate => ({ baseOptions:{ modelAssetBuffer:d, delegate }, runningMode:'IMAGE', numPoses:1 }); try { s.corpo = await PoseLandmarker.createFromOptions(arq, q('GPU')) } catch { s.corpo = await PoseLandmarker.createFromOptions(arq, q('CPU')) } s.cvC = new OffscreenCanvas(256, 256); s.gC = s.cvC.getContext('2d') }
    s.cv = new OffscreenCanvas(LADO, LADO); s.g = s.cv.getContext('2d');
    s.zoom = [null, null]; s.maos = []; s.rostos = [null, null]; s.P = [novoJogador(), novoJogador()]; s.n = 0; s.quadro = -1; s.custo = 15;
    return s;
  }
  set solo(v){ this._solo = this.rosto.solo = v; this.zoom = [null, null]; this.maos = []; this.rostos = [null, null]; this.P.forEach(j => Object.assign(j, novoJogador())); this.rosto.j.forEach(j => { j.caixa = null }) } // um jogador: a câmera toda é dele
  get solo(){ return !!this._solo }
  calibrar(){ for (const j of this.P) j.base = j.baseX = j.baseT = null } // "esta é a posição normal"
  recorte(video, lado){ // região da câmera onde estão os braços deste jogador
    const vw = video.videoWidth, vh = video.videoHeight, c = this.rosto.j[lado].caixa, q = { x: this.solo ? vw / 2 : vw * (lado ? .25 : .75), y: vh / 2, s: vh };
    if (c) { q.s = lim(c.tam * 4.7, vh * .5, vh); q.x = c.x; q.y = lim(c.y + c.tam * 1.05, q.s / 2, vh - q.s / 2) }
    const z = this.zoom[lado]; // só mexe quando precisa, para não atrapalhar quem está sendo seguido
    if (!z || Math.hypot(q.x - z.x, q.y - z.y) > z.s * .13 || Math.abs(q.s - z.s) > z.s * .18) this.zoom[lado] = q;
    return this.zoom[lado];
  }
  // tela(x, y): converte pixels do vídeo em pixels da tela (já espelhada); W = largura da tela
  ler(video, agora, tela, W){
    if (video.readyState < 2 || video.currentTime === this.quadro) return;
    this.quadro = video.currentTime; const ini = performance.now(), n = this.n++;
    for (const i of this.solo ? [0] : this.custo > 24 ? [n % 2] : [0, 1]) this.lerMaos(video, i, agora, tela, W); // aparelho lento: um jogador por vez
    this.lerRosto(video, this.solo ? 0 : n % 2, agora, tela); if (this.corpo && n % 2) this.lerCorpo(video, this.solo ? 0 : (n >> 1) % 2, tela);
    this.custo += (performance.now() - ini - this.custo) * .05;
    this.P.forEach((j, i) => {
      const m = this.maos.filter(m => m.lado === i), r = this.rostos[i];
      if (m.length || r) j.visto = agora;
      j.maos = m.length; j.punhos = m.filter(m => m.punho).length; j.punho = j.punhos > 0;
      j.defende = !!r && m.filter(m => !m.punho && m.c.y < r.queixo.y + r.tam * .55).length >= 2;
      for (const s of [-1, 1]) { // punho erguido até a altura dos olhos, de um lado ou do outro
        const h = r && m.find(m => m.punho && Math.sign(m.c.x - r.c.x) === s), alto = h && h.c.y < r.c.y + (j.erguida[s] ? r.tam * .45 : 0);
        if (alto && !j.erguida[s]) j.ergue = s; j.erguida[s] = !!alto;
      }
      const guidao = m.length === 2 && m[0].punho && m[1].punho ? [...m].sort((a, b) => a.c.x - b.c.x) : null;
      const giro = guidao && !j.erguida[-1] && !j.erguida[1] ? Math.atan2(guidao[1].c.y - guidao[0].c.y, guidao[1].c.x - guidao[0].c.x) * 57.3 : 0;
      const alvo = r ? lim(r.ang / 24 + (r.c.x - j.baseX) / r.tam / 1.2 + giro / 45, -1, 1) : 0;
      j.inclina += ((Math.abs(alvo) < .12 ? 0 : alvo) - j.inclina) * .45;
      // tiroteio: mira = posição das mãos em relação ao rosto; afastar e juntar as mãos = recarregar; as duas abertas = disco de armas
      if (r && m.length) { const x = m.reduce((s, q) => s + q.c.x, 0) / m.length, y = m.reduce((s, q) => s + q.c.y, 0) / m.length, a = { x:(x - r.c.x) / r.tam, y:(y - r.c.y) / r.tam }; if (!j.mira) j.mira = a; else { j.mira.x += (a.x - j.mira.x) * .45; j.mira.y += (a.y - j.mira.y) * .45 } }
      const d = r && m.length === 2 ? dist(m[0].c, m[1].c) / r.tam : null, abertas = m.length === 2 && m.every(q => !q.dobrados);
      j.abertas = abertas ? j.abertas || agora : 0;
      if (d > 1.9 && !abertas) j.separou = agora; else if (agora - j.separou < 1500 && !abertas && (d != null ? d < 1.2 : m.length === 1 && agora - j.separou > 250)) { j.recarrega = true; j.separou = -1e9 }
      for (const k of ['soco', 'duplo', 'pulo', 'poder', 'ergue', 'recarrega', 'estocada']) if (j[k]) j.luz[k] = agora;
    });
  }
  lerMaos(video, lado, agora, tela, W){
    const q = this.recorte(video, lado), j = this.P[lado];
    this.g.fillStyle = '#777'; this.g.fillRect(0, 0, LADO, LADO); this.g.drawImage(video, q.x - q.s/2, q.y - q.s/2, q.s, q.s, 0, 0, LADO, LADO);
    const res = this.det[lado].detectForVideo(this.cv, agora), velhas = this.maos.filter(m => m.lado === lado), novas = [];
    res.landmarks.forEach((l, k) => {
      const p = l.map(m => tela(q.x + (m.x - .5) * q.s, q.y + (m.y - .5) * q.s)), w = res.worldLandmarks[k], c = p[9], tam = Math.max(dist(p[0], p[9]), dist(p[5], p[17]));
      if (!this.solo && (c.x < W/2 ? 0 : 1) !== lado || novas.some(m => dist(m.c, c) < tam * .5)) return; // mão do vizinho ou repetida
      const dobrados = [8,12,16,20].filter(i => dist3(w[i], w[0]) < dist3(w[i-2], w[0]) * 1.02).length; // em 3D: vale também com o punho para a câmera
      velhas.sort((a, b) => dist(a.c, c) - dist(b.c, c));
      const v = velhas[0] && dist(velhas[0].c, c) < tam * 4 ? velhas.shift() : null;
      const m = { c, p, tam, lado, dobrados, visto:agora, punho: dobrados >= (v?.punho ? 2 : 3), hist:(v?.hist ?? []).filter(h => agora - h.t < 300) };
      m.hist.push({ t:agora, tam });
      const socar = () => { const r = this.rostos[lado], mao = r ? Math.sign(c.x - r.c.x) : 0, outra = mao && j.ultimaMao && mao !== j.ultimaMao; if (outra && agora - j.ultimoSoco < 230) { j.duplo = true; j.ultimaMao = null } else if (agora - j.ultimoSoco > 180) { j.soco = true; j.ultimaMao = mao; j.ultimoSoco = agora } }; // as duas mãos quase juntas = golpe duplo
      if (m.punho && v && !v.punho) socar(); // abriu e fechou
      else if (m.punho && tam > Math.min(...m.hist.map(h => h.tam)) * 1.3) { socar(); j.estocada = true; m.hist = [{ t:agora, tam }] } // o punho avançou para a tela
      novas.push(m);
    });
    this.maos = this.maos.filter(m => m.lado !== lado).concat(novas, velhas.filter(m => agora - m.visto < 160)); // some por um instante: continua valendo
  }
  lerCorpo(video, i, tela){ // cotovelo erguido até perto da altura do ombro: vale uma vez, até baixar de novo
    const q = this.recorte(video, i), j = this.P[i], r = this.rostos[i]; if (!r) return;
    this.gC.fillStyle = '#777'; this.gC.fillRect(0, 0, 256, 256); this.gC.drawImage(video, q.x - q.s/2, q.y - q.s/2, q.s, q.s, 0, 0, 256, 256);
    const l = this.corpo.detect(this.cvC).landmarks[0]; if (!l) return; const p = k => tela(q.x + (l[k].x - .5) * q.s, q.y + (l[k].y - .5) * q.s); if (dist(p(0), r.c) > r.tam * 1.3) return; // é o corpo do vizinho
    const larg = Math.max(r.tam * .9, dist(p(11), p(12)));
    for (const [s, om, co, k] of [[-1, 11, 13, 'cotE'], [1, 12, 14, 'cotD']]) { const alto = (p(om).y - p(co).y) / larg, v = l[co].visibility ?? 1; if (v > .5 && alto > -.25) { if (++j.cotN[s] === 2) j[k] = true } else if (v <= .5 || alto < -.45) j.cotN[s] = 0 }
  }
  lerRosto(video, i, agora, tela){
    const l = this.rosto.ler(video, i), j = this.P[i];
    if (!l) {
      if (agora - j.rostoVisto > (j.agacha ? 1200 : 400)) { this.rostos[i] = null; j.boca = j.agacha = j.alto = false; j.andar = j.frente = 0; if (agora - j.rostoVisto > 2500) j.base = j.baseX = j.baseT = null }
      return;
    }
    const [oe, od, cima, baixo, testa, queixo, nariz] = [33, 263, 13, 14, 10, 152, 1].map(k => tela(l[k].x, l[k].y)), tam = dist(testa, queixo);
    let ang = Math.atan2(od.y - oe.y, od.x - oe.x) * 57.3; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
    this.rostos[i] = { c:nariz, queixo, tam, ang, olhos:dist(oe, od) }; j.rostoVisto = agora;
    const antes = j.boca; j.boca = dist(cima, baixo) / tam > (j.boca ? BOCA * .75 : BOCA); if (j.boca && !antes) j.poder = true;
    j.andar = Math.abs(ang) > (j.andar ? CABECA * .7 : CABECA) ? Math.sign(ang) : 0;
    j.base ??= nariz.y; j.baseX ??= nariz.x;
    const olhos = dist(oe, od); j.baseT ??= olhos; const perto = olhos / j.baseT - 1; j.frente += ((Math.abs(perto) < .1 ? 0 : lim(perto / .28, -1, 1)) - j.frente) * .4; j.baseT += (olhos - j.baseT) * .002; // chegar perto da câmera = andar para a frente
    const d = (nariz.y - j.base) / tam;
    if (d < -PULO && !j.alto) { j.pulo = true; j.alto = true } else if (d > -PULO * .5) j.alto = false;
    j.agacha = d > (j.agacha ? AGACHA * .6 : AGACHA);
    j.base += (nariz.y - j.base) * (j.agacha || j.alto ? .008 : .05); j.baseX += (nariz.x - j.baseX) * .004; // aprende devagar a posição normal
  }
  gastar(){ for (const j of this.P) { j.soco = j.duplo = j.pulo = j.poder = j.recarrega = j.estocada = j.cotE = j.cotD = false; j.ergue = 0 } }
}
