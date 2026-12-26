// Red de navegador a navegador con PeerJS. El intermediario solo presenta a los jugadores;
// los datos de la partida van directos por WebRTC hasta quien hace de anfitrión.
import { Match, cleanName } from './match.js';
const PREFIX = 'cosas-quietas-v1-', PUBLIC = 12;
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
export function ticker(ms, fn) {
  const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })), w = new Worker(url);
  w.onmessage = fn; return () => { w.terminate(); URL.revokeObjectURL(url); };
}

// Una sesión ofrece siempre lo mismo: send(msg), onmsg, onclose, close(), host, code, room.
// who: { name, c } o null para mirar sin jugar (la tienda viva del menú)
export function localSession(who, opts = {}) {
  const s = { host: true, code: opts.code || null, room: opts.room || null, online: !!opts.peer, onmsg: () => {}, onclose: () => {} };
  const links = new Map(); let me = null, last = performance.now(); const early = [];
  const match = s.match = new Match({ seed: opts.seed, lobby: opts.lobby, carry: opts.carry, shop: opts.shop, hide: opts.hide, seek: opts.seek, send: (id, m) => {
    if (id === null || id === me || me === null) me === null ? early.push([id, m]) : s.onmsg(m);
    if (id === null) for (const c of links.values()) { if (c.open && !(m.t === 's' && c.dataChannel?.bufferedAmount > 60000)) c.send(m); } else { const c = links.get(id); if (c?.open) c.send(m); }
  } });
  s.start = () => {
    if (who) { const r = match.join(who.name, who.c); me = r; for (const [id, m] of early.splice(0)) if (id === null || id === me) s.onmsg(m); }
    else { me = 0; for (let i = 0; i < 60 * (opts.ahead || 0); i++) match.tick(1 / 60); early.length = 0; match.watch(); s.onmsg(match.hello(null)); } // el menú abre con la búsqueda ya empezada
  };
  s.send = m => match.recv(me, m);
  s.humans = () => match.humans();
  s.paused = false; // solo se detiene jugando sin nadie más; en línea la tienda nunca se congela
  const stop = ticker(1000 / 60, () => {
    const now = performance.now(); let dt = Math.min(0.5, (now - last) / 1000); last = now; if (s.paused && !opts.peer) return;
    while (dt > 0.0001) { const h = Math.min(dt, 1 / 60); match.tick(h); dt -= h; }
    for (const [id, c] of links) if (now - c.seen > 12000) { c.close(); drop(id); }
  });
  let over = false; const hall = new Set(), drop = id => { if (links.delete(id) && !over) match.leave(id); }; // al cerrar no se despide a nadie: quien quede debe recordar a todos para el relevo
  if (opts.peer) {
    const peer = opts.peer;
    peer.on('error', () => {}); // un fallo con un invitado no debe tumbar la sala
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let id = null; if (hall.size > 15) return c.close();
      hall.add(c); const out = () => { clearTimeout(late); hall.delete(c); }, late = setTimeout(() => { out(); c.close(); }, 15000); // quien conecta y no se presenta, fuera
      c.on('data', m => {
        c.seen = performance.now();
        if (id !== null) return links.has(id) && match.recv(id, m);
        if (m?.t !== 'join' || me === null || !hall.has(c)) return; out();
        // Se registra el enlace antes de entrar para que reciba su propia bienvenida
        const next = match.nextId; links.set(next, c); id = match.join(cleanName(m.name), m.c);
        if (id === null) { links.delete(next); c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }
      });
      const gone = () => { out(); if (id !== null) drop(id); }; c.on('close', gone); c.on('error', gone);
    });
  }
  const bye = () => { over = true; stop(); opts.peer?.destroy(); }; addEventListener('pagehide', bye); // avisa a los invitados al cerrar la pestaña
  s.close = () => { over = true; stop(); removeEventListener('pagehide', bye); s.onmsg = s.onclose = () => {}; opts.peer?.destroy(); };
  return s;
}

async function joinRoom(id, code, who) {
  const peer = await openPeer();
  return new Promise((ok, no) => {
    const c = peer.connect(id, { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(end); peer.destroy(); no(new Error(why)); };
    const end = setTimeout(() => fail('timeout'), 12000), early = [];
    let s = null, seen = performance.now(), stop = null;
    const lost = () => { if (s) { stop(); const f = s.onclose; s.onclose = s.onmsg = () => {}; peer.destroy(); f(); } else fail('timeout'); };
    peer.on('error', e => { if (!s) fail(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => c.send({ t: 'join', name: who.name, c: who.c }));
    c.on('data', m => {
      seen = performance.now();
      if (s) return s.started ? s.onmsg(m) : early.push(m);
      if (m?.t === 'full') return fail('llena');
      if (m?.t !== 'hi') return early.length < 200 && early.push(m);
      clearTimeout(end); early.length = 0; early.push(m); // la bienvenida manda; lo anterior sobra
      s = { host: false, online: true, code, room: id, onmsg: () => {}, onclose: () => {}, send: x => c.open && c.send(x), humans: () => 0, start() { this.started = true; early.splice(0).forEach(x => this.onmsg(x)); }, close() { stop(); this.onmsg = this.onclose = () => {}; peer.destroy(); } };
      stop = ticker(1000, () => { if (performance.now() - seen > 6000) lost(); else c.open && c.send({ t: 'ping' }); });
      ok(s);
    });
    c.on('close', lost); c.on('error', lost);
  });
}

// Reclama la sala como anfitrión; si ya existe, entra como invitado.
async function enter(id, code, who, { tries = 3, only, hasty, ...opts } = {}) {
  let why;
  for (let i = 0; i < tries; i++) {
    if (!only) try { return localSession(who, { peer: await openPeer(id), code, room: id, ...opts }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await joinRoom(id, code, who); } catch (e) { why = e; if (e.message === 'llena' || e.message === 'sin-red' || only || (hasty && e.message === 'timeout')) throw e; }
    await wait(600 + Math.random() * 900);
  }
  throw why;
}
export const createRoom = (code, who) => enter(PREFIX + code, code, who, { lobby: true });
export const joinCode = (code, who) => enter(PREFIX + code, code, who, { only: true }); // no inventa salas: si nadie la abrió, lo dice
// Relevo: quien llegue primero sigue como anfitrión, en el mismo local, ronda y con los mismos puntos
export const rejoin = (old, who, carry) => enter(old.room, old.code, who, { tries: 6, ...(carry ? { carry } : { lobby: true }) });
export async function quickMatch(who) {
  let mute = 0; // salas ocupadas que no contestan: con dos basta para sospechar de la red propia
  for (let i = 1; i <= PUBLIC; i++) { try { return await enter(PREFIX + 'publica-' + i, null, who, { hasty: true }); } catch (e) { if (e.message === 'sin-red' || (e.message === 'timeout' && ++mute > 1)) throw e; } }
  throw new Error('llena');
}
