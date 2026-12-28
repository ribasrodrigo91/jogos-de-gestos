// Nomes dos jogadores: vêm do link (?nomes=Ana,Leo) ou do que foi digitado; ficam só neste aparelho.
export const NOMES = ['Azul', 'Laranja']; // esquerda, direita
const CHAVE = 'jogos-nomes', limpo = s => String(s ?? '').trim().slice(0, 12);
try {
  const doLink = new URLSearchParams(location.search).get('nomes')?.split(',');
  const salvos = doLink ?? JSON.parse(localStorage.getItem(CHAVE) || '[]');
  NOMES.forEach((n, i) => NOMES[i] = limpo(salvos[i]) || n);
  if (doLink) localStorage.setItem(CHAVE, JSON.stringify(NOMES));
} catch {}
const caixa = document.getElementById('nomes');
['Azul', 'Laranja'].forEach((padrao, i) => {
  const campo = document.createElement('input');
  Object.assign(campo, { value: NOMES[i], maxLength: 12, autocomplete: 'off' });
  campo.setAttribute('aria-label', i ? 'Nome de quem fica à direita' : 'Nome de quem fica à esquerda');
  campo.oninput = () => { NOMES[i] = limpo(campo.value) || padrao; try { localStorage.setItem(CHAVE, JSON.stringify(NOMES)) } catch {} };
  caixa.append(campo);
});
