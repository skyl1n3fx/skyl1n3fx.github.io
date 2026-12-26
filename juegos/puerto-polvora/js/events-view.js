// Lo que se ve y se oye de los eventos de mapa. Las reglas están en events.js: aquí solo se dibuja lo que dicen para cada instante.
import * as T from 'three';
import { KINDS, tune, dataOf, declOf, leversOf, falls, supplies, holes, volley, wagon, lit, inZone, dice } from './events.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a), soft = (e, a, b) => { const k = clamp((e - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const std = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }), basic = (c, o) => new T.MeshBasicMaterial({ color: c, ...o });
const box = (g, w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m.isMaterial ? m : std(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const cyl = (g, r0, r1, h, x, y, z, m, n = 12) => { const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, n), m.isMaterial ? m : std(m)); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
const tex = (s, draw) => { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
const kill = g => { g.parent?.remove(g); g.traverse(o => { o.geometry?.dispose(); if (o.material && !o.material.shared) o.material.dispose(); }); };
const V = (x, y, z) => new T.Vector3(x, y, z), v0 = V(0, 0, 0), v1 = V(0, 0, 0), UP = V(0, 1, 0);

export class EventView {
  // o: { scene, fx, renderer, sound(nombre, punto), boom(punto), note(título, texto), hud, calm, touch, send(msg), supply() }
  constructor(o) {
    Object.assign(this, o); this.list = []; this.ready = []; this.on = false; this.t = 0; this.now = 0; this.seen = new Map(); this.stage = null; this.fixed = []; this.far = 45; this.hold = [0, 0];
    this.stripes = tex(128, (g, s) => { g.fillStyle = '#f2b632'; g.fillRect(0, 0, s, s); g.fillStyle = '#17181a'; for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(i * 64, s); g.lineTo(i * 64 + 32, s); g.lineTo(i * 64 + 32 + s, 0); g.lineTo(i * 64 + s, 0); g.fill(); } });
    this.dot = tex(64, (g, s) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.3, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); });
    this.wall = tex(64, (g, s) => { const l = g.createLinearGradient(0, 0, 0, s); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, s, s); });
    // Una sola luz para la linterna propia y para el faro. Está siempre puesta: sumar luces a mitad de partida obliga a recompilar todo
    this.spot = new T.SpotLight(0xfff1d0, 0, 0, 0.36, 0.55, 0); this.scene.add(this.spot, this.spot.target);
    this.veil = [0.55, 0.96].map((r, i) => { const m = new T.Mesh(new T.SphereGeometry(1, 24, 16), basic(0xffffff, { side: T.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.userData.r = r; m.renderOrder = 5 - i; m.visible = false; m.frustumCulled = false; this.scene.add(m); return m; });
    // Marcas de quien quedó a la vista de todos
    const mark = tex(64, (g, s) => { g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(16,30,36,.9)'; g.fillStyle = '#ff7a3d'; g.beginPath(); g.moveTo(10, 14); g.lineTo(54, 14); g.lineTo(32, 52); g.closePath(); g.stroke(); g.fill(); });
    this.marks = [...Array(14)].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: mark, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); s.visible = false; s.renderOrder = 9; this.scene.add(s); return s; });
    // Linternas de los demás: un haz tenue y un punto de luz
    const cone = new T.ConeGeometry(1.5, 7, 14, 1, true).translate(0, -3.5, 0).rotateX(Math.PI / 2);
    this.torches = [...Array(14)].map(() => { const g = new T.Group(), c = new T.Mesh(cone, basic(0xffffff, { transparent: true, opacity: 0.09, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })), s = new T.Sprite(new T.SpriteMaterial({ map: this.dot, color: 0xfff0c8, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); c.material.color.set(0xffe9b8); s.scale.setScalar(0.75); g.add(c, s); g.visible = false; this.scene.add(g); return g; });
    const el = (tag, id, html = '') => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; this.hud.append(e); return e; };
    this.glare = el('div', 'evglare'); this.bar = el('div', 'evbar', '<b></b><span></span><i></i>'); this.btn = el('button', 'evuse', this.touch ? '<b></b>' : '<kbd>F</kbd><b></b>'); this.btn.type = 'button'; this.btn.tabIndex = -1;
    this.btn.addEventListener('pointerdown', e => { e.preventDefault(); this.use(); });
  }

  // ---------- Estado ----------
  reset() { if (this.world) tune(this.world, [], 0); this.list.forEach(e => e.vis?.end?.()); this.list = []; this.ready = []; this.on = false; this.seen.clear(); this.calmDown(); }
  calmDown() { this.weather(0); this.dark(0); this.spot.intensity = 0; this.glare.style.opacity = 0; for (const o of [...this.marks, ...this.torches]) o.visible = false; this.near = -1; this.btn.classList.remove('on'); this.bar.classList.remove('on'); document.body.classList.remove('evon'); }
  setMap(world, stage) { this.reset(); this.world = world; this.stage = stage; this.fog0 = [stage.fog.near, stage.fog.far, stage.fog.color.clone()]; stage.ev ||= this.furniture(world, stage); this.levers = stage.ev; }
  recv(m, host, myId) {
    this.host = host; this.on = !!m.on; this.ready = m.r; const key = e => e.k + ':' + e.n + ':' + e.at, old = new Map(this.list.map(e => [key(e), e]));
    const next = m.l.filter(e => dataOf(e[0], this.world.id)).map(([k, n, at, by, g]) => { const o = old.get(k + ':' + n + ':' + at); if (o) { old.delete(key(o)); if (g !== o.g) o.vis?.got?.(g & ~o.g, m.p === myId); o.g = g; return o; } return { k, n, at, by, g }; });
    for (const o of old.values()) o.vis?.end?.(); this.list = next;
  }
  get aim() { return this.list.some(e => e.k === 'temblor'); }

  use() { if (this.near < 0 || !this.can) return; this.send({ t: 'lev', i: this.near }); }

  // ---------- Cada fotograma ----------
  // c: { t: hora del anfitrión o null, me, alive, myId, actors, cam, play }
  update(dt, c) {
    this.now += dt; this.sway = [0, 0]; if (!this.world || c.t === null) return; const t = this.t = c.t; if (!this.host) tune(this.world, this.list, t);
    let fog = null, thick = 0, dark = 0, spot = false; this.far = 45; const top = this.list.filter(e => t - e.at < KINDS[e.k].busy).at(-1), feet = c.me; let hot = false;
    for (const ev of this.list) {
      const K = KINDS[ev.k], d = dataOf(ev.k, this.world.id), e = Math.max(0, t - ev.at);
      if (!ev.vis) { ev.pe = e < 1 ? -1 : e; ev.vis = VIS[ev.k]?.(this, ev, d, e) || {}; if (e < 1.5 && c.play) { this.note(K.name, ev.by === c.myId ? 'Lo hiciste tú: te ven todos' : K.say); this.sound('alarma'); if (ev.by) this.pull(ev.k); } if (ev.by && e < 6) this.seen.set(ev.by, t + 6 - e); }
      ev.cross = a => ev.pe < a && e >= a; ev.vis.tick?.(e, dt, c); ev.pe = e;
      if (K.thick) { thick = K.thick(e); fog = K.fog; } if (K.dark) dark = Math.max(dark, K.dark(e));
      if (K.sway) { const s = K.sway(e) * 0.03, a = e * 17, o = [Math.sin(a) * s + Math.sin(a * 0.43 + 1) * s, Math.sin(a * 1.27 + 2) * s * 0.8 + Math.sin(a * 0.61) * s * 0.5]; this.sway = [o[0] - this.hold[0], o[1] - this.hold[1]]; this.hold = o; }
      if (c.alive && K.zones && !hot) hot = K.zones(d, ev, e, this.world).some(q => inZone(q, feet, 0.3));
      if (ev.k === 'faro' && e > 2.5 && e < 21) { spot = true; const l = p => lit(this.world, d, ev, e, p); for (const a of c.actors.values()) if (a.alive && l(a.pos)) this.seen.set(a.pid, t + 2.5); if (c.alive && l(feet)) this.seen.set(c.myId, t + 0.4); }
    }
    this.weather(thick, fog, dt, c.cam); this.dark(dark, c); if (thick > 0.3) this.far = fog.far; if (dark > 0.5) this.far = 24;
    if (!spot && !dark) this.spot.intensity = 0;
    // A la vista de todos
    let k = 0; for (const [id, until] of this.seen) { if (until < t) { this.seen.delete(id); continue; } const a = c.actors.get(id); if (!a?.alive || k > 13) continue; const m = this.marks[k++], l = c.cam.position.distanceTo(a.pos); m.visible = c.play; m.position.set(a.pos.x, a.pos.y + 2.5 + l * 0.02 + Math.sin(this.now * 6) * 0.06, a.pos.z); m.scale.setScalar(clamp(l * c.cam.fov / 78 * 0.045, 0.35, 3)); } for (; k < 14; k++) this.marks[k].visible = false;
    const mine = c.alive && (this.seen.get(c.myId) || 0) > t; this.glare.style.opacity = mine && spot ? 0.85 : 0;
    this.ui(top, t, c, hot, mine); this.posts(t, dt);
  }

  ui(ev, t, c, hot, mine) {
    const on = !!ev && c.play; this.bar.classList.toggle('on', on); document.body.classList.toggle('evon', on);
    if (on) {
      const K = KINDS[ev.k], e = t - ev.at, w = K.warn - e, put = (o, s) => { if (o.textContent !== s) o.textContent = s; };
      put(this.bar.children[0], w > 0 ? `${K.name} en\u00a0${Math.ceil(w)}` : K.name); put(this.bar.children[1], hot ? '¡Sal de aquí!' : mine ? 'Te ven todos' : w > 0 ? K.say : ''); this.bar.classList.toggle('hot', hot); this.bar.children[2].style.transform = `scaleX(${w > 0 ? 1 - w / K.warn : clamp(1 - (e - K.warn) / (K.busy - K.warn), 0, 1)})`;
      if (hot && (this.beep = (this.beep || 0) - 1 / 60) < 0) { this.beep = w > 1.5 ? 0.45 : 0.2; this.sound('tick'); }
    }
    this.near = -1; if (this.on && c.alive && c.play) this.levers.forEach((l, i) => { if (Math.hypot(c.me.x - l.at[0], c.me.z - l.at[2]) < 2.2 && Math.abs(c.me.y - l.at[1]) < 1.4) this.near = i; });
    this.btn.classList.toggle('on', this.near >= 0); if (this.near < 0) return;
    const left = Math.ceil(this.ready[this.near] - t); this.can = left <= 0 && !ev; this.btn.classList.toggle('off', !this.can); const s = this.can ? this.levers[this.near].say : left > 0 ? `Lista en ${left} s` : 'Espera a que termine'; if (this.btn.lastChild.textContent !== s) this.btn.lastChild.textContent = s;
  }

  // Niebla: acerca la del mapa y tapa el mar y el cielo, que no la usan, con dos velos alrededor de la cámara
  weather(k, f, dt, cam) {
    const s = this.stage; if (!s || (!k && !this.wet)) return; this.wet = k; const [n, r, c] = this.fog0;
    if (!k) { s.fog.near = n; s.fog.far = r; s.fog.color.copy(c); this.veil.forEach(v => (v.visible = false)); if (this.streaks) this.streaks.visible = false; return; }
    s.fog.near = n + (0.5 - n) * k; s.fog.far = Math.pow(r, 1 - k) * Math.pow(f.far, k); s.fog.color.copy(c).lerp(v0c.set(f.color), Math.min(1, k * 1.6));
    this.veil.forEach((v, i) => { v.visible = true; v.position.copy(cam.position); v.scale.setScalar(s.fog.far * v.userData.r); v.material.color.copy(s.fog.color); v.material.opacity = i ? Math.min(1, k * 1.15) : k * 0.45; });
    // Lo que arrastra el viento pasa en rayas cerca de los ojos
    const L = this.streaks ||= (() => { const o = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(420 * 6), 3)), new T.LineBasicMaterial({ transparent: true, depthWrite: false, fog: false })); o.frustumCulled = false; o.userData.p = [...Array(420)].map(() => [rr(-10, 10), rr(-4, 6), rr(-10, 10), rr(0.7, 1.4)]); this.scene.add(o); return o; })();
    const still = f.far === 15, wind = still ? [1.2, -0.1, 0.5] : [15, -1.6, 5], P = L.geometry.attributes.position, W = (v, m) => ((v % m) + m) % m; L.visible = true; L.material.color.copy(s.fog.color).multiplyScalar(still ? 1.12 : f.color === 0xc58d4e ? 0.72 : 1.35); L.material.opacity = k * (still ? 0.12 : 0.55);
    L.userData.p.forEach((p, i) => { for (let a = 0; a < 3; a++) p[a] += wind[a] * p[3] * dt; const m = cam.position, x = m.x - 10 + W(p[0] - m.x, 20), y = m.y - 4 + W(p[1] - m.y, 10), z = m.z - 10 + W(p[2] - m.z, 20), l = still ? 0.25 : 0.035; P.setXYZ(i * 2, x, y, z); P.setXYZ(i * 2 + 1, x + wind[0] * l, y + wind[1] * l, z + wind[2] * l); }); P.needsUpdate = true;
    if (!still && !this.calm && (this.gust = (this.gust || 0) - dt) < 0) { this.gust = 1.1; this.sound('viento'); }
  }
  // Apagón: baja la exposición de todo y cada uno lleva una linterna que alumbra y delata
  dark(k, c) {
    if (!this.stage || (!k && !this.dim)) return; this.dim = k; this.renderer.toneMappingExposure = this.stage.exposure * (1 - 0.88 * k); const on = k > 0.6 && c?.play; let i = 0;
    if (on) { for (const a of c.actors.values()) { if (!a.alive || i > 13) continue; const g = this.torches[i++]; g.visible = true; g.position.set(a.pos.x, a.pos.y + 1.35, a.pos.z); g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = a.yaw; g.rotation.x = a.pitch; g.translateZ(-0.35); }
      if (c.alive) { const s = this.spot; s.angle = 0.42; s.penumbra = 0.6; s.decay = 0.9; s.distance = 60; s.intensity = 150 / this.stage.exposure; s.color.set(0xfff0d2); c.cam.getWorldDirection(v0); s.position.copy(c.cam.position).addScaledVector(UP, -0.25); s.target.position.copy(s.position).add(v0); } else this.spot.intensity = 0; }
    for (; i < 14; i++) this.torches[i].visible = false;
  }

  // ---------- Palancas y vías ----------
  furniture(world, stage) {
    const root = new T.Group(); stage.root.add(root); const red = std(0xc8402b), cream = std(0xf0e2c4), iron = std(0x2b3236, { metalness: 0.4, roughness: 0.5 }), brass = std(0xd9a441, { metalness: 0.6, roughness: 0.35 });
    const d = declOf(world.id).own?.tren; if (d) { // la vía por la que cruza el tren, con sus señales
      for (let x = -34; x < 34; x += 1.1) box(root, 0.34, 0.06, d.wide + 0.7, x, 0.03, d.z, 0x5f4229).castShadow = false; for (const s of [-1, 1]) box(root, 110, 0.12, 0.13, 0, 0.09, d.z + s * d.wide * 0.33, iron).castShadow = false;
      root.userData.lamps = []; for (const [x, s] of [[-17, 1], [-8, -1], [7, 1], [17, -1]]) { const g = new T.Group(); g.position.set(x, 0, d.z + s * (d.wide / 2 + 0.75)); cyl(g, 0.06, 0.08, 3, 0, 1.5, 0, cream); for (const a of [-0.7, 0.7]) { const b = box(g, 1.5, 0.2, 0.05, 0, 2.7, -s * 0.08, a > 0 ? red : cream); b.rotation.z = a; } for (const q of [-0.3, 0.3]) { const m = basic(0x4a1410); cyl(g, 0.15, 0.15, 0.12, q, 2.05, -s * 0.05, m).rotation.x = Math.PI / 2; root.userData.lamps.push([m, q > 0]); } root.add(g); }
    }
    return Object.assign(leversOf(world.id).map(l => {
      const g = new T.Group(); g.position.set(...l.at); root.add(g); let arm = new T.Group(); const lamp = basic(0x3dff7a, { toneMapped: false }), halo = new T.Sprite(new T.SpriteMaterial({ map: this.dot, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); g.rotation.y = Math.atan2(l.at[0], l.at[2]) + Math.PI;
      cyl(g, 0.42, 0.5, 0.12, 0, 0.06, 0, iron, 16); const kind = l.k === 'tren' ? 'bell' : l.k === 'hielo' ? 'plunger' : 'lever';
      if (kind === 'bell') { for (const x of [-0.45, 0.45]) cyl(g, 0.05, 0.07, 2.1, x, 1.05, 0, red); box(g, 1.1, 0.12, 0.14, 0, 2.1, 0, cream); arm.position.set(0, 2.02, 0); cyl(arm, 0.1, 0.33, 0.42, 0, -0.3, 0, brass, 18); cyl(arm, 0.36, 0.33, 0.06, 0, -0.53, 0, brass, 18); cyl(arm, 0.02, 0.02, 0.7, 0, -0.85, 0, cream); g.add(arm); }
      else if (kind === 'plunger') { box(g, 0.62, 0.55, 0.45, 0, 0.36, 0, red); for (const y of [0.2, 0.52]) box(g, 0.65, 0.06, 0.48, 0, y, 0, iron); arm.position.set(0, 0.6, 0); cyl(arm, 0.04, 0.04, 0.6, 0, 0.3, 0, iron); box(arm, 0.6, 0.08, 0.08, 0, 0.6, 0, brass); g.add(arm); }
      else { for (let i = 0; i < 4; i++) cyl(g, 0.17, 0.17, 0.2, 0, 0.22 + i * 0.2, 0, i % 2 ? cream : red); box(g, 0.4, 0.22, 0.4, 0, 0.98, 0, iron); arm.position.set(0, 1, 0); cyl(arm, 0.04, 0.05, 0.75, 0, 0.36, 0, iron); const k = new T.Mesh(new T.SphereGeometry(0.11, 14, 10), red); k.position.y = 0.76; arm.add(k); arm.rotation.x = -0.6; g.add(arm); }
      const y = kind === 'bell' ? 2.32 : kind === 'plunger' ? 0.78 : 1.2, m = new T.Mesh(new T.SphereGeometry(0.075, 12, 8), lamp); m.position.set(kind === 'bell' ? 0 : 0.24, y, 0); g.add(m); halo.position.copy(m.position); halo.scale.setScalar(0.9); g.add(halo); return { ...l, g, arm, kind, lamp, halo, move: 0 };
    }), { root });
  }
  pull(k) { this.levers.forEach(l => { if (l.k === k) { l.move = 1; this.sound(l.kind === 'bell' ? 'campana' : 'palanca', l.g.position); } }); }
  posts(t, dt) {
    const busy = this.list.some(e => t - e.at < KINDS[e.k].busy);
    this.levers.forEach((l, i) => { l.g.visible = this.on; const ok = this.on && !busy && t >= this.ready[i]; l.lamp.color.set(ok ? 0x46ff86 : 0xff3a24); l.halo.material.color.copy(l.lamp.color); l.halo.material.opacity = ok ? 0.5 + Math.sin(this.now * 4) * 0.3 : 0.25; l.move = Math.max(0, l.move - dt * (l.kind === 'bell' ? 0.35 : 0.5));
      if (l.kind === 'bell') l.arm.rotation.z = Math.sin(this.now * 11) * 0.7 * l.move; else if (l.kind === 'plunger') l.arm.position.y = 0.6 - 0.4 * Math.sin(Math.min(1, l.move * 1.4) * Math.PI / 2); else l.arm.rotation.x = -0.6 + 1.2 * Math.min(1, l.move * 3); });
    const lamps = this.levers.root.userData.lamps; if (lamps) { const a = this.list.some(e => e.k === 'tren' && t - e.at < 9), f = Math.floor(this.now * 3.2) % 2; for (const [m, s] of lamps) m.color.setHex(a && !!f === s ? 0xff4030 : 0x4a1410); }
  }

  // Marca de peligro en el suelo, con un borde de luz para que se note también a ras de piso
  zone(q, color = 0xff4a2a) {
    const g = new T.Group(), fill = new T.MeshBasicMaterial({ map: q.r ? null : this.stripes.clone(), color: q.r ? color : 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, side: T.DoubleSide }), glow = new T.MeshBasicMaterial({ map: this.wall, color, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false });
    if (q.r) { const disc = new T.Mesh(new T.CircleGeometry(q.r, 40).rotateX(-Math.PI / 2), fill), ring = new T.Mesh(new T.RingGeometry(q.r - 0.16, q.r, 48).rotateX(-Math.PI / 2), basic(color, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: T.DoubleSide, toneMapped: false })), w = new T.Mesh(new T.CylinderGeometry(q.r, q.r, 1.1, 40, 1, true), glow); w.position.y = 0.55; ring.position.y = 0.02; g.add(disc, ring, w); g.position.set(q.x, q.y0 + 0.07, q.z); }
    else { const X = q.x1 - q.x0, Z = q.z1 - q.z0, m = new T.Mesh(new T.PlaneGeometry(X, Z).rotateX(-Math.PI / 2), fill); fill.map.repeat.set(X / 2.2, Z / 2.2); g.add(m); for (const [w, x, z, r] of [[X, 0, Z / 2, 0], [X, 0, -Z / 2, 0], [Z, X / 2, 0, 1], [Z, -X / 2, 0, 1]]) { const p = new T.Mesh(new T.PlaneGeometry(w, 1.1), glow); p.position.set(x, 0.55, z); p.rotation.y = r * Math.PI / 2; g.add(p); } g.position.set((q.x0 + q.x1) / 2, 0.14, (q.z0 + q.z1) / 2); }
    this.scene.add(g); g.beat = (left, total) => { const f = 2.2 + 5 * (1 - clamp(left / total, 0, 1)), k = 0.55 + 0.45 * Math.sin(this.now * f * 3); fill.opacity = q.r ? 0.16 + 0.22 * k : 0.7 + 0.25 * k; glow.opacity = 0.3 + 0.45 * k; }; return g;
  }
  dust(x, y, z, n, w, d, c = 0xcbb79a) { for (let i = 0; i < n; i++) { const a = rr(0, 6.28); this.fx.bit(x + Math.cos(a) * w * rr(0.7, 1), y + rr(0, 0.4), z + Math.sin(a) * d * rr(0.7, 1), Math.cos(a) * rr(1, 5), rr(0.4, 2.4), Math.sin(a) * rr(1, 5), rr(0.12, 0.4), rr(0.6, 1.4), i % 3 ? c : 0xe6d8c2, -0.3, 2.5); } }
  // Esconde del dibujo fijo del mapa las cajas que se movieron; devuelve cómo reponerlas
  hide(boxes) {
    const undo = []; this.stage.root.children.forEach(m => { const P = m.geometry?.attributes.position; if (!P || m.matrixAutoUpdate || !m.geometry.index) return; const A = P.array; let n = 0;
      for (let i = 0; i + 11 < A.length; i += 12) for (const b of boxes) { let ok = true; for (let k = i; k < i + 12 && ok; k += 3) ok = A[k] > b.x0 - 0.07 && A[k] < b.x1 + 0.07 && A[k + 1] > b.y0 - 0.01 && A[k + 1] < b.y1 + 0.07 && A[k + 2] > b.z0 - 0.07 && A[k + 2] < b.z1 + 0.07; if (!ok) continue; undo.push([A, i, A.slice(i, i + 12), P]); for (let k = i; k < i + 12; k += 3) { A[k] = A[i]; A[k + 1] = A[i + 1]; A[k + 2] = A[i + 2]; } n++; break; }
      if (n) P.needsUpdate = true; }); if (undo.length) this.shade?.();
    return () => { if (!undo.length) return; for (const [A, i, o, P] of undo.splice(0)) { A.set(o, i); P.needsUpdate = true; } this.shade?.(); };
  }
}
const v0c = new T.Color();

function woodCrate(s, red) { const g = new T.Group(), a = std(red ? 0xc8402b : 0xb07a45), b = std(red ? 0xf0e2c4 : 0x8a5c36); box(g, s, s, s, 0, 0, 0, a); for (const y of [-1, 1]) for (const [w, d, x, z] of [[s + 0.06, 0.12, 0, s / 2 - 0.03], [s + 0.06, 0.12, 0, -s / 2 + 0.03], [0.12, s + 0.06, s / 2 - 0.03, 0], [0.12, s + 0.06, -s / 2 + 0.03, 0]]) box(g, w, 0.13, d, x, y * (s / 2 - 0.05), z, b); for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.16, s, 0.16, x * (s / 2 - 0.05), 0, z * (s / 2 - 0.05), b); return g; }
function container(b) { const g = new T.Group(), c = std(b.color, { roughness: 0.6 }), d = std(new T.Color(b.color).multiplyScalar(0.55)), X = 6, Y = 2.6, Z = 2.5; box(g, X, Y, Z, 0, 0, 0, c); for (let i = 0; i < 19; i++) for (const z of [-1, 1]) box(g, 0.13, Y - 0.3, 0.07, -X / 2 + 0.33 + i * 0.297, 0, z * (Z / 2 + 0.02), c).castShadow = false; for (const y of [-1, 1]) { for (const z of [-1, 1]) box(g, X + 0.08, 0.16, 0.16, 0, y * (Y / 2 - 0.07), z * (Z / 2 - 0.03), d); for (const x of [-1, 1]) box(g, 0.16, 0.16, Z + 0.08, x * (X / 2 - 0.03), y * (Y / 2 - 0.07), 0, d); } for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.18, Y, 0.18, x * (X / 2 - 0.04), 0, z * (Z / 2 - 0.04), d); return g; }

// ---------- Un dibujo por tipo ----------
const VIS = {
  gravedad: (S) => { const n = 260, p = new Float32Array(n * 3), o = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)), new T.PointsMaterial({ map: S.dot, size: 0.16, color: 0xbfeaff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })), r = [...Array(n)].map(() => [rr(-14, 14), rr(0, 12), rr(-14, 14), rr(0.5, 1.6)]); o.frustumCulled = false; S.scene.add(o); return { tick(e, dt, c) { o.material.opacity = 0.75 * soft(e, 1, 4) * (1 - soft(e, 24.5, 26)); const W = (v, m) => ((v % m) + m) % m, q = c.cam.position; r.forEach((a, i) => { a[1] += a[3] * dt; p[i * 3] = q.x - 14 + W(a[0] - q.x, 28); p[i * 3 + 1] = q.y - 5 + W(a[1] - q.y, 12); p[i * 3 + 2] = q.z - 14 + W(a[2] - q.z, 28); }); o.geometry.attributes.position.needsUpdate = true; }, end() { kill(o); } }; },

  apagon: (S, ev) => ({ tick() { if (ev.cross(3) || ev.cross(28.5)) S.sound('palanca'); } }),

  temblor: (S, ev, d) => {
    const l = falls(S.world, ev.n), g = l.map(f => { const m = woodCrate(f.s); S.scene.add(m); return m; }), z = l.map(f => S.zone({ x: f.x, z: f.z, r: f.s * 0.75, y0: f.y })), show = S.hide(l.map(f => f.old));
    return { tick(e, dt, c) {
      l.forEach((f, i) => { const k = clamp((e - 4.5) / 1, 0, 1), m = g[i], sh = e > 2.4 && e < 4.5 ? Math.sin(e * 40 + i) * 0.03 : 0; m.position.set(f.from[0] + (f.x - f.from[0]) * k + sh, (f.from[1] + (f.y - f.from[1]) * k * k + Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.5) + f.s / 2, f.from[2] + (f.z - f.from[2]) * k); const a = Math.atan2(f.x - f.from[0], f.z - f.from[2]); m.rotation.set(0, 0, 0); if (k < 1) m.rotateOnAxis(v0.set(Math.cos(a), 0, -Math.sin(a)), k * Math.PI); z[i].visible = e < 5.5; z[i].beat(5.5 - e, 5); });
      if (ev.cross(5.5)) l.forEach(f => { S.dust(f.x, f.y, f.z, 10, 0.8, 0.8); S.sound('thud', v0.set(f.x, f.y, f.z).clone()); });
      const s = KINDS.temblor.sway(e); if (s > 0.1) { if ((this.r = (this.r || 0) - dt) < 0) { this.r = 0.7; S.sound('temblor'); } if (Math.random() < s * 0.6) { const p = c.cam.position; S.fx.bit(p.x + rr(-9, 9), p.y + rr(2, 5), p.z + rr(-9, 9), 0, 0, 0, rr(0.03, 0.09), 1.2, 0xb9a78c, 9, 0.5); } }
    }, end() { show(); [...g, ...z].forEach(kill); } };
  },

  lluvia: (S, ev) => {
    const l = supplies(S.world, ev.n), g = l.map((s, i) => { const o = new T.Group(), c = woodCrate(1, true), p = new T.Group(); o.add(c, p); const dome = new T.Mesh(new T.SphereGeometry(1.9, 20, 8, 0, 6.2832, 0, 1.25), std(i % 2 ? 0xf0e2c4 : 0xe9a92c, { side: T.DoubleSide })); dome.position.y = 2.3; dome.castShadow = true; p.add(dome); const pts = []; for (let a = 0; a < 8; a++) pts.push(V(Math.cos(a * 0.785) * 1.8, 2.9, Math.sin(a * 0.785) * 1.8), V(0, 0.5, 0)); p.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0xf0e2c4 }))); o.userData.p = p; S.scene.add(o); return o; });
    const z = l.map(s => S.zone({ x: s.x, z: s.z, r: 1.4, y0: s.y }, 0x4be07f)), gone = i => ev.g >> i & 1;
    return { tick(e, dt) { l.forEach((s, i) => { const k = clamp((e - 4) / 7, 0, 1), o = g[i]; o.visible = e > 4 && !gone(i) && e < 47.5; z[i].visible = !gone(i) && e < 47.5; z[i].beat(3, 3); const w = 1 - k; o.position.set(s.x + Math.sin(e * 1.1 + i) * 1.4 * w, s.y + 0.52 + 30 * w, s.z + Math.cos(e * 0.9 + i) * 1.4 * w); o.rotation.set(Math.sin(e * 1.1 + i) * 0.16 * w, i, 0); o.userData.p.visible = e < 11.8; o.userData.p.scale.set(1, e > 11 ? Math.max(0.05, 1 - (e - 11) * 1.4) : 1, 1); if (!gone(i) && e < 40 && Math.random() < dt * 22) S.fx.bit(s.x + rr(-0.2, 0.2), s.y + 0.1, s.z + rr(-0.2, 0.2), rr(0.1, 0.5), rr(2.2, 3.6), rr(-0.2, 0.2), rr(0.2, 0.5), rr(2, 4), 0xe0532f, -0.3, 0.2); if (ev.cross(11)) { S.dust(s.x, s.y, s.z, 8, 0.7, 0.7); S.sound('thud', o.position); } }); },
      got(bits, me) { l.forEach((s, i) => { if (bits >> i & 1) { S.fx.hit(v0.set(s.x, s.y + 0.6, s.z), 0xf2b632, 20); if (me) S.supply(); else S.sound('item', v0.set(s.x, s.y, s.z).clone()); } }); }, end() { [...g, ...z].forEach(kill); } };
  },

  grua: (S, ev, d) => {
    const b = KINDS.grua.world(d, ev, 6, S.world).add[0], [x, z] = d.spots[ev.n % d.spots.length], g = container(b), up = d.up || 17, m = S.zone({ x0: b.x0 - 0.5, x1: b.x1 + 0.5, z0: b.z0 - 0.5, z1: b.z1 + 0.5 }, 0xffb02a), rope = new T.Group(); S.scene.add(g, rope); for (const X of [-2.6, 2.6]) for (const Z of [-1, 1]) { const a = V(X, 0, Z), l = a.length(), o = cyl(rope, 0.03, 0.03, Math.hypot(l, 3), X / 2, 1.5, Z / 2, basic(0x1c2226), 5); o.quaternion.setFromUnitVectors(UP, V(-X, 3, -Z).normalize()); } cyl(rope, 0.05, 0.05, 40, 0, 23, 0, basic(0x1c2226), 6); box(rope, 1.4, 0.5, 0.6, 0, 3, 0, 0xe9a92c);
    return { tick(e, dt) {
      const come = 1 - soft(e, 0, 3), drop = clamp((e - 4.3) / 0.7, 0, 1), rise = soft(e, 45, 48); let y = up * (1 - drop * drop) + rise * 26; g.visible = true; g.position.set(x, y + 1.3, z + come * 22); g.rotation.y = Math.sin(e * 1.3) * 0.1 * (1 - drop) * (e < 5 ? 1 : 0);
      const held = e < 4.3 || e > 44; rope.visible = held; rope.position.set(g.position.x, g.position.y + 1.3, g.position.z); m.visible = e < 5; m.beat(5 - e, 5);
      if (ev.cross(4.3)) S.sound('palanca', g.position); if (ev.cross(5)) { S.dust(x, 0.1, z, 60, 3.4, 1.8); S.sound('golpe', g.position.clone()); S.shake(g.position, 0.9); } if (ev.cross(45)) S.sound('grua', g.position); if (ev.cross(0.2)) S.sound('grua', g.position);
    }, end() { [g, m, rope].forEach(kill); } };
  },

  marea: (S, ev, d) => {
    const uT = { value: 0 }, sea = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: uT, k: { value: 1 }, f: { value: S.fog0[2] }, far: { value: S.fog0[1] } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform float t,k,far;uniform vec3 f;
      void main(){vec2 p=w.xz;float d=distance(cameraPosition,w),q=1./(1.+d*.02);vec2 g=vec2(cos(p.x*.9+t*1.3+sin(p.y*.5+t)*1.4)+.6*cos(p.x*2.1-p.y*1.4+t*2.2),cos(p.y*1.1-t*1.1+sin(p.x*.6)*1.5)+.6*cos(p.y*2.3+p.x-t*1.9))*.12*q;
      vec3 n=normalize(vec3(g.x,1.,g.y)),v=normalize(cameraPosition-w);float fr=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(vec3(.015,.10,.14),vec3(.05,.30,.34),clamp(g.x*3.+.5,0.,1.));c=mix(c,vec3(.34,.5,.62),fr*.7);
      float s=smoothstep(.80,.98,sin(p.x*1.1+t*1.5+sin(p.y*1.7)*1.3)*.5+.5+g.y);c+=vec3(.35,.45,.5)*s*.35;c=mix(c,f,smoothstep(40.,far,d));gl_FragColor=vec4(c,(.72+.25*fr)*k);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); sea.renderOrder = 1; S.scene.add(sea);
    return { tick(e, dt, c) { uT.value += dt; sea.position.y = KINDS.marea.level(d, e); sea.material.uniforms.k.value = soft(e, 1.5, 4) * (1 - soft(e, 34.5, 36)); if (ev.cross(1.5) || ev.cross(5) || ev.cross(31)) S.sound('ola'); if (c.alive && c.me.y < 0.3 && sea.position.y > 0.3 && Math.hypot(c.me.vx, c.me.vz) > 2 && Math.random() < dt * 14) S.fx.hit(v0.set(c.me.x + rr(-0.4, 0.4), sea.position.y, c.me.z + rr(-0.4, 0.4)), 0xbfe4ea, 2); }, end() { kill(sea); } };
  },

  faro: (S, ev, d) => {
    const L = V(...d.lamp), beam = new T.Mesh(new T.CylinderGeometry(0.4, 1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })), ring = new T.Mesh(new T.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.6, depthWrite: false, fog: false, side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); beam.position.copy(L); S.scene.add(beam, ring);
    return { tick(e) { const s = KINDS.faro.spot(d, ev, e), k = soft(e, 0.8, 2.5) * (1 - soft(e, 20.8, 22)); v1.set(s.x, 0, s.z); const D = L.distanceTo(v1), R = D * 0.075; beam.lookAt(v1); beam.scale.set(R, R, D); beam.material.opacity = 0.17 * k; ring.position.set(s.x, 0.1, s.z); ring.scale.set(R, 1, R); ring.material.opacity = 0.8 * k; const o = S.spot; o.angle = Math.atan(0.078); o.penumbra = 0.25; o.decay = 0; o.distance = 0; o.color.set(0xffeec0); o.position.copy(L); o.target.position.copy(v1); o.intensity = 16 * k; if (ev.cross(1)) S.sound('faro'); }, end() { kill(beam); kill(ring); } };
  },

  tren: (S, ev, d) => {
    const g = new T.Group(), dir = ev.n % 2 ? -1 : 1, h = d.high, w = d.wide, dark = std(0x23282c, { metalness: 0.3, roughness: 0.5 }), red = std(0xb5382a), brass = std(0xd9a441, { metalness: 0.6, roughness: 0.35 }), cars = Math.max(1, Math.round((d.len - 9) / 8.5)), L = (d.len - 9) / cars; // la locomotora mira hacia +X
    const boiler = cyl(g, 0.95, 0.95, 5.4, -3.2, 1.75, 0, dark, 22); boiler.rotation.z = Math.PI / 2; for (const x of [-1.4, -3.2, -5]) { const r = cyl(g, 0.98, 0.98, 0.12, x, 1.75, 0, brass, 22); r.rotation.z = Math.PI / 2; } cyl(g, 0.97, 0.97, 0.1, -0.48, 1.75, 0, red, 22).rotation.z = Math.PI / 2; cyl(g, 0.4, 0.24, 1.1, -1.3, 3.1, 0, dark); cyl(g, 0.3, 0.36, 0.5, -3.3, 2.85, 0, brass); box(g, 8.2, 0.34, w - 0.3, -4.4, 0.72, 0, red); box(g, 2.6, 2.1, w, -7.2, 2, 0, red); box(g, 3, 0.16, w + 0.3, -7.2, h - 0.08, 0, dark); for (const s of [-1, 1]) box(g, 1.2, 0.8, 0.05, -7.2, 2.3, s * (w / 2 + 0.01), 0xffd58a); for (let i = 0; i < 5; i++) box(g, 0.16, 0.7, w - 0.3 - i * 0.24, -0.4 + i * 0.12, 0.42, 0, red);
    const lamp = cyl(g, 0.24, 0.24, 0.3, -0.4, 2.85, 0, basic(0xfff2c4, { toneMapped: false })); lamp.rotation.z = Math.PI / 2; const halo = new T.Sprite(new T.SpriteMaterial({ map: S.dot, color: 0xffe9b0, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); halo.position.set(0.1, 2.85, 0); halo.scale.setScalar(4.5); g.add(halo);
    const wheels = []; const wheel = (x, r) => { for (const s of [-1, 1]) { const o = cyl(g, r, r, 0.14, x, r + 0.1, s * (w / 2 - 0.25), dark, 14); o.rotation.x = Math.PI / 2; wheels.push([o, r]); } }; for (const x of [-1.6, -3.2, -4.8, -7.2]) wheel(x, 0.55);
    for (let i = 0; i < cars; i++) { const x = -9.3 - L * (i + 0.5); box(g, L - 0.6, h - 1.2, w, x, h / 2 + 0.55, 0, [0x3f6f6a, 0xb5482e, 0x7a6a4c][i % 3]); box(g, L - 0.5, 0.2, w + 0.1, x, h - 0.1, 0, dark); box(g, L, 0.24, 0.5, x, 0.75, 0, dark); for (let q = 0; q < 6; q++) for (const s of [-1, 1]) box(g, 0.1, h - 1.3, 0.05, x - L / 2 + 0.8 + q * (L - 1.6) / 5, h / 2 + 0.55, s * (w / 2 + 0.02), dark); for (const k of [-0.32, 0.32]) wheel(x + k * L, 0.4); }
    if (dir < 0) g.rotation.y = Math.PI; g.position.set(0, 0, d.z); S.scene.add(g); const z = S.zone({ x0: -32, x1: 32, z0: d.z - w / 2 - 0.5, z1: d.z + w / 2 + 0.5 }, 0xff5a30);
    return { tick(e, dt, c) {
      const f = -34 + (e - 5) * KINDS.tren.speed; g.position.x = f * dir; g.visible = f - d.len < 90; z.visible = e < 5.6; z.beat(5 - e, 5); for (const [o, r] of wheels) o.rotation.y -= KINDS.tren.speed / r * dt;
      if (ev.cross(0.4) || ev.cross(1.4) || ev.cross(2.4)) S.sound('campana', v0.set(0, 2, d.z)); if (ev.cross(2.6) || ev.cross(4.4)) S.sound('bocina');
      if (e > 3.5 && e < 9.5) { v1.set(clamp(c.cam.position.x, Math.min(f * dir, (f - d.len) * dir), Math.max(f * dir, (f - d.len) * dir)), 1, d.z); S.shake(v1, 0.12); if ((this.s = (this.s || 0) - dt) < 0) { this.s = 0.13; S.sound('ruedas', v1.clone()); } for (let i = 0; i < 2; i++) S.fx.bit((f - 1.3) * dir, 3.8, d.z, rr(-1, 1), rr(2, 5), rr(-1, 1), rr(0.25, 0.6), rr(0.8, 1.7), i ? 0x6a605a : 0xd8cfc4, -1, 1.2); }
    }, end() { kill(g); kill(z); } };
  },

  hielo: (S, ev, d) => {
    const l = holes(d, ev, S.world), r = dice(ev.n), all = new T.Group(), ice = std(0xcdeefa, { roughness: 0.25, flatShading: true }), z = l.map(([x, Z, R]) => S.zone({ x, z: Z, r: R, y0: 0 }, 0x35c8ff)); S.scene.add(all);
    const cr = tex(256, (g, s) => { g.translate(s / 2, s / 2); g.strokeStyle = '#0e3a52'; g.lineCap = 'round'; for (let i = 0; i < 11; i++) { let a = i * 0.571 + r() * 0.3, x = 0, y = 0; g.beginPath(); g.moveTo(0, 0); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 21; y += Math.sin(a) * 21; g.lineTo(x, y); g.lineWidth = 5 - k * 0.6; if (k === 2 || k === 4) { const b = a + 1; g.moveTo(x, y); g.lineTo(x + Math.cos(b) * 26, y + Math.sin(b) * 26); g.moveTo(x, y); } } g.stroke(); } });
    const H = l.map(([x, Z, R]) => { const g = new T.Group(); g.position.set(x, 0, Z); all.add(g); const crack = new T.Mesh(new T.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: cr, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 })); crack.position.y = 0.06;
      const pool = new T.Mesh(new T.CircleGeometry(R, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x06283a, roughness: 0.08, metalness: 0.3, polygonOffset: true, polygonOffsetFactor: -4 })); pool.position.y = 0.05; pool.receiveShadow = true;
      const rim = new T.Group(); for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + r() * 0.3, o = box(rim, 0.5 + r() * 0.7, 0.14 + r() * 0.16, 0.35 + r() * 0.4, Math.cos(a) * R, 0.1, Math.sin(a) * R, ice); o.rotation.set((r() - 0.5) * 0.7, -a, 0.35 + r() * 0.4); } const floes = []; for (let i = 0; i < 6; i++) { const a = r() * 6.283, q = r() * R * 0.7, o = cyl(g, 0.3 + r() * 0.45, 0.35 + r() * 0.4, 0.16, Math.cos(a) * q, 0.1, Math.sin(a) * q, ice, 6); floes.push([o, r() * 6]); } g.add(crack, pool, rim); return { crack, pool, rim, floes, x, Z, R }; });
    return { tick(e, dt, c) { const open = e >= 4.5 && e < 26, k = open ? 1 - soft(e, 24.5, 26) * 0.9 : 0; H.forEach((h, i) => { h.crack.visible = e < 4.5; h.crack.scale.setScalar(0.25 + 0.75 * soft(e, 0.2, 4)); h.pool.visible = h.rim.visible = open; h.pool.scale.setScalar(Math.max(0.01, k * soft(e, 4.4, 4.8))); for (const [o, p] of h.floes) { o.visible = open; o.position.y = 0.1 + Math.sin(e * 1.7 + p) * 0.05; o.rotation.set(Math.sin(e * 1.3 + p) * 0.12, p, Math.cos(e * 1.1 + p) * 0.12); } z[i].visible = e < 26; z[i].beat(open ? 5 : 4.5 - e, 4.5); if (ev.cross(4.5)) { v0.set(h.x, 0.2, h.Z); for (let q = 0; q < 34; q++) { const a = rr(0, 6.28), b = rr(0, h.R); S.fx.bit(h.x + Math.cos(a) * b, 0.2, h.Z + Math.sin(a) * b, Math.cos(a) * rr(0.5, 3), rr(3, 9), Math.sin(a) * rr(0.5, 3), rr(0.06, 0.22), rr(0.6, 1.3), q % 3 ? 0xe9f8ff : 0x8fd0e8); } S.sound('hielo', v0.clone()); S.shake(v0, 0.5); } });
      if (ev.cross(0.3) || ev.cross(1.8) || ev.cross(3.2)) S.sound('grieta', v0.set(H[0].x, 0, H[0].Z).clone()); if (open && c.alive && c.me.y < 0.3 && H.some(h => Math.hypot(h.x - c.me.x, h.Z - c.me.z) < h.R) && Math.random() < dt * 30) S.fx.hit(v0.set(c.me.x + rr(-0.5, 0.5), 0.15, c.me.z + rr(-0.5, 0.5)), 0xbfe4ea, 2); }, end() { cr.dispose(); kill(all); z.forEach(kill); } };
  },

  andanada: (S, ev, d) => {
    const l = volley(d, ev, S.world), z = l.map(s => S.zone({ x: s.x, z: s.z, r: 3.4, y0: s.y })), ball = new T.Mesh(new T.SphereGeometry(0.24, 12, 8), basic(0x1b1714)); const balls = l.map(() => { const b = ball.clone(); b.visible = false; S.scene.add(b); return b; });
    return { tick(e) { l.forEach((s, i) => { z[i].visible = e < s.t; z[i].beat(s.t - e, s.t); const a = V(...s.from), t0 = s.t - 1, k = clamp((e - t0) / 1, 0, 1), b = balls[i]; b.visible = k > 0 && k < 1; b.position.set(a.x + (s.x - a.x) * k, a.y + (s.y - a.y) * k + Math.sin(k * Math.PI) * 11, a.z + (s.z - a.z) * k); if (b.visible) S.fx.bit(b.position.x, b.position.y, b.position.z, 0, 0.3, 0, 0.14, 0.7, 0xb9aea4, -0.3, 1); if (ev.cross(t0)) { S.fx.flash(a, 4, 0.12); v0.set(s.x - a.x, 2, s.z - a.z).normalize(); S.fx.puff(a, v0, 18, 0.3); S.sound('canon', a); } if (ev.cross(s.t)) S.boom(V(s.x, s.y + 0.4, s.z)); }); }, end() { z.forEach(kill); balls.forEach(b => S.scene.remove(b)); ball.geometry.dispose(); ball.material.dispose(); } };
  },
};
