// arrancar(def): convierte la definición de un prototipo en un juego completo. La API está en README.md.
import { sesionLocal, crearSala, entrarCodigo, partidaPublica, relevar, codigoNuevo, codigoValido } from './net.js';
import { nombreLimpio } from './sala.js';
import { Efectos } from './efectos.js';
import { Entrada } from './entrada.js';
import * as snd from './sonido.js';

const NOMBRES = ['Pepinillo', 'Tornillo', 'Croqueta', 'Bigotes', 'Zapatilla', 'Garbanzo', 'Turrón', 'Calcetín', 'Pimentón', 'Botijo'];
const CARAS = { gana: ['ヽ(♡‿♡)ノ', '٩(◕‿◕)۶', '(ﾉ◕ヮ◕)ﾉ', '\\(★ω★)/', '(๑˃ᴗ˂)ﻭ'], pierde: ['(╥﹏╥)', '(｡•́︿•̀｡)', '(×_×)', '(ノ_<。)', '¯\\_(ツ)_/¯'], empate: ['(・_・ヾ', '(¬_¬)', '┐(´～`)┌'], mira: ['(⌐■_■)', '(^_^)/'] };
const TECLAS = { Space: 'Espacio', ShiftLeft: 'Mayús', Enter: 'Intro', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }, tecla = c => TECLAS[c] || c.replace(/^Key|^Digit/, '');
const ERRORES = { 'sin-red': 'No hay conexión para jugar en línea.', nadie: 'Nadie tiene abierta esa sala.', llena: 'Esa partida está llena.', timeout: 'La otra persona no responde. Su red puede estar bloqueando la conexión.', version: 'Esa sala usa otra versión del juego. Recarguen las dos páginas.' };
const el = (t, p = {}, ...h) => { const n = document.createElement(t); for (const k in p) if (k === 'al') n.addEventListener('click', p.al); else if (k in n && k !== 'list') n[k] = p[k]; else n.setAttribute(k, p[k]); n.append(...h.filter(x => x !== null && x !== undefined && x !== false)); return n; };
const elige = l => l[Math.floor(Math.random() * l.length)], lerp = (a, b, f) => a + (b - a) * f;

export function arrancar(def) {
  const guardado = (() => { try { return JSON.parse(localStorage.getItem('laboratorio:ajustes')) || {}; } catch { return {}; } })();
  const aj = { nombre: nombreLimpio(guardado.nombre || elige(NOMBRES)), vol: Number.isFinite(guardado.vol) ? guardado.vol : 0.7 }, guarda = () => { try { localStorage.setItem('laboratorio:ajustes', JSON.stringify(aj)); } catch { /* sin almacenamiento */ } };
  const C = def.colores, raiz = document.documentElement.style, letra = `'${def.letra || 'Schibsted'}', 'Schibsted', sans-serif`, quien = () => ({ nombre: aj.nombre }); snd.volumen(aj.vol);
  for (const [k, v] of Object.entries({ fondo: C.fondo, panel: C.panel, tinta: C.tinta, acento: C.acento, sobre: C.sobre || C.panel, letra, cifras: def.cifras ? `'${def.cifras}', ${letra}` : letra })) raiz.setProperty('--' + k, v);
  document.title = def.titulo; document.body.dataset.borde = def.borde || 'recto';
  document.head.append(el('link', { rel: 'icon', href: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${C.fondo}"/><circle cx="16" cy="16" r="9" fill="${C.acento}" stroke="${C.tinta}" stroke-width="3"/></svg>`) }), el('meta', { name: 'theme-color', content: C.fondo }));

  // ---------------------------------------------------------------- estado
  let ses = null, modo = 'menu', pausa = false, v = null, ultV = null, rondaAnt = -1, cuentaAnt = 0, ocupado = 0, visto = '', entro = 0, tras = null;
  const fx = new Efectos(), W = def.mundo.w, H = def.mundo.h, cam = { x: W / 2, y: H / 2, e: 0, zx: 0, zy: 0 }, calma = matchMedia('(prefers-reduced-motion: reduce)');
  const lab = window.lab = { def, errores: [], get ses() { return ses; }, get modo() { return modo; }, get v() { return ultV; }, get pantalla() { return document.body.dataset.pantalla; }, fx };

  // ---------------------------------------------------------------- interfaz
  const lienzo = el('canvas', { className: 'k-lienzo' }), ctx = lienzo.getContext('2d'), mandos = el('div', { className: 'k-mandos' });
  const caja = (id, ...h) => el('section', { className: 'k-panel k-' + id, id: 'p-' + id, hidden: true }, el('div', { className: 'k-dentro' }, ...h));
  const boton = (texto, al, clase = '', id = '') => el('button', { type: 'button', className: 'k-b ' + clase, id, textContent: texto, al: () => { snd.despertar(); snd.sonar('clic', { ui: true }); al(); } });
  const ayuda = () => {
    const t = def.controles.texto || {}, f = el('ul', { className: 'k-ayuda' }), li = (cl, txt, ...teclas) => f.append(el('li', { className: cl }, ...teclas.map(x => el('kbd', { textContent: x })), el('span', { textContent: txt })));
    if (def.controles.palanca) { li('en-teclado', t.palanca || 'Moverte', 'WASD'); li('en-tactil', t.palanca || 'Moverte', def.controles.puntero ? 'Arrastra a la izquierda' : 'Arrastra el dedo'); }
    if (def.controles.puntero) { li('en-teclado', t.puntero || 'Apuntar', 'Ratón'); li('en-tactil', t.puntero || 'Apuntar', 'Toca'); }
    for (const b of def.controles.botones || []) { li('en-teclado', b.ayuda || b.texto, ...(b.teclas || []).slice(0, 1).map(tecla), ...(b.raton === 0 ? ['Clic'] : [])); li('en-tactil', b.ayuda || 'Botón', b.texto); } return f;
  };
  const nombre = el('input', { maxLength: 14, value: aj.nombre, autocomplete: 'off', spellcheck: false, 'aria-label': 'Tu nombre', id: 'nombre' }); nombre.addEventListener('change', () => { aj.nombre = nombreLimpio(nombre.value); nombre.value = aj.nombre; guarda(); });
  const codigo = el('input', { maxLength: 5, placeholder: 'ABCDE', autocomplete: 'off', spellcheck: false, 'aria-label': 'Código de la sala', id: 'codigo' }), errCod = el('p', { className: 'k-error', role: 'alert' });
  const formCod = el('form', { className: 'k-cod', hidden: true }, codigo, el('button', { className: 'k-b', type: 'submit', textContent: 'Entrar' })); formCod.addEventListener('submit', e => { e.preventDefault(); snd.despertar(); const c = codigo.value.trim().toUpperCase(); if (!codigoValido(c)) { errCod.textContent = 'El código tiene 5 letras o números.'; return; } porCodigo(c); }); codigo.addEventListener('input', () => { errCod.textContent = ''; });
  const personas = def.min === def.max ? `${def.max} personas` : `${def.min} a ${def.max} personas`;
  const pMenu = caja('menu', el('a', { href: '../', className: 'k-volver', textContent: '← Todos los juegos' }), el('h1', { textContent: def.titulo }), el('p', { className: 'k-frase', textContent: def.frase }),
    boton('Jugar', () => publica(), 'fuerte', 'bJugar'), el('div', { className: 'k-fila' }, boton('Crear sala', () => privada(), '', 'bCrear'), boton('Tengo código', () => { formCod.hidden = !formCod.hidden; if (!formCod.hidden) codigo.focus(); }, '', 'bCodigo'), boton('Solo bots', () => solo(), '', 'bSolo')), formCod, errCod,
    el('label', { className: 'k-nombre' }, el('span', { textContent: 'Tu nombre' }), nombre), ayuda(), el('p', { className: 'k-nota', textContent: `${personas}. Los bots cubren los huecos.` }));
  const salaCod = el('output', { className: 'k-codigo', id: 'salaCodigo' }), salaGente = el('ul', { className: 'k-gente' }), salaInfo = el('p', { className: 'k-nota' }), nPlazas = el('output'), copiar = boton('Copiar enlace', async () => { try { await navigator.clipboard.writeText(enlace()); copiar.textContent = 'Copiado'; } catch { copiar.textContent = enlace(); } setTimeout(() => { copiar.textContent = 'Copiar enlace'; }, 2500); }, '', 'bCopiar');
  const menosMas = el('div', { className: 'k-plazas' }, el('span', { textContent: 'Jugadores, con bots' }), boton('−', () => plazas(-1), 'chico'), nPlazas, boton('+', () => plazas(1), 'chico')), bEmpezar = boton('Empezar', () => { if (ses?.sala) ses.sala.empezar(); }, 'fuerte', 'bEmpezar');
  const pSala = caja('sala', el('h2', { textContent: 'Sala' }), el('p', { textContent: 'Pasa este código o el enlace a quien quieras invitar.' }), salaCod, copiar, salaGente, menosMas, salaInfo, bEmpezar, boton('Salir', () => menu(), 'plano'));
  const finCara = el('p', { className: 'k-cara' }), finTit = el('h2'), finFrase = el('p', { className: 'k-frase' }), finTabla = el('ol', { className: 'k-tabla' }), finInfo = el('p', { className: 'k-nota' }), bOtra = boton('Otra', () => { ses?.listo(); visto = ''; }, 'fuerte', 'bOtra');
  const pFin = caja('fin', finCara, finTit, finFrase, finTabla, bOtra, finInfo, boton('Salir', () => menu(), 'plano', 'bSalirFin'));
  const vol = el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: aj.vol, id: 'vol' }); vol.addEventListener('input', () => { aj.vol = +vol.value; snd.volumen(aj.vol); guarda(); snd.sonar('clic', { ui: true }); });
  const pausaInfo = el('p', { className: 'k-nota' }), pPausa = caja('pausa', el('h2', { textContent: 'Pausa' }), pausaInfo, boton('Seguir', () => pausar(false), 'fuerte', 'bSeguir'), el('label', { className: 'k-vol' }, el('span', { textContent: 'Volumen' }), vol), ayuda(), boton('Salir al menú', () => menu(), 'plano', 'bSalir'));
  const pEspera = caja('espera', el('h2', { textContent: 'Buscando partida' }), el('p', { className: 'k-nota', textContent: 'Si no hay nadie, empiezas con bots y la gente se suma.' }), boton('Cancelar', () => menu(), 'plano'));
  const paneles = { menu: pMenu, sala: pSala, fin: pFin, pausa: pPausa, espera: pEspera }, chips = el('ul', { className: 'k-chips' }), relojEl = el('output', { className: 'k-reloj' }), bPausa = el('button', { type: 'button', className: 'k-pausa', id: 'bPausa', 'aria-label': 'Pausa', al: () => pausar(true) }, el('i'), el('i'));
  const barra = el('header', { className: 'k-barra' }, chips, relojEl, bPausa), cuenta = el('div', { className: 'k-cuenta', hidden: true }), cuentaN = el('b'), aviso = el('p', { className: 'k-aviso', role: 'status', hidden: true }); cuenta.append(cuentaN, el('p', { textContent: def.frase }), ayuda());
  document.body.append(lienzo, mandos, barra, cuenta, ...Object.values(paneles), aviso);
  const entrada = new Entrada(lienzo, mandos, def, () => modo === 'juego' && !pausa);
  let tAviso; const avisar = t => { aviso.textContent = t; aviso.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { aviso.hidden = true; }, 3800); };
  const enlace = () => `${location.origin}${location.pathname}${location.search}#${ses?.codigo || ''}`;
  function pantalla(p) {
    if (document.body.dataset.pantalla === p) return; document.body.dataset.pantalla = p; for (const k in paneles) paneles[k].hidden = k !== p; medir();
    if (p !== 'nada' && p !== 'menu') paneles[p]?.querySelector('.fuerte')?.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- sesiones
  function poner(s, m) { if (ses && ses !== s) ses.cerrar(); ses = s; modo = m; pausa = false; visto = ''; rondaAnt = -1; fx.limpiar(); entrada.soltar(); snd.callar(m === 'menu'); entro = performance.now(); if (s) s.alCerrar = () => relevo(s); }
  // Partida de bots ya empezada: es el fondo vivo del menú y de la sala de espera
  function demo() { const s = sesionLocal(def, null, { auto: 'demo' }); s.sala.empezar(0); for (let i = 0; i < 60 * (def.demo ?? 5) && s.sala.fase !== 'fin'; i++) s.sala.paso(1 / 60); s.vista(); return s; }
  function menu() {
    ocupado++; poner(demo(), 'menu');
    if (location.hash) history.replaceState(null, '', location.pathname + location.search); pantalla('menu');
  }
  function solo(plz) { ocupado++; const s = sesionLocal(def, quien(), { plazas: plz }); poner(s, 'juego'); s.sala.empezar(); }
  async function conectar(f, mal) {
    const n = ++ocupado; pantalla('espera'); modo = 'espera'; try { const s = await f(); if (n !== ocupado) return s.cerrar(); poner(s, 'juego'); if (s.codigo) history.replaceState(null, '', '#' + s.codigo); if (s.sala && s.publica && s.sala.fase === 'sala') s.sala.empezar(); } catch (e) { if (n === ocupado) mal(ERRORES[e.message] || ERRORES['sin-red'], e); }
  }
  const publica = () => conectar(() => partidaPublica(def, quien()), t => { solo(); avisar(t + ' Juegas con bots.'); });
  const privada = () => conectar(() => crearSala(def, codigoNuevo(), quien()), t => { menu(); errCod.textContent = t; });
  const porCodigo = c => conectar(() => entrarCodigo(def, c, quien()), t => { menu(); formCod.hidden = false; codigo.value = c; errCod.textContent = t; });
  // Se fue el anfitrión: alguien hereda la sala con la última foto de la partida
  async function relevo(vieja) {
    const n = ++ocupado, foto = vieja.foto(); vieja.vista = () => ({ ...(ultV || {}), eventos: [] }); vieja.enviar = () => {}; vieja.listo = () => {}; avisar('Se fue quien llevaba la partida. Buscando relevo…');
    try { const s = await relevar(def, vieja, quien(), foto); if (n !== ocupado) return s.cerrar(); const p = pausa; ses = null; poner(s, 'juego'); pausa = p; avisar(s.anfitrion ? 'Ahora llevas tú la partida.' : 'La partida sigue.'); }
    catch { if (n !== ocupado) return; ses = null; poner(sesionLocal(def, quien(), { foto, antes: vieja.yo }), 'juego'); if (ses.sala.fase === 'sala') ses.sala.empezar(); avisar('Se perdió la conexión. Sigues con bots.'); }
  }
  function plazas(d) { if (ses?.sala) { ses.sala.ponerPlazas(Math.max(ses.sala.humanos().length, ses.sala.plazas + d)); visto = ''; } }
  function pausar(si) { if (modo !== 'juego') return; pausa = si; entrada.soltar(); if (ses?.sala && !ses.enLinea) ses.pausa = si; pausaInfo.textContent = ses?.enLinea ? 'La partida sigue mientras lees esto.' : ''; pausaInfo.hidden = !ses?.enLinea; }
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.key !== 'Escape') return; if (e.key === 'Escape') pausar(!pausa); else if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey) { aj.vol = aj.vol ? 0 : 0.7; vol.value = aj.vol; snd.volumen(aj.vol); guarda(); avisar(aj.vol ? 'Sonido activado' : 'Sonido apagado'); } });
  addEventListener('pointerdown', snd.despertar); addEventListener('keydown', snd.despertar);
  addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (codigoValido(c) && ses?.codigo !== c) porCodigo(c); });

  // ---------------------------------------------------------------- lo que cambia en pantalla
  const color = id => { const j = v?.lista.find(q => q.id === id); return C.jugadores[(j?.color ?? 0) % C.jugadores.length]; }, nom = id => v?.lista.find(q => q.id === id)?.nombre || '';
  const punto = id => { const i = el('i', { className: 'k-punto' }); i.style.background = color(id); return i; };
  function refrescar() {
    const p = modo === 'menu' ? 'menu' : modo === 'espera' ? 'espera' : pausa ? 'pausa' : v.fase === 'sala' ? 'sala' : v.fase === 'fin' ? 'fin' : 'nada'; pantalla(p); barra.hidden = modo !== 'juego' || v.fase === 'sala' || v.fase === 'fin';
    const n = v.fase === 'cuenta' && modo === 'juego' ? Math.max(1, Math.ceil(v.resta)) : 0; cuenta.hidden = !n || pausa; if (n !== cuentaAnt) { cuentaAnt = n; if (n && n <= 3) { cuentaN.textContent = n; cuentaN.style.animation = 'none'; void cuentaN.offsetWidth; cuentaN.style.animation = ''; snd.sonar('cuenta', { tono: 1 + (3 - n) * 0.12 }); } }
    const e = v.e, m = v.lista.map(j => ({ id: j.id, nombre: j.nombre, bot: j.bot, listo: j.listo, gana: j.gana, ...(e && v.fase !== 'sala' ? def.marcador?.(e, j.id) : null) })), rel = e?.reloj !== undefined ? Math.ceil(e.reloj - 0.01) : null;
    const firma = JSON.stringify([p, m, rel, v.fase, ses?.codigo, ses?.anfitrion, ses?.sala?.plazas, v.fin && v.ronda, p === 'fin' ? Math.ceil(v.resta) : 0]); if (firma === visto) return; const nuevaFin = p === 'fin' && !visto.startsWith('["fin"'); visto = firma;
    chips.replaceChildren(...m.map(j => el('li', { className: (j.fuera ? 'fuera ' : '') + (j.id === ses?.yo ? 'yo' : '') }, punto(j.id), el('span', { textContent: j.id === ses?.yo ? 'Tú' : j.nombre }), j.puntos !== undefined ? el('b', { textContent: j.puntos }) : null)));
    relojEl.hidden = rel === null; if (rel !== null) { const t = `${Math.floor(rel / 60)}:${String(rel % 60).padStart(2, '0')}`; if (relojEl.textContent !== t) { relojEl.textContent = t; relojEl.classList.toggle('poco', rel <= 10); if (rel <= 5 && rel > 0 && v.fase === 'juego') snd.sonar('tic', { tono: 1.3 }); } }
    if (p === 'sala') {
      salaCod.textContent = ses.codigo || ''; copiar.hidden = salaCod.hidden = !ses.codigo; salaGente.replaceChildren(...m.map(j => el('li', { className: j.bot ? 'bot' : '' }, punto(j.id), el('span', { textContent: j.nombre }), el('small', { textContent: j.id === ses.yo ? 'tú' : j.bot ? 'bot' : '' }))));
      menosMas.hidden = bEmpezar.hidden = !ses.anfitrion; nPlazas.textContent = ses.sala?.plazas ?? ''; salaInfo.textContent = ses.anfitrion ? '' : 'Empieza cuando lo decida quien abrió la sala.'; salaInfo.hidden = ses.anfitrion;
    }
    if (p === 'fin' && v.fin) {
      const f = v.fin, yo = ses.yo, g = f.ganadores, bien = f.exito ?? g.includes(yo), coop = f.exito !== null;
      if (nuevaFin) { finCara.textContent = elige(CARAS[bien ? 'gana' : !g.length && !coop ? 'empate' : 'pierde']); snd.sonar(bien ? 'victoria' : 'derrota'); }
      finTit.textContent = coop ? (bien ? '¡Conseguido!' : 'No pudo ser') : !g.length ? 'Empate' : g.includes(yo) ? (g.length > 1 ? '¡Ganan juntos!' : '¡Ganas!') : g.length > 1 ? 'Ganan ' + g.map(nom).join(' y ') : `Gana ${nom(g[0])}`; finFrase.textContent = f.frase; finFrase.hidden = !f.frase;
      finTabla.replaceChildren(...[...m].sort((a, b) => g.includes(b.id) - g.includes(a.id) || (f.puntos[b.id] || 0) - (f.puntos[a.id] || 0)).map(j => el('li', { className: j.id === yo ? 'yo' : '' }, punto(j.id), el('span', { textContent: j.nombre }), j.gana ? el('small', { textContent: j.gana === 1 ? '1 victoria' : j.gana + ' victorias' }) : null, el('b', { textContent: def.puntosTexto ? def.puntosTexto(f.puntos[j.id] || 0) : Math.round(f.puntos[j.id] || 0) }))));
      const h = v.lista.filter(j => !j.bot), ya = h.filter(j => j.listo).length, yoListo = h.find(j => j.id === yo)?.listo; bOtra.disabled = !!yoListo; finInfo.textContent = h.length > 1 || ses.publica ? `${ya} de ${h.length} quieren otra.${ses.publica || ya ? ` Empieza sola en ${Math.max(0, Math.ceil(v.resta))} s.` : ''}` : ''; finInfo.hidden = !finInfo.textContent;
    }
  }

  // ---------------------------------------------------------------- cámara y dibujo
  let zona = { x: 0, y: 0, w: 1, h: 1 }, dpr = 1, iw = 1, ih = 1;
  function medir() {
    dpr = Math.min(devicePixelRatio || 1, 2); iw = innerWidth; ih = innerHeight; const w = Math.round(iw * dpr), h = Math.round(ih * dpr); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    const p = document.body.dataset.pantalla, ap = iw > ih * 1.05, lado = ['menu', 'sala', 'fin'].includes(p), pn = lado && paneles[p].getBoundingClientRect(), tactil = document.body.dataset.uso === 'tactil';
    zona = !lado ? { x: 0, y: 50, w: iw, h: ih - 50 - (ap || !tactil ? 0 : Math.min(190, ih * 0.24)) } : ap ? { x: pn.width, y: 0, w: iw - pn.width, h: ih } : { x: 0, y: p === 'fin' ? 44 : 0, w: iw, h: Math.max(120, ih - pn.height - (p === 'fin' ? 44 : 0)) };
  }
  addEventListener('resize', medir); new ResizeObserver(medir).observe(pFin); const capas = {};
  const visible = e => ({ x0: cam.x - cam.zx / (e || 1), y0: cam.y - cam.zy / (e || 1), x1: cam.x + (iw - cam.zx) / (e || 1), y1: cam.y + (ih - cam.zy) / (e || 1) }); // trozo de mundo a la vista
  const aMundo = (x, y) => [(x - cam.zx) / cam.e + cam.x, (y - cam.zy) / cam.e + cam.y];
  const kit = lab.kit = {
    fx, color, nombre: nom, letra, estallido: o => fx.estallido(o), anillo: o => fx.anillo(o), rotulo: o => fx.rotulo(o), sacudir: n => fx.sacudir(calma.matches ? n * 0.2 : n), acercar: n => fx.acercar(calma.matches ? 0 : n),
    // x: posición en el mundo, para que suene a izquierda o derecha
    sonar: (n, o = {}) => snd.sonar(n, { ...o, pan: o.pan ?? (o.x !== undefined ? (o.x - cam.x) * cam.e / (iw / 2) * 0.7 : 0) }),
    // Lienzo aparte en unidades del mundo para fondos caros: solo se repinta si cambia la clave o la escala
    capa(id, w, h, pinta, clave = '') {
      const q = Math.min(2, Math.max(0.25, Math.ceil(cam.e * dpr * 4) / 4)), k = `${clave}|${q}`, o = (capas[id] ??= { l: document.createElement('canvas'), k: null }); if (o.k !== k) { o.k = k; o.l.width = Math.min(4096, Math.ceil(w * q)); o.l.height = Math.min(4096, Math.ceil(h * q)); const c = o.l.getContext('2d'); c.setTransform(o.l.width / w, 0, 0, o.l.height / h, 0, 0); pinta(c); } return o.l;
    },
    etiqueta(c, x, y, id, { tam = 24, color: col = C.tinta, borde = C.panel } = {}) { const t = id === v.yo ? 'Tú' : nom(id), s = Math.max(tam, 11 / cam.e); c.font = `800 ${s}px Schibsted, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = s * 0.28; c.strokeStyle = borde; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); },
  };
  function falla(e) { if (lab.errores.length < 20) { lab.errores.push(String(e?.stack || e)); console.error(e); } }
  let ult = performance.now() / 1000;
  function cuadro() {
    requestAnimationFrame(cuadro); const t = performance.now() / 1000, dt = Math.min(0.05, t - ult); ult = t; if (!ses) return;
    try {
      if (modo === 'juego') { const ent = entrada.leer(aMundo); if (pausa) for (const k in ent) ent[k] = k === 'x' || k === 'y' ? 0 : k === 'px' || k === 'py' ? null : false; else def.leer?.(ent, ultV, kit); if (ses) ses.enviar(ent, t, dt); }
      ses.avanzar(t); const n = ses.vista(t, dt); if (!n.e && !n.lista.length) return; n.yo = ses.yo; n.t = t; n.dt = dt; n.demo = modo === 'menu'; n.uso = entrada.uso; n.vertical = ih > iw; n.esc = cam.e; n.visible = visible(cam.e); v = ultV = n;
      const espera = modo === 'juego' && v.fase === 'sala'; refrescar();
      if (espera) { if (!tras) { tras = demo(); snd.callar(true); fx.limpiar(); } tras.avanzar(t); v = Object.assign(tras.vista(), { yo: null, t, dt, demo: true, uso: entrada.uso, vertical: ih > iw, esc: cam.e, visible: visible(cam.e) }); }
      else if (tras) { tras.cerrar(); tras = null; snd.callar(modo === 'menu'); rondaAnt = -1; fx.limpiar(); }
      if (v.ronda !== rondaAnt) { if (rondaAnt !== -1) fx.limpiar(); rondaAnt = v.ronda; def.alEmpezar?.(v, kit); }
      for (const ev of v.eventos) { if (ev.t === '_ya') snd.sonar('ya'); else if (ev.t === '_fin') snd.sonar('silbato'); else if (ev.t === '_entra') { if (modo === 'juego' && t * 1000 - entro > 1500) avisar(`${nombreLimpio(ev.d.nombre)} se suma a la partida`); } else def.alEvento?.(ev, v, kit); }
      fx.avanzar(dt); pintar(t, dt);
    } catch (e) { falla(e); }
  }
  function pintar(t, dt) {
    if (lienzo.width !== Math.round(innerWidth * Math.min(devicePixelRatio || 1, 2))) medir();
    const q = (v.e && def.camara?.(v, kit)) || { x: W / 2, y: H / 2, ancho: W, alto: H }, m = def.margen ?? 1.03, meta = Math.min(zona.w / ((q.ancho ?? 0) * m || 1e-6), zona.h / ((q.alto ?? 0) * m || 1e-6)), zx = zona.x + zona.w / 2, zy = zona.y + zona.h / 2;
    const f = cam.e ? 1 - Math.exp(-dt * 7) : 1; cam.e = lerp(cam.e, meta, f); cam.x = lerp(cam.x, q.x, f); cam.y = lerp(cam.y, q.y, f); cam.zx = lerp(cam.zx, zx, f); cam.zy = lerp(cam.zy, zy, f);
    const s = fx.temblor ** 2 * 26, e = cam.e * (1 + fx.pulso), sx = Math.sin(t * 91) * s, sy = Math.cos(t * 77) * s; v.esc = e; v.visible = visible(e);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = C.fondo; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.setTransform(dpr * e, 0, 0, dpr * e, dpr * (cam.zx + sx - cam.x * e), dpr * (cam.zy + sy - cam.y * e)); ctx.save(); if (v.e && v.fase !== 'sala') { def.dibujar(ctx, v, kit); ctx.restore(); fx.pintar(ctx, letra); if (def.encima) { ctx.save(); def.encima(ctx, v, kit); ctx.restore(); } } else ctx.restore();
    if (def.hud && v.e && v.fase !== 'sala' && modo === 'juego') { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.save(); def.hud(ctx, v, kit, { w: iw, h: ih }); ctx.restore(); }
    const r = def.recarga && ses.yo && v.e ? def.recarga(v.e, ses.yo) : null; if (r) for (const k in r) entrada.bot[k]?.style.setProperty('--r', 1 - Math.max(0, Math.min(1, r[k])));
  }
  medir(); menu(); const c0 = codigoInicial; if (c0) porCodigo(c0); requestAnimationFrame(cuadro);
}
const codigoInicial = (() => { const c = (globalThis.location?.hash || '').slice(1).toUpperCase(); return codigoValido(c) ? c : ''; })();
