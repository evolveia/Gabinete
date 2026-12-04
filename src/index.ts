import { registerSW } from 'virtual:pwa-register';
import * as xb from 'xrblocks';
import {
  ACCENT_FINISHES,
  CAMERA_PRESETS,
  CHAIR_STYLES,
  DECOR_STYLES,
  DEFAULT_SIMULATOR_STATE,
  FLOOR_FINISHES,
  LIGHTING_PRESETS,
  METAL_FINISHES,
  WALL_FINISHES,
  WOOD_FINISHES,
  WORKSTATION_STYLES,
} from './config/catalog';
import { GabineteScene } from './scene/GabineteScene';
import { executeArchitecturalCommand } from './services/geminiService';
import { exportArchitecturalPdf } from './services/pdfExportService';
import {
  deleteProjectSnapshot,
  loadSavedSimulatorState,
  loadSavedSnapshots,
  saveProjectSnapshot,
  saveSimulatorState,
} from './services/storageService';
import { VoiceCommandController } from './services/voiceService';
import type {
  AICommandAction,
  AccentFinishId,
  CameraPresetId,
  ChairStyleId,
  DecorStyleId,
  FloorFinishId,
  FurnitureConfig,
  LightingConfig,
  LightingPresetId,
  MaterialConfig,
  MetalFinishId,
  SimulatorState,
  WallFinishId,
  WoodFinishId,
  WorkstationStyleId,
} from './types/simulator';
import { ControlDock } from './ui/ControlDock';

function applyAiActions(
  actions: AICommandAction[],
  scene: GabineteScene,
  dock: ControlDock,
) {
  for (const action of actions) {
    const args = action.args ?? {};
    switch (action.name) {
      case 'updateMaterials': {
        const patch: Partial<MaterialConfig> = {};
        if (typeof args.wood === 'string' && WOOD_FINISHES.some((w) => w.id === args.wood)) {
          patch.wood = args.wood as WoodFinishId;
        }
        if (typeof args.floor === 'string' && FLOOR_FINISHES.some((f) => f.id === args.floor)) {
          patch.floor = args.floor as FloorFinishId;
        }
        if (typeof args.accent === 'string' && ACCENT_FINISHES.some((a) => a.id === args.accent)) {
          patch.accent = args.accent as AccentFinishId;
        }
        if (typeof args.wall === 'string' && WALL_FINISHES.some((w) => w.id === args.wall)) {
          patch.wall = args.wall as WallFinishId;
        }
        if (typeof args.metal === 'string' && METAL_FINISHES.some((m) => m.id === args.metal)) {
          patch.metal = args.metal as MetalFinishId;
        }
        if (Object.keys(patch).length > 0) {
          scene.setState({ materials: { ...scene.getState().materials, ...patch } });
        }
        break;
      }
      case 'updateLighting': {
        if (
          typeof args.preset === 'string' &&
          LIGHTING_PRESETS.some((p) => p.id === args.preset)
        ) {
          scene.applyLightingPreset(args.preset as LightingPresetId);
        }
        const patch: Partial<LightingConfig> = {};
        if (typeof args.daylightIntensity === 'number') {
          patch.daylightIntensity = Math.min(2.5, Math.max(0, args.daylightIntensity));
        }
        if (typeof args.interiorIntensity === 'number') {
          patch.interiorIntensity = Math.min(2.5, Math.max(0, args.interiorIntensity));
        }
        if (typeof args.warmth === 'number') {
          patch.warmth = Math.min(1, Math.max(0, args.warmth));
        }
        if (typeof args.ledStrips === 'boolean') {
          patch.ledStrips = args.ledStrips;
        }
        if (typeof args.tvActive === 'boolean') {
          patch.tvActive = args.tvActive;
        }
        if (Object.keys(patch).length > 0) {
          scene.setState({ lighting: { ...scene.getState().lighting, ...patch } });
        }
        break;
      }
      case 'updateFurniture': {
        const patch: Partial<FurnitureConfig> = {};
        if (typeof args.chairStyle === 'string' && CHAIR_STYLES.some((c) => c.id === args.chairStyle)) {
          patch.chairStyle = args.chairStyle as ChairStyleId;
          patch.showChair = patch.chairStyle !== 'oculta';
        }
        if (
          typeof args.workstationStyle === 'string' &&
          WORKSTATION_STYLES.some((w) => w.id === args.workstationStyle)
        ) {
          patch.workstationStyle = args.workstationStyle as WorkstationStyleId;
          patch.showWorkstation = patch.workstationStyle !== 'vazia';
        }
        if (typeof args.decorStyle === 'string' && DECOR_STYLES.some((d) => d.id === args.decorStyle)) {
          patch.decorStyle = args.decorStyle as DecorStyleId;
          patch.showStagingDecor = patch.decorStyle !== 'vazio';
        }
        if (typeof args.showChair === 'boolean') patch.showChair = args.showChair;
        if (typeof args.showWorkstation === 'boolean') {
          patch.showWorkstation = args.showWorkstation;
        }
        if (typeof args.showStagingDecor === 'boolean') {
          patch.showStagingDecor = args.showStagingDecor;
        }
        if (typeof args.showDimensions === 'boolean') {
          patch.showDimensions = args.showDimensions;
        }
        if (typeof args.openCredenzaDoors === 'boolean') {
          patch.openCredenzaDoors = args.openCredenzaDoors;
        }
        if (typeof args.openEntryDoor === 'boolean') {
          patch.openEntryDoor = args.openEntryDoor;
        }
        if (Object.keys(patch).length > 0) {
          scene.setState({ furniture: { ...scene.getState().furniture, ...patch } });
        }
        break;
      }
      case 'setCameraPreset': {
        if (
          typeof args.preset === 'string' &&
          CAMERA_PRESETS.some((c) => c.id === args.preset)
        ) {
          scene.setCameraPreset(args.preset as CameraPresetId);
        }
        break;
      }
      case 'toggleGyroscope': {
        const enable = Boolean(args.enabled);
        void scene.enableGyroscope(enable).then((res) => {
          if (res.message) dock.showToast(res.message);
        });
        break;
      }
      case 'exportPdfReport': {
        void exportArchitecturalPdf(scene.getState(), scene).then(() => {
          dock.showToast('Relatório PDF exportado com sucesso.');
        });
        break;
      }
      default:
        break;
    }
  }
}

async function bootstrap() {
  // Register PWA service worker for offline viewing support
  registerSW({
    immediate: true,
    onOfflineReady() {
      console.info('Gabinete Luciano 3D pronto para visualização offline.');
    },
  });

  const initialState = loadSavedSimulatorState();
  const initialSnapshots = loadSavedSnapshots();

  const root = document.getElementById('root');

  // Efficient staged loading overlay while HDR probes & PBR textures compile
  const loaderOverlay = document.createElement('div');
  loaderOverlay.className =
    'fixed inset-0 z-50 bg-[#111215] flex flex-col items-center justify-center p-6 transition-opacity duration-300';
  const loaderCard = document.createElement('div');
  loaderCard.className = 'w-full max-w-xs space-y-3 text-center';
  const loaderTitle = document.createElement('div');
  loaderTitle.className = 'font-display font-semibold text-base text-stone-100';
  loaderTitle.textContent = 'Gabinete Luciano · 3D HDR';
  const loaderStage = document.createElement('div');
  loaderStage.className = 'text-xs text-stone-400';
  loaderStage.textContent = 'Inicializando motor XR / Three.js...';
  const barTrack = document.createElement('div');
  barTrack.className = 'w-full h-1.5 rounded-full bg-white/10 overflow-hidden';
  const barFill = document.createElement('div');
  barFill.className = 'h-full bg-[#e5b887] transition-all duration-150';
  barFill.style.width = '8%';
  barTrack.append(barFill);
  loaderCard.append(loaderTitle, loaderStage, barTrack);
  loaderOverlay.append(loaderCard);
  root?.append(loaderOverlay);

  let dock: ControlDock | null = null;
  const scene = new GabineteScene(
    initialState,
    (updatedState: SimulatorState) => {
      saveSimulatorState(updatedState);
      dock?.updateState(updatedState);
    },
    (percent: number, stage: string, done: boolean) => {
      barFill.style.width = `${percent}%`;
      loaderStage.textContent = stage;
      if (done) {
        loaderOverlay.style.opacity = '0';
        window.setTimeout(() => loaderOverlay.remove(), 260);
      }
    },
  );

  const options = new xb.Options();
  options.enableVR();
  options.xrButton.enabled = false;
  options.xrButton.alwaysAutostartSimulator = false;
  options.setAppTitle('Gabinete Luciano — Simulador 3D');
  options.setAppDescription('Visualização arquitetônica 3D fotorrealista 360º');

  xb.add(scene);
  await xb.init(options);
  loaderOverlay.remove();

  if (!root) return;

  const runAiCommand = async (command: string) => {
    if (!dock) return;
    dock.setAiBusy(true);
    try {
      const response = await executeArchitecturalCommand(command, scene.getState());
      if (response.actions.length > 0) {
        applyAiActions(response.actions, scene, dock);
      }
      dock.setAiMessage(response.reply);
    } catch (err) {
      dock.setAiMessage(
        err instanceof Error ? err.message : 'Erro ao processar comando de voz/IA.',
      );
    } finally {
      dock.setAiBusy(false);
    }
  };

  const voiceController = new VoiceCommandController({
    onListeningChange: (listening) => dock?.setVoiceListening(listening),
    onInterimTranscript: (text) => dock?.setAiMessage(`Ouvindo: "${text}"`),
    onFinalTranscript: (text) => {
      dock?.setAiMessage(`Comando recebido: "${text}"`);
      void runAiCommand(text);
    },
    onError: (msg) => dock?.setAiMessage(msg),
  });

  dock = new ControlDock(root, initialState, initialSnapshots, {
    onMaterialChange: (patch) => {
      scene.setState({ materials: { ...scene.getState().materials, ...patch } });
    },
    onLightingPreset: (preset) => {
      scene.applyLightingPreset(preset);
    },
    onLightingChange: (patch) => {
      scene.setState({
        lighting: { ...scene.getState().lighting, ...patch },
      });
    },
    onFurnitureChange: (patch) => {
      scene.setState({
        furniture: { ...scene.getState().furniture, ...patch },
      });
    },
    onCameraPreset: (preset) => {
      scene.setCameraPreset(preset);
    },
    onVirtualMove: (forward, strafe) => {
      scene.setVirtualMovement(forward, strafe);
    },
    onToggleGyro: () => {
      const next = !scene.getState().gyroEnabled;
      void scene.enableGyroscope(next).then((res) => {
        if (res.message) dock?.showToast(res.message);
        else {
          dock?.showToast(
            next ? 'Giroscópio 360° ativado.' : 'Giroscópio 360° desativado.',
          );
        }
      });
    },
    onEnterXR: () => {
      const manager = xb.core.webXRSessionManager;
      if (manager?.isXRSupported()) {
        manager.startSession();
      } else {
        void xb.core.startSimulator();
      }
    },
    onVoiceToggle: () => {
      voiceController.toggle();
    },
    onSubmitCommand: (command) => {
      void runAiCommand(command);
    },
    onExportPdf: async () => {
      await exportArchitecturalPdf(scene.getState(), scene);
    },
    onSaveSnapshot: (name) => {
      const updated = saveProjectSnapshot(name, scene.getState());
      dock?.updateSnapshots(updated);
      dock?.showToast('Cenário salvo offline no dispositivo.');
    },
    onLoadSnapshot: (snapshot) => {
      scene.setState(snapshot.state);
      dock?.showToast(`Cenário "${snapshot.name}" carregado.`);
    },
    onDeleteSnapshot: (id) => {
      const updated = deleteProjectSnapshot(id);
      dock?.updateSnapshots(updated);
    },
    onResetDefaults: () => {
      const defaults = structuredClone(DEFAULT_SIMULATOR_STATE);
      scene.setState(defaults);
      dock?.showToast('Acabamentos restaurados para o padrão da planta.');
    },
  });
}

document.addEventListener('DOMContentLoaded', () => {
  void bootstrap();
});
