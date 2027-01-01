// Regras do tiroteio futurista, de 2 a 4 jogadores, cada um por si. Não depende da tela: teste-tiro.mjs põe robôs para jogar com este mesmo arquivo.
export const LADO = 13, PASSO = 1/60, META = 5, TEMPO = 150;
export const ARMAS = [
  { nome:'Pulse pistol',       dano:15, cad:.27, pente:12, rec:1,   vel:46, erro:.008, bolas:1 },
  { nome:'Plasma rifle',  dano:8,  cad:.1,  pente:30, rec:1.6, vel:46, erro:.03,  bolas:1 },
  { nome:'Arc shotgun',    dano:8,  cad:.8,  pente:6,  rec:1.7, vel:42, erro:.075, bolas:8 },
  { nome:'Gravity launcher',   dano:60, cad:1.1, pente:3,  rec:1.8, vel:19, erro:.01,  bolas:1, raio:2.7, cai:13 },
  { nome:'Twin blasters', dano:11, cad:.24, pente:28, rec:1.5, vel:46, erro:.012, bolas:1, dupla:true }, // uma mira para cada mão
];
const metade = [ // cada peça aparece duas vezes, girada, para o mapa ser justo
  { x:-5.4, z:-3.2, w:1.7, d:1.7, h:1.15, t:'caixa' }, { x:-7.2, z:-3.2, w:1.7, d:1.7, h:2.3, t:'caixa' }, { x:4.8, z:-5.6, w:3.4, d:.9, h:1.15, t:'mureta' }, { x:-1.6, z:-6.6, w:1.5, d:1.5, h:1.15, t:'caixa' },
  { x:8.6, z:-1.8, w:1.1, d:1.1, h:1.15, t:'tanque' }, { x:9.8, z:-2.3, w:1.1, d:1.1, h:1.15, t:'tanque' }, { x:-10, z:-8, w:1.3, d:1.3, h:5, t:'pilar' }, { x:9.4, z:-9, w:1.7, d:1.7, h:1.15, t:'caixa' },
];
const gira = l => [...l, ...l.map(b => ({ ...b, x:-b.x, z:-b.z }))];
const BLOCOS = [{ x:0, z:0, w:5.4, d:2.3, h:2.5, t:'reator' }, ...gira(metade)];
const CASAS = [[-8,-11], [0,-11], [11,-6], [8,11], [0,11], [-11,6]], KITS = [[-11,0], [11,0]], RAIO = .42, INICIO = [[-8,-11], [8,11], [11,-6], [-11,6]];
// Quintal com piscina: todos nascem só com a pistola, e as outras armas ficam pelo chão
const QUINTAL = [{ x:0, z:0, w:1.7, d:1.7, h:1.05, t:'ilha' }, ...gira([
  { x:-7.5, z:-4.7, w:.9, d:.9, h:5, t:'coluna' }, { x:7.5, z:-4.7, w:.9, d:.9, h:5, t:'coluna' }, { x:0, z:-6.3, w:4, d:.8, h:1.15, t:'canteiro' }, { x:-5.4, z:-7.6, w:1.5, d:1.5, h:2.3, t:'caixote' }, { x:5.2, z:-7.4, w:1.5, d:1.5, h:1.15, t:'caixote' },
  { x:10, z:-1.6, w:1.5, d:1.5, h:1.15, t:'caixote' }, { x:11.7, z:-11.7, w:2.2, d:2.2, h:2.7, t:'cabine' }, { x:3.4, z:-11.3, w:.9, d:2, h:.5, t:'cadeira' }, { x:5.4, z:-11.3, w:.9, d:2, h:.5, t:'cadeira' },
])];
const NO_CHAO = gira([{ a:1, x:-8, z:-8.4 }, { a:2, x:-9.9, z:-8.4 }, { a:4, x:-6.3, z:-9.8 }, { a:1, x:9, z:-6.2 }, { a:2, x:9, z:-8.4 }, { a:4, x:10.8, z:-3.6 }, { a:1, x:0, z:-8.6 }, { a:3, x:3, z:0 }]);
// chao: armas para pegar; piscina: meia largura, meio comprimento e fundura, com degraus de `degrau` metros em volta
export const MAPAS = [{ blocos:BLOCOS, chao:[] }, { blocos:BLOCOS, chao:[] }, { blocos:QUINTAL, chao:NO_CHAO, piscina:{ x:6.4, z:3.8, fundo:.75, degrau:.9, agua:-.2 } }];
const TODAS = (1 << ARMAS.length) - 1, VOLTA_ARMA = 9;
export const altura = (R, x, z) => { const P = R.piscina; return P ? -P.fundo * lim(Math.min(P.x - Math.abs(x), P.z - Math.abs(z)) / P.degrau, 0, 1) : 0 }; // altura do piso
export const temArma = (p, a) => !!(p.tem >> a & 1);
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
const ANDA = 3.4, PULA = 4.9, PESO = 11; // velocidades, em metros por segundo
export const olho = p => (p.baixo > .5 ? .92 : 1.55) + p.y, topo = p => 1.95 - p.baixo * .85 + p.y;
const novo = (x, z, yaw) => ({ x, z, yaw, vx:0, vz:0, y:0, vy:0, mx:0, my:0, mx2:0, my2:0, coice2:0, espera2:0, baixo:0, vida:100, estado:'vivo', t:0, arma:1, balas:ARMAS.map(a => a.pente), espera:0, rec:0, seco:0, faca:0, facou:false, imune:0, pontos:0, anda:0, coice:0, alvo:-1, tAlvo:0, calmo:0, guia:0, susto:-1, tem:TODAS });
export const comandoVazio = () => ({ lado:0, frente:0, agacha:false, fogo:false, mx:0, my:0, fogo2:false, mx2:0, my2:0, pulo:false, recarrega:false, faca:false, arma:-1, troca:false, guia:false, ajuda:1 }); // guia: desvia sozinho dos obstáculos ao correr
const armado = R => R.chao.length ? { arma:0, tem:1 } : {};
export const criarJogo = (n = 2, meta = META, mapa = 0) => ({ meta, R:MAPAS[mapa], chao:MAPAS[mapa].chao.map(c => ({ ...c, volta:0 })), p:INICIO.slice(0, n).map(([x, z]) => ({ ...novo(x, z, Math.atan2(-x, -z)), ...armado(MAPAS[mapa]) })), balas:[], kits:KITS.map(([x, z]) => ({ x, z, volta:0 })), eventos:[], t:TEMPO, fim:null });
const dentro = (b, x, z, f = 0) => Math.abs(x - b.x) < b.w/2 + f && Math.abs(z - b.z) < b.d/2 + f;
export function livre(R, ax, ay, az, bx, by, bz){ // há linha de tiro entre dois pontos?
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / .25); for (let k = 1; k < n; k++) { const q = k / n, x = ax + (bx - ax) * q, z = az + (bz - az) * q, y = ay + (by - ay) * q; if (R.blocos.some(b => y < b.h && dentro(b, x, z))) return false } return true;
}
export const ve = (m, p, o) => livre(m.R, p.x, olho(p), p.z, o.x, topo(o) - .3, o.z);
// Quem cada um encara: o mais perto, de preferência à vista, e quem acabou de acertar
function escolherAlvo(m, i){
  const p = m.p[i], atual = m.p[p.alvo]; p.tAlvo -= PASSO; if (atual?.estado === 'vivo' && p.tAlvo > 0) return atual;
  p.tAlvo = .35; let melhor = -1, nota = 1e9;
  m.p.forEach((o, k) => { if (k === i || o.estado !== 'vivo') return; const q = Math.hypot(o.x - p.x, o.z - p.z) + (ve(m, p, o) ? 0 : 12) - (k === p.alvo ? 4 : 0) - (k === p.susto ? 5 : 0); if (q < nota) { nota = q; melhor = k } });
  p.susto = -1; if (melhor >= 0) p.alvo = melhor; else if (p.alvo < 0) p.alvo = i ? 0 : 1; return m.p[p.alvo];
}
const passa = (R, x, z, a) => { for (const d of [.5, 1, 1.5]) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (Math.abs(X) > LADO - RAIO || Math.abs(Z) > LADO - RAIO || R.blocos.some(b => dentro(b, X, Z, RAIO + .05))) return false } return true };
function rumo(R, p, a){ // ângulo livre mais perto do desejado; guarda o lado escolhido para não ficar indo e voltando
  if (passa(R, p.x, p.z, a)) { p.guia *= .96; if (Math.abs(p.guia) < .2) p.guia = 0; return a }
  const l = Math.sign(p.guia) || (passa(R, p.x, p.z, a + .9) ? 1 : -1); for (const s of [l, -l]) for (const d of [.5, .9, 1.3, 1.7, 2.1]) if (passa(R, p.x, p.z, a + s * d)) { p.guia = s; return a + s * d } return a + l * 2.6;
}
function andar(R, p, dx, dz){ // desliza pelas paredes
  for (const [e, d] of [['x', dx], ['z', dz]]) { const v = p[e]; p[e] = lim(v + d, -LADO + RAIO, LADO - RAIO); if (R.blocos.some(b => dentro(b, p.x, p.z, RAIO))) p[e] = v }
}
// Arma do chão que vale a pena buscar: quem só tem a pistola vai mais longe; o robô procura em volta toda. Inclinar o corpo escolhe para que lado
function armaPerto(m, p, a, busca){
  const longe = busca ? 30 : p.tem === 1 ? 6.5 : 3, abre = busca ? 9 : p.tem === 1 ? 1.4 : .7; let melhor = null, nota = 1e9;
  for (const c of m.chao) { if (c.volta > 0 || temArma(p, c.a)) continue; const d = Math.hypot(c.x - p.x, c.z - p.z), t = Math.abs(volta(Math.atan2(c.x - p.x, c.z - p.z) - a)); if (d > longe || t > abre) continue; const q = d + (busca ? 0 : t * 3); if (q < nota) { nota = q; melhor = c } } return melhor;
}
function machuca(m, i, dano, por, x, y, z){
  const p = m.p[i], o = m.p[por]; if (p.estado !== 'vivo' || p.imune > 0 || m.fim != null) return false;
  p.vida -= dano; p.susto = por; p.calmo = 0; m.eventos.push({ e:'acerto', i, por, x, y, z, dano });
  if (p.vida <= 0) { p.vida = 0; p.estado = 'caido'; p.t = 0; p.rec = 0; if (por !== i) o.pontos++; m.eventos.push({ e:'derrubou', i, por }); if (o.pontos >= m.meta) acaba(m, por) }
  return true;
}
function acaba(m, quem){ if (m.fim == null) { m.fim = quem; m.eventos.push({ e:'fim' }) } }
export function passo(m, cmds){
  const dt = PASSO; if (m.fim == null && (m.t -= dt) <= 0) { m.t = 0; const q = m.p.map(p => p.pontos), M = Math.max(...q); acaba(m, q.filter(v => v === M).length > 1 ? -1 : q.indexOf(M)) }
  m.p.forEach((p, i) => {
    const o = escolherAlvo(m, i), c = m.fim == null ? cmds[i] : comandoVazio(), A = ARMAS[p.arma]; p.t += dt; p.imune -= dt; p.espera -= dt; p.espera2 -= dt; p.coice = Math.max(0, p.coice - dt * 5); p.coice2 = Math.max(0, p.coice2 - dt * 5); p.faca = Math.max(0, p.faca - dt);
    if (p.estado === 'caido') { if (p.t > 2.6 && m.fim == null) { const perto = c => Math.min(...m.p.filter(q => q !== p && q.estado === 'vivo').map(q => Math.hypot(c[0] - q.x, c[1] - q.z)), 99), [x, z] = CASAS.slice().sort((a, b) => perto(b) - perto(a))[Math.random() * 2 | 0]; Object.assign(p, novo(x, z, Math.atan2(o.x - x, o.z - z)), { pontos:p.pontos, arma:p.arma, alvo:p.alvo, imune:1.6 }, armado(m.R)); m.eventos.push({ e:'nasceu', i }) } return }
    p.yaw = volta(p.yaw + volta(Math.atan2(o.x - p.x, o.z - p.z) - p.yaw) * Math.min(1, dt * 2.6)); // o corpo acompanha o rival com atraso; a mão corrige
    p.mx += (c.mx - p.mx) * .35; p.my += (c.my - p.my) * .35; p.mx2 += (c.mx2 - p.mx2) * .35; p.my2 += (c.my2 - p.my2) * .35; const piso = altura(m.R, p.x, p.z), nagua = !!m.R.piscina && p.y < m.R.piscina.agua; if (c.pulo && p.vy === 0) { p.vy = PULA; m.eventos.push({ e:'pulou', i }) } if (p.vy !== 0) { p.vy -= PESO * dt; p.y += p.vy * dt; if (p.y <= piso) { p.y = piso; p.vy = 0 } } else p.y = piso; if (nagua !== !!p.molhado) { p.molhado = nagua; m.eventos.push({ e:'agua', x:p.x, y:m.R.piscina.agua, z:p.z, dono:i, g:1 }) } p.baixo += ((c.agacha ? 1 : 0) - p.baixo) * .2;
    const s = Math.sin(p.yaw), k = Math.cos(p.yaw), v = (c.agacha ? 1.7 : ANDA) * (nagua ? .72 : 1), al = c.lado * v, af = c.frente * v * .85, q = Math.min(1, dt * 10); let wx = s * af - k * al, wz = k * af + s * al;
    if (c.guia && c.frente > .05) { const f = Math.hypot(wx, wz); const alvo = armaPerto(m, p, Math.atan2(wx, wz), c.busca); if (!alvo && Math.hypot(o.x - p.x, o.z - p.z) < 2.6) wx = wz = 0; else { const a = rumo(m.R, p, alvo ? Math.atan2(alvo.x - p.x, alvo.z - p.z) : Math.atan2(wx, wz)); wx = Math.sin(a) * f; wz = Math.cos(a) * f } }
    p.vx += (wx - p.vx) * q; p.vz += (wz - p.vz) * q; andar(m.R, p, p.vx * dt, p.vz * dt); p.anda += Math.hypot(p.vx, p.vz) * dt;
    if (c.troca) { c.arma = p.arma; do c.arma = (c.arma + 1) % ARMAS.length; while (!temArma(p, c.arma)) } if (c.arma >= 0 && !temArma(p, c.arma)) c.arma = -1;
    if (c.arma >= 0 && c.arma !== p.arma) { p.arma = c.arma; p.rec = 0; p.espera = .35; m.eventos.push({ e:'trocou', i }); return }
    if (p.rec > 0) { p.rec -= dt; if (p.rec <= 0) { p.balas[p.arma] = A.pente; m.eventos.push({ e:'pronta', i }) } }
    else if (c.recarrega && p.balas[p.arma] < A.pente) { p.rec = A.rec; m.eventos.push({ e:'recarrega', i }) }
    const d0 = Math.hypot(o.x - p.x, o.z - p.z), fogo = c.fogo || A.dupla && c.fogo2; p.calmo = fogo ? 0 : p.calmo + dt;
    if ((c.faca || fogo && d0 < 1.7 && o.estado === 'vivo') && p.faca <= 0) { // de tão perto, o tiro vira lâmina
      p.faca = .5; p.facou = false; p.rec = 0; m.eventos.push({ e:'faca', i }) }
    if (p.faca > 0) { // investida curta
      const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < 4.2 && d > 1.1 && p.faca > .2 && o.estado === 'vivo') andar(m.R, p, (o.x - p.x) / d * 11 * dt, (o.z - p.z) / d * 11 * dt);
      if (!p.facou && p.faca < .42 && d < 1.7 && o.estado === 'vivo') { p.facou = true; if (machuca(m, p.alvo, 55, i, o.x, 1.2, o.z)) m.eventos.push({ e:'facada', i }) }
    } else for (const h of A.dupla ? ['', '2'] : ['']) if (c['fogo' + h] && p['espera' + h] <= 0 && p.rec <= 0) {
      if (p.balas[p.arma] <= 0) { if (p.seco <= 0) { m.eventos.push({ e:'vazio', i }); p.seco = .4 } }
      else { p.balas[p.arma]--; p['espera' + h] = A.cad; p['coice' + h] = 1; atirar(m, i, A, c.ajuda || 1, h); m.eventos.push({ e:'tiro', i, arma:p.arma }) }
    }
    p.seco -= dt; if (p.balas[p.arma] <= 0 && p.rec <= 0) { p.vazia = (p.vazia ?? 0) + dt; if (p.vazia > .35) { p.vazia = 0; p.rec = A.rec; m.eventos.push({ e:'recarrega', i }) } } else p.vazia = 0; // recarrega sozinho: vazio, ou meio vazio e sem atirar
    if (p.calmo > 2.5 && p.rec <= 0 && p.balas[p.arma] < A.pente * .7) { p.rec = A.rec; m.eventos.push({ e:'recarrega', i }) }
    for (const K of m.kits) if (K.volta <= 0 && p.vida < 100 && Math.hypot(K.x - p.x, K.z - p.z) < 1.1) { K.volta = 14; p.vida = Math.min(100, p.vida + 50); m.eventos.push({ e:'kit', i }) }
    for (const K of m.chao) if (K.volta <= 0 && Math.hypot(K.x - p.x, K.z - p.z) < 1 && (!temArma(p, K.a) || p.balas[K.a] < ARMAS[K.a].pente)) { // arma nova já vem para a mão; repetida, enche o pente
      K.volta = VOLTA_ARMA; p.balas[K.a] = ARMAS[K.a].pente; if (!temArma(p, K.a)) { p.tem |= 1 << K.a; p.arma = K.a; p.espera = .35 } if (p.arma === K.a) p.rec = 0; m.eventos.push({ e:'pegou', i, arma:K.a }) }
  });
  for (const K of m.chao) K.volta -= dt; for (const K of m.kits) K.volta -= dt;
  for (const b of m.balas) for (let n = 0; n < 2 && !b.fim; n++) voar(m, b, dt / 2);
  m.balas = m.balas.filter(b => !b.fim);
}
function atirar(m, i, A, ajuda, h){ // h: '' = mão direita, '2' = esquerda, só na arma dupla
  const p = m.p[i], y0 = olho(p) - .1; let a = p.yaw - p['mx' + h], e = p['my' + h]; // yaw cresce para a esquerda da tela
  const torto = q => Math.abs(volta(a - Math.atan2(q.x - p.x, q.z - p.z))), o = m.p.filter((q, k) => k !== i && q.estado === 'vivo').sort((q, w) => torto(q) - torto(w))[0] ?? m.p[p.alvo], dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz), ar = Math.atan2(dx, dz), er = Math.atan2(Math.max(o.y + (topo(o) - o.y) * .62, o.y < 0 ? .15 : 0) - y0, d), lado = A.dupla ? h ? -.2 : .2 : .12;
  if (o.estado === 'vivo' && Math.abs(volta(a - ar)) < (.55 / d + .05) * ajuda && Math.abs(e - er) < (1 / d + .07) * ajuda) { const T = d / A.vel * .7; a = Math.atan2(dx + o.vx * T, dz + o.vz * T); e = er } // perto do alvo, a mira ajuda
  if (A.cai) e += Math.min(.5, A.cai * d / (2 * A.vel * A.vel));
  for (let k = 0; k < A.bolas; k++) { const A2 = a + (Math.random() - .5) * 2 * A.erro, E2 = e + (Math.random() - .5) * 1.4 * A.erro, q = Math.cos(E2);
    m.balas.push({ x:p.x + Math.sin(a) * .35 - Math.cos(a) * lado, y:y0, z:p.z + Math.cos(a) * .35 + Math.sin(a) * lado, vx:Math.sin(A2) * q * A.vel, vy:Math.sin(E2) * A.vel, vz:Math.cos(A2) * q * A.vel, dono:i, arma:ARMAS.indexOf(A), t:0 }) }
}
function voar(m, b, dt){
  const A = ARMAS[b.arma], ax = b.x, az = b.z, ay = b.y; b.t += dt; if (A.cai) b.vy -= A.cai * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  let n = null, direto = -1;
  m.p.forEach((o, i) => { if (i !== b.dono && !b.fim && o.estado === 'vivo' && Math.hypot(b.x - o.x, b.z - o.z) < .55 && b.y < topo(o) + .1 && b.y > o.y) { direto = i; b.fim = true; if (!A.raio) machuca(m, i, A.dano, b.dono, b.x, b.y, b.z) } });
  const P = m.R.piscina, piso = altura(m.R, b.x, b.z);
  if (direto >= 0) ;
  else if (P && piso < P.agua && b.y <= P.agua) { b.fim = true; m.eventos.push({ e:'agua', x:b.x, y:P.agua, z:b.z, dono:b.dono, g:.4 }) }
  else if (b.y <= piso + .02) n = [0,1,0]; else if (Math.abs(b.x) > LADO) n = [-Math.sign(b.x),0,0]; else if (Math.abs(b.z) > LADO) n = [0,0,-Math.sign(b.z)];
  else for (const c of m.R.blocos) if (b.y < c.h && dentro(c, b.x, b.z)) { n = ay >= c.h ? [0,1,0] : Math.abs(ax - c.x) >= c.w/2 ? [Math.sign(ax - c.x),0,0] : [0,0,Math.sign(az - c.z) || 1]; if (n[1]) b.y = c.h; else if (n[0]) b.x = c.x + n[0] * c.w/2; else b.z = c.z + n[2] * c.d/2; break }
  if (n) { b.fim = true; b.x = lim(b.x, -LADO, LADO); b.z = lim(b.z, -LADO, LADO); if (b.y > -.5 && b.y < 5) m.eventos.push({ e:'marca', x:b.x, y:Math.max(piso, b.y), z:b.z, n, dono:b.dono, g: A.raio ? 1.4 : .16 + Math.random() * .14 }) }
  if (b.fim && A.raio) { m.eventos.push({ e:'estouro', x:b.x, y:b.y, z:b.z, dono:b.dono }); m.p.forEach((o, i) => { if (i === b.dono) return; const d = Math.hypot(b.x - o.x, b.z - o.z), bateu = i === direto; if (d < A.raio && (bateu || livre(m.R, b.x, b.y + .4, b.z, o.x, 1, o.z))) machuca(m, i, bateu ? A.dano + 20 : A.dano * (1 - d / A.raio * .6), b.dono, o.x, 1, o.z) }) }
  if (b.t > 3) b.fim = true;
}
// Adversário do computador. nivel: 0 (manso) a 1 (esperto)
export function computador(m, i, mem, nivel = .4, sorte = Math.random){
  const p = m.p[i], o = m.p[p.alvo] ?? m.p[i ? 0 : 1], c = comandoVazio(), d = Math.hypot(o.x - p.x, o.z - p.z), vejo = o.estado === 'vivo' && ve(m, p, o), A = ARMAS[p.arma]; mem.t = (mem.t ?? 0) - PASSO; mem.r = (mem.r ?? 0) + PASSO;
  if (mem.t <= 0) { mem.t = .5 + sorte() * .9; mem.lado = sorte() < .2 ? 0 : sorte() < .5 ? -1 : 1; mem.frente = !vejo ? 1 : d > 9 ? .8 : d < 4 ? -.6 : sorte() - .5; mem.baixo = vejo && sorte() < .22; mem.rajada = sorte() < .5 + nivel * .4; mem.desvio = (sorte() - .5) * (1 - nivel) * .5 }
  mem.vi = vejo ? (mem.vi ?? 0) + PASSO : 0; c.lado = mem.lado; c.frente = mem.frente; c.agacha = mem.baixo;
  if (Math.hypot(p.vx, p.vz) < .6 && mem.t < .3) { mem.lado = -mem.lado || 1; mem.t = .8 } // encalhou
  if (p.tem === 1 && m.chao.some(k => k.volta <= 0)) { c.guia = c.busca = true; c.frente = 1; c.lado = 0; c.agacha = false } // só com a pistola: vai buscar arma
  const e = Math.atan2(o.x - p.x, o.z - p.z); c.mx = lim(volta(p.yaw - e) + mem.desvio + Math.sin(mem.r * 2.3) * .09 * (1 - nivel), -.6, .6); c.my = Math.atan2(topo(o) * .62 - olho(p), d);
  c.fogo = c.fogo2 = vejo && mem.vi > .75 - nivel * .5 && mem.rajada; c.mx2 = c.mx; c.my2 = c.my; if (vejo && sorte() < .003) c.pulo = true; if (p.balas[p.arma] <= 0 || !vejo && p.balas[p.arma] < A.pente * .4) c.recarrega = true;
  if (vejo && d < 3 && sorte() < .01 + nivel * .03) c.faca = true; if (sorte() < .0012) c.arma = sorte() * ARMAS.length | 0;
  return c;
}

// ---------- partida a distância ----------
// Quem abriu a sala roda as regras e manda o estado; os outros mandam comandos e desenham o que chega, adivinhando o movimento entre um pacote e outro.
const NUM = ['x','z','yaw','vx','vz','mx','my','baixo','vida','t','arma','espera','rec','faca','imune','pontos','anda','coice','alvo','y','vy','mx2','my2','coice2'], doisDig = v => Math.round(v * 100) / 100, num = (v, a = -1e4, b = 1e4) => Number.isFinite(v) ? lim(v, a, b) : 0;
export const arredonda = o => typeof o === 'number' ? doisDig(o) : Array.isArray(o) ? o.map(arredonda) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, arredonda(v)])) : o;
export const resumo = m => arredonda({ t:m.t, fim:m.fim, p:m.p.map(p => [p.estado === 'vivo' ? 1 : 0, ...NUM.map(k => p[k]), ...p.balas, p.tem]), b:m.balas.map(b => [b.x, b.y, b.z, b.vx, b.vy, b.vz, b.dono, b.arma]), k:m.kits.map(k => Math.max(0, k.volta)), c:m.chao.map(k => Math.max(0, k.volta)) });
export function aplicar(m, s, eu){ // eu: a minha mira não espera a internet
  m.t = num(s.t); m.fim = s.fim === null ? null : num(s.fim, -1, 3);
  m.p.forEach((p, i) => { const l = s.p?.[i]; if (!Array.isArray(l)) return; const { x, z, yaw, mx, my, mx2, my2 } = p; p.estado = l[0] ? 'vivo' : 'caido'; NUM.forEach((k, n) => { p[k] = num(l[n + 1]) }); p.arma = lim(p.arma | 0, 0, ARMAS.length - 1); p.y = lim(p.y, -1, 3); p.alvo = lim(p.alvo | 0, 0, m.p.length - 1); p.balas = ARMAS.map((_, n) => num(l[NUM.length + 1 + n], 0, 99) | 0); p.tem = num(l[NUM.length + 1 + ARMAS.length], 1, TODAS) | 1;
    p.ax = p.x; p.az = p.z; p.ayaw = p.yaw; if (Math.hypot(p.x - x, p.z - z) < 3) { p.x = x; p.z = z; p.yaw = yaw } if (i === eu) { Object.assign(p, { mx, my, mx2, my2 }) } });
  m.balas = (Array.isArray(s.b) ? s.b : []).slice(0, 200).map(b => ({ x:num(b[0]), y:num(b[1]), z:num(b[2]), vx:num(b[3]), vy:num(b[4]), vz:num(b[5]), dono:lim(b[6] | 0, 0, 3), arma:lim(b[7] | 0, 0, ARMAS.length - 1) })); m.kits.forEach((k, i) => { k.volta = num(s.k?.[i]) }); m.chao.forEach((k, i) => { k.volta = num(s.c?.[i]) });
}
export function prever(m, eu, c, dt){
  m.p.forEach((p, i) => { p.t += dt; for (const k of ['espera','rec','faca','imune']) p[k] = Math.max(0, p[k] - dt); p.coice = Math.max(0, p.coice - dt * 5); p.coice2 = Math.max(0, p.coice2 - dt * 5); { const piso = altura(m.R, p.x, p.z); if (p.vy !== 0) { p.vy -= PESO * dt; p.y += p.vy * dt; if (p.y <= piso) { p.y = piso; p.vy = 0 } } else p.y = piso } if (i === eu && c) { const q = 1 - .65 ** (dt * 60); for (const k of ['mx','my','mx2','my2']) p[k] += (c[k] - p[k]) * q }
    if (p.ax == null || p.estado !== 'vivo') return; p.ax = lim(p.ax + p.vx * dt, -LADO, LADO); p.az = lim(p.az + p.vz * dt, -LADO, LADO); p.anda += Math.hypot(p.vx, p.vz) * dt; const q = Math.min(1, dt * 14); p.x += (p.ax - p.x) * q; p.z += (p.az - p.z) * q; p.yaw = volta(p.yaw + volta(p.ayaw - p.yaw) * q) });
  for (const b of m.balas) { const A = ARMAS[b.arma]; if (A.cai) b.vy -= A.cai * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt } m.balas = m.balas.filter(b => b.y > altura(m.R, b.x, b.z) && Math.abs(b.x) < LADO && Math.abs(b.z) < LADO && !m.R.blocos.some(c => b.y < c.h && dentro(c, b.x, b.z))); for (const k of [...m.kits, ...m.chao]) k.volta -= dt;
}
// Comando que chega pela internet: só números dentro do que o jogo aceita
export const encolheCmd = c => arredonda([c.lado, c.frente, +c.agacha, +c.fogo, c.mx, c.my, +c.troca, +c.faca, +c.pulo, +c.fogo2, c.mx2, c.my2]);
export function abreCmd(l){ if (!Array.isArray(l)) return null; return { ...comandoVazio(), lado:num(l[0], -1, 1), frente:num(l[1], -1, 1), agacha:!!l[2], fogo:!!l[3], mx:num(l[4], -.62, .62), my:num(l[5], -.4, .4), troca:!!l[6], faca:!!l[7], pulo:!!l[8], fogo2:!!l[9], mx2:num(l[10], -.62, .62), my2:num(l[11], -.4, .4), guia:true, ajuda:AJUDA } }
export const AJUDA = 1.8; // quanto a mira ajuda quem joga com a mão, comparado ao robô
