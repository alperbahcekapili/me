import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Loads the complete 35k-triangle CC0 3D Sport Motorcycle + Rider GLB model (/models/sportbike.glb)
 * styled cohesively into Mugi's archival paper (#F3EFE6), charcoal ink (#161513), and crimson (#C4161C) palette.
 * Oriented facing -Z (forward) with ground contact cleanly aligned at y = 0.
 */
export function createSportBike() {
  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  root.add(leanGroup);

  // Dummy sub-groups preserved for API compatibility with BikeWorld's physics loop
  const frontForkGroup = new THREE.Group();
  const frontWheel = new THREE.Group();
  const rearWheel = new THREE.Group();
  const headGroup = new THREE.Group();
  leanGroup.add(frontForkGroup, frontWheel, rearWheel, headGroup);

  // Dynamic brake light material (will bind directly to the GLB's "Tail light" mesh material once loaded)
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xc4161c,
    emissive: 0xc4161c,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });

  // Subtle crimson boost exhaust cone aligned behind the right muffler
  const flameGeo = new THREE.ConeGeometry(0.08, 0.55, 10);
  flameGeo.rotateX(Math.PI / 2 - 0.25);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xc4161c,
    transparent: true,
    opacity: 0.0,
  });
  const boostFlame = new THREE.Mesh(flameGeo, flameMat);
  boostFlame.position.set(0.24, 0.56, 1.15);
  leanGroup.add(boostFlame);

  // Soft warm-charcoal contact shadow disc grounding the bike on #F3EFE6 archival paper
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(22, 21, 19, 0.3)');
  grad.addColorStop(0.65, 'rgba(22, 21, 19, 0.11)');
  grad.addColorStop(1, 'rgba(22, 21, 19, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 2.75),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.05;
  root.add(contactShadow);

  const loader = new GLTFLoader();
  const modelUrl = `${import.meta.env.BASE_URL}models/sportbike.glb`;

  const readyPromise = loader
    .loadAsync(modelUrl)
    .then((gltf) => {
      const model = gltf.scene;

      // Normalize dimensions to ~2.35m length, centered in XZ with lowest point resting cleanly on y = 0
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const targetLength = 2.35;
      const scale = targetLength / (size.z || 2.13);
      model.scale.setScalar(scale);
      model.position.set(
        -center.x * scale,
        -box.min.y * scale,
        -center.z * scale
      );

      // Tune materials harmoniously to Mugi's archival paper, ink & crimson palette and enable shadows
      model.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;

        const mat = obj.material;
        if (!mat) return;
        const name = (mat.name || '').toLowerCase();

        if (name.includes('tail light')) {
          obj.material = brakeLightMat;
        } else if (name.includes('motorcycle red') || name.includes('helmet stripe')) {
          mat.color.setHex(0xc4161c);
          mat.roughness = 0.36;
          mat.metalness = 0.14;
        } else if (name === 'helmet') {
          mat.color.setHex(0xf3efe6);
          mat.roughness = 0.3;
        } else if (name.includes('rider jacket') || name.includes('tyre')) {
          mat.color.setHex(0x161513);
          mat.roughness = 0.72;
        }
      });

      leanGroup.add(model);
      if (typeof window !== 'undefined') {
        window.__BIKE_MODEL_READY__ = true;
      }
    })
    .catch((err) => {
      console.error('Failed to load sportbike.glb:', err);
    });

  return {
    root,
    leanGroup,
    frontForkGroup,
    frontWheel,
    rearWheel,
    headGroup,
    brakeLightMat,
    boostFlame,
    wheelRadii: { front: 0.34, rear: 0.36 },
    readyPromise,
  };
}
