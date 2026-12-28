// node teste-fases.mjs — um robô procura a saída de cada fase usando a física real do jogo
import { FASES, criarMundo, passo } from './fisica.js';
const copia = m => ({ ...m, b:{...m.b}, portoes:m.portoes.map(p=>({...p})), elevadores:m.elevadores.map(e=>({...e})), eventos:[] });
const chave = m => [m.b.x*2, m.b.y*2, m.b.vx/5, m.b.vy/5, ...m.elevadores.filter(e=>Math.abs(e.base-m.b.y)<6).map(e=>e.y)].map(Math.round).join() + (m.chao<.12);
function resolver(n, sem = ''){
  const acoes = [];
  for (const alvo of [0, null, 1]) for (const pula of sem==='pula'?[false]:[false,true]) for (const boca of sem==='boca'?[false]:[false,true])
    for (const cabeca of sem==='cabeca'?[false]:[false,true]) acoes.push({ alvo, pula, boca, cabeca });
  let fila = [criarMundo(n)]; const vistos = new Set();
  while (fila.length) { const prox = [];
    for (const m of fila) for (const a of acoes) {
      const k = copia(m); for (let i = 0; i < 24 && !k.chegou; i++) passo(k, { ...a, pula: a.pula && !i });
      if (!(k.b.x > 0 && k.b.x < 11 && k.b.y > 0 && k.b.y < k.alt)) throw Error(`fase ${n+1}: a bolinha escapou do labirinto`);
      if (k.chegou) return k.tempo;
      const c = chave(k); if (!vistos.has(c)) { vistos.add(c); prox.push(k) }
    }
    fila = prox;
  }
  return null;
}
let ok = true;
FASES.forEach((f, n) => {
  if (f.mapa.some(l => l.length !== 11)) throw Error('largura errada na fase ' + (n+1));
  const r = { completa: resolver(n), semPular: resolver(n,'pula'), semBoca: resolver(n,'boca'), semCabeca: resolver(n,'cabeca') };
  const temElev = f.mapa.join('').includes('E');
  const bom = r.completa && !r.semPular && !r.semBoca && (!temElev || !r.semCabeca); ok &&= !!bom;
  console.log(bom ? 'ok   ' : 'FALHA', n+1, f.nome, JSON.stringify(r));
});
process.exit(ok ? 0 : 1);
