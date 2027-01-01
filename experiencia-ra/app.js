// WordPress en realidad aumentada, Grupo Gamers
import { crearEscena, ACENTOS } from './escenas.js';
import { ICONOS } from './iconos.js';

const $ = (id) => document.getElementById(id);
const T = window.AFRAME.THREE;
const parametros = new URLSearchParams(location.search);

const escenas = [];         // escena 3D de cada lámina, creada al verla por primera vez
// Puntos según el intento en que se acierta. Desde el segundo acierto seguido a la primera se suma un extra.
const PUNTOS = [100, 50, 20], EXTRA = 20, CLAVE = 'wordpress-ra-puntos';
const INSIGNIAS = [   // puntos mínimos, nombre, icono y mensaje
  [450, 'Experto en WordPress', 'trophy', 'Dominas las cinco láminas.'],
  [300, 'Conocedor de WordPress', 'medal', 'Vas muy bien. Repasa las que fallaste.'],
  [0, 'Explorador de WordPress', 'compass', 'Buen comienzo. Lee las partes y vuelve a intentarlo.'],
];
let juego = leerJuego();    // aciertos seguidos y respuesta de cada lámina
let laminas = [], actual = -1, parte = -1, escenaAF = null, visor = null;

/* ---------- Contenido ---------- */

// Desde WordPress se leen las entradas del sitio; publicada, usa la copia contenido.json.
async function cargarContenido() {
  const deWordPress = parametros.get('contenido') === 'wordpress';
  const r = await fetch(deWordPress ? '../?rest_route=/experiencia-ra/v1/laminas' : 'contenido.json', { cache: deWordPress ? 'no-store' : 'default' });
  if (!r.ok) throw new Error('contenido ' + r.status);
  return (await r.json()).laminas;
}

const crear = (etiqueta, atributos = {}, ...hijos) => {
  const e = Object.assign(document.createElement(etiqueta), atributos);
  e.append(...hijos);
  return e;
};

/* ---------- Panel de textos ---------- */

function mostrarLamina(n) {
  if (n === actual) return;
  actual = n; parte = -1;
  const l = laminas[n];
  document.documentElement.style.setProperty('--acento', ACENTOS[n]);
  $('titulo').textContent = `${l.numero}. ${l.titulo}`;
  $('fichas').replaceChildren(
    ...l.partes.map((p, i) => crear('button', { textContent: i + 1, ariaLabel: p.titulo, onclick: () => elegir(i) })),
    crear('button', { textContent: 'Pregunta', onclick: preguntar }),
  );
  $('acciones').hidden = !l.acciones?.length;
  $('acciones').replaceChildren('Prueba:', ...(l.acciones ?? []).map((a, k) => crear('button', { textContent: a.titulo, onclick: () => accionar(k) })));
  $('panel').hidden = false;
  escribir(l.idea, 'Toca un número en la escena o aquí para leer cada parte.');
  marcar();
}

function escribir(titulo, texto) {
  $('contenido').replaceChildren(crear('h3', { textContent: titulo }), crear('p', { textContent: texto }));
  $('panel').scrollTop = 0;
}

function marcar() {
  [...$('fichas').children].forEach((b, i) => b.setAttribute('aria-pressed', i === parte));
  [...$('acciones').children].forEach((b, k) => b.setAttribute('aria-pressed', k + 10 === parte));
  [...$('cambiar').children].forEach((b, i) => b.setAttribute('aria-pressed', i === actual));
  marcador();
}

// Preguntas resueltas y puntos, siempre a la vista en la barra.
function marcador() {
  const resueltas = acertadas().length, antes = $('puntos').textContent, ahora = `${total()} pts`;
  $('resueltas').textContent = `${resueltas}/${laminas.length}`;
  $('puntos').textContent = ahora;
  $('marcador').setAttribute('aria-label', `${resueltas} de ${laminas.length} preguntas resueltas, ${total()} puntos`);
  if (antes && antes !== ahora && !matchMedia('(prefers-reduced-motion: reduce)').matches) $('puntos').animate({ transform: ['none', 'scale(1.35)', 'none'] }, 450);
}

function elegir(i) {
  if (actual < 0) return;
  parte = i;
  const p = laminas[actual].partes[i];
  escribir(p.titulo, p.texto);
  escenas[actual]?.elegir(i);
  marcar();
}

// Botones de la escena que muestran un cambio, como "Instalar".
function accionar(k) {
  const a = laminas[actual]?.acciones?.[k];
  if (!a) return;
  parte = k + 10;
  escribir(a.titulo, a.texto);
  escenas[actual]?.accionar(k);
  marcar();
}

/* ---------- Preguntas y puntos ---------- */

// El avance se guarda solo en esta pestaña, para no perderlo al volver al inicio. No se envía a ningún lugar.
function leerJuego() {
  try { return JSON.parse(sessionStorage.getItem(CLAVE)) ?? { racha: 0, respuestas: {} }; } catch { return { racha: 0, respuestas: {} }; }
}

function guardarJuego() {
  try { sessionStorage.setItem(CLAVE, JSON.stringify(juego)); } catch { /* sin almacenamiento, el avance dura hasta recargar */ }
}

const acertadas = () => Object.values(juego.respuestas).filter((r) => r.puntos);
const total = () => acertadas().reduce((suma, r) => suma + r.puntos, 0);

function responder(n, i) {
  const r = juego.respuestas[n] ??= { fallos: [], puntos: 0, seguidas: 0 };
  if (!laminas[n].pregunta.opciones[i].correcta) {
    r.fallos.push(i);
    juego.racha = 0;
  } else {
    if (!r.fallos.length) r.seguidas = ++juego.racha;
    r.puntos = PUNTOS[Math.min(r.fallos.length, PUNTOS.length - 1)] + (r.seguidas > 1 ? EXTRA : 0);
  }
  guardarJuego();
}

function preguntar() {
  const n = actual, { texto, opciones, explicacion } = laminas[n].pregunta;
  parte = laminas[n].partes.length;
  escenas[n]?.elegir(-1);
  const salida = crear('div', { className: 'respuesta' });
  const botones = opciones.map((o, i) => crear('button', {
    textContent: o.texto,
    onclick: () => { responder(n, i); pintar(); marcar(); salida.scrollIntoView({ block: 'nearest' }); },
  }));
  function pintar() {
    const { fallos = [], puntos = 0, seguidas = 0 } = juego.respuestas[n] ?? {}, intento = fallos.length;
    botones.forEach((b, i) => {
      const bien = puntos > 0 && opciones[i].correcta, mal = fallos.includes(i);
      b.className = bien ? 'bien' : mal ? 'mal' : '';
      b.disabled = puntos > 0 || mal;
    });
    salida.hidden = !puntos && !intento;
    if (puntos) {
      const motivo = seguidas > 1 ? `${seguidas} seguidas a la primera` : ['A la primera', 'Al segundo intento', 'Al tercer intento'][Math.min(intento, 2)];
      salida.replaceChildren(
        crear('p', { className: 'puntos' }, crear('b', { textContent: `+${puntos} puntos` }), ` ${motivo}. Llevas\u00a0${total()}.`),
        crear('p', { textContent: `Correcto. ${explicacion}` }),
      );
      if (acertadas().length === laminas.length) salida.append(crear('button', { className: 'ver-resultado', textContent: 'Ver mi resultado', onclick: mostrarResultado }));
    } else if (intento) {
      salida.replaceChildren(crear('p', { textContent: `No es esa. Revisa las partes de la lámina o prueba otra opción. Si aciertas ahora, sumas ${PUNTOS[Math.min(intento, PUNTOS.length - 1)]} puntos.` }));
    }
  }
  pintar();
  $('contenido').replaceChildren(crear('h3', { textContent: texto }), crear('div', { className: 'opciones' }, ...botones), salida);
  $('panel').scrollTop = 0;
  marcar();
}

function mostrarResultado() {
  const puntos = total(), primeras = acertadas().filter((r) => !r.fallos.length).length;
  const [, insignia, icono, mensaje] = INSIGNIAS.find(([minimo]) => puntos >= minimo);
  const dibujo = crear('span', { className: 'dibujo' });
  dibujo.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[icono]}</svg>`;
  const confeti = crear('div', { className: 'confeti', ariaHidden: 'true' }, ...Array.from({ length: 36 }, (_, i) => {
    const pieza = crear('i');
    pieza.style.cssText = `left:${Math.random() * 100}%;background:${['#e08a3e', '#2f9aa0', '#ffc98f', '#4f83cc', '#c9573f'][i % 5]};animation-delay:${Math.random() * 1.2}s;animation-duration:${2.2 + Math.random() * 1.6}s`;
    return pieza;
  }));
  const cerrar = () => { $('resultado').hidden = true; };
  const seguir = crear('button', { className: 'secundario', textContent: 'Seguir viendo las láminas', onclick: cerrar });
  const repetir = crear('button', { className: 'principal', textContent: 'Empezar de nuevo', onclick: () => {
    juego = { racha: 0, respuestas: {} };
    guardarJuego(); cerrar(); preguntar();
  } });
  $('resultado').replaceChildren(confeti, crear('div', { className: 'tarjeta' },
    dibujo,
    crear('h2', { id: 'insignia', textContent: insignia }),
    crear('p', { className: 'total' }, crear('b', { textContent: puntos }), ' puntos'),
    crear('p', { textContent: `Acertaste ${primeras} de ${laminas.length} a la primera. ${mensaje}` }),
    crear('ol', { className: 'detalle' }, ...laminas.map((l, i) => {
      const numero = crear('b', { textContent: l.numero });
      numero.style.background = ACENTOS[i];
      return crear('li', {}, numero, `+${juego.respuestas[i].puntos}`);
    })),
    crear('div', { className: 'acciones' }, seguir, repetir)));
  $('resultado').hidden = false;
  $('resultado').scrollTop = 0;
  seguir.focus({ preventScroll: true });
}

/* ---------- Escena ---------- */

function escenaDe(n) {
  if (!escenas[n]) escenas[n] = crearEscena(n);
  return escenas[n];
}

function luces(donde) {
  const sol = new T.DirectionalLight('#ffffff', 2.1);
  sol.position.set(0.6, 1.2, 1.6);
  donde.add(new T.HemisphereLight('#ffffff', '#d9c8b4', 2), sol);
}

// Avisa qué parte se tocó. Un arrastre no cuenta como toque.
function escucharToques(lienzo, camara) {
  const rayo = new T.Raycaster();
  let inicio = null;
  lienzo.addEventListener('pointerdown', (e) => { inicio = [e.clientX, e.clientY]; });
  lienzo.addEventListener('pointerup', (e) => {
    if (!inicio || actual < 0 || Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 10) return;
    const c = lienzo.getBoundingClientRect(), cam = camara();
    rayo.setFromCamera(new T.Vector2(((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2), cam);
    for (const { object } of rayo.intersectObject(escenas[actual].grupo, true)) {
      let o = object;
      while (o && o.userData.parte === undefined && o.userData.accion === undefined) o = o.parent;
      if (o) { if (o.userData.accion === undefined) elegir(o.userData.parte); else accionar(o.userData.accion); return; }
    }
  });
}

AFRAME.registerComponent('movimiento', {
  tick(ms) {
    const s = escenas[actual];
    if (s?.grupo.parent) s.actualizar(ms / 1000);
    visor?.actualizar();
  },
});

function montar(atributos, contenido) {
  escenaAF = document.createElement('a-scene');
  Object.entries({
    'vr-mode-ui': 'enabled: false',
    'xr-mode-ui': 'enabled: false',
    'device-orientation-permission-ui': 'enabled: false',
    'loading-screen': 'enabled: false',
    light: 'defaultLightsEnabled: false',
    renderer: 'alpha: true; antialias: true; maxCanvasWidth: 1600; maxCanvasHeight: 1600',
    movimiento: '',
    ...atributos,
  }).forEach(([k, v]) => escenaAF.setAttribute(k, v));
  escenaAF.innerHTML = contenido;
  const lista = new Promise((ok) => escenaAF.addEventListener('loaded', ok, { once: true }));
  document.body.append(escenaAF);
  document.body.classList.add('viendo');
  $('inicio').hidden = true;
  $('vista').hidden = false;
  marcar();
  return lista.then(() => { luces(escenaAF.object3D); escucharToques(escenaAF.canvas, () => escenaAF.camera); });
}

/* ---------- Con cámara ---------- */

// Puntos reconocibles de las láminas. Se descargan comprimidos si el navegador sabe abrirlos.
async function cargarLaminas() {
  if (!('DecompressionStream' in window)) return 'laminas.mind';
  const r = await fetch('laminas.bin');
  return URL.createObjectURL(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).blob());
}

// Acercamiento de la propia cámara, para quien está lejos de la lámina proyectada.
let pista = null;
function prepararAcercar() {
  const zoom = pista?.getCapabilities?.().zoom, b = $('acercar');
  if (!zoom || zoom.max < zoom.min * 2) return;
  const normal = pista.getSettings().zoom ?? Math.max(1, zoom.min);
  let cerca = false;
  b.hidden = $('o-acercar').hidden = false;
  b.onclick = async () => {
    try { await pista.applyConstraints({ advanced: [{ zoom: cerca ? normal : Math.min(zoom.max, normal * 2) }] }); } catch { b.hidden = true; return; }
    cerca = !cerca;
    b.textContent = cerca ? 'Alejar' : 'Acercar';
  };
}

async function abrirCamara() {
  if (!navigator.mediaDevices?.getUserMedia) {
    return avisar('Este navegador no permite usar la cámara. Abre el enlace en Chrome (Android) o Safari (iPhone), o usa "Ver sin cámara".');
  }
  try {
    // Se pide el permiso antes de montar la escena, para poder explicar cualquier fallo.
    // MindAR recibe esa misma imagen, así el teléfono pregunta una sola vez.
    const video = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    navigator.mediaDevices.getUserMedia = async () => video;
    pista = video.getVideoTracks()[0];
  } catch (e) {
    return avisar(e.name === 'NotAllowedError'
      ? 'No diste permiso para la cámara. Actívalo en los ajustes del navegador y recarga la página, o usa "Ver sin cámara".'
      : 'No se pudo abrir la cámara. Cierra otras aplicaciones que la usen, o usa "Ver sin cámara".');
  }
  await montar(
    { 'mindar-image': `imageTargetSrc: ${await cargarLaminas()}; maxTrack: 1; uiLoading: no; uiScanning: no; uiError: no; filterMinCF: 0.0005; filterBeta: 500; warmupTolerance: 2; missTolerance: 10` },
    '<a-camera position="0 0 0" look-controls="enabled: false" wasd-controls="enabled: false"></a-camera>'
      + laminas.map((_, i) => `<a-entity mindar-image-target="targetIndex: ${i}"></a-entity>`).join(''),
  );
  prepararAcercar();
  escenaAF.addEventListener('arError', () => { salir(); avisar('No se pudo iniciar la cámara. Recarga la página o usa "Ver sin cámara".'); });
  escenaAF.querySelectorAll('[mindar-image-target]').forEach((ancla, n) => {
    ancla.addEventListener('targetFound', () => {
      const s = escenaDe(n);
      if (!s.grupo.parent) ancla.object3D.add(s.grupo);
      if (n !== actual) s.entrar();
      mostrarLamina(n);
      $('guia').hidden = true;
    });
    ancla.addEventListener('targetLost', () => { $('guia').hidden = actual >= 0; });
  });
}

/* ---------- Sin cámara ---------- */

async function abrirVisor(n = 0) {
  abriendo = true;
  document.body.classList.add('visor');
  $('guia').hidden = true;
  $('cambiar').hidden = false;
  $('cambiar').replaceChildren(...laminas.map((l, i) => crear('button', { textContent: l.numero, ariaLabel: l.titulo, onclick: () => ver(i) })));
  await montar({}, '<a-entity camera="fov: 40; near: 0.05" look-controls="enabled: false" wasd-controls="enabled: false" position="0 0 2"></a-entity>');

  const giro = new T.Group();
  escenaAF.object3D.add(giro);
  let rx = -0.35, ry = 0.3, zoom = 1, plano = null;
  visor = {
    actualizar() {
      const { clientWidth: w, clientHeight: h } = escenaAF.canvas, alto = $('panel').offsetHeight, ancho = w > h && h < 540;
      giro.rotation.set(giro.rotation.x + (rx - giro.rotation.x) * 0.15, giro.rotation.y + (ry - giro.rotation.y) * 0.15, 0);
      // La escena se centra en el espacio que deja libre el panel.
      const libre = ancho ? w * 0.56 : w, util = ancho ? h - 70 : h - alto - 130, vista = 2 * 2 * Math.tan((20 * Math.PI) / 180);
      giro.scale.setScalar(zoom * Math.min((vista * libre) / h / 1.12, (vista * util) / h / 0.98));
      giro.position.set(ancho ? (-vista * w * 0.22) / h : 0, ancho ? -0.05 : (vista * (alto / 2 - 60)) / h, 0);
    },
  };
  function ver(i) {
    giro.clear();
    const s = escenaDe(i);
    plano = new T.Mesh(new T.PlaneGeometry(1, 2 / 3), new T.MeshBasicMaterial({ map: new T.TextureLoader().load(`laminas/lamina-${i + 1}.jpg`, (t) => { t.colorSpace = T.SRGBColorSpace; }) }));
    plano.position.z = -0.004;
    giro.add(plano, s.grupo);
    actual = -1; s.entrar(); s.elegir(-1);
    mostrarLamina(i);
  }
  const lienzo = escenaAF.canvas, dedos = new Map();
  let separacion = 0;
  lienzo.addEventListener('pointerdown', (e) => { dedos.set(e.pointerId, e); lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener('pointermove', (e) => {
    const antes = dedos.get(e.pointerId);
    if (!antes) return;
    dedos.set(e.pointerId, e);
    if (dedos.size === 1) {
      ry = Math.max(-1.1, Math.min(1.1, ry + (e.clientX - antes.clientX) * 0.006));
      rx = Math.max(-1.2, Math.min(0.5, rx + (e.clientY - antes.clientY) * 0.006));
    } else {
      const [a, b] = [...dedos.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (separacion) zoom = Math.max(0.7, Math.min(2, (zoom * d) / separacion));
      separacion = d;
    }
  });
  for (const fin of ['pointerup', 'pointercancel']) lienzo.addEventListener(fin, (e) => { dedos.delete(e.pointerId); separacion = 0; });
  lienzo.addEventListener('wheel', (e) => { zoom = Math.max(0.7, Math.min(2, zoom * (e.deltaY > 0 ? 0.93 : 1.07))); }, { passive: true });
  ver(n);
}

/* ---------- Inicio ---------- */

function avisar(texto) {
  $('aviso').textContent = texto;
  $('aviso').hidden = !texto;
}

function salir() {
  // Recargar libera la cámara y la memoria del teléfono; todo sale de la copia guardada.
  location.reload();
}

$('volver').onclick = salir;
let abriendo = false;   // la persona ya eligió una opción del inicio
$('abrir-camara').onclick = async (e) => {
  avisar('');
  abriendo = true;
  e.currentTarget.disabled = true;
  try { await abrirCamara(); } finally { $('abrir-camara').disabled = false; }
};
$('abrir-visor').onclick = () => abrirVisor();

try {
  laminas = await cargarContenido();
  await document.fonts.load('800 20px Montserrat');
  $('lista').replaceChildren(...laminas.map((l, i) => crear('li', {}, crear('button', { onclick: () => abrirVisor(i) },
    Object.assign(crear('b', { textContent: l.numero }), { style: `background:${ACENTOS[i]}` }),
    crear('span', {}, crear('strong', { textContent: l.titulo }), crear('span', { textContent: l.idea }))))));
  $('abrir-camara').textContent = 'Abrir la cámara';
  $('abrir-camara').disabled = $('abrir-visor').disabled = false;
} catch {
  avisar('No se pudo cargar el contenido. Revisa tu conexión y vuelve a abrir la página.');
}

if (parametros.has('prueba')) import('./prueba.js');

// Guarda la experiencia en el teléfono para que siga funcionando sin internet.
if ('serviceWorker' in navigator && window.isSecureContext) {
  // Si llega una versión nueva y la persona sigue en el inicio, la muestra sin esperar otra visita.
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!abriendo) location.reload(); }, { once: true });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
