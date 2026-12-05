/* Etiketten in de stijl van Loveli: het logo met gekleurd hartje, de productnaam in spatiërende
   kapitalen en de variant in vet en in kleur. Getekend op een canvas, zo scherp als nodig. */
import { CanvasTexture, SRGBColorSpace } from 'three';
import logoUrl from '../../img/loveli-logo.png';
import m600 from '@fontsource/montserrat/files/montserrat-latin-600-normal.woff2';
import m700 from '@fontsource/montserrat/files/montserrat-latin-700-normal.woff2';
import m800 from '@fontsource/montserrat/files/montserrat-latin-800-normal.woff2';

export const LOVELI = {
  pink: '#e2a39b',
  yellow: '#efbf3a',
  peach: '#eba182',
  red: '#c8202f',
  ink: '#1b1b1b',
};

const FONT = 'SchultheisLabel';
let logo = null;
let ready = null;

/* Lettertype en logo laden. Wacht hierop voordat je modellen met etiket maakt. */
export function loadAssets() {
  if (ready) return ready;
  const font = (src, weight) => new FontFace(FONT, `url(${src})`, { weight: String(weight) });
  ready = Promise.all([
    ...[[m600, 600], [m700, 700], [m800, 800]].map(([src, w]) => font(src, w).load().then(f => document.fonts.add(f)).catch(() => {})),
    new Promise(res => { logo = new Image(); logo.onload = res; logo.onerror = res; logo.src = logoUrl; }),
  ]);
  return ready;
}

const tinted = new Map();
function logoIn(color) {
  if (tinted.has(color)) return tinted.get(color);
  const c = document.createElement('canvas');
  c.width = logo.naturalWidth; c.height = logo.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(logo, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const [r, gg, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < d.data.length; i += 4) {
    if (d.data[i] - d.data[i + 1] > 18) { d.data[i] = r; d.data[i + 1] = gg; d.data[i + 2] = b; }
  }
  g.putImageData(d, 0, 0);
  tinted.set(color, c);
  return c;
}

function canvasFor(wM, hM, pxPerM = 16000, max = 2048) {
  let s = pxPerM;
  if (wM * s > max) s = max / wM;
  if (hM * s > max) s = Math.min(s, max / hM);
  const c = document.createElement('canvas');
  c.width = Math.round(wM * s); c.height = Math.round(hM * s);
  return { c, g: c.getContext('2d'), s };
}

function texture(c) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function spaced(g, text, x, y, size, weight, color, spacing = .16) {
  g.font = `${weight} ${size}px ${FONT}, Montserrat, Arial, sans-serif`;
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  if ('letterSpacing' in g) {
    g.letterSpacing = `${size * spacing}px`;
    // letterSpacing zet ook ruimte na de laatste letter: schuif een halve spatie terug
    g.fillText(text, x + size * spacing / 2, y);
    g.letterSpacing = '0px';
  } else {
    g.fillText(text, x, y);
  }
}

/* Het standaardetiket: logo bovenaan, daaronder productnaam en variant.
   Alle maten in meters op het product; top = afstand van de bovenrand tot het logo. */
export function loveliLabel({
  width, height, heart = LOVELI.pink, name, variant = [], variantColor = heart,
  logoWidth = .024, top = .3, nameSize = .0028, variantSize = .0026, gap = 1,
}) {
  const { c, g, s } = canvasFor(width, height);
  const cx = c.width / 2;
  const lw = logoWidth * s, lh = lw * logo.naturalHeight / logo.naturalWidth;
  let y = top * c.height;
  g.drawImage(logoIn(heart), cx - lw / 2, y, lw, lh);
  y += lh + nameSize * s * 2.4 * gap;
  if (name) {
    [].concat(name).forEach(line => { spaced(g, line, cx, y, nameSize * s, 600, LOVELI.ink, .2); y += nameSize * s * 1.55; });
    y += variantSize * s * .9 * gap;
  }
  [].concat(variant).forEach(line => { spaced(g, line, cx, y, variantSize * s, 800, variantColor, .16); y += variantSize * s * 1.45; });
  return texture(c);
}

/* Loveli.men: de merknaam groot en verticaal, van onder naar boven. */
export function loveliMenLabel({ width, height, name = 'SHAMPOO', variant = 'ROSEMARY & EUCALYPTUS' }) {
  const { c, g, s } = canvasFor(width, height);
  g.save();
  g.translate(c.width / 2, c.height * .93);
  g.rotate(-Math.PI / 2);
  const big = .0092 * s;
  g.font = `800 ${big}px ${FONT}, Montserrat, Arial, sans-serif`;
  g.fillStyle = LOVELI.ink;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('LOVELI.MEN', 0, -big * .38);
  const small = .0026 * s;
  g.font = `600 ${small}px ${FONT}, Montserrat, Arial, sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${small * .22}px`;
  g.fillText(name, 0, big * .42);
  g.font = `800 ${small}px ${FONT}, Montserrat, Arial, sans-serif`;
  g.fillStyle = LOVELI.red;
  g.fillText(variant, 0, big * .42 + small * 1.7);
  g.restore();
  return texture(c);
}

/* Rond etiket voor de bovenkant van een deksel. */
export function loveliLidLabel({ diameter, heart = LOVELI.pink, name, variant, variantColor = heart }) {
  const { c, g, s } = canvasFor(diameter, diameter);
  const cx = c.width / 2;
  const lw = diameter * .5 * s, lh = lw * logo.naturalHeight / logo.naturalWidth;
  let y = c.height * .3;
  g.drawImage(logoIn(heart), cx - lw / 2, y, lw, lh);
  y += lh + .0042 * s;
  if (name) { spaced(g, name, cx, y, .0024 * s, 600, LOVELI.ink, .22); y += .0042 * s; }
  if (variant) spaced(g, variant, cx, y, .0022 * s, 800, variantColor, .18);
  return texture(c);
}

/* Een rooster van gaatjes, voor de strooideksel van de droogshampoo. */
export function holesTexture(diameter, holes = 19) {
  const { c, g, s } = canvasFor(diameter, diameter, 12000, 1024);
  const cx = c.width / 2, r = c.width / 2;
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#3a3734';
  const hr = .0011 * s;
  const ring = (n, rad) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * rad, cx + Math.sin(a) * rad, hr, 0, Math.PI * 2); g.fill(); } };
  g.beginPath(); g.arc(cx, cx, hr, 0, Math.PI * 2); g.fill();
  ring(6, r * .28); ring(12, r * .55);
  return texture(c);
}

/* Het Schultheis-logo als etiket (voor op kam, föhn en stijltang). */
import schultheisUrl from '../../img/logo-schultheis.png';
let schultheis = null;
export function loadSchultheisLogo() {
  return new Promise(res => { schultheis = new Image(); schultheis.onload = res; schultheis.onerror = res; schultheis.src = schultheisUrl; });
}
export function schultheisLabel({ width, height, color = '#f2f2f2', grey = '#9aa1a2', logoWidth = width * .8 }) {
  const { c, g, s } = canvasFor(width, height, 24000, 2048);
  const lw = logoWidth * s, lh = lw * schultheis.naturalHeight / schultheis.naturalWidth;
  const tmp = document.createElement('canvas');
  tmp.width = schultheis.naturalWidth; tmp.height = schultheis.naturalHeight;
  const tg = tmp.getContext('2d');
  tg.drawImage(schultheis, 0, 0);
  const d = tg.getImageData(0, 0, tmp.width, tmp.height);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = hex(color), [r2, g2, b2] = hex(grey);
  for (let i = 0; i < d.data.length; i += 4) {
    const dark = d.data[i] < 80;   // 'SCHULTHEIS' is zwart, 'COIFFURES' grijs
    d.data[i] = dark ? r1 : r2; d.data[i + 1] = dark ? g1 : g2; d.data[i + 2] = dark ? b1 : b2;
  }
  tg.putImageData(d, 0, 0);
  g.drawImage(tmp, (c.width - lw) / 2, (c.height - lh) / 2, lw, lh);
  return texture(c);
}
