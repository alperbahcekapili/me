import * as THREE from 'three';
import { CIRCUIT_POINTS, BOULEVARD_POINTS, WORLD_EXPERIENCES } from '../data/worldExperiences';

// Exact Mugi "Klinik Kâğıt" palette
const PAPER = 0xf3efe6;
const PAPER_2 = 0xeee9de;
const PAPER_3 = 0xe9e3d6;
const INK = 0x161513;
const INK_2 = 0x55514a;
const MUTED = 0x8a857b;
const LINE = 0xcbc4b5;
const RED = 0xc4161c;

function addArchitecturalEdges(mesh, color = LINE, opacity = 0.78) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 24);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })
  );
  mesh.add(line);
  return line;
}

/**
 * Archival parchment road texture with razor-crisp dark ink borders & dashed centerline.
 */
function createPaperRoadTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#E9E3D6';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber grain
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#DFD8C8' : '#F3EFE6';
    ctx.globalAlpha = 0.3;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Crisp outer architectural ink rules
  ctx.fillStyle = '#161513';
  ctx.fillRect(5, 0, 6, h);
  ctx.fillRect(w - 11, 0, 6, h);

  // Delicate dashed dark-ink centerline
  ctx.fillStyle = '#55514A';
  for (let y = 18; y < h; y += 78) {
    ctx.fillRect(w / 2 - 2, y, 4, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadRibbon(curve, { segments = 180, width = 4.6, y = 0.03, closed = false, repeatLen = 7, material }) {
  const positions = [];
  const uvs = [];
  const indices = [];

  const totalLen = curve.getLength();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(closed ? t % 1 : t);
    const tangent = curve.getTangentAt(closed ? t % 1 : t).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = pt.clone().addScaledVector(side, -width / 2);
    const right = pt.clone().addScaledVector(side, width / 2);

    positions.push(left.x, y, left.z);
    positions.push(right.x, y, right.z);

    const v = (t * totalLen) / repeatLen;
    uvs.push(0, v);
    uvs.push(1, v);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Crisp overhead-legible ground-printed architectural site plan label for each station!
 * Looks like high-craft Swiss architectural drafting printed directly onto the #F3EFE6 paper.
 */
function createGroundLabelTexture({ shortLabel, category, order }) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 512, 176);

  // Subtle paper backing strip so text never collides with hairline ground contours
  ctx.fillStyle = 'rgba(243, 239, 230, 0.94)';
  ctx.fillRect(0, 0, 512, 176);

  // Signature 2px architectural top ink bar
  ctx.fillStyle = '#161513';
  ctx.fillRect(0, 0, 512, 8);

  // Tiny square accent dot
  ctx.fillStyle = order === 1 ? '#C4161C' : '#161513';
  ctx.fillRect(18, 28, 16, 16);

  // Index + category in IBM Plex Mono
  ctx.fillStyle = '#8A857B';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText(`0${order} · ${category.toUpperCase()}`, 46, 44);

  // Large high-contrast Newsreader serif label (crystal clear from zoomed-out overhead camera!)
  ctx.fillStyle = '#161513';
  ctx.font = '500 62px "Newsreader", Georgia, serif';
  ctx.fillText(shortLabel, 18, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Subtle ground-printed "START" architectural marker on the central boulevard.
 */
function createStartGroundTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = '#161513';
  ctx.fillRect(0, 14, 512, 6);
  ctx.fillRect(0, 108, 512, 3);

  ctx.fillStyle = '#55514A';
  ctx.font = '500 28px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('00  ·  START CIRCUIT  ·  ↑', 256, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Compact architectural scale-model tree in warm paper/stone tones.
 */
function createMaquetteTree(type = 'column', scale = 1) {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: MUTED, roughness: 0.92 });
  const crownMat = new THREE.MeshStandardMaterial({ color: PAPER_3, roughness: 0.9 });

  if (type === 'column') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.1, 6), trunkMat);
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    group.add(trunk);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.1, 6), crownMat);
    spire.position.y = 2.45;
    spire.castShadow = true;
    spire.receiveShadow = true;
    addArchitecturalEdges(spire, LINE, 0.58);
    group.add(spire);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 1.9, 6), trunkMat);
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    group.add(trunk);

    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.1, 0.85, 8), crownMat);
    canopy.position.y = 2.25;
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    addArchitecturalEdges(canopy, LINE, 0.58);
    group.add(canopy);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Compact, crisp architectural plaster & charcoal-ink scale models designed specifically
 * to read with striking silhouettes from an elevated third-person / isometric overhead angle!
 */
function createMonument(exp) {
  const group = new THREE.Group();
  const animators = [];

  const plasterMat = new THREE.MeshStandardMaterial({
    color: PAPER_2,
    roughness: 0.88,
    metalness: 0.02,
  });
  const parchmentMat = new THREE.MeshStandardMaterial({
    color: PAPER_3,
    roughness: 0.9,
    metalness: 0.02,
  });
  const inkMat = new THREE.MeshStandardMaterial({
    color: INK,
    roughness: 0.58,
    metalness: 0.14,
  });
  const inkSoftMat = new THREE.MeshStandardMaterial({
    color: INK_2,
    roughness: 0.72,
    metalness: 0.08,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // Compact rectilinear architectural plinth (Mugi miniature floorplan feel)
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.36, 6.2), parchmentMat);
  base1.position.y = 0.18;
  base1.castShadow = true;
  base1.receiveShadow = true;
  addArchitecturalEdges(base1, INK_2, 0.55);
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.32, 4.8), plasterMat);
  base2.position.y = 0.52;
  base2.castShadow = true;
  base2.receiveShadow = true;
  addArchitecturalEdges(base2, MUTED, 0.7);
  group.add(base2);

  if (exp.id === 'fal') {
    // GPU Compute Monolith + spinning crimson/ink octahedron
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.6, 1.0), inkMat);
      fin.position.set(Math.cos(a) * 1.3, 3.0, Math.sin(a) * 1.3);
      fin.rotation.y = -a;
      fin.castShadow = true;
      group.add(fin);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.86, 0), plasterMat);
    core.position.y = 3.5;
    core.castShadow = true;
    addArchitecturalEdges(core, INK, 0.9);
    group.add(core);

    const coreAccent = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), redMat);
    coreAccent.position.y = 3.5;
    group.add(coreAccent);

    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.04, 8, 36),
      new THREE.MeshBasicMaterial({ color: INK })
    );
    orbit.position.y = 3.5;
    group.add(orbit);

    animators.push((t) => {
      core.rotation.y = t * 0.85;
      coreAccent.rotation.y = -t * 1.4;
      core.position.y = 3.5 + Math.sin(t * 1.8) * 0.18;
      coreAccent.position.y = core.position.y;
      orbit.rotation.x = t * 0.55;
      orbit.rotation.y = t * 0.35;
    });
  } else if (exp.id === 'nokia') {
    // Telecom Tower + Expanding Ink Radio Waves (great top-down silhouette!)
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.54, 5.4, 0.54), inkMat);
    mast.position.y = 3.35;
    mast.castShadow = true;
    group.add(mast);

    for (const y of [1.8, 3.3, 4.7]) {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 1.25), plasterMat);
      collar.position.y = y;
      addArchitecturalEdges(collar, INK, 0.78);
      group.add(collar);
    }

    const dishGroup = new THREE.Group();
    dishGroup.position.y = 5.55;
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      plasterMat
    );
    dish.rotation.x = Math.PI * 0.65;
    dish.castShadow = true;
    addArchitecturalEdges(dish, INK_2, 0.6);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), redMat);
    tip.position.y = 0.75;
    dishGroup.add(dish, tip);
    group.add(dishGroup);

    const waveRings = [];
    for (let i = 0; i < 3; i++) {
      const wave = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 0.92, 36),
        new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      wave.rotation.x = -Math.PI / 2;
      wave.position.y = 6.2;
      group.add(wave);
      waveRings.push(wave);
    }

    animators.push((t) => {
      dishGroup.rotation.y = t * 0.7;
      waveRings.forEach((w, idx) => {
        const phase = (t * 0.55 + idx / 3) % 1;
        w.scale.setScalar(0.55 + phase * 2.7);
        w.material.opacity = (1 - phase) * 0.5;
      });
    });
  } else if (exp.id === 'aselsan') {
    // Optical CV Dome + Orbiting Ink & Crimson Detection Boxes
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.6, 1.9), plasterMat);
    tower.position.y = 1.95;
    tower.castShadow = true;
    addArchitecturalEdges(tower, INK_2, 0.7);
    group.add(tower);

    const turret = new THREE.Group();
    turret.position.y = 3.8;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), inkMat);
    dome.castShadow = true;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.6, 14), plasterMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.8;
    addArchitecturalEdges(lens, INK, 0.8);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.08), redMat);
    sensor.position.z = 1.12;
    turret.add(dome, lens, sensor);
    group.add(turret);

    const boxOrbit = new THREE.Group();
    boxOrbit.position.y = 3.9;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.82, 0.82, 0.82)),
        new THREE.LineBasicMaterial({ color: i === 0 ? RED : INK })
      );
      wire.position.set(Math.cos(a) * 2.0, Math.sin(a * 2) * 0.28, Math.sin(a) * 2.0);
      boxOrbit.add(wire);
    }
    group.add(boxOrbit);

    animators.push((t) => {
      turret.rotation.y = Math.sin(t * 0.65) * 1.15;
      boxOrbit.rotation.y = -t * 0.52;
    });
  } else if (exp.id === 'metu') {
    // Campus Portal Arch + Floating Thesis Volume
    const pillarGeo = new THREE.BoxGeometry(0.66, 4.6, 0.75);
    const pL = new THREE.Mesh(pillarGeo, plasterMat);
    pL.position.set(-1.55, 2.95, 0);
    pL.castShadow = true;
    addArchitecturalEdges(pL, INK_2, 0.7);
    const pR = pL.clone();
    pR.position.x = 1.55;

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.6, 0.88), inkMat);
    lintel.position.set(0, 5.4, 0);
    lintel.castShadow = true;
    group.add(pL, pR, lintel);

    const thesisGroup = new THREE.Group();
    thesisGroup.position.set(0, 3.0, 0);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.28), inkMat);
    cover.castShadow = true;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.44, 0.32), plasterMat);
    const bookmark = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.34), redMat);
    bookmark.position.set(0.24, -0.62, 0);
    thesisGroup.add(cover, pages, bookmark);
    group.add(thesisGroup);

    animators.push((t) => {
      thesisGroup.rotation.y = t * 0.65;
      thesisGroup.position.y = 3.0 + Math.sin(t * 1.6) * 0.16;
    });
  } else if (exp.id === 'research') {
    // Architectural Microscope + Illuminated Slide
    const arm = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.22, 10, 22, Math.PI * 1.1), inkMat);
    arm.position.set(-0.2, 2.7, 0);
    arm.rotation.z = Math.PI * 0.55;
    arm.castShadow = true;
    group.add(arm);

    const stage = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 1.55), inkMat);
    stage.position.set(0.25, 1.85, 0);
    stage.castShadow = true;
    group.add(stage);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 2.1, 12), plasterMat);
    barrel.position.set(0.45, 3.9, 0);
    barrel.rotation.z = -0.24;
    barrel.castShadow = true;
    addArchitecturalEdges(barrel, INK, 0.72);
    group.add(barrel);

    const slideGroup = new THREE.Group();
    slideGroup.position.set(0.28, 2.45, 0);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.68), plasterMat);
    addArchitecturalEdges(slide, INK, 0.85);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.3), redMat);
    marker.position.y = 0.05;
    slideGroup.add(slide, marker);
    group.add(slideGroup);

    animators.push((t) => {
      slideGroup.rotation.y = t * 0.8;
      slideGroup.position.y = 2.45 + Math.sin(t * 1.9) * 0.15;
    });
  } else if (exp.id === 'startups') {
    // Architectural Portal + Rotating Mechanical Gear
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 4.1, 0.34), inkMat);
    frameL.position.set(-1.8, 2.7, 0);
    frameL.castShadow = true;
    const frameR = frameL.clone();
    frameR.position.x = 1.8;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.34, 0.34), inkMat);
    beam.position.set(0, 4.7, 0);
    group.add(frameL, frameR, beam);

    const gearGroup = new THREE.Group();
    gearGroup.position.y = 2.8;
    const gearRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.19, 10, 24), plasterMat);
    addArchitecturalEdges(gearRing, INK, 0.72);
    gearGroup.add(gearRing);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), inkSoftMat);
      tooth.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      tooth.rotation.z = a;
      gearGroup.add(tooth);
    }
    const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), redMat);
    gearGroup.add(hub);
    group.add(gearGroup);

    animators.push((t) => {
      gearGroup.rotation.z = t * 0.6;
      gearGroup.rotation.y = Math.sin(t * 0.7) * 0.35;
    });
  } else {
    // Projects, Talks & Writings: Architectural Ray-Tracing Spheres
    const podium = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 2.1), inkMat);
    podium.position.y = 1.2;
    podium.castShadow = true;
    group.add(podium);

    const mainSphere = new THREE.Mesh(new THREE.SphereGeometry(0.9, 22, 16), plasterMat);
    mainSphere.position.set(0, 3.25, 0);
    mainSphere.castShadow = true;
    addArchitecturalEdges(mainSphere, LINE, 0.52);
    group.add(mainSphere);

    const satellites = new THREE.Group();
    satellites.position.set(0, 3.25, 0);
    [INK, RED, INK_2].forEach((hex, idx) => {
      const a = (idx / 3) * Math.PI * 2;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 16, 14),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, metalness: 0.15 })
      );
      orb.position.set(Math.cos(a) * 1.65, Math.sin(a) * 0.4, Math.sin(a) * 1.65);
      orb.castShadow = true;
      satellites.add(orb);
    });
    group.add(satellites);

    animators.push((t) => {
      mainSphere.position.y = 3.25 + Math.sin(t * 1.5) * 0.15;
      satellites.rotation.y = t * 0.85;
      satellites.rotation.x = Math.sin(t * 0.55) * 0.2;
    });
  }

  return { group, animators };
}

/**
 * Builds the compact, overhead-glanceable archival paper (#F3EFE6) 3D diorama world.
 */
export function createWorldEnvironment(scene) {
  const animators = [];
  const colliders = [];
  const zoneVisuals = new Map();

  // Seamless archival paper void + gentle outer paper fade (far enough that entire circuit stays razor-sharp!)
  scene.background = new THREE.Color(PAPER);
  scene.fog = new THREE.Fog(PAPER, 88, 185);

  const groundShadow = new THREE.Mesh(
    new THREE.CircleGeometry(220, 64),
    new THREE.ShadowMaterial({ color: INK, opacity: 0.14 })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.receiveShadow = true;
  groundShadow.name = 'ground';
  scene.add(groundShadow);

  // Delicate architectural drafting rings & compass ticks printed onto the paper
  const draftLineMat = new THREE.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.6 });
  for (const radius of [13, 36]) {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0.012, Math.sin(a) * radius));
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), draftLineMat));
  }

  const crossPts = [
    new THREE.Vector3(-12, 0.014, 0),
    new THREE.Vector3(12, 0.014, 0),
    new THREE.Vector3(0, 0.014, -12),
    new THREE.Vector3(0, 0.014, 12),
  ];
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(crossPts), draftLineMat));

  // --- COMPACT PARCHMENT & INK CIRCUIT ROAD ---
  const roadTex = createPaperRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.92,
    metalness: 0.0,
  });

  const circuitCurve = new THREE.CatmullRomCurve3(
    CIRCUIT_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'catmullrom',
    0.5
  );
  const circuitRoad = createRoadRibbon(circuitCurve, {
    segments: 180,
    width: 4.8,
    y: 0.03,
    closed: true,
    repeatLen: 6.5,
    material: roadMat,
  });
  circuitRoad.name = 'ground';
  scene.add(circuitRoad);

  const boulevardCurve = new THREE.CatmullRomCurve3(
    BOULEVARD_POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false
  );
  const boulevardRoad = createRoadRibbon(boulevardCurve, {
    segments: 48,
    width: 4.6,
    y: 0.028,
    closed: false,
    repeatLen: 6.5,
    material: roadMat,
  });
  boulevardRoad.name = 'ground';
  scene.add(boulevardRoad);

  // Clean ground-printed START line & marker (no tall gantry blocking the overhead view!)
  const startTex = createStartGroundTexture();
  const startMarker = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 1.45),
    new THREE.MeshBasicMaterial({ map: startTex, transparent: true, depthWrite: false })
  );
  startMarker.rotation.x = -Math.PI / 2;
  startMarker.position.set(0, 0.052, 5.2);
  scene.add(startMarker);

  // Low architectural start bollards flanking the start line
  const bollardMat = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.6 });
  for (const side of [-3.1, 3.1]) {
    const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.42), bollardMat);
    bollard.position.set(side, 0.475, 5.2);
    bollard.castShadow = true;
    scene.add(bollard);
  }

  // --- 7 COMPACT FLOORPLAN PADS, MAQUETTES & OVERHEAD-LEGIBLE GROUND LABELS ---
  const padMat = new THREE.MeshStandardMaterial({
    color: PAPER_2,
    roughness: 0.92,
    metalness: 0.0,
  });

  WORLD_EXPERIENCES.forEach((exp) => {
    const [px, pz] = exp.position;
    const [mx, mz] = exp.monumentPosition;

    // Compact architectural floorplan square trigger pad (8.4 x 8.4m)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.06, 8.4), padMat);
    pad.position.set(px, 0.02, pz);
    pad.receiveShadow = true;
    pad.name = 'ground';
    addArchitecturalEdges(pad, INK_2, 0.65);
    scene.add(pad);

    // Inner architectural framing square that illuminates in Mugi Crimson (#C4161C) when active
    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(7.1, 0.02, 7.1));
    const frameMat = new THREE.LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.9 });
    const innerFrame = new THREE.LineSegments(frameGeo, frameMat);
    innerFrame.position.set(px, 0.062, pz);
    scene.add(innerFrame);

    // Monument sculpture placed neatly outside the pad
    const { group: monument, animators: monAnims } = createMonument(exp);
    monument.position.set(mx, 0, mz);
    const angleToPad = Math.atan2(px - mx, pz - mz);
    monument.rotation.y = angleToPad;
    scene.add(monument);
    animators.push(...monAnims);

    colliders.push({ x: mx, z: mz, radius: 3.3 });

    // Overhead-legible ground-printed site plan label positioned cleanly beside each station!
    const labelTex = createGroundLabelTexture({
      shortLabel: exp.shortLabel,
      category: exp.category,
      order: exp.order,
    });
    const labelMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 2.48),
      new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthWrite: false })
    );
    labelMesh.rotation.x = -Math.PI / 2;
    // Slightly angle label toward the south-southeast overhead camera so it always reads left-to-right!
    labelMesh.rotation.z = 0.22;

    // Place label just inward toward the center or slightly south of pad so it never hides behind monument
    const inDirX = -px / Math.max(Math.hypot(px, pz), 1);
    const inDirZ = -pz / Math.max(Math.hypot(px, pz), 1);
    labelMesh.position.set(px + inDirX * 6.4, 0.065, pz + inDirZ * 6.4);
    scene.add(labelMesh);

    zoneVisuals.set(exp.id, {
      innerFrame,
      frameMat,
    });
  });

  // --- SPARSE ARCHITECTURAL SCALE-MODEL TREES & PERIMETER PLINTHS ---
  const isClear = (x, z) => {
    if (Math.abs(x) < 6.5 && z > -24 && z < 15) return false;
    const r = Math.hypot(x, z);
    if (r > 15 && r < 34) return false;
    for (const exp of WORLD_EXPERIENCES) {
      if (Math.hypot(x - exp.position[0], z - exp.position[1]) < 10) return false;
      if (Math.hypot(x - exp.monumentPosition[0], z - exp.monumentPosition[1]) < 7.5) return false;
    }
    return true;
  };

  let seed = 4213;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 42; i++) {
    const isInner = i < 10;
    const angle = rand() * Math.PI * 2;
    const dist = isInner ? 6.5 + rand() * 7.5 : 37 + rand() * 24;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (!isClear(x, z)) continue;

    const tree = createMaquetteTree(rand() > 0.5 ? 'column' : 'canopy', 0.78 + rand() * 0.45);
    tree.position.set(x, 0, z);
    tree.rotation.y = rand() * Math.PI * 2;
    scene.add(tree);

    if (dist < 46) {
      colliders.push({ x, z, radius: 0.55 });
    }
  }

  // Subtle distant low paper contour blocks framing the site plan
  const contourMat = new THREE.MeshStandardMaterial({ color: PAPER_3, roughness: 0.94 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rand() * 0.2;
    const dist = 58 + rand() * 18;
    const w = 12 + rand() * 14;
    const h = 1.8 + rand() * 3.8;
    const d = 10 + rand() * 12;
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), contourMat);
    block.position.set(Math.cos(a) * dist, h / 2 - 0.15, Math.sin(a) * dist);
    block.rotation.y = rand() * Math.PI;
    addArchitecturalEdges(block, LINE, 0.35);
    scene.add(block);
  }

  // --- AUTOPILOT WAYPOINT MARKER ---
  const waypointGroup = new THREE.Group();
  waypointGroup.visible = false;
  const wpFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.0, 0.04, 2.0)),
    new THREE.LineBasicMaterial({ color: INK })
  );
  wpFrame.position.y = 0.09;
  const wpDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshBasicMaterial({ color: RED })
  );
  wpDiamond.position.y = 1.65;
  waypointGroup.add(wpFrame, wpDiamond);
  scene.add(waypointGroup);

  // --- GEOMETRIC PARTICLE POOL ---
  const MAX_PARTICLES = 50;
  const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: LINE,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    particles.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, baseScale: 1 });
  }
  let particleCursor = 0;

  function spawnParticle({ x, y, z, vx, vy, vz, color = LINE, scale = 1, life = 0.45 }) {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    p.mesh.position.set(x, y, z);
    p.mesh.material.color.setHex(color);
    p.mesh.material.opacity = 0.72;
    p.mesh.scale.setScalar(scale);
    p.mesh.visible = true;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.maxLife = life;
    p.baseScale = scale;
  }

  function updateEnvironment(t, dt, activeZoneId, visitedSet) {
    for (let i = 0; i < animators.length; i++) {
      animators[i](t);
    }

    zoneVisuals.forEach((vis, id) => {
      const isActive = id === activeZoneId;
      const isVisited = visitedSet.has(id);
      vis.frameMat.color.setHex(isActive ? RED : isVisited ? INK : LINE);
      vis.frameMat.opacity = isActive ? 1.0 : isVisited ? 0.78 : 0.65;
    });

    if (waypointGroup.visible) {
      wpDiamond.rotation.y = t * 2.8;
      wpDiamond.position.y = 1.65 + Math.sin(t * 4.2) * 0.22;
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const progress = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(p.baseScale * (1 + progress * 1.1));
      p.mesh.material.opacity = (1 - progress) * 0.56;
    }
  }

  return {
    colliders,
    waypointGroup,
    spawnParticle,
    updateEnvironment,
    circuitPoints2D: CIRCUIT_POINTS,
  };
}
