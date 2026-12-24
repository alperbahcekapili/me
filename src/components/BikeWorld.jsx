import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { CIRCUIT_POINTS, WORLD_EXPERIENCES } from '../data/worldExperiences';
import { createSportBike } from '../world/createSportBike';
import { createWorldEnvironment } from '../world/createWorldEnvironment';
import { BikeEngineAudio } from '../world/engineAudio';
import './BikeWorld.css';

const SPAWN_POS = { x: 0, z: 9, yaw: 0 };
const VISITED_STORAGE_KEY = 'alper_3d_visited_stops';

function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function findNearestCircuitIndex(x, z) {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < CIRCUIT_POINTS.length; i++) {
    const d = Math.hypot(x - CIRCUIT_POINTS[i][0], z - CIRCUIT_POINTS[i][1]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function buildCircuitWaypoints(fromX, fromZ, targetExp) {
  const [tx, tz] = targetExp.position;
  const directDist = Math.hypot(tx - fromX, tz - fromZ);

  if (directDist < 19 || (Math.abs(fromX) < 7 && fromZ > -6 && targetExp.id === 'fal')) {
    return [{ x: tx, z: tz, expId: targetExp.id }];
  }

  const n = CIRCUIT_POINTS.length;
  const startIdx = findNearestCircuitIndex(fromX, fromZ);
  const endIdx = findNearestCircuitIndex(tx, tz);

  const cwSteps = (endIdx - startIdx + n) % n;
  const ccwSteps = (startIdx - endIdx + n) % n;
  const stepDir = cwSteps <= ccwSteps ? 1 : -1;
  const steps = Math.min(cwSteps, ccwSteps);

  const waypoints = [];
  if (Math.hypot(fromX, fromZ) < 14 && Math.abs(fromX) < 7) {
    waypoints.push({ x: 0, z: -12 });
  }

  for (let s = 0; s < steps; s++) {
    const idx = (startIdx + s * stepDir + n) % n;
    const [wx, wz] = CIRCUIT_POINTS[idx];
    if (Math.hypot(wx - fromX, wz - fromZ) > 5.5) {
      waypoints.push({ x: wx, z: wz });
    }
  }

  waypoints.push({ x: tx, z: tz, expId: targetExp.id });
  return waypoints;
}

function loadVisitedFromStorage() {
  try {
    const raw = window.sessionStorage.getItem(VISITED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Crisp 5-point geometric star mark matching mugi.alperbahcekapili.com.tr/tanitim/ */
const StarMark = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="mugi-star">
    <polygon
      points="12,1.5 14.9,8.6 22.5,9.3 16.7,14.2 18.5,21.7 12,17.7 5.5,21.7 7.3,14.2 1.5,9.3 9.1,8.6"
      fill="currentColor"
    />
  </svg>
);

const BikeWorld = ({ onSwitchToClassic }) => {
  const mountRef = useRef(null);
  const navigate = useNavigate();

  const controlsRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    drift: false,
  });
  const autopilotQueueRef = useRef([]);
  const bikePosRef = useRef({ x: SPAWN_POS.x, z: SPAWN_POS.z });
  const cameraModeRef = useRef('diorama');
  const activeZoneIdRef = useRef(null);
  const dismissedZoneIdRef = useRef(null);
  const visitedSetRef = useRef(new Set(loadVisitedFromStorage()));
  const audioRef = useRef(null);
  const waypointRef = useRef(null);
  const resetBikeFnRef = useRef(null);

  const [activeExperience, setActiveExperience] = useState(null);
  const [visitedIds, setVisitedIds] = useState(() => Array.from(visitedSetRef.current));
  const [hudTelemetry, setHudTelemetry] = useState({
    kmh: 0,
    gear: 'N',
    rpm: 0,
    boosting: false,
    x: SPAWN_POS.x,
    z: SPAWN_POS.z,
    yaw: SPAWN_POS.yaw,
  });
  const [showWelcome, setShowWelcome] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [cameraMode, setCameraMode] = useState('diorama');
  const [autopilotTargetLabel, setAutopilotTargetLabel] = useState(null);

  const navigateToExperience = useCallback((exp) => {
    setShowWelcome(false);
    dismissedZoneIdRef.current = null;
    const { x, z } = bikePosRef.current;
    autopilotQueueRef.current = buildCircuitWaypoints(x, z, exp);
    setAutopilotTargetLabel(exp.shortLabel);
    if (waypointRef.current) {
      waypointRef.current.position.set(exp.position[0], 0, exp.position[1]);
      waypointRef.current.visible = true;
    }
  }, []);

  const handleNextStop = useCallback(() => {
    const currentIdx = activeExperience
      ? WORLD_EXPERIENCES.findIndex((e) => e.id === activeExperience.id)
      : -1;
    const nextExp = WORLD_EXPERIENCES[(currentIdx + 1) % WORLD_EXPERIENCES.length];
    navigateToExperience(nextExp);
  }, [activeExperience, navigateToExperience]);

  const handleDismissCard = useCallback(() => {
    if (activeExperience) {
      dismissedZoneIdRef.current = activeExperience.id;
      setActiveExperience(null);
    }
  }, [activeExperience]);

  const handleToggleSound = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new BikeEngineAudio();
    }
    const next = audioRef.current.toggle();
    setSoundOn(next);
  }, []);

  const handleToggleCamera = useCallback(() => {
    const next = cameraModeRef.current === 'diorama' ? 'overview' : 'diorama';
    cameraModeRef.current = next;
    setCameraMode(next);
  }, []);

  const handleResetBike = useCallback(() => {
    resetBikeFnRef.current?.();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / container.clientHeight,
      0.5,
      360
    );

    // Quiet, crisp architectural studio daylight preserving true #F3EFE6 paper tone
    const hemiLight = new THREE.HemisphereLight(0xfaf7f0, 0xe9e3d6, 1.35);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffdf8, 1.35);
    sunLight.position.set(-28, 52, -24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 160;
    const shadowRange = 42;
    sunLight.shadow.camera.left = -shadowRange;
    sunLight.shadow.camera.right = shadowRange;
    sunLight.shadow.camera.top = shadowRange;
    sunLight.shadow.camera.bottom = -shadowRange;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fillLight = new THREE.DirectionalLight(0xf3efe6, 0.42);
    fillLight.position.set(34, 24, 42);
    scene.add(fillLight);

    const world = createWorldEnvironment(scene);
    waypointRef.current = world.waypointGroup;

    const bike = createSportBike();
    bike.root.scale.setScalar(1.38);
    bike.root.position.set(SPAWN_POS.x, 0, SPAWN_POS.z);
    bike.root.rotation.y = SPAWN_POS.yaw;
    scene.add(bike.root);

    const initLookX = SPAWN_POS.x * 0.45;
    const initLookZ = SPAWN_POS.z * 0.45 - 2;
    const state = {
      x: SPAWN_POS.x,
      z: SPAWN_POS.z,
      yaw: SPAWN_POS.yaw,
      speed: 0,
      steer: 0,
      lean: 0,
      pitch: 0,
      camPos: new THREE.Vector3(initLookX + 16, 44, initLookZ + 40),
      camLook: new THREE.Vector3(initLookX, 0.4, initLookZ),
      particleTimer: 0,
      hudTimer: 0,
    };

    camera.position.copy(state.camPos);
    camera.lookAt(state.camLook);

    resetBikeFnRef.current = () => {
      state.x = SPAWN_POS.x;
      state.z = SPAWN_POS.z;
      state.yaw = SPAWN_POS.yaw;
      state.speed = 0;
      state.steer = 0;
      state.lean = 0;
      state.pitch = 0;
      bikePosRef.current = { x: SPAWN_POS.x, z: SPAWN_POS.z };
      autopilotQueueRef.current = [];
      world.waypointGroup.visible = false;
      setAutopilotTargetLabel(null);
      dismissedZoneIdRef.current = null;
      activeZoneIdRef.current = null;
      setActiveExperience(null);
    };

    const onKeyDown = (e) => {
      const code = e.code;
      const ctrl = controlsRef.current;
      let manualInput = false;

      if (code === 'KeyW' || code === 'ArrowUp') {
        ctrl.up = true;
        manualInput = true;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        ctrl.down = true;
        manualInput = true;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        ctrl.left = true;
        manualInput = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        ctrl.right = true;
        manualInput = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        ctrl.boost = true;
      } else if (code === 'Space') {
        ctrl.drift = true;
        e.preventDefault();
      } else if (code === 'KeyR') {
        resetBikeFnRef.current?.();
      } else if (code === 'KeyC') {
        handleToggleCamera();
      } else if (code === 'Escape') {
        if (activeZoneIdRef.current) {
          dismissedZoneIdRef.current = activeZoneIdRef.current;
          setActiveExperience(null);
        }
      }

      if (manualInput) {
        setShowWelcome(false);
        if (autopilotQueueRef.current.length > 0) {
          autopilotQueueRef.current = [];
          world.waypointGroup.visible = false;
          setAutopilotTargetLabel(null);
        }
      }
    };

    const onKeyUp = (e) => {
      const code = e.code;
      const ctrl = controlsRef.current;
      if (code === 'KeyW' || code === 'ArrowUp') ctrl.up = false;
      else if (code === 'KeyS' || code === 'ArrowDown') ctrl.down = false;
      else if (code === 'KeyA' || code === 'ArrowLeft') ctrl.left = false;
      else if (code === 'KeyD' || code === 'ArrowRight') ctrl.right = false;
      else if (code === 'ShiftLeft' || code === 'ShiftRight') ctrl.boost = false;
      else if (code === 'Space') ctrl.drift = false;
    };

    const onBlur = () => {
      controlsRef.current = {
        up: false,
        down: false,
        left: false,
        right: false,
        boost: false,
        drift: false,
      };
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let pointerDownPos = null;

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e) => {
      if (!pointerDownPos) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 8) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        // If user clicked directly on or near any experience station/monument, route along the circuit to it!
        let clickedExp = null;
        let bestExpDist = 8.5;
        for (let i = 0; i < WORLD_EXPERIENCES.length; i++) {
          const exp = WORLD_EXPERIENCES[i];
          const dp = Math.hypot(hit.x - exp.position[0], hit.z - exp.position[1]);
          const dm = Math.hypot(hit.x - exp.monumentPosition[0], hit.z - exp.monumentPosition[1]);
          const d = Math.min(dp, dm);
          if (d < bestExpDist) {
            bestExpDist = d;
            clickedExp = exp;
          }
        }

        if (clickedExp) {
          navigateToExperience(clickedExp);
          return;
        }

        const clampedDist = Math.min(Math.hypot(hit.x, hit.z), 48);
        const angle = Math.atan2(hit.z, hit.x);
        const tx = Math.cos(angle) * clampedDist;
        const tz = Math.sin(angle) * clampedDist;

        setShowWelcome(false);
        dismissedZoneIdRef.current = null;
        autopilotQueueRef.current = [{ x: tx, z: tz }];
        setAutopilotTargetLabel('Waypoint');
        world.waypointGroup.position.set(tx, 0, tz);
        world.waypointGroup.visible = true;
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const ctrl = controlsRef.current;
      let throttle = (ctrl.up ? 1 : 0) - (ctrl.down ? 1 : 0);
      let steerInput = (ctrl.left ? 1 : 0) - (ctrl.right ? 1 : 0);
      let isBoosting = ctrl.boost && throttle > 0;
      const isDrifting = ctrl.drift && Math.abs(state.speed) > 5;

      // Road-following multi-waypoint autopilot tuned for the compact architectural circuit
      const queue = autopilotQueueRef.current;
      if (queue.length > 0) {
        const target = queue[0];
        const isFinal = queue.length === 1;
        const dx = target.x - state.x;
        const dz = target.z - state.z;
        const dist = Math.hypot(dx, dz);

        const arrivalThreshold = isFinal ? 2.6 : 6.2;
        const stoppedEnough = !isFinal || Math.abs(state.speed) < 2.8 || dist < 1.5;
        if (dist < arrivalThreshold && stoppedEnough) {
          queue.shift();
          if (queue.length === 0) {
            world.waypointGroup.visible = false;
            setAutopilotTargetLabel(null);
            state.speed *= 0.2;
            throttle = 0;
            steerInput = 0;
          }
        } else {
          const desiredYaw = Math.atan2(-dx, -dz);
          let diff = normalizeAngle(desiredYaw - state.yaw);

          // Predictive obstacle avoidance so autopilot gracefully steers around monument plinths
          const fwdX = -Math.sin(state.yaw);
          const fwdZ = -Math.cos(state.yaw);
          for (let i = 0; i < world.colliders.length; i++) {
            const col = world.colliders[i];
            const toX = col.x - state.x;
            const toZ = col.z - state.z;
            const cDist = Math.hypot(toX, toZ);
            const avoidR = col.radius + 3.2;
            if (cDist < avoidR && cDist > 0.01) {
              const along = toX * fwdX + toZ * fwdZ;
              if (along > -0.5) {
                // Cross product tells us whether collider is to left or right of heading
                const side = fwdX * toZ - fwdZ * toX;
                const avoidDir = side >= 0 ? 1 : -1;
                diff += avoidDir * (1 - cDist / avoidR) * 1.4;
              }
            }
          }

          steerInput = THREE.MathUtils.clamp(diff * 2.5, -1, 1);

          const cruiseSpeed = isFinal ? Math.min(18, Math.max(2.0, (dist - 1.2) * 1.15)) : 19;
          const desiredSpeed = cruiseSpeed * (1 - Math.min(Math.abs(diff) / 2.0, 0.6));
          if (state.speed < desiredSpeed) {
            throttle = 0.96;
            isBoosting = (!isFinal || dist > 14) && Math.abs(diff) < 0.25;
          } else {
            throttle = -THREE.MathUtils.clamp((state.speed - desiredSpeed) * 0.34, 0.38, 1.0);
          }
        }
      }

      // Responsive motorcycle physics scaled for the compact circuit
      const maxForward = isBoosting ? 24 : 17;
      const maxReverse = -6.0;
      const accelRate = isBoosting ? 20 : 13.5;
      const brakeRate = 22;
      const coastDrag = isDrifting ? 6.0 : 4.2;

      if (throttle > 0) {
        state.speed += throttle * accelRate * dt;
      } else if (throttle < 0) {
        if (state.speed > 0.5) {
          state.speed -= Math.abs(throttle) * brakeRate * dt;
        } else {
          state.speed += throttle * 7.5 * dt;
        }
      } else {
        const drag = Math.sign(state.speed) * Math.min(Math.abs(state.speed), coastDrag * dt);
        state.speed -= drag;
      }

      if (state.speed > maxForward) {
        state.speed = THREE.MathUtils.lerp(state.speed, maxForward, 5 * dt);
      }
      state.speed = THREE.MathUtils.clamp(state.speed, maxReverse, 26);

      const speedAbs = Math.abs(state.speed);
      const speedFactor = Math.min(speedAbs / 4.2, 1);
      const highSpeedDamp = 1 - Math.min(speedAbs / 34, 0.36);
      const driftTurnBonus = isDrifting ? 1.38 : 1.0;
      const reverseFlip = state.speed < -0.2 ? -1 : 1;

      state.steer = THREE.MathUtils.lerp(state.steer, steerInput, 11 * dt);
      const yawRate = state.steer * 2.85 * speedFactor * highSpeedDamp * driftTurnBonus * reverseFlip;
      state.yaw = normalizeAngle(state.yaw + yawRate * dt);

      const fx = -Math.sin(state.yaw);
      const fz = -Math.cos(state.yaw);
      state.x += fx * state.speed * dt;
      state.z += fz * state.speed * dt;
      bikePosRef.current.x = state.x;
      bikePosRef.current.z = state.z;

      const worldR = Math.hypot(state.x, state.z);
      if (worldR > 54) {
        const pull = (worldR - 54) * 0.85;
        state.x -= (state.x / worldR) * pull;
        state.z -= (state.z / worldR) * pull;
        state.speed *= 0.92;
      }

      // Smooth tangential slide & yaw deflection around monument plinths so bike never gets pinned/stuck
      const bikeRadius = 1.15;
      for (let i = 0; i < world.colliders.length; i++) {
        const col = world.colliders[i];
        const cdx = state.x - col.x;
        const cdz = state.z - col.z;
        const dist = Math.hypot(cdx, cdz);
        const minDist = col.radius + bikeRadius;
        if (dist < minDist && dist > 0.001) {
          const nx = cdx / dist;
          const nz = cdz / dist;
          const push = minDist - dist;
          state.x += nx * push;
          state.z += nz * push;

          // Gently deflect heading along the tangent so holding throttle glides smoothly around the plinth
          const inward = -(fx * nx + fz * nz);
          if (inward > 0 && state.speed > 0.2) {
            const cross = fx * nz - fz * nx;
            const slideSign = cross >= 0 ? -1 : 1;
            state.yaw = normalizeAngle(state.yaw + slideSign * inward * 3.4 * dt);
            state.speed *= 0.96;
          }
        }
      }

      const targetLean = state.steer * Math.min(speedAbs / 11, 1) * (isDrifting ? 0.64 : 0.52) * reverseFlip;
      state.lean = THREE.MathUtils.lerp(state.lean, targetLean, 9 * dt);

      const isBraking = throttle < 0 && state.speed > 1.0;
      const targetPitch = isBoosting
        ? 0.085
        : throttle > 0 && state.speed < 12
          ? 0.04
          : isBraking
            ? -0.07
            : 0;
      state.pitch = THREE.MathUtils.lerp(state.pitch, targetPitch, 8 * dt);

      bike.root.position.set(state.x, 0, state.z);
      bike.root.rotation.y = state.yaw;
      bike.leanGroup.rotation.z = state.lean;
      bike.leanGroup.rotation.x = state.pitch;
      bike.frontForkGroup.rotation.y = state.steer * 0.44;
      bike.headGroup.rotation.y = state.steer * 0.36;

      const distTraveled = state.speed * dt;
      bike.frontWheel.rotation.x -= distTraveled / bike.wheelRadii.front;
      bike.rearWheel.rotation.x -= distTraveled / bike.wheelRadii.rear;

      bike.brakeLightMat.emissiveIntensity = isBraking ? 2.8 : 0.75;
      if (isBoosting && state.speed > 3) {
        bike.boostFlame.material.opacity = 0.72 + Math.random() * 0.25;
        bike.boostFlame.scale.set(1, 0.85 + Math.random() * 0.45, 1);
      } else {
        bike.boostFlame.material.opacity = THREE.MathUtils.lerp(bike.boostFlame.material.opacity, 0, 14 * dt);
      }

      // Subtle Mugi paper/ink/red geometric trail motes
      state.particleTimer += dt;
      if (state.particleTimer > 0.036) {
        state.particleTimer = 0;
        const rearX = state.x - fx * 1.15;
        const rearZ = state.z - fz * 1.15;

        if (isDrifting && speedAbs > 4.5) {
          world.spawnParticle({
            x: rearX + (Math.random() - 0.5) * 0.22,
            y: 0.2,
            z: rearZ + (Math.random() - 0.5) * 0.22,
            vx: (Math.random() - 0.5) * 1.0,
            vy: 0.7 + Math.random() * 0.45,
            vz: (Math.random() - 0.5) * 1.0,
            color: 0xcbc4b5,
            scale: 1.1,
            life: 0.5,
          });
        } else if (isBoosting && speedAbs > 3.5) {
          world.spawnParticle({
            x: rearX,
            y: 0.65,
            z: rearZ,
            vx: -fx * 2.4 + (Math.random() - 0.5) * 0.6,
            vy: 0.35 + Math.random() * 0.4,
            vz: -fz * 2.4 + (Math.random() - 0.5) * 0.6,
            color: Math.random() > 0.35 ? 0xc4161c : 0x55514a,
            scale: 0.62,
            life: 0.28,
          });
        }
      }

      // Experience Zone Proximity Check
      let foundZone = null;
      let nearestDist = Infinity;
      for (let i = 0; i < WORLD_EXPERIENCES.length; i++) {
        const exp = WORLD_EXPERIENCES[i];
        const d = Math.hypot(state.x - exp.position[0], state.z - exp.position[1]);
        if (d < exp.triggerRadius && d < nearestDist) {
          nearestDist = d;
          foundZone = exp;
        }
      }

      const foundId = foundZone ? foundZone.id : null;
      if (foundId !== activeZoneIdRef.current) {
        activeZoneIdRef.current = foundId;
        if (!foundId) {
          dismissedZoneIdRef.current = null;
          setActiveExperience(null);
        } else if (foundId !== dismissedZoneIdRef.current) {
          setActiveExperience(foundZone);
          if (!visitedSetRef.current.has(foundId)) {
            visitedSetRef.current.add(foundId);
            const updated = Array.from(visitedSetRef.current);
            setVisitedIds(updated);
            try {
              window.sessionStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify(updated));
            } catch {
              // Ignore storage quota errors
            }
          }
        }
      }

      // Keep shadow frustum stable over the compact circuit so all landmarks cast sharp shadows
      sunLight.position.set(state.x * 0.25 - 28, 52, state.z * 0.25 - 24);
      sunLight.target.position.set(state.x * 0.25, 0, state.z * 0.25);
      sunLight.target.updateMatrixWorld();

      // ELEVATED ZOOMED-OUT THIRD-PERSON OVERHEAD DIORAMA CAMERA (Never behind the bike!)
      const isOverview = cameraModeRef.current === 'overview';
      const speedNorm = Math.min(speedAbs / 22, 1);

      let desiredLookX;
      let desiredLookZ;
      let desiredCamX;
      let desiredCamY;
      let desiredCamZ;

      if (isOverview) {
        // Full-circuit architectural overview showing all 7 stations simultaneously
        desiredLookX = 0;
        desiredLookZ = 0;
        desiredCamX = 18;
        desiredCamY = 64;
        desiredCamZ = 54;
      } else {
        // Elevated 3/4 overhead third-person diorama camera: tracks bike smoothly while showing the map around it
        // Shift camera look target right when experience panel is open on the right so bike & station sit cleanly in the open left-center!
        const drawerShiftX = foundZone && foundId !== dismissedZoneIdRef.current ? 12.0 : 0;
        desiredLookX = state.x * 0.62 + drawerShiftX;
        desiredLookZ = state.z * 0.62 - 1.0;
        desiredCamX = desiredLookX + 15;
        desiredCamY = 43 + speedNorm * 3.5;
        desiredCamZ = desiredLookZ + 39 + speedNorm * 2.5;
      }

      const camSmooth = 1 - Math.exp(-4.2 * dt);
      state.camPos.x = THREE.MathUtils.lerp(state.camPos.x, desiredCamX, camSmooth);
      state.camPos.y = THREE.MathUtils.lerp(state.camPos.y, desiredCamY, camSmooth);
      state.camPos.z = THREE.MathUtils.lerp(state.camPos.z, desiredCamZ, camSmooth);

      state.camLook.x = THREE.MathUtils.lerp(state.camLook.x, desiredLookX, camSmooth * 1.15);
      state.camLook.y = THREE.MathUtils.lerp(state.camLook.y, 0.4, camSmooth * 1.15);
      state.camLook.z = THREE.MathUtils.lerp(state.camLook.z, desiredLookZ, camSmooth * 1.15);

      camera.position.copy(state.camPos);
      camera.lookAt(state.camLook);

      const targetFov = isOverview ? 36 : 34 + speedNorm * 2.0;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 5 * dt);
        camera.updateProjectionMatrix();
      }

      world.updateEnvironment(elapsed, dt, activeZoneIdRef.current, visitedSetRef.current);
      if (audioRef.current) {
        audioRef.current.update(speedAbs / 30, isBoosting);
      }

      state.hudTimer += dt;
      if (state.hudTimer > 0.055) {
        state.hudTimer = 0;
        const kmh = Math.round(speedAbs * 5.2);
        const gear =
          state.speed < -0.5
            ? 'R'
            : kmh < 3
              ? 'N'
              : String(Math.min(6, Math.max(1, Math.ceil(kmh / 32))));
        const rpm = kmh < 3 ? 0.12 : Math.min(1, ((kmh % 32) / 32) * 0.72 + 0.28);

        setHudTelemetry({
          kmh,
          gear,
          rpm,
          boosting: isBoosting,
          x: state.x,
          z: state.z,
          yaw: state.yaw,
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      audioRef.current?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [handleToggleCamera]);

  const bindHoldControl = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      setShowWelcome(false);
      autopilotQueueRef.current = [];
      setAutopilotTargetLabel(null);
      if (waypointRef.current) waypointRef.current.visible = false;
      controlsRef.current[key] = true;
    },
    onPointerUp: () => {
      controlsRef.current[key] = false;
    },
    onPointerLeave: () => {
      controlsRef.current[key] = false;
    },
    onPointerCancel: () => {
      controlsRef.current[key] = false;
    },
  });

  // Minimap coordinate mapping (-34..34 -> 0..120)
  const mapCoord = (v) => ((v + 34) / 68) * 120;
  const circuitSvgPoints = CIRCUIT_POINTS.map(
    ([x, z]) => `${mapCoord(x).toFixed(1)},${mapCoord(z).toFixed(1)}`
  ).join(' ');
  const bikeMapX = mapCoord(hudTelemetry.x);
  const bikeMapY = mapCoord(hudTelemetry.z);
  const bikeHeadingDeg = (-hudTelemetry.yaw * 180) / Math.PI;
  const progressPct = (visitedIds.length / WORLD_EXPERIENCES.length) * 100;

  return (
    <div className="bike-world-root">
      {/* Seamless #F3EFE6 3D Maquette Canvas */}
      <div
        ref={mountRef}
        id="bike-world-canvas-container"
        className="bike-world-canvas"
        aria-label="Interactive 3D sport bike architectural portfolio"
      />

      {/* MUGI-STYLE BOXLESS TOP MASTHEAD */}
      <header className="mugi-topbar">
        <div className="mugi-brand">
          <StarMark size={19} />
          <h1>Alper Bahçekapılı</h1>
        </div>

        <div className="mugi-top-right">
          <nav className="mugi-nav-links" aria-label="External profiles">
            <a href="https://github.com/alperbahcekapili" target="_blank" rel="noreferrer">
              GITHUB
            </a>
            <a href="https://www.linkedin.com/in/alper-bahcekapili/" target="_blank" rel="noreferrer">
              LINKEDIN
            </a>
            <a href="https://scholar.google.com/citations?user=jJjKReQAAAAJ&hl=en" target="_blank" rel="noreferrer">
              SCHOLAR
            </a>
          </nav>

          {/* Segmented sharp-cornered control strip matching Mugi's .langs switcher */}
          <div className="mugi-segmented" role="group" aria-label="World controls">
            <button
              type="button"
              id="btn-toggle-sound"
              className={soundOn ? 'is-active' : ''}
              onClick={handleToggleSound}
              title="Toggle engine sound"
            >
              {soundOn ? 'AUDIO' : 'MUTE'}
            </button>
            <button
              type="button"
              id="btn-toggle-camera"
              className={cameraMode === 'overview' ? 'is-active' : ''}
              onClick={handleToggleCamera}
              title="Switch camera zoom (C)"
            >
              {cameraMode === 'diorama' ? 'DIORAMA' : 'OVERVIEW'}
            </button>
            <button
              type="button"
              id="btn-reset-bike"
              onClick={handleResetBike}
              title="Return to start (R)"
            >
              RESET
            </button>
            <button
              type="button"
              id="btn-classic-view"
              className="is-classic"
              onClick={onSwitchToClassic}
            >
              CLASSIC
            </button>
          </div>
        </div>
      </header>

      {/* AUTOPILOT STATUS CHIP (Mugi sharp rectangular #chip style) */}
      <AnimatePresence>
        {autopilotTargetLabel && !activeExperience && (
          <motion.div
            className="mugi-status-chip"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
          >
            <span className="chip-dot" />
            CRUISING TO {autopilotTargetLabel.toUpperCase()} · WASD TO STEER
          </motion.div>
        )}
      </AnimatePresence>

      {/* BOTTOM-LEFT EDITORIAL CAPTION (Mugi boxless serif #cap over paper) */}
      <AnimatePresence>
        {showWelcome && !activeExperience && (
          <motion.aside
            className="mugi-hero-caption"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
          >
            <div className="mugi-eyebrow">00 · APPLIED MLE @ FAL.AI · METU MSc</div>
            <h2>Ride through my journey.</h2>
            <p className="mugi-caption-hint">
              WASD / ARROWS TO RIDE · SHIFT BOOST · SPACE DRIFT · CLICK GROUND OR ANY STOP
            </p>
            <div className="mugi-caption-actions">
              <button
                type="button"
                id="btn-start-riding"
                className="mugi-btn-ink"
                onClick={() => setShowWelcome(false)}
              >
                TAKE THE HANDLEBARS
              </button>
              <button
                type="button"
                id="btn-autopilot-tour"
                className="mugi-btn-outline"
                onClick={() => navigateToExperience(WORLD_EXPERIENCES[0])}
              >
                AUTO-RIDE TO FAL.AI →
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* FLOATING EXPERIENCE CONSOLE (Mugi #log / .console aesthetic: 0px radius, 2px top ink rule) */}
      <AnimatePresence>
        {activeExperience && (
          <motion.section
            key={activeExperience.id}
            id="experience-detail-card"
            className="mugi-console"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            aria-live="polite"
          >
            <div className="console-head">
              <div className="console-meta">
                <span className={`console-badge ${activeExperience.order === 1 ? 'is-red' : ''}`}>
                  <StarMark size={9} />
                </span>
                <span className="console-label">
                  0{activeExperience.order} · {activeExperience.category}
                </span>
              </div>
              <button
                type="button"
                className="console-close"
                onClick={handleDismissCard}
                aria-label="Close experience panel"
              >
                ×
              </button>
            </div>

            <div className="console-title-block">
              <h2>{activeExperience.title}</h2>
              <p className="console-role">{activeExperience.role}</p>
              <div className="console-dates">
                <span>{activeExperience.date}</span>
                {activeExperience.location && <span> · {activeExperience.location}</span>}
              </div>
            </div>

            <div className="console-body">
              <p className="console-summary">{activeExperience.summary}</p>

              {activeExperience.highlights && (
                <ul className="console-list">
                  {activeExperience.highlights.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}

              {activeExperience.courses && (
                <div className="console-section">
                  <h3>GRADUATE COURSEWORK (GPA 4.00)</h3>
                  <ul className="console-courses">
                    {activeExperience.courses.map((course, idx) => (
                      <li key={idx}>
                        <span>{course.title}</span>
                        <span className="course-meta">{course.meta}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeExperience.papers && (
                <div className="console-section">
                  <h3>PUBLICATIONS & THESIS</h3>
                  <div className="console-subrows">
                    {activeExperience.papers.map((paper, idx) => (
                      <article key={idx} className="subrow-item">
                        <div className="subrow-meta">
                          <span>{paper.venue}</span>
                          <span className="subrow-tag">{paper.citations}</span>
                        </div>
                        <p className="subrow-title">{paper.title}</p>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {activeExperience.timeline && (
                <div className="console-section">
                  <h3>MILESTONES</h3>
                  <div className="console-subrows">
                    {activeExperience.timeline.map((step, idx) => (
                      <div key={idx} className="subrow-item">
                        <div className="subrow-meta">
                          <strong>{step.place}</strong>
                          <span>{step.role} · {step.date}</span>
                        </div>
                        <p className="subrow-desc">{step.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeExperience.links && activeExperience.links.length > 0 && (
                <div className="console-links">
                  {activeExperience.links.map((lnk, idx) =>
                    lnk.external ? (
                      <a
                        key={idx}
                        href={lnk.href}
                        target="_blank"
                        rel="noreferrer"
                        className="mugi-btn-outline"
                      >
                        {lnk.label} ↗
                      </a>
                    ) : (
                      <button
                        key={idx}
                        type="button"
                        className="mugi-btn-outline"
                        onClick={() => navigate(lnk.href)}
                      >
                        {lnk.label} →
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="console-footer">
              <button
                type="button"
                id="btn-next-stop"
                className="mugi-btn-ink console-next-btn"
                onClick={handleNextStop}
              >
                RIDE TO NEXT STOP →
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ARCHITECTURAL MINIMAP (Sharp 0px square frame above bottom timeline) */}
      <div className="mugi-minimap" aria-label="Circuit blueprint map">
        <svg viewBox="0 0 120 120" className="minimap-svg">
          <line
            x1={mapCoord(0)}
            y1={mapCoord(11)}
            x2={mapCoord(0)}
            y2={mapCoord(-21)}
            className="minimap-road"
          />
          <polygon points={circuitSvgPoints} className="minimap-road" />

          {WORLD_EXPERIENCES.map((exp) => {
            const cx = mapCoord(exp.position[0]);
            const cy = mapCoord(exp.position[1]);
            const isActive = activeExperience?.id === exp.id;
            const isVisited = visitedIds.includes(exp.id);
            return (
              <g
                key={exp.id}
                className="minimap-pin"
                onClick={() => navigateToExperience(exp)}
              >
                <rect
                  x={cx - (isActive ? 4 : 3)}
                  y={cy - (isActive ? 4 : 3)}
                  width={isActive ? 8 : 6}
                  height={isActive ? 8 : 6}
                  fill={isActive ? '#C4161C' : isVisited ? '#161513' : '#F3EFE6'}
                  stroke={isActive ? '#C4161C' : '#161513'}
                  strokeWidth="1.2"
                />
                <title>{exp.title}</title>
              </g>
            );
          })}

          <g
            transform={`translate(${bikeMapX.toFixed(1)}, ${bikeMapY.toFixed(1)}) rotate(${bikeHeadingDeg.toFixed(1)})`}
          >
            <polygon points="0,-5.5 3.6,4.2 0,2.2 -3.6,4.2" fill="#C4161C" stroke="#F3EFE6" strokeWidth="0.9" />
          </g>
        </svg>
      </div>

      {/* MUGI-STYLE BOTTOM TIMELINE & TELEMETRY BAR (#ctl / #bar) */}
      <footer className="mugi-bottom-bar">
        <div className="mugi-telemetry" aria-label="Bike telemetry">
          <span className={`tele-speed ${hudTelemetry.boosting ? 'is-boost' : ''}`}>
            {String(hudTelemetry.kmh).padStart(3, '0')}
          </span>
          <span className="tele-unit">KM/H</span>
          <span className="tele-sep">·</span>
          <span className="tele-gear">G{hudTelemetry.gear}</span>
          <span className="tele-sep">·</span>
          <span className="tele-stops">
            {visitedIds.length}/{WORLD_EXPERIENCES.length}
          </span>
        </div>

        {/* Hairline 2px progress track + clickable stop ticks */}
        <div className="mugi-track-wrap">
          <div className="mugi-track-line" aria-hidden="true">
            <div className="mugi-track-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <nav className="mugi-stop-ticks" aria-label="Experience stations">
            {WORLD_EXPERIENCES.map((exp) => {
              const isActive = activeExperience?.id === exp.id;
              const isVisited = visitedIds.includes(exp.id);
              return (
                <button
                  key={exp.id}
                  type="button"
                  id={`route-stop-${exp.id}`}
                  className={`mugi-tick-btn ${isActive ? 'is-active' : ''} ${isVisited ? 'is-visited' : ''}`}
                  onClick={() => navigateToExperience(exp)}
                  title={`Auto-ride to ${exp.title}`}
                >
                  <span className="tick-mark" />
                  <span className="tick-label">
                    0{exp.order} {exp.shortLabel}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </footer>

      {/* TOUCH CONTROLS (Mobile / Tablet) */}
      <div className="touch-controls" aria-label="Touch driving controls">
        <div className="touch-group">
          <button type="button" className="touch-btn" {...bindHoldControl('left')}>←</button>
          <button type="button" className="touch-btn" {...bindHoldControl('right')}>→</button>
        </div>
        <div className="touch-group">
          <button type="button" className="touch-btn" {...bindHoldControl('down')}>BRAKE</button>
          <button type="button" className="touch-btn touch-btn-gas" {...bindHoldControl('up')}>GAS</button>
        </div>
      </div>
    </div>
  );
};

export default BikeWorld;
