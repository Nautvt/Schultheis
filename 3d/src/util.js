/* Hulpfuncties voor de modellen. Alle maten in meters, zoals glTF verwacht. */
import {
  BufferGeometry, Float32BufferAttribute, LatheGeometry, Vector2, Vector3, Group, Mesh, Box3,
  CylinderGeometry, ExtrudeGeometry, Shape,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { mergeGeometries };

/* Een profiel (r, y) met afgeronde hoeken. Geef punten als [r, y] of [r, y, straal];
   de straal rondt de hoek op dat punt af. Het resultaat gaat zo de LatheGeometry in. */
export function filletProfile(pts, arcSteps = 8) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, y, rad = 0] = pts[i];
    if (!rad || i === 0 || i === pts.length - 1) { out.push(new Vector2(x, y)); continue; }
    const p0 = new Vector2(pts[i - 1][0], pts[i - 1][1]);
    const p1 = new Vector2(x, y);
    const p2 = new Vector2(pts[i + 1][0], pts[i + 1][1]);
    const d0 = p0.clone().sub(p1); const l0 = d0.length(); d0.normalize();
    const d2 = p2.clone().sub(p1); const l2 = d2.length(); d2.normalize();
    const ang = Math.acos(Math.min(1, Math.max(-1, d0.dot(d2))));
    if (ang < 1e-3 || Math.PI - ang < 1e-3) { out.push(p1); continue; }
    let t = rad / Math.tan(ang / 2);
    t = Math.min(t, l0 * .5, l2 * .5);
    const r = t * Math.tan(ang / 2);
    const a = p1.clone().addScaledVector(d0, t);
    const b = p1.clone().addScaledVector(d2, t);
    const bis = d0.clone().add(d2).normalize();
    const c = p1.clone().addScaledVector(bis, r / Math.sin(ang / 2));
    let a0 = Math.atan2(a.y - c.y, a.x - c.x);
    let a1 = Math.atan2(b.y - c.y, b.x - c.x);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const n = Math.max(2, Math.ceil(arcSteps * Math.abs(da) / (Math.PI / 2)));
    for (let k = 0; k <= n; k++) {
      const aa = a0 + da * (k / n);
      out.push(new Vector2(c.x + Math.cos(aa) * r, c.y + Math.sin(aa) * r));
    }
  }
  return out;
}

export function lathe(pts, segments = 96, arcSteps = 8) {
  const g = new LatheGeometry(filletProfile(pts, arcSteps), segments);
  g.computeVertexNormals();
  return g;
}

/* Geometrie uit een functie f(u, v, target) met u en v van 0 tot 1. Normalen worden uit de
   functie zelf afgeleid, zodat er geen naad zichtbaar is waar u = 0 en u = 1 samenkomen. */
export function parametric(fn, uSeg, vSeg, { closedU = false, flip = false } = {}) {
  const pos = [], nor = [], uv = [], idx = [];
  const p = new Vector3(), pu = new Vector3(), pv = new Vector3(), n = new Vector3();
  const e = 1e-4;
  for (let j = 0; j <= vSeg; j++) {
    const v = j / vSeg;
    for (let i = 0; i <= uSeg; i++) {
      const u = i / uSeg;
      fn(u, v, p);
      const u1 = closedU ? (u + e) % 1 : Math.min(1, u + e), u0 = closedU ? (u - e + 1) % 1 : Math.max(0, u - e);
      const v1 = Math.min(1, v + e), v0 = Math.max(0, v - e);
      fn(u1, v, pu); fn(u0, v, n); pu.sub(n);
      fn(u, v1, pv); fn(u, v0, n); pv.sub(n);
      n.crossVectors(pu, pv);
      if (n.lengthSq() < 1e-20) n.set(0, v < .5 ? -1 : 1, 0);
      n.normalize();
      if (flip) n.negate();
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u, v);
    }
  }
  const row = uSeg + 1;
  for (let j = 0; j < vSeg; j++) {
    for (let i = 0; i < uSeg; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* Hetzelfde oppervlak, maar een stukje (u0..u1, v0..v1) iets naar buiten verschoven:
   daar komt het etiket op. */
export function surfacePatch(fn, u0, u1, v0, v1, offset, uSeg = 48, vSeg = 24) {
  const p = new Vector3(), a = new Vector3(), b = new Vector3(), n = new Vector3();
  const e = 1e-4;
  const g = parametric((u, v, target) => {
    const uu = u0 + (u1 - u0) * u, vv = v0 + (v1 - v0) * v;
    fn(uu, vv, p);
    fn(uu + e, vv, a); fn(uu - e, vv, n); a.sub(n);
    fn(uu, Math.min(1, vv + e), b); fn(uu, Math.max(0, vv - e), n); b.sub(n);
    n.crossVectors(a, b).normalize();
    target.copy(p).addScaledVector(n, offset);
  }, uSeg, vSeg);
  return g;
}

/* Gedeeltelijke cilindermantel voor etiketten op rechte delen. Het midden van het etiket
   kijkt naar +z; theta loopt van links naar rechts zoals je het ziet. */
export function labelCylinder(radius, height, arc, y = 0) {
  const g = new CylinderGeometry(radius, radius, height, 96, 1, true, -arc / 2, arc);
  g.translate(0, y, 0);
  return g;
}

/* Een vlakke vorm uit een lijst punten, uitgezet tot plaat met afgeronde randen. */
export function shapeFrom(points, holes = []) {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  holes.forEach(h => {
    const path = new Shape();
    h.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    s.holes.push(path);
  });
  return s;
}

/* De afronding blijft binnen de omtrek (inset), zodat de maat van de vorm klopt.
   Zet inset op false voor vormen met een scherpe punt, zoals een schaarblad. */
export function extrude(shape, depth, bevel = 0, bevelSegments = 3, curveSegments = 24, inset = true) {
  const g = new ExtrudeGeometry(shape, {
    depth: Math.max(1e-5, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: inset ? -bevel : 0, bevelSegments, curveSegments,
  });
  g.translate(0, 0, -depth / 2 + bevel);
  g.computeVertexNormals();
  return g;
}

/* Punten langs een gladde kromme door de gegeven punten (Catmull-Rom). */
export function smoothCurve(pts, steps = 8, closed = false) {
  const out = [];
  const n = pts.length;
  const at = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(c => .5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}

export function ellipsePts(cx, cy, rx, ry, steps = 64, a0 = 0, a1 = Math.PI * 2) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

export function mesh(geometry, material, name) {
  const m = new Mesh(geometry, material);
  if (name) m.name = name;
  return m;
}

/* Zet het model met het midden van zijn bounding box in de oorsprong en onthoud de maten. */
export function finish(group, meta) {
  const box = new Box3().setFromObject(group);
  const c = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const root = new Group();
  root.name = meta.id;
  group.position.sub(c);
  root.add(group);
  root.userData = { ...meta, size: [size.x, size.y, size.z] };
  return root;
}

export const clamp01 = t => Math.min(1, Math.max(0, t));
export const ease = t => (t = clamp01(t), t * t * (3 - 2 * t));
export const easeOut = t => 1 - Math.pow(1 - clamp01(t), 3);

/* Een buis met een afgeronde-rechthoek-doorsnede (superellips) langs de y-as.
   width(v) en depth(v) geven de halve breedte en diepte op hoogte v (0 tot 1). */
export function superSweep(length, width, depth, { n = 3.2, uSeg = 72, vSeg = 80, front = 0 } = {}) {
  const pw = 2 / n;
  return parametric((u, v, t) => {
    const th = (u - .5) * Math.PI * 2 + front;
    const s = Math.sin(th), c = Math.cos(th);
    const x = Math.sign(s) * Math.pow(Math.abs(s), pw) * width(v);
    const z = Math.sign(c) * Math.pow(Math.abs(c), pw) * depth(v);
    return t.set(x, v * length, z);
  }, uSeg, vSeg, { closedU: true });
}

/* Afgerond uiteinde: 0 aan de rand, 1 na een afstand r (als fractie van de lengte). */
export const roundEnd = (v, r0, r1 = r0) => {
  if (v < r0) return Math.sqrt(Math.max(0, 1 - Math.pow(1 - v / r0, 2)));
  if (v > 1 - r1) return Math.sqrt(Math.max(0, 1 - Math.pow(1 - (1 - v) / r1, 2)));
  return 1;
};
