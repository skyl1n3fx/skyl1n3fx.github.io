// Red de navegador a navegador con PeerJS. El intermediario solo presenta a los jugadores;
// los datos de la partida van directos por WebRTC hasta quien hace de anfitrión.
import { Race, theTrack } from './race.js';
import { cleanHost } from './valid.js';
const PREFIX = 'tina-turbo-v1-', PUBLIC = 12;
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
    const bad = e => { clearTimeout(end); p.destroy(); no(new Error(e.type === 'unavailable-id' ? 'ocupado' : 'sin-red')); }; p.on('error', bad); // solo mientras se abre: después, un parpadeo del intermediario no debe cerrar una sala que ya va directa
    p.once('open', () => { clearTimeout(end); p.off('error', bad); p.on('error', () => {}); ok(p); });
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
  const links = new Map(), hall = new Set(); let me = null, last = performance.now(); const early = [];
  const match = s.match = new Race({ lobby: !!opts.lobby, laps: opts.laps, solo: !!opts.solo, send: (id, m) => {
    if (id === null || id === me || me === null) me === null ? early.push([id, m]) : s.onmsg(m);
    if (id === null) for (const c of links.values()) { if (c.open && !(m.t === 'w' && c.dataChannel?.bufferedAmount > 60000)) c.send(m); } else links.get(id)?.send(m);
  } });
  if (opts.leg && match.restore(opts.leg)) s.kept = opts.leg; s.trial = !!opts.solo;
  s.start = () => { if (name !== null) { const r = match.join(name, opts.c, s.kept?.me); s.id = me = r; for (const [id, m] of early.splice(0)) if (id === null || id === me) s.onmsg(m); } else me = 0; };
  s.send = m => match.recv(me, m);
  s.count = () => match.humans();
  const stop = ticker(1000 / 60, () => {
    const now = performance.now(); let dt = Math.min(0.5, (now - last) / 1000); last = now;
    if (!s.paused) while (dt > 0.0001) { const h = Math.min(dt, 1 / 60); match.tick(h); dt -= h; }
    for (const [id, c] of links) if (now - c.seen > 12000) { c.close(); drop(id); }
  });
  let over = false; const drop = id => { if (links.delete(id) && !over) match.leave(id); }; // al cerrar no se despide a nadie: quien quede debe recordar a todos para el relevo
  if (opts.peer) {
    const peer = opts.peer;
    peer.on('error', () => {}); // un fallo con un invitado no debe tumbar la sala
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let id = null; if (hall.size >= 16) return c.close(); // quien se conecta y no se presenta no ocupa sitio
      hall.add(c); const out = () => { clearTimeout(late); hall.delete(c); }, late = setTimeout(() => { out(); c.close(); }, 15000);
      c.on('data', m => {
        c.seen = performance.now();
        if (id !== null) return match.recv(id, m);
        if (m?.t !== 'join' || !hall.has(c)) return; out();
        // Se registra el enlace antes de entrar para que reciba su propia bienvenida
        const next = match.nextId; links.set(next, c); id = match.join(m.name, m.c, m.was);
        if (id === null) { links.delete(next); c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }
      });
      const gone = () => { out(); if (id !== null) drop(id); }; c.on('close', gone); c.on('error', gone);
    });
  }
  const bye = () => { over = true; stop(); opts.peer?.destroy(); }; addEventListener('pagehide', bye); // avisa a los invitados al cerrar la pestaña
  s.close = () => { over = true; stop(); removeEventListener('pagehide', bye); s.onmsg = s.onclose = () => {}; opts.peer?.destroy(); };
  return s;
}

async function joinRoom(id, code, name, char, leg) {
  const peer = await openPeer();
  return new Promise((ok, no) => {
    const c = peer.connect(id, { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(end); peer.destroy(); no(new Error(why)); };
    const end = setTimeout(() => fail('timeout'), 12000), early = [];
    let s = null, seen = performance.now(), stop = null;
    const lost = () => { if (s) { stop(); const f = s.onclose; s.onclose = s.onmsg = () => {}; peer.destroy(); f(); } else fail('timeout'); };
    peer.on('error', e => { if (!s) fail(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => c.send({ t: 'join', name, c: char, ...(leg ? { was: leg.me } : {}) }));
    const nBoxes = theTrack().boxes.length;
    c.on('data', raw => {
      seen = performance.now(); const m = cleanHost(raw, nBoxes); if (!m) return;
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
async function enter(id, code, name, c, lobby = false, leg = null) {
  let why;
  for (let i = 0; i < 3; i++) {
    try { return localSession(name, { peer: await openPeer(id), code, c, lobby, leg }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await joinRoom(id, code, name, c, leg); } catch (e) { why = e; if (e.message === 'llena' || e.message === 'sin-red' || (!code && e.message === 'timeout')) throw e; }
    await wait(600 + Math.random() * 900);
  }
  throw why;
}
// leg: la carrera que quedó a medias al irse el anfitrión
export const openCode = (code, name, c, lobby = true, leg) => enter(PREFIX + code, code, name, c, lobby, leg);
export async function quickMatch(name, c, leg) {
  for (let i = 1; i <= PUBLIC; i++) { try { return await enter(PREFIX + 'publica-' + i, null, name, c, false, leg); } catch (e) { if (e.message === 'sin-red') throw e; } }
  throw new Error('llena');
}
