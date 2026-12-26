// Red de navegador a navegador con PeerJS. El intermediario solo presenta a los jugadores;
// los datos del duelo van directos por WebRTC hasta quien hace de anfitrión.
import { Match } from './match.js';
import { cleanHost } from './valid.js';
const PREFIX = 'doblez-v1-', PUBLIC = 12;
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
    const end = setTimeout(() => { p.destroy(); no(new Error('sin-red')); }, 15000);
    const bad = e => { clearTimeout(end); p.destroy(); no(new Error(e.type === 'unavailable-id' ? 'ocupado' : 'sin-red')); };
    p.on('error', bad); // solo mientras se abre: después, un tropiezo del intermediario no debe tirar una mesa que ya va directa
    p.once('open', () => { clearTimeout(end); p.on('error', () => {}); p.off('error', bad); ok(p); });
  });
}

// Temporizador en un worker: los navegadores frenan los normales cuando la pestaña queda en segundo plano.
export function ticker(ms, fn) {
  const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' })), w = new Worker(url);
  w.onmessage = fn; return () => { w.terminate(); URL.revokeObjectURL(url); };
}

// Una sesión ofrece siempre lo mismo: send(msg), onmsg, onclose, close(), host, code, room, id.
// who: { name, c, deck }. opts: { peer, code, room, size, lobby, level, leg }
export function localSession(who, opts = {}) {
  const s = { host: true, code: opts.code || null, room: opts.room || null, online: !!opts.peer, paused: false, onmsg: () => {}, onclose: () => {} };
  const links = new Map(), hall = new Set(); let me = null, last = performance.now(), beat = 0; const early = [];
  const match = s.match = new Match({ size: opts.size ?? 2, lobby: !!opts.lobby && !opts.leg, level: opts.level ?? 1, send: (id, m) => {
    if (id === null || id === me || me === null) me === null ? early.push([id, m]) : s.onmsg(structuredClone(m));
    if (id === null) { for (const c of links.values()) if (c.open) c.send(m); } else { const c = links.get(id); if (c?.open) c.send(m); }
  } });
  s.start = () => {
    if (opts.leg) { const id = match.restore(opts.leg); me = match.join(who.name, who.c, who.deck, { id, hand: opts.leg.b?.ps[opts.leg.me]?.hand }) ?? id; if (match.phase === 'lobby') { const q = match.seat(id); if (q) { q.bot = false; q.held = false; q.name = who.name; me = id; match.seats = [q]; } } match.tell(); }
    else me = match.join(who.name, who.c, who.deck);
    s.id = me; for (const [id, m] of early.splice(0)) if (id === null || id === me) s.onmsg(structuredClone(m)); s.onmsg({ t: 'st', v: match.view(match.seats.findIndex(q => q.id === me)) });
  };
  s.send = m => match.recv(me, m); s.humans = () => match.humans(); s.begin = () => { if (match.phase === 'lobby') match.begin(); }; s.size = n => match.setSize(n);
  const stop = ticker(1000 / 30, () => {
    const now = performance.now(); let dt = Math.min(0.5, (now - last) / 1000); last = now;
    if (!s.paused) while (dt > 0.0001) { const h = Math.min(dt, 0.05); match.tick(h); dt -= h; }
    if (now > beat) { beat = now + 1000; for (const c of links.values()) if (c.open) c.send({ t: 'wait' }); } // latido: aunque nadie juegue, los invitados saben que la mesa sigue
    for (const [id, c] of links) if (now - c.seen > 12000) { c.close(); drop(id); }
  });
  const drop = id => { if (links.delete(id)) match.leave(id); };
  if (opts.peer) {
    const peer = opts.peer;
    peer.on('error', () => {}); // un fallo con un invitado no debe tumbar la mesa
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('connection', c => {
      let id = null, count = 0, mark = 0; if (hall.size >= 12) return c.close(); // quien conecta y no se presenta no ocupa sitio
      hall.add(c); const out = () => { clearTimeout(late); hall.delete(c); }, late = setTimeout(() => { out(); c.close(); }, 12000);
      c.on('data', m => {
        c.seen = performance.now(); if (c.seen - mark > 1000) { mark = c.seen; count = 0; } if (++count > 60) return; // nadie necesita 60 mensajes por segundo
        if (id !== null) return links.has(id) && match.recv(id, m);
        if (m?.t !== 'join' || !hall.has(c) || me === null) return; out(); const was = m.was && Number.isInteger(m.was.id) ? { id: m.was.id, hand: m.was.hand } : undefined;
        // Se registra el enlace antes de entrar para que reciba su propia bienvenida
        const next = was && match.seat(was.id)?.held ? was.id : match.nextId; links.set(next, c); id = match.join(m.name, m.c, m.deck, was);
        if (id === null) { links.delete(next); c.send({ t: 'full' }); setTimeout(() => c.close(), 500); } else if (id !== next) { links.delete(next); links.set(id, c); match.tell(); }
      });
      const gone = () => { out(); if (id !== null) drop(id); }; c.on('close', gone); c.on('error', gone);
    });
  }
  const bye = () => opts.peer?.destroy(); addEventListener('pagehide', bye); // avisa a los invitados al cerrar la pestaña
  s.close = () => { stop(); removeEventListener('pagehide', bye); s.onmsg = s.onclose = () => {}; opts.peer?.destroy(); };
  return s;
}

async function joinRoom(id, code, who, leg) {
  const peer = await openPeer();
  return new Promise((ok, no) => {
    const c = peer.connect(id, { reliable: true, serialization: 'json' }), fail = why => { clearTimeout(end); no(new Error(why)); peer.destroy(); };
    const end = setTimeout(() => fail('timeout'), 14000), early = [];
    let s = null, seen = performance.now(), stop = null;
    const lost = () => { if (s) { stop(); const f = s.onclose; s.onclose = s.onmsg = () => {}; peer.destroy(); f(); } else fail('timeout'); };
    peer.on('error', e => { if (!s) fail(e.type === 'peer-unavailable' ? 'nadie' : 'sin-red'); });
    c.on('open', () => c.send({ t: 'join', name: who.name, c: who.c, deck: who.deck, ...(leg ? { was: { id: leg.seats[leg.me].id, hand: leg.b?.ps[leg.me].hand ?? [] } } : {}) }));
    c.on('data', raw => {
      const m = cleanHost(raw); if (!m) return; seen = performance.now();
      if (s) return s.started ? s.onmsg(m) : early.push(m);
      if (m.t === 'full') return fail('llena');
      if (m.t !== 'st') return; clearTimeout(end); early.push(m);
      s = { host: false, online: true, code, room: id, id: m.v.seats[m.v.me].id, onmsg: () => {}, onclose: () => {}, send: x => c.open && c.send(x), humans: () => 0, begin() {}, size() {}, start() { this.started = true; early.splice(0).forEach(x => this.onmsg(x)); }, close() { stop(); this.onmsg = this.onclose = () => {}; peer.destroy(); } };
      stop = ticker(1000, () => { if (performance.now() - seen > 6500) lost(); else if (c.open) c.send({ t: 'ping' }); });
      ok(s);
    });
    c.on('close', lost); c.on('error', lost);
  });
}

// Reclama la mesa como anfitrión; si ya existe, entra como invitado.
async function enter(id, code, who, { tries = 3, only, hasty, leg, ...opts } = {}) {
  let why;
  for (let i = 0; i < tries; i++) {
    if (!only) try { return localSession(who, { peer: await openPeer(id), code, room: id, leg, ...opts }); } catch (e) { if (e.message !== 'ocupado') throw e; }
    try { return await joinRoom(id, code, who, leg); } catch (e) { why = e; if (e.message === 'llena' || (only && (i || e.message === 'nadie')) || (!only && e.message === 'sin-red') || (hasty && e.message === 'timeout')) throw e; }
    await wait(600 + Math.random() * 900);
  }
  throw why;
}
export const createRoom = (code, who, size) => enter(PREFIX + code, code, who, { lobby: true, size });
export const joinCode = (code, who) => enter(PREFIX + code, code, who, { only: true }); // no inventa mesas: si nadie la abrió, lo dice
// Relevo: quien llegue primero sigue como anfitrión con la mesa tal como estaba
export const rejoin = (old, who, leg) => enter(old.room, old.code, who, { leg, tries: 6 });
export async function quickMatch(who) {
  let mute = 0; // mesas ocupadas que no contestan: con dos basta para sospechar de la red propia
  for (let i = 1; i <= PUBLIC; i++) { try { return await enter(PREFIX + 'publica-' + i, null, who, { hasty: true }); } catch (e) { if (e.message === 'sin-red' || (e.message === 'timeout' && ++mute > 1)) throw e; } }
  throw new Error('llena');
}
