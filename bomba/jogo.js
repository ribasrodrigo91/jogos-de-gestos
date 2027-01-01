// Junta tudo: capa, câmera ou teclado, partida, sons e painel.
import { iniciar, voltarCapa, gestos, P } from '../arcade.js';
import { ligarSom, locutor, musica, volumeMusica } from '../sons.js';
import { PASSO, ARMAS, criar, passo, comando, equipar, olho } from './regras.js';
import { robo } from './robos.js';
import { MaosBomba } from './maos.js';
import * as C from './cena.js';
import { SOM } from './sons.js';
import { medir, desenhar, cartoes } from './painel.js';
const $ = id => document.getElementById(id), url = new URLSearchParams(location.search), lim = (v, a, b) => Math.max(a, Math.min(b, v)), NIVEIS = [['Easy', .05, .45], ['Normal', .35, .75], ['Hard', .7, 1]], NOMES = ['You', 'Falcon', 'Otter', 'Viper', 'Badger', 'Raven'];
const J = { m:null, eu:0, mem:[], t:0, q:0, resto:0, teclado:false, bot:url.has('bot'), nivel:1, maos:new MaosBomba(), video:$('v'), feed:[], dores:[], dor:0, acertou:0, treme:0, cursor:{ x:0, y:0 }, letra:null, lido:-1, lento:0, teclas:new Set(), uma:{}, yaw:0, my:0, pausa:false, placar:false, altura:innerHeight }; window.jogo = { J, C, gestos:() => gestos };
try { const n = localStorage.getItem('bomba-nivel'); if (n !== null && NIVEIS[+n]) J.nivel = +n } catch {} const verNivel = () => { $('nivel').textContent = 'Bots: ' + NIVEIS[J.nivel][0] }; verNivel(); $('nivel').onclick = () => { J.nivel = (J.nivel + 1) % 3; try { localStorage.setItem('bomba-nivel', J.nivel) } catch {} verNivel() };
const letra = (s, sub, cor, t = 3) => { J.letra = { s, sub, cor, t } }, vivo = () => J.m.p[J.eu];
let pronta = null; const cena = () => pronta ??= C.criar($('tela')).then(() => { C.medir() });
addEventListener('resize', () => { medir(); C.medir(); J.altura = innerHeight }); medir();
function partida(){ J.m = criar(3, NOMES); const m = J.m; m.p[0].robo = J.bot; m.folga = NIVEIS[J.nivel][2]; if (!J.bot) { m.p.forEach(p => { p.c4 = false }); const at = m.p.findIndex(p => p.lado === 0); m.p[at].c4 = true; m.bomba.dono = at; if (!J.teclado) m.t = 16 } J.mem = m.p.map(() => ({})); Object.assign(J, { feed:[], dores:[], resto:0, letra:null, pausa:false, my:0, lento:0 }); C.rodada(m, J.eu); musica(null); $('menu').hidden = false }
// ---------- acontecimentos ----------
const volume = (x, z) => { const p = ouvinte(); return lim(1 - Math.hypot(x - p.x, z - p.z) / 48, .06, 1) ** 1.5 }, ouvinte = () => J.m.p[J.quem ?? J.eu];
const MOTIVO = { eliminados:'Enemy team eliminated', tempo:'Time ran out', explodiu:'The bomb exploded', desarmou:'The bomb was defused' };
function reagir(m){
  for (const e of m.eventos) { const p = m.p[e.i], eu = J.eu, minha = e.i === eu; C.evento(e, m, J.quem ?? eu);
    if (e.e === 'tiro') SOM.tiro[e.a](minha ? 1 : volume(p.x, p.z) * .7); else if (e.e === 'passo') { if (!minha || Math.random() < 1) SOM.passo(minha ? .5 : volume(e.x, e.z) ** 2) }
    else if (e.e === 'acerto') { if (minha) { J.dor = Math.min(.9, J.dor + e.dano / 70); J.treme = Math.max(J.treme, .25); SOM.ai(); if (e.por >= 0) J.dores.push({ x:m.p[e.por].x, z:m.p[e.por].z, t:1 }) } else if (e.por === eu) { J.acertou = .18; SOM.acerto(e.cab) } }
    else if (e.e === 'morreu') { J.feed.push({ ...e, arma:typeof e.a === 'number' ? ARMAS[e.a].curto : { faca:'Knife', he:'Grenade', c4:'C4' }[e.a], t:6 }); if (J.feed.length > 5) J.feed.shift(); if (e.por === eu && !minha) J.acertou = .35 }
    else if (e.e === 'recarrega') { if (minha) SOM.recarrega(ARMAS[p.mao === 'prim' && p.prim ? p.prim.a : 4].rec) } else if (e.e === 'troca' || e.e === 'pegou') { if (minha) SOM.troca() } else if (e.e === 'vazio') { if (minha) SOM.vazio() } else if (e.e === 'faca') { if (minha) SOM.faca() } else if (e.e === 'facada') { if (minha) SOM.facada() }
    else if (e.e === 'pino') { if (minha) SOM.pino() } else if (e.e === 'tipoG') { if (minha) SOM.tipo() } else if (e.e === 'lancou') { if (minha) SOM.lanca() } else if (e.e === 'quica') SOM.quica(volume(e.x, e.z)); else if (e.e === 'explode') { const v = volume(e.x, e.z); SOM.explode(v); J.treme = Math.max(J.treme, v * .7) } else if (e.e === 'clarao') { SOM.clarao(volume(e.x, e.z)); if (vivo().cego > 1) SOM.zumbe(vivo().cego) } else if (e.e === 'fumaca') SOM.fumaca(volume(e.x, e.z));
    else if (e.e === 'bip') SOM.bip(volume(e.x, e.z)); else if (e.e === 'plantou') { letra('The bomb has been planted!', '35 seconds to explosion', '#ff6a50'); locutor('The bomb has been planted!') } else if (e.e === 'explodiu') { SOM.c4(); J.treme = 1.6 } else if (e.e === 'caiuC4') { if (vivo().lado === 0) letra('The bomb was dropped!', null, '#ffb52e', 2) } else if (e.e === 'desarmando') { if (minha || !vivo().lado) SOM.corta() }
    else if (e.e === 'acabou') { const ganhei = e.equipe === 0; letra(e.lado ? 'Defenders win!' : 'Attackers win!', MOTIVO[e.motivo], ganhei ? '#a6ff5e' : '#ff6a50', 4.5); locutor(e.motivo === 'desarmou' ? 'The bomb has been defused. Defenders win!' : e.lado ? 'Defenders win!' : 'Attackers win!'); ganhei ? SOM.venceu() : SOM.perdeu(); if (m.fim != null) setTimeout(() => locutor(ganhei ? 'Your team won the match!' : 'The other team won the match.'), 2600) }
    else if (e.e === 'rodada') { C.rodada(m, J.eu); J.feed = []; J.my = 0; J.yaw = vivo().yaw } else if (e.e === 'virou') { letra('Switching sides', null, '#ffb52e'); locutor('Switching sides!') } else if (e.e === 'valendo') { J.maos.centrar(); SOM.rodada(); letra('Go!', vivo().lado ? 'Stop them from blowing up the site' : 'Take the bomb to the site', '#fff', 2); locutor('Go, go, go!') }
  } m.eventos.length = 0;
}
function escolher(c){ if (!c) return; const m = J.m, p = vivo(); if (c.arma != null) equipar(m, J.eu, c.arma); else if (p.lado) p.posto = c.local; else m.plano = c.local; SOM.escolhe() }
function meuComando(dt){
  if (!J.teclado) { const c = J.maos.comando(); if (J.maos.aperta) { J.maos.aperta = false; if (J.m.fase === 'compra') escolher(cartoes.find(q => J.cursor.x > q.x - 8 && J.cursor.x < q.x + q.w + 8 && J.cursor.y > q.y - 8 && J.cursor.y < q.y + q.h + 8)) } if (J.m.fase === 'compra') c.giro = 0; return c }
  const k = J.teclas, c = { ...comando(), ...J.uma, lado:(k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), frente:(k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0), giro:-J.yaw / PASSO, my:J.my, agacha:k.has('KeyE') || k.has('KeyC') || k.has('ControlLeft'), fogo:k.has('fogo'), puxa:k.has('KeyG') || !!J.uma.solta }; J.uma = {}; J.yaw = 0; return c;
}
let ruim = 0, qual = 1, media = 16;
function quadro(dt, agora){
  const m = J.m; if (!m || J.pausa) return; J.t += dt; J.q++; if (!J.teclado && !J.bot && gestos && gestos.n !== J.lido) { J.lido = gestos.n; J.maos.ler(gestos.maos, gestos.rostos[0], P[0], agora) } if (gestos) gestos.gastar();
  J.resto = Math.min(.1, J.resto + dt); let c = null; while (J.resto >= PASSO) { J.resto -= PASSO; if (!J.bot) c = c ? { ...c, faca:false, troca:false, pulo:false, tipo:false, solta:false, recarrega:false, giro:J.teclado ? 0 : c.giro } : meuComando(dt); passo(m, m.p.map((p, i) => i === J.eu && !J.bot ? c : robo(m, i, J.mem[i] ??= {}, p.equipe ? NIVEIS[J.nivel][1] : .45))); reagir(m) }
  const ev = vivo(); if (ev.planta || ev.desarma) { const n = Math.floor((ev.planta || ev.desarma) / (ev.planta ? .36 : .8)); if (n !== J.tecla) { J.tecla = n; ev.planta ? SOM.tecla(n) : SOM.corta() } }
  for (const f of J.feed) f.t -= dt; J.feed = J.feed.filter(f => f.t > 0); for (const d of J.dores) d.t -= dt; J.dores = J.dores.filter(d => d.t > 0); J.dor = Math.max(0, J.dor - dt * 1.4); J.acertou = Math.max(0, J.acertou - dt); J.treme = Math.max(0, J.treme - dt * 1.3); if (J.letra) J.letra.t -= dt;
  const v = C.quadro(m, J.eu, dt, J.t, J.teclado || J.bot ? 1 : .35, J.treme); J.quem = v.quem; desenhar(m, J, C, v, J.t);
  media += (dt * 1000 - media) * .03; if (media > 27 && J.t > 4) { if (++ruim > 90 && qual > .5) { qual *= .78; ruim = 0; C.qualidade(qual) } } else ruim = 0; J.media = media;
  if (m.fim != null && m.t <= 0) { J.lento += dt; if (J.lento > 5) partida() }
}
// ---------- teclado e mouse ----------
const tela = $('tela'), travar = () => { if (J.teclado && J.m && !$('menu').hidden) tela.requestPointerLock?.()?.catch?.(() => {}) };
addEventListener('keydown', e => { if (!J.teclado || !J.m || !$('capa').hidden) return; if (e.code === 'Tab') { J.placar = true; e.preventDefault(); return } if (e.code === 'Space') e.preventDefault(); if (e.repeat) return; J.teclas.add(e.code); const u = J.uma; if (e.code === 'KeyQ') u.troca = true; if (e.code === 'KeyF' || e.code === 'KeyV') u.faca = true; if (e.code === 'Space') u.pulo = true; if (e.code === 'KeyR') u.recarrega = true; if (e.code === 'KeyT') u.tipo = true; if (J.m.fase === 'compra') { const n = +e.key; if (n >= 1 && n <= 4) escolher({ arma:n - 1 }); if (n === 5 || n === 6) escolher({ local:n - 5 }) } });
addEventListener('keyup', e => { if (e.code === 'Tab') J.placar = false; J.teclas.delete(e.code); if (e.code === 'KeyG') J.uma.solta = true }); addEventListener('blur', () => J.teclas.clear());
tela.addEventListener('mousedown', e => { if (!J.teclado) return; if (document.pointerLockElement !== tela) travar(); else if (e.button === 0) J.teclas.add('fogo') }); addEventListener('mouseup', () => J.teclas.delete('fogo'));
addEventListener('mousemove', e => { if (J.teclado && document.pointerLockElement === tela) { J.yaw += e.movementX * .0023; J.my = lim(J.my - e.movementY * .0023, -1.2, 1.2) } });
document.addEventListener('pointerlockchange', () => { if (!J.teclado || !J.m || J.bot) return; const sem = document.pointerLockElement !== tela; J.pausa = sem && J.travou; J.travou ||= !sem; $('pausa').hidden = !J.pausa }); $('pausa').onclick = travar;
let antes = 0, girando = false; const gira = agora => { const dt = Math.min(.1, (agora - antes) / 1000); antes = agora; if (J.teclado || J.bot) quadro(dt, agora); requestAnimationFrame(gira) };
$('teclado').onclick = async () => { const b = $('teclado'); b.disabled = true; b.textContent = 'Loading…'; ligarSom(); try { speechSynthesis.getVoices() } catch {} try { await cena(); J.teclado = true; J.travou = false; $('capa').hidden = true; partida(); travar(); if (!girando) { girando = true; antes = performance.now(); requestAnimationFrame(gira) } } catch (e) { console.error(e); $('erro').textContent = 'Could not start: ' + e.message } b.disabled = false; b.textContent = 'Test with keyboard and mouse' };
$('menu').onclick = () => { document.exitPointerLock?.(); J.m = null; J.pausa = false; $('pausa').hidden = true; musica('menu'); voltarCapa() };
iniciar({ corpo:true, semFoto:true, comecar(){ J.teclado = false; cena().then(() => { partida(); J.maos = new MaosBomba() }) }, quadro(dt, agora){ if (!J.teclado && !J.bot) quadro(dt, agora) } }); $('ir').textContent = 'Play with gestures'; cena().catch(e => { console.error(e); pronta = null });
if (J.bot) cena().then(() => { $('capa').hidden = true; partida(); girando = true; antes = performance.now(); requestAnimationFrame(gira) });
