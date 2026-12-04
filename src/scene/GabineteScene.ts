import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as xb from 'xrblocks';
import {
  CAMERA_PRESETS,
  DEFAULT_SIMULATOR_STATE,
  LIGHTING_PRESETS,
} from '../config/catalog';
import type {
  CameraPresetId,
  LightingConfig,
  LightingPresetId,
  SimulatorState,
} from '../types/simulator';
import { buildGabineteRoom, type RoomHandles } from './GabineteRoomBuilder';
import { ProceduralTextureLibrary } from './ProceduralTextures';

const _targetVec = new THREE.Vector3();
const _posVec = new THREE.Vector3();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -PI/2 around X
const _q0 = new THREE.Quaternion();
const _zee = new THREE.Vector3(0, 0, 1);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GabineteScene extends xb.Script {
  private state: SimulatorState = structuredClone(DEFAULT_SIMULATOR_STATE);
  private texLib = new ProceduralTextureLibrary();
  private room?: RoomHandles;
  private controls?: OrbitControls;
  private isSoftwareGl = false;
  private inXRSession = false;

  // Lights
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private ceilingLight!: THREE.PointLight;
  private accentLedLight!: THREE.PointLight;
  private windowGlowLight!: THREE.PointLight;

  // Camera transition state
  private transitioningCamera = false;
  private goalCamPos = new THREE.Vector3(2.35, 2.35, 2.55);
  private goalTarget = new THREE.Vector3(-0.15, 0.9, -0.1);
  private goalFov = 48;

  // Keyboard & Virtual D-Pad walk state
  private keysHeld = new Set<string>();
  private virtualMove = { forward: 0, strafe: 0 };

  // Gyroscope orientation state
  private gyroAlpha = 0;
  private gyroBeta = 0;
  private gyroGamma = 0;
  private hasGyroReading = false;
  private gyroReferenceYaw: number | null = null;

  // WebXR Spatial UI card (visible only inside XR session)
  private xrCard?: xb.UICard;
  private xrStatusText?: xb.UIText;

  private onStateBroadcast?: (state: SimulatorState) => void;
  private onLoadProgress?: (percent: number, stage: string, done: boolean) => void;
  private pmremGenerator?: THREE.PMREMGenerator;
  private pmremEnvCache = new Map<LightingPresetId, THREE.Texture>();
  private activeEnvPreset?: LightingPresetId;

  constructor(
    initialState?: SimulatorState,
    onStateBroadcast?: (state: SimulatorState) => void,
    onLoadProgress?: (percent: number, stage: string, done: boolean) => void,
  ) {
    super();
    if (initialState) {
      this.state = structuredClone(initialState);
    }
    this.onStateBroadcast = onStateBroadcast;
    this.onLoadProgress = onLoadProgress;
  }

  async init() {
    const renderer = xb.core.renderer as THREE.WebGLRenderer;
    const scene = xb.core.scene;
    const camera = xb.core.camera;

    this.isSoftwareGl = detectSoftwareWebGL();

    if (renderer && 'toneMapping' in renderer) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = this.state.lighting.exposure;
      renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      );
      if (renderer.shadowMap) {
        renderer.shadowMap.enabled = !this.isSoftwareGl;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      this.texLib.setAnisotropy(renderer.capabilities.getMaxAnisotropy());
      this.pmremGenerator = new THREE.PMREMGenerator(renderer);
      this.pmremGenerator.compileEquirectangularShader();
    }

    // Progressive staged asset & HDR warmup so UI stays responsive
    await this.texLib.warmupInitialAssets(
      this.state.materials,
      this.state.lighting.preset,
      (pct, stage) => this.onLoadProgress?.(pct, stage, false),
    );

    if (this.pmremGenerator) {
      this.applyHDREnvironment(scene, this.state.lighting.preset);
    }

    // Lighting Rig
    this.setupLighting(scene);

    // Build Gabinete 3D Model
    this.onLoadProgress?.(92, 'Montando marcenaria e mobiliário 3D...', false);
    this.room = buildGabineteRoom(
      this.texLib,
      this.state.materials,
      this.state.furniture,
    );
    this.add(this.room.root);

    // Setup OrbitControls for 360° desktop & touchscreen navigation
    if (renderer?.domElement && camera) {
      this.controls = new OrbitControls(camera, renderer.domElement);
      this.controls.enableDamping = !this.isSoftwareGl;
      this.controls.dampingFactor = 0.07;
      this.controls.rotateSpeed = 0.72;
      this.controls.zoomSpeed = 0.9;
      this.controls.panSpeed = 0.65;
      this.controls.minDistance = 0.3;
      this.controls.maxDistance = 8.5;
      this.controls.maxPolarAngle = Math.PI * 0.88;

      this.controls.addEventListener('start', () => {
        this.transitioningCamera = false;
      });
    }

    // Apply initial lighting & camera preset
    this.applyLighting(this.state.lighting);
    this.jumpToCameraPreset(this.state.cameraPreset);

    // Build WebXR-only Spatial UI Card
    this.buildSpatialXRCard();

    if (renderer && camera && typeof renderer.compileAsync === 'function' && !this.isSoftwareGl) {
      try {
        await renderer.compileAsync(scene, camera);
      } catch {
        // Fallback silently on drivers without async shader compile
      }
    }

    // Listeners for WASD navigation & Gyroscope
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('deviceorientation', this.handleDeviceOrientation);

    this.onLoadProgress?.(100, 'Ambiente fotorrealista pronto', true);
  }

  private applyHDREnvironment(scene: THREE.Scene, preset: LightingPresetId) {
    if (!this.pmremGenerator || this.activeEnvPreset === preset) return;
    let envRT = this.pmremEnvCache.get(preset);
    if (!envRT) {
      const hdrDataTex = this.texLib.getArchitecturalHDRTexture(preset);
      envRT = this.pmremGenerator.fromEquirectangular(hdrDataTex).texture;
      this.pmremEnvCache.set(preset, envRT);
    }
    scene.environment = envRT;
    this.activeEnvPreset = preset;
  }

  private setupLighting(scene: THREE.Scene) {
    // 1. Hemisphere ambient sky/floor bounce
    this.hemiLight = new THREE.HemisphereLight(0xeef4ff, 0x9b8b78, 0.75);
    this.add(this.hemiLight);

    // 2. Sunlight entering from West window (-X)
    this.sunLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    this.sunLight.position.set(-4.6, 3.4, 0.4);
    this.sunLight.target.position.set(0.2, 0.7, 0.0);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 14;
    this.sunLight.shadow.camera.left = -3.4;
    this.sunLight.shadow.camera.right = 3.4;
    this.sunLight.shadow.camera.top = 3.2;
    this.sunLight.shadow.camera.bottom = -3.2;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.add(this.sunLight, this.sunLight.target);

    // 3. Soft window bounce fill inside room near West window
    this.windowGlowLight = new THREE.PointLight(0xe6f1ff, 1.4, 6.5, 1.6);
    this.windowGlowLight.position.set(-1.35, 1.65, 0.0);
    this.add(this.windowGlowLight);

    // 4. Main ceiling architectural downlight rig
    this.ceilingLight = new THREE.PointLight(0xfff0dc, 1.6, 9.0, 1.4);
    this.ceilingLight.position.set(0.0, 2.48, 0.0);
    this.add(this.ceilingLight);

    // 5. Warm LED shelf/TV halo fill
    this.accentLedLight = new THREE.PointLight(0xffcb85, 0.9, 4.5, 1.8);
    this.accentLedLight.position.set(-0.96, 1.8, -1.45);
    this.add(this.accentLedLight);

    const bgColor = new THREE.Color('#1a1c22');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#1a1c22', 0.028);
  }

  private buildSpatialXRCard() {
    this.xrStatusText = new xb.UIText({
      text: 'Gabinete Luciano · Modo XR',
      style: { fontSize: 18, textAlign: 'center', opacity: 0.85 },
    });

    const card = new xb.UICard({
      size: { width: 0.62, height: 'auto' },
      manipulation: true,
      edge: true,
      style: { flexDirection: 'column', gap: 12, padding: 18 },
      children: [
        new xb.UIText({
          text: 'Gabinete Luciano 3D',
          style: { fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
        }),
        this.xrStatusText,
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 8 },
          children: [
            new xb.UIButton({
              label: 'Nogueira',
              style: { flexGrow: 1 },
              onClick: () => {
                this.setState({ materials: { ...this.state.materials, wood: 'nogueira_canaletto' } });
              },
            }),
            new xb.UIButton({
              label: 'Freijó',
              style: { flexGrow: 1 },
              onClick: () => {
                this.setState({ materials: { ...this.state.materials, wood: 'freijo_natural' } });
              },
            }),
          ],
        }),
        new xb.UIPanel({
          style: { width: '100%', flexDirection: 'row', gap: 8 },
          children: [
            new xb.UIButton({
              label: 'Dia Natural',
              style: { flexGrow: 1 },
              onClick: () => {
                this.applyLightingPreset('dia_natural');
              },
            }),
            new xb.UIButton({
              label: 'Noturno LED',
              style: { flexGrow: 1 },
              onClick: () => {
                this.applyLightingPreset('noturno');
              },
            }),
          ],
        }),
        new xb.UIExitButton(),
      ],
    });
    card.position.set(0.35, 1.32, -0.75);
    card.visible = false;
    this.xrCard = card;
    this.add(card);
  }

  onXRSessionStarted() {
    this.inXRSession = true;
    if (this.controls) this.controls.enabled = false;
    if (this.xrCard) this.xrCard.visible = true;
  }

  onXRSessionEnded() {
    this.inXRSession = false;
    if (this.controls) this.controls.enabled = true;
    if (this.xrCard) this.xrCard.visible = false;
  }

  getState(): SimulatorState {
    return structuredClone(this.state);
  }

  setState(patch: Partial<SimulatorState>) {
    if (patch.materials) {
      this.state.materials = { ...this.state.materials, ...patch.materials };
      this.room?.applyMaterials(this.state.materials);
    }
    if (patch.lighting) {
      this.state.lighting = { ...this.state.lighting, ...patch.lighting };
      this.applyLighting(this.state.lighting);
    }
    if (patch.furniture) {
      this.state.furniture = { ...this.state.furniture, ...patch.furniture };
      this.room?.applyFurnitureVisibility(this.state.furniture);
    }
    if (patch.cameraPreset && patch.cameraPreset !== this.state.cameraPreset) {
      this.setCameraPreset(patch.cameraPreset);
    }
    if (patch.navigationMode !== undefined) {
      this.state.navigationMode = patch.navigationMode;
    }
    if (patch.gyroEnabled !== undefined) {
      this.state.gyroEnabled = patch.gyroEnabled;
      if (!patch.gyroEnabled) {
        this.gyroReferenceYaw = null;
      }
    }
    this.onStateBroadcast?.(this.getState());
  }

  applyLightingPreset(presetId: LightingConfig['preset']) {
    const spec = LIGHTING_PRESETS.find((p) => p.id === presetId);
    if (!spec) return;
    this.setState({
      lighting: {
        preset: spec.id,
        daylightIntensity: spec.daylightIntensity,
        interiorIntensity: spec.interiorIntensity,
        warmth: spec.warmth,
        ledStrips: spec.ledStrips,
        tvActive: spec.tvActive,
        exposure: spec.exposure,
      },
    });
  }

  private applyLighting(cfg: LightingConfig) {
    const renderer = xb.core.renderer as THREE.WebGLRenderer | undefined;
    const scene = xb.core.scene;

    const coolSun = new THREE.Color('#fff9ef');
    const warmSun = new THREE.Color('#ffbe78');
    const sunColor = coolSun.clone().lerp(warmSun, cfg.warmth);

    const coolBulb = new THREE.Color('#f4f7ff');
    const warmBulb = new THREE.Color('#ffc988');
    const bulbColor = coolBulb.clone().lerp(warmBulb, cfg.warmth);

    if (this.sunLight) {
      this.sunLight.color.copy(sunColor);
      this.sunLight.intensity = cfg.daylightIntensity;
    }
    if (this.windowGlowLight) {
      this.windowGlowLight.color.copy(sunColor);
      this.windowGlowLight.intensity = cfg.daylightIntensity * 0.72;
    }
    if (this.ceilingLight) {
      this.ceilingLight.color.copy(bulbColor);
      this.ceilingLight.intensity = cfg.interiorIntensity * 1.45;
    }
    if (this.hemiLight) {
      this.hemiLight.intensity = 0.42 + cfg.daylightIntensity * 0.24 + cfg.interiorIntensity * 0.14;
    }
    if (this.accentLedLight) {
      this.accentLedLight.intensity = cfg.ledStrips ? 1.05 : 0;
    }
    if (this.room) {
      this.room.ledMaterial.emissiveIntensity = cfg.ledStrips ? 2.1 : 0.05;
      this.room.ledMaterial.color.set(cfg.ledStrips ? 0xfff1d6 : 0x333538);
      this.room.tvScreenMaterial.emissiveIntensity = cfg.tvActive ? 0.85 : 0.0;
      this.room.tvScreenMaterial.color.set(cfg.tvActive ? 0xffffff : 0x16181c);
    }
    if (renderer && 'toneMappingExposure' in renderer) {
      renderer.toneMappingExposure = cfg.exposure;
    }

    if (scene) {
      this.applyHDREnvironment(scene, cfg.preset);
      scene.environmentIntensity = 0.65 + cfg.daylightIntensity * 0.25 + cfg.interiorIntensity * 0.15;
      const preset = LIGHTING_PRESETS.find((p) => p.id === cfg.preset);
      const isNight = cfg.daylightIntensity < 0.4;
      const bg = new THREE.Color(
        isNight ? '#11141d' : preset?.skyColor === '#f3d1ad' ? '#25201e' : '#1b1d22',
      );
      scene.background = bg;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(bg);
      }
    }
    this.room?.applyExteriorMood(cfg.preset);
  }

  setVirtualMovement(forward: number, strafe: number) {
    this.virtualMove.forward = THREE.MathUtils.clamp(forward, -1, 1);
    this.virtualMove.strafe = THREE.MathUtils.clamp(strafe, -1, 1);
  }

  setCameraPreset(presetId: CameraPresetId) {
    const spec = CAMERA_PRESETS.find((c) => c.id === presetId);
    if (!spec) return;
    this.state.cameraPreset = spec.id;
    this.state.navigationMode = spec.mode;
    this.goalCamPos.set(...spec.position);
    this.goalTarget.set(...spec.target);
    this.goalFov = spec.fov;
    this.transitioningCamera = true;
    this.gyroReferenceYaw = null;

    if (this.controls) {
      if (spec.mode === 'walk_360') {
        this.controls.minDistance = 0.05;
        this.controls.maxDistance = 0.8;
        this.controls.maxPolarAngle = Math.PI * 0.92;
      } else {
        this.controls.minDistance = 0.35;
        this.controls.maxDistance = 8.5;
        this.controls.maxPolarAngle = Math.PI * 0.88;
      }
    }
    this.onStateBroadcast?.(this.getState());
  }

  private jumpToCameraPreset(presetId: CameraPresetId) {
    const spec = CAMERA_PRESETS.find((c) => c.id === presetId) ?? CAMERA_PRESETS[0];
    const cam = xb.core.camera;
    if (!cam) return;
    cam.position.set(...spec.position);
    cam.fov = spec.fov;
    cam.updateProjectionMatrix();
    if (this.controls) {
      this.controls.target.set(...spec.target);
      this.controls.update();
    } else {
      cam.lookAt(...spec.target);
    }
  }

  async enableGyroscope(enable: boolean): Promise<{ ok: boolean; message?: string }> {
    if (!enable) {
      this.setState({ gyroEnabled: false });
      return { ok: true };
    }

    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DevOrient?.requestPermission === 'function') {
      try {
        const res = await DevOrient.requestPermission();
        if (res !== 'granted') {
          return {
            ok: false,
            message: 'Permissão de giroscópio negada pelo navegador.',
          };
        }
      } catch {
        return {
          ok: false,
          message: 'Não foi possível solicitar permissão do giroscópio.',
        };
      }
    }

    this.gyroReferenceYaw = null;
    this.setState({
      gyroEnabled: true,
      cameraPreset: 'walk_360',
      navigationMode: 'walk_360',
    });

    if (!this.hasGyroReading) {
      return {
        ok: true,
        message:
          'Giroscópio 360° ativado. Mova o dispositivo móvel ou arraste a tela para explorar.',
      };
    }
    return { ok: true };
  }

  private handleDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    this.gyroAlpha = THREE.MathUtils.degToRad(e.alpha);
    this.gyroBeta = THREE.MathUtils.degToRad(e.beta);
    this.gyroGamma = THREE.MathUtils.degToRad(e.gamma);
    this.hasGyroReading = true;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    this.keysHeld.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.keysHeld.clear();
  };

  private handleResize = () => {
    const renderer = xb.core.renderer as THREE.WebGLRenderer | undefined;
    const cam = xb.core.camera;
    if (!renderer || !cam) return;
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  update() {
    const dt = Math.min(xb.getDeltaTime() || 0.016, 0.05);
    const cam = xb.core.camera;

    this.room?.updateAnimations(dt, this.state.furniture);

    if (this.inXRSession || !cam) return;

    // Smooth camera preset transition
    if (this.transitioningCamera && this.controls) {
      const k = 1 - Math.exp(-6.5 * dt);
      cam.position.lerp(this.goalCamPos, k);
      this.controls.target.lerp(this.goalTarget, k);
      if (Math.abs(cam.fov - this.goalFov) > 0.05) {
        cam.fov = THREE.MathUtils.lerp(cam.fov, this.goalFov, k);
        cam.updateProjectionMatrix();
      }
      if (
        cam.position.distanceTo(this.goalCamPos) < 0.012 &&
        this.controls.target.distanceTo(this.goalTarget) < 0.012
      ) {
        cam.position.copy(this.goalCamPos);
        this.controls.target.copy(this.goalTarget);
        this.transitioningCamera = false;
      }
    }

    // Gyroscope 360° orientation blending
    if (this.state.gyroEnabled && this.hasGyroReading && this.controls) {
      if (this.gyroReferenceYaw === null) {
        this.gyroReferenceYaw = this.gyroAlpha;
      }
      const orient = THREE.MathUtils.degToRad(
        window.screen.orientation?.angle || 0,
      );
      _euler.set(this.gyroBeta, this.gyroAlpha - this.gyroReferenceYaw, -this.gyroGamma, 'YXZ');
      _quat.setFromEuler(_euler);
      _quat.multiply(_q1);
      _quat.multiply(_q0.setFromAxisAngle(_zee, -orient));

      _targetVec.set(0, 0, -0.35).applyQuaternion(_quat).add(cam.position);
      const gk = 1 - Math.exp(-10 * dt);
      this.controls.target.lerp(_targetVec, gk);
    }

    // Combined Keyboard WASD/Arrows + On-Screen Directional D-Pad movement
    const keyForward =
      (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp') ? 1 : 0) -
      (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown') ? 1 : 0);
    const keyStrafe =
      (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0) -
      (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0);

    const netForward = THREE.MathUtils.clamp(keyForward + this.virtualMove.forward, -1, 1);
    const netStrafe = THREE.MathUtils.clamp(keyStrafe + this.virtualMove.strafe, -1, 1);

    if ((Math.abs(netForward) > 0.01 || Math.abs(netStrafe) > 0.01) && this.controls) {
      const speed = 1.65 * dt;
      cam.getWorldDirection(_posVec);
      _posVec.y = 0;
      if (_posVec.lengthSq() > 0.0001) _posVec.normalize();
      const right = _targetVec.set(-_posVec.z, 0, _posVec.x);

      const move = new THREE.Vector3();
      move.addScaledVector(_posVec, netForward * speed);
      move.addScaledVector(right, netStrafe * speed);

      if (move.lengthSq() > 0) {
        this.transitioningCamera = false;
        const nextX = THREE.MathUtils.clamp(cam.position.x + move.x, -1.45, 1.15);
        const nextZ = THREE.MathUtils.clamp(cam.position.z + move.z, -1.45, 1.45);
        const dx = nextX - cam.position.x;
        const dz = nextZ - cam.position.z;
        cam.position.x += dx;
        cam.position.z += dz;
        this.controls.target.x += dx;
        this.controls.target.z += dz;
      }
    }

    this.controls?.update();
  }

  /**
   * Captures a crisp high-resolution snapshot from any camera preset for the PDF report,
   * then immediately restores the user's active camera & controls state.
   */
  captureHighResPreset(presetId: CameraPresetId): string | null {
    const renderer = xb.core.renderer as THREE.WebGLRenderer | undefined;
    const scene = xb.core.scene;
    const cam = xb.core.camera;
    if (!renderer || !scene || !cam) return null;

    const spec = CAMERA_PRESETS.find((c) => c.id === presetId) ?? CAMERA_PRESETS[0];

    const savedPos = cam.position.clone();
    const savedQuat = cam.quaternion.clone();
    const savedFov = cam.fov;
    const savedTarget = this.controls?.target.clone();
    const savedDamping = this.controls?.enableDamping ?? false;

    if (this.controls) this.controls.enableDamping = false;
    cam.position.set(...spec.position);
    cam.fov = spec.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...spec.target);
    cam.updateMatrixWorld(true);

    renderer.render(scene, cam);
    const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.92);

    cam.position.copy(savedPos);
    cam.quaternion.copy(savedQuat);
    cam.fov = savedFov;
    cam.updateProjectionMatrix();
    if (this.controls && savedTarget) {
      this.controls.target.copy(savedTarget);
      this.controls.enableDamping = savedDamping;
      this.controls.update();
    }
    renderer.render(scene, cam);
    return dataUrl;
  }

  dispose() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation);
    this.controls?.dispose();
    this.room?.dispose();
    this.texLib.dispose();
    for (const env of this.pmremEnvCache.values()) {
      env.dispose();
    }
    this.pmremEnvCache.clear();
    this.pmremGenerator?.dispose();
  }
}
