// Regras da corrida. Não depende da tela: teste-moto.mjs põe robôs para correr com este mesmo arquivo.
export const PISTA = 2100, MEIA = 6, PASSO = 1/60, VMAX = 34;
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
export const curva = z => z < 90 ? 0 : lim(Math.min(1, (z - 90) / 90) * (Math.sin(z / 125) * .75 + Math.sin(z / 53 + 1) * .5), -1, 1);
export const altura = z => (z < 0 ? 0 : Math.min(1, z / 200)) * (Math.sin(z / 88) * 3.4 + Math.sin(z / 37) * 1.1);
const piloto = x => ({ x, z:0, v:0, y:0, vy:0, estado:'livre', t:0, dir:0, equilibrio:100, corrente:0, nitro:0, lateral:0, moto:null, golpe:null, recarga:0, imune:0, chegou:null });
export const comandoVazio = () => ({ dir:0, acelera:0, freia:false, golpe:0, corrente:false });
export const TRAFEGO = ['None', 'Light', 'Normal', 'Heavy'];
// vel: velocidade das duas motos · dano: o que cada batida tira de equilíbrio · robo: esperteza do computador, de 0 a 1 · ritmo: aceleração dele
export const NIVEIS = [{ nome:'Easy', vel:.88, dano:.55, robo:.05, ritmo:.45 }, { nome:'Normal', vel:1, dano:1, robo:.35, ritmo:.84 }, { nome:'Hard', vel:1.14, dano:1.5, robo:.7, ritmo:.97 }];
export function criarCorrida(sorte = Math.random, { trafego = 2, nivel = 1 } = {}){
  const coisas = []; let z = 130;
  while (z < PISTA - 90) {
    const r = sorte(), tipo = r < .3 ? 'carro' : r < .43 ? 'oleo' : r < .57 ? 'fardo' : r < .69 ? 'rampa' : r < .84 ? 'nitro' : 'corrente';
    if (tipo !== 'carro' || trafego === 2 || trafego === 1 && sorte() < .5) coisas.push({ tipo, z, x: (sorte() * 2 - 1) * (MEIA - 1.6), v: tipo === 'carro' ? 11 + sorte() * 4 : 0, cor: sorte() * 5 | 0, fora:false });
    z += 27 + sorte() * 18;
  }
  // trânsito pesado: um carro por vez, trocando de faixa e todos na mesma velocidade, para sempre sobrar passagem
  if (trafego === 3) for (let c = 150, f = 1; c < PISTA - 90; c += 24 + sorte() * 18) { f = (f + 1 + (sorte() * 2 | 0)) % 3; coisas.push({ tipo:'carro', z:c, x:(f - 1) * 3.7 + sorte() - .5, v:13, cor:sorte() * 5 | 0, fora:false }) }
  return { nivel:NIVEIS[nivel], p:[piloto(-2), piloto(2)], coisas, eventos:[], t:0, fim:null };
}
const TAM = { carro:[1.5, 2.6], oleo:[1.3, 1.2], fardo:[1.2, 1.1], rampa:[1.7, 1.4], nitro:[1.3, 1.3], corrente:[1.3, 1.3] }; // meia largura (já com a moto) e meio comprimento
export const noChao = p => p.estado === 'caiu' || p.estado === 'correndo';
function cair(m, i, por){ // o piloto voa para um lado e a moto desliza para o outro
  const p = m.p[i]; if (p.imune > 0 || noChao(p)) return; const lado = Math.sign(p.lateral || p.dir || p.x) || 1;
  p.moto = { x:p.x, z:p.z, y:p.y, vy:0, v: Math.min(26, p.v) * (por === 'carro' ? .45 : por === 'fardo' ? .7 : .95), dx: -lado * 2.5, lado, t:0 };
  Object.assign(p, { estado:'caiu', t:0, golpe:null, nitro:0, equilibrio:100, v: Math.max(9, Math.min(26, p.v) * .7), y: p.y + .5, vy: por === 'carro' ? 9 : 6, lateral: lado * 3.5 }); m.eventos.push({ e:'caiu', i, por });
}
function aPe(m, p, i, dt){
  const M = p.moto; p.t += dt; M.t += dt; M.v = Math.max(0, M.v - 24 * dt); M.z += M.v * dt; M.x = lim(M.x + M.dx * dt * Math.min(1, M.v / 12), -MEIA - 1.5, MEIA + 1.5); M.vy -= 22 * dt; M.y = Math.max(0, M.y + M.vy * dt); if (!M.y) M.vy = 0;
  if (p.estado === 'caiu') {
    p.vy -= 22 * dt; p.y += p.vy * dt; if (p.y <= 0) { if (p.vy < -3) m.eventos.push({ e:'quicou', i }); p.y = 0; p.vy = p.vy < -3 ? -p.vy * .45 : 0 }
    p.v = Math.max(0, p.v - (p.y > 0 ? 4 : 22) * dt); p.z += p.v * dt; p.lateral *= 1 - 2 * dt; p.x = lim(p.x + p.lateral * dt * Math.min(1, p.v / 8), -MEIA - 2, MEIA + 2);
    if (p.v <= .5 && p.y <= 0 && p.t > .9) { p.estado = 'correndo'; p.t = 0; p.v = 0; m.eventos.push({ e:'levantou', i }) }
  } else {
    const dx = M.x - p.x, dz = M.z - p.z, d = Math.hypot(dx, dz), anda = p.t < .35 ? 0 : Math.min(d, Math.max(9, d * 1.5) * dt); if (d) { p.x += dx / d * anda; p.z += dz / d * anda }
    if (d < .35 && M.v <= 0) { Object.assign(p, { estado:'livre', x:M.x, z:M.z, y:0, vy:0, v:8, dir:0, lateral:0, imune:2.5, nitro: m.p[1-i].z - M.z > 35 ? 2.2 : 0, moto:null }); m.eventos.push({ e:'montou', i }) }
  }
}
function chegada(m, p, i){ if (p.chegou == null && p.z >= PISTA) { p.chegou = m.t; m.eventos.push({ e:'chegou', i }); if (m.fim == null) m.fim = i } }
export function passo(m, cmds){
  const dt = PASSO, N = m.nivel, VM = VMAX * N.vel; m.t += dt;
  m.p.forEach((p, i) => {
    const o = m.p[1-i], c = p.chegou == null ? cmds[i] : { ...comandoVazio(), acelera:.4 }, atras = o.z - p.z;
    if (noChao(p)) { aPe(m, p, i, dt); chegada(m, p, i); return }
    p.t += dt; p.recarga -= dt; p.imune -= dt; p.nitro = Math.max(0, p.nitro - dt); p.equilibrio = Math.min(100, p.equilibrio + 8 * dt);
    // elástico: quem fica para trás pega vácuo, quem dispara segura um pouco — a briga continua até o fim
    const ajuda = atras > 0 ? 1 + Math.min(.3, atras * .02) : 1 - Math.min(.12, -atras * .008);
    let alvo = VM * (.66 + .34 * c.acelera) * ajuda; if (c.freia) alvo = VM * .3; if (p.nitro > 0) alvo = VM * 1.35;
    if (Math.abs(p.x) > MEIA && p.y <= 0) alvo *= .55;
    if (atras > 14) alvo = Math.max(alvo, VM * Math.min(1.75, 1.1 + (atras - 14) * .03)); // ficou longe: acelera sozinho até encostar
    if (atras < -22) alvo = Math.min(alvo, Math.max(o.v, VM * (atras < -45 ? .34 : .5)));
    if (p.estado === 'zonzo' && p.t > .5) p.estado = 'livre';
    p.v += lim(alvo - p.v, -20 * dt, (p.nitro > 0 || atras > 14 ? 30 : 13) * dt);
    const f = p.v / VM, firme = p.estado === 'livre' ? 1 : .3; p.dir += (c.dir * firme - p.dir) * .16;
    // ímã: a moto faz a curva sozinha e volta para a pista; perto do rival, puxa de leve para ficar ao alcance do soco
    const solto = 1 - Math.min(1, Math.abs(c.dir) * 1.6), fora = Math.max(0, Math.abs(p.x) - (MEIA - 1.6)), lado = o.x - p.x; let ima = -p.x * .5 * solto - Math.sign(p.x) * fora * 3.2;
    if (!noChao(o) && Math.abs(atras) < 7 && Math.abs(lado) < 4.5) ima += (lado - Math.sign(lado || 1) * 1.9) * 1.1 * solto;
    p.x += (p.dir * 8.5 * Math.min(1, f) + (p.y > 0 ? 0 : ima * Math.min(1, f) - curva(p.z) * .7 * f * f)) * dt + (p.lateral ?? 0) * dt; p.lateral = (p.lateral ?? 0) * (1 - 4 * dt);
    p.x = lim(p.x, -MEIA - 3, MEIA + 3); p.z += p.v * dt;
    if (p.y > 0 || p.vy > 0) { p.vy -= 22 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; m.eventos.push({ e:'pousou', i }) } }
    // golpes: soco para o lado do punho erguido; correntada pega dos dois lados e mais longe
    if (p.estado === 'livre' && p.recarga <= 0 && !p.golpe) {
      if (c.corrente && p.corrente > 0) { p.corrente--; p.golpe = { tipo:'corrente', lado: Math.sign(o.x - p.x) || 1, t:0 }; m.eventos.push({ e:'gira', i }) }
      else if (c.golpe) { p.golpe = { tipo:'soco', lado:c.golpe, t:0 }; m.eventos.push({ e:'vento', i }) }
    }
    if (p.golpe) {
      const g = p.golpe, C = g.tipo === 'corrente', dx = o.x - p.x; g.t += dt;
      if (!g.pegou && g.t > .08 && g.t < (C ? .45 : .28) && Math.abs(o.z - p.z) < (C ? 7 : 4) && Math.abs(o.y - p.y) < 1.6 && !noChao(o) && o.imune <= 0 && (C ? Math.abs(dx) < 4.8 : dx * g.lado > 0 && Math.abs(dx) < 3.4)) {
        g.pegou = true; o.equilibrio -= C ? 45 : 22; o.lateral = (Math.sign(dx) || 1) * (C ? 9 : 6); o.v *= C ? .8 : .88; o.estado = 'zonzo'; o.t = 0;
        m.eventos.push({ e: C ? 'correntada' : 'soco', i:1-i }); if (o.equilibrio <= 0) cair(m, 1-i, 'golpe');
      }
      if (g.t > (C ? .6 : .36)) { p.golpe = null; p.recarga = .25 }
    }
    chegada(m, p, i);
    for (const q of m.coisas) {
      if (q.fora || noChao(p)) continue; const [lx, lz] = TAM[q.tipo];
      if (Math.abs(q.z - p.z) > lz || Math.abs(q.x - p.x) > lx || p.y > (q.tipo === 'carro' ? 1.5 : .6)) continue;
      if (q.tipo === 'nitro') { q.fora = true; p.nitro = 2.2; m.eventos.push({ e:'nitro', i }) }
      else if (q.tipo === 'corrente') { q.fora = true; p.corrente = Math.min(3, p.corrente + 2); m.eventos.push({ e:'pegou', i }) }
      else if (q.tipo === 'rampa') { if (p.y <= 0 && p.vy <= 0) { p.vy = 9.5; p.y = .01; m.eventos.push({ e:'rampa', i }) } }
      else if (p.imune > 0 || m.p[1-i].z - p.z > 55) continue; // muito atrás: nada derruba até encostar
      else if (q.tipo === 'oleo') { if (p.estado !== 'zonzo') { p.estado = 'zonzo'; p.t = -.4; p.lateral = (i ? 1 : -1) * 5; m.eventos.push({ e:'oleo', i }) } }
      else { // batida: perde equilíbrio e velocidade; só cai se já estava bambo ou vinha de nitro
        const carro = q.tipo === 'carro', s = Math.sign(p.x - q.x) || 1; if (!carro) q.fora = true; m.eventos.push({ e:q.tipo, i }); p.equilibrio -= (carro ? 45 : 26) * N.dano;
        if (p.equilibrio <= 0 || carro && p.v > VM * 1.12) cair(m, i, q.tipo); else { p.estado = 'zonzo'; p.t = 0; p.v *= carro ? .5 : .72; p.lateral = s * (carro ? 7 : 3); p.imune = .7 }
      }
    }
  });
  const [a, b] = m.p, dx = b.x - a.x; // encostou, ricocheteia
  if (!noChao(a) && !noChao(b) && Math.abs(a.z - b.z) < 2 && Math.abs(dx) < 1.2 && Math.abs(a.y - b.y) < 1) { const s = Math.sign(dx) || 1, e = (1.2 - Math.abs(dx)) / 2; a.x -= s*e; b.x += s*e; a.lateral = -s * 2.5; b.lateral = s * 2.5; if (!(m.encosta > m.t)) { m.encosta = m.t + .4; m.eventos.push({ e:'encosta', i:0 }) } }
  const frente = Math.max(a.z, b.z); for (const q of m.coisas) if (q.v && q.z - frente < 110 && q.z > Math.min(a.z, b.z) - 40) q.z += q.v * dt;
}
// Adversário do computador
export function computador(m, i, mem, nivel = .4, sorte = Math.random, ritmo = .75 + nivel * .25){
  const p = m.p[i], o = m.p[1-i], c = comandoVazio(); c.acelera = ritmo; mem.t = (mem.t ?? 0) - PASSO;
  const perigo = m.coisas.find(q => !q.fora && ['carro','fardo','oleo'].includes(q.tipo) && q.z > p.z && q.z - p.z < 24 && Math.abs(q.x - p.x) < 2.2), bom = m.coisas.find(q => !q.fora && ['nitro','corrente','rampa'].includes(q.tipo) && q.z > p.z + 5 && q.z - p.z < 45);
  if (mem.t <= 0) { mem.t = .25 + sorte() * .4; mem.distrai = sorte() > .55 + nivel * .4; mem.bate = sorte() < .3 + nivel * .4 }
  let alvo = bom ? bom.x : Math.abs(o.z - p.z) < 8 ? o.x - Math.sign(o.x - p.x) * 2.2 : 0;
  if (perigo && !mem.distrai) alvo = perigo.x > 0 ? perigo.x - 3.2 : perigo.x + 3.2;
  c.dir = lim((alvo - p.x) * .5 + curva(p.z) * .08, -1, 1);
  if (mem.bate && Math.abs(o.z - p.z) < 3.5 && Math.abs(o.x - p.x) < 3.2) { c.golpe = Math.sign(o.x - p.x); c.corrente = p.corrente > 0; mem.bate = false }
  return c;
}
