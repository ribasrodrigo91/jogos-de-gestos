// Trilha sonora e efeitos, tudo sintetizado na hora: nenhum arquivo de áudio.
import { MUSICAS } from './trilha.js';
export const contexto = () => ctx, VOZES = [null, null]; // falas gravadas de cada jogador (voz.js)
let ctx, geral, musicaG, chaveMusica, ruidoBuf, tocando = null, relogio = null;
const guardado = k => { try { return localStorage.getItem(k) === '1' } catch { return false } };
let mudo = guardado('jogos-mudo'), semMusica = guardado('jogos-sem-musica');
export function ligarSom(){
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    geral = ctx.createGain(); geral.gain.value = mudo ? 0 : .8; geral.connect(comp); musicaG = ctx.createGain(); musicaG.gain.value = .5; chaveMusica = ctx.createGain(); chaveMusica.gain.value = semMusica ? 0 : .8; { const g1 = ctx.createBiquadFilter(), g2 = ctx.createBiquadFilter(); g1.type = 'highpass'; g1.frequency.value = 42; g2.type = 'lowshelf'; g2.frequency.value = 160; g2.gain.value = -6; musicaG.connect(g1).connect(g2).connect(chaveMusica).connect(comp) }
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
  }
  ctx.resume();
}
// Voz gravada → personagem: muda a altura, corta no tamanho do golpe e põe efeito nos monstros
const PERSONA = [ { v:.94 }, { v:1.14 }, { v:.86, onda:1 }, { v:.72, sujo:1 } ], SOMBRIA = { v:.62, sujo:1, eco:1 };
const TRECHO = { jab:['ataque',.17,1.16,.55], forte:['ataque',.34,1.04,.9], cima:['ataque',.45,1.1,.9], chute:['ataque',.26,1.1,.8], especial:['ataque',1.2,.94,1,1], poder:['frase',2.4,.95,1,1], dor:['dor',.26,1.08,.7], caiu:['dor',1.2,.95,.9], vence:['frase',2.4,1.03,1] };
function gritoGravado(quem, qual, voz, sombra){
  const [parte, max, vel, vol, eco] = TRECHO[qual], buf = voz[parte] ?? voz.ataque ?? voz.frase ?? voz.dor, P = sombra ? SOMBRIA : PERSONA[quem], t = ctx.currentTime, r = P.v * vel * (.96 + Math.random() * .08), dur = Math.min(max, buf.duration / r);
  const s = ctx.createBufferSource(), alto = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = buf; s.playbackRate.value = r; alto.type = 'highpass'; alto.frequency.value = 110; v.gain.setValueAtTime(vol * 1.1, t); v.gain.setValueAtTime(vol * 1.1, t + dur * .75); v.gain.linearRampToValueAtTime(.0001, t + dur); s.connect(alto);
  if (P.onda) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 13; lg.gain.value = r * .13; l.connect(lg).connect(s.playbackRate); l.start(t); l.stop(t + dur) } // gosma: voz tremida
  if (P.sujo) { const w = ctx.createWaveShaper(); w.curve = curva(5); const g2 = ctx.createGain(); g2.gain.value = .55; alto.connect(w).connect(g2).connect(v); const s2 = ctx.createBufferSource(), g3 = ctx.createGain(); s2.buffer = buf; s2.playbackRate.value = r * .75; g3.gain.value = .5; s2.connect(g3).connect(v); s2.start(t); s2.stop(t + dur) } else alto.connect(v); // monstro: rouca e dobrada
  if (eco || P.eco) { const d = ctx.createDelay(1), f = ctx.createGain(); d.delayTime.value = .17; f.gain.value = .38; v.connect(d); d.connect(f).connect(d); f.connect(geral); setTimeout(() => { try { d.disconnect(); f.disconnect() } catch {} }, dur * 1000 + 1600) }
  v.connect(geral); s.start(t); s.stop(t + dur);
}
const curva = q => { const c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * q); return c };
function chave(b, nome, k, ler, mudar){
  const ver = () => { b.textContent = `${nome}: ${ler() ? 'não' : 'sim'}`; b.setAttribute('aria-pressed', String(!ler())) }; ver();
  b.onclick = () => { mudar(!ler()); try { localStorage.setItem(k, ler() ? '1' : '0') } catch {} ver() };
}
export function botoesSom(som, mus){
  chave(som, 'Som', 'jogos-mudo', () => mudo, v => { mudo = v; if (geral) geral.gain.value = v ? 0 : .8; if (v) window.speechSynthesis?.cancel() });
  chave(mus, 'Música', 'jogos-sem-musica', () => semMusica, v => { semMusica = v; if (chaveMusica) chaveMusica.gain.value = v ? 0 : .8 });
}
export function tom(f1, f2, dur = .12, tipo = 'square', vol = .1, atraso = 0, saida = geral){
  if (!ctx) return; const t = Math.max(ctx.currentTime, typeof atraso === 'object' ? atraso.em : ctx.currentTime + atraso), o = ctx.createOscillator(), a = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(a).connect(saida); o.start(t); o.stop(t + dur + .02);
}
export function chiado(dur, f1, f2, vol = .3, tipo = 'lowpass', atraso = 0, sobe = 0, saida = geral){
  if (!ctx) return; const t = Math.max(ctx.currentTime, typeof atraso === 'object' ? atraso.em : ctx.currentTime + atraso), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = ruidoBuf; s.loop = true; f.type = tipo; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
  a.gain.setValueAtTime(sobe ? .001 : vol, t); if (sobe) a.gain.exponentialRampToValueAtTime(vol, t + sobe); a.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(f).connect(a).connect(saida); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
const escala = (ns, passo = .09, dur = .15, tipo = 'square', vol = .1) => ns.forEach((n, i) => tom(n, n, dur, tipo, vol, i * passo));
export const FX = {
  bip: () => tom(440, 440, .16), vai: () => tom(880, 880, .45), escolheu: () => escala([659, 880, 1175]), foto: () => { chiado(.12, 6000, 900, .4); tom(1200, 2400, .15) },
  // luta
  vento: () => chiado(.12, 700, 2600, .16, 'bandpass'),
  soco: () => { chiado(.08, 2600, 300, .55); tom(170, 50, .13, 'sine', .6) },
  forte: () => { chiado(.16, 3200, 200, .75); tom(230, 35, .28, 'sine', .8); tom(600, 90, .12, 'square', .12) },
  defesa: () => { tom(1300, 900, .07, 'square', .12); tom(1950, 1500, .1, 'triangle', .15); chiado(.05, 5000, 2000, .25) },
  tonto: () => [0,1,2,3].forEach(k => tom(900 - k*110, 1200 - k*110, .16, 'sine', .16, k * .15)),
  pulo: () => tom(240, 640, .16, 'square', .07), carrega: () => { tom(110, 900, .36, 'sawtooth', .09); chiado(.36, 300, 4000, .15, 'bandpass', 0, .3) },
  poder0: () => { for (let k = 0; k < 6; k++) tom(1800 - k*120 + Math.random()*500, 200, .07, 'sawtooth', .12, k * .05); chiado(.45, 7000, 700, .3, 'highpass') },
  poder1: () => escala([784, 988, 1175, 1568, 1976, 2349], .05, .25, 'triangle', .16),
  poder2: () => { for (let k = 0; k < 6; k++) tom(180 + k*50, 520 + k*70, .09, 'sine', .3, k * .07) },
  poder3: () => { for (let k = 0; k < 9; k++) tom(130 - k*5, 70, .07, 'sawtooth', .22, k * .05); chiado(.55, 500, 160, .5) },
  explode: () => { chiado(.7, 2400, 60, .9); tom(120, 25, .6, 'sine', .9) },
  gongo: () => [110, 164, 223, 331, 447].forEach((f, k) => tom(f, f * .985, 1.8 - k*.2, 'sine', .22 - k*.03)),
  torcida: () => { chiado(2, 700, 1100, .32, 'bandpass', 0, .35); for (let k = 0; k < 6; k++) tom(700 + Math.random()*500, 1100 + Math.random()*600, .25, 'sine', .035, .2 + Math.random()) },
  vitoria: () => { [523, 523, 523, 698, 880].forEach((n, i) => { const t = [0, .13, .26, .39, .65][i]; tom(n, n, i > 2 ? .4 : .12, 'square', .12, t); tom(n/2, n/2, i > 2 ? .4 : .12, 'triangle', .2, t) }) },
  // tiroteio
  tiro0: () => { chiado(.07, 5200, 700, .5); tom(520, 110, .08, 'square', .16) }, tiro1: () => { chiado(.05, 6000, 1100, .4); tom(420, 130, .05, 'square', .13) },
  tiro2: () => { chiado(.22, 3400, 160, .85); tom(180, 40, .2, 'sine', .7) }, tiro3: () => { tom(140, 420, .16, 'sine', .55); chiado(.12, 900, 300, .4) },
  tinta: () => { chiado(.09, 1500, 300, .4); tom(340, 120, .07, 'sine', .25) }, acertei: () => tom(1500, 1500, .05, 'square', .08), pinga: () => { chiado(.16, 1200, 180, .7); tom(260, 70, .14, 'sine', .5) },
  vazio: () => tom(1900, 1700, .03, 'square', .1), recarrega: () => { [0, .22].forEach((t, k) => { chiado(.05, 4200, 1800, .45, 'bandpass', t); tom(k ? 900 : 600, k ? 700 : 500, .04, 'square', .1, t) }) }, pronta: () => { chiado(.06, 5000, 2400, .5, 'bandpass'); tom(1100, 1500, .06, 'square', .1) },
  faca: () => chiado(.16, 1800, 6500, .3, 'bandpass'), troca: () => escala([523, 784], .05, .08), kit: () => escala([659, 784, 1047], .06, .14, 'triangle', .2),
  // moto
  corrente: () => { for (let k = 0; k < 8; k++) tom(2200 + Math.random()*1800, 1500, .04, 'square', .07, k * .035); chiado(.35, 900, 3500, .3, 'bandpass') },
  correntada: () => { tom(2600, 700, .2, 'square', .14); chiado(.2, 6000, 600, .7); tom(160, 40, .22, 'sine', .7) },
  tombo: () => { chiado(.5, 3000, 150, .7); [0,.12,.27].forEach(t => tom(140, 45, .12, 'sine', .55, t)); tom(900, 200, .4, 'triangle', .1, .1) },
  derrapa: () => chiado(.5, 2400, 1700, .22, 'bandpass'), nitro: () => { chiado(1, 400, 5000, .5, 'bandpass', 0, .2); tom(90, 420, .8, 'sawtooth', .13) },
  passo: () => { chiado(.05, 1400, 400, .25); tom(120, 70, .05, 'sine', .25) },
  pegou: () => escala([988, 1319], .07, .14), buzina: () => { tom(392, 392, .22, 'square', .09); tom(494, 494, .22, 'square', .09) }, encosta: () => { tom(220, 90, .08, 'square', .12); chiado(.07, 3000, 900, .3) },
};
// Gritos de luta: uma "garganta" sintética (zumbido + sopro passando por filtros com a forma das vogais)
const VOGAL = { a:[820,1250,2700], e:[520,1850,2600], i:[310,2250,3000], o:[480,880,2500], u:[330,760,2300] };
const TIMBRE = [ { f:165, b:1, vol:1 }, { f:310, b:1.17, vol:.9 }, { f:115, b:.9, vol:1, gorgoleja:17 }, { f:72, b:.76, vol:1.25, ronca:31 } ]; // Trovão, Aurora, Gosma, Peludo
const GRITO = { jab:[['a',.13]], forte:[['i',.07],['a',.2]], cima:[['o',.08],['i',.08],['a',.24]], chute:[['u',.05],['a',.17]], especial:[['i',.16],['a',.12],['o',.42]], poder:[['a',.3],['o',.16],['u',.5]], dor:[['u',.06],['e',.13]], caiu:[['a',.35],['o',.5]], vence:[['i',.12],['a',.2],['u',.55]] };
let ultimoGrito = 0;
export function grito(quem, qual, i = null, sombra = false){ // i = de qual jogador é a voz; null = voz inventada
  if (!ctx || (qual === 'jab' || qual === 'dor') && ctx.currentTime - ultimoGrito < .22) return; ultimoGrito = ctx.currentTime;
  const voz = i != null && VOZES[i]; if (voz && (voz.ataque || voz.frase || voz.dor)) return gritoGravado(quem, qual, voz, sombra);
  const T = TIMBRE[quem], sil = GRITO[qual], t = ctx.currentTime, dur = sil.reduce((s, [, d]) => s + d, 0), muda = .94 + Math.random() * .14, f0 = T.f * muda, o = ctx.createOscillator(), n = ctx.createBufferSource(), nv = ctx.createGain(), mist = ctx.createGain(), sai = ctx.createGain();
  o.type = 'sawtooth'; const cai = qual === 'caiu' || qual === 'dor'; o.frequency.setValueAtTime(f0 * (cai ? 1.7 : 1), t); o.frequency.linearRampToValueAtTime(f0 * (cai ? 1.3 : 1.65), t + dur * .35); o.frequency.exponentialRampToValueAtTime(f0 * (cai ? .6 : .95), t + dur);
  n.buffer = ruidoBuf; n.loop = true; nv.gain.setValueAtTime(.55, t); nv.gain.exponentialRampToValueAtTime(.12, t + .07); o.connect(mist); n.connect(nv).connect(mist);
  const extra = []; if (T.gorgoleja || T.ronca) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.type = T.ronca ? 'square' : 'sine'; l.frequency.value = T.ronca || T.gorgoleja; lg.gain.value = T.ronca ? .45 : f0 * .35; l.connect(lg).connect(T.ronca ? mist.gain : o.frequency); l.start(t); l.stop(t + dur + .1); extra.push(l) }
  [0,1,2].forEach(k => { const b = ctx.createBiquadFilter(), v = ctx.createGain(); b.type = 'bandpass'; b.Q.value = [7,9,9][k]; v.gain.value = [1.5,1.1,.5][k]; let em = t; sil.forEach(([x, d], q) => { const F = VOGAL[x][k] * T.b; if (!q) b.frequency.setValueAtTime(F, em); else b.frequency.linearRampToValueAtTime(F, em + Math.min(.05, d)); em += d; b.frequency.setValueAtTime(F, em - .01) }); mist.connect(b).connect(v).connect(sai) });
  const V = (qual === 'jab' ? .45 : .8) * T.vol; sai.gain.setValueAtTime(.001, t); sai.gain.exponentialRampToValueAtTime(V, t + .025); sai.gain.setValueAtTime(V, t + dur * .7); sai.gain.exponentialRampToValueAtTime(.001, t + dur + .08); sai.connect(geral); o.start(t); n.start(t, Math.random() * .5); o.stop(t + dur + .1); n.stop(t + dur + .1);
}
// Locutor: voz masculina em inglês do próprio aparelho, como nos fliperamas. Prefere as instaladas; sem nenhuma, usa o que houver em inglês.
const HOMENS = [/^(Rocko|Reed|Eddy|Daniel|Alex|Aaron|Arthur|Tom|Evan|Nathan|Oliver|Fred|Ralph)\b/i, /Microsoft (David|Guy|Mark|George|Ryan|Christopher|Eric)/i, /English Male|\bmale\b/i];
function vozLocutor(){
  const en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => b.localService - a.localService || /US/.test(b.lang) - /US/.test(a.lang));
  for (const r of HOMENS) { const v = en.find(v => r.test(v.name)); if (v) return v }
  return en[0];
}
export function locutor(frase){
  try { if (mudo || !window.speechSynthesis) return; speechSynthesis.cancel(); const f = new SpeechSynthesisUtterance(frase), v = vozLocutor(); f.lang = v?.lang ?? 'en-US'; if (v) f.voice = v; f.pitch = .55; f.rate = .95; f.volume = 1; speechSynthesis.speak(f) } catch {}
}
export function motor(){ // ronco contínuo da moto
  if (!ctx) return { som(){}, parar(){} };
  const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain();
  a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; v.gain.value = 0; a.connect(f); b.connect(f); f.connect(v).connect(geral); a.start(); b.start();
  return { som(giro, vol){ const t = ctx.currentTime, hz = 38 + giro * 95; a.frequency.setTargetAtTime(hz, t, .05); b.frequency.setTargetAtTime(hz * .502, t, .05); f.frequency.setTargetAtTime(220 + giro * 900, t, .05); v.gain.setTargetAtTime(vol, t, .06) },
    parar(){ const t = ctx.currentTime; v.gain.setTargetAtTime(0, t, .1); a.stop(t + .6); b.stop(t + .6) } };
}
// ---------- trilha (as partituras estão em trilha.js) ----------
const SEMI = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }, hz = n => 440 * 2 ** ((n - 69) / 12);
const nota = s => { const [, l, q, o] = s.match(/([A-G])(#?)(\d)/); return 12 * (+o + 1) + SEMI[l] + (q ? 1 : 0) };
const acorde = s => { const [, l, q, m, x] = s.match(/^([A-G])(#?)(m?)(j7|7)?$/), n = (SEMI[l] + (q ? 1 : 0) + 8) % 12 + 28; return { n, notas:[0, m ? 3 : 4, 7, ...(x ? [x === 'j7' ? 11 : 10] : [])] } }; // n: entre o mi grave do baixo e a oitava
let bus = null;
function montarBus(){ // amplificador de guitarra, caixa de baixo, solo com eco e "fita velha" do lofi
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g }, F = (tipo, f, q = .7) => { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; return b }, W = q => { const w = ctx.createWaveShaper(); w.curve = curva(q); return w };
  const liga = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0] };
  const guitarra = liga(G(1), F('highpass', 90), W(9), F('peaking', 900), F('lowpass', 3400), F('lowpass', 4200), G(.32), musicaG), baixo = liga(G(1), W(2.2), F('lowpass', 2200), G(.5), musicaG), solo = liga(G(1), W(3), F('lowpass', 4200), G(.42), musicaG), eco = ctx.createDelay(1), volta = G(.3); eco.delayTime.value = .28; solo.connect(eco); eco.connect(volta).connect(eco); volta.connect(musicaG);
  return { guitarra, baixo, solo, fita:liga(G(1), F('lowpass', 2600), F('highpass', 60), G(.9), musicaG), seco:musicaG };
}
function nt(tipo, f, t, dur, vol, saida, { atk = .004, det = 0, corte = 0, fim = 0, q = 1, seg = .7, vib = 0 } = {}){ // uma nota: ataque, sustenta (seg) e solta
  const o = ctx.createOscillator(), a = ctx.createGain(); o.type = tipo; o.frequency.value = f; o.detune.value = det; a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(vol, t + atk); a.gain.exponentialRampToValueAtTime(vol * seg + .0001, t + Math.max(atk + .01, dur * .8)); a.gain.exponentialRampToValueAtTime(.0001, t + dur + .03);
  if (vib && dur > .3) { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5.6; g.gain.setValueAtTime(0, t + .15); g.gain.linearRampToValueAtTime(vib, t + .35); l.connect(g).connect(o.detune); l.start(t); l.stop(t + dur) }
  if (corte) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(corte, t); b.frequency.exponentialRampToValueAtTime(fim || corte, t + dur); o.connect(b).connect(a) } else o.connect(a);
  a.connect(saida); o.start(t); o.stop(t + dur + .05);
}
const BATERIA = {
  rock:{ b:t => { tom(165, 44, .16, 'sine', .95, { em:t }, musicaG); chiado(.02, 3500, 1500, .3, 'lowpass', { em:t }, 0, musicaG) }, c:t => { chiado(.19, 3800, 1300, .5, 'bandpass', { em:t }, 0, musicaG); chiado(.1, 8000, 5000, .28, 'highpass', { em:t }, 0, musicaG); tom(235, 150, .12, 'triangle', .5, { em:t }, musicaG) }, p:(t, k) => chiado(k % 4 ? .035 : .06, 9500, 8200, k % 4 ? .1 : .17, 'highpass', { em:t }, 0, musicaG) },
  eletro:{ b:t => { tom(190, 40, .24, 'sine', 1, { em:t }, musicaG); tom(1200, 200, .015, 'square', .14, { em:t }, musicaG) }, c:t => [0, .012, .024].forEach((d, i) => chiado(i > 1 ? .17 : .02, 1900, 1500, .55, 'bandpass', { em:t + d }, 0, musicaG)), p:(t, k) => chiado(k % 4 === 2 ? .09 : .025, 10500, 9000, k % 4 === 2 ? .17 : .08, 'highpass', { em:t }, 0, musicaG) },
  chip:{ b:t => tom(150, 42, .11, 'triangle', .75, { em:t }, musicaG), c:t => chiado(.1, 5200, 1800, .32, 'highpass', { em:t }, 0, musicaG), p:(t, k) => chiado(.025, 9000, 8000, k % 4 ? .07 : .12, 'highpass', { em:t }, 0, musicaG) },
  lofi:{ b:t => tom(120, 46, .2, 'sine', .7, { em:t }, bus.fita), c:t => { chiado(.16, 2300, 900, .3, 'bandpass', { em:t }, 0, bus.fita); tom(190, 150, .08, 'sine', .2, { em:t }, bus.fita) }, p:(t, k) => chiado(.03, 7000, 6000, k % 4 ? .1 : .16, 'highpass', { em:t }, 0, bus.fita) },
};
const BAIXO = {
  rock:(f, t, d) => { nt('sawtooth', f, t, d, .5, bus.baixo, { corte:1900, fim:500, q:1.5 }); nt('square', f, t, d, .28, bus.baixo, { corte:700, fim:300 }) },
  eletro:(f, t, d) => { nt('sawtooth', f, t, d, .5, bus.baixo, { corte:2600, fim:260, q:7 }); nt('square', f, t, d, .34, bus.baixo, { corte:500, fim:220, det:6 }) },
  chip:(f, t, d) => nt('triangle', f * 2, t, d, .42, bus.seco), lofi:(f, t, d) => { nt('sine', f, t, d, .55, bus.fita, { atk:.015 }); nt('triangle', f * 2, t, d, .12, bus.fita, { atk:.015 }) },
};
const HARMONIA = {
  rock:(A, t, d, x) => { const f = hz(A.n + (A.n < 33 ? 12 : 0)); for (const [m, v] of [[1, .5], [1.4983, .4], [2, .3]]) for (const det of x ? [0] : [-7, 7]) nt('sawtooth', f * m, t, x ? .09 : d, v * (x ? .8 : .6), bus.guitarra, { det, corte:x ? 900 : 0, seg:x ? .3 : .8 }) },
  eletro:(A, t, d, x) => { if (x) HARMONIA.rock(A, t, d, x); else { HARMONIA.rock(A, t, d, x); A.notas.forEach(n => nt('sawtooth', hz(A.n + 24 + n), t, d, .05, bus.seco, { corte:2600, fim:700, q:4 })) } },
  chip:(A, t, d) => A.notas.forEach((n, k) => nt('square', hz(A.n + 24 + n), t + k * .018, .07, .055, bus.seco)),
  lofi:(A, t, d) => A.notas.forEach((n, k) => { const f = hz(A.n + 24 + n); nt('sine', f, t + k * .02, d * 1.1, .17, bus.fita, { atk:.012, seg:.25 }); nt('sine', f * 2, t + k * .02, d * .6, .05, bus.fita, { atk:.006, seg:.1 }); nt('triangle', f * 1.003, t + k * .02, d, .05, bus.fita, { atk:.03, seg:.3 }) }),
};
const SOLO = {
  rock:(f, t, d) => { nt('sawtooth', f, t, d, .4, bus.solo, { vib:18, seg:.85 }); nt('square', f, t, d, .16, bus.solo, { det:5, vib:18 }) }, eletro:(f, t, d) => { nt('sawtooth', f, t, d, .28, bus.solo, { det:-8, seg:.6 }); nt('sawtooth', f, t, d, .28, bus.solo, { det:8, seg:.6 }) },
  chip:(f, t, d) => nt('square', f, t, d, .13, bus.seco, { seg:.6, vib:14 }), lofi:(f, t, d) => { nt('sine', f, t, d * 1.3, .24, bus.fita, { atk:.01, seg:.35 }); nt('sine', f * 3, t, .12, .03, bus.fita) },
};
export function musica(nome, qual = 0){ // qual: cada estilo tem mais de uma trilha
  const id = nome && nome + qual % MUSICAS[nome].length; if (tocando === id || !ctx) return; clearInterval(relogio); tocando = id; if (!nome) return; bus ??= montarBus();
  const M = MUSICAS[nome][qual % MUSICAS[nome].length], kit = M.kit, B = BATERIA[kit], ac = M.acordes.split(' ').map(acorde), mel = M.m.map(c => c.split(' ')), seis = 60 / M.bpm / 4, ate = (s, k) => { let d = 1; while (s[k + d] === '-') d++; return d }; let passo = 0, t = ctx.currentTime + .08;
  relogio = setInterval(() => {
    if (t < ctx.currentTime - .3) t = ctx.currentTime + .05; // voltou de uma pausa
    while (t < ctx.currentTime + .22) {
      const c = Math.floor(passo / 16) % ac.length, k = passo % 16, volta = Math.floor(passo / 16 / ac.length), toca = M.forma[volta % M.forma.length], A = ac[c], q = kit === 'lofi' && k % 2 ? t + seis * .28 : t, virada = c === ac.length - 1 && k > 11 && kit !== 'lofi';
      if (toca.includes('b')) { const b = M.baixo[k]; if (b !== '.') { let d = 1; while (d < 4 && M.baixo[k + d] === '.') d++; BAIXO[kit](hz(A.n + (b === '+' ? 12 : b === '_' ? -5 : parseInt(b, 12))), q, seis * d * .92) } }
      if (toca.includes('d')) { if (M.bumbo[k] === 'x') B.b(q); if (M.caixa[k] === 'x' || virada) B.c(q); if (M.prato[k] === 'x') B.p(q, k); if (passo % (16 * ac.length) === 0 && kit !== 'lofi') chiado(1.1, 7000, 3500, .24, 'highpass', { em:t }, 0, musicaG) }
      if (toca.includes('g')) { const h = M.guitarra[k]; if (h === 'x' || h === 'o') HARMONIA[kit](A, q, seis * ate(M.guitarra, k) * .96, h === 'x') }
      if (toca.includes('m') && k % 2 === 0) { const v = mel[c], n = v[k / 2]; if (n !== '.' && n !== '-') SOLO[kit](hz(nota(n)), q, seis * 2 * ate(v, k / 2) * .95) }
      if (kit === 'lofi' && Math.random() < .35) chiado(.004, 5000, 4000, .05 + Math.random() * .08, 'highpass', { em:t + Math.random() * seis }, 0, musicaG); // estalinhos de vinil
      passo++; t += seis;
    }
  }, 40);
}
export const volumeMusica = v => { if (ctx) musicaG.gain.setTargetAtTime(v, ctx.currentTime, .1) };
