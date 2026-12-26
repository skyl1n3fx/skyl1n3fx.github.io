// Red de navegador a navegador con PeerJS. El intermediario solo presenta a los jugadores;
// los datos de la pelea van directos por WebRTC hasta quien hace de anfitrión.
import { Match } from './match.js';
import { cleanName } from './data.js';
const PREFIX = 'lucha-de-azotea-v2-', PUBLIC = 12, STEP = 1000 / 60;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), n => ABC[n % ABC.length]).join('');
export const validCode = c => /^[A-HJ-NP-Z2-9]{5}$/.test(c);

function options() {
  const b = location.hostname === 'localhost' && new URLSearchParams(location.search).get('broker'); // solo para pruebas locales
  return b ? { host: '127.0.0.1', port: +b, path: '/', secure: false, config: { iceServers: [] } } : {};
}
const wait = ms => new Promise(r => setTimeout(r, ms));

function openPeer(id) {
  return new Promise((ok, no) => {
    if (!window.Peer || !window.RTCPeerConnection) return no(new Error('sin-red'));
    const p = id ? new window.Peer(id, options()) : new window.Peer(options());
    const end = setTimeout(() => { p.destroy(); no(new Error('sin-red')); }, 9000);
    const bad = e => { clearTimeout(end); p.destroy(); no(new Error(e.type === 'unavailable-id' ? 'ocupado' : 'sin-red')); }; p.on('error', bad); // solo mientras se abre: después, un parpadeo del intermediario no debe cerrar una sala que ya va directa
    p.once('open', () => { clearTimeout(end); p.off('error', bad); p.on('error', () => {}); ok(p); });
  });
}

// Temporizador en un worker: los navegadores frenan los normales cuando la pestaña queda en segundo plano.
function ticker(ms, fn) {
  const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })), w = new Worker(url);
  w.onmessage = fn; return () => { w.terminate(); URL.revokeObjectURL(url); };
}

// Anfitrión. La pelea avanza aquí; pump() se llama también en cada cuadro para que el dibujo vaya al día.
export function localSession(me, { peer = null, code = null, opts, open = false, Kind = Match } = {}) {
  const s = { host: true, code, online: !!peer, paused: false, frac: 0, onmsg: () => {}, onclose: () => {}, onstep: () => {} };
  const links = new Map(); let id = null, last = performance.now(), acc = 0;
  const match = s.match = new Kind({ opts, open, send: (to, m) => {
    if (m.t !== 'w' && (to === null || to === id)) s.onmsg(m);
    if (to === null) { for (const c of links.values()) if (c.open && !(m.t === 'w' && c.dataChannel?.bufferedAmount > 60000)) c.send(m); } else { const c = links.get(to); if (c?.open) c.send(m); }
  } });
  match.onstep = ev => s.onstep(ev); match.onkick = i => { const c = links.get(i); links.delete(i); setTimeout(() => c?.close(), 600); };
  s.start = () => { id = s.id = match.join(me.name, me.k); match.hum.get(id).direct = true; s.onmsg({ t: 'hi', id }); match.state(); last = performance.now(); };
  s.send = m => match.recv(id, m);
  s.input = bits => match.direct(id, bits);
  s.count = () => match.humans();
  s.pump = () => {
    const now = performance.now(); if (s.paused && !links.size) { last = now; return; }
    acc += Math.min(400, now - last); last = now; let n = 0;
    while (acc >= STEP && n++ < 24) { acc -= STEP; match.step(); } if (n >= 24) acc = 0; s.frac = acc / STEP;
    for (const [i, c] of links) if (now - c.seen > 12000) { c.close(); drop(i); }
  };
  const stop = ticker(1000 / 60, () => { if (performance.now() - last > 30) s.pump(); });
  const drop = i => { if (links.delete(i)) match.leave(i); };
  if (peer) {
    peer.on('error', e => { if (e.type === 'unavailable-id') { const f = s.onclose; s.close(); f(); } }); // otra persona retomó la sala mientras no teníamos red: hay que volver a entrar. Lo demás un fallo con un invitado no debe tumbar la sala
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let i = null, n = 0, sec = 0; c.seen = performance.now();
      setTimeout(() => { if (i === null) c.close(); }, 10000);
      c.on('data', m => {
        c.seen = performance.now(); if (c.seen - sec > 1000) { sec = c.seen; n = 0; } if (++n > 160) { if (n > 2000) c.close(); return; } // tope de mensajes por segundo
        if (i !== null) return match.recv(i, m);
        if (m?.t !== 'join') return;
        const next = match.nextId; links.set(next, c); i = match.join(cleanName(m.name), m.k); // el enlace antes, para que reciba su bienvenida
        if (i === null) { links.delete(next); c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }
      });
      c.on('close', () => i !== null && drop(i)); c.on('error', () => i !== null && drop(i));
    });
  }
  const bye = () => peer?.destroy(); addEventListener('pagehide', bye); // avisa a los invitados al cerrar la pestaña
  s.close = () => { stop(); removeEventListener('pagehide', bye); s.onmsg = s.onclose = s.onstep = () => {}; peer?.destroy(); };
  return s;
}

async function joinRoom(id, code, me, patience = 12000) {
  const peer = await openPeer();
  return new Promise((ok, no) => {
    const c = peer.connect(id, { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(end); peer.destroy(); no(new Error(why)); };
    const end = setTimeout(() => fail('timeout'), patience), early = [];
    let s = null, seen = performance.now(), stop = null;
    const lost = () => { if (s) { stop(); const f = s.onclose; s.onclose = s.onmsg = () => {}; peer.destroy(); f(); } else fail('timeout'); };
    peer.on('error', e => { if (!s) fail(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => c.send({ t: 'join', name: me.name, k: me.k }));
    c.on('data', m => {
      seen = performance.now(); if (!m || typeof m !== 'object') return;
      if (s) return s.started ? s.onmsg(m) : early.push(m);
      if (m.t === 'full') return fail('llena');
      if (m.t !== 'hi') return early.push(m);
      clearTimeout(end); early.unshift(m);
      s = { host: false, online: true, code, id: m.id, onmsg: () => {}, onclose: () => {}, onstep: () => {}, pump() {}, input() {}, send: x => c.open && c.send(x), count: () => 0, start() { this.started = true; early.splice(0).forEach(x => this.onmsg(x)); }, close() { stop(); this.onmsg = this.onclose = () => {}; peer.destroy(); } };
      stop = ticker(1000, () => { if (performance.now() - seen > 6000) lost(); else c.open && c.send({ t: 'ping' }); });
      ok(s);
    });
    c.on('close', lost); c.on('error', lost);
  });
}

// Reclama la sala como anfitrión; si ya existe, entra como invitado.
async function enter(id, code, me, opts, open) {
  let why;
  for (let i = 0; i < 3; i++) {
    try { return localSession(me, { peer: await openPeer(id), code, opts, open }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await joinRoom(id, code, me, open ? 7000 : 12000); } catch (e) { why = e; if (e.message === 'llena' || e.message === 'sin-red' || open && e.message === 'timeout') throw e; } // en público no se insiste: hay más salas
    await wait(600 + Math.random() * 900);
  }
  throw why;
}
export const openCode = (code, me, opts) => enter(PREFIX + code, code, me, opts, false);
export async function quickMatch(me) {
  for (let i = 1; i <= PUBLIC; i++) { try { return await enter(PREFIX + 'publica-' + i, null, me, undefined, true); } catch (e) { if (e.message === 'sin-red') throw e; } }
  throw new Error('llena');
}
