// Sala para jogar a distância. Quem abre a sala é o centro: os outros aparelhos conversam só com o dele, direto (WebRTC).
// O PeerJS, um serviço público, só apresenta um aparelho ao outro e, se a rede não deixar, repassa os dados já cifrados.
// Nenhuma imagem, som ou nome passa por aqui: só movimentos do jogo. Tudo o que chega é tratado como suspeito.
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', PREFIXO = 'jogos-de-gestos-tiro-', SUMIU = 9000;
export const LUGARES = 4, codigoValido = s => typeof s === 'string' && s.length === 6 && [...s].every(c => LETRAS.includes(c));
const sorteia = () => [...crypto.getRandomValues(new Uint32Array(6))].map(n => LETRAS[n % LETRAS.length]).join('');
let lib = null;
const biblioteca = () => lib ??= new Promise((ok, nao) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => ok(window.peerjs.Peer); s.onerror = () => { lib = null; nao(new Error('could not load the online module.')) }; document.head.append(s) });
const abrir = async id => { const Peer = await biblioteca(); return new Promise((ok, nao) => { const p = id ? new Peer(id) : new Peer(), t = setTimeout(() => { p.destroy(); nao(new Error('the connection service did not answer. Check your internet.')) }, 15000); p.once('open', () => { clearTimeout(t); ok(p) }); p.once('error', e => { clearTimeout(t); p.destroy(); nao(e) }) }) };
export class Sala {
  // aoMudar(): alguém entrou, saiu ou ficou pronto; aoReceber(lugar, msg); aoCair(motivo): só para quem entrou
  constructor(avisos){ Object.assign(this, { aoMudar(){}, aoReceber(){}, aoCair(){} }, avisos); this.lugares = Array.from({ length:LUGARES }, () => null); this.eu = 0; this.jogando = false; this.fechada = false }
  static async criar(avisos){
    const s = new Sala(avisos); s.dono = true;
    for (let k = 0; ; k++) { s.codigo = sorteia(); try { s.peer = await abrir(PREFIXO + s.codigo); break } catch (e) { if (e.type !== 'unavailable-id' || k > 3) throw e } }
    s.lugares[0] = { pronto:false }; s.peer.on('connection', c => s.receber(c)); s.peer.on('error', () => {}); s.peer.on('disconnected', () => setTimeout(() => { if (!s.fechada && !s.peer.destroyed) try { s.peer.reconnect() } catch {} }, 2000)); // sem o serviço, quem já entrou continua jogando
    s.relogio = setInterval(() => { s.lugares.forEach((l, i) => { if (l?.con && performance.now() - l.visto > SUMIU) s.tirar(i, l) }); s.contar() }, 1000); return s;
  }
  receber(con){
    con.on('error', () => {});
    con.on('open', () => {
      const i = this.lugares.findIndex(l => !l); if (i < 0 || this.fechada) { con.send({ k:'cheia' }); setTimeout(() => con.close(), 800); return }
      const l = this.lugares[i] = { con, visto:performance.now(), pronto:false, n:0, desde:performance.now() };
      con.on('data', d => { if (this.lugares[i] !== l || !d || typeof d !== 'object') return; const a = performance.now(); if (a - l.desde > 1000) { l.desde = a; l.n = 0 } if (++l.n > 120) return; l.visto = a; if (d.k === 'pronto') { l.pronto = !!d.v; this.contar(); this.aoMudar() } else this.aoReceber(i, d) });
      con.on('close', () => this.tirar(i, l)); this.contar(); this.aoMudar();
    });
  }
  tirar(i, l){ if (this.lugares[i] !== l) return; this.lugares[i] = null; try { l.con.close() } catch {} this.contar(); this.aoMudar() }
  contar(){ this.lugares.forEach((l, i) => l?.con && this.mandar(i, { k:'sala', eu:i, l:this.lugares.map(q => q ? q.pronto ? 2 : 1 : 0), j:this.jogando })) } // 0 = vazio, 1 = chegando, 2 = pronto
  mandar(i, d){ const c = this.lugares[i]?.con; if (c?.open) try { c.send(d) } catch {} }
  todos(d){ this.lugares.forEach((l, i) => l?.con && this.mandar(i, d)) }

  static async entrar(codigo, avisos){
    const s = new Sala(avisos); s.dono = false; s.codigo = codigo; s.peer = await abrir();
    await new Promise((ok, nao) => {
      let voltas = 0; const t = setTimeout(() => { s.fechar(); nao(new Error('could not reach the room. Ask for a new link, or try another Wi-Fi.')) }, 35000), fim = (f, e) => { clearTimeout(t); f(e) };
      const ligar = () => {
        if (s.fechada) return; const c = s.con = s.peer.connect(PREFIXO + codigo, { reliable:true, serialization:'json' }); if (!c) return;
        c.on('data', d => { if (!d || typeof d !== 'object' || s.fechada) return; s.visto = performance.now();
          if (d.k === 'cheia') { s.fechar(); fim(nao, new Error('this room is full (4 players).')) }
          else if (d.k === 'sala') { if (Array.isArray(d.l) && d.eu > 0 && d.eu < LUGARES) { s.eu = d.eu | 0; s.jogando = !!d.j; s.lugares = Array.from({ length:LUGARES }, (_, i) => d.l[i] ? { pronto:d.l[i] === 2 } : null); fim(ok); s.aoMudar() } }
          else s.aoReceber(0, d) });
        c.on('close', () => { if (s.con === c && s.visto) s.cair('The host closed the room.') }); c.on('error', () => {});
      };
      // quem abriu a sala pode estar em outro aplicativo, mandando o convite: insiste um pouco antes de desistir
      s.peer.on('error', e => { if (e.type !== 'peer-unavailable' || s.visto) return; if (++voltas < 6) setTimeout(ligar, 2500); else { s.fechar(); fim(nao, new Error('this room is closed. Ask for a new link.')) } }); ligar();
    });
    s.visto = performance.now(); s.relogio = setInterval(() => { if (performance.now() - s.visto > SUMIU) s.cair('Lost the connection to the host.'); else s.enviar({ k:'oi' }) }, 1000); return s;
  }
  enviar(d){ if (this.con?.open) try { this.con.send(d) } catch {} }
  pronto(v){ if (this.dono) { this.lugares[0].pronto = v; this.contar(); this.aoMudar() } else this.enviar({ k:'pronto', v }) }
  cair(motivo){ if (this.fechada) return; this.fechar(); this.aoCair(motivo) }
  fechar(){ if (this.fechada) return; this.fechada = true; clearInterval(this.relogio); setTimeout(() => this.peer?.destroy(), 200) }
}
