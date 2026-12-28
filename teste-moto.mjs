// node teste-moto.mjs — confere as regras da corrida e põe robôs para correr
import { TRAFEGO, NIVEIS, PISTA, PASSO, MEIA, criarCorrida, passo, computador, comandoVazio } from './moto.js';
let s = 11; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647, erro = [], certo = (ok, n) => { console.log(ok ? 'ok   ' : 'FALHA', n); if (!ok) erro.push(n) };
const roda = (seg, a, b, prep) => { const m = criarCorrida(sorte); m.coisas = []; prep?.(m); const ev = []; for (let k = 0; k < seg / PASSO; k++) { passo(m, [{ ...comandoVazio(), ...a(k, m) }, { ...comandoVazio(), ...b(k, m) }]); ev.push(...m.eventos.splice(0).map(e => e.e + e.i)) } return { m, ev } };
const nada = () => ({ acelera:1 }), lado = m => m.p.forEach((p, i) => { p.x = i ? 1 : -1; p.v = 20 });
certo(roda(.5, k => ({ acelera:1, golpe: k === 0 ? 1 : 0 }), nada, lado).ev.includes('soco1'), 'soco para o lado do outro acerta');
certo(!roda(.5, k => ({ acelera:1, golpe: k === 0 ? -1 : 0 }), nada, lado).ev.includes('soco1'), 'soco para o lado errado não acerta');
certo(roda(3, k => ({ acelera:1, golpe:1 }), nada, m => { lado(m); m.p[1].equilibrio = 20 }).ev.includes('caiu1'), 'sem equilíbrio, cai');
{ const r = roda(6, k => ({ acelera:1, golpe:1 }), nada, m => { lado(m); m.p[1].equilibrio = 20 }), o = ['caiu1','quicou1','levantou1','montou1'].map(e => r.ev.indexOf(e)); certo(o.every((n, k) => n >= 0 && (!k || n > o[k-1])), 'cai, rola, levanta, corre e monta de novo') }
certo(roda(1, k => ({ acelera:1, corrente:true }), nada, m => { lado(m); m.p[0].x = -3; m.p[0].corrente = 1 }).ev.includes('correntada1'), 'correntada alcança mais longe');
certo(!roda(1, k => ({ acelera:1, corrente:true }), nada, lado).ev.includes('gira0'), 'sem corrente não gira');
const coisa = (tipo, extra) => roda(2.5, nada, nada, m => { m.p[1].x = 5; m.p[0].v = 20; m.p[0].x = 0; m.coisas = [{ tipo, x:0, z:20, v:0 }]; extra?.(m) }).ev;
certo(coisa('nitro').includes('nitro0') && coisa('rampa').includes('pousou0') && coisa('fardo').includes('fardo0') && !coisa('fardo').includes('caiu0') && coisa('fardo', m => { m.p[0].equilibrio = 4 }).includes('caiu0') && coisa('oleo').includes('oleo0'), 'nitro, rampa, fardo e óleo funcionam');
certo(!coisa('fardo', m => { m.p[0].y = 3; m.p[0].vy = 10 }).includes('caiu0'), 'no ar, passa por cima');
{ const r = roda(4, nada, nada, m => { m.p[0].x = 5; m.p[1].x = -5; m.p[1].z = 60 }).m; certo(Math.abs(r.p[0].x) < 2.5, 'ímã traz para o meio da pista') }
{ const g = roda(1.5, k => ({ acelera:1, dir:1 }), nada, m => { m.p[0].x = 8.5; m.p[1].x = 0; m.p[0].v = m.p[1].v = 30 }).m; certo(g.p[0].v < g.p[1].v - 5, 'grama atrasa') }
let v = 0, dur = 0, maior = 0, golpes = 0, tombos = 0; const N = 300;
for (let n = 0; n < N; n++) { const m = criarCorrida(sorte), mem = [{}, {}]; while (m.fim == null) { passo(m, [0,1].map(i => computador(m, i, mem[i], .5, sorte))); maior = Math.max(maior, Math.abs(m.p[0].z - m.p[1].z)); for (const e of m.eventos.splice(0)) { golpes += e.e === 'soco' || e.e === 'correntada'; tombos += e.e === 'caiu' } if (m.t > 200) throw Error('corrida sem fim') } v += m.fim === 0; dur += m.t }
certo(v / N > .42 && v / N < .58, `justo: lado esquerdo vence ${(v/N*100).toFixed(0)}%`); certo(dur / N > 55 && dur / N < 95, `corrida média ${(dur/N).toFixed(0)}s`); certo(maior < 140, `maior distância entre as motos ${maior.toFixed(0)}m`);
{ let z = 0; const m = criarCorrida(sorte); while (m.fim == null && m.t < 200) { passo(m, [comandoVazio(), comandoVazio()]); m.eventos.length = 0 } certo(m.fim != null, 'sem nenhum gesto a corrida ainda termina') }
// Trânsito e dificuldade: um jogador mediano contra o computador de cada nível
const contra = (nivel, trafego) => { let ganhou = 0, bateu = 0, caiu = 0, carros = 0, tempo = 0; const M = 200, D = NIVEIS[nivel];
  for (let n = 0; n < M; n++) { const m = criarCorrida(sorte, { nivel, trafego }), mem = [{}, {}]; carros += m.coisas.filter(q => q.tipo === 'carro').length; while (m.fim == null) { passo(m, [computador(m, 0, mem[0], .4, sorte), computador(m, 1, mem[1], D.robo, sorte, D.ritmo)]); for (const e of m.eventos.splice(0)) if (e.i === 0) { bateu += e.e === 'carro'; caiu += e.e === 'caiu' } if (m.t > 200) throw Error('corrida sem fim') } ganhou += m.fim === 0; tempo += m.t }
  const r = { ganhou:ganhou / M, bateu:bateu / M, caiu:caiu / M, carros:carros / M, tempo:tempo / M }; console.log(`  ${D.nome}, trânsito ${TRAFEGO[trafego]}: vence ${(r.ganhou*100).toFixed(0)}%, ${r.carros.toFixed(0)} carros, ${r.bateu.toFixed(1)} batidas, ${r.caiu.toFixed(1)} tombos, ${r.tempo.toFixed(0)}s`); return r };
{ const [f, n, d] = [0,1,2].map(k => contra(k, 2)); certo(f.ganhou > n.ganhou + .08 && n.ganhou > d.ganhou + .08 && d.ganhou > .1, 'cada dificuldade é mais difícil que a anterior, e a última ainda dá para vencer'); certo(f.caiu < n.caiu && n.caiu < d.caiu, 'mais dificuldade, mais tombos') }
{ const t = [0,1,2,3].map(k => contra(1, k)); certo(t[0].carros === 0 && t.every((q, k) => !k || q.carros > t[k-1].carros * 1.5 && q.bateu > t[k-1].bateu), 'cada nível de trânsito tem mais carros e mais batidas'); certo(contra(2, 3).tempo < 110, 'no pior caso a corrida não se arrasta') }
console.log(`por corrida: ${(golpes/N).toFixed(1)} golpes certeiros, ${(tombos/N).toFixed(1)} tombos`); process.exit(erro.length ? 1 : 0);
