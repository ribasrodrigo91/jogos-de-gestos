// Tiroteio com uma mão só: aberta mira, fechada dispara. A outra mão erguida corre; a boca troca de arma.
// Não depende da câmera: recebe as mãos já encontradas (gestos.js), e teste-tiro.mjs confere com mãos de mentira.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const GIRO = .5, SOBE = .36; // quanto a mira anda para cada "altura de rosto" que a mão anda
export class MaosTiro {
  constructor(){ Object.assign(this, { rosto:null, mao:null, visto:-1e9, surgiu:0, neutro:null, pos:null, fogo:false, solta:0, corre:false, lado:0, boca:0, trocou:false, mx:0, my:0, andou:0, antes:0 }) }
  // maos: [{ c:{x,y}, tam, punho }]; rosto: { c, tam, ang } ou null; j: { boca, agacha, baseX }
  ler(maos, rosto, j, agora){
    const dt = lim((agora - this.antes) / 1000, 0, .2); this.antes = agora;
    if (rosto) { if (!this.rosto) this.rosto = { x:rosto.c.x, y:rosto.c.y, tam:rosto.tam }; else for (const [k, v] of [['x', rosto.c.x], ['y', rosto.c.y], ['tam', rosto.tam]]) this.rosto[k] += (v - this.rosto[k]) * (k === 'tam' ? .1 : .25) } // some por um instante (mão na frente)? vale o último
    const r = this.rosto ?? (maos[0] && { x:maos[0].c.x, y:maos[0].c.y - maos[0].tam, tam:maos[0].tam * 1.4 }), sumiu = agora - this.visto; let m = null;
    if (maos.length) m = this.mao && sumiu < 700 ? maos.reduce((a, b) => dist(a.c, this.mao) <= dist(b.c, this.mao) ? a : b) : maos.reduce((a, b) => a.c.x >= b.c.x ? a : b); // continua com a mesma mão; na dúvida, a direita
    if (m && this.mao && sumiu < 700 && maos.length === 1 && dist(m.c, this.mao) > r.tam * 1.6) m = null; // é a outra mão, não a da mira
    if (m) {
      const a = { x:(m.c.x - r.x) / r.tam, y:(m.c.y - r.y) / r.tam }; if (sumiu > 700) { this.surgiu = agora; this.neutro = { ...a }; this.pos = { ...a } }
      this.mao = { ...m.c }; this.visto = agora; this.andou += Math.min(.3, dist(a, this.pos)); for (const k of ['x', 'y']) { this.pos[k] += (a[k] - this.pos[k]) * .5; this.neutro[k] += (this.pos[k] - this.neutro[k]) * Math.min(1, dt * (agora - this.surgiu < 700 ? 9 : .22)) } // o centro da mira acompanha devagar a posição de descanso da mão
      if (m.punho) { this.fogo = true; this.solta = 0 } else if (++this.solta > 1) this.fogo = false;
      this.mx = lim((this.pos.x - this.neutro.x) * GIRO, -.62, .62); this.my = lim(-(this.pos.y - this.neutro.y) * SOBE, -.4, .4);
    } else if (sumiu > 300) this.fogo = false;
    const outra = m && maos.find(q => q !== m); this.corre = !!outra && outra.c.y < r.y + r.tam * (this.corre ? 1.9 : 1.5);
    const alvo = rosto ? lim((rosto.ang ?? 0) / 24 + (j.baseX != null ? (rosto.c.x - j.baseX) / rosto.tam / 1.2 : 0), -1, 1) : 0; this.lado += ((Math.abs(alvo) < .14 ? 0 : alvo) - this.lado) * .45;
    const abriu = this.boca; this.boca = j.boca ? this.boca + dt : 0; if (this.boca > .18 && abriu <= .18) this.trocou = true; // precisa ficar aberta: falar não troca de arma
    this.agacha = !!j.agacha; this.tem = agora - this.visto < 400; this.aberta = !!m && !m.punho; return this;
  }
  gastar(){ const t = this.trocou; this.trocou = false; return t }
}
