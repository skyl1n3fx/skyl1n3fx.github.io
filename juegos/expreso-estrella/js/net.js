// Red de navegador a navegador con PeerJS. El intermediario solo presenta a los jugadores;
// los datos de la partida van directos por WebRTC hasta quien hace de anfitrión.
import { Match } from './match.js';
import { cleanHost } from './check.js';
const PREFIX = 'expreso-estrella-v1-', PUBLIC = 12;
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
// who: { name, c } o null para mirar sin jugar (el tren vivo del menú)
export function localSession(who, opts = {}) {
  const s = { host: true, code: opts.code || null, room: opts.room || null, online: !!opts.peer, onmsg: () => {}, onclose: () => {} };
  const links = new Map(); let me = null, last = performance.now(), beat = 0, hall = 0;
  const post = (c, m) => { if (!c.open) return; if (m.t === 'w' && c.dataChannel?.bufferedAmount > 60000) c.stale = true; else if (m.t === 'w' && c.stale) { c.stale = false; c.send(match.state()); } else c.send(m); }; // a una línea atascada se le ahorra camino y luego se la pone al día
  const match = s.match = new Match({ seed: opts.seed, keep: opts.keep, idle: !who, send: (id, m) => {
    if (id === 'aqui') { if (me !== null) s.onmsg(m); } else if (id === 'lejos') { for (const c of links.values()) post(c, m); }
    else if (id === null) { if (me !== null) s.onmsg(m); for (const c of links.values()) post(c, m); } else if (links.has(id)) post(links.get(id), m); else s.onmsg(m);
  } });
  s.start = () => { if (who) me = match.join(who.name, who.c, opts.keep?.me); else { me = 0; s.onmsg(match.hello(null)); } };
  s.send = m => match.recv(me, m);
  s.humans = () => match.humans();
  const stop = ticker(1000 / 60, () => {
    const now = performance.now(); let dt = Math.min(0.5, (now - last) / 1000); last = now;
    while (dt > 0) { match.tick(Math.min(dt, 0.05)); dt -= 0.05; }
    if (match.paused && now > beat) { beat = now + 1000; for (const c of links.values()) c.send({ t: 'wait' }); } // sin esto los invitados creerían que el anfitrión se fue
    for (const [id, c] of links) if (now - c.seen > 12000) { c.close(); drop(id); }
  });
  const drop = id => { if (links.delete(id)) match.leave(id); };
  if (opts.peer) {
    const peer = opts.peer;
    peer.on('error', () => {}); // un fallo con un invitado no debe tumbar la sala
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let id = null; if (hall >= 16) return c.close(); hall++;
      let out = () => { out = () => {}; hall--; clearTimeout(late); }; const late = setTimeout(() => { out(); c.close(); }, 9000); // quien conecta y no se presenta, fuera
      c.on('data', m => {
        c.seen = performance.now();
        if (id !== null) return links.has(id) && match.recv(id, m);
        if (m?.t !== 'join' || me === null) return; out();
        // Se registra el enlace antes de entrar para que reciba su propia bienvenida
        const next = match.nextId; links.set(next, c); id = match.join(m.name, m.c, m.was);
        if (id === null) { links.delete(next); c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }
      });
      const gone = () => { out(); if (id !== null) drop(id); }; c.on('close', gone); c.on('error', gone);
    });
  }
  const bye = () => opts.peer?.destroy(); addEventListener('pagehide', bye); // avisa a los invitados al cerrar la pestaña
  s.close = () => { stop(); removeEventListener('pagehide', bye); s.onmsg = s.onclose = () => {}; opts.peer?.destroy(); };
  return s;
}

async function joinRoom(id, code, who, was) {
  const peer = await openPeer();
  return new Promise((ok, no) => {
    const c = peer.connect(id, { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(end); peer.destroy(); no(new Error(why)); };
    const end = setTimeout(() => fail('timeout'), 12000), early = [];
    let s = null, seen = performance.now(), stop = null;
    const lost = () => { if (s) { stop(); const f = s.onclose; s.onclose = s.onmsg = () => {}; peer.destroy(); f(); } else fail('timeout'); };
    peer.on('error', e => { if (!s) fail(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => c.send({ t: 'join', name: who.name, c: who.c, ...(was ? { was } : {}) }));
    c.on('data', raw => {
      seen = performance.now(); const m = cleanHost(raw); if (!m) return;
      if (s) return s.started ? s.onmsg(m) : early.push(m);
      if (m?.t === 'full') return fail('llena');
      if (m?.t !== 'hi') return early.length < 200 && early.push(m);
      clearTimeout(end); early.length = 0; early.push(m); // la bienvenida ya trae el tren entero
      s = { host: false, online: true, code, room: id, onmsg: () => {}, onclose: () => {}, send: x => c.open && c.send(x), humans: () => 0, start() { this.started = true; early.splice(0).forEach(x => this.onmsg(x)); }, close() { stop(); this.onmsg = this.onclose = () => {}; peer.destroy(); } };
      stop = ticker(1000, () => { if (performance.now() - seen > 6000) lost(); else c.open && c.send({ t: 'ping' }); });
      ok(s);
    });
    c.on('close', lost); c.on('error', lost);
  });
}

// Reclama la sala como anfitrión; si ya existe, entra como invitado.
async function enter(id, code, who, { keep, tries = 3, only, hasty } = {}) {
  let why;
  for (let i = 0; i < tries; i++) {
    if (!only) try { return localSession(who, { peer: await openPeer(id), code, room: id, seed: keep?.seed, keep }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await joinRoom(id, code, who, keep?.me); } catch (e) { why = e; if (e.message === 'llena' || e.message === 'sin-red' || only || (hasty && e.message === 'timeout')) throw e; }
    await wait(600 + Math.random() * 900);
  }
  throw why;
}
export const createRoom = (code, who) => enter(PREFIX + code, code, who);
export const joinCode = (code, who) => enter(PREFIX + code, code, who, { only: true }); // no inventa salas: si nadie la abrió, lo dice
// Relevo: quien llegue primero sigue como anfitrión con el viaje tal como iba
export const rejoin = (old, who, keep) => enter(old.room, old.code, who, { keep, tries: 6 });
export async function quickMatch(who) {
  let mute = 0; // salas ocupadas que no contestan: con dos basta para sospechar de la red propia
  for (let i = 1; i <= PUBLIC; i++) { try { return await enter(PREFIX + 'publica-' + i, null, who, { hasty: true }); } catch (e) { if (e.message === 'sin-red' || (e.message === 'timeout' && ++mute > 1)) throw e; } }
  throw new Error('llena');
}
