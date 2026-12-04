import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Locale } from '../types';
import {
  AZERBAIJAN_PATH,
  EURASIA_COUNTRY_PATHS,
  MAP_COORDS,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../data/eurasiaMapData';

interface ExportCorridorAnimationProps {
  locale: Locale;
  customCities?: Record<string, Record<string, string>>;
}

const WORLD_SCALE = 0.05; // 1440 -> 72 units wide, 700 -> 35 units deep

function toWorld(pt: [number, number], y = 0): THREE.Vector3 {
  return new THREE.Vector3(
    (pt[0] - MAP_WIDTH / 2) * WORLD_SCALE,
    y,
    (pt[1] - MAP_HEIGHT / 2) * WORLD_SCALE
  );
}

// Parse simple M/L/Z SVG path into THREE.Shape polygons in world XZ coordinates
function parseSvgToShapes(d: string): THREE.Shape[] {
  const shapes: THREE.Shape[] = [];
  const subpaths = d.split('M').filter(Boolean);
  for (const sub of subpaths) {
    const clean = sub.replace(/Z/g, '').trim();
    const pairs = clean.split('L').map((p) => p.split(',').map(Number));
    if (pairs.length < 3) continue;
    const shape = new THREE.Shape();
    pairs.forEach(([px, py], idx) => {
      if (!Number.isFinite(px) || !Number.isFinite(py)) return;
      const wx = (px - MAP_WIDTH / 2) * WORLD_SCALE;
      const wy = -(py - MAP_HEIGHT / 2) * WORLD_SCALE; // rotated -PI/2 on X maps shape Y -> -Z
      if (idx === 0) shape.moveTo(wx, wy);
      else shape.lineTo(wx, wy);
    });
    shape.closePath();
    shapes.push(shape);
  }
  return shapes;
}

// ── 3D WIDE-BODY CARGO AIRCRAFT BUILDER ───────────────────────────────────────
function createCargoPlane3D(accentColor: number): THREE.Group {
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.15,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.4,
    metalness: 0.2,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x00243e,
    roughness: 0.35,
    metalness: 0.2,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.3,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.1,
    metalness: 0.85,
  });

  // Main Fuselage (aligned along +Z forward)
  const fuselageGeo = new THREE.CylinderGeometry(0.16, 0.14, 1.55, 16);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, whiteMat);
  fuselage.castShadow = true;
  group.add(fuselage);

  // Nose Cone
  const noseGeo = new THREE.ConeGeometry(0.16, 0.42, 16);
  noseGeo.rotateX(Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, whiteMat);
  nose.position.z = 0.98;
  nose.castShadow = true;
  group.add(nose);

  // Cockpit Windshield Band
  const glassGeo = new THREE.BoxGeometry(0.18, 0.07, 0.14);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(0, 0.085, 0.82);
  group.add(glass);

  // Tail Cone
  const tailConeGeo = new THREE.ConeGeometry(0.14, 0.45, 16);
  tailConeGeo.rotateX(-Math.PI / 2);
  const tailCone = new THREE.Mesh(tailConeGeo, bellyMat);
  tailCone.position.z = -0.98;
  tailCone.castShadow = true;
  group.add(tailCone);

  // Swept Main Wings (ExtrudeShape)
  const makeWing = (side: 1 | -1) => {
    const ws = new THREE.Shape();
    ws.moveTo(0, 0.28);
    ws.lineTo(side * 1.18, -0.34);
    ws.lineTo(side * 1.18, -0.5);
    ws.lineTo(0, -0.18);
    ws.closePath();

    const wGeo = new THREE.ExtrudeGeometry(ws, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    wGeo.rotateX(Math.PI / 2);
    const wing = new THREE.Mesh(wGeo, whiteMat);
    wing.position.set(0, 0.01, 0.08);
    wing.rotation.z = side * 0.06; // subtle dihedral
    wing.castShadow = true;
    group.add(wing);

    // Winglet tip
    const wlGeo = new THREE.BoxGeometry(0.025, 0.15, 0.14);
    const wl = new THREE.Mesh(wlGeo, accentMat);
    wl.position.set(side * 1.17, 0.12, -0.34);
    wl.rotation.z = -side * 0.22;
    wl.castShadow = true;
    group.add(wl);

    // Two Under-wing Turbine Pods per wing
    [0.44, 0.78].forEach((offset, i) => {
      const podGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.28, 12);
      podGeo.rotateX(Math.PI / 2);
      const pod = new THREE.Mesh(podGeo, navyMat);
      pod.position.set(side * offset, -0.06, 0.1 - i * 0.16);
      pod.castShadow = true;
      group.add(pod);
    });
  };
  makeWing(1);
  makeWing(-1);

  // Vertical Tail Fin
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.34, 0);
  finShape.lineTo(-0.5, 0.42);
  finShape.lineTo(-0.24, 0.42);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.03,
    bevelEnabled: false,
  });
  finGeo.rotateY(Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, navyMat);
  fin.position.set(-0.015, 0.09, -0.72);
  fin.castShadow = true;
  group.add(fin);

  // Accent Stripe on Tail Fin
  const stripeGeo = new THREE.BoxGeometry(0.036, 0.1, 0.2);
  const stripe = new THREE.Mesh(stripeGeo, accentMat);
  stripe.position.set(0, 0.36, -0.99);
  stripe.rotation.x = 0.35;
  group.add(stripe);

  // Horizontal Tailplanes
  const hStabGeo = new THREE.BoxGeometry(0.84, 0.025, 0.18);
  const hStab = new THREE.Mesh(hStabGeo, whiteMat);
  hStab.position.set(0, 0.06, -0.98);
  hStab.castShadow = true;
  group.add(hStab);

  group.scale.setScalar(1.22);
  return group;
}

// ── 3D ARTICULATED SEMI-TRUCK (TIR) BUILDER ───────────────────────────────────
interface TruckRig {
  tractor: THREE.Group;
  trailer: THREE.Group;
}

function createCargoTruck3D(accentColor: number): TruckRig {
  const tractor = new THREE.Group();
  const trailer = new THREE.Group();

  const cabMat = new THREE.MeshStandardMaterial({
    color: 0x00243e,
    roughness: 0.32,
    metalness: 0.25,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.32,
    metalness: 0.18,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.7,
    metalness: 0.1,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.08,
    metalness: 0.9,
  });

  const wheelGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.055, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  // Tractor Chassis & Cab-Over Body (aligned along +Z)
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.3), cabMat);
  cabBody.position.set(0, 0.2, 0.06);
  cabBody.castShadow = true;
  tractor.add(cabBody);

  // Roof Aerodynamic Spoiler
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.22), whiteMat);
  roof.position.set(0, 0.36, 0.03);
  roof.castShadow = true;
  tractor.add(roof);

  // Cab Windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.11, 0.02), glassMat);
  windshield.position.set(0, 0.25, 0.21);
  tractor.add(windshield);

  // Front Grille Accent
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.09, 0.02), accentMat);
  grille.position.set(0, 0.13, 0.21);
  tractor.add(grille);

  // Tractor Chassis Frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.45), darkMat);
  frame.position.set(0, 0.08, -0.02);
  tractor.add(frame);

  // Tractor Wheels (4 wheels)
  [
    [-0.14, 0.12],
    [0.14, 0.12],
    [-0.14, -0.15],
    [0.14, -0.15],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(wx, 0.075, wz);
    tractor.add(w);
  });

  // 40ft Articulated Container Trailer (centered around origin, towed behind tractor)
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.32, 0.92), whiteMat);
  box.position.set(0, 0.25, 0);
  box.castShadow = true;
  box.receiveShadow = true;
  trailer.add(box);

  // Brand Emerald Side Stripe along trailer
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.302, 0.085, 0.84), accentMat);
  stripe.position.set(0, 0.22, 0);
  trailer.add(stripe);

  // Navy Top Header Bar on Trailer
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.302, 0.045, 0.92), cabMat);
  topBar.position.set(0, 0.39, 0);
  trailer.add(topBar);

  // Trailer Underbody & Axles
  const tFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.86), darkMat);
  tFrame.position.set(0, 0.08, 0);
  trailer.add(tFrame);

  [-0.22, -0.35].forEach((wz) => {
    [-0.145, 0.145].forEach((wx) => {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, 0.075, wz);
      trailer.add(w);
    });
  });

  tractor.scale.setScalar(1.05);
  trailer.scale.setScalar(1.05);
  return { tractor, trailer };
}

// ── 3D CONTAINER SHIP BUILDER ─────────────────────────────────────────────────
function createContainerShip3D(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x00243e, roughness: 0.4, metalness: 0.2 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const cColors = [0x00b58d, 0x0075d5, 0xf59e0b, 0x334155];

  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 1.05), hullMat);
  hull.position.y = 0.07;
  hull.castShadow = true;
  group.add(hull);

  // Tapered Bow
  const bowGeo = new THREE.ConeGeometry(0.18, 0.34, 4);
  bowGeo.rotateY(Math.PI / 4);
  bowGeo.rotateX(Math.PI / 2);
  bowGeo.scale(1.25, 0.52, 1);
  const bow = new THREE.Mesh(bowGeo, hullMat);
  bow.position.set(0, 0.07, 0.68);
  bow.castShadow = true;
  group.add(bow);

  // Bridge Superstructure at Stern
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.18), deckMat);
  bridge.position.set(0, 0.24, -0.38);
  bridge.castShadow = true;
  group.add(bridge);

  // Stacked 3D ISO Containers on Deck
  [-0.12, 0.12, 0.34].forEach((cz, idx) => {
    const cMat = new THREE.MeshStandardMaterial({
      color: cColors[idx % cColors.length],
      roughness: 0.4,
    });
    const container = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.2), cMat);
    container.position.set(0, 0.2, cz);
    container.castShadow = true;
    group.add(container);
  });

  group.scale.setScalar(1.18);
  return group;
}

export const ExportCorridorAnimation: React.FC<ExportCorridorAnimationProps> = ({ locale, customCities }) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);
    scene.fog = null;

    // Straight, level architectural 2.5D/3D camera: low telephoto FOV eliminates trapezoid/skew distortion
    // while keeping genuine 3D relief, arcing flight tubes, and soft cast shadows.
    const camera = new THREE.PerspectiveCamera(16, 1440 / 700, 1, 260);
    const baseCamTarget = new THREE.Vector3(0, 0, -0.4);

    // ── Studio Architectural Lighting ──
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.35);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 1.55);
    sun.position.set(16, 42, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 110;
    sun.shadow.camera.left = -40;
    sun.shadow.camera.right = 40;
    sun.shadow.camera.top = 26;
    sun.shadow.camera.bottom = -26;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xdbeafe, 0.5);
    rim.position.set(-22, 24, -18);
    scene.add(rim);

    // ── Real Natural Earth Map Texture on Pure White Floor ──
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 2880;
    texCanvas.height = 1400;
    const tCtx = texCanvas.getContext('2d')!;
    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, 2880, 1400);

    tCtx.save();
    tCtx.scale(2, 2);

    // Subtle crisp lat/lon grid
    tCtx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
    tCtx.lineWidth = 0.65;
    for (let gx = 120; gx < MAP_WIDTH; gx += 120) {
      tCtx.beginPath();
      tCtx.moveTo(gx, 0);
      tCtx.lineTo(gx, MAP_HEIGHT);
      tCtx.stroke();
    }
    for (let gy = 100; gy < MAP_HEIGHT; gy += 100) {
      tCtx.beginPath();
      tCtx.moveTo(0, gy);
      tCtx.lineTo(MAP_WIDTH, gy);
      tCtx.stroke();
    }

    // Real Continents & Country Borders (crisp 2D cartographic clarity)
    tCtx.fillStyle = '#eaf1f7';
    tCtx.strokeStyle = '#cbd5e1';
    tCtx.lineWidth = 1.05;
    EURASIA_COUNTRY_PATHS.forEach((d) => {
      const p = new Path2D(d);
      tCtx.fill(p);
      tCtx.stroke(p);
    });
    tCtx.restore();

    const mapTex = new THREE.CanvasTexture(texCanvas);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const mapGeo = new THREE.PlaneGeometry(MAP_WIDTH * WORLD_SCALE, MAP_HEIGHT * WORLD_SCALE);
    mapGeo.rotateX(-Math.PI / 2);
    const mapMat = new THREE.MeshStandardMaterial({
      map: mapTex,
      roughness: 0.92,
      metalness: 0.0,
    });
    const mapPlane = new THREE.Mesh(mapGeo, mapMat);
    mapPlane.receiveShadow = true;
    scene.add(mapPlane);

    // ── 3D Extruded Azerbaijan Relief (pronounced 2.5D sculptural pop) ──
    const azShapes = parseSvgToShapes(AZERBAIJAN_PATH);
    const azGeo = new THREE.ExtrudeGeometry(azShapes, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    azGeo.rotateX(-Math.PI / 2);
    const azMat = new THREE.MeshStandardMaterial({
      color: 0x00b58d,
      roughness: 0.32,
      metalness: 0.14,
    });
    const azMesh = new THREE.Mesh(azGeo, azMat);
    azMesh.castShadow = true;
    azMesh.receiveShadow = true;
    scene.add(azMesh);

    const bakuWorld = toWorld(MAP_COORDS.baku, 0.52);

    // Baku Origin Beacon Rings
    const radarRings: THREE.Mesh[] = [];
    for (let r = 0; r < 2; r++) {
      const rGeo = new THREE.RingGeometry(0.35, 0.44, 48);
      rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: r === 0 ? 0x00b58d : 0x0075d5,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(rGeo, rMat);
      ring.position.set(bakuWorld.x, 0.31, bakuWorld.z);
      scene.add(ring);
      radarRings.push(ring);
    }

    // ── 3D AIR ROUTES & 3D CARGO AIRCRAFT ──
    const airConfigs = [
      { to: MAP_COORDS.london, peakH: 4.8, color: 0x0075d5, dur: 7.5, phase: 0.0 },
      { to: MAP_COORDS.frankfurt, peakH: 3.8, color: 0x0075d5, dur: 6.4, phase: 0.48 },
      { to: MAP_COORDS.dubai, peakH: 3.0, color: 0xd97706, dur: 5.2, phase: 0.22 },
      { to: MAP_COORDS.shanghai, peakH: 5.6, color: 0x4f46e5, dur: 8.6, phase: 0.12 },
      { to: MAP_COORDS.mumbai, peakH: 3.4, color: 0xea580c, dur: 6.0, phase: 0.65 },
    ];

    const airUnits = airConfigs.map((cfg) => {
      const start = bakuWorld.clone();
      const end = toWorld(cfg.to, 0.12);
      const mid = start.clone().lerp(end, 0.5);
      mid.y = cfg.peakH;
      const q1 = start.clone().lerp(end, 0.25);
      q1.y = cfg.peakH * 0.72;
      const q3 = start.clone().lerp(end, 0.75);
      q3.y = cfg.peakH * 0.72;
      const curve = new THREE.CatmullRomCurve3([start, q1, mid, q3, end]);

      const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.035, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.28,
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(tube);

      const plane = createCargoPlane3D(cfg.color);
      scene.add(plane);

      return { curve, plane, dur: cfg.dur, phase: cfg.phase };
    });

    // ── 3D OVERLAND TRUCK (TIR) CORRIDORS ──
    const truckConfigs = [
      // Baku -> Tbilisi -> Istanbul -> Vienna -> Frankfurt
      {
        pts: [
          MAP_COORDS.baku,
          MAP_COORDS.tbilisi,
          [608, 326] as [number, number],
          MAP_COORDS.istanbul,
          MAP_COORDS.constanta,
          MAP_COORDS.vienna,
          MAP_COORDS.frankfurt,
        ],
        color: 0x00b58d,
        dur: 11.5,
        phase: 0.05,
      },
      // Baku -> Tbilisi -> Mersin (Mediterranean Port)
      {
        pts: [
          MAP_COORDS.baku,
          MAP_COORDS.tbilisi,
          [612, 338] as [number, number],
          MAP_COORDS.mersin,
        ],
        color: 0x0ea5e9,
        dur: 6.8,
        phase: 0.55,
      },
      // Trans-Caspian East: Aktau -> Tashkent -> Almaty -> China
      {
        pts: [
          MAP_COORDS.aktau,
          MAP_COORDS.tashkent,
          MAP_COORDS.almaty,
          [1045, 360] as [number, number],
          MAP_COORDS.shanghai,
        ],
        color: 0x6366f1,
        dur: 12.2,
        phase: 0.3,
      },
      // Northern Corridor: Baku -> Moscow
      {
        pts: [MAP_COORDS.baku, [665, 255] as [number, number], MAP_COORDS.moscow],
        color: 0x0d9488,
        dur: 7.4,
        phase: 0.72,
      },
    ];

    const truckUnits = truckConfigs.map((cfg) => {
      const vecs = cfg.pts.map((p, idx) => toWorld(p, idx === 0 && p === MAP_COORDS.baku ? 0.25 : 0.04));
      const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.25);

      const roadGeo = new THREE.TubeGeometry(curve, 72, 0.045, 6, false);
      const roadMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.35,
      });
      scene.add(new THREE.Mesh(roadGeo, roadMat));

      const rig = createCargoTruck3D(cfg.color);
      scene.add(rig.tractor);
      scene.add(rig.trailer);

      return { curve, rig, dur: cfg.dur, phase: cfg.phase };
    });

    // ── 3D CONTAINER SHIPS (CASPIAN & BLACK SEA) ──
    const seaConfigs = [
      { pts: [MAP_COORDS.baku, [704, 318] as [number, number], MAP_COORDS.aktau], dur: 5.4, phase: 0.0 },
      { pts: [MAP_COORDS.baku, [710, 336] as [number, number], MAP_COORDS.turkmenbashi], dur: 4.8, phase: 0.5 },
      { pts: [MAP_COORDS.poti, [590, 305] as [number, number], MAP_COORDS.constanta], dur: 6.2, phase: 0.2 },
    ];

    const seaUnits = seaConfigs.map((cfg) => {
      const curve = new THREE.CatmullRomCurve3(cfg.pts.map((p) => toWorld(p, 0.03)));
      const laneGeo = new THREE.TubeGeometry(curve, 32, 0.03, 6, false);
      const laneMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.28 });
      scene.add(new THREE.Mesh(laneGeo, laneMat));

      const ship = createContainerShip3D();
      scene.add(ship);
      return { curve, ship, dur: cfg.dur, phase: cfg.phase };
    });

    // ── Destination 3D Pins & Label Anchors ──
    const labelPoints: Array<{ id: string; world: THREE.Vector3 }> = [
      { id: 'baku', world: toWorld(MAP_COORDS.baku, 0.95) },
      { id: 'london', world: toWorld(MAP_COORDS.london, 0.6) },
      { id: 'frankfurt', world: toWorld(MAP_COORDS.frankfurt, 0.6) },
      { id: 'mersin', world: toWorld(MAP_COORDS.mersin, 0.6) },
      { id: 'dubai', world: toWorld(MAP_COORDS.dubai, 0.6) },
      { id: 'almaty', world: toWorld(MAP_COORDS.almaty, 0.6) },
      { id: 'shanghai', world: toWorld(MAP_COORDS.shanghai, 0.6) },
      { id: 'moscow', world: toWorld(MAP_COORDS.moscow, 0.6) },
      { id: 'mumbai', world: toWorld(MAP_COORDS.mumbai, 0.6) },
    ];

    const pinGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 18);
    const pinMat = new THREE.MeshStandardMaterial({ color: 0x00243e, roughness: 0.3 });
    labelPoints.forEach((lp) => {
      if (lp.id === 'baku') return;
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(lp.world.x, 0.07, lp.world.z);
      pin.castShadow = true;
      scene.add(pin);
    });

    // Handle Resize cleanly
    const handleResize = () => {
      const w = wrapper.clientWidth || 1200;
      const h = wrapper.clientHeight || 580;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(wrapper);

    // ── 60FPS ANIMATION LOOP ──
    const startTime = performance.now();
    let rafId = 0;
    const tmpNext = new THREE.Vector3();
    const projVec = new THREE.Vector3();

    const animate = (now: number) => {
      const tSec = Math.max(0, (now - startTime) / 1000);

      // Clean, straight, level 2.5D/3D camera — centered on X with zero sideways wobble or crooked perspective
      camera.position.set(
        0,
        112 + Math.sin(tSec * 0.35) * 0.6,
        24
      );
      camera.lookAt(baseCamTarget);

      // Radar pulses around Baku
      radarRings.forEach((ring, i) => {
        const p = (tSec * 0.45 + i * 0.5) % 1;
        const sc = 1 + p * 7.5;
        ring.scale.set(sc, 1, sc);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.55;
      });

      // Animate 3D Cargo Aircraft with banking & pitch
      airUnits.forEach((u) => {
        const t = (tSec / u.dur + u.phase) % 1;
        const pos = u.curve.getPointAt(t);
        const lookT = Math.min(1, t + 0.015);
        u.curve.getPointAt(lookT, tmpNext);
        u.plane.position.copy(pos);
        u.plane.lookAt(tmpNext);
        // Subtle aerodynamic roll bank
        u.plane.rotateZ(Math.sin(t * Math.PI * 2) * 0.12);
      });

      // Animate 3D Articulated Semi-Trucks (TIRs)
      truckUnits.forEach((u) => {
        const t = (tSec / u.dur + u.phase) % 1;
        const tractorT = Math.min(1, t + 0.014);
        const trailerPos = u.curve.getPointAt(t);
        const tractorPos = u.curve.getPointAt(tractorT);
        const aheadPos = u.curve.getPointAt(Math.min(1, tractorT + 0.01));

        u.rig.trailer.position.copy(trailerPos);
        u.rig.trailer.lookAt(tractorPos);

        u.rig.tractor.position.copy(tractorPos);
        u.rig.tractor.lookAt(aheadPos);
      });

      // Animate 3D Container Ships
      seaUnits.forEach((u) => {
        const t = (tSec / u.dur + u.phase) % 1;
        const pos = u.curve.getPointAt(t);
        u.curve.getPointAt(Math.min(1, t + 0.02), tmpNext);
        u.ship.position.copy(pos);
        u.ship.lookAt(tmpNext);
      });

      renderer.render(scene, camera);

      // Project crisp HTML city labels to screen space
      const w = wrapper.clientWidth;
      const h = wrapper.clientHeight;
      labelPoints.forEach((lp) => {
        const el = labelRefs.current[lp.id];
        if (!el) return;
        projVec.copy(lp.world).project(camera);
        if (projVec.z > 1) {
          el.style.opacity = '0';
          return;
        }
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      });

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      mapTex.dispose();
      mapGeo.dispose();
      mapMat.dispose();
      azGeo.dispose();
      azMat.dispose();
      renderer.dispose();
    };
  }, [locale]);

  const DEFAULT_CITY_LABELS: Record<string, Record<string, string>> = {
    baku:      { AZ: 'BAKI · AZƏRBAYCAN', EN: 'BAKU · AZERBAIJAN', TR: 'BAKÜ · AZERBAYCAN', RU: 'БАКУ · АЗЕРБАЙДЖАН', AR: 'باكو · أذربيجان', ES: 'BAKÚ · AZERBAIYÁN' },
    london:    { AZ: 'London · Böyük Britaniya', EN: 'London · UK', TR: 'Londra · Birleşik Krallık', RU: 'Лондон', AR: 'لندن · المملكة المتحدة', ES: 'Londres · Reino Unido' },
    frankfurt: { AZ: 'Frankfurt · Aİ', EN: 'Frankfurt · EU', TR: 'Frankfurt · AB', RU: 'Франкфурт · ЕС', AR: 'فرانكفورت · الاتحاد الأوروبي', ES: 'Fráncfort · UE' },
    mersin:    { AZ: 'Mersin · Türkiyə', EN: 'Mersin · TR', TR: 'Mersin · Türkiye', RU: 'Мерсин · Турция', AR: 'مرسين · تركيا', ES: 'Mersin · Turquía' },
    dubai:     { AZ: 'Dubay · Körfəz', EN: 'Dubai · UAE', TR: 'Dubai · Körfez', RU: 'Дубай · ОАЭ', AR: 'دبي · الإمارات', ES: 'Dubái · EAU' },
    almaty:    { AZ: 'Almatı', EN: 'Almaty', TR: 'Almatı', RU: 'Алматы', AR: 'ألماتي', ES: 'Almaty' },
    shanghai:  { AZ: 'Şanxay · Çin', EN: 'Shanghai · CN', TR: 'Şanghay · Çin', RU: 'Шанхай · Китай', AR: 'شنغهاي · الصين', ES: 'Shanghái · China' },
    moscow:    { AZ: 'Moskva', EN: 'Moscow', TR: 'Moskova', RU: 'Москва', AR: 'موسكو', ES: 'Moscú' },
    mumbai:    { AZ: 'Mumbay', EN: 'Mumbai', TR: 'Mumbai', RU: 'Мумбаи', AR: 'مومباي', ES: 'Bombay' },
  };

  const resolveCity = (id: string) =>
    customCities?.[id]?.[locale] || customCities?.[id]?.AZ || customCities?.[id]?.EN || DEFAULT_CITY_LABELS[id]?.[locale] || DEFAULT_CITY_LABELS[id]?.EN || id;

  const labels = [
    { id: 'baku',      text: resolveCity('baku'), primary: true },
    { id: 'london',    text: resolveCity('london'), dot: '#0075D5' },
    { id: 'frankfurt', text: resolveCity('frankfurt'), dot: '#0075D5' },
    { id: 'mersin',    text: resolveCity('mersin'), dot: '#00B58D' },
    { id: 'dubai',     text: resolveCity('dubai'), dot: '#d97706' },
    { id: 'almaty',    text: resolveCity('almaty'), dot: '#6366f1' },
    { id: 'shanghai',  text: resolveCity('shanghai'), dot: '#4f46e5' },
    { id: 'moscow',    text: resolveCity('moscow'), dot: '#0d9488' },
    { id: 'mumbai',    text: resolveCity('mumbai'), dot: '#ea580c' },
  ];

  return (
    <div
      ref={wrapperRef}
      className="relative w-full aspect-[16/8] min-h-[340px] bg-white overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="w-full h-full block bg-white" />

      {/* Soft seamless white perimeter feathering — zero borders */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 84% 78% at 50% 50%, rgba(255,255,255,0) 62%, rgba(255,255,255,0.92) 94%, #ffffff 100%)',
        }}
      />

      {/* Crisp Projected City Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((lbl) => (
          <div
            key={lbl.id}
            ref={(el) => {
              labelRefs.current[lbl.id] = el;
            }}
            className="absolute top-0 left-0 will-change-transform transition-opacity duration-300"
            style={{ opacity: 0 }}
          >
            {lbl.primary ? (
              <div className="flex items-center gap-1.5 bg-[#00243E] text-white text-[10.5px] font-extrabold tracking-wide px-3 py-1 rounded-full shadow-md whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-[#00B58D]"></span>
                <span>{lbl.text}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-white/95 backdrop-blur-xs text-slate-800 text-[10px] font-semibold px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: lbl.dot }}></span>
                <span>{lbl.text}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
