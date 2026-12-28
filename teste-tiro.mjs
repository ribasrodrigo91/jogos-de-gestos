// node teste-tiro.mjs — confere as regras do tiroteio e põe robôs para jogar
import { ARMAS, BLOCOS, LADO, META, PASSO, criarJogo, passo, computador, comandoVazio, ve } from './tiro.js';
const erro = [], certo = (ok, n) => { console.log(ok ? 'ok   ' : 'FALHA', n); if (!ok) erro.push(n) };
const cena = (seg, a, b, prep) => { const m = criarJogo(), ev = []; Object.assign(m.p[0], { x:-4, z:-9.5, yaw:Math.PI/2 }); Object.assign(m.p[1], { x:3, z:-9.5, yaw:-Math.PI/2 }); prep?.(m); for (let k = 0; k < seg / PASSO; k++) { passo(m, [{ ...comandoVazio(), ...a?.(k, m) }, { ...comandoVazio(), ...b?.(k, m) }]); ev.push(...m.eventos.splice(0).map(e => e.e + (e.i ?? ''))) } return { m, ev } };
const fogo = () => ({ fogo:true });
for (let n = 0; n < 4; n++) certo(cena(3, fogo, null, m => { m.p[0].arma = n }).m.p[1].vida < 70, `${ARMAS[n].nome} acerta`);
certo(cena(1.5, () => ({ fogo:true, mx:.5 })).m.p[1].vida === 100, 'mira fora não acerta');
{ const f = v => cena(.6, () => ({ lado:v })).m.p[0]; certo(f(1).z > -9.4 && f(-1).z < -9.6 || f(1).z < -9.6 && f(-1).z > -9.4, 'anda para os lados') ; const p = f(1), dir = [-Math.cos(Math.PI/2), Math.sin(Math.PI/2)]; certo((p.z + 9.5) * dir[1] > 0, 'inclinar para a direita anda para a direita') }
{ const r = cena(6, fogo, () => ({ lado:1 }), m => { m.p[1].z = -11; m.p[1].x = 9; }); const parado = cena(6, fogo, null, m => { m.p[1].z = -11; m.p[1].x = 9 }); certo(parado.m.p[0].pontos >= 1, 'parado vira alvo fácil') }
{ const r = cena(1, fogo, () => ({ agacha:true }), m => { Object.assign(m.p[0], { x:4.8, z:-10, yaw:0 }); Object.assign(m.p[1], { x:4.8, z:-4.5, yaw:Math.PI, baixo:1 }) }); certo(r.m.p[1].vida === 100, 'agachado atrás da mureta fica protegido') }
{ const r = cena(1, fogo, null, m => { Object.assign(m.p[0], { x:4.8, z:-10, yaw:0 }); Object.assign(m.p[1], { x:4.8, z:-4.5, yaw:Math.PI }) }); certo(r.m.p[1].vida < 100, 'em pé atrás da mureta leva tinta') }
{ const r = cena(5, fogo, null, m => { m.p[1].x = 11; m.p[1].z = 11; m.p[0].x = -11; m.p[0].z = 11.5; m.p[0].my = 1; }); certo(r.ev.includes('vazio0'), 'acaba a munição') }
{ const r = cena(3, k => ({ recarrega: k === 5 }), null, m => { m.p[0].balas[1] = 0 }); certo(r.ev.includes('recarrega0') && r.ev.includes('pronta0') && r.m.p[0].balas[1] === 30, 'recarregar enche o pente') }
certo(cena(1, k => ({ faca: k === 3 }), null, m => { m.p[1].x = -1.5 }).ev.includes('facada0'), 'facada avança e acerta de perto'); certo(!cena(1, k => ({ faca: k === 3 })).ev.includes('facada0'), 'facada de longe não acerta');
certo(cena(1, k => ({ arma: k === 3 ? 2 : -1 })).m.p[0].arma === 2, 'troca de arma');
certo(cena(1, null, null, m => { Object.assign(m.p[0], { x:-11, z:0, vida:30 }) }).m.p[0].vida === 80, 'kit recupera');
let v = 0, dur = 0, pts = 0, preso = 0; const N = 120;
for (let n = 0; n < N; n++) { const m = criarJogo(), mem = [{}, {}]; while (m.fim == null) { passo(m, [0,1].map(i => computador(m, i, mem[i], .5))); m.eventos.length = 0; for (const p of m.p) if (Math.abs(p.x) > LADO || Math.abs(p.z) > LADO || BLOCOS.some(b => Math.abs(p.x - b.x) < b.w/2 && Math.abs(p.z - b.z) < b.d/2)) preso++ } v += m.fim === 0; dur += 150 - m.t; pts += m.p[0].pontos + m.p[1].pontos }
certo(!preso, 'ninguém atravessa parede'); certo(v / N > .36 && v / N < .64, `justo: lado esquerdo vence ${(v/N*100).toFixed(0)}%`); certo(pts / N > 4, `pontos por partida ${(pts/N).toFixed(1)}`); console.log(`partida média ${(dur/N).toFixed(0)}s`);
for (const [a, b] of [[.2, .8]]) { let w = 0; for (let n = 0; n < 60; n++) { const m = criarJogo(), mem = [{}, {}]; while (m.fim == null) { passo(m, [computador(m, 0, mem[0], a), computador(m, 1, mem[1], b)]); m.eventos.length = 0 } w += m.fim === 1 } certo(w > 40, `robô esperto ganha do manso ${w}/60`) }
process.exit(erro.length ? 1 : 0);
