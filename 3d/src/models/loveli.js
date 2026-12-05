/* Loveli-producten, gemodelleerd naar de echte verpakkingen: wit, mat, rond.
   Elk model staat rechtop, het etiket kijkt naar +z, maten in meters. */
import { Group, CylinderGeometry, CircleGeometry, Vector3 } from 'three';
import { lathe, labelCylinder, parametric, mesh, finish, ease, easeOut, clamp01 } from '../util.js';
import { mat } from '../materials.js';
import { loveliLabel, loveliMenLabel, loveliLidLabel, holesTexture, LOVELI } from '../labels.js';

const LABEL_GAP = .00015;   // zo ver staat het etiket van de verpakking, tegen flikkeren

function cylLabel(texture, radius, arc, height, y) {
  return mesh(labelCylinder(radius + LABEL_GAP, height, arc, y), mat.label(texture), 'label');
}

/* Een holle dop: binnenwand, rand, buitenwand en bovenkant in één profiel. */
function capProfile(r, y0, y1, { wall = .0011, edge = .0006, top = .002 } = {}) {
  return [
    [0, y1 - wall], [r - wall, y1 - wall, .0004], [r - wall, y0], [r, y0], [r, y0 + edge * .5, edge * .5],
    [r, y1, top], [0, y1],
  ];
}

/* ---------------------------------------------------------------- deodorant */
export function createDeodorant({ heart = LOVELI.pink, scent = ['APPLE', 'BLOSSOM'] } = {}) {
  const R = .0222, ring = .0131, seam = .0652, H = .0999;
  const g = new Group();
  const body = mesh(lathe([
    [0, 0], [R, 0, .0016], [R, ring - .0004], [R - .0005, ring], [R, ring + .0004], [R, seam - .0005, .0004], [R - .0012, seam], [0, seam],
  ]), mat.packaging(), 'body');
  const stick = mesh(lathe([[0, seam], [R - .0028, seam], [R - .0028, seam + .009, .004], [0, seam + .0125]]), mat.packagingGloss(), 'stick');
  stick.material = stick.material.clone(); stick.material.color.set(0xefe7d6); stick.material.name = 'deoStick';
  const cap = mesh(lathe(capProfile(R, seam + .0003, H, { top: .0024 })), mat.packaging(), 'cap');
  const label = cylLabel(loveliLabel({
    width: R * 2.4, height: .042, heart, name: 'DEODORANT', variant: scent, logoWidth: .025, top: .2, nameSize: .0027, variantSize: .0025,
  }), R, 2.4, .042, (ring + seam) / 2);
  const capPivot = new Group(); capPivot.name = 'capPivot';
  capPivot.add(cap);
  g.add(body, stick, label, capPivot);
  return finish(g, {
    id: 'loveli-deodorant', name: 'Deodorant', category: 'loveli', size: '75 ml',
    pose: { label: 'Dop eraf', apply: t => { const e = easeOut(t); capPivot.position.set(0, e * .034, e * .004); capPivot.rotation.x = -e * .22; } },
  });
}

/* ---------------------------------------------------------------- flesje met klepdop */
function bottle({ labelTexture, labelArc = 2.1, id, name, size }) {
  const R = .0255, neck = .0125, top = .1352;
  const g = new Group();
  const body = mesh(lathe([
    [0, 0], [R, 0, .005], [R, .127, .014], [neck, .1335, .002], [neck, top], [0, top],
  ]), mat.packaging(), 'body');
  const cr = .0158, split = .1512, capTop = .1598;
  const base = mesh(lathe([[0, top - .0006], [cr, top - .0006, .0008], [cr, split, .0005], [cr - .002, split], [0, split]]), mat.packaging(), 'capBase');
  const orifice = mesh(new CylinderGeometry(.0019, .0019, .0012, 24), mat.black(), 'orifice');
  orifice.position.set(0, split + .0004, .006);
  const lid = mesh(lathe(capProfile(cr, split + .0005, capTop, { top: .0024, wall: .0009 })), mat.packaging(), 'capLid');
  const hinge = new Group(); hinge.name = 'capHinge';
  hinge.position.set(0, split, -cr);
  lid.position.set(0, -split, cr);
  hinge.add(lid);
  const label = mesh(labelCylinder(R + LABEL_GAP, .092, labelArc, .066), mat.label(labelTexture), 'label');
  g.add(body, base, orifice, hinge, label);
  return finish(g, {
    id, name, category: 'loveli', size,
    pose: { label: 'Klepje open', apply: t => { hinge.rotation.x = -easeOut(t) * 1.95; } },
  });
}

export function createShampoo() {
  const R = .0255, arc = 2.1;
  return bottle({
    id: 'loveli-shampoo', name: 'Shampoo', size: '200 ml', labelArc: arc,
    labelTexture: loveliLabel({
      width: R * arc, height: .092, heart: LOVELI.yellow, name: 'SHAMPOO', variant: ['DRY & DAMAGED', 'HAIR'],
      logoWidth: .031, top: .3, nameSize: .0032, variantSize: .003,
    }),
  });
}

export function createMenShampoo() {
  const R = .0255, arc = 2.1;
  return bottle({
    id: 'loveli-men-shampoo', name: 'Loveli.men shampoo', size: '200 ml', labelArc: arc,
    labelTexture: loveliMenLabel({ width: R * arc, height: .092 }),
  });
}

/* ---------------------------------------------------------------- tube */
/* De doorsnede gaat van rond (bij de dop) naar plat (bij de dichtgeperste rand). */
function tube({ r, capR, capH, length, labelTexture, labelHalfWidth, labelV = [.07, .7], id, name, size }) {
  const y0 = capH, y1 = capH + length;
  const aTop = Math.PI * r / 2, bTop = .0015;
  const crimpStart = .915, closeStart = .985;
  const shape = v => {
    if (v >= crimpStart) {
      const rib = 1 + .28 * Math.max(0, Math.sin((v - crimpStart) / (1 - crimpStart) * Math.PI * 9));
      const close = v > closeStart ? Math.cos((v - closeStart) / (1 - closeStart) * Math.PI / 2) : 1;
      return [aTop, bTop * rib * close];
    }
    const e = Math.pow(v / crimpStart, 1.7);
    return [r + (aTop - r) * e, r + (bTop - r) * e];
  };
  const fn = (u, v, t) => {
    const th = (u - .5) * Math.PI * 2;
    const [a, b] = shape(v);
    return t.set(a * Math.sin(th), y0 + v * length, b * Math.cos(th));
  };
  const g = new Group();
  const body = mesh(parametric(fn, 96, 120, { closedU: true }), mat.packaging(), 'tube');
  const cap = mesh(lathe([[0, .0003], [capR, .0003, .003], [capR, capH, .0012], [r * .7, capH], [0, capH]]), mat.packaging(), 'cap');
  const capSeam = mesh(new CylinderGeometry(capR + .00005, capR + .00005, .0004, 96, 1, true), mat.packagingGloss(), 'capSeam');
  capSeam.position.y = capH * .78;
  capSeam.material = mat.black().clone(); capSeam.material.opacity = .14; capSeam.material.transparent = true; capSeam.material.name = 'seam';

  /* Etiket: per hoogte uitgerekend, zodat de print overal even breed blijft */
  const arcLen = (a, b, w) => { let s = 0, n = 40; for (let i = 0; i < n; i++) { const t = (i + .5) / n * w; s += Math.hypot(a * Math.cos(t), b * Math.sin(t)) * w / n; } return s; };
  const halfCache = new Map();
  const halfAngle = v => {
    const key = Math.round(v * 1e5);
    if (halfCache.has(key)) return halfCache.get(key);
    const [a, b] = shape(v);
    let lo = 0, hi = Math.PI / 2;
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; (arcLen(a, b, mid) < labelHalfWidth ? lo = mid : hi = mid); }
    halfCache.set(key, lo);
    return lo;
  };
  const p = new Vector3(), q = new Vector3(), n = new Vector3(), du = new Vector3(), dv = new Vector3();
  const labelGeo = parametric((u, v, t) => {
    const vv = labelV[0] + (labelV[1] - labelV[0]) * v;
    const w = halfAngle(vv);
    const at = (uu, vvv, out) => { const [a, b] = shape(vvv); const th = (uu * 2 - 1) * w; return out.set(a * Math.sin(th), y0 + vvv * length, b * Math.cos(th)); };
    at(u, vv, p);
    at(Math.min(1, u + 1e-3), vv, du); at(Math.max(0, u - 1e-3), vv, q); du.sub(q);
    at(u, Math.min(1, vv + 1e-3), dv); at(u, Math.max(0, vv - 1e-3), q); dv.sub(q);
    n.crossVectors(du, dv).normalize();
    return t.copy(p).addScaledVector(n, LABEL_GAP);
  }, 48, 60);
  const label = mesh(labelGeo, mat.label(labelTexture), 'label');
  g.add(body, cap, capSeam, label);
  return finish(g, { id, name, category: 'loveli', size });
}

export function createConditioner() {
  const r = .0185, length = .158;
  const hw = .021;
  return tube({
    id: 'loveli-conditioner', name: 'Conditioner', size: '200 ml',
    r, capR: .0205, capH: .019, length, labelHalfWidth: hw, labelV: [.06, .78],
    labelTexture: loveliLabel({
      width: hw * 2, height: length * .72, heart: LOVELI.yellow, name: 'CONDITIONER', variant: ['DRY & DAMAGED', 'HAIR'],
      logoWidth: .027, top: .26, nameSize: .0029, variantSize: .0027,
    }),
  });
}

export function createLeaveIn() {
  const r = .0152, length = .122;
  const hw = .0165;
  return tube({
    id: 'loveli-leave-in', name: 'Leave-in conditioner', size: '100 ml',
    r, capR: .0168, capH: .016, length, labelHalfWidth: hw, labelV: [.06, .78],
    labelTexture: loveliLabel({
      width: hw * 2, height: length * .72, heart: LOVELI.yellow, name: ['LEAVE-IN', 'CONDITIONER'], variant: 'COLLAGEN', variantColor: LOVELI.ink,
      logoWidth: .022, top: .26, nameSize: .0022, variantSize: .0025,
    }),
  });
}

/* ---------------------------------------------------------------- haarolie met pipet */
export function createHairOil() {
  const R = .0158, neckR = .0085, neckTop = .066;
  const g = new Group();
  const body = mesh(lathe([[0, 0], [R, 0, .003], [R, .056, .009], [neckR, .0625, .0015], [neckR, neckTop], [0, neckTop]]), mat.packaging(), 'bottle');
  const label = cylLabel(loveliLabel({
    width: R * 2.3, height: .04, heart: LOVELI.yellow, name: 'HAIR OIL', variant: ['DRY & DAMAGED', 'HAIR'],
    logoWidth: .0195, top: .16, nameSize: .0023, variantSize: .0021,
  }), R, 2.3, .04, .029);

  const dropper = new Group(); dropper.name = 'dropper';
  const collar = mesh(lathe([[0, .0652], [.0113, .0652, .0006], [.0113, .0788, .0012], [.0068, .0788], [0, .0788]]), mat.packagingGloss(), 'collar');
  const bulb = mesh(lathe([[0, .0786], [.0066, .0786], [.0061, .0832, .002], [.0077, .0935, .0065], [.0052, .1008, .003], [0, .1013]]), mat.rubberWhite(), 'bulb');
  const pipette = mesh(lathe([[0, .0105], [.0012, .0105], [.0029, .016, .002], [.0029, .066], [0, .066]], 32), mat.glass(), 'pipette');
  const oil = mesh(lathe([[0, .0112], [.0009, .0112], [.0022, .016, .0015], [.0022, .036], [0, .036]], 32), mat.packagingGloss().clone(), 'oil');
  oil.material.color.set(0xd9a441); oil.material.transparent = true; oil.material.opacity = .85; oil.material.name = 'oil';
  dropper.add(collar, bulb, pipette, oil);
  g.add(body, label, dropper);
  return finish(g, {
    id: 'loveli-hair-oil', name: 'Haarolie', category: 'loveli', size: '30 ml',
    pose: { label: 'Pipet eruit', apply: t => { const e = easeOut(t); dropper.position.set(0, e * .07, e * .01); dropper.rotation.x = -e * .25; } },
  });
}

/* ---------------------------------------------------------------- droogshampoo (strooibus) */
export function createDryShampoo() {
  const R = .0235, seam = .0575, H = .0872;
  const g = new Group();
  const body = mesh(lathe([[0, 0], [R, 0, .0018], [R, seam - .0005, .0004], [R - .0012, seam], [0, seam]]), mat.packaging(), 'body');
  const sifter = mesh(new CircleGeometry(R - .0013, 64), mat.label(holesTexture((R - .0013) * 2)), 'sifter');
  sifter.rotation.x = -Math.PI / 2; sifter.position.y = seam + .0001;
  const cap = mesh(lathe(capProfile(R + .0003, seam + .0003, H, { top: .0026 })), mat.packaging(), 'cap');
  const capPivot = new Group(); capPivot.name = 'capPivot'; capPivot.add(cap);
  const label = cylLabel(loveliLabel({
    width: R * 2.3, height: .046, heart: LOVELI.peach, name: 'DRY SHAMPOO', variant: ['NORMAL TO', 'OILY HAIR'],
    logoWidth: .0265, top: .16, nameSize: .0026, variantSize: .0025,
  }), R, 2.3, .046, seam / 2 + .001);
  g.add(body, sifter, label, capPivot);
  return finish(g, {
    id: 'loveli-dry-shampoo', name: 'Droogshampoo', category: 'loveli', size: '40 g',
    pose: { label: 'Dop eraf', apply: t => { const e = easeOut(t); capPivot.position.set(0, e * .036, -e * .004); capPivot.rotation.x = e * .3; } },
  });
}

/* ---------------------------------------------------------------- lippenbalsem */
export function createLipBalm() {
  const R = .0192, split = .0112, H = .0212, lidR = R + .0005;
  const g = new Group();
  const jar = mesh(lathe([[0, 0], [R, 0, .0016], [R, split - .0012], [R - .0012, split - .0006], [R - .0012, split], [0, split]]), mat.packaging(), 'jar');
  const balm = mesh(lathe([[0, split - .001], [R - .0024, split - .001], [R - .0024, split + .0004, .0014], [0, split + .0012]]), mat.packagingGloss().clone(), 'balm');
  balm.material.color.set(0xf3e6c8); balm.material.name = 'balm';
  const lid = mesh(lathe(capProfile(lidR, split - .0011, H, { top: .002, wall: .001 })), mat.packaging(), 'lid');
  const top = mesh(new CircleGeometry(lidR * .78, 64), mat.label(loveliLidLabel({ diameter: lidR * 1.56, name: 'LIPBALM', variant: 'ORIGINAL', heart: LOVELI.pink })), 'label');
  top.rotation.x = -Math.PI / 2; top.position.y = H + LABEL_GAP;
  const lidPivot = new Group(); lidPivot.name = 'lidPivot';
  lidPivot.add(lid, top);
  g.add(jar, balm, lidPivot);
  g.rotation.x = .0;
  return finish(g, {
    id: 'loveli-lip-balm', name: 'Lippenbalsem', category: 'loveli', size: '10 ml', view: { yaw: .3, pitch: .62 },
    pose: { label: 'Deksel eraf', apply: t => { const a = clamp01(t / .45), b = clamp01((t - .35) / .65); lidPivot.rotation.y = -ease(a) * Math.PI * 1.5; lidPivot.position.set(0, ease(a) * .002 + easeOut(b) * .026, -easeOut(b) * .012); lidPivot.rotation.x = easeOut(b) * .5; } },
  });
}

/* ---------------------------------------------------------------- face mist */
export function createFaceMist() {
  const R = .0185, neckR = .0072;
  const g = new Group();
  const body = mesh(lathe([[0, 0], [R, 0, .003], [R, .098, .008], [neckR, .1035, .0015], [neckR, .1068], [0, .1068]]), mat.packaging(), 'bottle');
  const collar = mesh(lathe([[0, .1052], [.0102, .1052, .0005], [.0102, .1132, .001], [0, .1132]]), mat.packagingGloss(), 'collar');
  const pump = mesh(lathe([[0, .1132], [.0084, .1132], [.0084, .1212, .0016], [0, .1212]]), mat.packagingGloss(), 'pump');
  const nozzle = mesh(new CylinderGeometry(.0011, .0011, .0006, 20), mat.black(), 'nozzle');
  nozzle.rotation.x = Math.PI / 2; nozzle.position.set(0, .1175, .0085);
  const over = mesh(lathe(capProfile(.0182, .1043, .1335, { top: .004, wall: .0009 })), mat.clearPlastic(), 'overcap');
  const overPivot = new Group(); overPivot.name = 'overcapPivot'; overPivot.add(over);
  const label = cylLabel(loveliLabel({
    width: R * 2.3, height: .07, heart: LOVELI.pink, name: 'FACE MIST', variant: '100 ML', variantColor: LOVELI.ink,
    logoWidth: .0215, top: .28, nameSize: .0025, variantSize: .002,
  }), R, 2.3, .07, .05);
  g.add(body, collar, pump, nozzle, label, overPivot);
  return finish(g, {
    id: 'loveli-face-mist', name: 'Face mist', category: 'loveli', size: '100 ml',
    pose: { label: 'Kapje eraf', apply: t => { const e = easeOut(t); overPivot.position.set(0, e * .04, e * .006); overPivot.rotation.x = -e * .3; } },
  });
}
