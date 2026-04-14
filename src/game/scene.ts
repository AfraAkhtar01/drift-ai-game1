// Three.js scene setup: track, car mesh, lighting, weather

import * as THREE from 'three';
import { 
  createRoads, createBuildings, createTrees, createStreetLamps, 
  createBarriers, createGroundDetails, TRACKS, type TrackType, type TrackConfig 
} from './environment';

export interface GameScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  carGroup: THREE.Group;
  carBody: THREE.Mesh;
  wheels: THREE.Mesh[];
  ground: THREE.Mesh;
  walls: THREE.Mesh[];
  cones: THREE.Mesh[];
  aiCar: THREE.Group | null;
  ambientLight: THREE.AmbientLight;
  dirLight: THREE.DirectionalLight;
  fog: THREE.Fog;
  trackConfig: TrackConfig;
}

export function createGameScene(canvas: HTMLCanvasElement, trackType: TrackType = 'city'): GameScene {
  const config = TRACKS[trackType];
  const ARENA_SIZE = config.arenaSize;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(config.skyColor);
  const fog = new THREE.Fog(config.fogColor, config.fogNear, config.fogFar);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(0, 12, -18);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = trackType === 'desert' ? 1.5 : 1.2;

  // Lights
  const ambientLight = new THREE.AmbientLight(
    trackType === 'desert' ? 0xffeedd : 0x334466,
    trackType === 'desert' ? 0.8 : 0.6
  );
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffeedd, trackType === 'desert' ? 1.8 : 1.2);
  dirLight.position.set(30, 50, 20);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 200;
  dirLight.shadow.camera.left = -120;
  dirLight.shadow.camera.right = 120;
  dirLight.shadow.camera.top = 120;
  dirLight.shadow.camera.bottom = -120;
  scene.add(dirLight);

  // Hemisphere light for sky color
  const hemiLight = new THREE.HemisphereLight(
    trackType === 'desert' ? 0x87ceeb : trackType === 'mountain' ? 0x8899aa : 0x334466,
    trackType === 'desert' ? 0x8b7355 : 0x1a1a2e,
    0.4
  );
  scene.add(hemiLight);

  // Ground
  const groundGeo = new THREE.PlaneGeometry(ARENA_SIZE, ARENA_SIZE);
  const groundMat = new THREE.MeshStandardMaterial({
    color: config.groundColor,
    roughness: 0.85,
    metalness: 0.05,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Grid for city
  if (trackType === 'city') {
    const gridHelper = new THREE.GridHelper(ARENA_SIZE, 50, 0x222233, 0x1a1a25);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);
  }

  // Environment
  createRoads(scene, config);
  createBuildings(scene, config);
  createTrees(scene, config);
  createStreetLamps(scene, config);
  const walls = createBarriers(scene, config);
  createGroundDetails(scene, config);

  // Cones for drift challenges
  const cones: THREE.Mesh[] = [];
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6600, emissive: 0x441100 });
  const coneStripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const conePositions = [
    [20, 20], [-20, 20], [20, -20], [-20, -20],
    [40, 0], [-40, 0], [0, 40], [0, -40],
    [60, 30], [-60, -30], [30, 60], [-30, -60],
    [15, 50], [-15, -50], [50, 15], [-50, -15],
  ];
  conePositions.forEach(([cx, cz]) => {
    const coneGroup = new THREE.Group();
    const geo = new THREE.ConeGeometry(0.5, 1.5, 8);
    const cone = new THREE.Mesh(geo, coneMat);
    cone.position.y = 0.75;
    cone.castShadow = true;
    coneGroup.add(cone);
    // Base
    const baseGeo = new THREE.BoxGeometry(1.2, 0.1, 1.2);
    const base = new THREE.Mesh(baseGeo, coneMat);
    base.position.y = 0.05;
    coneGroup.add(base);

    coneGroup.position.set(cx, 0, cz);
    scene.add(coneGroup);
    cones.push(cone);
  });

  // Car - more detailed
  const carGroup = createDetailedCar();
  const carBody = carGroup.children[0] as THREE.Mesh;
  
  // Wheels
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.3 });
  const tireGeo = new THREE.TorusGeometry(0.38, 0.12, 8, 16);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 });
  const wheelPositions = [
    [-1.15, 0.38, 1.6], [1.15, 0.38, 1.6],
    [-1.15, 0.38, -1.4], [1.15, 0.38, -1.4],
  ];
  wheelPositions.forEach(([wx, wy, wz]) => {
    const wheelGroup = new THREE.Group();
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheelGroup.add(wheel);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    wheelGroup.add(tire);
    wheelGroup.position.set(wx, wy, wz);
    carGroup.add(wheelGroup);
    wheels.push(wheel);
  });

  carGroup.position.y = 0;
  scene.add(carGroup);

  return {
    scene, camera, renderer, carGroup, carBody, wheels, ground, walls, cones,
    aiCar: null, ambientLight, dirLight, fog, trackConfig: config,
  };
}

function createDetailedCar(): THREE.Group {
  const carGroup = new THREE.Group();

  // Body - lower wider
  const bodyGeo = new THREE.BoxGeometry(2.3, 0.6, 4.8);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff2244, metalness: 0.85, roughness: 0.15 });
  const carBody = new THREE.Mesh(bodyGeo, bodyMat);
  carBody.position.y = 0.6;
  carBody.castShadow = true;
  carGroup.add(carBody);

  // Hood slope
  const hoodGeo = new THREE.BoxGeometry(2.1, 0.3, 1.5);
  const hood = new THREE.Mesh(hoodGeo, bodyMat);
  hood.position.set(0, 1.05, 1.3);
  hood.rotation.x = -0.1;
  carGroup.add(hood);

  // Roof / cabin
  const roofGeo = new THREE.BoxGeometry(1.9, 0.5, 1.8);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x111122, metalness: 0.9, roughness: 0.1 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 1.35, -0.2);
  carGroup.add(roof);

  // Windshield
  const windshieldGeo = new THREE.PlaneGeometry(1.8, 0.7);
  const glassMat = new THREE.MeshStandardMaterial({ 
    color: 0x4488cc, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.5 
  });
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 1.3, 0.75);
  windshield.rotation.x = -0.4;
  carGroup.add(windshield);

  // Rear window
  const rearWindow = new THREE.Mesh(windshieldGeo, glassMat);
  rearWindow.position.set(0, 1.3, -1.15);
  rearWindow.rotation.x = 0.4;
  carGroup.add(rearWindow);

  // Trunk / rear
  const trunkGeo = new THREE.BoxGeometry(2.1, 0.35, 1.2);
  const trunk = new THREE.Mesh(trunkGeo, bodyMat);
  trunk.position.set(0, 0.95, -1.6);
  trunk.rotation.x = 0.05;
  carGroup.add(trunk);

  // Spoiler
  const spoilerGeo = new THREE.BoxGeometry(1.8, 0.08, 0.5);
  const spoilerMat = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.8 });
  const spoiler = new THREE.Mesh(spoilerGeo, spoilerMat);
  spoiler.position.set(0, 1.3, -2.2);
  carGroup.add(spoiler);
  // Spoiler supports
  [-0.6, 0.6].forEach(x => {
    const supGeo = new THREE.BoxGeometry(0.06, 0.25, 0.06);
    const sup = new THREE.Mesh(supGeo, spoilerMat);
    sup.position.set(x, 1.15, -2.2);
    carGroup.add(sup);
  });

  // Headlights
  const hlGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 3 });
  [-0.8, 0.8].forEach(x => {
    const hl = new THREE.Mesh(hlGeo, hlMat);
    hl.position.set(x, 0.55, 2.4);
    carGroup.add(hl);
  });

  // Taillights
  const tlGeo = new THREE.BoxGeometry(0.5, 0.15, 0.08);
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 2 });
  [-0.7, 0.7].forEach(x => {
    const tl = new THREE.Mesh(tlGeo, tlMat);
    tl.position.set(x, 0.6, -2.4);
    carGroup.add(tl);
  });

  // Side skirts
  const skirtGeo = new THREE.BoxGeometry(0.08, 0.15, 4.2);
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [-1.18, 1.18].forEach(x => {
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(x, 0.35, 0);
    carGroup.add(skirt);
  });

  return carGroup;
}

export function updateCarVisual(gs: GameScene, x: number, z: number, rotation: number, driftAngle: number, speed: number) {
  gs.carGroup.position.set(x, 0, z);
  gs.carGroup.rotation.y = rotation + driftAngle * 0.5;

  const wheelSpin = speed * 0.05;
  gs.wheels.forEach(w => {
    w.rotation.x += wheelSpin;
  });
}

export function updateCamera(gs: GameScene, x: number, z: number, rotation: number, mode: 'third' | 'top') {
  if (mode === 'top') {
    gs.camera.position.set(x, 80, z);
    gs.camera.lookAt(x, 0, z);
  } else {
    const camDist = 16;
    const camHeight = 8;
    const targetX = x - Math.sin(rotation) * camDist;
    const targetZ = z - Math.cos(rotation) * camDist;
    gs.camera.position.lerp(new THREE.Vector3(targetX, camHeight, targetZ), 0.06);
    gs.camera.lookAt(x, 1.5, z);
  }
}

export function setWeather(gs: GameScene, rain: boolean) {
  if (rain) {
    gs.scene.background = new THREE.Color(0x050810);
    gs.fog.color.set(0x050810);
    gs.ambientLight.intensity = 0.3;
    gs.dirLight.intensity = 0.4;
    (gs.ground.material as THREE.MeshStandardMaterial).color.set(0x101020);
  } else {
    const c = gs.trackConfig;
    gs.scene.background = new THREE.Color(c.skyColor);
    gs.fog.color.set(c.fogColor);
    gs.ambientLight.intensity = 0.6;
    gs.dirLight.intensity = 1.2;
    (gs.ground.material as THREE.MeshStandardMaterial).color.set(c.groundColor);
  }
}

export function setTimeOfDay(gs: GameScene, night: boolean) {
  if (night) {
    gs.ambientLight.intensity = 0.15;
    gs.dirLight.intensity = 0.1;
    gs.dirLight.color.set(0x4466aa);
    gs.scene.background = new THREE.Color(0x020408);
    gs.fog.color.set(0x020408);
  } else {
    const c = gs.trackConfig;
    gs.ambientLight.intensity = 0.6;
    gs.dirLight.intensity = 1.2;
    gs.dirLight.color.set(0xffeedd);
    gs.scene.background = new THREE.Color(c.skyColor);
    gs.fog.color.set(c.fogColor);
  }
}

export function setCarColor(gs: GameScene, color: string) {
  (gs.carBody.material as THREE.MeshStandardMaterial).color.set(color);
  // Also color hood, trunk etc (children 1,5)
  [1, 5].forEach(i => {
    const child = gs.carGroup.children[i];
    if (child instanceof THREE.Mesh) {
      (child.material as THREE.MeshStandardMaterial).color.set(color);
    }
  });
}

export function createAICar(gs: GameScene): THREE.Group {
  const aiGroup = new THREE.Group();
  const bodyGeo = new THREE.BoxGeometry(2.2, 0.6, 4.5);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2244ff, metalness: 0.85, roughness: 0.15 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.6;
  body.castShadow = true;
  aiGroup.add(body);

  const roofGeo = new THREE.BoxGeometry(1.8, 0.5, 1.8);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x112288, metalness: 0.8, roughness: 0.1 });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 1.3, -0.3);
  aiGroup.add(roof);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [[-1.1, 0.35, 1.5], [1.1, 0.35, 1.5], [-1.1, 0.35, -1.4], [1.1, 0.35, -1.4]].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, y, z);
    w.rotation.z = Math.PI / 2;
    aiGroup.add(w);
  });

  aiGroup.position.set(10, 0, 10);
  gs.scene.add(aiGroup);
  gs.aiCar = aiGroup;
  return aiGroup;
}

export function updateAICar(aiCar: THREE.Group, time: number, difficulty: number) {
  const radius = 40 + Math.sin(time * 0.3) * 15;
  const speed = 0.3 + difficulty * 0.2;
  aiCar.position.x = Math.sin(time * speed) * radius;
  aiCar.position.z = Math.cos(time * speed) * radius;
  aiCar.rotation.y = time * speed + Math.PI;
}

export function disposeScene(gs: GameScene) {
  gs.renderer.dispose();
  gs.scene.traverse(obj => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
  });
}

export const getArenaHalf = (config: TrackConfig) => config.arenaSize / 2;
export const ARENA_HALF = 125; // default for city
