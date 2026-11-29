import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const hero = document.querySelector('.hero');
const canvas = document.getElementById('hero3d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

const saveData = navigator.connection && navigator.connection.saveData;
if (hero && canvas && webglOK() && !reduced && !saveData) init();

function init() {
  const small = innerWidth < 900;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: small ? 'default' : 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fa0ff, 3); rim.position.set(-6, -2, -4); scene.add(rim);
  scene.add(new THREE.AmbientLight(0x3040ff, 0.6));

  // Glossy "inflated plastic" blue
  const glossy = new THREE.MeshPhysicalMaterial({
    color: 0x2f3dff, roughness: 0.18, metalness: 0.05,
    clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.6, sheenColor: new THREE.Color(0x9aa8ff),
    iridescence: 0.25,
  });
  const lime = new THREE.MeshPhysicalMaterial({ color: 0xd6ff3a, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });

  const group = new THREE.Group();
  scene.add(group);

  // Floating shapes
  const shapes = [];
  const addShape = (geo, mat, pos, s) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos); m.scale.setScalar(s);
    m.userData = { base: m.position.clone(), seed: Math.random() * 10, spin: 0.2 + Math.random() * 0.4 };
    group.add(m); shapes.push(m);
  };
  addShape(new THREE.TorusGeometry(1, 0.42, 48, 96), glossy, [5.2, -0.4, -1.5], 0.7);
  addShape(new THREE.SphereGeometry(1, 64, 64), lime, [3.6, -3.4, 0.5], 0.45);
  addShape(new THREE.TorusKnotGeometry(0.8, 0.28, 160, 32), glossy, [-0.6, -3.6, -2], 0.5);
  addShape(new THREE.IcosahedronGeometry(1, 6), glossy, [-2.6, 1.4, -3], 0.35);

  // Inflated 3D word
  let word = null;
  new FontLoader().load(
    'https://cdn.jsdelivr.net/npm/three@0.164.1/examples/fonts/helvetiker_bold.typeface.json',
    font => {
      const geo = new TextGeometry('joyel', {
        font, size: 1.9, depth: 0.5, curveSegments: 24,
        bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.16, bevelSegments: 16,
      });
      geo.center();
      geo.computeVertexNormals();
      word = new THREE.Mesh(geo, glossy);
      word.rotation.x = -0.1;
      group.add(word);
      layout();
    }
  );

  // Pointer + scroll input
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener('pointermove', e => {
    target.x = (e.clientX / innerWidth) * 2 - 1;
    target.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const mobile = w < 900;
    const slot = document.querySelector('.hero-slot');
    if (slot && slot.offsetHeight > 0) {
      // Phone: centre the word inside the reserved slot and fit it to the width
      const halfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const halfW = halfH * camera.aspect;
      const cy = slot.offsetTop + slot.offsetHeight / 2;
      group.position.set(0, (1 - (2 * cy) / h) * halfH, 0);
      group.scale.setScalar(Math.min((halfW * 2 * 0.8) / 5.9, 0.6));
      shapes.forEach(m => { m.visible = false; });
    } else {
      shapes.forEach(m => { m.visible = true; });
      group.position.set(mobile ? 1.6 : 3.2, mobile ? -0.6 : -0.4, 0);
      group.scale.setScalar(mobile ? 0.42 : 1);
    }
  }
  new ResizeObserver(layout).observe(hero);
  layout();

  // Only render while hero is visible
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(hero);

  hero.classList.add('has-3d');
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = clock.getElapsedTime();
    cur.x += (target.x - cur.x) * 0.06;
    cur.y += (target.y - cur.y) * 0.06;

    const scrollP = Math.min(scrollY / hero.clientHeight, 1);
    group.rotation.y = cur.x * 0.45;
    group.rotation.x = cur.y * 0.3 + scrollP * 0.5;
    group.position.z = -scrollP * 4;

    if (word) {
      word.position.y = Math.sin(t * 0.9) * 0.15;
      word.rotation.z = Math.sin(t * 0.5) * 0.03;
    }
    shapes.forEach(m => {
      const { base, seed, spin } = m.userData;
      m.position.y = base.y + Math.sin(t * 0.8 + seed) * 0.35;
      m.position.x = base.x + cur.x * 0.4 * (1 + seed / 10);
      m.rotation.x += 0.012 * spin;
      m.rotation.y += 0.018 * spin;
    });
    renderer.render(scene, camera);
  });
}
