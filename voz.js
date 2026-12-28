// Grava três falas de cada jogador e transforma em gritos do personagem. Fica só na memória: nada é enviado nem salvo.
import { VOZES, contexto, volumeMusica } from './sons.js';
const FALAS = [['ataque', 'Grite: IÁÁÁ!', 1.7], ['frase', 'Fale: VOU TE PEGAR!', 2.3], ['dor', 'Grite: AAAI!', 1.7]];
const espera = ms => new Promise(r => setTimeout(r, ms));
function altura(d, taxa, meio){ // tom da voz (Hz) por autocorrelação no trecho mais forte
  const n = Math.min(2048, d.length >> 1), a = Math.max(0, Math.min(d.length - 2 * n, meio - n)); let melhor = 0, atraso = 0;
  for (let k = Math.floor(taxa / 600); k < Math.min(n, taxa / 70); k++) { let s = 0, e = 1e-9; for (let i = 0; i < n; i += 2) { s += d[a+i] * d[a+i+k]; e += d[a+i] ** 2 + d[a+i+k] ** 2 } if (2 * s / e > melhor + .02) { melhor = 2 * s / e; atraso = k } }
  return melhor > .4 ? taxa / atraso : null;
}
export function limpar(d, taxa){ // corta o silêncio, iguala o volume e suaviza as pontas
  const j = Math.round(taxa * .01), v = []; for (let i = 0; i + j <= d.length; i += j) { let s = 0; for (let k = 0; k < j; k++) s += d[i+k] ** 2; v.push(Math.sqrt(s / j)) }
  const pico = Math.max(...v), piso = [...v].sort((a, b) => a - b)[v.length * .15 | 0], corte = Math.max(.012, pico * .16, piso * 2); if (!(pico > .03 && pico > piso * 2.5)) return null;
  const a = Math.max(0, v.findIndex(x => x > corte) - 2), b = Math.min(v.length, v.findLastIndex(x => x > corte) + 6); if (b - a < 14) return null;
  const s = d.slice(a * j, b * j), m = s.reduce((q, x) => Math.max(q, Math.abs(x)), 0), f = j * 1.5; for (let i = 0; i < s.length; i++) s[i] *= .95 / m * Math.min(1, i / f, (s.length - i) / (f * 3));
  return { som:s, f0:altura(s, taxa, (v.indexOf(pico) - a) * j) };
}
export async function gravarVozes(quais, nomes){
  const ctx = contexto(), el = document.createElement('div'); el.id = 'cabine'; el.className = 'voz';
  el.innerHTML = '<p class="titulo">Agora a sua voz!</p><p class="conta" role="status">🎤 Libere o microfone</p><div class="nivel"><i></i></div><div class="tempo"><i></i></div><button>Pular</button>'; document.body.append(el);
  const [titulo, conta] = el.querySelectorAll('p'), [nivel, tempo] = el.querySelectorAll('i'); let fluxo, no, pulou = false; el.querySelector('button').onclick = () => { pulou = true; el.remove() }; volumeMusica(0);
  try {
    const pedido = navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true, autoGainControl:true } }); pedido.then(f => { if (pulou) f.getTracks().forEach(t => t.stop()) }, () => {});
    fluxo = await Promise.race([pedido, (async () => { while (!pulou) await espera(100) })()]); if (pulou || !fluxo) return;
    let guarda = null, forca = 0; const fonte = ctx.createMediaStreamSource(fluxo); no = ctx.createScriptProcessor(2048, 1, 1);
    no.onaudioprocess = e => { const d = e.inputBuffer.getChannelData(0); let p = 0; for (const x of d) p = Math.max(p, Math.abs(x)); forca = Math.max(p, forca * .8); guarda?.push(d.slice()) }; fonte.connect(no); no.connect(ctx.destination);
    for (const i of quais) { const voz = {}, tons = [];
      for (const [qual, texto, dur] of FALAS) for (let vez = 0; vez < 2 && !voz[qual] && !pulou; vez++) {
        titulo.textContent = quais.length > 1 ? nomes[i] : 'Agora a sua voz!'; conta.textContent = vez ? 'Mais alto! ' + texto : texto; tempo.style.width = nivel.style.width = '0'; el.classList.remove('gravando'); await espera(vez ? 900 : 1300);
        el.classList.add('gravando'); guarda = []; const ini = performance.now(); for (let q = 0; q < 1 && !pulou;) { q = (performance.now() - ini) / dur / 1000; tempo.style.width = Math.min(100, q * 100) + '%'; nivel.style.width = Math.min(100, forca * 140) + '%'; await espera(30) }
        const d = new Float32Array(guarda.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of guarda) { d.set(x, o); o += x.length } guarda = null;
        const r = d.length && limpar(d, ctx.sampleRate); if (r) { const b = ctx.createBuffer(1, r.som.length, ctx.sampleRate); b.copyToChannel(r.som, 0); voz[qual] = b; if (r.f0) tons.push(r.f0) }
      }
      if (pulou) break; if (Object.keys(voz).length) { voz.f0 = tons.sort((a, b) => a - b)[tons.length >> 1] ?? null; VOZES[i] = voz }
    }
    if (!pulou) { titulo.textContent = ''; conta.textContent = VOZES[quais[0]] ? 'Vozes prontas!' : 'Sem voz desta vez'; await espera(900) }
  } catch (e) { console.warn('microfone:', e.name); conta.textContent = 'Sem microfone, tudo bem!'; await espera(1200) } // segue com os gritos sintéticos
  finally { no?.disconnect(); fluxo?.getTracks().forEach(t => t.stop()); el.remove(); volumeMusica(.5) }
}
