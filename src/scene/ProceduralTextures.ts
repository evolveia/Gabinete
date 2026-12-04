import * as THREE from 'three';
import type {
  AccentFinishId,
  FloorFinishId,
  LightingPresetId,
  MaterialConfig,
  MetalFinishId,
  WallFinishId,
  WoodFinishId,
} from '../types/simulator';

interface TextureBundle {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class ProceduralTextureLibrary {
  private anisotropy = 4;
  private woodCache = new Map<WoodFinishId, TextureBundle>();
  private floorCache = new Map<FloorFinishId, TextureBundle>();
  private wallCache = new Map<WallFinishId, TextureBundle>();
  private hdrCache = new Map<LightingPresetId, THREE.DataTexture>();
  private exteriorCache = new Map<LightingPresetId, THREE.CanvasTexture>();
  private tvTexture?: THREE.CanvasTexture;
  private laptopTexture?: THREE.CanvasTexture;

  setAnisotropy(maxAnisotropy: number) {
    this.anisotropy = Math.max(1, Math.min(maxAnisotropy, 16));
  }

  getWoodTextures(id: WoodFinishId): TextureBundle {
    const cached = this.woodCache.get(id);
    if (cached) return cached;

    const palettes: Record<
      WoodFinishId,
      { base: string; mid: string; dark: string; pore: string; seed: number }
    > = {
      freijo_natural: {
        base: '#c7ae95',
        mid: '#b4977d',
        dark: '#8e7159',
        pore: '#6e5440',
        seed: 101,
      },
      carvalho_europeu: {
        base: '#dcc6a8',
        mid: '#c7ae8b',
        dark: '#a58966',
        pore: '#7f6546',
        seed: 202,
      },
      nogueira_canaletto: {
        base: '#6f4c36',
        mid: '#563826',
        dark: '#3a2316',
        pore: '#24140b',
        seed: 303,
      },
      louro_mel: {
        base: '#c1854e',
        mid: '#a56b38',
        dark: '#7d4b22',
        pore: '#583113',
        seed: 404,
      },
      ebano_escuro: {
        base: '#3b332e',
        mid: '#2d2622',
        dark: '#1c1714',
        pore: '#0f0c0a',
        seed: 505,
      },
    };

    const p = palettes[id];
    const rand = seededRandom(p.seed);
    const size = 512;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const ctx = colorCanvas.getContext('2d')!;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d')!;

    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#888888';
    bctx.fillRect(0, 0, size, size);

    // Longitudinal wood grain bands & organic waviness
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.045) * 0.5 + Math.cos(y * 0.017) * 0.5;
      ctx.fillStyle = wave > 0.15 ? p.mid : p.base;
      ctx.globalAlpha = 0.28 + rand() * 0.22;
      ctx.fillRect(0, y, size, 2);
    }

    // Fine fibers & pores
    for (let i = 0; i < 420; i++) {
      const y = rand() * size;
      const x = rand() * size;
      const len = 45 + rand() * 180;
      const thickness = 0.6 + rand() * 1.6;
      const wobble = (rand() - 0.5) * 6;

      ctx.globalAlpha = 0.14 + rand() * 0.22;
      ctx.strokeStyle = rand() > 0.3 ? p.dark : p.pore;
      ctx.lineWidth = thickness;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + len * 0.33,
        y + wobble,
        x + len * 0.66,
        y - wobble * 0.6,
        x + len,
        y + wobble * 0.25,
      );
      ctx.stroke();

      bctx.globalAlpha = 0.28;
      bctx.strokeStyle = rand() > 0.5 ? '#555555' : '#aaaaaa';
      bctx.lineWidth = thickness;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + len, y + wobble * 0.25);
      bctx.stroke();
    }

    // Subtle veneer plank joint every 256px
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = p.pore;
    ctx.fillRect(0, 255, size, 1.5);
    ctx.globalAlpha = 1;

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = this.anisotropy;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = this.anisotropy;

    const bundle = { map, bumpMap };
    this.woodCache.set(id, bundle);
    return bundle;
  }

  getFloorTextures(id: FloorFinishId): TextureBundle {
    const cached = this.floorCache.get(id);
    if (cached) return cached;

    const size = 1024;
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const ctx = colorCanvas.getContext('2d')!;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d')!;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rctx = roughCanvas.getContext('2d')!;

    if (id === 'calacatta_gold' || id === 'carrara_cinza') {
      const isGold = id === 'calacatta_gold';
      const rand = seededRandom(isGold ? 711 : 722);
      ctx.fillStyle = isGold ? '#f6f1ea' : '#eceef1';
      ctx.fillRect(0, 0, size, size);

      bctx.fillStyle = '#d8d8d8';
      bctx.fillRect(0, 0, size, size);

      rctx.fillStyle = isGold ? '#2b2b2b' : '#454545';
      rctx.fillRect(0, 0, size, size);

      // 2x2 porcelain tiles in texture space
      const half = size / 2;
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const ox = tx * half;
          const oy = ty * half;
          ctx.save();
          ctx.beginPath();
          ctx.rect(ox, oy, half, half);
          ctx.clip();

          // Soft mineral clouding
          for (let c = 0; c < 6; c++) {
            const gx = ox + rand() * half;
            const gy = oy + rand() * half;
            const rad = 90 + rand() * 140;
            const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, rad);
            grad.addColorStop(
              0,
              isGold ? 'rgba(205, 180, 148, 0.16)' : 'rgba(155, 163, 175, 0.14)',
            );
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(ox, oy, half, half);
          }

          // Primary marble veins
          const veinCount = 5;
          for (let v = 0; v < veinCount; v++) {
            let x = ox + rand() * half * 0.4;
            let y = oy + rand() * half;
            ctx.beginPath();
            ctx.moveTo(x, y);
            const steps = 14;
            for (let s = 1; s <= steps; s++) {
              x += (half / steps) * (0.65 + rand() * 0.7);
              y += (rand() - 0.46) * 58;
              ctx.lineTo(x, y);
            }
            ctx.strokeStyle = isGold
              ? `rgba(176, 138, 97, ${0.18 + rand() * 0.25})`
              : `rgba(116, 126, 140, ${0.16 + rand() * 0.24})`;
            ctx.lineWidth = 1.4 + rand() * 4.5;
            ctx.stroke();

            // Inner darker spine
            ctx.strokeStyle = isGold
              ? 'rgba(130, 98, 68, 0.16)'
              : 'rgba(82, 92, 104, 0.16)';
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Crisp 3px porcelain grout seams
      ctx.strokeStyle = isGold ? '#d9d0c4' : '#cfd4da';
      ctx.lineWidth = 4;
      bctx.strokeStyle = '#333333';
      bctx.lineWidth = 5;
      rctx.strokeStyle = '#e0e0e0';
      rctx.lineWidth = 5;

      for (const pos of [0, half]) {
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, size);
        ctx.moveTo(0, pos);
        ctx.lineTo(size, pos);
        ctx.stroke();

        bctx.beginPath();
        bctx.moveTo(pos, 0);
        bctx.lineTo(pos, size);
        bctx.moveTo(0, pos);
        bctx.lineTo(size, pos);
        bctx.stroke();

        rctx.beginPath();
        rctx.moveTo(pos, 0);
        rctx.lineTo(pos, size);
        rctx.moveTo(0, pos);
        rctx.lineTo(size, pos);
        rctx.stroke();
      }
    } else if (id === 'cimento_acetinado') {
      const rand = seededRandom(808);
      ctx.fillStyle = '#b4b2ac';
      ctx.fillRect(0, 0, size, size);
      bctx.fillStyle = '#999999';
      bctx.fillRect(0, 0, size, size);
      rctx.fillStyle = '#888888';
      rctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 45; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const r = 60 + rand() * 180;
        const grad = ctx.createRadialGradient(cx, cy, 5, cx, cy, r);
        const shade = rand() > 0.5 ? 'rgba(220,218,212,0.14)' : 'rgba(130,128,122,0.14)';
        grad.addColorStop(0, shade);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
      }

      // Subtle expansion joints
      ctx.strokeStyle = 'rgba(95,94,90,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, size - 4, size - 4);
      bctx.strokeStyle = '#404040';
      bctx.lineWidth = 3;
      bctx.strokeRect(2, 2, size - 4, size - 4);
    } else {
      // parquet_carvalho
      const rand = seededRandom(909);
      ctx.fillStyle = '#b78d64';
      ctx.fillRect(0, 0, size, size);
      bctx.fillStyle = '#cccccc';
      bctx.fillRect(0, 0, size, size);
      rctx.fillStyle = '#787878';
      rctx.fillRect(0, 0, size, size);

      const cols = 4;
      const rows = 8;
      const pw = size / cols;
      const ph = size / rows;
      const tones = ['#c3996f', '#b68a60', '#a97d54', '#cc9f73', '#9e724a'];

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (pw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * pw + offset;
          const y = r * ph;
          ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
          ctx.fillRect(x, y, pw, ph);

          // Grain lines inside plank
          ctx.strokeStyle = 'rgba(82, 54, 30, 0.16)';
          ctx.lineWidth = 1;
          for (let g = 0; g < 6; g++) {
            const gy = y + ((g + 0.5) / 6) * ph;
            ctx.beginPath();
            ctx.moveTo(x, gy);
            ctx.lineTo(x + pw, gy + (rand() - 0.5) * 3);
            ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(65, 42, 22, 0.45)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, pw, ph);

          bctx.strokeStyle = '#383838';
          bctx.lineWidth = 2.5;
          bctx.strokeRect(x, y, pw, ph);
        }
      }
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = this.anisotropy;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = this.anisotropy;

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.anisotropy = this.anisotropy;

    const bundle = { map, bumpMap, roughnessMap };
    this.floorCache.set(id, bundle);
    return bundle;
  }

  getWallTextures(id: WallFinishId): TextureBundle {
    const cached = this.wallCache.get(id);
    if (cached) return cached;

    const colors: Record<WallFinishId, string> = {
      branco_gelo: '#f1f0ec',
      off_white_quente: '#e7dfd4',
      cinza_cimento: '#ced1d3',
      grafite_arq: '#4c5056',
    };

    const size = 256;
    const rand = seededRandom(612);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = colors[id];
    ctx.fillRect(0, 0, size, size);

    const bcanvas = document.createElement('canvas');
    bcanvas.width = size;
    bcanvas.height = size;
    const bctx = bcanvas.getContext('2d')!;
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = rand() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},0.015)`;
      ctx.fillRect(x, y, 3, 3);
      bctx.fillStyle = `rgba(${v},${v},${v},0.06)`;
      bctx.fillRect(x, y, 2, 2);
    }

    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 2);

    const bumpMap = new THREE.CanvasTexture(bcanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 2);

    const bundle = { map, bumpMap };
    this.wallCache.set(id, bundle);
    return bundle;
  }

  getAccentColor(id: AccentFinishId): { color: string; roughness: number; metalness: number } {
    switch (id) {
      case 'grafite_metalico':
        return { color: '#3b4046', roughness: 0.44, metalness: 0.22 };
      case 'verde_salvia':
        return { color: '#4d6355', roughness: 0.46, metalness: 0.05 };
      case 'azul_petroleo':
        return { color: '#243c49', roughness: 0.44, metalness: 0.08 };
      case 'preto_fosco':
      default:
        return { color: '#17181b', roughness: 0.45, metalness: 0.1 };
    }
  }

  getMetalProps(id: MetalFinishId): { color: string; roughness: number; metalness: number } {
    switch (id) {
      case 'preto_industrial':
        return { color: '#1d1e22', roughness: 0.36, metalness: 0.8 };
      case 'latao_dourado':
        return { color: '#c8a35a', roughness: 0.24, metalness: 0.92 };
      case 'inox_escovado':
        return { color: '#c4c9cf', roughness: 0.26, metalness: 0.92 };
      case 'bronze_escovado':
      default:
        return { color: '#6b4735', roughness: 0.32, metalness: 0.84 };
    }
  }

  getTVScreenTexture(): THREE.CanvasTexture {
    if (this.tvTexture) return this.tvTexture;

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 576;
    const ctx = canvas.getContext('2d')!;

    // Warm sunset coastal horizon matching Image 4's TV screen
    const sky = ctx.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, '#132744');
    sky.addColorStop(0.45, '#2d5b88');
    sky.addColorStop(0.78, '#c97e56');
    sky.addColorStop(1, '#f3c183');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 380);

    // Sun glow
    const sun = ctx.createRadialGradient(512, 310, 12, 512, 310, 220);
    sun.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
    sun.addColorStop(0.3, 'rgba(255, 198, 130, 0.48)');
    sun.addColorStop(1, 'rgba(255, 160, 90, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(250, 80, 524, 300);

    // Horizon silhouettes
    ctx.fillStyle = '#18212f';
    ctx.beginPath();
    ctx.moveTo(0, 360);
    ctx.lineTo(180, 336);
    ctx.lineTo(360, 352);
    ctx.lineTo(640, 344);
    ctx.lineTo(860, 326);
    ctx.lineTo(1024, 350);
    ctx.lineTo(1024, 380);
    ctx.lineTo(0, 380);
    ctx.closePath();
    ctx.fill();

    // Water reflection
    const sea = ctx.createLinearGradient(0, 375, 0, 576);
    sea.addColorStop(0, '#3a4659');
    sea.addColorStop(0.45, '#1e2736');
    sea.addColorStop(1, '#0e131c');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 375, 1024, 201);

    const refl = ctx.createLinearGradient(0, 375, 0, 560);
    refl.addColorStop(0, 'rgba(255, 206, 138, 0.65)');
    refl.addColorStop(1, 'rgba(255, 170, 95, 0)');
    ctx.fillStyle = refl;
    ctx.fillRect(435, 376, 154, 190);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    this.tvTexture = tex;
    return tex;
  }

  getLaptopScreenTexture(): THREE.CanvasTexture {
    if (this.laptopTexture) return this.laptopTexture;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#141821';
    ctx.fillRect(0, 0, 512, 320);

    // CAD / Blueprint floor plan mockup on workstation screen
    ctx.strokeStyle = 'rgba(212, 163, 115, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 36, 260, 230);
    ctx.strokeStyle = 'rgba(130, 185, 255, 0.5)';
    ctx.strokeRect(64, 52, 110, 40);
    ctx.strokeRect(120, 92, 54, 96);
    ctx.strokeRect(272, 110, 28, 146);

    // Right inspector panel on screen
    ctx.fillStyle = '#1c2230';
    ctx.fillRect(332, 24, 156, 272);
    ctx.fillStyle = '#d4a373';
    ctx.fillRect(348, 42, 92, 8);
    ctx.fillStyle = '#475569';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(348, 72 + i * 28, 120, 12);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.laptopTexture = tex;
    return tex;
  }

  createDimensionBadgeTexture(label: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, 320, 96);
    ctx.fillStyle = 'rgba(16, 18, 22, 0.9)';
    ctx.beginPath();
    ctx.roundRect(12, 14, 296, 68, 14);
    ctx.fill();
    ctx.strokeStyle = '#e5b887';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#f8f5ef';
    ctx.font = '600 32px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 160, 49);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.anisotropy;
    return tex;
  }

  /**
   * Generates a true FloatType equirectangular HDR environment map with high dynamic range
   * light sources (> 1.0 intensity) representing the West daylight window, architectural
   * ceiling softboxes, and warm floor/furniture bounce for photorealistic PBR reflections.
   */
  getArchitecturalHDRTexture(preset: LightingPresetId): THREE.DataTexture {
    const cached = this.hdrCache.get(preset);
    if (cached) return cached;

    const width = 256;
    const height = 128;
    const data = new Float32Array(width * height * 4);

    const palettes: Record<
      LightingPresetId,
      {
        zenith: [number, number, number];
        horizon: [number, number, number];
        ground: [number, number, number];
        sun: [number, number, number];
        sunBoost: number;
        ceilingBoost: number;
      }
    > = {
      dia_natural: {
        zenith: [0.55, 0.72, 0.96],
        horizon: [0.95, 0.93, 0.88],
        ground: [0.24, 0.21, 0.18],
        sun: [1.0, 0.96, 0.88],
        sunBoost: 8.5,
        ceilingBoost: 3.2,
      },
      fim_de_tarde: {
        zenith: [0.42, 0.48, 0.72],
        horizon: [1.1, 0.68, 0.42],
        ground: [0.22, 0.16, 0.13],
        sun: [1.0, 0.65, 0.34],
        sunBoost: 9.5,
        ceilingBoost: 3.6,
      },
      noturno: {
        zenith: [0.06, 0.08, 0.15],
        horizon: [0.12, 0.14, 0.24],
        ground: [0.08, 0.07, 0.06],
        sun: [0.35, 0.45, 0.7],
        sunBoost: 1.2,
        ceilingBoost: 4.8,
      },
      estudio_neutro: {
        zenith: [0.85, 0.88, 0.95],
        horizon: [0.96, 0.97, 0.99],
        ground: [0.28, 0.27, 0.26],
        sun: [1.0, 0.99, 0.97],
        sunBoost: 6.5,
        ceilingBoost: 5.2,
      },
    };

    const p = palettes[preset] ?? palettes.dia_natural;
    // Direction vector pointing toward West window (-X, slightly +Y)
    const sunDir = new THREE.Vector3(-0.88, 0.45, 0.12).normalize();
    const dir = new THREE.Vector3();

    for (let y = 0; y < height; y++) {
      const v = (y + 0.5) / height;
      const theta = (1 - v) * Math.PI; // 0 = top (+Y), PI = bottom (-Y)
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);

      for (let x = 0; x < width; x++) {
        const u = (x + 0.5) / width;
        const phi = u * Math.PI * 2;
        dir.set(-sinTheta * Math.sin(phi), cosTheta, -sinTheta * Math.cos(phi));

        let r = 0;
        let g = 0;
        let b = 0;

        if (dir.y >= 0) {
          const t = Math.pow(dir.y, 0.6);
          r = THREE.MathUtils.lerp(p.horizon[0], p.zenith[0], t);
          g = THREE.MathUtils.lerp(p.horizon[1], p.zenith[1], t);
          b = THREE.MathUtils.lerp(p.horizon[2], p.zenith[2], t);
        } else {
          const t = Math.pow(-dir.y, 0.5);
          r = THREE.MathUtils.lerp(p.horizon[0] * 0.55, p.ground[0], t);
          g = THREE.MathUtils.lerp(p.horizon[1] * 0.55, p.ground[1], t);
          b = THREE.MathUtils.lerp(p.horizon[2] * 0.55, p.ground[2], t);
        }

        // West Window HDR Sun/Sky lobe
        const dotSun = Math.max(0, dir.dot(sunDir));
        const sunLobe = Math.pow(dotSun, 22) * p.sunBoost + Math.pow(dotSun, 4) * (p.sunBoost * 0.18);
        r += p.sun[0] * sunLobe;
        g += p.sun[1] * sunLobe;
        b += p.sun[2] * sunLobe;

        // Warm interior architectural ceiling softbox lobe
        if (dir.y > 0.72) {
          const ceilFactor = ((dir.y - 0.72) / 0.28) * p.ceilingBoost * 0.35;
          r += ceilFactor * 1.0;
          g += ceilFactor * 0.92;
          b += ceilFactor * 0.8;
        }

        const idx = (y * width + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 1.0;
      }
    }

    const hdrTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
    hdrTex.mapping = THREE.EquirectangularReflectionMapping;
    hdrTex.magFilter = THREE.LinearFilter;
    hdrTex.minFilter = THREE.LinearFilter;
    hdrTex.needsUpdate = true;
    this.hdrCache.set(preset, hdrTex);
    return hdrTex;
  }

  getExteriorBackdropTexture(preset: LightingPresetId): THREE.CanvasTexture {
    const cached = this.exteriorCache.get(preset);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, 360);
    if (preset === 'noturno') {
      skyGrad.addColorStop(0, '#0a1020');
      skyGrad.addColorStop(0.65, '#17233b');
      skyGrad.addColorStop(1, '#202b40');
    } else if (preset === 'fim_de_tarde') {
      skyGrad.addColorStop(0, '#4f6d9a');
      skyGrad.addColorStop(0.58, '#d99066');
      skyGrad.addColorStop(1, '#f4c78d');
    } else {
      skyGrad.addColorStop(0, '#7eb0e3');
      skyGrad.addColorStop(0.6, '#c7e0f4');
      skyGrad.addColorStop(1, '#eef3f7');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 512, 360);

    // Distant architectural skyline & soft courtyard trees outside the window
    ctx.fillStyle = preset === 'noturno' ? '#101824' : '#96a6b6';
    ctx.fillRect(0, 320, 512, 192);

    ctx.fillStyle = preset === 'noturno' ? '#16241d' : '#6f8f6a';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(35 + i * 68, 345 + (i % 2) * 18, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.exteriorCache.set(preset, tex);
    return tex;
  }

  async warmupInitialAssets(
    materials: MaterialConfig,
    lightingPreset: LightingPresetId,
    onProgress?: (percent: number, stage: string) => void,
  ): Promise<void> {
    const tick = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    onProgress?.(18, 'Gerando texturas PBR da marcenaria...');
    await tick();
    this.getWoodTextures(materials.wood);

    onProgress?.(38, 'Sintetizando porcelanato e revestimentos...');
    await tick();
    this.getFloorTextures(materials.floor);
    this.getWallTextures(materials.wall);

    onProgress?.(60, 'Carregando telas e acabamento arquitetônico...');
    await tick();
    this.getTVScreenTexture();
    this.getLaptopScreenTexture();

    onProgress?.(82, 'Compilando iluminação HDR 360º...');
    await tick();
    this.getArchitecturalHDRTexture(lightingPreset);
    this.getExteriorBackdropTexture(lightingPreset);
  }

  dispose() {
    for (const b of this.woodCache.values()) {
      b.map.dispose();
      b.bumpMap.dispose();
      b.roughnessMap?.dispose();
    }
    for (const b of this.floorCache.values()) {
      b.map.dispose();
      b.bumpMap.dispose();
      b.roughnessMap?.dispose();
    }
    for (const b of this.wallCache.values()) {
      b.map.dispose();
      b.bumpMap.dispose();
    }
    for (const h of this.hdrCache.values()) {
      h.dispose();
    }
    for (const e of this.exteriorCache.values()) {
      e.dispose();
    }
    this.tvTexture?.dispose();
    this.laptopTexture?.dispose();
    this.woodCache.clear();
    this.floorCache.clear();
    this.wallCache.clear();
    this.hdrCache.clear();
    this.exteriorCache.clear();
  }
}
