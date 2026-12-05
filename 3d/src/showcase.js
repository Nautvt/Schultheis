/* De showcase: één renderer achter de pagina tekent de hero en elk kaartje in zijn eigen vak,
   en een tweede renderer in de viewer laat je een model van alle kanten bekijken. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Box3, Vector3, PMREMGenerator, SRGBColorSpace,
  NeutralToneMapping, DirectionalLight, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MODELS, ready } from './index.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = t => Math.min(1, Math.max(0, t));
const cm = m => (m * 100).toLocaleString('nl-NL', { maximumFractionDigits: 1 });
const CATS = { loveli: 'Loveli', salon: 'Salon' };

/* ------------------------------------------------------------------ renderer */
const canvas = $('#stage');
let renderer = null;
try {
  renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  document.documentElement.classList.add('no-webgl');
}

function setupRenderer(r) {
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NeutralToneMapping;
  r.toneMappingExposure = 1.02;
  return new PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture;
}

let shadowTex = null;
function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(0,0,0,.26)'); grad.addColorStop(.45, 'rgba(0,0,0,.12)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
  shadowTex = new CanvasTexture(c);
  return shadowTex;
}

/* Het vak rond een model: groot genoeg voor rust én beweging, met het midden in de oorsprong. */
function frameModel(model) {
  model.updateMatrixWorld(true);
  const box = new Box3().setFromObject(model);
  const pose = model.userData.pose;
  if (pose) {
    pose.apply(1); model.updateMatrixWorld(true);
    box.union(new Box3().setFromObject(model));
    pose.apply(0); model.updateMatrixWorld(true);
  }
  const c = box.getCenter(new Vector3()), s = box.getSize(new Vector3());
  model.position.sub(c);
  return s;
}

/* Een sceneetje voor één model: licht, schaduw, draaitafel en camera. */
function stageFor(model, env, { shadow = true } = {}) {
  const scene = new Scene();
  scene.environment = env;
  const key = new DirectionalLight(0xffffff, 1.1);
  key.position.set(-1.2, 2, 1.6);
  scene.add(key);
  const view = model.userData.view || {};
  const turn = new Group();
  turn.rotation.y = view.yaw ?? .5;
  const size = frameModel(model);
  turn.add(model);
  scene.add(turn);
  if (shadow) {
    const w = Math.max(size.x, size.z) * 1.7 + size.y * .2;
    const sh = new Mesh(new PlaneGeometry(w, w), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = -size.y / 2 - .0005;
    scene.add(sh);
  }
  const camera = new PerspectiveCamera(26, 1, .001, 20);
  const pitch = view.pitch ?? .14;
  const fit = aspect => {
    const t = Math.tan(13 * Math.PI / 180);
    const r = Math.hypot(size.x, size.z) / 2, h = size.y / 2;
    const d = Math.max(h / t, r / (t * aspect)) * 1.12 + r * .6;
    camera.aspect = aspect;
    camera.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  return { scene, camera, turn, size, fit, yaw0: turn.rotation.y };
}

/* ------------------------------------------------------------------ kaartjes */
const grid = $('#grid');
const cards = [];
for (const entry of MODELS) {
  const el = document.createElement('article');
  el.className = 'card';
  el.dataset.cat = entry.category;
  el.innerHTML = `
    <button class="card-stage" type="button" aria-label="Bekijk ${entry.name} in 3D"><span class="card-loading">Laden</span></button>
    <div class="card-meta">
      <h3>${entry.name}</h3>
      <p><span>${CATS[entry.category]}</span> · ${entry.size}<span class="card-dims"></span></p>
    </div>
    <div class="card-actions">
      <span class="card-pose"></span>
      <a class="card-glb" href="models/${entry.id}.glb" download>GLB</a>
    </div>`;
  grid.appendChild(el);
  const card = { entry, el, stage: $('.card-stage', el), visible: false, view: null, poseT: 0, poseTarget: 0, spin: 0, phase: cards.length * .9 };
  cards.push(card);
  card.stage.addEventListener('click', () => openViewer(entry, card.stage));
  el.addEventListener('pointerenter', () => { card.poseTarget = 1; });
  el.addEventListener('pointerleave', () => { card.poseTarget = 0; });
  card.stage.addEventListener('focus', () => { card.poseTarget = 1; });
  card.stage.addEventListener('blur', () => { card.poseTarget = 0; });
}
const io = new IntersectionObserver(es => es.forEach(e => {
  const card = cards.find(c => c.stage === e.target);
  if (card) card.visible = e.isIntersecting;
}), { rootMargin: '120px 0px' });
cards.forEach(c => io.observe(c.stage));

/* filter */
$$('.filters button').forEach(b => b.addEventListener('click', () => {
  $$('.filters button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  const cat = b.dataset.cat;
  cards.forEach(c => { c.el.hidden = cat !== 'all' && c.entry.category !== cat; });
}));

/* ------------------------------------------------------------------ hero */
const heroEl = $('#hero-stage');
const hero = { scene: null, camera: null, items: [], group: null };
const HERO = [
  ['loveli-shampoo', [-.16, .1, -.05], .155, .25],
  ['salon-schaar', [.02, .13, .03], .18, -.15],
  ['loveli-deodorant', [.19, .11, -.02], .115, .45],
  ['salon-fohn', [-.03, -.07, .05], .17, .3],
  ['loveli-hair-oil', [.2, -.1, .03], .1, -.35],
  ['salon-ronde-borstel', [-.2, -.09, -.04], .16, .55],
  ['loveli-lip-balm', [.08, .0, .13], .06, .15],
  ['loveli-conditioner', [.31, .02, -.14], .14, -.25],
  ['salon-spuitfles', [-.25, .1, -.16], .14, .4],
];

function buildHero(env) {
  const scene = new Scene();
  scene.environment = env;
  const key = new DirectionalLight(0xffffff, 1.1); key.position.set(-1.2, 2, 1.6); scene.add(key);
  const group = new Group();
  scene.add(group);
  HERO.forEach(([id, pos, target, yaw], i) => {
    const entry = MODELS.find(m => m.id === id);
    const model = entry.create();
    const holder = new Group();
    const s = frameModel(model);
    const scale = target / Math.max(s.x, s.y, s.z);
    holder.scale.setScalar(scale);
    holder.add(model);
    const spot = new Group();
    spot.position.set(...pos);
    spot.rotation.set(.12, yaw, (i % 2 ? -.12 : .1));
    spot.add(holder);
    group.add(spot);
    hero.items.push({ spot, holder, model, base: new Vector3(...pos), phase: i * 1.7, dir: i % 2 ? -1 : 1 });
  });
  const camera = new PerspectiveCamera(30, 1, .01, 10);
  camera.position.set(0, .02, .95);
  camera.lookAt(0, 0, 0);
  Object.assign(hero, { scene, camera, group });
}

let pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', e => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

/* De compositie hoort bij het hero-vak, maar wordt over het hele scherm getekend: zo worden
   modellen die bij het scrollen uitwaaieren niet afgesneden aan de rand van het vak. */
function updateHero(t, rect) {
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = clamp01(-rect.top / (rect.height * .8));      // 0 bovenaan, 1 als de hero weg is
  const aspect = rect.width / rect.height;
  hero.camera.aspect = aspect;
  hero.camera.position.z = aspect < 1 ? 1.45 : .95;
  hero.camera.setViewOffset(rect.width, rect.height, -rect.left, -rect.top, vw, vh);
  hero.group.rotation.y = s * .45 + (reduced ? 0 : pointer.x * .1);
  hero.group.rotation.x = reduced ? 0 : pointer.y * .05;
  hero.items.forEach((it, i) => {
    const bob = reduced ? 0 : Math.sin(t * .9 + it.phase) * .006;
    /* uitwaaieren naar boven, beneden en naar je toe, niet opzij: dan blijft de tekst vrij */
    it.spot.position.set(it.base.x * (1 + s * .15) + Math.max(0, -it.base.x) * s * .25, it.base.y * (1 + s * 1.4), it.base.z + s * (.12 + i * .02));
    it.spot.position.y += bob;
    if (!reduced) it.holder.rotation.y += .004 * it.dir;
    it.model.userData.pose?.apply(clamp01(s * 1.6 - i * .05));
    /* aan het eind krimpen ze weg, zodat er niets over de modellen hieronder blijft hangen */
    const out = clamp01((s - .5) / .45);
    it.spot.scale.setScalar(Math.max(.0001, 1 - out * out * (3 - 2 * out)));
  });
  return s;
}

/* ------------------------------------------------------------------ teken-lus */
let env = null;
let last = performance.now();
function resize() {
  if (!renderer) return;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
window.addEventListener('resize', resize);

function draw(rect, scene, camera) {
  const vh = window.innerHeight;
  if (rect.bottom < 0 || rect.top > vh || rect.width < 2) return;
  const y = vh - rect.bottom;
  renderer.setViewport(rect.left, y, rect.width, rect.height);
  renderer.setScissor(rect.left, y, rect.width, rect.height);
  renderer.render(scene, camera);
}

function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.setScissorTest(true);
  if (hero.scene && !viewer.open) {
    const r = heroEl.getBoundingClientRect();
    if (r.bottom > -window.innerHeight) {
      const s = updateHero(t, r);
      if (s < 1) draw({ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight }, hero.scene, hero.camera);
    }
  }
  if (!viewer.open) {
    for (const c of cards) {
      if (!c.visible || !c.view || c.el.hidden) continue;
      const r = c.stage.getBoundingClientRect();
      const pose = c.view.model.userData.pose;
      c.poseT += (c.poseTarget - c.poseT) * Math.min(1, dt * 3);
      if (pose) pose.apply(c.poseT);
      /* wiegen rond de voorkant, zodat het etiket in beeld blijft */
      if (!reduced) c.spin += dt * (.5 - c.poseT * .35);
      c.view.turn.rotation.y = c.view.yaw0 - .35 + Math.sin(c.spin + c.phase) * .7;
      c.view.fit(r.width / r.height);
      draw(r, c.view.scene, c.view.camera);
    }
  }
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ viewer */
const viewer = { open: false, el: $('#viewer'), renderer: null, env: null, controls: null, stage: null, model: null, raf: 0, returnTo: null };

function openViewer(entry, returnTo) {
  const v = viewer;
  if (!renderer) return;
  if (!v.renderer) {
    v.renderer = new WebGLRenderer({ canvas: $('#viewer-canvas'), antialias: true, alpha: true });
    v.env = setupRenderer(v.renderer);
  }
  v.model = entry.create();
  v.stage = stageFor(v.model, v.env);
  v.stage.camera.near = .002;
  if (v.controls) v.controls.dispose();
  v.controls = new OrbitControls(v.stage.camera, v.renderer.domElement);
  v.controls.enableDamping = true;
  v.controls.autoRotate = !reduced;
  v.controls.autoRotateSpeed = 1.2;
  v.controls.enablePan = false;
  const pose = v.model.userData.pose;
  $('#viewer-cat').textContent = `${CATS[entry.category]} · ${entry.size}`;
  $('#viewer-title').textContent = entry.name;
  const [sx, sy, sz] = v.model.userData.size;
  $('#viewer-size').textContent = `${cm(sx)} × ${cm(sy)} × ${cm(sz)} cm (b × h × d)`;
  $('#viewer-glb').href = `models/${entry.id}.glb`;
  $('#viewer-glb').setAttribute('download', `${entry.id}.glb`);
  const poseBox = $('#viewer-pose');
  poseBox.hidden = !pose;
  if (pose) { $('#pose-label').textContent = pose.label; $('#pose-range').value = 0; }
  const parts = [];
  v.model.traverse(o => { if (o.name && o !== v.model && (o.type === 'Group' || o.type === 'Mesh') && !/^(label|logo)$/.test(o.name)) parts.push(o.name); });
  $('#viewer-parts').textContent = [...new Set(parts)].join(', ');
  $('#viewer-code').textContent =
`import { ready, create } from './3d/src/index.js';

await ready();
const model = create('${entry.id}');
scene.add(model);${pose ? `\nmodel.userData.pose.apply(0.5);   // ${pose.label}` : ''}`;
  v.el.hidden = false;
  v.open = true;
  v.returnTo = returnTo;
  document.body.classList.add('viewer-open');
  $('.viewer-close', v.el).focus();
  resizeViewer();
  cancelAnimationFrame(v.raf);
  const tick = () => {
    if (!v.open) return;
    v.controls.update();
    const p = v.model.userData.pose;
    if (p) p.apply(+$('#pose-range').value);
    v.renderer.render(v.stage.scene, v.stage.camera);
    v.raf = requestAnimationFrame(tick);
  };
  tick();
}

function resizeViewer() {
  const v = viewer;
  if (!v.open) return;
  const box = $('.viewer-stage').getBoundingClientRect();
  v.renderer.setSize(box.width, box.height, false);
  v.stage.fit(box.width / box.height);
  v.controls.update();
}
window.addEventListener('resize', resizeViewer);

function closeViewer() {
  const v = viewer;
  v.open = false;
  v.el.hidden = true;
  document.body.classList.remove('viewer-open');
  cancelAnimationFrame(v.raf);
  if (v.returnTo) v.returnTo.focus();
}
$('.viewer-close').addEventListener('click', closeViewer);
viewer.el.addEventListener('click', e => { if (e.target === viewer.el) closeViewer(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && viewer.open) closeViewer(); });

/* ------------------------------------------------------------------ start */
if (renderer) {
  env = setupRenderer(renderer);
  renderer.setClearColor(0x000000, 0);
  resize();
  ready().then(async () => {
    buildHero(env);
    requestAnimationFrame(loop);
    /* modellen een voor een maken, zodat de pagina blijft reageren */
    for (const c of cards) {
      await new Promise(r => setTimeout(r, 0));
      const model = c.entry.create();
      c.view = stageFor(model, env);
      c.view.model = model;
      const [sx, sy, sz] = model.userData.size;
      $('.card-dims', c.el).textContent = ` · ${cm(sx)} × ${cm(sy)} × ${cm(sz)} cm`;
      $('.card-pose', c.el).textContent = model.userData.pose ? `Beweging: ${model.userData.pose.label.toLowerCase()}` : '';
      $('.card-loading', c.el)?.remove();
    }
    document.documentElement.classList.add('is-ready');
  });
}
