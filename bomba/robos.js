// Robôs dos dois times. nivel: 0 (manso) a 1 (esperto)
import { PASSO, ARMAS, arma, comando, ve, volta, olho, topo, luneta } from './regras.js';
import { LOCAIS, GUARDA, proximo, distancia, noLocal, livre } from './mapa.js';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sorteia = l => l[Math.random() * l.length | 0];
export function robo(m, i, mem, nivel = .4){
  const p = m.p[i], c = comando(), B = m.bomba; if (!p.vivo || m.fase === 'compra') { mem.rodada = 0; mem.ult = null; return c } if (mem.rodada !== m.rodada) { for (const k in mem) delete mem[k]; Object.assign(mem, { rodada:m.rodada, sai:Math.random() * 1.6, erro:0, t:0 }) }
  mem.t += PASSO; const T = ARMAS[arma(p).a]; if (p.susto) { mem.ult = { ...p.susto, t:mem.t }; mem.assusta = mem.t; p.susto = null }
  let o = null; if (!p.cego && m.fase !== 'fim') { let melhor = 1e9; for (const q of m.p) if (q.vivo && q.lado !== p.lado) { const d = dist(p, q), a = Math.abs(volta(Math.atan2(q.x - p.x, q.z - p.z) - p.yaw)); if (d < 42 && (a < 1.15 || d < 2.5 || q === mem.o) && d + (q === mem.o ? -4 : 0) < melhor && ve(m, p, q)) { melhor = d; o = q } } }
  if (o !== mem.o) { mem.vi = mem.assusta > mem.t - 1.5 ? .15 : 0; mem.o = o; mem.erro = (Math.random() - .5) * .16 * (1.3 - nivel) }
  if (o) { mem.vi += PASSO; mem.ult = { x:o.x, z:o.z, t:mem.t }; const s = LOCAIS.findIndex(l => Math.hypot(l.x - o.x, l.z - o.z) < 14); if (p.lado === 1 && s >= 0 && (!m.alerta || m.t < m.alerta.t - 8)) m.alerta = { local:s, t:m.t } }
  const ocupa = p.desarma > 0 && (p.desarma > 3 || B.t < 7) || p.planta > 1.8;
  if (o && !ocupa) {
    const d = dist(p, o), a = Math.atan2(o.x - p.x, o.z - p.z); mem.erro *= 1 - PASSO * (1 + nivel * 2); const oscila = Math.sin(mem.t * 2.1 + i) * .016 * (1.4 - nivel); c.olha = a + mem.erro + oscila; c.my = Math.atan2(o.y + 1.2 - o.baixo * .5 - olho(p), d) - p.coice * (.4 + nivel * .4) + Math.cos(mem.t * 1.7) * .012 * (1.4 - nivel);
    const mira = Math.abs(volta(c.olha - p.yaw)) < .06 + .2 / d; mem.raj = (mem.raj ?? 0) - PASSO; if (mem.raj < -.25 - (1 - nivel) * .35) mem.raj = T.cad > .5 ? .1 : d > 18 ? .2 : .35 + nivel * .3; c.fogo = mira && mem.vi > .75 - nivel * .5 && mem.raj > 0 && (!T.luneta || luneta(p) || d < 5);
    if (d < 1.9 && mem.vi > .3) c.faca = true; if ((mem.tl ?? 0) < mem.t) { mem.tl = mem.t + .5 + Math.random() * .8; mem.l = sorteia([-1, -.7, 0, .7, 1]); mem.ag = d > 9 && Math.random() < .25 } c.lado = T.luneta ? 0 : mem.l * (c.fogo && d > 12 ? .3 : .8); c.agacha = mem.ag && mem.vi > .5; c.frente = T.bolas && d > 6 ? .9 : d > 26 && !T.luneta ? .6 : 0; if (!c.fogo && arma(p).balas === 0) c.lado = Math.sign(mem.l || 1);
    return c;
  }
  // objetivo
  let alvo, olhar = null, acao = null; const perto = l => m.p.map((q, k) => k).filter(k => m.p[k].vivo && m.p[k].lado === p.lado && m.p[k].robo).sort((a, b) => dist(m.p[a], l) - dist(m.p[b], l))[0] === i;
  const vigia = s => { if (mem.gs !== s || !mem.g) { mem.gs = s; mem.g = GUARDA[s][(i + (Math.random() * 3 | 0)) % GUARDA[s].length] } alvo = mem.g; olhar = mem.g };
  if (B.estado === 'armada') { if (p.lado === 1 && B.t < 5.2 - p.desarma && dist(p, B) < 17) { const g = GUARDA[1 - B.local][0]; alvo = { x:g.x, z:g.z } } else if (p.lado === 1) { const s = B.local, tenta = perto(B) && !m.p.some((q, k) => k !== i && q.desarma > .5); if (tenta || B.t < 12) { alvo = B; if (dist(p, B) < 1.1) acao = 'agacha' } else { alvo = { x:B.x, z:B.z }; if (dist(p, B) < 4.5) { alvo = p; olhar = mem.ult } } } else { vigia(B.local); olhar = mem.t % 7 < 4 ? { ox:mem.g.ox, oz:mem.g.oz } : { ox:B.x, oz:B.z } } }
  else if (p.lado === 1) { let s = p.posto; if (m.alerta && m.alerta.local !== s) { mem.vai ??= mem.t + 1.5 + Math.random() * 4; if (mem.t > mem.vai) s = m.alerta.local } vigia(s) }
  else if (p.c4) { const L = LOCAIS[m.plano]; mem.pl ??= { x:L.x + (Math.random() - .5) * 2, z:L.z + (Math.random() - .5) * 1 }; alvo = mem.pl; if (dist(p, alvo) < .7 && noLocal(p.x, p.z) >= 0) acao = 'agacha' }
  else if (B.estado === 'chao' && perto(B)) alvo = B;
  else { const h = m.p[B.dono]; if (h && !h.robo && dist(p, h) > 7 && m.t > 30) { alvo = h } else vigia(m.plano) }
  if (mem.t < mem.sai) return c;
  // granada no último lugar em que viu alguém
  const u = mem.ult && mem.t - mem.ult.t < 4 ? mem.ult : null; if (p.pino) { c.puxa = true; c.olha = mem.ga; c.my = mem.ge; if (p.pino.t > .5) c.solta = true; return c }
  if (u && mem.t - u.t > .5 && !mem.jogou && dist(p, u) > 7 && dist(p, u) < 17 && Math.random() < (.25 + nivel) * PASSO * 1.5 && p.gran[0] + p.gran[1] > 0) { mem.jogou = true; p.tipoG = p.gran[0] && Math.random() < .6 || !p.gran[1] ? 0 : 1; mem.ga = Math.atan2(u.x - p.x, u.z - p.z); mem.ge = lim(dist(p, u) / 34 - .22, -.1, .35); c.puxa = true; c.olha = mem.ga; return c }
  const d = dist(p, alvo); if (acao) { c.agacha = true; return c }
  if (d > (alvo === B || alvo === mem.pl ? .55 : .9)) {
    if ((mem.tc ?? 0) < mem.t) { mem.tc = mem.t + .12; mem.w = proximo(p.x, p.z, alvo.x, alvo.z) } const a = Math.atan2(mem.w[0] - p.x, mem.w[1] - p.z); let olha = a; if (u && mem.t - u.t < 2.5 && livre(p.x, 1.5, p.z, u.x, 1.5, u.z)) olha = Math.atan2(u.x - p.x, u.z - p.z); else olha += Math.sin(mem.t * .9 + i * 2) * .25;
    c.olha = olha; const q = volta(a - p.yaw); c.frente = Math.cos(q); c.lado = -Math.sin(q); const v = p.lado === 1 && B.estado !== 'armada' || B.estado === 'mao' && !p.c4 && m.t > 85 ? .85 : 1; c.frente *= v; c.lado *= v;
    if (p.parado > .8) { mem.pr = mem.t + .5; mem.prl = sorteia([-1, 1]) } if (mem.pr > mem.t) c.lado = mem.prl;
  } else { const a = u ? Math.atan2(u.x - p.x, u.z - p.z) : olhar?.ox != null ? Math.atan2(olhar.ox - p.x, olhar.oz - p.z) : p.yaw; c.olha = a + Math.sin(mem.t * .8 + i) * .35; c.agacha = (i + m.rodada) % 3 === 0 }
  return c;
}
