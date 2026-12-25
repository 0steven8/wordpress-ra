// Ficha de prueba: se abre con ?prueba al final del enlace. Muestra las medidas en la pantalla y no envía nada.
const ficha = document.createElement('div');
ficha.id = 'ficha-prueba';
ficha.style.cssText = 'position:fixed;z-index:3;left:0.5rem;right:0.5rem;top:calc(4.5rem + env(safe-area-inset-top));padding:0.5rem 0.7rem;border-radius:0.6rem;background:#14223be6;color:#fff;font-size:0.8rem;line-height:1.45;pointer-events:none;white-space:pre-line';

const ua = navigator.userAgent, seg = (ms) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
let equipo = /iPhone/.test(ua) ? 'iPhone, iOS ' + (ua.match(/OS (\d+[_\d]*)/)?.[1].replaceAll('_', '.') ?? '') : ua.match(/\(([^)]+)\)/)?.[1] ?? '';
const navegador = ua.match(/(EdgA?|SamsungBrowser|OPR|Firefox|CriOS|FxiOS)\/[\d.]+/)?.[0] ?? ua.match(/Chrome\/\d+/)?.[0] ?? 'Safari ' + (ua.match(/Version\/([\d.]+)/)?.[1] ?? '');
navigator.userAgentData?.getHighEntropyValues(['model', 'platformVersion']).then((d) => { if (d.model) equipo = `${d.model}, ${d.platform} ${d.platformVersion}`; });

const vistas = new Set();
let pulsado = 0, lista = 0, primera = 0, perdidas = 0, cuadros = 0, desde = 0, fluidez = 0;
document.getElementById('abrir-camara').addEventListener('click', () => { pulsado = performance.now(); document.body.append(ficha); }, true);
document.addEventListener('arReady', () => { lista = performance.now(); });
document.addEventListener('targetFound', (e) => { primera ||= performance.now(); vistas.add(e.target.getAttribute('mindar-image-target').targetIndex + 1); });
document.addEventListener('targetLost', () => { perdidas++; });

requestAnimationFrame(function medir(t) {
  cuadros++;
  if (t - desde > 1000) {
    fluidez = Math.round((cuadros * 1000) / (t - desde)); cuadros = 0; desde = t;
    const v = document.querySelector('video');
    ficha.textContent = [
      `Equipo: ${equipo}`,
      `Navegador: ${navegador}`,
      `Cámara lista en ${lista ? seg(lista - pulsado) : '...'}${v?.videoWidth ? ` (${v.videoWidth} x ${v.videoHeight})` : ''}`,
      `Primera lámina en ${primera ? seg(primera - lista) : '...'}. Fluidez: ${fluidez} cuadros por segundo`,
      `Láminas reconocidas: ${[...vistas].sort().join(', ') || 'ninguna'}. Veces perdida: ${perdidas}`,
    ].join('\n');
  }
  requestAnimationFrame(medir);
});
