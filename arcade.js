// Base da Luta e da Moto: tela pixelada, câmera, foto, gestos, painel e efeitos de tela.
import { pixelao, texto, icones, fotografar, ROSTOS } from './comum.js';
import { Gestos } from './gestos.js';
import { criarPersonagem, meu } from './avatar.js';
import { ligarSom, botoesSom, FX } from './sons.js';
import { faixaSom } from './aparelho.js';
import { preparar, etapas, etapa, carregou } from './carrega.js';
export const CORES = ['#29adff', '#ffa300'], CREME = '#fff1e8', AMARELO = '#ffec27', FUNDO = '#0c0a28', VERMELHO = '#ff004d', VERDE = '#00e436';
const $ = id => document.getElementById(id), video = $('v'), cv = $('c');
export const g = cv.getContext('2d');
export let W = 0, H = 0, U = 0, K = 1, P = [], gestos = null;
const aoMudar = [];
function medir(){ W = innerWidth; H = innerHeight - faixaSom(); cv.style.height = H + 'px'; U = Math.min(W / 1.6, H); K = pixelao(H); cv.width = Math.round(W / K); cv.height = Math.round(H / K); g.setTransform(1/K,0,0,1/K,0,0); aoMudar.forEach(f => f()) }
addEventListener('resize', medir); medir(); matchMedia('(orientation:portrait)').addEventListener('change', () => gestos?.calibrar()); // girou o celular: mede o corpo de novo
export const escrever = (s, x, y, tam, cor = CREME, al = 'center', max = W * .94) => texto(g, K, s, x, y, tam, cor, al, max);
export const emoji = (s, x, y, t) => icones(g, s, x, y, t);
export const caixa = (x, y, w, h, cor) => { g.fillStyle = cor; g.fillRect(x, y, w, h) };

function encaixe(){ const s = Math.max(W / video.videoWidth, H / video.videoHeight); return { s, x:(W - video.videoWidth * s) / 2, y:(H - video.videoHeight * s) / 2 } }
export function camera(x, y, w, h, escuro){ // câmera espelhada num retângulo
  const s = Math.max(w / video.videoWidth, h / video.videoHeight), sw = w / s, sh = h / s;
  g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh, 0, 0, w, h); g.restore();
  if (escuro) caixa(x, y, w, h, `rgba(12,10,40,${escuro})`);
}
// Câmera pequena com os gestos reconhecidos de cada jogador. icones(j, luz) devolve [[emoji, aceso], …]
export function painel(agora, y, h, robo, icones, cores = CORES){
  const w = Math.min(W * .3, h * video.videoWidth / video.videoHeight), x = (W - w) / 2, e = encaixe();
  caixa(x - 2*K, y - 2*K, w + 4*K, h + 4*K, CREME); camera(x, y, w, h, .1);
  const s = Math.max(w / video.videoWidth, h / video.videoHeight) / e.s;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (const m of gestos.maos) { const r = U * (m.punho ? .013 : .009); caixa(x + w/2 + (m.c.x - W/2) * s - r, y + h/2 + (m.c.y - H/2) * s - r, 2*r, 2*r, m.punho ? AMARELO : cores[m.lado]) }
  g.restore();
  P.forEach((j, i) => {
    if (robo[i]) return; const r = h * .185;
    icones(j, k => agora - (j.luz[k] ?? -1e9) < 350).forEach(([c, on], k) => {
      const cx = i ? x + w + r * 1.9 + (k % 3) * r * 2.3 : x - r * 1.9 - (2 - k % 3) * r * 2.3, cy = y + h * .27 + (k > 2 ? r * 2.3 : 0);
      caixa(cx - r, cy - r, 2*r, 2*r, on ? cores[i] : 'rgba(12,10,40,.75)'); g.globalAlpha = on ? 1 : .55; emoji(c, cx, cy, r * 1.3); g.globalAlpha = 1;
    });
  });
}
// ---------- efeitos de tela ----------
export const E = { treme:0, clarao:0, cor:'#fff', lento:0, ondas:[], textos:[], faiscas:[] };
export function limparEfeitos(){ Object.assign(E, { treme:0, clarao:0, lento:0, ondas:[], textos:[], faiscas:[] }) }
export const clarao = (q, cor = '#fff') => { E.clarao = q; E.cor = cor };
export const onda = (x, y, cor = CREME, r = U * .3) => E.ondas.push({ x, y, cor, r, t:0 });
export const letreiro = (x, y, s, tam = .07, cor = AMARELO, vida = .9) => { E.textos.push({ x, y, s, tam, cor, vida }) };
export function faiscas(x, y, n, cores = [AMARELO], forca = 1){ for (let k = 0; k < n; k++) { const a = Math.random() * 6.283, v = U * (.2 + Math.random() * .8) * forca; E.faiscas.push({ x, y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - U * .2, r:U * (.006 + Math.random() * .016), cor:cores[k % cores.length], vida:1 }) } }
export function andarEfeitos(dt){
  E.treme = Math.max(0, E.treme - dt); E.clarao = Math.max(0, E.clarao - dt * 3); E.lento = Math.max(0, E.lento - dt);
  for (const o of E.ondas) o.t += dt * 2.6; for (const k of E.textos) { k.y -= U * .11 * dt; k.vida -= dt }
  for (const k of E.faiscas) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += U * 1.6 * dt; k.vida -= dt * 1.7 }
  E.ondas = E.ondas.filter(o => o.t < 1); E.textos = E.textos.filter(k => k.vida > 0); E.faiscas = E.faiscas.filter(k => k.vida > 0);
}
export function tremer(){ if (E.treme) g.translate(Math.round((Math.random() - .5) * E.treme * 9) * K, Math.round((Math.random() - .5) * E.treme * 9) * K) }
export function estrela(x, y, r, cor){ g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * .6283 - 1.57, q = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.closePath(); g.fillStyle = cor; g.fill() }
export function desenharEfeitos(){
  for (const o of E.ondas) { g.globalAlpha = 1 - o.t; g.beginPath(); g.arc(o.x, o.y, o.r * (.2 + o.t), 0, 6.2832); g.lineWidth = U * .03 * (1 - o.t); g.strokeStyle = o.cor; g.stroke() }
  for (const k of E.faiscas) { g.globalAlpha = Math.min(1, k.vida * 2); estrela(k.x, k.y, k.r, k.cor) } g.globalAlpha = 1;
  if (E.clarao) { g.globalAlpha = Math.min(.8, E.clarao); caixa(-U, -U, W + 2*U, H + 2*U, E.cor); g.globalAlpha = 1 }
}
export function desenharTextos(){ for (const k of E.textos) escrever(k.s, Math.max(W*.13, Math.min(W*.87, k.x)), Math.max(U*.27, k.y), U * k.tam, k.cor) }
export function riscos(t, cor = 'rgba(255,241,232,.5)', cx = W/2, cy = H/2){ // linhas de velocidade
  g.strokeStyle = cor; for (let k = 0; k < 26; k++) { const a = k * .2417 + Math.floor(t * 18) * .9, r = U * (.55 + (k * 37 % 10) / 28); g.lineWidth = K * (1 + k % 3); g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * .85); g.lineTo(cx + Math.cos(a) * U * 1.7, cy + Math.sin(a) * U * 1.2); g.stroke() }
}
// ---------- partida ----------
let rodando = false, temFoto = true;
export function voltarCapa(){ $('capa').hidden = false; $('menu').hidden = true; $('fotos').hidden = !temFoto } // para trocar de modo ou refazer as fotos
export function iniciar({ aoMedir, comecar, quadro, poses, semFoto, online, corpo }){ // online: texto do terceiro botão, para quem tem jogo a distância (em vez de fotos, um personagem desenhado)
  if (aoMedir) { aoMudar.push(aoMedir); aoMedir() }
  const botoes = [$('ir'), $('ir2'), $('ir3')].filter(Boolean), nomes = ['1 player', '2 players', online], erro = $('erro'); botoesSom($('som'), $('musica'));
  let antes = 0, refazer = true; temFoto = !semFoto; preparar('hand', 'face', ...(corpo ? ['pose'] : []));
  const livre = () => botoes.forEach((b, i) => { b.disabled = b.hidden = false; b.textContent = nomes[i] });
  const roda = agora => { const dt = Math.max(0, Math.min(.1, (agora - antes) / 1000)); antes = agora;
    if ($('capa').hidden && !$('cabine')) { const e = encaixe(); gestos.ler(video, agora, (x, y) => ({ x: W - (e.x + x * e.s), y: e.y + y * e.s }), W); quadro(dt, agora) } requestAnimationFrame(roda) };
  $('fotos').onclick = () => { refazer = true; $('fotos').textContent = 'New photos: yes' };
  botoes.forEach((botao, k) => botao.onclick = async () => {
    const solo = k !== 1, longe = k === 2; botoes.forEach(b => b.disabled = true); botao.textContent = rodando ? 'Almost there…' : 'Getting ready…'; erro.textContent = ''; etapas(corpo ? 6 : 5);
    try {
      ligarSom(); try { speechSynthesis.getVoices() } catch {}
      if (!longe) document.documentElement.requestFullscreen?.().catch(() => {});
      if (!video.srcObject?.active) { await etapa('Starting the camera'); video.srcObject = await navigator.mediaDevices.getUserMedia({ audio:false, video:{ width:{ideal:1280}, height:{ideal:720}, facingMode:'user' } }); await video.play() }
      ligarSom(); gestos ??= await Gestos.criar({ corpo }); P = gestos.P; gestos.solo = solo; carregou();
      $('capa').hidden = true;
      if (!semFoto && !longe && (refazer || !ROSTOS[0] || (!solo && !ROSTOS[1]))) await fotografar(video, gestos.rosto, n => n ? FX.bip() : FX.foto(), { poses, solo });
      if (longe && !meu) await criarPersonagem(video, gestos.rosto, n => n ? FX.bip() : FX.foto());
      if (!longe) refazer = false; $('fotos').textContent = 'New photos'; livre();
      gestos.calibrar(); comecar(solo, longe); if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(roda) }
    } catch (e) {
      console.error(e); if (!rodando) { video.srcObject?.getTracks().forEach(t => t.stop()); video.srcObject = null } $('capa').hidden = false; $('cabine')?.remove(); carregou(); livre();
      erro.textContent = e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it from the icon next to the address (or in the privacy settings of your device) and try again.'
        : e.name === 'NotFoundError' ? 'No camera found.' : e.name === 'NotReadableError' ? 'Another app is using the camera. Close it and try again.' : 'Could not start: ' + e.message;
    }
  });
  livre();
}
