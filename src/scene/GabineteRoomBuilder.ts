import * as THREE from 'three';
import {
  ACCENT_FINISHES,
  FLOOR_FINISHES,
  METAL_FINISHES,
  WALL_FINISHES,
  WOOD_FINISHES,
} from '../config/catalog';
import type {
  FurnitureConfig,
  LightingPresetId,
  MaterialConfig,
} from '../types/simulator';
import { ProceduralTextureLibrary } from './ProceduralTextures';

export interface RoomHandles {
  root: THREE.Group;
  credenzaDoorPivots: THREE.Group[];
  entryDoorPivot: THREE.Group;
  chairGroup: THREE.Group;
  workstationGroup: THREE.Group;
  stagingGroup: THREE.Group;
  dimensionsGroup: THREE.Group;
  ledMeshes: THREE.Mesh[];
  tvScreenMaterial: THREE.MeshPhysicalMaterial;
  ledMaterial: THREE.MeshStandardMaterial;
  applyMaterials: (config: MaterialConfig) => void;
  applyExteriorMood: (preset: LightingPresetId) => void;
  applyFurnitureVisibility: (config: FurnitureConfig) => void;
  updateAnimations: (dt: number, config: FurnitureConfig) => void;
  dispose: () => void;
}

export function buildGabineteRoom(
  texLib: ProceduralTextureLibrary,
  initialMaterials: MaterialConfig,
  initialFurniture: FurnitureConfig,
): RoomHandles {
  const root = new THREE.Group();
  root.name = 'GabineteLucianoRoot';

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // Shared PBR Materials updated dynamically
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.04,
      bumpScale: 0.004,
    }),
  );
  const woodVerticalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.04,
      bumpScale: 0.004,
    }),
  );
  const floorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 0.45,
      clearcoatRoughness: 0.14,
      bumpScale: 0.003,
    }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x17181b,
      roughness: 0.45,
      metalness: 0.1,
    }),
  );
  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
      bumpScale: 0.002,
    }),
  );
  const metalMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x6b4735,
      roughness: 0.32,
      metalness: 0.84,
      anisotropy: 0.4,
    }),
  );
  const doorWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb67b42,
      roughness: 0.48,
      metalness: 0.04,
      bumpScale: 0.003,
    }),
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4d8de,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );
  const ledMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff1d6,
      emissive: 0xffd79b,
      emissiveIntensity: 2.0,
      roughness: 0.25,
    }),
  );

  // Room dimensions (meters) matching blueprint:
  // X: -1.75 (West) to +1.75 (East bookcase wall), doorway recess at +1.40
  // Z: -1.80 (North TV wall) to +1.80 (South credenza wall)
  const roomH = 2.7;
  const wallT = 0.14;

  // 1. FLOOR & CEILING & ARCHITECTURAL SHELL
  const shellGroup = new THREE.Group();
  shellGroup.name = 'ArchitecturalShell';
  root.add(shellGroup);

  const floorGeo = trackGeo(new THREE.BoxGeometry(3.78, 0.08, 3.88));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.set(0, -0.04, 0);
  floorMesh.receiveShadow = true;
  shellGroup.add(floorMesh);

  // Baseboards (Rodapés)
  const baseboardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe9e7e2, roughness: 0.5, metalness: 0.02 }),
  );

  const addWallBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material = wallMat,
    cast = true,
  ) => {
    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    shellGroup.add(mesh);
    return mesh;
  };

  // South Wall (z = +1.80)
  addWallBox(3.64, roomH, wallT, 0, roomH / 2, 1.8 + wallT / 2);

  // North Wall (z = -1.80, x from -1.75 to +1.40 + thickness)
  addWallBox(3.15 + wallT, roomH, wallT, -1.75 + (3.15 + wallT) / 2 - wallT / 2, roomH / 2, -1.8 - wallT / 2);

  // East Wall - Doorway niche wall (x = +1.40, z from -1.80 to -0.39)
  // Cutout for Door (z from -1.52 to -0.68, height 2.20m)
  addWallBox(wallT, roomH, 0.28, 1.4 + wallT / 2, roomH / 2, -1.8 + 0.14); // North pier
  addWallBox(wallT, roomH, 0.29, 1.4 + wallT / 2, roomH / 2, -0.68 + 0.145); // South pier
  addWallBox(wallT, roomH - 2.2, 0.84, 1.4 + wallT / 2, 2.2 + (roomH - 2.2) / 2, -1.1); // Door lintel

  // Step-out return wall at z = -0.39 (x from +1.40 to +1.75)
  addWallBox(0.35 + wallT, roomH, wallT, 1.4 + (0.35 + wallT) / 2, roomH / 2, -0.39 - wallT / 2);

  // East Wall behind Bookcase (x = +1.75, z from -0.39 to +1.80)
  addWallBox(wallT, roomH, 2.19 + wallT, 1.75 + wallT / 2, roomH / 2, -0.39 + (2.19 + wallT) / 2);

  // West Wall (x = -1.75) with Window opening (z in [-0.75, +0.75], y in [0.90, 2.22])
  addWallBox(wallT, roomH, 1.05 + wallT, -1.75 - wallT / 2, roomH / 2, -1.8 - wallT + (1.05 + wallT) / 2); // North pier
  addWallBox(wallT, roomH, 1.05 + wallT, -1.75 - wallT / 2, roomH / 2, 1.8 + wallT - (1.05 + wallT) / 2); // South pier
  addWallBox(wallT, 0.9, 1.5, -1.75 - wallT / 2, 0.45, 0); // Sill wall
  addWallBox(wallT, roomH - 2.22, 1.5, -1.75 - wallT / 2, 2.22 + (roomH - 2.22) / 2, 0); // Window lintel

  // Ceiling (semi-cutaway translucent/open from above if looking from top_plan? Keep a clean architectural ceiling slab on BackSide-friendly or subtle perimeter soffit so Top Plan view stays unobstructed!)
  // Using FrontSide facing DOWN (normal -Y) means from top_plan looking down, the ceiling automatically culls so you see straight into the room like Image 1 & 2, while from inside 360° looking up, you see a crisp photorealistic ceiling with recessed LED downlights!
  const ceilingGeo = trackGeo(new THREE.PlaneGeometry(3.6, 3.64));
  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f3ef,
      roughness: 0.9,
      side: THREE.FrontSide,
    }),
  );
  const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.set(0, roomH, 0);
  ceilingMesh.receiveShadow = true;
  shellGroup.add(ceilingMesh);

  // Recessed ceiling downlight trims (visible when looking up inside 360°)
  const spotTrimGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 20));
  const spotGlowGeo = trackGeo(new THREE.CircleGeometry(0.042, 20));
  const spotPositions: [number, number][] = [
    [-0.85, -0.85],
    [0.65, -0.85],
    [-0.85, 0.85],
    [0.65, 0.85],
  ];
  for (const [sx, sz] of spotPositions) {
    const trim = new THREE.Mesh(spotTrimGeo, chromeMat);
    trim.position.set(sx, roomH - 0.006, sz);
    const bulb = new THREE.Mesh(spotGlowGeo, ledMaterial);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(sx, roomH - 0.013, sz);
    shellGroup.add(trim, bulb);
  }

  // Baseboards along visible clear walls
  const addBaseboard = (w: number, d: number, x: number, z: number) => {
    const b = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.08, d)), baseboardMat);
    b.position.set(x, 0.04, z);
    b.receiveShadow = true;
    shellGroup.add(b);
  };
  addBaseboard(0.018, 3.6, -1.741, 0); // West wall
  addBaseboard(1.58, 0.018, 0.61, -1.791); // North walkway wall
  addBaseboard(1.92, 0.018, 0.78, 1.791); // South walkway wall

  // Window Assembly (West Wall, z in [-0.75, +0.75], y in [0.90, 2.22])
  const windowGroup = new THREE.Group();
  windowGroup.name = 'WestWindow';
  shellGroup.add(windowGroup);

  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9dce0, roughness: 0.3, metalness: 0.65 }),
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe6f2ff,
      roughness: 0.05,
      metalness: 0.0,
      transparent: true,
      opacity: 0.24,
      clearcoat: 1.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  // Outer frame + center vertical/horizontal mullions matching Image 1 & 3
  const wSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.035, 1.5)), frameMat);
  wSill.position.set(-1.76, 0.915, 0);
  const wHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.035, 1.5)), frameMat);
  wHead.position.set(-1.76, 2.205, 0);
  const wJambN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 1.32, 0.035)), frameMat);
  wJambN.position.set(-1.76, 1.56, -0.732);
  const wJambS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 1.32, 0.035)), frameMat);
  wJambS.position.set(-1.76, 1.56, 0.732);
  const wMidV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 1.28, 0.03)), frameMat);
  wMidV.position.set(-1.76, 1.56, 0);
  const wMidH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.025, 1.46)), frameMat);
  wMidH.position.set(-1.76, 1.56, 0);
  const wGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.44, 1.26)), glassMat);
  wGlass.rotation.y = Math.PI / 2;
  wGlass.position.set(-1.76, 1.56, 0);
  windowGroup.add(wSill, wHead, wJambN, wJambS, wMidV, wMidH, wGlass);

  // Exterior courtyard / sky backdrop visible through West sliding window
  const exteriorMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: texLib.getExteriorBackdropTexture('dia_natural'),
      side: THREE.FrontSide,
    }),
  );
  const exteriorPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 2.8)), exteriorMat);
  exteriorPlane.rotation.y = Math.PI / 2;
  exteriorPlane.position.set(-2.95, 1.56, 0);
  windowGroup.add(exteriorPlane);

  // 2. ENTRY DOOR (2200mm tall, 840mm wide, Freijó/Mel wood with 5 horizontal grooves)
  const doorCasingGroup = new THREE.Group();
  shellGroup.add(doorCasingGroup);
  const casing1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.23, 0.035)), doorWoodMat);
  casing1.position.set(1.41, 1.115, -1.535);
  const casing2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.23, 0.035)), doorWoodMat);
  casing2.position.set(1.41, 1.115, -0.665);
  const casingTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.905)), doorWoodMat);
  casingTop.position.set(1.41, 2.22, -1.1);
  doorCasingGroup.add(casing1, casing2, casingTop);

  // Hinge pivot at north jamb (x=1.39, z=-1.51)
  const entryDoorPivot = new THREE.Group();
  entryDoorPivot.position.set(1.385, 0, -1.51);
  shellGroup.add(entryDoorPivot);

  const doorLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 2.19, 0.82)), doorWoodMat);
  doorLeaf.position.set(0, 1.095, 0.41);
  doorLeaf.castShadow = true;
  doorLeaf.receiveShadow = true;
  entryDoorPivot.add(doorLeaf);

  // 5 horizontal decorative grooves (frisos) matching Image 4
  const grooveMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b2f19, roughness: 0.7 }),
  );
  for (let i = 1; i <= 5; i++) {
    const gy = i * 0.365;
    const groove = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.008, 0.78)), grooveMat);
    groove.position.set(0, gy, 0.41);
    entryDoorPivot.add(groove);
  }

  // Brushed stainless steel lever handle + lock escutcheon
  const handleBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.14, 0.038)), chromeMat);
  handleBack.position.set(0, 1.03, 0.74);
  const leverIn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.018, 0.11)), chromeMat);
  leverIn.position.set(-0.045, 1.06, 0.7);
  entryDoorPivot.add(handleBack, leverIn);

  // 3. NORTH WORKSTATION: L-SHAPED DESK + TV WALL PANEL (1570 x 1800 mm)
  const deskGroup = new THREE.Group();
  deskGroup.name = 'BancadaL_PainelTV';
  root.add(deskGroup);

  const deskH = 0.76;
  const topT = 0.03;

  // North Wing (1570mm wide: x in [-1.75, -0.18], 450mm deep: z in [-1.80, -1.35])
  const northTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.57, topT, 0.45)), woodMat);
  northTop.position.set(-0.965, deskH - topT / 2, -1.575);
  northTop.castShadow = true;
  northTop.receiveShadow = true;
  deskGroup.add(northTop);

  // Left outer gable of North wing (30mm)
  const northLeftGable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, deskH - topT, 0.45)), woodVerticalMat);
  northLeftGable.position.set(-1.735, (deskH - topT) / 2, -1.575);
  northLeftGable.castShadow = true;
  northLeftGable.receiveShadow = true;
  deskGroup.add(northLeftGable);

  // 400mm Drawer bank (x in [-1.72, -1.32], z in [-1.80, -1.35]) with 3 matte black fronts
  const drawerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, deskH - topT - 0.1, 0.41)), woodVerticalMat);
  drawerBody.position.set(-1.52, 0.1 + (deskH - topT - 0.1) / 2, -1.585);
  drawerBody.castShadow = true;
  drawerBody.receiveShadow = true;
  deskGroup.add(drawerBody);

  const drawerPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.1, 0.37)), woodVerticalMat);
  drawerPlinth.position.set(-1.52, 0.05, -1.605);
  deskGroup.add(drawerPlinth);

  for (let d = 0; d < 3; d++) {
    const face = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.392, 0.195, 0.02)), accentMat);
    face.position.set(-1.52, 0.21 + d * 0.205, -1.37);
    face.castShadow = true;
    face.receiveShadow = true;
    deskGroup.add(face);
  }

  // Open 490mm shelf bay next to drawer bank (x in [-1.32, -0.83])
  const bayDivider = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, deskH - topT - 0.1, 0.43)), woodVerticalMat);
  bayDivider.position.set(-0.84, 0.1 + (deskH - topT - 0.1) / 2, -1.575);
  const bayBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.018, 0.43)), woodMat);
  bayBottom.position.set(-1.075, 0.109, -1.575);
  const bayMidShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.018, 0.41)), woodMat);
  bayMidShelf.position.set(-1.075, 0.41, -1.58);
  const bayPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.1, 0.38)), woodVerticalMat);
  bayPlinth.position.set(-1.075, 0.05, -1.6);
  deskGroup.add(bayDivider, bayBottom, bayMidShelf, bayPlinth);

  // Peninsula Main Desk (700mm wide: x in [-0.88, -0.18], 1350mm projecting: z in [-1.35, 0.00])
  const penTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, topT, 1.35)), woodMat);
  penTop.position.set(-0.53, deskH - topT / 2, -0.675);
  penTop.castShadow = true;
  penTop.receiveShadow = true;
  deskGroup.add(penTop);

  // Peninsula South end panel (700mm wide, 30mm thick)
  const penEndLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, deskH - topT, 0.03)), woodVerticalMat);
  penEndLeg.position.set(-0.53, (deskH - topT) / 2, -0.015);
  penEndLeg.castShadow = true;
  penEndLeg.receiveShadow = true;
  deskGroup.add(penEndLeg);

  // Modesty / Structural Spine (1360mm long, recessed on -X knee side)
  const penSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, deskH - topT, 1.35)), woodVerticalMat);
  penSpine.position.set(-0.32, (deskH - topT) / 2, -0.69);
  penSpine.castShadow = true;
  penSpine.receiveShadow = true;
  deskGroup.add(penSpine);

  // Recessed Desktop Power Grommet (Caixa de Tomadas)
  const grommetOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.008, 0.2)), chromeMat);
  grommetOuter.position.set(-0.53, deskH + 0.002, -0.44);
  const grommetInner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.01, 0.165)), accentMat);
  grommetInner.position.set(-0.53, deskH + 0.003, -0.44);
  deskGroup.add(grommetOuter, grommetInner);

  // TV Wall Panel (1570mm wide x 1200mm tall x 30mm thick, matte lacquer)
  const tvPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.57, 1.2, 0.03)), accentMat);
  tvPanel.position.set(-0.965, deskH + 0.6, -1.78);
  tvPanel.castShadow = true;
  tvPanel.receiveShadow = true;
  deskGroup.add(tvPanel);

  // Floating shelf above TV (1570mm x 250mm x 30mm, 210mm from top of TV panel)
  const tvShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.57, 0.03, 0.25)), woodMat);
  tvShelf.position.set(-0.965, deskH + 1.2 - 0.21, -1.665);
  tvShelf.castShadow = true;
  tvShelf.receiveShadow = true;
  deskGroup.add(tvShelf);

  // LED Halo Strip under TV Shelf & behind TV Panel
  const ledMeshes: THREE.Mesh[] = [];
  const tvShelfLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.008, 0.014)), ledMaterial);
  tvShelfLed.position.set(-0.965, deskH + 1.2 - 0.228, -1.755);
  ledMeshes.push(tvShelfLed);
  deskGroup.add(tvShelfLed);

  // 55" Smart TV centered on panel
  const tvBezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.08, 0.62, 0.028)), trackMat(new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.25, metalness: 0.7 })));
  tvBezel.position.set(-0.965, deskH + 0.5, -1.75);
  tvBezel.castShadow = true;
  const tvScreenMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: texLib.getTVScreenTexture(),
      emissiveMap: texLib.getTVScreenTexture(),
      emissive: 0xffffff,
      emissiveIntensity: 0.85,
      roughness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
    }),
  );
  const tvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.04, 0.58)), tvScreenMaterial);
  tvScreen.position.set(-0.965, deskH + 0.5, -1.735);
  deskGroup.add(tvBezel, tvScreen);

  // Workstation props — swappable real-time variants
  const workstationGroup = new THREE.Group();
  workstationGroup.name = 'WorkstationSetup';
  deskGroup.add(workstationGroup);

  const darkPerifMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.45, metalness: 0.25 }));
  const whitePerifMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e7ea, roughness: 0.35, metalness: 0.08 }));
  const leatherCaramelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c5a34, roughness: 0.48, metalness: 0.05 }));

  // Variant A: dual_setup (Notebook + angled 24" monitor matching CAD)
  const wsDual = new THREE.Group();
  wsDual.name = 'ws_dual_setup';
  workstationGroup.add(wsDual);

  const deskMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.004, 0.74)), trackMat(new THREE.MeshStandardMaterial({ color: 0x25272c, roughness: 0.85 })));
  deskMat.position.set(-0.58, deskH + 0.002, -0.86);
  wsDual.add(deskMat);

  const laptopBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.012, 0.34)), chromeMat);
  laptopBase.position.set(-0.62, deskH + 0.01, -0.92);
  laptopBase.castShadow = true;
  const laptopScreenGroup = new THREE.Group();
  laptopScreenGroup.position.set(-0.5, deskH + 0.016, -0.92);
  laptopScreenGroup.rotation.z = -0.32;
  const laptopLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.22, 0.34)), chromeMat);
  laptopLid.position.set(0, 0.11, 0);
  const laptopDisplay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.32, 0.2)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: texLib.getLaptopScreenTexture(),
        emissiveMap: texLib.getLaptopScreenTexture(),
        emissive: 0xffffff,
        emissiveIntensity: 0.55,
        roughness: 0.15,
      }),
    ),
  );
  laptopDisplay.rotation.y = -Math.PI / 2;
  laptopDisplay.position.set(-0.005, 0.11, 0);
  laptopScreenGroup.add(laptopLid, laptopDisplay);
  wsDual.add(laptopBase, laptopScreenGroup);

  const monGroup = new THREE.Group();
  monGroup.position.set(-0.44, deskH, -1.24);
  monGroup.rotation.y = -0.58;
  const monStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.01, 0.16)), darkPerifMat);
  monStand.position.y = 0.005;
  const monNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.24, 0.03)), darkPerifMat);
  monNeck.position.set(0.04, 0.12, 0);
  const monFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.28, 0.48)), darkPerifMat);
  monFrame.position.set(0, 0.25, 0);
  monFrame.castShadow = true;
  const monPanel = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.45, 0.25)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: texLib.getLaptopScreenTexture(),
        emissiveMap: texLib.getLaptopScreenTexture(),
        emissive: 0xffffff,
        emissiveIntensity: 0.48,
        roughness: 0.18,
      }),
    ),
  );
  monPanel.rotation.y = -Math.PI / 2;
  monPanel.position.set(-0.01, 0.25, 0);
  monGroup.add(monStand, monNeck, monFrame, monPanel);
  wsDual.add(monGroup);

  const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.026, 0.058)), darkPerifMat);
  mouse.position.set(-0.62, deskH + 0.015, -0.64);
  const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.034, 0.095, 20)), trackMat(new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.35 })));
  mug.position.set(-0.43, deskH + 0.048, -0.68);
  mug.castShadow = true;
  wsDual.add(mouse, mug);

  // Variant B: ultrabook_clean (Minimalist ultrabook + articulated architectural desk lamp)
  const wsClean = new THREE.Group();
  wsClean.name = 'ws_ultrabook_clean';
  workstationGroup.add(wsClean);

  const cleanMat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.004, 0.64)), leatherCaramelMat);
  cleanMat.position.set(-0.58, deskH + 0.002, -0.86);
  const ultraBase = laptopBase.clone();
  const ultraScreen = laptopScreenGroup.clone();
  const lampBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.075, 0.018, 24)), metalMat);
  lampBase.position.set(-0.42, deskH + 0.009, -1.24);
  const lampArm1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.36, 12)), metalMat);
  lampArm1.position.set(-0.4, deskH + 0.18, -1.24);
  lampArm1.rotation.z = -0.18;
  const lampArm2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 12)), metalMat);
  lampArm2.position.set(-0.5, deskH + 0.36, -1.16);
  lampArm2.rotation.set(0.4, 0, 1.15);
  const lampHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.11, 20)), darkPerifMat);
  lampHead.position.set(-0.58, deskH + 0.37, -1.08);
  lampHead.rotation.set(0.25, 0, 0.35);
  const sketchPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.012, 0.29)), whitePerifMat);
  sketchPad.position.set(-0.6, deskH + 0.008, -0.58);
  wsClean.add(cleanMat, ultraBase, ultraScreen, lampBase, lampArm1, lampArm2, lampHead, sketchPad);

  // Variant C: imac_studio (Wide 27" studio display + wireless keyboard + notebook)
  const wsStudio = new THREE.Group();
  wsStudio.name = 'ws_imac_studio';
  workstationGroup.add(wsStudio);

  const studioFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.01, 0.19)), chromeMat);
  studioFoot.position.set(-0.42, deskH + 0.005, -0.88);
  const studioNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.022, 0.28, 0.11)), chromeMat);
  studioNeck.position.set(-0.4, deskH + 0.14, -0.88);
  const studioScreenFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.38, 0.64)), chromeMat);
  studioScreenFrame.position.set(-0.43, deskH + 0.31, -0.88);
  studioScreenFrame.castShadow = true;
  const studioDisplay = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.61, 0.35)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: texLib.getLaptopScreenTexture(),
        emissiveMap: texLib.getLaptopScreenTexture(),
        emissive: 0xffffff,
        emissiveIntensity: 0.62,
        roughness: 0.12,
      }),
    ),
  );
  studioDisplay.rotation.y = -Math.PI / 2;
  studioDisplay.position.set(-0.441, deskH + 0.31, -0.88);
  const wirelessKb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.012, 0.34)), whitePerifMat);
  wirelessKb.position.set(-0.65, deskH + 0.008, -0.88);
  const wirelessMouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.018, 0.056)), whitePerifMat);
  wirelessMouse.position.set(-0.65, deskH + 0.01, -0.62);
  const studioMug = mug.clone();
  wsStudio.add(studioFoot, studioNeck, studioScreenFrame, studioDisplay, wirelessKb, wirelessMouse, studioMug);

  // Executive Chairs — swappable real-time variants
  const chairGroup = new THREE.Group();
  chairGroup.name = 'ErgonomicChair';
  chairGroup.position.set(-1.18, 0, -0.82);
  chairGroup.rotation.y = Math.PI * 0.42;
  root.add(chairGroup);

  const buildStarBase = (baseMat: THREE.Material) => {
    const baseGrp = new THREE.Group();
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.042, 0.36, 16)), baseMat);
    hub.position.y = 0.24;
    baseGrp.add(hub);
    for (let leg = 0; leg < 5; leg++) {
      const a = (leg / 5) * Math.PI * 2;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.025, 0.29)), baseMat);
      arm.position.set(Math.sin(a) * 0.145, 0.065, Math.cos(a) * 0.145);
      arm.rotation.y = a;
      const caster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 14)), darkPerifMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(Math.sin(a) * 0.27, 0.026, Math.cos(a) * 0.27);
      baseGrp.add(arm, caster);
    }
    return baseGrp;
  };

  // Chair Variant A: ergonomica_preta
  const chairBlack = new THREE.Group();
  chairBlack.name = 'chair_ergonomica_preta';
  const leatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.56, metalness: 0.05 }));
  chairBlack.add(buildStarBase(chromeMat));
  const seatCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.075, 0.47)), leatherMat);
  seatCushion.position.set(0, 0.46, 0);
  seatCushion.castShadow = true;
  const backRest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.64, 0.06)), leatherMat);
  backRest.position.set(0, 0.81, -0.22);
  backRest.rotation.x = -0.09;
  backRest.castShadow = true;
  const armL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.025, 0.26)), darkPerifMat);
  armL.position.set(-0.26, 0.65, -0.02);
  const armR = armL.clone();
  armR.position.x = 0.26;
  const armPostL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.19, 0.035)), chromeMat);
  armPostL.position.set(-0.26, 0.55, -0.04);
  const armPostR = armPostL.clone();
  armPostR.position.x = 0.26;
  chairBlack.add(seatCushion, backRest, armL, armR, armPostL, armPostR);
  chairGroup.add(chairBlack);

  // Chair Variant B: poltrona_caramelo (Curved shell caramel leather armchair)
  const chairCaramel = new THREE.Group();
  chairCaramel.name = 'chair_poltrona_caramelo';
  chairCaramel.add(buildStarBase(darkPerifMat));
  const caramelSeat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.09, 28)), leatherCaramelMat);
  caramelSeat.position.set(0, 0.46, 0.02);
  caramelSeat.castShadow = true;
  const caramelShell = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.29, 0.27, 0.44, 28, 1, true, Math.PI * 0.68, Math.PI * 1.64)),
    leatherCaramelMat,
  );
  caramelShell.position.set(0, 0.69, 0.02);
  caramelShell.castShadow = true;
  const caramelShellThick = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.275, 0.028, 12, 28, Math.PI * 1.64)),
    leatherCaramelMat,
  );
  caramelShellThick.rotation.x = Math.PI / 2;
  caramelShellThick.rotation.z = Math.PI * 0.18;
  caramelShellThick.position.set(0, 0.91, 0.02);
  chairCaramel.add(caramelSeat, caramelShell, caramelShellThick);
  chairGroup.add(chairCaramel);

  // Chair Variant C: mesh_branca (Minimalist white & aluminum mesh task chair)
  const chairMesh = new THREE.Group();
  chairMesh.name = 'chair_mesh_branca';
  chairMesh.add(buildStarBase(chromeMat));
  const whiteMeshMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeae8e3, roughness: 0.68, metalness: 0.04 }));
  const meshSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.47, 0.06, 0.45)), whiteMeshMat);
  meshSeat.position.set(0, 0.46, 0);
  meshSeat.castShadow = true;
  const meshBackFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.56, 0.025)), chromeMat);
  meshBackFrame.position.set(0, 0.77, -0.21);
  meshBackFrame.rotation.x = -0.07;
  const meshBackInner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.39, 0.5, 0.032)), whiteMeshMat);
  meshBackInner.position.set(0, 0.77, -0.21);
  meshBackInner.rotation.x = -0.07;
  const meshArmL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.022, 0.24)), chromeMat);
  meshArmL.position.set(-0.245, 0.64, -0.02);
  const meshArmR = meshArmL.clone();
  meshArmR.position.x = 0.245;
  chairMesh.add(meshSeat, meshBackFrame, meshBackInner, meshArmL, meshArmR);
  chairGroup.add(chairMesh);

  // 4. EAST FLOOR-TO-CEILING BOOKCASE (2190 x 2040 (+100 plinth) x 325 mm)
  const bookcaseGroup = new THREE.Group();
  bookcaseGroup.name = 'EstanteLeste';
  root.add(bookcaseGroup);

  const bcW = 2.19;
  const bcH = 2.14; // 100mm plinth + 2040mm body
  const bcD = 0.325;
  const bcT = 0.03;
  const bcCenterZ = 1.8 - bcW / 2; // 0.705
  const bcX = 1.75 - bcD / 2; // 1.5875

  // Plinth (100mm high, recessed 30mm from front)
  const bcPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bcD - 0.03, 0.1, bcW)), woodVerticalMat);
  bcPlinth.position.set(bcX + 0.015, 0.05, bcCenterZ);
  bookcaseGroup.add(bcPlinth);

  // Back panel (15mm)
  const bcBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.015, bcH - 0.1, bcW)), woodVerticalMat);
  bcBack.position.set(1.75 - 0.008, 0.1 + (bcH - 0.1) / 2, bcCenterZ);
  bcBack.receiveShadow = true;
  bookcaseGroup.add(bcBack);

  // 4 Vertical Uprights (North outer, 800mm divider, 800mm divider, South outer -> 500mm right bay)
  // Coordinates along Z from North (-0.39) to South (+1.80):
  // -0.375, +0.455 (800mm bay), +1.285 (800mm bay), +1.785 (500mm bay)
  const uprightZs = [-0.375, 0.455, 1.285, 1.785];
  for (const uz of uprightZs) {
    const u = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bcD, bcH - 0.1, bcT)), woodVerticalMat);
    u.position.set(bcX, 0.1 + (bcH - 0.1) / 2, uz);
    u.castShadow = true;
    u.receiveShadow = true;
    bookcaseGroup.add(u);
  }

  // 6 Horizontal shelves (bottom @ 0.115, 4 intermediate shelves @ ~0.384m clear, top @ 2.125)
  const shelfYs = [0.115, 0.517, 0.919, 1.321, 1.723, 2.125];
  for (const sy of shelfYs) {
    const s = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bcD, bcT, bcW)), woodMat);
    s.position.set(bcX, sy, bcCenterZ);
    s.castShadow = true;
    s.receiveShadow = true;
    bookcaseGroup.add(s);
  }

  // Subtle LED strip along top bookcase inner soffit
  const bcLed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.008, bcW - 0.12)), ledMaterial);
  bcLed.position.set(1.75 - bcD + 0.04, 2.105, bcCenterZ);
  ledMeshes.push(bcLed);
  bookcaseGroup.add(bcLed);

  // 5. SOUTH CREDENZA (1570 x 370 x 850 mm) & UPPER INDUSTRIAL SHELF (1570 x 270 x 800 mm)
  const southGroup = new THREE.Group();
  southGroup.name = 'AparadorEPrateleiraSul';
  root.add(southGroup);

  const crW = 1.57;
  const crD = 0.37;
  const crH = 0.85;
  const crCenterX = -1.75 + crW / 2; // -0.965
  const crZ = 1.8 - crD / 2; // 1.615

  // Credenza plinth (100mm high, recessed 15mm)
  const crPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(crW - 0.04, 0.1, crD - 0.03)), woodVerticalMat);
  crPlinth.position.set(crCenterX, 0.05, crZ + 0.015);
  southGroup.add(crPlinth);

  // Credenza top, bottom, back, left gable, center divider (separating 1130mm 3-door & 380mm open bay), right gable
  const crTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(crW, 0.03, crD)), woodMat);
  crTop.position.set(crCenterX, crH - 0.015, crZ);
  crTop.castShadow = true;
  crTop.receiveShadow = true;

  const crBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(crW - 0.06, 0.018, crD)), woodMat);
  crBottom.position.set(crCenterX, 0.109, crZ);

  const crBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(crW - 0.06, crH - 0.13, 0.015)), woodVerticalMat);
  crBack.position.set(crCenterX, 0.1 + (crH - 0.13) / 2, 1.792);

  const crLeftGable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, crH, crD)), woodVerticalMat);
  crLeftGable.position.set(-1.735, crH / 2, crZ);
  crLeftGable.castShadow = true;

  const crRightGable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, crH, crD)), woodVerticalMat);
  crRightGable.position.set(-0.195, crH / 2, crZ);
  crRightGable.castShadow = true;

  // Divider at x = -1.72 + 1.13 = -0.59
  const crDivider = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, crH - 0.13, crD - 0.02)), woodVerticalMat);
  crDivider.position.set(-0.575, 0.1 + (crH - 0.13) / 2, crZ + 0.01);

  // Open 380mm bay inner shelf
  const crBayShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.022, crD - 0.02)), woodMat);
  crBayShelf.position.set(-0.385, 0.48, crZ + 0.01);
  crBayShelf.castShadow = true;
  crBayShelf.receiveShadow = true;

  southGroup.add(crTop, crBottom, crBack, crLeftGable, crRightGable, crDivider, crBayShelf);

  // 3 Animated Matte Black Credenza Doors spanning 1130mm (each ~374mm wide)
  const credenzaDoorPivots: THREE.Group[] = [];
  const doorWidth = 0.372;
  const doorHeight = crH - 0.135;
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(-1.718 + i * 0.376, 0.118, 1.435);
    const doorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(doorWidth, doorHeight, 0.018)), accentMat);
    doorMesh.position.set(doorWidth / 2, doorHeight / 2, 0);
    doorMesh.castShadow = true;
    doorMesh.receiveShadow = true;
    pivot.add(doorMesh);
    credenzaDoorPivots.push(pivot);
    southGroup.add(pivot);
  }

  // Upper Wall-Mounted Industrial Metal Shelf (1570mm x 270mm x 800mm)
  const shW = 1.57;
  const shD = 0.27;
  const shH = 0.8;
  const shBottomY = 1.32;
  const shZ = 1.8 - shD / 2;

  // 3 welded 20x20mm steel ladder frames (left, center, right)
  const frameXs = [-1.74, -0.965, -0.19];
  const shelfPlaneYs = [shBottomY + 0.015, shBottomY + 0.395, shBottomY + shH - 0.015];
  for (const fx of frameXs) {
    const frontPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, shH, 0.02)), metalMat);
    frontPost.position.set(fx, shBottomY + shH / 2, 1.8 - shD + 0.01);
    frontPost.castShadow = true;
    const backPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, shH, 0.02)), metalMat);
    backPost.position.set(fx, shBottomY + shH / 2, 1.79);
    southGroup.add(frontPost, backPost);

    for (const sy of shelfPlaneYs) {
      const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.02, shD)), metalMat);
      rung.position.set(fx, sy - 0.015, shZ);
      southGroup.add(rung);
    }
  }

  // 3 Wood Shelf Planes (15mm thick)
  for (const sy of shelfPlaneYs) {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(shW - 0.04, 0.018, shD - 0.01)), woodMat);
    plank.position.set(crCenterX, sy, shZ);
    plank.castShadow = true;
    plank.receiveShadow = true;
    southGroup.add(plank);
  }

  // 6. STAGING DECOR — swappable real-time variants
  const stagingGroup = new THREE.Group();
  stagingGroup.name = 'StagingDecor';
  root.add(stagingGroup);

  const decorFull = new THREE.Group();
  decorFull.name = 'decor_biblioteca_completa';
  const decorMinimal = new THREE.Group();
  decorMinimal.name = 'decor_minimalista_arte';
  const decorBio = new THREE.Group();
  decorBio.name = 'decor_biofilico';
  stagingGroup.add(decorFull, decorMinimal, decorBio);

  const bookColors = [0x26292e, 0xc9b9a6, 0x8f6b4e, 0x3b4d47, 0xd8d3cb, 0x5c3a2b];
  const bookMats = bookColors.map((c) =>
    trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 })),
  );
  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xebe6dd, roughness: 0.35 }),
  );
  const ceramicTerraMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xa46447, roughness: 0.55 }),
  );
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3f6242, roughness: 0.65 }),
  );

  // Decor A: biblioteca_completa
  const bookClusters: Array<{ z: number; y: number; count: number; w: number }> = [
    { z: -0.25, y: 0.532, count: 6, w: 0.028 },
    { z: 0.08, y: 0.934, count: 5, w: 0.032 },
    { z: 0.62, y: 1.336, count: 7, w: 0.026 },
    { z: 0.92, y: 0.532, count: 5, w: 0.03 },
    { z: 1.42, y: 0.934, count: 4, w: 0.032 },
    { z: 1.48, y: 1.738, count: 5, w: 0.026 },
  ];

  bookClusters.forEach((cl, ci) => {
    for (let b = 0; b < cl.count; b++) {
      const h = 0.21 + ((b * 17 + ci * 7) % 7) * 0.015;
      const d = 0.19 + ((b + ci) % 3) * 0.02;
      const book = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(d, h, cl.w)),
        bookMats[(b + ci) % bookMats.length],
      );
      book.position.set(1.62, cl.y + h / 2, cl.z + b * (cl.w + 0.004));
      book.castShadow = true;
      decorFull.add(book);
    }
  });

  const vasePoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.072, 0.09),
    new THREE.Vector2(0.042, 0.18),
    new THREE.Vector2(0.048, 0.22),
    new THREE.Vector2(0.035, 0.22),
  ];
  const vaseGeo = trackGeo(new THREE.LatheGeometry(vasePoints, 24));
  const vase1 = new THREE.Mesh(vaseGeo, ceramicWhiteMat);
  vase1.position.set(1.58, 1.336, 0.15);
  vase1.castShadow = true;

  const vase2 = new THREE.Mesh(vaseGeo, ceramicTerraMat);
  vase2.scale.setScalar(0.82);
  vase2.position.set(-1.35, 1.725, 1.67);
  vase2.castShadow = true;

  const vase3 = new THREE.Mesh(vaseGeo, ceramicWhiteMat);
  vase3.scale.set(0.75, 0.9, 0.75);
  vase3.position.set(-0.38, 0.491, 1.62);
  vase3.castShadow = true;

  const buildPlant = (target: THREE.Group, x: number, y: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale);
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.05, 0.11, 20)), ceramicWhiteMat);
    pot.position.y = 0.055;
    pot.castShadow = true;
    g.add(pot);
    for (let l = 0; l < 7; l++) {
      const a = (l / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), leafMat);
      leaf.scale.set(0.7, 1.4, 0.45);
      leaf.position.set(Math.cos(a) * 0.045, 0.14 + (l % 2) * 0.03, Math.sin(a) * 0.045);
      leaf.rotation.set(0.3 * Math.sin(a), a, -0.3 * Math.cos(a));
      leaf.castShadow = true;
      g.add(leaf);
    }
    target.add(g);
  };

  buildPlant(decorFull, -0.46, 1.725, 1.67, 0.95);
  buildPlant(decorFull, -1.45, 1.765, -1.66, 0.8);
  buildPlant(decorFull, 1.58, 0.934, 1.54, 0.85);
  decorFull.add(vase1, vase2, vase3);

  for (let hb = 0; hb < 3; hb++) {
    const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.028, 0.21)), bookMats[(hb + 1) % bookMats.length]);
    book.position.set(-0.88, 1.35 + hb * 0.029, 1.67);
    book.rotation.y = (hb - 1) * 0.08;
    book.castShadow = true;
    decorFull.add(book);
  }

  // Decor B: minimalista_arte (Sculptural torus/sphere gallery pieces + monochrome albums)
  const artOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 24, 24)), metalMat);
  artOrb.position.set(-0.96, 1.815, 1.67);
  artOrb.castShadow = true;
  const artArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.022, 16, 32, Math.PI)), ceramicWhiteMat);
  artArch.position.set(1.58, 1.34, 0.85);
  artArch.rotation.y = Math.PI / 2;
  artArch.castShadow = true;
  const artKnot = new THREE.Mesh(trackGeo(new THREE.TorusKnotGeometry(0.065, 0.018, 64, 12)), ceramicTerraMat);
  artKnot.position.set(-1.35, 0.94, 1.6);
  artKnot.castShadow = true;
  const monoStack1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.032, 0.26)), bookMats[0]);
  monoStack1.position.set(1.58, 0.95, 0.04);
  const monoStack2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.026, 0.24)), bookMats[4]);
  monoStack2.position.set(1.58, 0.98, 0.04);
  decorMinimal.add(artOrb, artArch, artKnot, monoStack1, monoStack2);

  // Decor C: biofilico (Lush planters across floor corner, credenza, shelf & bookcase)
  buildPlant(decorBio, -1.45, 0.0, 1.12, 2.2); // Floor statement planter by window
  buildPlant(decorBio, -0.46, 1.725, 1.67, 1.05);
  buildPlant(decorBio, -1.35, 1.725, 1.67, 0.95);
  buildPlant(decorBio, -1.45, 1.765, -1.66, 0.9);
  buildPlant(decorBio, 1.58, 0.934, 1.54, 1.0);
  buildPlant(decorBio, 1.58, 1.336, 0.04, 1.1);
  buildPlant(decorBio, -0.38, 0.491, 1.62, 0.85);

  // 7. ARCHITECTURAL DIMENSION CALLOUTS (Blueprint measurements in mm)
  const dimensionsGroup = new THREE.Group();
  dimensionsGroup.name = 'DimensionCallouts';
  root.add(dimensionsGroup);

  const callouts: Array<{ text: string; pos: [number, number, number] }> = [
    { text: '1570 mm', pos: [-0.96, 2.08, -1.56] },
    { text: '1800 mm', pos: [-0.14, 0.88, -0.9] },
    { text: '700 mm', pos: [-0.53, 0.88, 0.08] },
    { text: '2190 × 2040 mm', pos: [1.35, 2.26, 0.7] },
    { text: '2200 mm', pos: [1.26, 2.34, -1.1] },
    { text: '1570 × 850 mm', pos: [-0.96, 1.02, 1.54] },
    { text: '800 mm', pos: [-0.96, 2.26, 1.64] },
  ];

  for (const c of callouts) {
    const tex = texLib.createDimensionBadgeTexture(c.text);
    disposables.push(tex);
    const spriteMat = trackMat(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
    );
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(c.pos[0], c.pos[1], c.pos[2]);
    sprite.scale.set(0.46, 0.14, 1);
    sprite.renderOrder = 50;
    dimensionsGroup.add(sprite);
  }

  // Apply Material Updates
  const applyMaterials = (config: MaterialConfig) => {
    const woodSpec = WOOD_FINISHES.find((w) => w.id === config.wood) ?? WOOD_FINISHES[0];
    const woodTex = texLib.getWoodTextures(config.wood);
    woodTex.map.repeat.set(1.5, 1.5);
    woodTex.bumpMap.repeat.set(1.5, 1.5);
    woodMat.map = woodTex.map;
    woodMat.bumpMap = woodTex.bumpMap;
    woodMat.roughness = woodSpec.roughness;
    woodMat.metalness = woodSpec.metalness;
    woodMat.needsUpdate = true;

    woodVerticalMat.map = woodTex.map;
    woodVerticalMat.bumpMap = woodTex.bumpMap;
    woodVerticalMat.roughness = woodSpec.roughness + 0.03;
    woodVerticalMat.metalness = woodSpec.metalness;
    woodVerticalMat.needsUpdate = true;

    const floorSpec = FLOOR_FINISHES.find((f) => f.id === config.floor) ?? FLOOR_FINISHES[0];
    const floorTex = texLib.getFloorTextures(config.floor);
    floorTex.map.repeat.set(2.55, 2.55);
    floorTex.bumpMap.repeat.set(2.55, 2.55);
    if (floorTex.roughnessMap) floorTex.roughnessMap.repeat.set(2.55, 2.55);
    floorMat.map = floorTex.map;
    floorMat.bumpMap = floorTex.bumpMap;
    floorMat.roughnessMap = floorTex.roughnessMap ?? null;
    floorMat.roughness = floorSpec.roughness;
    floorMat.metalness = floorSpec.metalness;
    floorMat.clearcoat = config.floor === 'calacatta_gold' ? 0.55 : config.floor === 'carrara_cinza' ? 0.28 : 0.08;
    floorMat.needsUpdate = true;

    const accentSpec = ACCENT_FINISHES.find((a) => a.id === config.accent) ?? ACCENT_FINISHES[0];
    const accentProps = texLib.getAccentColor(accentSpec.id);
    accentMat.color.set(accentProps.color);
    accentMat.roughness = accentProps.roughness;
    accentMat.metalness = accentProps.metalness;
    accentMat.needsUpdate = true;

    const wallSpec = WALL_FINISHES.find((w) => w.id === config.wall) ?? WALL_FINISHES[0];
    const wallTex = texLib.getWallTextures(wallSpec.id);
    wallMat.map = wallTex.map;
    wallMat.bumpMap = wallTex.bumpMap;
    wallMat.roughness = wallSpec.roughness;
    wallMat.metalness = wallSpec.metalness;
    wallMat.needsUpdate = true;

    const metalSpec = METAL_FINISHES.find((m) => m.id === config.metal) ?? METAL_FINISHES[0];
    const metalProps = texLib.getMetalProps(metalSpec.id);
    metalMat.color.set(metalProps.color);
    metalMat.roughness = metalProps.roughness;
    metalMat.metalness = metalProps.metalness;
    metalMat.needsUpdate = true;
  };

  const applyExteriorMood = (preset: LightingPresetId) => {
    exteriorMat.map = texLib.getExteriorBackdropTexture(preset);
    exteriorMat.needsUpdate = true;
  };

  const applyFurnitureVisibility = (config: FurnitureConfig) => {
    const chairOn = config.showChair && config.chairStyle !== 'oculta';
    chairGroup.visible = chairOn;
    chairBlack.visible = config.chairStyle === 'ergonomica_preta';
    chairCaramel.visible = config.chairStyle === 'poltrona_caramelo';
    chairMesh.visible = config.chairStyle === 'mesh_branca';

    const wsOn = config.showWorkstation && config.workstationStyle !== 'vazia';
    workstationGroup.visible = wsOn;
    wsDual.visible = config.workstationStyle === 'dual_setup';
    wsClean.visible = config.workstationStyle === 'ultrabook_clean';
    wsStudio.visible = config.workstationStyle === 'imac_studio';

    const decorOn = config.showStagingDecor && config.decorStyle !== 'vazio';
    stagingGroup.visible = decorOn;
    decorFull.visible = config.decorStyle === 'biblioteca_completa';
    decorMinimal.visible = config.decorStyle === 'minimalista_arte';
    decorBio.visible = config.decorStyle === 'biofilico';

    dimensionsGroup.visible = config.showDimensions;
  };

  let credenzaDoorAngle = initialFurniture.openCredenzaDoors ? -1.32 : 0;
  let entryDoorAngle = initialFurniture.openEntryDoor ? 1.38 : 0;

  const updateAnimations = (dt: number, config: FurnitureConfig) => {
    const targetCredenza = config.openCredenzaDoors ? -1.32 : 0;
    const targetEntry = config.openEntryDoor ? 1.38 : 0;
    const k = 1 - Math.exp(-9 * dt);
    credenzaDoorAngle = THREE.MathUtils.lerp(credenzaDoorAngle, targetCredenza, k);
    entryDoorAngle = THREE.MathUtils.lerp(entryDoorAngle, targetEntry, k);

    for (const pivot of credenzaDoorPivots) {
      pivot.rotation.y = credenzaDoorAngle;
    }
    entryDoorPivot.rotation.y = entryDoorAngle;
  };

  applyMaterials(initialMaterials);
  applyFurnitureVisibility(initialFurniture);

  return {
    root,
    credenzaDoorPivots,
    entryDoorPivot,
    chairGroup,
    workstationGroup,
    stagingGroup,
    dimensionsGroup,
    ledMeshes,
    tvScreenMaterial,
    ledMaterial,
    applyMaterials,
    applyExteriorMood,
    applyFurnitureVisibility,
    updateAnimations,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
