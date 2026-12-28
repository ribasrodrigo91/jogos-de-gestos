// Treino com o robô instrutor: ele faz um gesto por vez, o jogador copia, e o jogo confere pela câmera.
import { desenharInstrutor } from './tiro-3d.js';
const vai = (t, p, ini) => { const q = t % p; return q < ini ? 0 : Math.min(1, (q - ini) * 5) };
// feito(M, dt, q): quanto falta deste gesto (q acumula de 0 a 1)
const reto = { x:0, y:0 };
export const PASSOS = [
  { titulo:'One open hand: aim', dica:'Beside your face. Move it around!', fala:'Open hand. Move it to aim.', icone:':mao:', pose:t => ({ x:Math.sin(t * 2.2), y:Math.cos(t * 1.6) * .8 }), feito:M => M.tem && M.aberta ? M.gasto(.9) : 0 },
  { titulo:'Close it: fire!', dica:'Keep it closed to keep firing', fala:'Close your hand to fire.', icone:':punho:', pose:t => ({ x:Math.sin(t) * .4, y:0, fechada:t % 1.7 > .8 }), feito:(M, dt) => M.fogo ? dt / .7 : 0 },
  { titulo:'Move closer: walk', dica:'Farther: go back. Your own spot: stop.', fala:'Move closer to walk. Go back to your spot to stop.', icone:':perto:', pose:t => ({ ...reto, perto:Math.sin(t * 1.7) }), feito:(M, dt) => Math.abs(M.frente) > .1 ? dt / .9 : 0 },
  { titulo:'Lean: sidestep', dica:'Tilt your body left and right', fala:'Lean to dodge.', icone:':lados:', pose:t => ({ ...reto, inclina:Math.sin(t * 2.4) }), feito:(M, dt) => Math.abs(M.lado) > .35 ? dt / .6 : 0 },
  { titulo:'Duck: take cover', dica:'Lower your head behind the crates', fala:'Duck to take cover.', icone:':baixo:', pose:t => ({ ...reto, baixo:vai(t, 2.4, .8) }), feito:(M, dt) => M.agacha ? dt / .4 : 0 },
  { titulo:'Jump!', dica:'A quick hop, or stand up fast', fala:'Jump to jump!', icone:':cima:', pose:t => ({ ...reto, pulo:Math.max(0, Math.sin(t * 3.6)) }), feito:M => M.gastar().pulo ? 1 : 0 },
  { titulo:'Right elbow up: hammer', dica:'Lift it to shoulder height, then lower it', fala:'Right elbow up. Hammer!', icone:':martelo:', pose:t => ({ ...reto, cotD:vai(t, 2, .8) }), feito:M => M.gastar().faca ? 1 : 0 },
  { titulo:'Left elbow up: next weapon', dica:'Lift it to shoulder height, then lower it', fala:'Left elbow up to change weapon.', icone:':cotovelo:', pose:t => ({ ...reto, cotE:vai(t, 2, .8) }), feito:M => M.gastar().troca ? 1 : 0 },
  { titulo:'Twin blasters: both hands', dica:'Each hand aims and fires on its own', fala:'With twin blasters, use both hands!', icone:':dupla:', pose:t => ({ x:Math.sin(t * 1.8), y:0, outra:1, fechada:t % 1.4 > .7, outraFechada:(t + .7) % 1.4 > .7 }), feito:(M, dt) => M.tem2 && (M.a.fogo || M.b.fogo) ? dt / .8 : 0 },
];
export class Treino {
  constructor(quem){ this.quem = quem; this.n = -1; this.proximo() }
  proximo(){ this.n++; this.t = 0; this.q = this.quem.map(() => 0); this.festa = 0; this.novo = true }
  get fim(){ return this.n >= PASSOS.length }
  get passo(){ return PASSOS[this.n] }
  andar(dt, Ms){ // devolve 'certo' quando alguém acerta
    if (this.fim) return null; this.t += dt; let r = null; const P = this.passo;
    this.quem.forEach((i, k) => { const M = Ms[i]; M.gasto ??= function(meta){ const a = this.andou; this.andou = 0; return a / meta / 2 }; if (this.t < .8) { M.andou = 0; M.gastar(); return } const antes = this.q[k]; this.q[k] = Math.min(1, antes + P.feito(M, dt)); if (antes < 1 && this.q[k] >= 1) r = 'certo' });
    const todos = this.q.every(q => q >= 1); if (todos) { this.festa += dt; if (this.festa > .7 && this.t > 2) this.proximo() } else if (this.t > (this.q.some(q => q >= 1) ? 8 : 13)) this.proximo(); // não travou ninguém: segue para o próximo
    return r;
  }
  robo(larg, alt, t){ const p = { inclina:0, baixo:0, perto:0, pulo:0, cotD:0, cotE:0, outra:0, ...this.passo.pose(this.t) }; return desenharInstrutor(larg, alt, { ...p, outraFechada:!!p.outraFechada && !this.festa, mira:{ x:p.x, y:p.y, fechada:!!p.fechada && !this.festa }, feliz:this.festa > 0 }, t) }
}
