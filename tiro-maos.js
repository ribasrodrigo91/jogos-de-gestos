// Gestos do tiroteio: mão aberta mira, mão fechada dispara (com a arma dupla, cada mão tem a sua mira). A distância até a câmera faz andar;
// cotovelo direito erguido = martelada, esquerdo = próxima arma. Não depende da câmera: teste-tiro.mjs confere com mãos de mentira.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const GIRO = .5, SOBE = .36; // quanto a mira anda para cada "altura de rosto" que a mão anda
const PARADO = .09, FRENTE = .3, TRAS = .16; // quanto o rosto cresce ou encolhe: zona parada, e daí até a velocidade máxima
class Mao { // segue uma mão; o centro da mira acompanha devagar a posição de descanso
  constructor(){ Object.assign(this, { c:null, visto:-1e9, surgiu:0, neutro:null, pos:null, fogo:false, solta:0, mx:0, my:0, andou:0, aberta:false }) }
  ler(m, r, dt, agora){
    const sumiu = agora - this.visto; this.aberta = !!m && !m.punho; if (!m) { if (sumiu > 300) this.fogo = false; return }
    const a = { x:(m.c.x - r.x) / r.tam, y:(m.c.y - r.y) / r.tam }; if (sumiu > 700) { this.surgiu = agora; this.neutro = { ...a }; this.pos = { ...a } }
    this.c = { ...m.c }; this.visto = agora; this.andou += Math.min(.3, dist(a, this.pos)); for (const k of ['x', 'y']) { this.pos[k] += (a[k] - this.pos[k]) * .5; this.neutro[k] += (this.pos[k] - this.neutro[k]) * Math.min(1, dt * (agora - this.surgiu < 700 ? 9 : .22)) }
    if (m.punho) { this.fogo = true; this.solta = 0 } else if (++this.solta > 1) this.fogo = false;
    this.mx = lim((this.pos.x - this.neutro.x) * GIRO, -.62, .62); this.my = lim(-(this.pos.y - this.neutro.y) * SOBE, -.4, .4);
  }
}
export class MaosTiro {
  constructor(){ Object.assign(this, { a:new Mao(), b:new Mao(), rosto:null, rostoVisto:-1e9, base:null, perto:0, frente:0, lado:0, agacha:false, tem:false, tem2:false, troca:false, faca:false, pulo:false, pulou:-1e9, bateu:-1e9, antes:0 }) }
  get mao(){ return this.a.c } get mx(){ return this.a.mx } get my(){ return this.a.my } get fogo(){ return this.a.fogo } get aberta(){ return this.a.aberta } get andou(){ return this.a.andou } set andou(v){ this.a.andou = v }
  // As duas miras, a da direita da tela primeiro. Com uma mão só, a segunda fica quieta junto da primeira.
  par(){ const { a, b } = this; if (!this.tem2) return [a, { mx:a.mx, my:a.my, fogo:false }]; return b.c.x > a.c.x ? [b, a] : [a, b] }
  centrar(){ this.base = null; this.perto = this.frente = 0 } // "aqui é o meu lugar de ficar parado"
  // maos: [{ c:{x,y}, tam, punho }]; rosto: { c, tam, olhos, ang } ou null; j: { agacha, baseX, pulo, cotE, cotD }
  ler(maos, rosto, j, agora){
    const dt = lim((agora - this.antes) / 1000, 0, .2); this.antes = agora;
    if (rosto) { if (!this.rosto) this.rosto = { x:rosto.c.x, y:rosto.c.y, tam:rosto.tam }; else for (const [k, v] of [['x', rosto.c.x], ['y', rosto.c.y], ['tam', rosto.tam]]) this.rosto[k] += (v - this.rosto[k]) * (k === 'tam' ? .1 : .25) } // some por um instante (mão na frente)? vale o último
    const r = this.rosto ?? (maos[0] && { x:maos[0].c.x, y:maos[0].c.y - maos[0].tam, tam:maos[0].tam * 1.4 }), A = this.a, sumiu = agora - A.visto; let m = null;
    if (maos.length) m = A.c && sumiu < 700 ? maos.reduce((a, b) => dist(a.c, A.c) <= dist(b.c, A.c) ? a : b) : maos.reduce((a, b) => a.c.x >= b.c.x ? a : b); // continua com a mesma mão; na dúvida, a direita
    if (m && A.c && sumiu < 700 && maos.length === 1 && dist(m.c, A.c) > r.tam * 1.6) m = null; // é a outra mão, não a da mira
    const outra = maos.find(q => q !== m); A.ler(m, r, dt, agora); this.b.ler(outra, r, dt, agora); this.tem = agora - A.visto < 400; this.tem2 = this.tem && agora - this.b.visto < 400;
    const alvo = rosto ? lim((rosto.ang ?? 0) / 24 + (j.baseX != null ? (rosto.c.x - j.baseX) / rosto.tam / 1.2 : 0), -1, 1) : 0; this.lado += ((Math.abs(alvo) < .14 ? 0 : alvo) - this.lado) * .45;
    if (rosto) { // distância: olhos ou altura do rosto, o que estiver maior, para virar ou baixar a cabeça não contar como passo para trás
      this.rostoVisto = agora; const o = rosto.olhos ?? rosto.tam * .6, B = this.base ??= { olhos:o, tam:rosto.tam }, q = Math.max(o / B.olhos, rosto.tam / B.tam - .05) - 1; this.perto += (q - this.perto) * .35;
      if (Math.abs(this.perto) < PARADO) { const f = Math.min(1, dt * .12); B.olhos += (o - B.olhos) * f; B.tam += (rosto.tam - B.tam) * f }
      this.frente = this.perto > PARADO ? lim((this.perto - PARADO) / (FRENTE - PARADO), .15, 1) : this.perto < -PARADO ? -lim((-this.perto - PARADO) / (TRAS - PARADO + .06), .15, 1) : 0;
    } else if (agora - this.rostoVisto > 500) this.frente = 0;
    if (j.cotE) this.troca = true; if (j.cotD) this.faca = true; if (j.cotE || j.cotD) this.bateu = agora; if (j.pulo) { this.pulo = true; this.pulou = agora }
    this.agacha = !!j.agacha; return this;
  }
  gastar(){ const q = { troca:this.troca, faca:this.faca, pulo:this.pulo }; this.troca = this.faca = this.pulo = false; return q } // valem uma vez
}
