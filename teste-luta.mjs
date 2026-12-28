// node teste-luta.mjs — confere as regras e põe os quatro lutadores para brigar entre si
import { GOLPES, LUTADORES, ARENA, PASSO, criarLuta, passo, computador, comandoVazio } from './luta.js';
let s = 7; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
const erro = [], certo = (ok, nome) => { console.log(ok ? 'ok   ' : 'FALHA', nome); if (!ok) erro.push(nome) };
const roda = (seg, a, b, prep) => { const m = criarLuta(0, 0); m.f[0].x = 7; m.f[1].x = 9; prep?.(m); const ev = [];
  for (let i = 0; i < seg / PASSO; i++) { passo(m, [{ ...comandoVazio(), ...a(i, m) }, { ...comandoVazio(), ...b(i, m) }]); ev.push(...m.eventos.splice(0)) } return { m, ev } };
const soca = i => ({ soco: i % 30 === 0 }), nada = () => ({});
certo(roda(3, soca, nada).m.f[1].vida < 80, 'soco tira vida');
certo(roda(3, soca, () => ({ agacha:true })).m.f[1].vida === 100, 'agachar escapa do soco');
{ const d = roda(2.2, soca, () => ({ defende:true })); certo(d.m.f[1].vida > roda(2.2, soca, nada).m.f[1].vida, 'defender protege'); certo(d.ev.some(e => e.e === 'tonto'), 'defender para sempre deixa tonto') }
const poder = i => ({ poder: i === 1 }), cheio = m => { m.f[0].energia = 100; m.f[0].x = 4; m.f[1].x = 11 };
certo(roda(3, poder, nada, cheio).m.f[1].vida === 80, 'poder acerta quem fica parado');
certo(roda(3, poder, (i, m) => ({ pulo: m.poderes.some(p => m.f[1].x - p.x < 2.8) }), cheio).m.f[1].vida === 100, 'pular escapa do poder');
certo(!roda(1, poder, nada, m => { m.f[0].energia = 99 }).ev.some(e => e.e === 'carrega'), 'poder só com a energia cheia');
certo(roda(4, () => ({ soco:true }), nada, m => { m.f[0].x = 3; m.f[1].x = 12 }).m.f[1].vida < 100, 'só socando, sem andar, ainda alcança');
const qual = (cmd, prep, seg = 1.2) => roda(seg, cmd, nada, prep).ev.filter(e => e.e === 'soco_ar').map(e => e.mov).join(), uma = o => i => i === 20 ? o : {}, cheia = m => { m.f[0].energia = 100 };
certo(qual(i => ({ soco: i % 24 === 0 }), null, 1.8).startsWith('jab,jab,gancho,direto'), 'socos seguidos viram combo');
certo(qual(uma({ soco:true })) === 'jab', 'um soco só é um soco');
certo(qual(uma({ sobe:true })) === 'cima', 'erguer o punho: gancho de baixo');
certo(qual(uma({ duplo:true })) === 'duplo' && qual(i => i === 20 ? { soco:true } : i === 25 ? { duplo:true } : {}).endsWith('duplo'), 'as duas mãos: marretada');
certo(qual(i => ({ agacha:true, soco:i === 20 })) === 'rasteira', 'agachado: rasteira');
certo(qual(i => ({ andar:1, soco:i === 20 })) === 'chute' && qual(i => ({ andar:-1, soco:i === 20 })) === 'giratorio', 'inclinado: chutes');
certo(qual(i => ({ pulo:i === 5, soco:i === 20 })) === 'voadora', 'no ar: voadora');
certo(qual(i => ({ agacha:i < 20, sobe:i === 30 }), cheia) === 'dragao' && qual(i => ({ agacha:i < 20, sobe:i === 30 })) === 'cima', 'agacha e sobe: dragão, se tiver energia');
certo(qual(i => ({ andar:i < 10 ? -1 : i < 20 ? 1 : 0, soco:i === 25 }), cheia) === 'furacao', 'de um lado para o outro: furacão');
certo(roda(1, i => ({ agacha:true, soco:i === 1 }), () => ({ agacha:true })).m.f[1].vida < 100, 'agachar não escapa da rasteira');
{ const v = {}; for (const k in GOLPES) { const p = roda(2, i => ({ golpe:i === 3 ? k : null, pulo:k === 'voadora' && i === 1 }), nada, m => { cheia(m); m.f[1].x = 8.8 }).m; v[k] = 100 - p.f[1].vida } certo(Object.values(v).every(d => d > 3), 'todos os golpes acertam: ' + Object.entries(v).map(([k, d]) => k + ' ' + d.toFixed(0)).join(', ')) }
const N = 160, ganhou = LUTADORES.map(() => [0, 0]); const usos = {}; let dur = 0, n = 0, noc = 0;
LUTADORES.forEach((_, a) => LUTADORES.forEach((_, b) => { if (a !== b) for (let k = 0; k < N; k++) {
  const m = criarLuta(a, b), mem = [{}, {}];
  while (m.fim === null) { passo(m, [computador(m, 0, mem[0], .5, sorte), computador(m, 1, mem[1], .5, sorte)]); for (const e of m.eventos) if (e.e === 'soco_ar') usos[e.mov] = (usos[e.mov] ?? 0) + 1; m.eventos.length = 0;
    for (const f of m.f) if (!(f.x >= .99 && f.x <= ARENA - .99 && f.y >= 0 && f.vida >= 0)) throw Error('lutador fora da arena') }
  ganhou[a][1]++; ganhou[b][1]++; if (m.fim >= 0) ganhou[m.fim ? b : a][0]++; dur += 60 - m.t; n++; noc += m.nocaute;
}}));
ganhou.forEach(([v, t], i) => certo(v / t > .4 && v / t < .6, `${LUTADORES[i].nome} vence ${(v / t * 100).toFixed(0)}%`));
console.log(`round médio ${(dur / n).toFixed(0)}s, nocaute em ${(noc / n * 100).toFixed(0)}%`);
console.log(usos); process.exit(erro.length ? 1 : 0);
