// Escenas 3D de las cinco láminas. Cada pieza sale del dibujo impreso: usa las
// mismas coordenadas (lienzo de 1200 x 800) y flota sobre él.
import { ICONOS } from './iconos.js';

const T = window.AFRAME.THREE;
export const ACENTOS = ['#c8662b', '#1f7a80', '#a8432f', '#2f62a8', '#6b4a80'];
const MARINO = '#1d2f4e', NARANJA = '#d98236', VERDE = '#2a7f86', CREMA = '#f6efe5', BLANCO = '#ffffff', CAFE = '#8a5a3c';

const px = (x) => (x - 600) / 1200, py = (y) => (400 - y) / 1200, u = (n) => n / 1200;
const suave = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const rebote = (t) => { t = Math.min(1, Math.max(0, t)); return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); };

/* ---------- Piezas básicas ---------- */

const mate = (color) => new T.MeshLambertMaterial({ color });

function contorno(w, h, r) {
  const f = new T.Shape(), x = -w / 2, y = -h / 2;
  f.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + h - r)
    .quadraticCurveTo(x + w, y + h, x + w - r, y + h).lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r)
    .lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return f;
}

function losa(w, h, d, color, r = 0.018) {
  const g = new T.ExtrudeGeometry(contorno(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 5 });
  return new T.Mesh(g, mate(color));
}

// Plano transparente con un dibujo de canvas.
function lamina2d(w, h, dibujar, res = 900) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * res); c.height = Math.round(h * res);
  const x = c.getContext('2d'), tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const pintar = (d) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(res / 1200, res / 1200); d(x, w * 1200, h * 1200); tex.needsUpdate = true; };
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true }));
  m.pintar = pintar; pintar(dibujar);
  return m;
}

function texto(x, t, cx, cy, tam, color, ancho) {
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  do { x.font = `800 ${tam}px Montserrat, sans-serif`; tam -= 1; } while (ancho && x.measureText(t).width > ancho && tam > 8);
  x.fillText(t, cx, cy);
}

const imagenes = {};
function dibujarIcono(x, nombre, a, b, t, color, listo) {
  const clave = nombre + color;
  const img = imagenes[clave] ??= Object.assign(new Image(), {
    src: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONOS[nombre]}</svg>`),
  });
  if (img.complete && img.naturalWidth) x.drawImage(img, a, b, t, t);
  else img.addEventListener('load', listo, { once: true });
}

function numero(n, acento) {
  const s = lamina2d(0.062, 0.062, (x, w) => {
    x.fillStyle = BLANCO; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 1, 0, 7); x.fill();
    x.fillStyle = acento; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 6, 0, 7); x.fill();
    texto(x, String(n), w / 2, w / 2 + 2, 42, BLANCO);
  }, 2400);
  s.material.depthTest = false; s.renderOrder = 5;
  return s;
}

// Ficha gruesa con icono y nombre, igual a la del dibujo.
function ficha([x, y, w, h], icono, nombre, color) {
  const g = new T.Group(), W = u(w), H = u(h);
  g.add(losa(W, H, 0.03, color));
  const cara = lamina2d(W, H, () => {});
  const dibujo = (c, a, b) => {
    const t = b * 0.52;
    dibujarIcono(c, icono, a / 2 - t / 2, b * 0.1, t, BLANCO, () => cara.pintar(dibujo));
    texto(c, nombre, a / 2, b * 0.81, Math.min(34, b * 0.2), BLANCO, a * 0.88);
  };
  cara.pintar(dibujo); cara.position.z = 0.0355; g.add(cara);
  g.position.set(px(x + w / 2), py(y + h / 2), 0);
  g.userData.esquina = [-W / 2, H / 2];
  return g;
}

function sombra(w, h) {
  const m = new T.Mesh(new T.ShapeGeometry(contorno(w, h, 0.02)), new T.MeshBasicMaterial({ color: MARINO, transparent: true, opacity: 0.22, depthWrite: false }));
  m.position.z = 0.002;
  return m;
}

/* ---------- Base común: partes que se tocan ---------- */

function base(n) {
  const grupo = new T.Group(), partes = [], libres = [];
  let inicio = null, elegida = -1;
  return {
    grupo, partes,
    // Añade una parte tocable. "alto" es la altura a la que flota.
    parte(objeto, { alto = 0.1, badge, sombreada = true } = {}) {
      const i = partes.length, [ex, ey] = badge ?? objeto.userData.esquina;
      objeto.userData.parte = i; objeto.userData.alto = alto;
      const b = numero(i + 1, ACENTOS[n]); b.position.set(ex + 0.012, ey - 0.008, 0.06); objeto.add(b); objeto.userData.badge = b;
      if (sombreada) { const c = new T.Box3().setFromObject(objeto.children[0]), t = c.getSize(new T.Vector3()), s = sombra(t.x, t.y); s.position.x = objeto.position.x + 0.012; s.position.y = objeto.position.y - 0.012; grupo.add(s); }
      grupo.add(objeto); partes.push(objeto);
      return objeto;
    },
    libre(objeto, alActualizar) { grupo.add(objeto); if (alActualizar) libres.push(alActualizar); return objeto; },
    alElegir: () => {},
    alAccionar: () => {},
    elegir(i) { elegida = i; this.alElegir(i); },
    // Botones de la escena que hacen algo, como "Instalar".
    accionar(k) { elegida = -1; this.alAccionar(k); },
    get elegida() { return elegida; },
    entrar() { inicio = null; },
    actualizar(t) {
      inicio ??= t;
      const e = t - inicio;
      partes.forEach((p, i) => {
        const sube = rebote((e - 0.12 * i) / 0.7), activa = i === elegida;
        const meta = p.userData.alto + (activa ? 0.09 : 0) + Math.sin(t * 1.6 + i * 1.7) * 0.006;
        p.userData.z = (p.userData.z ?? 0) + (meta - (p.userData.z ?? 0)) * 0.14;
        p.position.z = p.userData.z * sube;
        const k = (p.userData.k ?? 1) + ((activa ? 1.12 : 1) - (p.userData.k ?? 1)) * 0.14; p.userData.k = k;
        p.scale.setScalar(Math.max(0.001, sube * k));
        p.userData.badge.scale.setScalar(activa ? 1.25 : 1 + Math.max(0, Math.sin(t * 2.4 - i * 0.8)) * 0.12);
      });
      libres.forEach((f) => f(t, e));
    },
  };
}

/* ---------- Dibujos de ventana ---------- */

const ESTILOS = [
  { fondo: BLANCO, barra: MARINO, tinta: MARINO, titulo: '#c8662b', caja: NARANJA, fuente: 'izq' },
  { fondo: MARINO, barra: NARANJA, tinta: CREMA, titulo: '#ffc98f', caja: VERDE, fuente: 'der' },
  { fondo: '#e4f1f0', barra: VERDE, tinta: '#14494e', titulo: VERDE, caja: '#6b4a80', fuente: 'centro' },
];

function pagina(e, alCargar) {
  return (x, w, h) => {
    x.fillStyle = e.fondo; x.beginPath(); x.roundRect(0, 0, w, h, 20); x.fill();
    x.fillStyle = e.barra; x.beginPath(); x.roundRect(0, 0, w, 52, [20, 20, 0, 0]); x.fill();
    [0, 1, 2].forEach((i) => { x.fillStyle = [CREMA, '#ffc98f', '#9fd3d0'][i]; x.beginPath(); x.arc(30 + i * 28, 26, 8, 0, 7); x.fill(); });
    x.fillStyle = BLANCO; x.beginPath(); x.roundRect(125, 14, w - 150, 24, 12); x.fill();
    const linea = (a, b, l) => { x.fillStyle = e.tinta; x.beginPath(); x.roundRect(a, b, l, 11, 6); x.fill(); };
    const cx = { izq: 30, der: w - 190, centro: w / 2 - 170 }[e.fuente], an = e.fuente === 'centro' ? 340 : 160;
    x.fillStyle = e.caja; x.beginPath(); x.roundRect(cx, 76, an, 130, 12); x.fill();
    dibujarIcono(x, 'image', cx + an / 2 - 44, 97, 88, BLANCO, alCargar);
    if (e.fuente !== 'centro') [150, 118, 156, 96, 138].forEach((l, i) => linea(e.fuente === 'izq' ? 210 : 30, 82 + i * 27, l));
    texto(x, 'Mi sitio', w / 2, 250, 44, e.titulo);
    [330, 290, 340, 210].forEach((l, i) => linea(e.fuente === 'centro' ? (w - l) / 2 : 30, 290 + i * 27, l));
    x.fillStyle = e.barra; x.beginPath(); x.roundRect(e.fuente === 'der' ? w - 160 : e.fuente === 'centro' ? w / 2 - 65 : 30, h - 45, 130, 28, 14); x.fill();
  };
}

/* ---------- Escenas ---------- */

const ESCENAS = [
  // 1. Contenido y diseño se juntan en una página que cambia de apariencia.
  (s) => {
    s.parte(ficha([60, 250, 240, 230], 'file-text', 'Contenido', VERDE));
    s.parte(ficha([900, 250, 240, 230], 'palette', 'Diseño', NARANJA));
    s.parte(ficha([120, 610, 250, 140], 'layout-dashboard', 'Panel', MARINO), { alto: 0.07 });
    s.parte(ficha([830, 610, 250, 140], 'globe', '.org y .com', ACENTOS[0]), { alto: 0.07 });
    const sitio = new T.Group(); sitio.add(losa(u(400), u(440), 0.02, CREMA, 0.016));
    const cara = lamina2d(u(400), u(440), () => {}); cara.position.z = 0.0255; sitio.add(cara);
    let estilo = 0, giro = 1, cambio = 0;
    const pintar = () => cara.pintar(pagina(ESTILOS[estilo], pintar)); pintar();
    sitio.position.set(px(600), py(390), 0); sitio.userData.parte = 1;
    s.libre(sitio, (t, e) => {
      const k = rebote((e - 0.3) / 0.8); sitio.position.z = 0.16 * k; sitio.scale.setScalar(Math.max(0.001, k));
      if (giro < 1) { giro = Math.min(1, giro + 0.035); if (giro > 0.5 && cambio) { cambio = 0; estilo = (estilo + 1) % 3; pintar(); } }
      sitio.rotation.y = (giro < 0.5 ? giro : giro - 1) * Math.PI;
    });
    s.alElegir = (i) => { if (i === 1) { giro = 0; cambio = 1; } };
    [[VERDE, -0.36], [NARANJA, 0.36]].forEach(([c, x0]) => [0, 1, 2].forEach((k) => {
      const b = new T.Mesh(new T.SphereGeometry(0.011, 10, 8), mate(c));
      s.libre(b, (t, e) => { const a = (t * 0.45 + k / 3) % 1; b.visible = e > 1.2; b.position.set(x0 * (1 - a) + Math.sign(x0) * 0.14 * a, 0.03 + Math.sin(a * Math.PI) * 0.03, 0.15 + Math.sin(a * Math.PI) * 0.05); });
    }));
  },

  // 2. Una petición recorre las cuatro estaciones y vuelve.
  (s) => {
    const c = [[70, 80, 300, 250], [820, 60, 310, 270], [820, 480, 310, 260], [70, 480, 300, 260]];
    s.parte(ficha(c[0], 'monitor', 'Navegador', ACENTOS[1]));
    s.parte(ficha(c[1], 'server', 'Apache y PHP', '#3f8f63'));
    s.parte(ficha(c[2], 'cog', 'WordPress', NARANJA));
    s.parte(ficha(c[3], 'database', 'MariaDB', MARINO));
    const q = c.map(([x, y, w, h]) => new T.Vector3(px(x + w / 2), py(y + h / 2), 0.2));
    const ruta = new T.CatmullRomCurve3([q[0], q[1], q[2], q[3], q[2], q[1], q[0]].map((v) => v.clone()), false, 'catmullrom', 0.08);
    const tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q, false, 'catmullrom', 0.08), 60, 0.005, 6), new T.MeshBasicMaterial({ color: '#ffc98f', transparent: true, opacity: 0.9 }));
    s.libre(tubo, (t, e) => { tubo.visible = e > 0.9; });
    const viajero = lamina2d(0.15, 0.075, () => {});
    let sentido = null;
    s.libre(viajero, (t, e) => {
      viajero.visible = e > 1; const a = (t * 0.11) % 1, ida = a < 0.5;
      if (ida !== sentido) { sentido = ida; viajero.pintar((x, w, h) => { x.fillStyle = BLANCO; x.beginPath(); x.roundRect(0, 0, w, h, h / 2); x.fill(); x.fillStyle = ida ? ACENTOS[1] : NARANJA; x.beginPath(); x.roundRect(5, 5, w - 10, h - 10, h / 2 - 5); x.fill(); texto(x, ida ? 'Petición' : 'Página', w / 2, h / 2 + 2, 34, BLANCO, w * 0.84); }); }
      ruta.getPointAt(a, viajero.position); viajero.position.z = 0.24 + Math.abs(Math.sin(a * Math.PI * 6)) * 0.03;
    });
  },

  // 3. Capas inclinadas que se separan al elegir una. Los dos botones actualizan el núcleo e instalan un plugin.
  (s) => {
    const capas = [['cog', 'Núcleo', ACENTOS[2]], ['paintbrush', 'Tema', VERDE], ['puzzle', 'Plugins', NARANJA], ['folder', 'wp-content', MARINO]];
    const objetos = capas.map(([icono, nombre, color], fila) => {
      const g = new T.Group(), W = 0.52, H = 0.165, cuerpo = new T.Group();
      cuerpo.add(losa(W, H, 0.035, color));
      const cara = lamina2d(W, H, () => {}, 800);
      const dibujo = (x, w, h) => { dibujarIcono(x, icono, 56, h / 2 - 60, 120, BLANCO, () => cara.pintar(dibujo)); texto(x, nombre, w * 0.62, h / 2 + 4, 82, BLANCO, w * 0.62); };
      cara.pintar(dibujo); cara.position.z = 0.0405; cuerpo.add(cara); cuerpo.rotation.x = -0.6; g.add(cuerpo); g.userData.cuerpo = cuerpo;
      g.position.set(0, 0.235 - fila * 0.157, 0); g.userData.y = g.position.y; g.userData.fila = fila; g.userData.alto = 0.2;
      g.userData.esquina = [-W / 2 - 0.022, 0.012];
      s.parte(g, { alto: 0.2, sombreada: false }); g.userData.badge.position.z = 0.12;
      return g;
    });
    const suelo = sombra(0.56, 0.52); s.libre(suelo);
    s.libre(new T.Group(), () => objetos.forEach((g, i) => {
      const e = s.elegida, f = g.userData.fila, fe = e < 0 ? -1 : objetos[e].userData.fila;
      const dy = e < 0 || f === fe ? 0 : f < fe ? 0.035 : -0.035, dx = i === e ? 0.06 : 0;
      g.position.y += (g.userData.y + dy - g.position.y) * 0.12; g.position.x += (dx - g.position.x) * 0.12;
    }));
    // Lo que hace cada botón, contado en segundos desde que se toca.
    const hechos = [null, null], [nucleo, tema, plugins, carpeta] = objetos;
    s.libre(new T.Group(), (t) => hechos.forEach((h, k) => { if (h === 'ya') hechos[k] = t; }));
    const botones = [['refresh-cw', 'Actualizar', [40, 40, 170, 170], ACENTOS[2]], ['download', 'Instalar', [990, 560, 170, 170], VERDE]].map(([i, n, z, c], k) => {
      const f = ficha(z, i, n, c); f.userData.accion = k;
      return s.libre(f, (t, e) => {
        const a = rebote((e - 0.6 - k * 0.15) / 0.7), d = hechos[k] === null ? 9 : t - hechos[k];
        f.position.z = 0.09 * a - Math.max(0, 1 - Math.abs(d - 0.12) / 0.12) * 0.06; f.scale.setScalar(Math.max(0.001, a * (1 + Math.max(0, Math.sin(t * 2.4 - k * 1.5)) * 0.05)));
      });
    });
    // Actualizar: el núcleo da una vuelta completa y las otras tres capas muestran que se conservan.
    const vistos = [tema, plugins, carpeta].map((g) => {
      const v = lamina2d(0.085, 0.085, () => {}, 1800), dibujo = (x, w) => { x.fillStyle = BLANCO; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 1, 0, 7); x.fill(); x.fillStyle = '#2f7d4f'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 7, 0, 7); x.fill(); dibujarIcono(x, 'check', w * 0.2, w * 0.2, w * 0.6, BLANCO, () => v.pintar(dibujo)); };
      v.pintar(dibujo); v.position.set(0.25, 0.045, 0.13); v.material.depthTest = false; v.renderOrder = 6; g.add(v); return v;
    });
    // Instalar: una pieza nueva sale del botón y se une a la capa de plugins.
    const nuevo = new T.Group(), NW = 0.25, NH = 0.1; nuevo.add(losa(NW, NH, 0.03, '#f0b25f', 0.014));
    const rotulo = lamina2d(NW, NH, () => {}, 1400), pintarNuevo = (x, w, h) => { dibujarIcono(x, 'puzzle', 14, h / 2 - 30, 60, MARINO, () => rotulo.pintar(pintarNuevo)); texto(x, 'Formulario', w * 0.62, h / 2 + 2, 40, MARINO, w * 0.66); };
    rotulo.pintar(pintarNuevo); rotulo.position.z = 0.0355; nuevo.add(rotulo);
    s.libre(nuevo, (t) => {
      const d = hechos[1] === null ? -1 : t - hechos[1], a = suave((d - 0.15) / 0.9), o = botones[1].position;
      nuevo.visible = d > 0.15;
      nuevo.position.set(o.x + (plugins.position.x + 0.32 - o.x) * a, o.y + (plugins.position.y + 0.015 - o.y) * a, 0.16 + Math.sin(a * Math.PI) * 0.12 + 0.12 * a);
      nuevo.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * a)); nuevo.rotation.z = (1 - a) * 0.7;
    });
    s.libre(new T.Group(), (t) => {
      const d = hechos[0] === null ? 9 : t - hechos[0];
      nucleo.userData.cuerpo.rotation.x = -0.6 - suave(d / 1.1) * Math.PI * 2;
      vistos.forEach((v, k) => { const a = d > 8 ? 0 : rebote((d - 1 - k * 0.18) / 0.4); v.visible = a > 0.01; v.scale.setScalar(Math.max(0.001, a)); });
    });
    s.alAccionar = (k) => { hechos[0] = null; if (k === 0) hechos[1] = null; hechos[k] = 'ya'; };
    s.alElegir = () => { hechos[0] = hechos[1] = null; };
  },

  // 4. Una página que se arma con bloques.
  (s) => {
    s.parte(ficha([50, 70, 270, 230], 'calendar-days', 'Entradas', VERDE));
    s.parte(ficha([880, 90, 270, 230], 'file', 'Páginas', ACENTOS[3]));
    s.parte(ficha([50, 480, 270, 240], 'blocks', 'Bloques', NARANJA));
    s.parte(ficha([880, 490, 270, 230], 'images', 'Medios', MARINO));
    const marco = losa(u(380), u(680), 0.012, CREMA, 0.016); marco.position.set(px(600), py(400), 0.05); s.libre(marco);
    let desde = null;
    const piezas = [[600, 175, 320, 70, 'heading', ACENTOS[3]], [600, 320, 320, 180, 'image', NARANJA], [600, 495, 320, 130, 'type', VERDE], [515, 645, 150, 130, 'list', '#6b4a80'], [685, 645, 150, 130, 'archive', MARINO]];
    piezas.forEach(([x, y, w, h, icono, color], k) => {
      const g = new T.Group(); g.add(losa(u(w), u(h), 0.028, color, 0.01));
      const cara = lamina2d(u(w), u(h), () => {});
      const dibujo = (c, a, b) => { const t = Math.min(b * 0.7, 110); dibujarIcono(c, icono, k === 2 || k === 0 ? 20 : a / 2 - t / 2, b / 2 - t / 2, t, BLANCO, () => cara.pintar(dibujo));
        if (k === 0) texto(c, 'Encabezado', a * 0.6, b / 2 + 2, 34, BLANCO); if (k === 2) [170, 140, 160].forEach((l, i) => { c.fillStyle = BLANCO; c.beginPath(); c.roundRect(130, 38 + i * 24, l, 10, 5); c.fill(); }); };
      cara.pintar(dibujo); cara.position.z = 0.033; g.add(cara);
      g.userData.parte = 2;
      s.libre(g, (t, e) => {
        desde ??= t - e; const a = suave((t - desde - 0.5 - k * 0.32) / 0.75);
        g.visible = a > 0; g.position.set(px(x), py(y) + (1 - a) * 0.12, 0.07 + (1 - a) * 0.4); g.rotation.z = (1 - a) * (k % 2 ? 0.9 : -0.9);
      });
    });
    s.libre(new T.Group(), (t) => { if (s.rearmar) { desde = t - 0.4; s.rearmar = false; } });
    s.alElegir = (i) => { if (i === 2) s.rearmar = true; };
  },

  // 5. Columnas con el alcance de cada rol, escudo y respaldo.
  (s) => {
    const roles = [['Admin.', 390, MARINO], ['Editor', 300, ACENTOS[4]], ['Autor', 220, VERDE], ['Colab.', 160, NARANJA], ['Suscr.', 100, CAFE]];
    const columna = ([nombre, alto, color], i) => {
      const g = new T.Group(), W = u(122), H = u(alto), cuerpo = losa(W, H, 0.07, color, 0.01); g.add(cuerpo);
      const e = lamina2d(W, u(60), (x, w, h) => texto(x, nombre, w / 2, h / 2, 29, BLANCO, w * 0.9)); e.position.set(0, -H / 2 + 0.03, 0.076); g.add(e);
      const cabeza = new T.Mesh(new T.SphereGeometry(0.026, 18, 14), mate(CREMA)), torso = new T.Mesh(new T.CapsuleGeometry(0.026, 0.022, 4, 14), mate(color));
      torso.position.set(0, H / 2 + 0.028, 0.035); cabeza.position.set(0, H / 2 + 0.086, 0.035); g.add(torso, cabeza);
      g.position.set(px(60 + i * 145 + 61), py(740 - alto / 2), 0);
      return g;
    };
    const juntar = (lista, desdeI) => { const g = new T.Group(); lista.forEach((r, k) => g.add(columna(r, desdeI + k))); const c = new T.Box3().setFromObject(g); g.userData.esquina = [c.min.x, c.max.y]; return g; };
    const centrar = (g) => { const [x, y] = g.userData.esquina, c = new T.Box3().setFromObject(g).getCenter(new T.Vector3()); g.children.forEach((h) => { h.position.x -= c.x; h.position.y -= c.y; }); g.position.set(c.x, c.y, 0); g.userData.esquina = [x - c.x, y - c.y]; return g; };
    s.parte(centrar(juntar(roles.slice(0, 2), 0)), { alto: 0.05, sombreada: false });
    s.parte(centrar(juntar(roles.slice(2), 2)), { alto: 0.05, sombreada: false });
    s.parte(ficha([840, 90, 300, 300], 'shield-check', 'Actualizar', ACENTOS[4]));
    s.parte(ficha([840, 470, 300, 260], 'archive', 'Respaldar', NARANJA));
  },
];

export function crearEscena(n) {
  const s = base(n);
  ESCENAS[n](s);
  return s;
}
