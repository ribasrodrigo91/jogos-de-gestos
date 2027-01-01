// Gestos do Crazy Defuse: a mão ESQUERDA mira, a DIREITA fechada atira. Cotovelo direito = facada; esquerdo = troca de arma.
// Mão direita erguida acima da cabeça = granada (fechar a mão lá em cima muda o tipo; baixar joga). Chegar perto anda, agachar planta ou desarma.
// Não depende da câmera: bomba/teste.mjs confere com mãos de mentira.
import { MaosTiro } from '../tiro-maos.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lim = (v, a, b) => Math.max(a, Math.min(b, v));
const GIRO = .48, SOBE = .4, LX = .46, LY = .38, BORDA = .17, VIRA = 2.3; // passou da BORDA: a visão gira para aquele lado
export class MaosBomba {
  constructor(){ Object.assign(this, { corpo:new MaosTiro(), e:null, d:null, eVisto:-1e9, dVisto:-1e9, neutro:null, pos:null, surgiu:0, mx:0, my:0, giro:0, fogo:false, aperta:false, solto:0, alta:0, pino:false, baixou:0, puxa:false, solta:false, tipo:false, fechada:false, cot:0, faca:false, troca:false, pulo:false, antes:0 }) }
  centrar(){ this.corpo.centrar(); this.neutro = this.pos && { ...this.pos } } // "aqui é o meu lugar de ficar parado"
  get tem(){ return this.antes - this.eVisto < 400 } get tem2(){ return this.antes - this.dVisto < 400 }
  ler(maos, rosto, j, agora){
    const dt = lim((agora - this.antes) / 1000, 0, .2); this.antes = agora; const C = this.corpo.ler([], rosto, j, agora), r = this.corpo.rosto; if (!r) return this; let e = null, d = null;
    if (maos.length > 1) { const [a, b] = [...maos].sort((a, b) => a.c.x - b.c.x); e = a; d = b }
    else if (maos.length) { const m = maos[0], pe = this.e && agora - this.eVisto < 700 ? dist(m.c, this.e) : 1e9, pd = this.d && agora - this.dVisto < 700 ? dist(m.c, this.d) : 1e9; if (Math.min(pe, pd) < r.tam * 1.3 ? pe <= pd : m.c.x < r.x) e = m; else d = m } // uma mão só: é a que estava mais perto dali
    if (e) { // mira
      const a = { x:(e.c.x - r.x) / r.tam, y:(e.c.y - r.y) / r.tam }; if (!this.pos || agora - this.eVisto > 900) { this.surgiu = agora; this.pos = { ...a }; this.neutro = { ...a } } this.e = { ...e.c }; this.eVisto = agora; const novo = agora - this.surgiu < 700;
      for (const k of ['x', 'y']) this.pos[k] += (a[k] - this.pos[k]) * .5; const dx = this.pos.x - this.neutro.x, dy = this.pos.y - this.neutro.y; this.neutro.x += dx * Math.min(1, dt * (novo ? 9 : Math.abs(dx) * GIRO < BORDA * .6 ? .1 : 0)); this.neutro.y += dy * Math.min(1, dt * (novo ? 9 : .08));
      this.neutro.x = lim(this.neutro.x, this.pos.x - LX / GIRO, this.pos.x + LX / GIRO); this.neutro.y = lim(this.neutro.y, this.pos.y - LY / SOBE, this.pos.y + LY / SOBE); // foi longe demais? o centro vem junto
      this.mx = lim((this.pos.x - this.neutro.x) * GIRO, -LX, LX); this.my = lim((this.neutro.y - this.pos.y) * SOBE, -LY, LY);
    }
    const fora = Math.abs(this.mx) - BORDA; this.giro = agora - this.eVisto < 500 && fora > 0 ? -Math.sign(this.mx) * (fora / (LX - BORDA)) ** 1.3 * VIRA : 0; // para a direita, o ângulo diminui
    if (d) { const fechou = d.punho && !this.fechada; this.d = { ...d.c }; this.dVisto = agora; this.fechada = d.punho; const y = (d.c.y - r.y) / r.tam, alto = y < (this.alta ? -.35 : -.6);
      if (alto) { this.alta ||= agora; this.baixou = 0; if (!this.pino && agora - this.alta > 300) { this.pino = true } else if (this.pino && fechou) this.tipo = true } else if (this.pino) { if (++this.baixou > 1) { this.solta = true; this.pino = false; this.alta = 0; this.trava = true } } else this.alta = 0;
      if (!d.punho) { if (++this.solto > 1) { this.fogo = false; this.trava = false } } else { this.solto = 0; const pode = !alto && !this.pino && !this.trava; if (pode && !this.fogo) this.aperta = true; this.fogo = pode } } // quem joga a granada com a mão fechada precisa abrir antes de atirar
    else if (agora - this.dVisto > 300) { this.fogo = this.fechada = false; if (agora - this.dVisto > 1200) { this.pino = false; this.alta = 0 } } // mão erguida saiu do quadro: espera um pouco
    const g = C.gastar(); if (g.troca) this.troca = true; if (g.pulo) this.pulo = true; if (g.faca) this.cot = agora; // erguer a mão também ergue o cotovelo: espera para ver se era granada
    if (this.cot && (this.alta || this.pino)) this.cot = 0; else if (this.cot && agora - this.cot > 90) { this.cot = 0; this.faca = true }
    return this;
  }
  comando(){ const c = { lado:Math.abs(this.corpo.lado) > .15 ? this.corpo.lado : 0, frente:this.corpo.frente, giro:this.giro, mx:this.mx, my:this.my, agacha:this.corpo.agacha, fogo:this.fogo, faca:this.faca, troca:this.troca, pulo:this.pulo, puxa:this.pino || this.solta, tipo:this.tipo, solta:this.solta, guia:true, ajuda:1 }; this.faca = this.troca = this.pulo = this.tipo = this.solta = false; return c }
}
