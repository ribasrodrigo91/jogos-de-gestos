// Regras da luta. Não depende da tela: teste-luta.mjs põe robôs para lutar com este mesmo arquivo.
export const LUTADORES = [
  { id:'trovao', nome:'Trovão', tipo:'homem',   forca:1,    vel:1,    alcance:2.35, poder:'Raio', fala:'Thunder', grito:'Thunder strike!' },
  { id:'aurora', nome:'Aurora', tipo:'mulher',  forca:1.0,  vel:1.2,  alcance:2.4,  poder:'Arco-íris', fala:'Aurora', grito:'Rainbow blast!' },
  { id:'gosma',  nome:'Gosma',  tipo:'monstro', forca:.94,  vel:.95,  alcance:2.55, poder:'Bolhão', fala:'Slime', grito:'Mega bubble!' },
  { id:'peludo', nome:'Peludo', tipo:'monstro', forca:1.08, vel:.86,  alcance:2.35, poder:'Rugido', fala:'Furball', grito:'Monster roar!' },
];
// Golpes: começa a valer em ini, para em fim, acaba em dur (segundos). alto = agachar escapa; baixo = pular escapa
export const GOLPES = {
  jab:      { nome:'Soco',            ini:.07, fim:.17, dur:.27, dano:4.5, emp:3,   alc:1,    alto:true, grito:'jab' },
  gancho:   { nome:'Gancho',          ini:.09, fim:.2,  dur:.33, dano:6,   emp:3.5, alc:1,    alto:true, grito:'forte' },
  direto:   { nome:'Direto',          ini:.1,  fim:.22, dur:.42, dano:9,   emp:9,   alc:1.08, alto:true, grito:'forte', forte:true, derruba:true },
  cima:     { nome:'Gancho de baixo', ini:.1,  fim:.27, dur:.5,  dano:9,   emp:3,   alc:.92,  grito:'cima', forte:true, derruba:true, lanca:8 },
  duplo:    { nome:'Marretada',       ini:.18, fim:.31, dur:.58, dano:11,  emp:9,   alc:1,    grito:'especial', forte:true, derruba:true, guarda:2 },
  chute:    { nome:'Chute',           ini:.1,  fim:.23, dur:.42, dano:7,   emp:7,   alc:1.15, anda:4, grito:'chute' },
  giratorio:{ nome:'Chute giratório', ini:.17, fim:.33, dur:.56, dano:10,  emp:9,   alc:1.18, alto:true, grito:'chute', forte:true, derruba:true },
  rasteira: { nome:'Rasteira',        ini:.1,  fim:.24, dur:.46, dano:6,   emp:3,   alc:1.12, baixo:true, grito:'chute', derruba:true },
  voadora:  { nome:'Voadora',         ini:.04, fim:.6,  dur:.7,  dano:8,   emp:8,   alc:1,    grito:'chute', forte:true, derruba:true },
  dragao:   { nome:'Soco dragão',     ini:.06, fim:.42, dur:.8,  dano:15,  emp:5,   alc:1,    grito:'especial', forte:true, derruba:true, lanca:8.5, sobe:8.5, custo:25, especial:true },
  furacao:  { nome:'Furacão',         ini:.1,  fim:.75, dur:.9,  dano:6,   emp:2.5, alc:1.1,  grito:'especial', anda:5.5, vezes:3, custo:35, especial:true },
};
const SEQUENCIA = ['jab', 'jab', 'gancho', 'direto']; // socos seguidos, sem parar
export const ARENA = 16, TEMPO = 60, PASSO = 1/60;
const GRAV = 30, PULO = 11.5, ANDA = 4.6, PERTO = 1.5;
export const BORDA = 1.7;

const lutador = (tipo, x) => ({ tipo, x, y:0, vx:0, vy:0, dir: x < ARENA/2 ? 1 : -1, vida:100, mostra:100, energia:0, guarda:3,
  estado:'livre', t:0, golpe:0, acertou:false, pedido:9, folga:0, livreDe:0, agachado:false, defende:false, andando:0, mov:'jab', g:null, seq:0, desdeSoco:9, desceu:9, girou:9, lado:0, desdeLado:9, vezes:0, apanhou:0 });
export const criarLuta = (a, b) => ({ f:[lutador(a, 4.5), lutador(b, 11.5)], poderes:[], eventos:[], t:TEMPO, fim:null, pausa:0 });
export const comandoVazio = () => ({ andar:0, soco:false, pulo:false, agacha:false, defende:false, poder:false, sobe:false, duplo:false, golpe:null });

const muda = (f, estado) => { f.estado = estado; f.t = 0 };
const noChao = f => f.y <= 0;
function machuca(m, i, G, tipo){
  const f = m.f[i], o = m.f[1-i], dano = G.dano * (tipo === 'poder' ? 1 : LUTADORES[o.tipo].forca), emp = G.emp;
  if (f.livreDe > 0 || f.estado === 'queda') return false;
  const dir = o.x < f.x ? 1 : -1;
  if (f.defende && f.estado === 'livre') {
    f.vida = Math.max(1, f.vida - dano * .15); f.vx = dir * emp * .6; f.guarda -= tipo === 'poder' ? 2 : G.guarda ?? (G.forte ? 1.2 : .8); f.energia = Math.min(100, f.energia + 5);
    m.eventos.push({ e:'defendeu', i });
    if (f.guarda <= 0) { muda(f, 'tonto'); f.guarda = 3; f.defende = false; m.eventos.push({ e:'tonto', i }) }
    return true;
  }
  f.vida = Math.max(0, f.vida - dano); f.vx = dir * emp; f.energia = Math.min(100, f.energia + dano * 1.1);
  o.energia = Math.min(100, o.energia + (tipo === 'poder' || G.especial ? 0 : dano * 1.4)); f.apanhou++;
  const cai = G.derruba || f.apanhou >= 5 || !noChao(f); // ninguém fica preso apanhando em pé
  muda(f, cai ? 'queda' : 'dor'); if (cai) { f.apanhou = 0; f.livreDe = 1.25; if (G.lanca) f.vy = G.lanca, f.y = Math.max(f.y, .01) } else f.livreDe = .16;
  m.pausa = tipo === 'poder' ? .12 : G.forte ? .09 : .05; m.eventos.push({ e:tipo, i, dano, mov:o.mov, cai });
  return true;
}
function bater(m, i, qual){
  const f = m.f[i], o = m.f[1-i], G = GOLPES[qual], L = LUTADORES[f.tipo], perto = Math.abs(o.x - f.x) < L.alcance * .8;
  if (G.custo) f.energia -= G.custo;
  muda(f, 'soco'); f.mov = qual; f.g = { ini:G.ini, fim:G.fim, dur:qual === 'voadora' ? G.dur : G.dur / L.vel }; f.pedido = 9; f.acertou = false; f.vezes = G.vezes ?? 1; f.golpe++; f.desdeSoco = 0; f.agachado = f.defende = false;
  if (G.sobe) { f.vy = G.sobe; f.y = Math.max(f.y, .01); f.livreDe = .25 }
  if (qual === 'voadora') f.vx = f.dir * 6.5; else if (!perto && !G.baixo) f.vx = f.dir * (G.anda ? 7 : 8); // longe: avança junto
  m.eventos.push({ e:'soco_ar', i, mov:qual });
}
// O jeito do movimento decide o golpe
function escolher(f, c){
  if (c.golpe) return GOLPES[c.golpe].custo > f.energia ? 'jab' : c.golpe;
  if (!noChao(f)) return 'voadora';
  if (c.sobe) return f.desceu < .7 && f.energia >= GOLPES.dragao.custo ? 'dragao' : 'cima';
  if (c.duplo) return 'duplo';
  if (f.girou < .8 && f.energia >= GOLPES.furacao.custo) return 'furacao';
  if (c.agacha) return 'rasteira';
  if (c.andar) return c.andar * f.dir > 0 ? 'chute' : 'giratorio';
  f.seq = f.desdeSoco < .85 ? (f.seq + 1) % 4 : 0; return SEQUENCIA[f.seq];
}
// Um passo de 1/60 s. cmds: um comando por lutador (soco, pulo e poder valem por um instante)
export function passo(m, cmds){
  const dt = PASSO;
  if (m.pausa > 0) { m.pausa -= dt; m.f.forEach((f, i) => { if (cmds[i].soco) f.pedido = 0; if (cmds[i].sobe) f.pedeSobe = .25; if (cmds[i].duplo) f.pedeDuplo = .25 }); return }
  if (m.fim === null) m.t = Math.max(0, m.t - dt);
  m.f.forEach((f, i) => {
    const o = m.f[1-i], L = LUTADORES[f.tipo], c = m.fim === null ? cmds[i] : comandoVazio();
    f.t += dt; f.pedido += dt; f.folga -= dt; f.livreDe -= dt; f.mostra += (f.vida - f.mostra) * dt * 3;
    f.desdeSoco += dt; f.desceu += dt; f.girou += dt; f.desdeLado += dt; f.pedeSobe = c.sobe ? .25 : (f.pedeSobe ?? 0) - dt; f.pedeDuplo = c.duplo ? .25 : (f.pedeDuplo ?? 0) - dt;
    if (c.agacha) f.desceu = 0;
    if (c.andar) { if (f.lado && c.andar !== f.lado && f.desdeLado < .6) f.girou = 0; f.lado = c.andar; f.desdeLado = 0 } // de um lado para o outro, rápido
    if (c.soco || c.sobe || c.duplo || c.golpe) f.pedido = 0;
    const livre = f.estado === 'livre';
    if (livre && noChao(f)) f.dir = o.x > f.x ? 1 : -1;
    f.agachado = livre && noChao(f) && c.agacha; f.defende = livre && noChao(f) && c.defende && !f.agachado;
    if (!f.defende) f.guarda = Math.min(3, f.guarda + dt * .5);
    f.andando = 0;
    if (livre) {
      if (c.poder && f.energia >= 100 && noChao(f)) { f.energia = 0; muda(f, 'poder'); f.lancou = false; m.eventos.push({ e:'carrega', i }) }
      else if (f.pedido < .2 && f.folga <= 0) {
        bater(m, i, escolher(f, { ...c, sobe:f.pedeSobe > 0, duplo:f.pedeDuplo > 0 }));
      } else {
        if (c.pulo && noChao(f)) { f.vy = PULO; f.y = .01; m.eventos.push({ e:'pulo', i }) }
        f.andando = f.agachado || f.defende ? 0 : c.andar;
      }
    }
    if (f.estado === 'soco') {
      if ((f.mov === 'jab' || f.mov === 'gancho') && f.t < .12 && !f.acertou && noChao(f)) { if (c.sobe) bater(m, i, escolher(f, c)); else if (c.duplo) bater(m, i, 'duplo') } // o segundo movimento chegou logo depois
      const G = GOLPES[f.mov], dy = o.y - f.y;
      if (G.anda && f.t < G.fim) f.vx = Math.max(Math.abs(f.vx), G.anda) * f.dir;
      if (!f.acertou && f.t > G.ini && f.t < G.fim && Math.abs(o.x - f.x) < L.alcance * G.alc && (o.x - f.x) * f.dir > 0 && Math.abs(dy) < 1.9 && !(o.agachado && G.alto) && !(G.baixo && o.y > .5) && m.fim === null) {
        const ultimo = f.vezes <= 1, acertou = machuca(m, 1-i, G.vezes && ultimo ? { ...G, derruba:true, forte:true, emp:9 } : G, G.forte || G.especial ? 'forte' : 'soco');
        if (acertou) { f.vezes--; if (ultimo) f.acertou = true; else o.livreDe = .2 }
      }
      if (f.t > f.g.dur || f.mov === 'voadora' && noChao(f) && f.t > .1) { muda(f, 'livre'); f.folga = (G.forte || G.especial ? .16 : .05) / L.vel }
    } else if (f.estado === 'poder') {
      if (!f.lancou && f.t > .35) { f.lancou = true; m.poderes.push({ dono:i, x:f.x + f.dir * 1.4, dir:f.dir, t:0 }); m.eventos.push({ e:'lancou', i }) }
      if (f.t > .65) muda(f, 'livre');
    } else if (f.estado === 'dor' && f.t > .32) muda(f, 'livre');
    else if (f.estado === 'queda' && f.t > .85 && noChao(f)) { muda(f, 'livre'); f.livreDe = Math.max(f.livreDe, .4) }
    else if (f.estado === 'tonto' && f.t > 1.1) muda(f, 'livre');

    const alvo = f.andando * ANDA * L.vel, atrito = f.andando ? 40 : noChao(f) ? 22 : 4;
    f.vx += Math.max(-atrito * dt, Math.min(atrito * dt, alvo - f.vx));
    f.x += f.vx * dt; f.vy -= GRAV * dt; f.y += f.vy * dt;
    if (f.y <= 0) { f.y = 0; f.vy = 0 } if (livre && f.t > .35) f.apanhou = 0;
    f.x = Math.max(BORDA, Math.min(ARENA - BORDA, f.x));
  });
  const [a, b] = m.f, d = b.x - a.x; // não ocupam o mesmo lugar (a não ser pulando por cima)
  if (Math.abs(d) < PERTO && Math.abs(a.y - b.y) < 2) {
    const s = (d || .01) > 0 ? 1 : -1, e = (PERTO - Math.abs(d)) / 2; a.x -= s * e; b.x += s * e;
    for (const [f, o, l] of [[a, b, -s], [b, a, s]]) { if (f.x < BORDA) { f.x = BORDA; o.x = BORDA + PERTO } if (f.x > ARENA-BORDA) { f.x = ARENA-BORDA; o.x = ARENA-BORDA-PERTO } }
  }
  for (const p of m.poderes) { // rasteiro: pular desvia, agachar não
    p.t += dt; p.x += p.dir * 8.5 * dt;
    const i = 1 - p.dono, f = m.f[i];
    if (m.fim === null && Math.abs(f.x - p.x) < 1 && f.y < 1.3 && machuca(m, i, { dano:20, emp:9, derruba:true }, 'poder')) p.fim = true;
    if (p.x < -1 || p.x > ARENA + 1) p.fim = true;
  }
  m.poderes = m.poderes.filter(p => !p.fim);
  if (m.fim === null && (a.vida <= 0 || b.vida <= 0 || m.t <= 0)) {
    m.fim = Math.abs(a.vida - b.vida) < .01 ? -1 : a.vida > b.vida ? 0 : 1; m.nocaute = a.vida <= 0 || b.vida <= 0; m.poderes = [];
    m.f.forEach((f, i) => muda(f, m.fim === -1 ? 'livre' : i === m.fim ? 'vence' : m.nocaute ? 'caido' : 'livre'));
    m.eventos.push({ e:'fim' });
  }
}
// Adversário do computador, para quem joga sozinho. nivel: 0 (manso) a 1 (esperto)
export function computador(m, i, mem, nivel = .35, sorte = Math.random){
  const f = m.f[i], o = m.f[1-i], c = comandoVazio(), d = Math.abs(o.x - f.x), L = LUTADORES[f.tipo];
  mem.t = (mem.t ?? 0) - PASSO;
  if (mem.t <= 0) { // pensa de tempos em tempos
    mem.t = .5 - nivel * .3 + sorte() * .35; const r = sorte();
    mem.plano = d > L.alcance ? (r < .75 ? 'vai' : r < .87 ? 'para' : 'pula') : r < .4 + nivel * .2 ? 'bate' : r < .62 + nivel * .2 ? 'defende' : r < .85 ? 'volta' : 'agacha';
    const p = m.poderes.find(p => p.dono !== i); if (p && Math.abs(p.x - f.x) < 6 && sorte() < .25 + nivel * .6) mem.plano = 'desvia';
    if (f.energia >= 100 && sorte() < .5) c.poder = true;
    if (mem.plano === 'pula') c.pulo = true;
    if (mem.plano === 'bate') { mem.t = .3 + (1 - nivel) * .45; const q = sorte(), lista = ['chute', 'rasteira', 'giratorio', 'cima', 'duplo', 'dragao', 'furacao']; if (q < .5 - nivel * .15) c.soco = true; else c.golpe = lista[Math.floor(sorte() * (2 + nivel * 5.99))] }
  }
  if (mem.plano === 'desvia') { const p = m.poderes.find(p => p.dono !== i); if (p && Math.abs(p.x - f.x) < 2.8) c.pulo = true }
  const para = Math.sign(o.x - f.x);
  c.andar = mem.plano === 'vai' || mem.plano === 'pula' ? para : mem.plano === 'volta' ? -para * .7 : 0;
  c.defende = mem.plano === 'defende'; c.agacha = mem.plano === 'agacha';
  if (mem.plano === 'pula' && !noChao(f) && d < L.alcance && f.vy < 0) c.soco = true; if (c.soco) c.andar = 0;
  return c;
}
