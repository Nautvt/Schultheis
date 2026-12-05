/* Kappersspullen. Zelfde regels als de Loveli-modellen: maten in meters, de mooiste kant naar +z. */
import {
  Group, CylinderGeometry, CircleGeometry, TorusGeometry, SphereGeometry, PlaneGeometry, TubeGeometry,
  CatmullRomCurve3, Vector3, Matrix4, Quaternion, Euler, BoxGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  lathe, parametric, shapeFrom, extrude, smoothCurve, ellipsePts, mesh, finish, mergeGeometries,
  superSweep, roundEnd, ease, easeOut, clamp01,
} from '../util.js';
import { mat } from '../materials.js';
import { schultheisLabel } from '../labels.js';

const MM = .001;
const flat = g => (g.index ? g : g);
const mm = pts => pts.map(([x, y, r]) => (r === undefined ? [x * MM, y * MM] : [x * MM, y * MM, r * MM]));

/* Band langs een middellijn, met een breedte die mag verlopen: voor schachten en haken. */
function band(center, w0, w1) {
  const left = [], right = [];
  for (let i = 0; i < center.length; i++) {
    const p = center[i], q = center[Math.min(center.length - 1, i + 1)], o = center[Math.max(0, i - 1)];
    const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * (i / (center.length - 1))) / 2;
    left.push([p[0] - dy / l * w, p[1] + dx / l * w]);
    right.push([p[0] + dy / l * w, p[1] - dx / l * w]);
  }
  return left.concat(right.reverse());
}

/* Plaats een geometrie langs een richting: van a naar b, met de y-as van de geometrie langs a-b. */
function placeAlong(geo, a, b) {
  const dir = new Vector3().subVectors(b, a);
  const len = dir.length();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  geo.applyMatrix4(new Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new Vector3(1, 1, 1)));
  return len;
}

/* ================================================================ schaar */
export function createScissors() {
  const t = 2.6 * MM, bevel = .3 * MM;
  const blade = mm([
    [-.6, -4], [-.45, 30], [-.25, 70], [-.15, 92],
    ...smoothCurve([[-.15, 92], [1.6, 86], [3.6, 66], [5.4, 40], [6.6, 18], [7.1, 4]], 6).slice(1),
  ]);
  const halfShape = ({ shank, ring, ringR, inner, ringRot, tang }) => {
    const parts = [];
    parts.push(extrude(shapeFrom(blade), t, bevel, 3, 24, false));
    parts.push(extrude(shapeFrom(mm(ellipsePts(0, 0, 7.2, 7.2, 48))), t, bevel));
    parts.push(extrude(shapeFrom(mm(band(smoothCurve(shank, 6), 7.2, 5.4))), t, bevel));
    const outer = ellipsePts(ring[0], ring[1], ringR[0], ringR[1], 64).map(([x, y]) => rot([x, y], ring, ringRot));
    const hole = ellipsePts(ring[0], ring[1], inner[0], inner[1], 64).map(([x, y]) => rot([x, y], ring, ringRot)).reverse();
    parts.push(extrude(shapeFrom(mm(outer), [mm(hole)]), t, bevel));
    if (tang) parts.push(extrude(shapeFrom(mm(band(smoothCurve(tang, 8), 4.4, 2.6))), t, bevel));
    const steel = mergeGeometries(parts.map(flat));
    const ringIn = ellipsePts(ring[0], ring[1], inner[0], inner[1], 64).map(([x, y]) => rot([x, y], ring, ringRot));
    const ringIn2 = ellipsePts(ring[0], ring[1], inner[0] - 1.3, inner[1] - 1.3, 64).map(([x, y]) => rot([x, y], ring, ringRot)).reverse();
    const insert = extrude(shapeFrom(mm(ringIn), [mm(ringIn2)]), t + .5 * MM, .3 * MM);
    return { steel, insert };
  };
  const rot = ([x, y], [cx, cy], a) => {
    const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  };
  const mirror = pts => pts.map(([x, y]) => [-x, y]);

  /* A: vingerblad met haak, B: duimblad (gespiegeld) */
  const A = halfShape({
    shank: [[0, -2], [-3, -14], [-7.5, -27], [-11.5, -37], [-13.8, -44.5]],
    ring: [-15, -54], ringR: [12, 10.4], inner: [8.8, 7.3], ringRot: -.18,
    tang: [[-24.5, -58], [-30, -66], [-31, -74], [-27.5, -79.5]],
  });
  const bladeB = mirror(blade).reverse();
  const B = (() => {
    const parts = [
      extrude(shapeFrom(bladeB), t, bevel, 3, 24, false),
      extrude(shapeFrom(mm(ellipsePts(0, 0, 7.2, 7.2, 48))), t, bevel),
      extrude(shapeFrom(mm(band(smoothCurve([[0, -2], [3, -12], [6.5, -22], [10.4, -32.6]], 6), 7.2, 5.4))), t, bevel),
    ];
    const ring = [12.5, -41], rr = [10.6, 9.4], inn = [7.7, 6.6], ra = .26;
    const outer = ellipsePts(ring[0], ring[1], rr[0], rr[1], 64).map(p => rot(p, ring, ra));
    const hole = ellipsePts(ring[0], ring[1], inn[0], inn[1], 64).map(p => rot(p, ring, ra)).reverse();
    parts.push(extrude(shapeFrom(mm(outer), [mm(hole)]), t, bevel));
    const steel = mergeGeometries(parts.map(flat));
    const i1 = ellipsePts(ring[0], ring[1], inn[0], inn[1], 64).map(p => rot(p, ring, ra));
    const i2 = ellipsePts(ring[0], ring[1], inn[0] - 1.3, inn[1] - 1.3, 64).map(p => rot(p, ring, ra)).reverse();
    return { steel, insert: extrude(shapeFrom(mm(i1), [mm(i2)]), t + .5 * MM, .3 * MM) };
  })();

  const g = new Group();
  const halfA = new Group(); halfA.name = 'bladeA';
  halfA.add(mesh(A.steel, mat.steel(), 'steelA'), mesh(A.insert, mat.rubber(), 'insertA'));
  halfA.position.z = -t / 2 - .05 * MM;
  const halfB = new Group(); halfB.name = 'bladeB';
  halfB.add(mesh(B.steel, mat.steel(), 'steelB'), mesh(B.insert, mat.rubber(), 'insertB'));
  halfB.position.z = t / 2 + .05 * MM;
  const screw = mesh(lathe([[0, -t * 1.25], [3.4 * MM, -t * 1.25, .5 * MM], [3.4 * MM, t * 1.25, .6 * MM], [0, t * 1.3]], 48), mat.chrome(), 'screw');
  screw.rotation.x = Math.PI / 2;
  const slot = mesh(new BoxGeometry(5 * MM, .7 * MM, .6 * MM), mat.black(), 'slot');
  slot.position.z = t * 1.28;
  g.add(halfA, halfB, screw, slot);
  return finish(g, {
    id: 'salon-schaar', name: 'Kappersschaar', category: 'salon', size: '6 inch',
    pose: { label: 'Open', apply: v => { const a = ease(v) * .34; halfA.rotation.z = -a / 2; halfB.rotation.z = a / 2; } },
    view: { yaw: .25, pitch: .08 },
  });
}

/* ================================================================ kam */
export function createComb() {
  const L = 180, spineH = 9, teeth = 16, depth = 3.6;
  const parts = [];
  const spine = shapeFrom(mm([
    ...ellipsePts(-L / 2 + 3, 0, 3, spineH / 2, 16, Math.PI / 2, Math.PI * 1.5),
    ...ellipsePts(L / 2 - 3, 0, 3, spineH / 2, 16, -Math.PI / 2, Math.PI / 2),
  ]));
  parts.push(extrude(spine, depth * MM, .5 * MM));
  const tooth = (x, w, len) => {
    const tipY = -spineH / 2 - len + w * .4;
    const tip = ellipsePts(x, tipY, w * .38, w * .45, 10, 0, -Math.PI);
    return shapeFrom(mm([[x - w / 2, -spineH / 2 + .5], [x + w / 2, -spineH / 2 + .5], ...tip, [x - w * .38, tipY]]));
  };
  for (let x = -L / 2 + 4; x < -1; x += 1.15) parts.push(extrude(tooth(x, .62, teeth), (depth - .6) * MM, .15 * MM, 1, 6));
  for (let x = 1.6; x < L / 2 - 3; x += 2.1) parts.push(extrude(tooth(x, 1.1, teeth), (depth - .5) * MM, .2 * MM, 1, 6));
  const g = new Group();
  const body = mesh(mergeGeometries(parts.map(flat)), mat.carbon(), 'comb');
  const logoW = .06, logoH = .0072;
  const logo = mesh(new PlaneGeometry(logoW, logoH), mat.label(schultheisLabel({ width: logoW, height: logoH })), 'logo');
  logo.position.set(.04, 0, depth / 2 * MM + .00012);
  g.add(body, logo);
  return finish(g, { id: 'salon-kam', name: 'Knipkam', category: 'salon', size: '18 cm', view: { yaw: .2, pitch: .12 } });
}

/* ================================================================ ronde borstel */
export function createRoundBrush() {
  const g = new Group();
  const handle = mesh(lathe(mm([
    [0, 0], [6.5, 0, 6], [10.5, 38, 30], [8.6, 84, 30], [11, 108, 6], [11, 111], [0, 111],
  ]), 72), mat.softTouch(), 'handle');
  const grip = mesh(lathe(mm([[0, 20], [10.2, 20, 1], [10.7, 32, 6], [10.4, 52, 1], [0, 52]]), 72), mat.moss(), 'grip');
  const ferrule = mesh(lathe(mm([[0, 110], [11.6, 110, .8], [11.6, 119, .8], [0, 119]]), 72), mat.chrome(), 'ferrule');
  const barrel = mesh(lathe(mm([[0, 118], [15, 118], [15, 222, 4], [12, 228, 4], [0, 229]]), 72), mat.ceramic(), 'barrel');
  /* plukjes haar: rijen rondom de cilinder, om en om verspringend */
  const rows = 23, per = 18;
  const bristles = mesh(mergeGeometries(fixedTufts(rows, per)), mat.bristle(), 'bristles');
  g.add(handle, grip, ferrule, barrel, bristles);
  return finish(g, { id: 'salon-ronde-borstel', name: 'Ronde borstel', category: 'salon', size: '23 cm' });
}

function fixedTufts(rows, per) {
  const out = [];
  for (let j = 0; j < rows; j++) {
    const y = (124 + j * 4.3) * MM;
    for (let i = 0; i < per; i++) {
      const a = (i + (j % 2) * .5) / per * Math.PI * 2;
      const dir = new Vector3(Math.sin(a), 0, Math.cos(a));
      const a0 = dir.clone().multiplyScalar(14.5 * MM).setY(y), a1 = dir.clone().multiplyScalar(26.2 * MM).setY(y);
      const len = a0.distanceTo(a1);
      const geo = new CylinderGeometry(.5 * MM, .85 * MM, len, 6, 1, true);
      placeAlong(geo, a0, a1);
      out.push(geo);
      const tip = new SphereGeometry(1.1 * MM, 8, 6);
      tip.translate(a1.x, a1.y, a1.z);
      out.push(tip);
    }
  }
  return out;
}

/* ================================================================ paddle-borstel */
export function createPaddleBrush() {
  const g = new Group();
  const outline = mm([
    ...smoothCurve([[-11, 0], [-12.5, 40], [-11, 90], [-14, 110], [-30, 128], [-40, 150], [-40, 205], [-30, 232], [0, 240],
      [30, 232], [40, 205], [40, 150], [30, 128], [14, 110], [11, 90], [12.5, 40], [11, 0], [0, -4]], 8, true),
  ]);
  const body = mesh(extrude(shapeFrom(outline), 13 * MM, 3.5 * MM, 4), mat.moss(), 'body');
  const pad = mesh(new RoundedBoxGeometry(64 * MM, 98 * MM, 4 * MM, 4, 14 * MM), mat.rubber(), 'cushion');
  pad.position.set(0, 186 * MM, 6.2 * MM);
  const pins = [];
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 7; c++) {
      const x = (c - 3) * 8 * MM + (r % 2 ? 4 * MM : 0);
      if (Math.abs(x) > 27 * MM) continue;
      const y = (144 + r * 7.6) * MM;
      const pin = new CylinderGeometry(.65 * MM, .65 * MM, 12 * MM, 8, 1, true);
      pin.rotateX(Math.PI / 2); pin.translate(x, y, 14 * MM);
      const ball = new SphereGeometry(1.45 * MM, 12, 8); ball.translate(x, y, 20.3 * MM);
      pins.push(pin, ball);
    }
  }
  const logoW = .07, logoH = .009;
  const logo = mesh(new PlaneGeometry(logoW, logoH), mat.label(schultheisLabel({ width: logoW, height: logoH })), 'logo');
  logo.rotation.z = Math.PI / 2; logo.rotation.y = Math.PI;
  logo.position.set(0, .06, -6.5 * MM - .00012);
  g.add(body, pad, mesh(mergeGeometries(pins), mat.black(), 'pins'), logo);
  return finish(g, { id: 'salon-paddle-borstel', name: 'Paddle-borstel', category: 'salon', size: '24 cm' });
}

/* ================================================================ föhn */
export function createHairDryer() {
  const g = new Group();
  const body = new Group(); body.name = 'body';
  const shell = mesh(lathe(mm([
    [0, 4], [33, 4, 2], [36, 0, 2], [40.5, 9, 10], [41, 44, 30], [35, 150, 4], [35, 152], [0, 152],
  ]), 96), mat.black(), 'shell');
  const grille = mesh(new CircleGeometry(33 * MM, 64), mat.softTouch(), 'grille');
  grille.rotation.x = Math.PI / 2; grille.position.y = 4.5 * MM;
  const rings = [10, 18, 26].map(r => { const tr = new TorusGeometry(r * MM, 1.2 * MM, 8, 64); tr.rotateX(Math.PI / 2); tr.translate(0, 4 * MM, 0); return tr; });
  const ring = mesh(lathe(mm([[0, 150], [35.6, 150, .6], [35.6, 159, .6], [0, 159]]), 96), mat.chrome(), 'ring');
  const nose = mesh(lathe(mm([[0, 158], [33, 158], [31.5, 170, 2], [0, 171]]), 96), mat.black(), 'nose');
  /* mondstuk: van rond naar een platte spleet */
  const n0 = 170 * MM, nLen = 62 * MM;
  const nozzle = mesh(parametric((u, v, t) => {
    const th = (u - .5) * Math.PI * 2;
    const e = ease(v);
    const a = (30 + (37 - 30) * e) * MM, b = (30 + (7 - 30) * e) * MM;
    const pw = 2 / (2 + 2.5 * e);
    const s = Math.sin(th), c = Math.cos(th);
    return t.set(Math.sign(s) * Math.pow(Math.abs(s), pw) * a, n0 + v * nLen, Math.sign(c) * Math.pow(Math.abs(c), pw) * b);
  }, 96, 30, { closedU: true }), mat.black(), 'nozzle');
  const slot = mesh(new RoundedBoxGeometry(70 * MM, 1 * MM, 10 * MM, 2, .9 * MM), mat.softTouch(), 'slot');
  slot.position.y = n0 + nLen;
  body.add(shell, grille, mesh(mergeGeometries(rings), mat.blackGloss(), 'grilleRings'), ring, nose, nozzle, slot);
  body.rotation.z = -Math.PI / 2;    // de as van de föhn ligt langs x, mondstuk naar rechts
  body.rotation.y = 0;

  /* handvat: wijst naar beneden en staat onderaan iets naar achteren */
  const handle = new Group(); handle.name = 'handle';
  const hGeo = lathe(mm([[0, -116], [16.5, -112, 12], [15.5, -60, 40], [14, 0, 10], [0, 0]]), 64);
  hGeo.scale(1, 1, .82);
  const switchA = mesh(new RoundedBoxGeometry(4 * MM, 16 * MM, 7 * MM, 3, 1.8 * MM), mat.moss(), 'switch');
  switchA.position.set(15.2 * MM, -34 * MM, 0);
  const switchB = mesh(new RoundedBoxGeometry(3.6 * MM, 10 * MM, 6 * MM, 3, 1.6 * MM), mat.chrome(), 'cool');
  switchB.position.set(15.4 * MM, -54 * MM, 0);
  const loop = mesh(new TorusGeometry(5.5 * MM, 1.5 * MM, 10, 32), mat.blackGloss(), 'loop');
  loop.position.set(-10 * MM, -118 * MM, 0);
  const relief = mesh(lathe(mm([[0, -131], [3, -130, 2], [5.2, -114], [0, -114]]), 32), mat.rubber(), 'strainRelief');
  const cable = mesh(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(0, -.128, 0), new Vector3(.002, -.15, .006), new Vector3(.016, -.172, .018), new Vector3(.055, -.184, .026),
  ]), 40, 2.6 * MM, 10), mat.rubber(), 'cable');
  handle.add(mesh(hGeo, mat.black(), 'grip'), switchA, switchB, loop, relief, cable);
  handle.position.set(.074, -.006, 0);
  handle.rotation.z = -.14;
  g.add(body, handle);
  return finish(g, { id: 'salon-fohn', name: 'Föhn', category: 'salon', size: '23 cm', view: { yaw: .3, pitch: .1 } });
}

/* ================================================================ stijltang */
export function createFlatIron() {
  const L = .27;
  const g = new Group();
  const arm = side => {
    const a = new Group(); a.name = side > 0 ? 'armFront' : 'armBack';
    const w = v => (13 + 4.5 * ease(clamp01((v - .05) / .3))) * MM * roundEnd(v, .002, .045);
    const d = v => 7.2 * MM * roundEnd(v, .002, .03);
    const geo = superSweep(L, w, d, { n: 3.4, vSeg: 120 });
    geo.translate(0, 0, side * 7.4 * MM);
    a.add(mesh(geo, mat.black(), 'shell'));
    const plate = mesh(new RoundedBoxGeometry(24 * MM, 105 * MM, 1.6 * MM, 2, .5 * MM), mat.ceramic(), 'plate');
    plate.position.set(0, .195, side * .45 * MM);
    a.add(plate);
    return a;
  };
  const front = arm(1), back = arm(-1);
  const hinge = mesh(new CylinderGeometry(8.5 * MM, 8.5 * MM, 30 * MM, 48), mat.chrome(), 'hinge');
  hinge.rotation.z = Math.PI / 2; hinge.position.y = 9 * MM;
  const swivel = mesh(lathe(mm([[0, 0], [6.5, 0, 2], [6.5, 9], [4, 22, 4], [3, 30], [0, 30]]), 32), mat.rubber(), 'swivel');
  swivel.rotation.x = Math.PI; swivel.position.y = 2 * MM;
  const cable = mesh(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(0, -.026, 0), new Vector3(0, -.05, .004), new Vector3(.018, -.075, .016), new Vector3(.055, -.085, .02),
  ]), 40, 2.4 * MM, 10), mat.rubber(), 'cable');
  /* bediening en logo op de voorkant */
  const screen = mesh(new RoundedBoxGeometry(14 * MM, 22 * MM, 1.2 * MM, 2, .5 * MM), mat.blackGloss(), 'display');
  screen.position.set(0, .07, 14.6 * MM);
  const led = mesh(new CircleGeometry(1.1 * MM, 20), mat.led(), 'led');
  led.position.set(0, .084, 15.3 * MM);
  const btn = mesh(new RoundedBoxGeometry(9 * MM, 6 * MM, 2 * MM, 2, .9 * MM), mat.moss(), 'button');
  btn.position.set(0, .052, 14.8 * MM);
  const logoW = .07, logoH = .0085;
  const logo = mesh(new PlaneGeometry(logoW, logoH), mat.label(schultheisLabel({ width: logoW, height: logoH })), 'logo');
  logo.rotation.z = Math.PI / 2; logo.position.set(0, .15, 14.75 * MM);
  front.add(screen, led, btn, logo);
  const pivotF = new Group(); pivotF.name = 'armFrontHinge'; pivotF.add(front); pivotF.position.y = 9 * MM; front.position.y = -9 * MM;
  const pivotB = new Group(); pivotB.name = 'armBackHinge'; pivotB.add(back); pivotB.position.y = 9 * MM; back.position.y = -9 * MM;
  g.add(pivotF, pivotB, hinge, swivel, cable);
  return finish(g, {
    id: 'salon-stijltang', name: 'Stijltang', category: 'salon', size: '27 cm',
    pose: { label: 'Open', apply: v => { const a = ease(v) * .14; pivotF.rotation.x = a; pivotB.rotation.x = -a; } },
    view: { yaw: .55, pitch: .1 },
  });
}

/* ================================================================ tondeuse */
export function createClipper() {
  const g = new Group();
  const H = .15;
  const w = v => (19 + 4 * ease(v)) * MM * roundEnd(v, .06, .02);
  const d = v => (16 + 1.5 * ease(v)) * MM * roundEnd(v, .06, .02);
  const lower = mesh(superSweep(H, w, d, { n: 3, vSeg: 100 }), mat.softTouch(), 'body');
  const superPts = (a, b, steps = 72) => Array.from({ length: steps }, (_, i) => {
    const th = i / steps * Math.PI * 2, s = Math.sin(th), c = Math.cos(th), p = 2 / 3;
    return [Math.sign(c) * Math.pow(Math.abs(c), p) * a, Math.sign(s) * Math.pow(Math.abs(s), p) * b];
  });
  const bandGeo = extrude(shapeFrom(superPts(23.6 * MM, 18.1 * MM), [superPts(21.5 * MM, 16.2 * MM).reverse()]), 12 * MM, .9 * MM, 3);
  bandGeo.rotateX(Math.PI / 2); bandGeo.translate(0, .114, 0);
  const band = mesh(bandGeo, mat.moss(), 'band');
  const head = mesh(new RoundedBoxGeometry(48 * MM, 16 * MM, 30 * MM, 3, 4 * MM), mat.blackGloss(), 'head');
  head.position.set(0, H + 4 * MM, -1 * MM);
  /* vast mes met tanden, iets naar voren gekanteld */
  const teeth = [];
  for (let i = 0; i < 31; i++) {
    const x = (i - 15) * 1.48 * MM;
    const tooth = shapeFrom(mm([[-.55, 0], [.55, 0], [.4, 5.2], [0, 6], [-.4, 5.2]]));
    const tg = extrude(tooth, 1.4 * MM, .2 * MM, 1, 4);
    tg.translate(x, 0, 0);
    teeth.push(tg);
  }
  const bladePlate = new RoundedBoxGeometry(48 * MM, 9 * MM, 1.6 * MM, 2, .5 * MM);
  bladePlate.translate(0, -4 * MM, 0);
  const blade = mesh(mergeGeometries([bladePlate, ...teeth].map(flat)), mat.chrome(), 'blade');
  blade.position.set(0, H + 12 * MM, 8 * MM);
  blade.rotation.x = -.25;
  const ceramic = mesh(new RoundedBoxGeometry(44 * MM, 7 * MM, 1.4 * MM, 2, .4 * MM), mat.ceramic(), 'cutter');
  ceramic.position.set(0, H + 11 * MM, 6 * MM); ceramic.rotation.x = -.25;
  const slider = mesh(new RoundedBoxGeometry(9 * MM, 16 * MM, 3 * MM, 3, 1.4 * MM), mat.chrome(), 'switch');
  slider.position.set(0, .085, 17.6 * MM);
  const led = mesh(new CircleGeometry(.9 * MM, 16), mat.led(), 'led');
  led.position.set(0, .07, 17.4 * MM);
  g.add(lower, band, head, blade, ceramic, slider, led);
  return finish(g, { id: 'salon-tondeuse', name: 'Tondeuse', category: 'salon', size: '17 cm' });
}

/* ================================================================ waterverstuiver */
export function createSprayBottle() {
  const g = new Group();
  const bottle = mesh(lathe(mm([[0, 0], [29, 0, 5], [29, 140, 26], [11, 160, 2], [11, 168], [0, 168]]), 96), mat.aluminium(), 'bottle');
  const collar = mesh(lathe(mm([[0, 160], [14.5, 160, .8], [14.5, 175, .8], [0, 175]]), 48), mat.black(), 'collar');
  const ribs = [];
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * Math.PI * 2;
    const r = new BoxGeometry(1.2 * MM, 13 * MM, 1 * MM);
    r.rotateY(a); r.translate(Math.sin(a) * 14.6 * MM, 167.5 * MM, Math.cos(a) * 14.6 * MM);
    ribs.push(r);
  }
  const head = mesh(new RoundedBoxGeometry(24 * MM, 30 * MM, 64 * MM, 4, 7 * MM), mat.black(), 'head');
  head.position.set(0, 189 * MM, 16 * MM);
  const nozzle = mesh(lathe(mm([[0, 0], [6.4, 0, .8], [6.4, 8, 1], [4, 10, .5], [1.2, 10.5], [0, 10.5]]), 6), mat.blackGloss(), 'nozzle');
  nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, 192 * MM, 47.5 * MM);
  const trigger = new Group(); trigger.name = 'trigger';
  const trig = mesh(extrude(shapeFrom(mm(smoothCurve([[0, 0], [5, -12], [7, -30], [4, -46], [-3, -52], [-6, -48], [-2, -30], [-3, -12], [-6, 0]], 6, true))), 15 * MM, 2 * MM), mat.black(), 'lever');
  trig.rotation.y = -Math.PI / 2;
  trigger.add(trig);
  trigger.position.set(0, 176 * MM, 38 * MM);
  g.add(bottle, collar, mesh(mergeGeometries(ribs), mat.black(), 'ribs'), head, nozzle, trigger);
  return finish(g, {
    id: 'salon-spuitfles', name: 'Waterverstuiver', category: 'salon', size: '300 ml',
    pose: { label: 'Trekker in', apply: v => { trigger.rotation.x = ease(v) * .3; } },
  });
}

/* ================================================================ handspiegel */
export function createHandMirror() {
  const g = new Group();
  const R = .08;
  const head = new Group(); head.name = 'head';
  const back = mesh(lathe([[0, -.007], [R - .004, -.007, .004], [R + .002, -.002, .003], [R + .002, .004, .002], [R - .003, .005], [0, .005]], 128), mat.black(), 'frame');
  back.rotation.x = Math.PI / 2;
  const glass = mesh(new CircleGeometry(R - .0035, 128), mat.mirror(), 'mirror');
  glass.position.z = .0051;
  const ring = mesh(new TorusGeometry(R - .0028, .0011, 12, 128), mat.chrome(), 'bezel');
  ring.position.z = .0052;
  head.add(back, glass, ring);
  head.position.y = .186;
  const handle = mesh(lathe([[0, 0], [.0082, 0, .006], [.0108, .06, .1], [.0125, .095, .02], [.0125, .112], [0, .112]], 64), mat.black(), 'handle');
  handle.geometry.scale(1, 1, .72);
  const ferrule = mesh(lathe([[0, .108], [.0132, .108, .0007], [.0132, .116, .0007], [0, .116]], 64), mat.chrome(), 'ferrule');
  ferrule.geometry.scale(1, 1, .75);
  const logoW = .07, logoH = .0085;
  const logo = mesh(new PlaneGeometry(logoW, logoH), mat.label(schultheisLabel({ width: logoW, height: logoH })), 'logo');
  logo.rotation.y = Math.PI; logo.position.set(0, .186, -.0071);
  g.add(head, handle, ferrule, logo);
  return finish(g, { id: 'salon-handspiegel', name: 'Handspiegel', category: 'salon', size: '25 cm', view: { yaw: .4, pitch: .1 } });
}

/* ================================================================ verfkom met kwast */
export function createTintBowl() {
  const g = new Group();
  const bowl = mesh(lathe(mm([
    [0, 3], [46, 3, 2], [48, 0, 1], [52, 6, 4], [68, 56, 3], [70, 58, 1.5], [70, 60, 1.5], [66, 60, 1], [64, 56, 2], [47, 9, 6], [0, 9],
  ]), 128), mat.black(), 'bowl');
  const base = mesh(lathe(mm([[0, 0], [47, 0, 1], [47, 4, 1], [0, 4]]), 96), mat.rubber(), 'foot');
  /* verf: een romig oppervlak met een paar golfjes */
  const dye = mesh(parametric((u, v, t) => {
    const a = u * Math.PI * 2, r = v * 56.8 * MM;
    const h = 31 * MM + Math.sin(a * 3 + v * 6) * .9 * MM * v + Math.cos(a * 5 - v * 4) * .5 * MM * v;
    return t.set(Math.sin(a) * r, h, Math.cos(a) * r);
  }, 96, 24, { closedU: true, flip: true }), mat.dye(), 'dye');
  const brush = new Group(); brush.name = 'brush';
  const handleShape = shapeFrom(mm(smoothCurve([[-7, 0], [-6, 60], [-4.5, 130], [-1.5, 190], [0, 205], [1.5, 190], [4.5, 130], [6, 60], [7, 0], [0, -1]], 6, true)));
  const handle = mesh(extrude(handleShape, 5 * MM, 1.4 * MM), mat.black(), 'handle');
  const ferrule = mesh(new RoundedBoxGeometry(22 * MM, 10 * MM, 9 * MM, 3, 2 * MM), mat.moss(), 'ferrule');
  ferrule.position.y = -3 * MM;
  const bristles = mesh(extrude(shapeFrom(mm([[-11, 0], [11, 0], [12.5, -18], [9, -27], [0, -29], [-9, -27], [-12.5, -18]])), 7.5 * MM, 1.8 * MM), mat.bristleLight(), 'bristles');
  bristles.position.y = -6 * MM;
  const dyeTip = mesh(extrude(shapeFrom(mm([[-12.4, -18], [12.4, -18], [9, -27], [0, -29.4], [-9, -27]])), 8.1 * MM, 1.9 * MM), mat.dye(), 'dyeTip');
  dyeTip.position.y = -6 * MM;
  brush.add(handle, ferrule, bristles, dyeTip);
  brush.rotation.order = 'YXZ';
  brush.position.set(.014, .047, .012);
  brush.rotation.set(0, -.75, .78);
  const rest = { p: brush.position.clone(), r: brush.rotation.clone() };
  g.add(base, bowl, dye, brush);
  return finish(g, {
    id: 'salon-verfkom', name: 'Verfkom met kwast', category: 'salon', size: 'Ø 14 cm',
    pose: { label: 'Kwast eruit', apply: v => { const e = ease(v); brush.position.set(rest.p.x - e * .02, rest.p.y + e * .075, rest.p.z + e * .03); brush.rotation.set(rest.r.x, rest.r.y + e * .5, rest.r.z - e * .55); } },
    view: { yaw: .45, pitch: .5 },
  });
}

/* ================================================================ sectieklem */
export function createSectionClip() {
  const g = new Group();
  const W = 12;   // dikte in mm
  const jaw = side => {
    const j = new Group(); j.name = side > 0 ? 'jawTop' : 'jawBottom';
    /* buitenrand van het drukvlak achter tot de punt voor, dan de binnenrand terug */
    const outer = smoothCurve([[-34, 17], [-22, 13.5], [-8, 8.6], [6, 6.6], [30, 5.2], [60, 3.2], [84, 1.2]], 8);
    const inner = smoothCurve([[86, .25], [60, .25], [30, .25], [6, .6], [-6, 2.2], [-20, 6.5], [-33, 11.5]], 8);
    const tip = [[86, .7]];
    const tail = [[-35.5, 14.3]];
    const pts = [...outer, ...tip, ...inner, ...tail].map(([x, y]) => [x * MM, side * y * MM]);
    j.add(mesh(extrude(shapeFrom(pts), W * MM, 1.3 * MM, 3), mat.black(), 'jaw'));
    /* ribbels op het drukvlak, voor grip */
    const ribs = [];
    for (let k = 0; k < 6; k++) {
      const x = -30 + k * 4.2, y = 11.6 + (x + 30) * -.24;
      const r = new RoundedBoxGeometry(1.6 * MM, 4.2 * MM, (W + .6) * MM, 2, .6 * MM);
      r.rotateZ(side * -.28); r.translate(x * MM, side * (y + 1) * MM, 0);
      ribs.push(r);
    }
    j.add(mesh(mergeGeometries(ribs), mat.moss(), 'grip'));
    /* tandjes op de binnenkant van de bek */
    const teeth = [];
    for (let x = 12; x < 82; x += 3.1) {
      const tooth = new BoxGeometry(1.1 * MM, 1.3 * MM, (W - 3) * MM);
      tooth.translate(x * MM, side * .75 * MM, 0);
      teeth.push(tooth);
    }
    j.add(mesh(mergeGeometries(teeth), mat.blackGloss(), 'teeth'));
    return j;
  };
  const top = jaw(1), bottom = jaw(-1);
  /* veer en scharnierpen */
  const coil = new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => {
    const a = i / 89 * Math.PI * 2 * 6;
    return new Vector3(Math.cos(a) * 3.4 * MM, Math.sin(a) * 3.4 * MM, (i / 89 - .5) * (W + 1) * MM);
  })), 300, .6 * MM, 8);
  const spring = mesh(coil, mat.steel(), 'spring');
  const pin = mesh(new CylinderGeometry(1.3 * MM, 1.3 * MM, (W + 4) * MM, 16), mat.steel(), 'pin');
  pin.rotation.x = Math.PI / 2;
  const pivotTop = new Group(); pivotTop.name = 'jawTopHinge'; pivotTop.add(top);
  const pivotBottom = new Group(); pivotBottom.name = 'jawBottomHinge'; pivotBottom.add(bottom);
  g.add(pivotTop, pivotBottom, spring, pin);
  return finish(g, {
    id: 'salon-sectieklem', name: 'Sectieklem', category: 'salon', size: '12 cm',
    pose: { label: 'Open', apply: v => { const a = ease(v) * .3; pivotTop.rotation.z = a; pivotBottom.rotation.z = -a; } },
    view: { yaw: .3, pitch: .1 },
  });
}

/* ================================================================ kappersstoel */
export function createSalonChair() {
  const g = new Group();
  /* vaste onderkant: voet, kolomhuis, balg en pomppedaal */
  const base = mesh(lathe([[0, 0], [.28, 0, .006], [.28, .012, .008], [.255, .026, .03], [.06, .03], [0, .031]], 128), mat.chrome(), 'base');
  const housing = mesh(lathe([[0, .028], [.047, .028, .004], [.047, .112, .004], [0, .112]], 64), mat.chrome(), 'housing');
  const bellowsPts = [[0, .11]];
  for (let k = 0; k <= 10; k++) bellowsPts.push([k % 2 ? .041 : .049, .11 + k * .0145]);
  bellowsPts.push([0, .255]);
  const bellows = mesh(lathe(bellowsPts, 64), mat.rubber(), 'bellows');
  const pedalCurve = new CatmullRomCurve3([new Vector3(.03, .075, .03), new Vector3(.09, .07, .1), new Vector3(.13, .055, .17), new Vector3(.15, .05, .21)]);
  const pedal = mesh(new TubeGeometry(pedalCurve, 32, .008, 12), mat.chrome(), 'pedal');
  const pad = mesh(new RoundedBoxGeometry(.07, .014, .04, 3, .006), mat.rubber(), 'pedalPad');
  pad.position.set(.155, .05, .215); pad.rotation.y = -.5;

  /* bovenkant: alles wat meedraait en omhoog gaat */
  const top = new Group(); top.name = 'seat';
  /* lang genoeg dat hij ook in de hoogste stand nog in de balg steekt */
  const column = mesh(new CylinderGeometry(.034, .034, .33, 48), mat.chrome(), 'column');
  column.position.y = .275;
  const plate = mesh(new RoundedBoxGeometry(.4, .03, .38, 3, .012), mat.blackGloss(), 'seatPlate');
  plate.position.y = .445;
  const cushion = mesh(new RoundedBoxGeometry(.52, .12, .5, 6, .05), mat.leather(), 'cushion');
  cushion.position.set(0, .515, .02);
  const piping = mesh(new RoundedBoxGeometry(.526, .007, .506, 6, .0035), mat.blackGloss(), 'piping');
  piping.position.set(0, .515, .02);

  const back = new Group(); back.name = 'backrest';
  const outline = smoothCurve([[-.21, 0], [-.236, .24], [-.234, .42], [-.19, .5], [0, .516], [.19, .5], [.234, .42], [.236, .24], [.21, 0], [0, -.012]], 8, true);
  const backCushion = mesh(extrude(shapeFrom(outline), .085, .028, 5), mat.leather(), 'backCushion');
  const shell = mesh(extrude(shapeFrom(outline.map(([x, y]) => [x * .96, y * .97 + .006])), .03, .01, 3), mat.blackGloss(), 'backShell');
  shell.position.z = -.05;
  const grooves = [.16, .26, .36].map(y => { const b = new RoundedBoxGeometry(.38, .005, .004, 2, .002); b.translate(0, y, .0425); return b; });
  back.add(backCushion, shell, mesh(mergeGeometries(grooves), mat.blackGloss(), 'stitching'));
  back.position.set(0, .585, -.235);
  back.rotation.x = -.14;
  const struts = [-1, 1].map(s => { const b = new RoundedBoxGeometry(.04, .3, .014, 2, .005); b.rotateX(-.14); b.translate(s * .12, .62, -.3); return b; });

  const arms = [];
  for (const s of [-1, 1]) {
    const curve = new CatmullRomCurve3([
      new Vector3(s * .29, .47, -.19), new Vector3(s * .292, .62, -.18), new Vector3(s * .294, .668, -.1),
      new Vector3(s * .294, .672, .12), new Vector3(s * .292, .62, .21), new Vector3(s * .29, .47, .22),
    ]);
    arms.push(mesh(new TubeGeometry(curve, 64, .011, 14), mat.chrome(), 'armFrame'));
    const armPad = mesh(new RoundedBoxGeometry(.058, .03, .34, 4, .014), mat.leather(), 'armPad');
    armPad.position.set(s * .294, .69, .01);
    arms.push(armPad);
  }
  const footCurve = new CatmullRomCurve3([
    new Vector3(-.16, .455, .24), new Vector3(-.175, .25, .32), new Vector3(-.12, .19, .36), new Vector3(0, .185, .37),
    new Vector3(.12, .19, .36), new Vector3(.175, .25, .32), new Vector3(.16, .455, .24),
  ]);
  const foot = mesh(new TubeGeometry(footCurve, 80, .012, 14), mat.chrome(), 'footrest');
  const tread = mesh(new CylinderGeometry(.019, .019, .2, 32), mat.rubber(), 'footTread');
  tread.rotation.z = Math.PI / 2; tread.position.set(0, .186, .369);

  top.add(column, plate, cushion, piping, back, mesh(mergeGeometries(struts), mat.chrome(), 'struts'), ...arms, foot, tread);
  g.add(base, housing, bellows, pedal, pad, top);
  return finish(g, {
    id: 'salon-kappersstoel', name: 'Kappersstoel', category: 'salon', size: '95 cm',
    pose: { label: 'Omhoog en draaien', apply: v => { const e = ease(v); top.position.y = e * .09; top.rotation.y = e * .9; } },
    view: { yaw: .6, pitch: .2 },
  });
}
