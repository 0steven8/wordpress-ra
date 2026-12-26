// Dibujo de cada lámina (1200 x 800). La cámara reconoce esta imagen, por eso
// lleva mucho contraste, detalles repartidos y ninguna lámina repite el patrón.
const MARINO = '#1d2f4e', CREMA = '#f6efe5', NARANJA = '#d98236', VERDE = '#2a7f86', BLANCO = '#ffffff';

export const LAMINAS = [
  { acento: '#c8662b', semilla: 11 },
  { acento: '#1f7a80', semilla: 29 },
  { acento: '#a8432f', semilla: 47 },
  { acento: '#2f62a8', semilla: 83 },
  { acento: '#6b4a80', semilla: 131 },
];

function azar(semilla) {
  let s = semilla * 7919;
  return () => ((s = (s * 48271) % 2147483647) / 2147483647);
}

// Figuras pequeñas alrededor de los elementos principales.
function patron(semilla, acento, zonas) {
  const r = azar(semilla), colores = [MARINO, NARANJA, acento, VERDE, MARINO, acento];
  let s = '';
  for (let y = 24; y < 800; y += 47)
    for (let x = 24; x < 1200; x += 47) {
      const cx = x + (r() - 0.5) * 26, cy = y + (r() - 0.5) * 26, t = 9 + r() * 15;
      const c = colores[Math.floor(r() * colores.length)], g = Math.floor(r() * 360), f = Math.floor(r() * 6);
      if (r() < 0.12 || zonas.some(([a, b, w, h]) => cx > a - t - 6 && cx < a + w + t + 6 && cy > b - t - 6 && cy < b + h + t + 6)) continue;
      const giro = `transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${g})"`;
      s += [
        `<path ${giro} d="M0 ${-t}L${t} ${t}L${-t} ${t * 0.7}Z" fill="${c}"/>`,
        `<circle ${giro} r="${t * 0.8}" fill="${c}"/>`,
        `<circle ${giro} r="${t * 0.75}" fill="none" stroke="${c}" stroke-width="6"/>`,
        `<rect ${giro} x="${-t * 0.8}" y="${-t * 0.8}" width="${t * 1.6}" height="${t * 1.6}" fill="${c}"/>`,
        `<path ${giro} d="M${-t} 0H${t}M0 ${-t}V${t}" stroke="${c}" stroke-width="7"/>`,
        `<path ${giro} d="M${-t} 0A${t} ${t} 0 0 1 ${t} 0Z" fill="${c}"/>`,
      ][f];
    }
  return s;
}

const icono = (I, n, x, y, t, c) =>
  `<g transform="translate(${x} ${y}) scale(${t / 24})" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</g>`;
const texto = (t, x, y, tam, c = MARINO, ancla = 'middle') =>
  `<text x="${x}" y="${y}" font-family="Montserrat" font-weight="800" font-size="${tam}" fill="${c}" text-anchor="${ancla}">${t}</text>`;
const caja = (x, y, w, h, relleno, r = 22) =>
  `<rect x="${x + 9}" y="${y + 9}" width="${w}" height="${h}" rx="${r}" fill="${MARINO}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${relleno}" stroke="${MARINO}" stroke-width="6"/>`;
const ficha = (I, n, t, [x, y, w, h], fondo, tinta = BLANCO) =>
  caja(x, y, w, h, fondo) + icono(I, n, x + w / 2 - h * 0.27, y + h * 0.1, h * 0.54, tinta) + texto(t, x + w / 2, y + h * 0.88, Math.min(30, h * 0.17, w * 0.135), tinta);
const flecha = (d) => `<path d="${d}" fill="none" stroke="${MARINO}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
const renglones = (x, y, anchos, c = MARINO, g = 11, paso = 27) =>
  anchos.map((w, i) => `<rect x="${x}" y="${y + i * paso}" width="${w}" height="${g}" rx="${g / 2}" fill="${c}"/>`).join('');

function ventana(I, x, y, w, h, acento) {
  return caja(x, y, w, h, BLANCO, 18) +
    `<path d="M${x} ${y + 52}V${y + 18}a18 18 0 0 1 18-18H${x + w - 18}a18 18 0 0 1 18 18V${y + 52}Z" fill="${MARINO}"/>` +
    [NARANJA, VERDE, acento].map((c, i) => `<circle cx="${x + 30 + i * 30}" cy="${y + 27}" r="9" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('') +
    `<rect x="${x + 130}" y="${y + 15}" width="${w - 160}" height="24" rx="12" fill="#fff"/>`;
}

const DIBUJOS = [
  (I, a) => {
    const v = [400, 170, 400, 440], z = [v, [60, 250, 240, 230], [900, 250, 240, 230], [120, 610, 250, 140], [830, 610, 250, 140], [330, 40, 540, 82]];
    return [[...z, [310, 335, 80, 60], [810, 335, 80, 60]], caja(330, 40, 540, 82, a, 40) + texto('CONTENIDO + DISEÑO', 600, 95, 38, BLANCO) +
      ventana(I, ...v, a) + `<rect x="430" y="245" width="160" height="130" rx="10" fill="${NARANJA}"/>` + icono(I, 'image', 463, 262, 94, BLANCO) +
      renglones(612, 250, [150, 120, 158, 96, 140]) + texto('Mi sitio', 600, 432, 40, a) + renglones(430, 458, [330, 290, 340, 210], VERDE) +
      `<rect x="430" y="565" width="130" height="26" rx="13" fill="${MARINO}"/>` +
      ficha(I, 'file-text', 'Contenido', z[1], VERDE) + ficha(I, 'palette', 'Diseño', z[2], NARANJA) +
      ficha(I, 'layout-dashboard', 'Panel', z[3], MARINO) + ficha(I, 'globe', '.org y .com', z[4], a) +
      flecha('M316 365H376M356 343L378 365L356 387') + flecha('M884 365H824M844 343L822 365L844 387')];
  },
  (I, a) => {
    const z = [[70, 80, 300, 250], [820, 60, 310, 270], [820, 480, 310, 260], [70, 480, 300, 260], [450, 320, 300, 160]];
    return [[...z, [385, 165, 420, 50], [385, 585, 420, 50], [950, 340, 50, 130], [195, 350, 50, 120]], `<path d="M390 190H790M975 360V450M790 610H390M220 450V360" stroke="${MARINO}" stroke-width="16" stroke-dasharray="34 22"/>` +
      ventana(I, ...z[0], a) + icono(I, 'search', 100, 150, 92, a) + renglones(210, 160, [130, 96, 122]) + texto('Navegador', 220, 306, 32) +
      ficha(I, 'server', 'Apache y PHP', z[1], a) + [0, 1, 2].map((i) => `<circle cx="${850 + i * 26}" cy="92" r="9" fill="${NARANJA}"/>`).join('') +
      ficha(I, 'cog', 'WordPress', z[2], NARANJA) + renglones(845, 510, [54, 34, 48], BLANCO, 9, 22) +
      ficha(I, 'database', 'MariaDB', z[3], MARINO) +
      caja(...z[4], CREMA, 80) + texto('IDA Y', 600, 388, 44, a) + texto('VUELTA', 600, 440, 44) +
      flecha('M590 164L620 190L590 216') + flecha('M610 584L580 610L610 636')];
  },
  (I, a) => {
    const capas = [['cog', 'Núcleo', a], ['paintbrush', 'Tema', VERDE], ['puzzle', 'Plugins', NARANJA], ['folder', 'wp-content', MARINO]];
    const z = [[250, 60, 700, 690], [40, 40, 170, 170], [990, 560, 170, 170]];
    return [z, `<rect x="250" y="60" width="700" height="690" rx="40" fill="${CREMA}" stroke="${MARINO}" stroke-width="6"/>` +
      capas.map(([i, t, c], k) => { const y = 95 + k * 158;
        return `<path d="M420 ${y}H910L780 ${y + 128}H290Z" fill="${MARINO}" transform="translate(10 14)"/><path d="M420 ${y}H910L780 ${y + 128}H290Z" fill="${c}" stroke="${MARINO}" stroke-width="6" stroke-linejoin="round"/>` +
          icono(I, i, 400, y + 22, 84, BLANCO) + texto(t, 520, y + 80, 44, BLANCO, 'start') + [0, 1, 2, 3].slice(0, k + 1).map((j) => `<circle cx="${820 - j * 26}" cy="${y + 24}" r="8" fill="#fff"/>`).join(''); }).join('') +
      ficha(I, 'refresh-cw', 'Actualizar', z[1], a) + ficha(I, 'download', 'Instalar', z[2], VERDE)];
  },
  (I, a) => {
    const v = [410, 60, 380, 680], z = [v, [50, 70, 270, 230], [50, 480, 270, 240], [880, 90, 270, 230], [880, 490, 270, 230]];
    return [z, ventana(I, ...v, a) + `<rect x="440" y="140" width="320" height="70" rx="12" fill="${a}"/>` + texto('Encabezado', 600, 187, 34, BLANCO) +
      `<rect x="440" y="230" width="320" height="180" rx="12" fill="${NARANJA}"/>` + icono(I, 'image', 540, 256, 122, BLANCO) +
      `<rect x="440" y="430" width="320" height="130" rx="12" fill="${CREMA}" stroke="${MARINO}" stroke-width="4"/>` + renglones(465, 455, [270, 230, 262, 160]) +
      `<rect x="440" y="580" width="150" height="130" rx="12" fill="${VERDE}"/>` + icono(I, 'list', 472, 602, 86, BLANCO) +
      `<rect x="610" y="580" width="150" height="130" rx="12" fill="${MARINO}"/>` + icono(I, 'blocks', 642, 602, 86, BLANCO) +
      ficha(I, 'calendar-days', 'Entradas', z[1], VERDE) + ficha(I, 'blocks', 'Bloques', z[2], NARANJA) +
      ficha(I, 'file', 'Páginas', z[3], a) + ficha(I, 'images', 'Medios', z[4], MARINO)];
  },
  (I, a) => {
    const z = [[60, 330, 700, 420], [840, 90, 300, 300], [840, 470, 300, 260], [60, 60, 700, 110]];
    const roles = [['Admin.', 390, MARINO], ['Editor', 300, a], ['Autor', 220, VERDE], ['Colab.', 160, NARANJA], ['Suscr.', 100, '#8a5a3c']];
    return [[...z, ...roles.map(([, h], i) => [60 + i * 145, 730 - h - 100, 125, h + 110])], caja(...z[3], CREMA, 26) + icono(I, 'users', 90, 75, 80, a) + texto('Roles y permisos', 200, 132, 50, MARINO, 'start') +
      roles.map(([t, h, c], i) => { const x = 60 + i * 145, y = 740 - h;
        return caja(x, y, 122, h, c, 12) + `<circle cx="${x + 61}" cy="${y - 48}" r="30" fill="${CREMA}" stroke="${MARINO}" stroke-width="6"/>` + icono(I, 'user', x + 40, y - 70, 42, c) + texto(t, x + 61, 722, 27, BLANCO) +
          Array.from({ length: 5 - i }, (_, k) => `<circle cx="${x + 61}" cy="${y + 28 + k * 30}" r="9" fill="#fff"/>`).slice(0, Math.floor((h - 50) / 30)).join(''); }).join('') +
      ficha(I, 'shield-check', 'Actualizar', z[1], a) + ficha(I, 'archive', 'Respaldar', z[2], NARANJA)];
  },
];

export function arte(i, iconos) {
  const { acento, semilla } = LAMINAS[i];
  const [zonas, dibujo] = DIBUJOS[i](iconos, acento);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e9dccb"/>${patron(semilla, acento, zonas)}${dibujo}</svg>`;
}
