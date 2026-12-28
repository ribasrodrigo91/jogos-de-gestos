// Baixa os arquivos pesados (visão e modelos) mostrando o progresso. Começa sozinho, enquanto a capa está na tela.
import { FilesetResolver } from './vendor/vision_bundle.mjs';
const TAM = { hand:7819105, face:3758596, pose:5777746, wasm:9574032 }, baixado = {}, promessas = {};
let quais = [], passos = 0, total = 1, rotulo = '', el = null;
function desenhar(){
  if (!el) { el = document.createElement('div'); el.id = 'barra'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Loading'); el.innerHTML = '<i></i><span></span>'; document.getElementById('erro').before(el) }
  const soma = quais.reduce((s, k) => s + TAM[k], 0), feito = quais.reduce((s, k) => s + Math.min(TAM[k], baixado[k] ?? 0), 0), d = soma ? feito / soma : 1, q = d * .65 + Math.min(1, passos / total) * .35;
  el.hidden = d >= 1 && !rotulo; el.firstChild.style.width = q * 100 + '%'; el.setAttribute('aria-valuenow', Math.round(q * 100));
  el.lastChild.textContent = rotulo && d >= 1 ? rotulo : `Downloading ${(feito / 1e6).toFixed(0)} of ${(soma / 1e6).toFixed(0)} MB`;
}
async function baixar(k, url, tipo){
  const r = await fetch(url); if (!r.ok) throw Error('could not download ' + url);
  const partes = [], l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); baixado[k] = (baixado[k] ?? 0) + value.length; desenhar() }
  baixado[k] = TAM[k]; desenhar(); return new Blob(partes, { type:tipo });
}
const uma = (k, f) => promessas[k] ??= f().catch(e => { delete promessas[k]; baixado[k] = 0; throw e }); // falhou: a próxima tentativa baixa de novo
export const modelo = k => uma(k, async () => new Uint8Array(await (await baixar(k, `./vendor/${k}_landmarker.task`, 'application/octet-stream')).arrayBuffer()));
export const motorVisao = () => uma('wasm', async () => { const a = await FilesetResolver.forVisionTasks('./vendor/wasm'); return { ...a, wasmBinaryPath:URL.createObjectURL(await baixar('wasm', a.wasmBinaryPath, 'application/wasm')) } });
export function preparar(...ks){ quais = [...ks, 'wasm']; desenhar(); for (const k of ks) modelo(k).catch(() => {}); motorVisao().catch(() => {}) }
// Etapas depois do clique: câmera, mãos, rosto… A pausa deixa a barra aparecer antes do trabalho pesado.
export function etapas(n){ passos = 0; total = n }
export async function etapa(nome){ rotulo = nome; desenhar(); await new Promise(r => setTimeout(r, 40)); passos++ }
export function carregou(){ rotulo = ''; passos = total; desenhar() }
