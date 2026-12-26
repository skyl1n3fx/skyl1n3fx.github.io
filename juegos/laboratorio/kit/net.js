// Red de navegador a navegador con PeerJS: el intermediario solo presenta; la partida va directa por WebRTC hasta el anfitrión.
import { Sala, Espejo, HZ, VERSION, nombreLimpio } from './sala.js';
const PUBLICAS = 10, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codigoNuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ABC[n % ABC.length]).join('');
export const codigoValido = c => /^[A-HJ-NP-Z2-9]{5}$/.test(c);
const prefijo = def => `lab-${def.id.normalize('NFD').replace(/[^a-z0-9-]/g, '')}-v${def.version || 1}-`; // cada prototipo, su propia red
const espera = ms => new Promise(r => setTimeout(r, ms)), reloj = () => performance.now() / 1000;
const leer = (d, max) => { if (typeof d !== 'string' || d.length > max) return null; try { const m = JSON.parse(d); return m && typeof m === 'object' && !Array.isArray(m) ? m : null; } catch { return null; } };

function opciones() {
  const b = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('broker'); // solo para pruebas locales
  return b ? { host: '127.0.0.1', port: +b, path: '/', secure: false, config: { iceServers: [] } } : {};
}
function abrir(id) {
  return new Promise((ok, no) => {
    if (!window.Peer || !window.RTCPeerConnection) return no(new Error('sin-red'));
    const p = id ? new window.Peer(id, opciones()) : new window.Peer(opciones());
    const fin = setTimeout(() => { p.destroy(); no(new Error('sin-red')); }, 9000);
    const bad = e => { clearTimeout(fin); p.destroy(); no(new Error(e.type === 'unavailable-id' ? 'ocupado' : 'sin-red')); }; p.on('error', bad); // solo mientras se abre: después, un parpadeo del intermediario no debe cerrar una sala que ya va directa
    p.once('open', () => { clearTimeout(fin); p.off('error', bad); p.on('error', () => {}); ok(p); });
  });
}
// Latido en un worker: los navegadores frenan los temporizadores de una pestaña en segundo plano
function latido(ms, fn) {
  const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })), w = new Worker(url);
  w.onmessage = fn; return () => { w.terminate(); URL.revokeObjectURL(url); };
}

// Una sesión ofrece siempre lo mismo: avanzar(t), vista(t, dt), enviar(ent, t, dt), listo(), cerrar(), alCerrar, anfitrion, codigo, enLinea, yo.
export function sesionLocal(def, quien, o = {}) {
  const sala = new Sala(def, { plazas: o.plazas, auto: o.auto, foto: o.foto, yo: o.antes }), enlaces = new Map();
  const s = { anfitrion: true, sala, codigo: o.codigo || null, idSala: o.idSala || null, enLinea: !!o.peer, publica: !!o.publica, yo: null, pausa: false, alCerrar: () => {} };
  s.yo = quien ? sala.meter(quien.nombre, o.antes) : null; if (sala.fase === 'sala') sala.ajustar();
  let ult = reloj(), envio = 0, visto = sala.nEvento, corte = 0;
  const echar = id => { if (enlaces.delete(id)) sala.sacar(id); };
  s.avanzar = t => {
    const dt = t - ult; if (dt < 0.004) return; ult = t; if (!s.pausa) sala.avanzar(dt);
    if (enlaces.size && t - envio >= 1 / HZ - 0.004) { envio = t; for (const [id, c] of enlaces) if (c.open && !(c.dataChannel?.bufferedAmount > 120000)) c.send(sala.paquete(id, c.memo)); }
    if (t > corte) { corte = t + 1; for (const [id, c] of enlaces) { c.cupo = 0; if (t - c.visto > 10) { c.close(); echar(id); } } }
  };
  s.vista = () => { const ev = sala.eventos.filter(v => v.i > visto && (v.para === null || v.para === s.yo)); visto = sala.nEvento; return { ...sala.vista(s.yo), eventos: ev }; };
  s.enviar = ent => s.yo && sala.recibir(s.yo, { t: 'e', e: ent }); s.listo = () => { const j = sala.de(s.yo); if (j) j.listo = true; };
  const parar = latido(33, () => { const t = reloj(); if (t - ult > 0.06) s.avanzar(t); }); // releva al dibujo cuando la pestaña no se ve
  if (o.peer) {
    const peer = o.peer; peer.on('error', () => {}); // un fallo con un invitado no tumba la sala
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let id = null; if (enlaces.size > 11) return c.close(); c.visto = reloj(); c.cupo = 0; c.memo = {};
      setTimeout(() => id === null && c.close(), 9000); // quien conecta y no se presenta, fuera
      c.on('data', d => {
        if (++c.cupo > 200) return; const m = leer(d, 4000); if (!m) return; c.visto = reloj();
        if (id !== null) return void (enlaces.has(id) && sala.recibir(id, m));
        if (m.t !== 'hola') return; const no = por => { c.send(JSON.stringify({ t: 'no', por })); setTimeout(() => c.close(), 500); };
        if (m.v !== VERSION) return no('version'); id = sala.meter(nombreLimpio(m.nombre), typeof m.antes === 'string' ? m.antes : null); if (id === null) return no('llena');
        enlaces.set(id, c); c.send(JSON.stringify({ t: 'hola', yo: id })); sala.emitir('_entra', { nombre: sala.de(id).nombre });
      });
      const adios = () => id !== null && enlaces.get(id) === c && echar(id); c.on('close', adios); c.on('error', adios);
    });
  }
  const irse = () => o.peer?.destroy(); addEventListener('pagehide', irse);
  s.cerrar = () => { parar(); removeEventListener('pagehide', irse); s.alCerrar = () => {}; o.peer?.destroy(); };
  s.foto = () => sala.foto(); s.gente = () => sala.humanos().length;
  return s;
}

async function invitado(def, idSala, codigo, quien, o) {
  const peer = await abrir();
  return new Promise((ok, no) => {
    const c = peer.connect(idSala, { reliable: true, serialization: 'raw' }), falla = por => { clearTimeout(fin); peer.destroy(); no(new Error(por)); };
    const fin = setTimeout(() => falla('timeout'), 11000), esp = new Espejo(def); let s = null, visto = reloj(), parar = null, n = 0, ultimo = '', ultT = 0, malos = 0, guarda = {};
    const manda = m => c.open && c.send(JSON.stringify(m));
    const perdido = () => { if (!s) return falla('timeout'); parar(); const f = s.alCerrar; s.alCerrar = () => {}; s.viva = false; peer.destroy(); f(); };
    peer.on('error', e => { if (!s) falla(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => manda({ t: 'hola', v: VERSION, nombre: quien.nombre, antes: o.antes }));
    c.on('data', d => {
      const m = leer(d, 2e6); if (!m) return; visto = reloj();
      if (m.t === 'no') return falla(m.por === 'llena' ? 'llena' : m.por === 'version' ? 'version' : 'timeout');
      if (m.t === 'hola' && /^j\d{1,6}$/.test(m.yo)) { esp.yo = m.yo; return; }
      if (m.t !== 's' || !esp.yo) return; if (!esp.recibir(m, visto)) { if (++malos > 20) perdido(); return; }
      if (s) return; clearTimeout(fin);
      s = {
        anfitrion: false, viva: true, codigo, idSala, enLinea: true, publica: !!o.publica, yo: esp.yo, alCerrar: () => {}, espejo: esp, avanzar() {}, vista: (t, dt) => esp.vista(t, dt),
        enviar(ent, t, dt) { esp.anotar(n, ent, dt); for (const k in ent) if (ent[k] === true) guarda[k] = true; // un toque corto espera al siguiente envío
          const e = { ...ent, ...guarda }, j = JSON.stringify(e); if (t - ultT > (j === ultimo ? 0.1 : 0.028)) { manda({ t: 'e', n: n++, e }); ultimo = j; ultT = t; guarda = {}; } },
        listo: () => manda({ t: 'listo' }), foto: () => esp.foto(), gente: () => esp.lista.filter(j => !j.bot).length,
        cerrar() { parar(); this.alCerrar = () => {}; peer.destroy(); },
      };
      parar = latido(1000, () => { if (reloj() - visto > 5) perdido(); else manda({ t: 'aqui' }); }); ok(s);
    });
    c.on('close', perdido); c.on('error', perdido);
  });
}

// Reclama la sala como anfitrión; si ya hay alguien, entra como invitado
async function entrar(def, idSala, codigo, quien, { intentos = 3, solo, prisa, ...o } = {}) {
  let por;
  for (let i = 0; i < intentos; i++) {
    if (!solo) try { return sesionLocal(def, quien, { ...o, peer: await abrir(idSala), codigo, idSala }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await invitado(def, idSala, codigo, quien, o); } catch (e) { por = e; if (['llena', 'sin-red', 'version'].includes(e.message) || solo || (prisa && e.message === 'timeout')) throw e; }
    await espera(500 + Math.random() * 900);
  }
  throw por;
}
export const crearSala = (def, codigo, quien) => entrar(def, prefijo(def) + codigo, codigo, quien, {});
export const entrarCodigo = (def, codigo, quien) => entrar(def, prefijo(def) + codigo, codigo, quien, { solo: true }); // si nadie la abrió, lo dice
// Relevo: quien llegue primero sigue como anfitrión con la partida tal como estaba
export const relevar = (def, vieja, quien, foto) => entrar(def, vieja.idSala, vieja.codigo, quien, { foto, antes: vieja.yo, intentos: 7, publica: vieja.publica, auto: vieja.publica ? 'linea' : false });
export async function partidaPublica(def, quien) {
  let mudas = 0;
  for (let i = 1; i <= PUBLICAS; i++) try { return await entrar(def, `${prefijo(def)}publica-${i}`, null, quien, { prisa: true, publica: true, auto: 'linea' }); } catch (e) { if (e.message === 'sin-red' || (e.message === 'timeout' && ++mudas > 1)) throw e; }
  throw new Error('llena');
}
