// Física e fases. Não depende da tela: o teste (teste-fases.mjs) usa este mesmo arquivo.
// # parede | S início | G chegada | D portão (boca) | E elevador parado | e até onde ele sobe (cabeça)
export const FASES = [
  { nome:'Escorrega', mapa:[
    '###########',
    '#S........#',
    '#.........#',
    '########..#',
    '#.........#',
    '#....#....#',
    '#..########',
    '#.........#',
    '#.........#',
    '#######DD##',
    '#.........#',
    '#....#....#',
    '#..########',
    '#.........#',
    '#........G#',
    '###########'] },
  { nome:'Elevador', mapa:[
    '###########',
    '#S........#',
    '#.........#',
    '########..#',
    '#.........#',
    '#...ee....#',
    '#..#......#',
    '#..#......#',
    '#..#EE....#',
    '#..########',
    '#......D..#',
    '########..#',
    '#.........#',
    '#...#..#..#',
    '#..########',
    '#........G#',
    '###########'] },
  { nome:'Sobe e desce', mapa:[
    '###########',
    '#S........#',
    '#....#....#',
    '########..#',
    '#.........#',
    '#..#...#..#',
    '####DD#####',
    '#.........#',
    '#....ee...#',
    '#......#..#',
    '#......#..#',
    '#....EE#..#',
    '########..#',
    '#....D....#',
    '#..########',
    '#.........#',
    '#...ee....#',
    '#.....#...#',
    '#.....#...#',
    '#...EE#...#',
    '#######DD##',
    '#.........#',
    '#G...#....#',
    '###########'] },
  { nome:'Careta total', mapa:[
    '###########',
    '#S........#',
    '#..#..#...#',
    '########..#',
    '#..#......#',
    '#..Dee....#',
    '#..#......#',
    '#..#......#',
    '#..#EE....#',
    '#..########',
    '#.........#',
    '#...#.#...#',
    '########..#',
    '#...D.....#',
    '#..########',
    '#.........#',
    '#....ee...#',
    '#......#..#',
    '#......#..#',
    '#......#..#',
    '#....EE#..#',
    '########DD#',
    '#.........#',
    '#...#..#..#',
    '#G.########',
    '###########'] },
];
export const LARG = 11, RAIO = .42, PASSO = 1/120, ESP = .28;
const GRAV = 22, PULO = 8.4, VEL = 5, QUEDA = 11;

export function criarMundo(n){
  const mapa = FASES[n].mapa, m = { mapa, alt: mapa.length, portoes: [], elevadores: [], eventos: [], tempo: 0,
    b: { x:0, y:0, vx:0, vy:0, giro:0 }, chao: 9, pedido: 9, chegou: false, meta: null };
  mapa.forEach((l, r) => { for (let c = 0; c < LARG; c++) {
    const k = l[c];
    if (k === 'S') { m.b.x = c + .5; m.b.y = r + .5 }
    if (k === 'G') m.meta = { x: c + .5, y: r + .5 };
    if (k === 'D') m.portoes.push({ c, r, aberto: 0 });
    if (k === 'E' && l[c-1] !== 'E') {
      let topo = r; while (mapa[topo][c] !== 'e') topo--;
      m.elevadores.push({ x: c, w: 2, base: r + 1, topo: topo + 1, y: r + 1, v: 0 });
    }
  }});
  return m;
}
const perto = (b, x, y, w, h) => {
  const px = Math.max(x, Math.min(x + w, b.x)), py = Math.max(y, Math.min(y + h, b.y));
  return { dx: b.x - px, dy: b.y - py, d: Math.hypot(b.x - px, b.y - py) };
};
// cmd: alvo (0..1 na largura, ou null), pula (instante), boca, cabeca
export function passo(m, cmd){
  const dt = PASSO, b = m.b;
  if (m.chegou) return;
  m.tempo += dt; m.chao += dt; m.pedido += dt;
  if (cmd.pula) m.pedido = 0;
  for (const p of m.portoes) {
    const dentro = perto(b, p.c, p.r, 1, 1).d < RAIO - .02;
    if (cmd.boca) { if (!p.aberto) m.eventos.push('portao'); p.aberto = .5 }  // fica aberto mais meio segundo
    else if (!dentro) p.aberto = Math.max(0, p.aberto - dt);
  }
  for (const e of m.elevadores) {
    let y = cmd.cabeca ? Math.max(e.topo, e.y - 3*dt) : Math.min(e.base, e.y + 2*dt);
    if (y > e.y && b.y > e.y + ESP/2 && perto(b, e.x, y, e.w, ESP).d < RAIO) y = e.y; // não esmaga a bolinha
    e.v = (y - e.y) / dt; e.y = y;
  }
  const quer = cmd.alvo == null ? 0 : Math.max(-VEL, Math.min(VEL, (1 + cmd.alvo * (LARG-2) - b.x) * 4));
  const dv = quer - b.vx, ac = (m.chao < .1 ? 28 : 18) * dt;
  b.vx += Math.max(-ac, Math.min(ac, dv));
  b.vy = Math.min(QUEDA, b.vy + GRAV * dt);
  if (m.pedido < .18 && m.chao < .12) { b.vy = -PULO; m.pedido = m.chao = 9; m.eventos.push('pulo') }
  b.x += b.vx * dt; b.y += b.vy * dt; b.giro += b.vx * dt / RAIO;

  for (let i = 0; i < 4; i++) {
    let pior = null;
    const ver = (x, y, w, h, vy) => { const q = perto(b, x, y, w, h); if (q.d < RAIO && (!pior || q.d < pior.d)) pior = { ...q, vy } };
    for (let r = Math.floor(b.y) - 1; r <= b.y + 1; r++) for (let c = Math.floor(b.x) - 1; c <= b.x + 1; c++)
      if (m.mapa[r]?.[c] === '#') ver(c, r, 1, 1, 0);
    for (const p of m.portoes) if (!p.aberto) ver(p.c, p.r, 1, 1, 0);
    for (const e of m.elevadores) ver(e.x, e.y, e.w, ESP, e.v);
    if (!pior) break;
    const nx = pior.d > 1e-6 ? pior.dx / pior.d : 0, ny = pior.d > 1e-6 ? pior.dy / pior.d : -1, f = RAIO - pior.d;
    b.x += nx * f; b.y += ny * f;
    const vn = b.vx * nx + (b.vy - pior.vy) * ny;
    if (vn < 0) { const q = vn < -5 ? 1.25 : 1; if (vn < -5) m.eventos.push('batida'); b.vx -= q * vn * nx; b.vy -= q * vn * ny }
    if (ny < -.6 && b.vy > -PULO * .5) m.chao = 0;
  }
  if (Math.hypot(b.x - m.meta.x, b.y - m.meta.y) < .6) { m.chegou = true; m.eventos.push('chegou') }
}
