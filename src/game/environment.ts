// Realistic environment: buildings, trees, roads, decorations

import * as THREE from 'three';

export type TrackType = 'city' | 'desert' | 'mountain';

export interface TrackConfig {
  name: string;
  type: TrackType;
  arenaSize: number;
  groundColor: number;
  skyColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
}

export const TRACKS: Record<TrackType, TrackConfig> = {
  city: {
    name: 'Downtown Circuit',
    type: 'city',
    arenaSize: 250,
    groundColor: 0x2a2a2a,
    skyColor: 0x1a1a2e,
    fogColor: 0x1a1a2e,
    fogNear: 100,
    fogFar: 300,
  },
  desert: {
    name: 'Desert Drift',
    type: 'desert',
    arenaSize: 300,
    groundColor: 0x8b7355,
    skyColor: 0x87ceeb,
    fogColor: 0xc2a366,
    fogNear: 120,
    fogFar: 350,
  },
  mountain: {
    name: 'Mountain Pass',
    type: 'mountain',
    arenaSize: 220,
    groundColor: 0x3a5a3a,
    skyColor: 0x5a7a9a,
    fogColor: 0x8a9aaa,
    fogNear: 80,
    fogFar: 250,
  },
};

// Road network
export function createRoads(scene: THREE.Scene, config: TrackConfig): THREE.Mesh[] {
  const roads: THREE.Mesh[] = [];
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9, metalness: 0 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8 });
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xddddaa, emissive: 0x444422, emissiveIntensity: 0.3 });
  const half = config.arenaSize / 2;

  // Main roads - cross pattern
  const roadWidth = 14;
  const roadGeo = new THREE.PlaneGeometry(roadWidth, config.arenaSize);
  
  // North-South road
  const road1 = new THREE.Mesh(roadGeo, roadMat);
  road1.rotation.x = -Math.PI / 2;
  road1.position.y = 0.02;
  scene.add(road1);
  roads.push(road1);

  // East-West road
  const road2 = new THREE.Mesh(roadGeo, roadMat);
  road2.rotation.x = -Math.PI / 2;
  road2.rotation.z = Math.PI / 2;
  road2.position.y = 0.02;
  scene.add(road2);
  roads.push(road2);

  // Outer ring road
  const ringPositions = [
    { x: 0, z: half * 0.6, rz: Math.PI / 2 },
    { x: 0, z: -half * 0.6, rz: Math.PI / 2 },
    { x: half * 0.6, z: 0, rz: 0 },
    { x: -half * 0.6, z: 0, rz: 0 },
  ];
  
  const ringRoadGeo = new THREE.PlaneGeometry(12, config.arenaSize * 0.9);
  ringPositions.forEach(rp => {
    const r = new THREE.Mesh(ringRoadGeo, roadMat);
    r.rotation.x = -Math.PI / 2;
    r.rotation.z = rp.rz;
    r.position.set(rp.x, 0.02, rp.z);
    scene.add(r);
    roads.push(r);
  });

  // Diagonal drift roads
  const diagGeo = new THREE.PlaneGeometry(10, config.arenaSize * 0.7);
  [Math.PI / 4, -Math.PI / 4].forEach(angle => {
    const diag = new THREE.Mesh(diagGeo, roadMat);
    diag.rotation.x = -Math.PI / 2;
    diag.rotation.z = angle;
    diag.position.y = 0.02;
    scene.add(diag);
    roads.push(diag);
  });

  // Road center lines (dashed)
  for (let i = -half; i < half; i += 4) {
    if (Math.abs(i) % 8 < 4) {
      const lineGeo = new THREE.PlaneGeometry(0.15, 3);
      const line = new THREE.Mesh(lineGeo, lineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.03, i);
      scene.add(line);

      const line2 = new THREE.Mesh(lineGeo, lineMat);
      line2.rotation.x = -Math.PI / 2;
      line2.rotation.z = Math.PI / 2;
      line2.position.set(i, 0.03, 0);
      scene.add(line2);
    }
  }

  // Sidewalks along main roads
  const sidewalkGeo = new THREE.BoxGeometry(1.5, 0.15, config.arenaSize);
  [-roadWidth / 2 - 0.75, roadWidth / 2 + 0.75].forEach(x => {
    const sw = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    sw.position.set(x, 0.08, 0);
    scene.add(sw);
  });
  const sidewalkGeo2 = new THREE.BoxGeometry(config.arenaSize, 0.15, 1.5);
  [-roadWidth / 2 - 0.75, roadWidth / 2 + 0.75].forEach(z => {
    const sw = new THREE.Mesh(sidewalkGeo2, sidewalkMat);
    sw.position.set(0, 0.08, z);
    scene.add(sw);
  });

  return roads;
}

// Buildings
export function createBuildings(scene: THREE.Scene, config: TrackConfig): THREE.Mesh[] {
  const buildings: THREE.Mesh[] = [];
  const half = config.arenaSize / 2;

  const buildingColors = config.type === 'city'
    ? [0x334455, 0x445566, 0x223344, 0x556677, 0x2a3a4a, 0x3a4a5a]
    : config.type === 'desert'
    ? [0x8b7355, 0x9b8365, 0xa89070, 0x7a6245]
    : [0x4a5a4a, 0x5a6a5a, 0x3a4a3a, 0x6a7a6a];

  const windowMat = new THREE.MeshStandardMaterial({ 
    color: 0xffdd88, emissive: 0xffaa44, emissiveIntensity: 0.3, transparent: true, opacity: 0.7 
  });

  // Placement zones (avoid roads)
  const zones = [
    // Quadrants between roads
    { minX: 12, maxX: half * 0.5, minZ: 12, maxZ: half * 0.5 },
    { minX: -half * 0.5, maxX: -12, minZ: 12, maxZ: half * 0.5 },
    { minX: 12, maxX: half * 0.5, minZ: -half * 0.5, maxZ: -12 },
    { minX: -half * 0.5, maxX: -12, minZ: -half * 0.5, maxZ: -12 },
    // Outer areas
    { minX: half * 0.55, maxX: half * 0.9, minZ: -half * 0.8, maxZ: half * 0.8 },
    { minX: -half * 0.9, maxX: -half * 0.55, minZ: -half * 0.8, maxZ: half * 0.8 },
    { minX: -half * 0.8, maxX: half * 0.8, minZ: half * 0.55, maxZ: half * 0.9 },
    { minX: -half * 0.8, maxX: half * 0.8, minZ: -half * 0.9, maxZ: -half * 0.55 },
  ];

  const buildingCount = config.type === 'city' ? 50 : config.type === 'desert' ? 15 : 20;

  for (let i = 0; i < buildingCount; i++) {
    const zone = zones[i % zones.length];
    const bx = zone.minX + Math.random() * (zone.maxX - zone.minX);
    const bz = zone.minZ + Math.random() * (zone.maxZ - zone.minZ);
    
    const width = 4 + Math.random() * 8;
    const depth = 4 + Math.random() * 8;
    const height = config.type === 'city' 
      ? 8 + Math.random() * 35 
      : config.type === 'desert' 
      ? 3 + Math.random() * 8 
      : 4 + Math.random() * 12;

    const color = buildingColors[Math.floor(Math.random() * buildingColors.length)];
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1 });
    const geo = new THREE.BoxGeometry(width, height, depth);
    const building = new THREE.Mesh(geo, mat);
    building.position.set(bx, height / 2, bz);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
    buildings.push(building);

    // Windows on buildings
    if (height > 6) {
      const windowRows = Math.floor(height / 3);
      const windowCols = Math.floor(width / 2);
      for (let r = 0; r < windowRows; r++) {
        for (let c = 0; c < windowCols; c++) {
          if (Math.random() > 0.4) {
            const wGeo = new THREE.PlaneGeometry(0.8, 1.2);
            const w = new THREE.Mesh(wGeo, windowMat);
            const wx = -width / 2 + 1 + c * 2;
            const wy = 2 + r * 3;
            // Front face
            w.position.set(bx + wx, wy, bz + depth / 2 + 0.01);
            scene.add(w);
            // Back face
            const w2 = new THREE.Mesh(wGeo, windowMat);
            w2.position.set(bx + wx, wy, bz - depth / 2 - 0.01);
            w2.rotation.y = Math.PI;
            scene.add(w2);
          }
        }
      }
    }

    // Rooftop details for tall buildings
    if (height > 20 && config.type === 'city') {
      const antGeo = new THREE.CylinderGeometry(0.1, 0.1, 4, 6);
      const antMat = new THREE.MeshStandardMaterial({ color: 0x888888 });
      const ant = new THREE.Mesh(antGeo, antMat);
      ant.position.set(bx, height + 2, bz);
      scene.add(ant);
    }
  }

  return buildings;
}

// Trees
export function createTrees(scene: THREE.Scene, config: TrackConfig): THREE.Group[] {
  const trees: THREE.Group[] = [];
  const half = config.arenaSize / 2;
  
  const treeCount = config.type === 'mountain' ? 80 : config.type === 'city' ? 30 : 10;
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 0.9 });
  
  const leafColors = config.type === 'desert' 
    ? [0x6a8a3a, 0x7a9a4a] 
    : config.type === 'mountain' 
    ? [0x2a5a2a, 0x3a6a3a, 0x1a4a1a, 0x4a7a4a] 
    : [0x2a6a2a, 0x3a7a3a, 0x4a8a4a];

  for (let i = 0; i < treeCount; i++) {
    let tx: number, tz: number;
    // Place trees away from roads
    do {
      tx = -half * 0.9 + Math.random() * half * 1.8;
      tz = -half * 0.9 + Math.random() * half * 1.8;
    } while (Math.abs(tx) < 10 && Math.abs(tz) < half * 0.5 || 
             Math.abs(tz) < 10 && Math.abs(tx) < half * 0.5);

    const treeGroup = new THREE.Group();

    if (config.type === 'desert') {
      // Palm tree
      const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 6, 8);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 3;
      treeGroup.add(trunk);

      // Palm leaves
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4a8a2a, side: THREE.DoubleSide });
      for (let l = 0; l < 6; l++) {
        const leafGeo = new THREE.PlaneGeometry(0.8, 4);
        const leaf = new THREE.Mesh(leafGeo, leafMat);
        leaf.position.set(0, 6.5, 0);
        leaf.rotation.y = (l / 6) * Math.PI * 2;
        leaf.rotation.x = -0.5;
        treeGroup.add(leaf);
      }
    } else if (config.type === 'mountain') {
      // Pine / conifer
      const trunkGeo = new THREE.CylinderGeometry(0.15, 0.3, 3, 8);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.5;
      treeGroup.add(trunk);

      const leafColor = leafColors[Math.floor(Math.random() * leafColors.length)];
      const leafMat = new THREE.MeshStandardMaterial({ color: leafColor });
      
      // Layered cones
      const layers = 3 + Math.floor(Math.random() * 2);
      for (let l = 0; l < layers; l++) {
        const radius = 2.5 - l * 0.5;
        const coneGeo = new THREE.ConeGeometry(radius, 3, 8);
        const cone = new THREE.Mesh(coneGeo, leafMat);
        cone.position.y = 3 + l * 2;
        cone.castShadow = true;
        treeGroup.add(cone);
      }
    } else {
      // City tree - round
      const trunkGeo = new THREE.CylinderGeometry(0.2, 0.25, 3, 8);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.5;
      treeGroup.add(trunk);

      const leafColor = leafColors[Math.floor(Math.random() * leafColors.length)];
      const leafMat = new THREE.MeshStandardMaterial({ color: leafColor });
      const leafGeo = new THREE.SphereGeometry(2, 8, 8);
      const leaves = new THREE.Mesh(leafGeo, leafMat);
      leaves.position.y = 4.5;
      leaves.castShadow = true;
      treeGroup.add(leaves);
    }

    treeGroup.position.set(tx, 0, tz);
    // Random scale variation
    const scale = 0.7 + Math.random() * 0.6;
    treeGroup.scale.setScalar(scale);
    scene.add(treeGroup);
    trees.push(treeGroup);
  }

  return trees;
}

// Street lamps
export function createStreetLamps(scene: THREE.Scene, config: TrackConfig) {
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.8 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xffeecc, emissive: 0xffddaa, emissiveIntensity: 2 });
  const half = config.arenaSize / 2;

  // Along main roads
  for (let i = -half * 0.8; i < half * 0.8; i += 20) {
    [-9, 9].forEach(offset => {
      const poleGeo = new THREE.CylinderGeometry(0.1, 0.15, 6, 6);
      const pole = new THREE.Mesh(poleGeo, lampMat);
      pole.position.set(offset, 3, i);
      scene.add(pole);

      const armGeo = new THREE.BoxGeometry(2, 0.1, 0.1);
      const arm = new THREE.Mesh(armGeo, lampMat);
      arm.position.set(offset + (offset > 0 ? -1 : 1), 6, i);
      scene.add(arm);

      const bulbGeo = new THREE.SphereGeometry(0.3, 8, 8);
      const bulb = new THREE.Mesh(bulbGeo, lightMat);
      bulb.position.set(offset + (offset > 0 ? -2 : 2), 5.8, i);
      scene.add(bulb);

      // Point light
      const light = new THREE.PointLight(0xffddaa, 0.5, 25);
      light.position.set(offset + (offset > 0 ? -2 : 2), 5.5, i);
      scene.add(light);
    });
  }
}

// Barriers & guardrails
export function createBarriers(scene: THREE.Scene, config: TrackConfig): THREE.Mesh[] {
  const barriers: THREE.Mesh[] = [];
  const half = config.arenaSize / 2;
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xcc4444, metalness: 0.3, roughness: 0.6 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.9 });

  // Arena walls - concrete barriers
  const wallH = 2.5;
  const wallGeo1 = new THREE.BoxGeometry(config.arenaSize, wallH, 1.5);
  const wallGeo2 = new THREE.BoxGeometry(1.5, wallH, config.arenaSize);
  
  const wallConfigs = [
    { geo: wallGeo1, pos: [0, wallH / 2, half] as const },
    { geo: wallGeo1, pos: [0, wallH / 2, -half] as const },
    { geo: wallGeo2, pos: [half, wallH / 2, 0] as const },
    { geo: wallGeo2, pos: [-half, wallH / 2, 0] as const },
  ];

  wallConfigs.forEach(w => {
    const wall = new THREE.Mesh(w.geo, concreteMat);
    wall.position.set(w.pos[0], w.pos[1], w.pos[2]);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    barriers.push(wall);

    // Red stripe on top
    const stripeGeo = w.geo === wallGeo1 
      ? new THREE.BoxGeometry(config.arenaSize, 0.3, 1.6)
      : new THREE.BoxGeometry(1.6, 0.3, config.arenaSize);
    const stripe = new THREE.Mesh(stripeGeo, barrierMat);
    stripe.position.set(w.pos[0], wallH + 0.15, w.pos[2]);
    scene.add(stripe);
  });

  return barriers;
}

// Ground details (tire marks, patches)
export function createGroundDetails(scene: THREE.Scene, config: TrackConfig) {
  // Dirt/sand patches for desert
  if (config.type === 'desert') {
    const patchMat = new THREE.MeshStandardMaterial({ color: 0xa09070, roughness: 1 });
    for (let i = 0; i < 20; i++) {
      const size = 5 + Math.random() * 15;
      const patchGeo = new THREE.CircleGeometry(size, 12);
      const patch = new THREE.Mesh(patchGeo, patchMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(
        (Math.random() - 0.5) * config.arenaSize * 0.8,
        0.01,
        (Math.random() - 0.5) * config.arenaSize * 0.8
      );
      scene.add(patch);
    }
  }

  // Mountain rocks
  if (config.type === 'mountain') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.9 });
    for (let i = 0; i < 30; i++) {
      const size = 0.5 + Math.random() * 2;
      const rockGeo = new THREE.DodecahedronGeometry(size, 0);
      const rock = new THREE.Mesh(rockGeo, rockMat);
      let rx: number, rz: number;
      const h = config.arenaSize / 2;
      do {
        rx = (Math.random() - 0.5) * config.arenaSize * 0.85;
        rz = (Math.random() - 0.5) * config.arenaSize * 0.85;
      } while (Math.abs(rx) < 10 || Math.abs(rz) < 10);
      rock.position.set(rx, size * 0.3, rz);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      rock.castShadow = true;
      scene.add(rock);
    }
  }
}
