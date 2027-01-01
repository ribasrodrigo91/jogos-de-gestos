// Regras do Crazy Defuse: rodadas de bomba com tempos de campeonato do gênero. Não depende da tela: bomba/teste.mjs joga com este mesmo arquivo.
import { LOCAIS, NASCE, batePe, raio, livre, noLocal, proximo, alturaCel, coberto, col, lin, VIGA } from './mapa.js';
export const PASSO = 1 / 60, TEMPOS = { compra:8, rodada:105, c4:35, planta:3, desarma:5, fim:5 }, VENCE = 5, VIRA = 4; // C4: 35 s; rodada: 1:45; plantar: 3 s; desarmar com o kit: 5 s
export const ARMAS = [ // dano no corpo; cabeça vale 4x
  { nome:'Assault rifle', curto:'Rifle', dano:31, cad:.1, pente:30, res:90, rec:2.4, erro:.006, sobe:.011, move:.05, vel:.9, queda:.9 }, { nome:'Submachine gun', curto:'SMG', dano:22, cad:.075, pente:30, res:120, rec:2.1, erro:.012, sobe:.007, move:.022, vel:1, queda:.7 },
  { nome:'Pump shotgun', curto:'Shotgun', dano:17, cad:.9, pente:8, res:32, rec:2.8, erro:.05, sobe:.05, move:.02, vel:.95, queda:.45, bolas:8 }, { nome:'Sniper rifle', curto:'Sniper', dano:110, cad:1.45, pente:10, res:30, rec:3, erro:.0015, sobe:.06, move:.12, vel:.85, queda:.98, luneta:true },
  { nome:'Pistol', curto:'Pistol', dano:26, cad:.19, pente:15, res:60, rec:1.8, erro:.01, sobe:.014, move:.02, vel:1.02, queda:.75, sec:true },
];
export const GRANADAS = ['HE grenade', 'Flashbang', 'Smoke grenade'], CARGA = [1, 2, 1];
const lim = (v, a, b) => Math.max(a, Math.min(b, v)); export const volta = a => Math.atan2(Math.sin(a), Math.cos(a));
const CORRE = 4.6, PESO = 13, nova = a => ({ a, balas:ARMAS[a].pente, res:ARMAS[a].res });
export const olho = p => p.y + 1.62 - p.baixo * .55, topo = p => p.y + 1.78 - p.baixo * .6, arma = p => p.mao === 'prim' && p.prim || p.sec;
export const comando = () => ({ lado:0, frente:0, giro:0, olha:null, mx:0, my:0, agacha:false, fogo:false, faca:false, troca:false, pulo:false, recarrega:false, puxa:false, tipo:false, solta:false, guia:false, ajuda:0 });
const jogador = (equipe, nome) => ({ equipe, nome, robo:true, lado:0, x:0, y:0, z:0, yaw:0, vx:0, vz:0, vy:0, mx:0, my:0, baixo:0, vida:100, vivo:true, t:0, prim:nova(0), sec:nova(4), mao:'prim', escolha:0, posto:0, gran:[...CARGA], pino:null, tipoG:0, espera:0, rec:0, coice:0, faca:0, facou:false, calmo:0, cego:0, cegoT:1, anda:0, parado:0, planta:0, desarma:0, seco:0, abates:0, mortes:0, c4:false, perto:-1, susto:null });
export function criar(n = 3, nomes = []){ const m = { n, rodada:0, placar:[0, 0], virou:false, fase:'compra', t:0, plano:0, p:[], bomba:null, gran:[], fumaca:[], chao:[], eventos:[], alerta:null, vencedor:null, fim:null }; for (let e = 0; e < 2; e++) for (let k = 0; k < n; k++) m.p.push(jogador(e, nomes[e * n + k] ?? 'Bot ' + (e * n + k))); novaRodada(m); return m }
export const ladoDe = (m, equipe) => equipe ^ (m.virou ? 1 : 0); // 0 ataca, 1 defende
export function novaRodada(m){
  m.rodada++; if (m.rodada === VIRA + 1) { m.virou = true; for (const p of m.p) p.prim = null; m.eventos.push({ e:'virou' }) }
  Object.assign(m, { fase:'compra', t:TEMPOS.compra, gran:[], fumaca:[], chao:[], alerta:null, vencedor:null, plano:Math.random() < .5 ? 0 : 1 }); const vagas = [0, 0];
  m.p.forEach((p, i) => { p.lado = ladoDe(m, p.equipe); const [x, z] = NASCE[p.lado][vagas[p.lado]++ % NASCE[0].length], manter = p.vivo && p.prim; Object.assign(p, { ...jogador(p.equipe, p.nome), robo:p.robo, lado:p.lado, abates:p.abates, mortes:p.mortes, escolha:p.escolha, prim:nova(manter && p.robo ? p.prim.a : p.robo ? [0, 0, 1, 1, 2, 3][Math.random() * 6 | 0] : p.escolha), x, z, yaw:p.lado ? 0 : Math.PI, posto:p.robo ? i % 2 : p.posto }) });
  const at = m.p.map((p, i) => i).filter(i => m.p[i].lado === 0), dono = at.find(i => !m.p[i].robo) ?? at[Math.random() * at.length | 0]; m.p[dono].c4 = true; m.bomba = { estado:'mao', dono, x:0, z:0, t:0, bip:0, local:-1 }; m.eventos.push({ e:'rodada' });
}
export function equipar(m, i, a){ const p = m.p[i]; p.escolha = a; if (m.fase === 'compra') { p.prim = nova(a); p.mao = 'prim'; p.rec = 0; m.eventos.push({ e:'troca', i }) } }
export const naFumaca = (m, ax, ay, az, bx, by, bz) => m.fumaca.some(f => { if (f.t < .7) return false; const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1, q = lim(((f.x - ax) * dx + (1.3 - ay) * dy + (f.z - az) * dz) / l, 0, 1); return Math.hypot(ax + dx * q - f.x, (ay + dy * q - 1.3) * .8, az + dz * q - f.z) < 2.3 });
export function ve(m, p, o){ const y = olho(p); return [topo(o) - .15, o.y + 1].some(Y => livre(p.x, y, p.z, o.x, Y, o.z) && !naFumaca(m, p.x, y, p.z, o.x, Y, o.z)) }
const inimigos = (m, p) => m.p.filter(o => o.vivo && o.lado !== p.lado);
function andar(p, dx, dz){ for (const [e, d] of [['x', dx], ['z', dz]]) { const v = p[e]; p[e] = v + d; if (batePe(p.x, p.z)) p[e] = v } }
function ferir(m, i, dano, por, a, cab, x, y, z){
  const p = m.p[i]; if (!p.vivo || m.fase === 'compra') return; if (por !== i && por >= 0 && m.p[por].lado === p.lado) return; if (!p.robo && a !== 'c4') dano *= m.folga ?? 1; p.vida -= dano; p.susto = por >= 0 ? { x:m.p[por].x, z:m.p[por].z } : null; p.calmo = 0; m.eventos.push({ e:'acerto', i, por, cab, dano, x, y, z }); if (p.vida > 0) return;
  Object.assign(p, { vida:0, vivo:false, t:0, pino:null, planta:0, desarma:0 }); p.mortes++; if (por >= 0 && por !== i) m.p[por].abates++; if (p.prim) { m.chao.push({ ...p.prim, x:p.x, z:p.z, r:p.yaw }); p.prim = null } if (p.c4) { p.c4 = false; Object.assign(m.bomba, { estado:'chao', dono:-1, x:p.x, z:p.z }); m.eventos.push({ e:'caiuC4' }) } m.eventos.push({ e:'morreu', i, por, a, cab });
}
function acabar(m, lado, motivo){ if (m.fase === 'fim') return; m.fase = 'fim'; m.t = TEMPOS.fim; const e = ladoDe(m, 0) === lado ? 0 : 1; m.vencedor = e; m.placar[e]++; if (m.placar[e] >= VENCE) m.fim = e; m.eventos.push({ e:'acabou', lado, equipe:e, motivo }) }
// para onde a pessoa (ou o robô) deveria ir agora
export function destino(m, i){ const p = m.p[i], B = m.bomba, L = LOCAIS; if (B.estado === 'armada') return { x:B.x, z:B.z, nome:p.lado ? 'Defuse the bomb!' : 'Guard the bomb' }; if (p.lado) return { ...L[p.posto], nome:`Defend site ${L[p.posto].nome}` }; if (p.c4) return { ...L[m.plano], nome:`Plant at site ${L[m.plano].nome}` }; if (B.estado === 'chao') return { x:B.x, z:B.z, nome:'Pick up the bomb' }; return { ...L[m.plano], nome:`Attack site ${L[m.plano].nome}` } }
export function passo(m, cmds){
  const dt = PASSO, parado = m.fase === 'compra'; if (m.fim != null && m.fase === 'fim' && m.t <= 0) return; m.t -= dt; const B = m.bomba;
  if (m.t <= 0) { if (m.fase === 'compra') { m.fase = 'rodada'; m.t = TEMPOS.rodada; m.eventos.push({ e:'valendo' }) } else if (m.fase === 'rodada') acabar(m, 1, 'tempo'); else if (m.fase === 'fim') { if (m.fim == null) novaRodada(m); return } }
  m.p.forEach((p, i) => { const c = cmds[i] ?? comando(); p.t += dt; for (const k of ['espera', 'faca', 'cego', 'seco']) p[k] = Math.max(0, p[k] - dt); p.coice = Math.max(0, p.coice - dt * (p.coice > .05 ? .32 : .16)); if (!p.vivo) return; mover(m, i, p, c, parado); if (!parado) agir(m, i, p, c, dt) });
  for (const g of m.gran) voar(m, g, dt); m.gran = m.gran.filter(g => !g.fim); for (const f of m.fumaca) f.t += dt; m.fumaca = m.fumaca.filter(f => f.t < 16);
  if (B.estado === 'armada' && m.fase === 'c4') { B.t -= dt; B.bip -= dt; m.t = Math.max(.01, B.t); if (B.bip <= 0) { B.bip = lim(B.t / 32, .12, 1); m.eventos.push({ e:'bip', x:B.x, z:B.z }) }
    if (B.t <= 0) { B.estado = 'explodiu'; m.eventos.push({ e:'explodiu', x:B.x, z:B.z }); m.p.forEach((p, i) => { const d = Math.hypot(p.x - B.x, p.z - B.z); if (d < 16) ferir(m, i, 260 * (1 - d / 16), -1, 'c4', false, p.x, 1, p.z) }); acabar(m, 0, 'explodiu') } }
  if (m.fase === 'rodada' || m.fase === 'c4') { const vivos = l => m.p.some(p => p.vivo && p.lado === l); if (!vivos(1)) acabar(m, 0, 'eliminados'); else if (!vivos(0) && m.fase === 'rodada') acabar(m, 1, 'eliminados') }
}
function mover(m, i, p, c, parado){
  const dt = PASSO, A = arma(p), zoom = luneta(p); p.mx += (c.mx - p.mx) * .4; p.my += (c.my - p.my) * .4; p.baixo += ((c.agacha ? 1 : 0) - p.baixo) * .16; const fr = parado ? 0 : c.frente; let rota = null;
  if (c.olha != null) p.yaw = volta(p.yaw + lim(volta(c.olha - p.yaw), -5.5 * dt, 5.5 * dt)); else p.yaw = volta(p.yaw + c.giro * dt * (zoom ? .35 : 1));
  if (c.ajuda && !p.cego) { // com a mão: vira devagar para o inimigo à vista; sem ninguém, segue o caminho do objetivo enquanto anda
    let alvo = null, menor = .6; for (const o of inimigos(m, p)) { const a = volta(Math.atan2(o.x - p.x, o.z - p.z) - (p.yaw - p.mx)); if (Math.abs(a) < menor && ve(m, p, o)) { menor = Math.abs(a); alvo = a } }
    if (alvo != null) { if (Math.abs(c.giro) < .5) p.yaw = volta(p.yaw + lim(alvo * 2.2, -.9, .9) * dt) }
    else if (c.guia && fr > .05 && Math.abs(c.giro) < .25) { const D = destino(m, i); if (Math.hypot(D.x - p.x, D.z - p.z) > 1) { const [x, z] = proximo(p.x, p.z, D.x, D.z), a = Math.atan2(x - p.x, z - p.z), q = volta(a - p.yaw); p.yaw = volta(p.yaw + lim(q * 4, -2.4, 2.4) * dt); if (Math.abs(q) < 1.2) rota = a } } }
  const s = Math.sin(p.yaw), k = Math.cos(p.yaw), ocup = p.planta > 0 || p.desarma > 0, v = parado || ocup ? 0 : CORRE * ARMAS[A.a].vel * (1 - p.baixo * .6) * (zoom ? .6 : 1), al = c.lado * v * .85, af = fr * v; let wx = s * af - k * al, wz = k * af + s * al; if (rota != null) { wx = Math.sin(rota) * af - k * al; wz = Math.cos(rota) * af + s * al }
  const q = Math.min(1, dt * 11); p.vx += (wx - p.vx) * q; p.vz += (wz - p.vz) * q; andar(p, p.vx * dt, p.vz * dt); const vel = Math.hypot(p.vx, p.vz), antes = p.anda; p.anda += vel * dt; p.parado = vel < .5 ? p.parado + dt : 0; if (vel > 2.6 && Math.floor(p.anda / 1.75) !== Math.floor(antes / 1.75)) m.eventos.push({ e:'passo', i, x:p.x, z:p.z });
  if (c.pulo && p.y <= 0 && !parado) p.vy = 4.6; if (p.y > 0 || p.vy > 0) { p.vy -= PESO * dt; p.y = Math.max(0, p.y + p.vy * dt); if (!p.y) p.vy = 0 }
}
export const luneta = p => p.mao === 'prim' && p.prim && ARMAS[p.prim.a].luneta && p.parado > .35 && p.rec <= 0 && !p.pino && p.faca <= 0;
function agir(m, i, p, c, dt){
  const A = arma(p), T = ARMAS[A.a], B = m.bomba; p.calmo += dt;
  // bomba: agachar parado planta ou desarma
  const pode = m.fase === 'rodada' && p.c4 && noLocal(p.x, p.z) >= 0 && p.y === 0; if (pode && c.agacha) { if (!p.planta) m.eventos.push({ e:'plantando', i }); p.planta += dt; if (p.planta >= TEMPOS.planta) { p.planta = 0; p.c4 = false; Object.assign(B, { estado:'armada', dono:-1, x:p.x + Math.sin(p.yaw) * .55, z:p.z + Math.cos(p.yaw) * .55, t:TEMPOS.c4, bip:0, local:noLocal(p.x, p.z) }); m.fase = 'c4'; m.eventos.push({ e:'plantou', i, local:B.local }) } } else p.planta = 0;
  if (m.fase === 'c4' && p.lado === 1 && c.agacha && Math.hypot(p.x - B.x, p.z - B.z) < 1.5) { if (!p.desarma) m.eventos.push({ e:'desarmando', i }); p.desarma += dt; if (p.desarma >= TEMPOS.desarma) { p.desarma = 0; B.estado = 'desarmada'; m.eventos.push({ e:'desarmou', i }); acabar(m, 1, 'desarmou') } } else p.desarma = 0;
  if (B.estado === 'chao' && p.lado === 0 && Math.hypot(p.x - B.x, p.z - B.z) < 1) { p.c4 = true; B.estado = 'mao'; B.dono = i; m.eventos.push({ e:'pegouC4', i }) }
  if (p.planta || p.desarma) return;
  // armas no chão: sem principal, pega; com principal, o gesto de trocar faz a troca
  p.perto = m.chao.findIndex(a => Math.hypot(a.x - p.x, a.z - p.z) < 1.15); const pega = () => { const { x, z, r, ...a } = m.chao[p.perto]; m.chao.splice(p.perto, 1); if (p.prim) m.chao.push({ ...p.prim, x:p.x, z:p.z, r:p.yaw }); p.prim = a; p.mao = 'prim'; p.rec = 0; p.espera = .5; p.perto = -1; m.eventos.push({ e:'pegou', i, a:a.a }) };
  if (p.perto >= 0 && (!p.prim || c.troca && !p.robo)) { pega(); return } if (c.troca && p.prim) { p.mao = p.mao === 'prim' ? 'sec' : 'prim'; p.rec = 0; p.espera = .45; m.eventos.push({ e:'troca', i }); return }
  // granada: mão erguida tira o pino, fechar a mão muda o tipo, baixar joga
  if (c.puxa && !p.pino && p.gran.some(Boolean)) { if (!p.gran[p.tipoG]) p.tipoG = p.gran.findIndex(Boolean); p.pino = { t:0 }; p.rec = 0; m.eventos.push({ e:'pino', i }) }
  if (p.pino) { p.pino.t += dt; if (c.tipo) { do p.tipoG = (p.tipoG + 1) % 3; while (!p.gran[p.tipoG]); m.eventos.push({ e:'tipoG', i }) } if (c.solta) { p.gran[p.tipoG]--; const a = p.yaw - p.mx, e = p.my + .2, f = 13.5; m.gran.push({ tipo:p.tipoG, dono:i, x:p.x + Math.sin(a) * .3, y:olho(p), z:p.z + Math.cos(a) * .3, vx:Math.sin(a) * Math.cos(e) * f + p.vx * .5, vy:Math.sin(e) * f, vz:Math.cos(a) * Math.cos(e) * f + p.vz * .5, t:0 }); p.pino = null; p.espera = .5; m.eventos.push({ e:'lancou', i }) } else if (!c.puxa) p.pino = null; return }
  // faca
  if (c.faca && p.faca <= 0) { p.faca = .55; p.facou = false; p.rec = 0; m.eventos.push({ e:'faca', i }) }
  if (p.faca > 0) { const a = p.yaw - p.mx; if (!p.facou && p.faca < .42) { p.facou = true; let melhor = null, dm = 2.1; for (const o of inimigos(m, p)) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < dm && Math.abs(volta(Math.atan2(o.x - p.x, o.z - p.z) - a)) < .9 && livre(p.x, 1.2, p.z, o.x, 1.2, o.z)) { dm = d; melhor = o } } if (melhor) { const costas = Math.abs(volta(melhor.yaw - Math.atan2(melhor.x - p.x, melhor.z - p.z))) < .9; ferir(m, m.p.indexOf(melhor), costas ? 180 : 55, i, 'faca', false, melhor.x, 1.25, melhor.z); m.eventos.push({ e:'facada', i }) } } return }
  if (p.rec > 0) { p.rec -= dt; if (p.rec <= 0) { const n = Math.min(T.pente - A.balas, A.res); A.balas += n; A.res -= n; m.eventos.push({ e:'pronta', i }) } return }
  const falta = A.balas < T.pente && A.res > 0; if (falta && (c.recarrega || !A.balas && p.espera <= 0 || p.calmo > 3 && A.balas < T.pente * .6)) { p.rec = T.rec; m.eventos.push({ e:'recarrega', i }); return }
  if (!A.balas && !A.res && p.mao === 'prim') { p.mao = 'sec'; p.espera = .45; return }
  if (c.fogo && p.espera <= 0) { if (!A.balas) { if (!p.seco) { p.seco = .5; m.eventos.push({ e:'vazio', i }) } return } atirar(m, i, p, c, A, T) }
}
export function corpo(o, ox, oy, oz, dx, dy, dz, max){ // tiro contra um jogador: { d, cab, perna } ou null
  const a = dx * dx + dz * dz; if (a < 1e-8) return null; const t = ((o.x - ox) * dx + (o.z - oz) * dz) / a; if (t < 0 || t > max) return null; const fora = Math.hypot(ox + dx * t - o.x, oz + dz * t - o.z), y = oy + dy * t, T = topo(o); if (y > T || y < o.y) return null; if (y > T - .29) return fora < .16 ? { d:t, cab:true } : null; return fora < .29 ? { d:t - Math.sqrt(.084 - Math.min(.084, fora * fora)), cab:false, perna:y < o.y + .75 * (1 - o.baixo * .4) } : null;
}
function atirar(m, i, p, c, A, T){
  A.balas--; p.espera = T.cad; p.calmo = 0; const y0 = olho(p); let a = p.yaw - p.mx, e = p.my + p.coice;
  if (c.ajuda) { let menor = 1; for (const o of inimigos(m, p)) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz), da = volta(Math.atan2(dx, dz) - a), peito = Math.atan2(o.y + 1.25 - o.baixo * .5 - y0, d), cab = Math.atan2(topo(o) - .14 - y0, d), folga = (.5 / d + .03) * c.ajuda, q = Math.abs(da) / folga; if (q < menor && e > Math.atan2(o.y - .2 - y0, d) - .05 && e < cab + .05 + folga && ve(m, p, o)) { menor = q; a = volta(a + da); e = e > cab - .25 / d ? cab : peito } } }
  const err = (T.erro + (Math.hypot(p.vx, p.vz) / CORRE) * T.move + p.coice * .25 + (p.y > 0 ? .08 : 0)) * (1 - p.baixo * .35) * (c.ajuda ? .8 : 1) * (T.luneta && !luneta(p) ? 9 : 1), fim = [];
  for (let b = 0; b < (T.bolas ?? 1); b++) { const r = Math.sqrt(Math.random()) * err, w = Math.random() * 6.283, A2 = a + Math.cos(w) * r, E2 = e + Math.sin(w) * r, q = Math.cos(E2), dx = Math.sin(A2) * q, dy = Math.sin(E2), dz = Math.cos(A2) * q, P = raio(p.x, y0, p.z, dx, dy, dz, 90); let h = null, quem = -1;
    m.p.forEach((o, k) => { if (k === i || !o.vivo || o.lado === p.lado) return; const u = corpo(o, p.x, y0, p.z, dx, dy, dz, h?.d ?? P.d); if (u && u.d < (h?.d ?? P.d)) { h = u; quem = k } }); const d = h?.d ?? P.d, x = p.x + dx * d, y = y0 + dy * d, z = p.z + dz * d; fim.push({ x, y, z, n:h ? null : P.n }); if (h) ferir(m, quem, T.dano * T.queda ** (d / 13) * (h.cab ? 4 : h.perna ? .75 : 1), i, A.a, h.cab, x, y, z) }
  p.coice = Math.min(.13, p.coice + T.sobe * (1 - p.baixo * .3)); m.eventos.push({ e:'tiro', i, a:A.a, fim });
}
function voar(m, g, dt){
  g.t += dt; g.vy -= 11 * dt; for (const e of ['x', 'z', 'y']) { const v = 'v' + e, a = g[e]; g[e] += g[v] * dt; const c = col(g.x), r = lin(g.z), h = alturaCel(c, r), teto = coberto(c, r) && g.y > VIGA; if (g.y < h + .06 || teto) { g[e] = a; if (Math.abs(g[v]) > 1.5) m.eventos.push({ e:'quica', x:g.x, z:g.z }); g[v] *= -.42; if (e === 'y') { g.vx *= .72; g.vz *= .72; if (Math.abs(g.vy) < .8) g.vy = 0 } } }
  if (g.t < [1.7, 1.5, 1.9][g.tipo]) return; g.fim = true; if (g.tipo === 2) { m.fumaca.push({ x:g.x, z:g.z, t:0 }); m.eventos.push({ e:'fumaca', x:g.x, y:g.y, z:g.z }); return } m.eventos.push({ e:g.tipo ? 'clarao' : 'explode', x:g.x, y:g.y, z:g.z });
  m.p.forEach((p, i) => { if (!p.vivo) return; const d = Math.hypot(p.x - g.x, p.z - g.z), vis = livre(g.x, g.y + .25, g.z, p.x, olho(p) - .2, p.z); if (!g.tipo) { if (d < 7.5 && (vis || d < 1.5)) ferir(m, i, (i === g.dono ? 60 : 105) * (1 - d / 7.5), g.dono, 'he', false, p.x, 1, p.z); return } if (!vis || d > 24) return; const frente = Math.abs(volta(Math.atan2(g.x - p.x, g.z - p.z) - p.yaw)) < 1.15, q = (1 - d / 30) * (frente ? 3.2 : .8); if (q > p.cego) p.cego = p.cegoT = q });
}
