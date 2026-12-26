// Red de navegador a navegador con PeerJS. El intermediario solo presenta a los jugadores;
// los datos de la partida van directos por WebRTC hasta quien hace de anfitrión.
import { Match, cleanName } from './match.js';
const PREFIX = 'puerto-polvora-v1-', PUBLIC = 12;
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
    const p = id ? new window.Peer(id, options()) : new window.Peer(options());
    const end = setTimeout(() => { p.destroy(); no(new Error('sin-red')); }, 9000);
    p.once('open', () => { clearTimeout(end); ok(p); });
    p.once('error', e => { clearTimeout(end); p.destroy(); no(new Error(e.type === 'unavailable-id' ? 'ocupado' : 'sin-red')); });
  });
}

// Temporizador en un worker: los navegadores frenan los normales cuando la pestaña queda en segundo plano.
export function ticker(ms, fn) {
  const w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })));
  w.onmessage = fn; return () => w.terminate();
}

// Una sesión ofrece siempre lo mismo: send(msg), onmsg, onclose, close(), host, code, count()
export function localSession(name, opts = {}) {
  const s = { host: true, code: opts.code || null, online: !!opts.peer, onmsg: () => {}, onclose: () => {} };
  const links = new Map(); let me = null, last = performance.now(); const early = [];
  const match = s.match = new Match({ size: opts.size ?? 6, send: (id, m) => {
    if (id === null || id === me || me === null) me === null ? early.push([id, m]) : s.onmsg(m);
    if (id === null) for (const c of links.values()) { if (c.open && !(m.t === 'w' && c.dataChannel?.bufferedAmount > 60000)) c.send(m); } else links.get(id)?.send(m);
  } });
  s.start = () => { if (name !== null) { const r = match.join(name); me = r; for (const [id, m] of early.splice(0)) if (id === null || id === me) s.onmsg(m); } else me = 0; };
  s.send = m => match.recv(me, m);
  s.count = () => match.humans();
  const stop = ticker(1000 / 60, () => {
    const now = performance.now(); let dt = Math.min(0.5, (now - last) / 1000); last = now;
    while (dt > 0) { match.tick(Math.min(dt, 0.05)); dt -= 0.05; }
    for (const [id, c] of links) if (now - c.seen > 12000) { c.close(); drop(id); }
  });
  const drop = id => { if (links.delete(id)) match.leave(id); };
  if (opts.peer) {
    const peer = opts.peer;
    peer.on('error', () => {}); // un fallo con un invitado no debe tumbar la sala
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let id = null;
      c.on('data', m => {
        c.seen = performance.now();
        if (id !== null) return match.recv(id, m);
        if (m?.t !== 'join') return;
        // Se registra el enlace antes de entrar para que reciba su propia bienvenida
        const next = match.nextId; links.set(next, c); id = match.join(cleanName(m.name));
        if (id === null) { links.delete(next); c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }
      });
      c.on('close', () => id !== null && drop(id)); c.on('error', () => id !== null && drop(id));
    });
  }
  const bye = () => opts.peer?.destroy(); addEventListener('pagehide', bye); // avisa a los invitados al cerrar la pestaña
  s.close = () => { stop(); removeEventListener('pagehide', bye); s.onmsg = s.onclose = () => {}; opts.peer?.destroy(); };
  return s;
}

async function joinRoom(id, code, name) {
  const peer = await openPeer();
  return new Promise((ok, no) => {
    const c = peer.connect(id, { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(end); peer.destroy(); no(new Error(why)); };
    const end = setTimeout(() => fail('timeout'), 12000), early = [];
    let s = null, seen = performance.now(), stop = null;
    const lost = () => { if (s) { stop(); const f = s.onclose; s.onclose = s.onmsg = () => {}; peer.destroy(); f(); } else fail('timeout'); };
    peer.on('error', e => { if (!s) fail(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => c.send({ t: 'join', name }));
    c.on('data', m => {
      seen = performance.now();
      if (s) return s.started ? s.onmsg(m) : early.push(m);
      if (m?.t === 'full') return fail('llena');
      if (m?.t !== 'hi') return early.push(m);
      clearTimeout(end); early.unshift(m);
      s = { host: false, online: true, code, onmsg: () => {}, onclose: () => {}, send: x => c.open && c.send(x), count: () => 0, start() { this.started = true; early.splice(0).forEach(x => this.onmsg(x)); }, close() { stop(); this.onmsg = this.onclose = () => {}; peer.destroy(); } };
      stop = ticker(1000, () => { if (performance.now() - seen > 6000) lost(); else c.open && c.send({ t: 'ping' }); });
      ok(s);
    });
    c.on('close', lost); c.on('error', lost);
  });
}

// Reclama la sala como anfitrión; si ya existe, entra como invitado.
async function enter(id, code, name, size) {
  let why;
  for (let i = 0; i < 3; i++) {
    try { return localSession(name, { peer: await openPeer(id), code, size }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await joinRoom(id, code, name); } catch (e) { why = e; if (e.message === 'llena' || e.message === 'sin-red') throw e; }
    await wait(600 + Math.random() * 900);
  }
  throw why;
}
export const openCode = (code, name) => enter(PREFIX + code, code, name, 6);
export async function quickMatch(name) {
  for (let i = 1; i <= PUBLIC; i++) { try { return await enter(PREFIX + 'publica-' + i, null, name, 6); } catch (e) { if (e.message === 'sin-red') throw e; } }
  throw new Error('llena');
}
