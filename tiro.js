// Regras do tiroteio de tinta. Não depende da tela: teste-tiro.mjs põe robôs para jogar com este mesmo arquivo.
export const LADO = 13, PASSO = 1/60, META = 5, TEMPO = 150;
export const ARMAS = [
  { nome:'Pistol',       dano:15, cad:.27, pente:12, rec:1,   vel:46, erro:.008, bolas:1 },
  { nome:'Rapid blaster',  dano:8,  cad:.1,  pente:30, rec:1.6, vel:46, erro:.03,  bolas:1 },
  { nome:'Scatter blaster',    dano:8,  cad:.8,  pente:6,  rec:1.7, vel:42, erro:.075, bolas:8 },
  { nome:'Balloon launcher',   dano:60, cad:1.1, pente:3,  rec:1.8, vel:19, erro:.01,  bolas:1, raio:2.7, cai:13 },
];
const metade = [ // cada peça aparece duas vezes, girada, para o mapa ser justo
  { x:-5.4, z:-3.2, w:1.7, d:1.7, h:1.15, t:'caixa' }, { x:-7.2, z:-3.2, w:1.7, d:1.7, h:2.3, t:'caixa' }, { x:4.8, z:-5.6, w:3.4, d:.9, h:1.15, t:'mureta' }, { x:-1.6, z:-6.6, w:1.5, d:1.5, h:1.15, t:'caixa' },
  { x:8.6, z:-1.8, w:1.1, d:1.1, h:1.15, t:'barril' }, { x:9.8, z:-2.3, w:1.1, d:1.1, h:1.15, t:'barril' }, { x:-10, z:-8, w:1.3, d:1.3, h:5, t:'pilar' }, { x:9.4, z:-9, w:1.7, d:1.7, h:1.15, t:'caixa' },
];
export const BLOCOS = [{ x:0, z:0, w:5.4, d:2.3, h:2.5, t:'container' }, ...metade, ...metade.map(b => ({ ...b, x:-b.x, z:-b.z }))];
const CASAS = [[-8,-11], [0,-11], [11,-6], [8,11], [0,11], [-11,6]], KITS = [[-11,0], [11,0]], RAIO = .42;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
export const olho = p => p.baixo > .5 ? .92 : 1.55, topo = p => 1.95 - p.baixo * .85;
const novo = (x, z, yaw) => ({ x, z, yaw, vx:0, vz:0, mx:0, my:0, baixo:0, vida:100, estado:'vivo', t:0, arma:1, balas:ARMAS.map(a => a.pente), espera:0, rec:0, seco:0, faca:0, facou:false, imune:0, pontos:0, anda:0, coice:0 });
export const comandoVazio = () => ({ lado:0, frente:0, agacha:false, fogo:false, mx:0, my:0, recarrega:false, faca:false, arma:-1 });
export const criarJogo = () => ({ p:[novo(-8, -11, 0), novo(8, 11, Math.PI)], balas:[], kits:KITS.map(([x, z]) => ({ x, z, volta:0 })), eventos:[], t:TEMPO, fim:null });
const dentro = (b, x, z, f = 0) => Math.abs(x - b.x) < b.w/2 + f && Math.abs(z - b.z) < b.d/2 + f;
export function livre(ax, ay, az, bx, by, bz){ // há linha de tiro entre dois pontos?
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .25); for (let k = 1; k < n; k++) { const q = k / n, x = ax + (bx - ax) * q, z = az + (bz - az) * q, y = ay + (by - ay) * q; if (BLOCOS.some(b => y < b.h && dentro(b, x, z))) return false } return true;
}
export const ve = (p, o) => livre(p.x, olho(p), p.z, o.x, topo(o) - .3, o.z);
function andar(p, dx, dz){ // desliza pelas paredes
  for (const [e, d] of [['x', dx], ['z', dz]]) { const v = p[e]; p[e] = lim(v + d, -LADO + RAIO, LADO - RAIO); if (BLOCOS.some(b => dentro(b, p.x, p.z, RAIO))) p[e] = v }
}
function machuca(m, i, dano, por, x, y, z){
  const p = m.p[i], o = m.p[por]; if (p.estado !== 'vivo' || p.imune > 0 || m.fim != null) return false;
  p.vida -= dano; m.eventos.push({ e:'acerto', i, por, x, y, z, dano });
  if (p.vida <= 0) { p.vida = 0; p.estado = 'pintado'; p.t = 0; p.rec = 0; if (por !== i) o.pontos++; m.eventos.push({ e:'pintou', i, por }); if (o.pontos >= META) acaba(m, por) }
  return true;
}
function acaba(m, quem){ if (m.fim == null) { m.fim = quem; m.eventos.push({ e:'fim' }) } }
export function passo(m, cmds){
  const dt = PASSO; if (m.fim == null && (m.t -= dt) <= 0) { m.t = 0; const [a, b] = m.p; acaba(m, a.pontos === b.pontos ? -1 : a.pontos > b.pontos ? 0 : 1) }
  m.p.forEach((p, i) => {
    const o = m.p[1-i], c = m.fim == null ? cmds[i] : comandoVazio(), A = ARMAS[p.arma]; p.t += dt; p.imune -= dt; p.espera -= dt; p.coice = Math.max(0, p.coice - dt * 5); p.faca = Math.max(0, p.faca - dt);
    if (p.estado === 'pintado') { if (p.t > 2.6 && m.fim == null) { const [x, z] = CASAS.slice().sort((a, b) => Math.hypot(b[0]-o.x, b[1]-o.z) - Math.hypot(a[0]-o.x, a[1]-o.z))[Math.random() * 2 | 0]; Object.assign(p, novo(x, z, Math.atan2(o.x - x, o.z - z)), { pontos:p.pontos, arma:p.arma, imune:1.6 }); m.eventos.push({ e:'nasceu', i }) } return }
    p.yaw = volta(p.yaw + volta(Math.atan2(o.x - p.x, o.z - p.z) - p.yaw) * Math.min(1, dt * 2.6)); // o corpo acompanha o rival com atraso; a mão corrige
    p.mx += (c.mx - p.mx) * .35; p.my += (c.my - p.my) * .35; p.baixo += ((c.agacha ? 1 : 0) - p.baixo) * .2;
    const s = Math.sin(p.yaw), k = Math.cos(p.yaw), v = c.agacha ? 2 : 5, al = c.lado * v, af = c.frente * v * .85, q = Math.min(1, dt * 10);
    p.vx += (s * af - k * al - p.vx) * q; p.vz += (k * af + s * al - p.vz) * q; andar(p, p.vx * dt, p.vz * dt); p.anda += Math.hypot(p.vx, p.vz) * dt;
    if (c.arma >= 0 && c.arma !== p.arma) { p.arma = c.arma; p.rec = 0; p.espera = .35; m.eventos.push({ e:'trocou', i }); return }
    if (p.rec > 0) { p.rec -= dt; if (p.rec <= 0) { p.balas[p.arma] = A.pente; m.eventos.push({ e:'pronta', i }) } }
    else if (c.recarrega && p.balas[p.arma] < A.pente) { p.rec = A.rec; m.eventos.push({ e:'recarrega', i }) }
    if (c.faca && p.faca <= 0) { p.faca = .5; p.facou = false; p.rec = 0; m.eventos.push({ e:'faca', i }) }
    if (p.faca > 0) { // investida curta
      const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < 4.2 && d > 1.1 && p.faca > .2 && o.estado === 'vivo') andar(p, (o.x - p.x) / d * 11 * dt, (o.z - p.z) / d * 11 * dt);
      if (!p.facou && p.faca < .42 && d < 1.7 && o.estado === 'vivo') { p.facou = true; if (machuca(m, 1-i, 55, i, o.x, 1.2, o.z)) m.eventos.push({ e:'facada', i }) }
    } else if (c.fogo && p.espera <= 0 && p.rec <= 0) {
      if (p.balas[p.arma] <= 0) { if (p.seco <= 0) { m.eventos.push({ e:'vazio', i }); p.seco = .4 } }
      else { p.balas[p.arma]--; p.espera = A.cad; p.coice = 1; atirar(m, i, A); m.eventos.push({ e:'tiro', i, arma:p.arma }) }
    }
    p.seco -= dt; if (p.balas[p.arma] <= 0 && p.rec <= 0) { p.vazia = (p.vazia ?? 0) + dt; if (p.vazia > 3) { p.vazia = 0; p.rec = A.rec; m.eventos.push({ e:'recarrega', i }) } } else p.vazia = 0; // esqueceu? recarrega sozinho
    for (const K of m.kits) if (K.volta <= 0 && p.vida < 100 && Math.hypot(K.x - p.x, K.z - p.z) < 1.1) { K.volta = 14; p.vida = Math.min(100, p.vida + 50); m.eventos.push({ e:'kit', i }) }
  });
  for (const K of m.kits) K.volta -= dt;
  for (const b of m.balas) for (let n = 0; n < 2 && !b.fim; n++) voar(m, b, dt / 2);
  m.balas = m.balas.filter(b => !b.fim);
}
function atirar(m, i, A){
  const p = m.p[i], o = m.p[1-i], y0 = olho(p) - .1, dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz), meio = topo(o) * .62;
  let a = p.yaw - p.mx, e = p.my; const ar = Math.atan2(dx, dz), er = Math.atan2(meio - y0, d); // yaw cresce para a esquerda da tela
  if (o.estado === 'vivo' && Math.abs(volta(a - ar)) < .55 / d + .05 && Math.abs(e - er) < 1 / d + .07) { const T = d / A.vel * .7; a = Math.atan2(dx + o.vx * T, dz + o.vz * T); e = er } // perto do alvo, a mira ajuda
  if (A.cai) e += Math.min(.5, A.cai * d / (2 * A.vel * A.vel));
  for (let k = 0; k < A.bolas; k++) { const A2 = a + (Math.random() - .5) * 2 * A.erro, E2 = e + (Math.random() - .5) * 1.4 * A.erro, h = Math.cos(E2);
    m.balas.push({ x:p.x + Math.sin(a) * .35 - Math.cos(a) * .12, y:y0, z:p.z + Math.cos(a) * .35 + Math.sin(a) * .12, vx:Math.sin(A2) * h * A.vel, vy:Math.sin(E2) * A.vel, vz:Math.cos(A2) * h * A.vel, dono:i, arma:ARMAS.indexOf(A), t:0 }) }
}
function voar(m, b, dt){
  const A = ARMAS[b.arma], ax = b.x, az = b.z, ay = b.y; b.t += dt; if (A.cai) b.vy -= A.cai * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const i = 1 - b.dono, o = m.p[i]; let n = null, bateu = false;
  if (o.estado === 'vivo' && Math.hypot(b.x - o.x, b.z - o.z) < .55 && b.y < topo(o) + .1 && b.y > 0) { bateu = true; b.fim = true; if (!A.raio) machuca(m, i, A.dano, b.dono, b.x, b.y, b.z) }
  else if (b.y <= .02) n = [0,1,0]; else if (Math.abs(b.x) > LADO) n = [-Math.sign(b.x),0,0]; else if (Math.abs(b.z) > LADO) n = [0,0,-Math.sign(b.z)];
  else for (const c of BLOCOS) if (b.y < c.h && dentro(c, b.x, b.z)) { n = ay >= c.h ? [0,1,0] : Math.abs(ax - c.x) >= c.w/2 ? [Math.sign(ax - c.x),0,0] : [0,0,Math.sign(az - c.z) || 1]; if (n[1]) b.y = c.h; else if (n[0]) b.x = c.x + n[0] * c.w/2; else b.z = c.z + n[2] * c.d/2; break }
  if (n) { b.fim = true; b.x = lim(b.x, -LADO, LADO); b.z = lim(b.z, -LADO, LADO); if (b.y > -.5 && b.y < 5) m.eventos.push({ e:'mancha', x:b.x, y:Math.max(0, b.y), z:b.z, n, dono:b.dono, g: A.raio ? 1.7 : .3 + Math.random() * .25 }) }
  if (b.fim && A.raio) { m.eventos.push({ e:'estouro', x:b.x, y:b.y, z:b.z, dono:b.dono }); const d = Math.hypot(b.x - o.x, b.z - o.z); if (d < A.raio && (bateu || livre(b.x, b.y + .4, b.z, o.x, 1, o.z))) machuca(m, i, bateu ? A.dano + 20 : A.dano * (1 - d / A.raio * .6), b.dono, o.x, 1, o.z) }
  if (b.t > 3) b.fim = true;
}
// Adversário do computador. nivel: 0 (manso) a 1 (esperto)
export function computador(m, i, mem, nivel = .4, sorte = Math.random){
  const p = m.p[i], o = m.p[1-i], c = comandoVazio(), d = Math.hypot(o.x - p.x, o.z - p.z), vejo = o.estado === 'vivo' && ve(p, o), A = ARMAS[p.arma]; mem.t = (mem.t ?? 0) - PASSO; mem.r = (mem.r ?? 0) + PASSO;
  if (mem.t <= 0) { mem.t = .5 + sorte() * .9; mem.lado = sorte() < .2 ? 0 : sorte() < .5 ? -1 : 1; mem.frente = !vejo ? 1 : d > 9 ? .8 : d < 4 ? -.6 : sorte() - .5; mem.baixo = vejo && sorte() < .22; mem.rajada = sorte() < .5 + nivel * .4; mem.desvio = (sorte() - .5) * (1 - nivel) * .5 }
  mem.vi = vejo ? (mem.vi ?? 0) + PASSO : 0; c.lado = mem.lado; c.frente = mem.frente; c.agacha = mem.baixo;
  if (Math.hypot(p.vx, p.vz) < .6 && mem.t < .3) { mem.lado = -mem.lado || 1; mem.t = .8 } // encalhou
  const e = Math.atan2(o.x - p.x, o.z - p.z); c.mx = lim(volta(p.yaw - e) + mem.desvio + Math.sin(mem.r * 2.3) * .09 * (1 - nivel), -.6, .6); c.my = Math.atan2(topo(o) * .62 - olho(p), d);
  c.fogo = vejo && mem.vi > .75 - nivel * .5 && mem.rajada; if (p.balas[p.arma] <= 0 || !vejo && p.balas[p.arma] < A.pente * .4) c.recarrega = true;
  if (vejo && d < 3 && sorte() < .01 + nivel * .03) c.faca = true; if (sorte() < .0012) c.arma = sorte() * 4 | 0;
  return c;
}
