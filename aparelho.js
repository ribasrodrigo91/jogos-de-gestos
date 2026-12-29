// Cuidados com celular e tablet: som que volta sozinho, tela acesa e aviso para deitar o aparelho.
// O sistema pausa o som quando a câmera liga, quando chega uma ligação ou ao trocar de aplicativo: religa sozinho ou no próximo toque
export function manterSom(ctx){
  const aviso = document.createElement('div'); aviso.id = 'semsom'; aviso.textContent = 'Tap the screen for sound'; aviso.hidden = true; document.body.append(aviso); let relogio = 0;
  const religa = () => { if (!document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}) };
  const ver = () => { clearTimeout(relogio); if (ctx.state === 'running') aviso.hidden = true; else { religa(); relogio = setTimeout(() => { aviso.hidden = document.hidden || ctx.state === 'running' }, 900) } };
  ctx.addEventListener('statechange', ver); document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ver() });
  for (const e of ['touchend', 'click', 'keydown']) document.addEventListener(e, () => { religa() }, true);
}
// Sem toque nenhum, a tela apagaria no meio da partida
let trava = null; async function acesa(){ if (document.hidden || trava && !trava.released) return; try { trava = await navigator.wakeLock?.request('screen') } catch {} }
export function manterTela(){ acesa(); document.addEventListener('visibilitychange', acesa); document.addEventListener('click', acesa) }
// Celular em pé: pede para deitar
if (matchMedia('(pointer:coarse)').matches) {
  const el = document.createElement('div'); el.id = 'girar'; el.setAttribute('role', 'status');
  el.innerHTML = '<div class="fone"></div><p>Turn your phone sideways</p><small>Not turning? Switch off the rotation lock in your phone\'s quick settings.</small><button>Play upright anyway</button>';
  el.querySelector('button').onclick = () => el.remove(); document.body.append(el);
}
// Em pé, os controles de som ocupam uma faixa embaixo: o jogo é desenhado acima dela
export const faixaSom = () => innerWidth <= 700 && innerHeight > innerWidth ? 50 : 0;
