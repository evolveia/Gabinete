import {
  ACCENT_FINISHES,
  CAMERA_PRESETS,
  CHAIR_STYLES,
  DECOR_STYLES,
  FLOOR_FINISHES,
  FURNITURE_SCHEDULE,
  LIGHTING_PRESETS,
  METAL_FINISHES,
  PROJECT_METADATA,
  WALL_FINISHES,
  WOOD_FINISHES,
  WORKSTATION_STYLES,
  type FurnitureStyleOption,
} from '../config/catalog';
import type { SavedSnapshot } from '../services/storageService';
import type {
  CameraPresetId,
  FinishOption,
  FurnitureConfig,
  LightingConfig,
  LightingPresetId,
  MaterialConfig,
  SimulatorState,
} from '../types/simulator';

export type HudTabId =
  | 'materials'
  | 'lighting'
  | 'furniture'
  | 'camera'
  | 'voice'
  | 'export';

export interface ControlDockCallbacks {
  onMaterialChange: (patch: Partial<MaterialConfig>) => void;
  onLightingPreset: (preset: LightingPresetId) => void;
  onLightingChange: (patch: Partial<LightingConfig>) => void;
  onFurnitureChange: (patch: Partial<FurnitureConfig>) => void;
  onCameraPreset: (preset: CameraPresetId) => void;
  onVirtualMove: (forward: number, strafe: number) => void;
  onToggleGyro: () => void;
  onEnterXR: () => void;
  onVoiceToggle: () => void;
  onSubmitCommand: (command: string) => void;
  onExportPdf: () => Promise<void>;
  onSaveSnapshot: (name: string) => void;
  onLoadSnapshot: (snapshot: SavedSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onResetDefaults: () => void;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const ICONS: Record<string, string> = {
  palette:
    '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  sofa: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3"/><path d="M2 11v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v2H6v-2a2 2 0 0 0-4 0Z"/><path d="M4 18v2"/><path d="M20 18v2"/></svg>',
  compass:
    '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
  mic: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>',
  file: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/></svg>',
  gyro: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="3.5"/><ellipse cx="12" cy="12" rx="3.5" ry="9"/></svg>',
  xr: '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-4.5l-2.1-2.6a1.8 1.8 0 0 0-2.8 0L8.5 17H4a2 2 0 0 1-2-2V8Z"/><circle cx="7.5" cy="11.5" r="1.5"/><circle cx="16.5" cy="11.5" r="1.5"/></svg>',
  download:
    '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
  chevronDown:
    '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  chevronUp:
    '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
};

function makeEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeIcon(key: string): HTMLElement {
  const span = makeEl('span', 'inline-flex items-center justify-center');
  span.innerHTML = ICONS[key] ?? '';
  return span;
}

export class ControlDock {
  private root: HTMLElement;
  private state: SimulatorState;
  private snapshots: SavedSnapshot[];
  private callbacks: ControlDockCallbacks;

  private activeTab: HudTabId = 'materials';
  private dockCollapsed = false;
  private voiceListening = false;
  private aiBusy = false;
  private pdfBusy = false;
  private aiMessage =
    'Fale ou digite um comando em português — ex: "Madeira nogueira", "Modo noturno", "Ver estante".';
  private toastMessage = '';
  private toastTimer: number | null = null;

  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isIosDevice = false;
  private isStandalone = false;
  private showIosInstallModal = false;

  // Dynamic elements
  private overlayContainer!: HTMLElement;
  private offlineBadge!: HTMLElement;
  private installBtn!: HTMLButtonElement;
  private gyroHeaderBtn!: HTMLButtonElement;
  private collapseBtn!: HTMLButtonElement;
  private toastBox!: HTMLElement;
  private dockContainer!: HTMLElement;
  private tabRow!: HTMLElement;
  private tabBody!: HTMLElement;
  private iosModal!: HTMLElement;

  constructor(
    root: HTMLElement,
    initialState: SimulatorState,
    initialSnapshots: SavedSnapshot[],
    callbacks: ControlDockCallbacks,
  ) {
    this.root = root;
    this.state = structuredClone(initialState);
    this.snapshots = initialSnapshots;
    this.callbacks = callbacks;

    const ua = window.navigator.userAgent;
    this.isIosDevice = /iPad|iPhone|iPod/.test(ua);
    this.isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);

    this.buildShell();
    this.setupGlobalEvents();
    this.syncDynamicUI();
    this.renderActiveTab();
  }

  private buildShell() {
    this.root.innerHTML = '';

    this.overlayContainer = makeEl(
      'div',
      'fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 select-none',
    );

    // 1. TOP COMPACT BAR
    const topBar = makeEl(
      'header',
      'flex items-center justify-between gap-2 w-full',
    );

    const brandPill = makeEl(
      'div',
      'pointer-events-auto flex items-center gap-2.5 bg-[#121318]/92 border border-white/10 rounded-xl px-3 py-2 shadow-lg max-w-[60vw]',
    );
    const monogram = makeEl(
      'div',
      'w-8 h-8 rounded-lg bg-[#e5b887]/15 border border-[#e5b887]/40 text-[#e5b887] font-display font-bold text-xs flex items-center justify-center shrink-0',
      'GL',
    );
    const brandTextWrap = makeEl('div', 'min-w-0 leading-tight');
    const brandTitle = makeEl(
      'h1',
      'font-display font-semibold text-xs sm:text-sm text-stone-100 truncate',
      `Gabinete ${PROJECT_METADATA.client}`,
    );
    const brandSub = makeEl(
      'p',
      'font-mono-num text-[10px] sm:text-[11px] text-stone-400 truncate',
      PROJECT_METADATA.dimensionsLabel,
    );
    brandTextWrap.append(brandTitle, brandSub);

    this.offlineBadge = makeEl(
      'span',
      'hidden ml-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-500/15 text-amber-300 border border-amber-400/30 shrink-0',
      'Offline',
    );

    brandPill.append(monogram, brandTextWrap, this.offlineBadge);

    const actionsGroup = makeEl(
      'div',
      'pointer-events-auto flex items-center gap-1.5 sm:gap-2',
    );

    this.installBtn = makeEl(
      'button',
      'hidden items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#121318]/92 hover:bg-[#1e2028] border border-white/10 text-stone-200 text-xs font-medium transition-colors',
    );
    this.installBtn.type = 'button';
    this.installBtn.append(makeIcon('download'));
    const installLbl = makeEl('span', 'hidden md:inline', 'Instalar App');
    this.installBtn.append(installLbl);
    this.installBtn.addEventListener('click', () => void this.handleInstallClick());

    this.gyroHeaderBtn = makeEl(
      'button',
      'inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl border text-xs font-medium transition-colors',
    );
    this.gyroHeaderBtn.type = 'button';
    this.gyroHeaderBtn.title = 'Alternar giroscópio 360°';
    this.gyroHeaderBtn.append(makeIcon('gyro'));
    this.gyroHeaderBtn.append(makeEl('span', 'hidden sm:inline', '360° Giro'));
    this.gyroHeaderBtn.addEventListener('click', () => this.callbacks.onToggleGyro());

    const xrBtn = makeEl(
      'button',
      'inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#121318]/92 hover:bg-[#1e2028] border border-white/10 text-stone-200 text-xs font-medium transition-colors',
    );
    xrBtn.type = 'button';
    xrBtn.title = 'Entrar em Realidade Estendida (WebXR / Simulador)';
    xrBtn.append(makeIcon('xr'), makeEl('span', 'hidden sm:inline', 'Modo XR'));
    xrBtn.addEventListener('click', () => this.callbacks.onEnterXR());

    this.collapseBtn = makeEl(
      'button',
      'inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#121318]/92 hover:bg-[#1e2028] border border-white/10 text-stone-200 text-xs font-medium transition-colors',
    );
    this.collapseBtn.type = 'button';
    this.collapseBtn.title = 'Ocultar ou exibir painel (tecla H)';
    this.collapseBtn.addEventListener('click', () => {
      this.dockCollapsed = !this.dockCollapsed;
      this.syncDynamicUI();
    });

    actionsGroup.append(this.installBtn, this.gyroHeaderBtn, xrBtn, this.collapseBtn);
    topBar.append(brandPill, actionsGroup);

    // 2. FLOATING TOAST (non-blocking)
    this.toastBox = makeEl(
      'div',
      'hidden self-center bg-[#14151b]/95 border border-[#e5b887]/40 text-stone-100 text-xs px-3.5 py-2 rounded-xl shadow-xl max-w-md text-center',
    );

    // 3. BOTTOM COLLAPSIBLE DOCK + DIRECTIONAL WALK D-PAD
    const bottomWrap = makeEl('div', 'w-full flex flex-col items-center gap-2 pb-safe');

    const dpadRow = makeEl('div', 'w-full max-w-[920px] flex justify-start px-1');
    const dpadShell = makeEl(
      'div',
      'pointer-events-auto inline-grid grid-cols-3 gap-1 bg-[#121318]/90 border border-white/10 rounded-2xl p-1.5 shadow-xl',
    );
    dpadShell.setAttribute('aria-label', 'Controle de movimentação na cena');

    const makeMoveBtn = (
      symbol: string,
      title: string,
      forward: number,
      strafe: number,
    ): HTMLButtonElement => {
      const btn = makeEl(
        'button',
        'w-11 h-11 rounded-xl bg-white/[0.06] hover:bg-[#e5b887]/25 active:bg-[#e5b887] active:text-[#141518] border border-white/10 text-stone-100 text-sm font-bold flex items-center justify-center transition-colors touch-none',
        symbol,
      );
      btn.type = 'button';
      btn.title = title;
      const startMove = (e: Event) => {
        e.preventDefault();
        this.callbacks.onVirtualMove(forward, strafe);
      };
      const stopMove = () => {
        this.callbacks.onVirtualMove(0, 0);
      };
      btn.addEventListener('pointerdown', startMove);
      btn.addEventListener('pointerup', stopMove);
      btn.addEventListener('pointerleave', stopMove);
      btn.addEventListener('pointercancel', stopMove);
      return btn;
    };

    const spacer = () => makeEl('div', 'w-11 h-11 flex items-center justify-center text-[9px] font-mono-num text-stone-500');
    const centerBadge = spacer();
    centerBadge.textContent = 'ANDAR';

    dpadShell.append(
      spacer(),
      makeMoveBtn('▲', 'Mover para frente (W)', 1, 0),
      spacer(),
      makeMoveBtn('◀', 'Mover para esquerda (A)', 0, -1),
      centerBadge,
      makeMoveBtn('▶', 'Mover para direita (D)', 0, 1),
      spacer(),
      makeMoveBtn('▼', 'Mover para trás (S)', -1, 0),
      spacer(),
    );
    dpadRow.append(dpadShell);

    this.dockContainer = makeEl(
      'section',
      'pointer-events-auto w-full max-w-[920px] bg-[#121318]/94 border border-white/10 rounded-2xl shadow-2xl overflow-hidden transition-all duration-200',
    );

    this.tabRow = makeEl(
      'nav',
      'flex items-center gap-1 px-2 pt-2 pb-1.5 border-b border-white/10 overflow-x-auto no-scrollbar',
    );

    this.tabBody = makeEl(
      'div',
      'p-3 sm:p-3.5 max-h-[34vh] sm:max-h-[30vh] overflow-y-auto arch-scroll',
    );

    this.dockContainer.append(this.tabRow, this.tabBody);
    bottomWrap.append(dpadRow, this.dockContainer);

    // 4. iOS INSTALL GUIDE MODAL
    this.iosModal = makeEl(
      'div',
      'hidden fixed inset-0 z-50 pointer-events-auto bg-black/70 items-center justify-center p-4',
    );
    const iosCard = makeEl(
      'div',
      'bg-[#181a20] border border-white/15 rounded-2xl p-5 max-w-sm w-full space-y-3 shadow-2xl',
    );
    const iosTitle = makeEl('h2', 'font-display font-semibold text-base text-stone-100', 'Instalar no iPhone / iPad');
    const iosDesc = makeEl(
      'p',
      'text-xs text-stone-300 leading-relaxed',
      'Para acesso offline completo no Safari: toque no ícone Compartilhar na barra inferior e escolha "Adicionar à Tela de Início".',
    );
    const iosClose = makeEl(
      'button',
      'w-full min-h-[44px] rounded-xl bg-[#e5b887] text-[#141518] font-semibold text-xs',
      'Entendi',
    );
    iosClose.type = 'button';
    iosClose.addEventListener('click', () => {
      this.showIosInstallModal = false;
      this.syncDynamicUI();
    });
    iosCard.append(iosTitle, iosDesc, iosClose);
    this.iosModal.append(iosCard);

    this.overlayContainer.append(topBar, this.toastBox, bottomWrap);
    this.root.append(this.overlayContainer, this.iosModal);

    this.renderTabsHeader();
  }

  private setupGlobalEvents() {
    window.addEventListener('online', () => this.syncDynamicUI());
    window.addEventListener('offline', () => this.syncDynamicUI());

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.syncDynamicUI();
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.showToast('Aplicativo instalado para acesso offline.');
      this.syncDynamicUI();
    });

    window.addEventListener('keydown', (e) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        this.dockCollapsed = !this.dockCollapsed;
        this.syncDynamicUI();
      }
    });
  }

  private async handleInstallClick() {
    if (this.deferredPrompt) {
      await this.deferredPrompt.prompt();
      const choice = await this.deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        this.deferredPrompt = null;
        this.syncDynamicUI();
      }
      return;
    }
    if (this.isIosDevice && !this.isStandalone) {
      this.showIosInstallModal = true;
      this.syncDynamicUI();
    }
  }

  updateState(newState: SimulatorState) {
    this.state = structuredClone(newState);
    this.syncDynamicUI();
    this.renderActiveTab();
  }

  updateSnapshots(snapshots: SavedSnapshot[]) {
    this.snapshots = snapshots;
    if (this.activeTab === 'export') {
      this.renderActiveTab();
    }
  }

  setVoiceListening(listening: boolean) {
    this.voiceListening = listening;
    if (this.activeTab === 'voice') {
      this.renderActiveTab();
    }
  }

  setAiBusy(busy: boolean) {
    this.aiBusy = busy;
    if (this.activeTab === 'voice') {
      this.renderActiveTab();
    }
  }

  setAiMessage(message: string) {
    this.aiMessage = message;
    if (this.activeTab === 'voice') {
      this.renderActiveTab();
    } else {
      this.showToast(message);
    }
  }

  showToast(message: string) {
    this.toastMessage = message;
    this.toastBox.textContent = message;
    this.toastBox.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = '';
      this.toastBox.classList.add('hidden');
    }, 3600);
  }

  private syncDynamicUI() {
    const isOffline = !navigator.onLine;
    this.offlineBadge.classList.toggle('hidden', !isOffline);

    const canShowInstall =
      !this.isStandalone && (Boolean(this.deferredPrompt) || this.isIosDevice);
    this.installBtn.classList.toggle('hidden', !canShowInstall);
    this.installBtn.classList.toggle('inline-flex', canShowInstall);

    if (this.state.gyroEnabled) {
      this.gyroHeaderBtn.className =
        'inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#e5b887] text-[#141518] border border-[#e5b887] text-xs font-semibold transition-colors';
    } else {
      this.gyroHeaderBtn.className =
        'inline-flex items-center gap-1.5 min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#121318]/92 hover:bg-[#1e2028] border border-white/10 text-stone-200 text-xs font-medium transition-colors';
    }

    this.collapseBtn.innerHTML = '';
    this.collapseBtn.append(
      makeIcon(this.dockCollapsed ? 'chevronUp' : 'chevronDown'),
      makeEl('span', 'hidden sm:inline', this.dockCollapsed ? 'Controles' : 'Ocultar'),
    );

    this.dockContainer.classList.toggle('hidden', this.dockCollapsed);
    this.iosModal.classList.toggle('hidden', !this.showIosInstallModal);
    this.iosModal.classList.toggle('flex', this.showIosInstallModal);
  }

  private renderTabsHeader() {
    this.tabRow.innerHTML = '';
    const tabs: Array<{ id: HudTabId; label: string; icon: string }> = [
      { id: 'materials', label: 'Texturas', icon: 'palette' },
      { id: 'lighting', label: 'Iluminação', icon: 'sun' },
      { id: 'furniture', label: 'Mobiliário', icon: 'sofa' },
      { id: 'camera', label: 'Câmera 360°', icon: 'compass' },
      { id: 'voice', label: 'Voz & IA', icon: 'mic' },
      { id: 'export', label: 'PDF & Offline', icon: 'file' },
    ];

    for (const tab of tabs) {
      const isActive = this.activeTab === tab.id;
      const btn = makeEl(
        'button',
        isActive
          ? 'inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#e5b887]/18 text-[#e5b887] border border-[#e5b887]/40 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors'
          : 'inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-stone-400 hover:text-stone-200 hover:bg-white/5 border border-transparent text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
      );
      btn.type = 'button';
      btn.append(makeIcon(tab.icon), makeEl('span', undefined, tab.label));
      btn.addEventListener('click', () => {
        this.activeTab = tab.id;
        this.renderTabsHeader();
        this.renderActiveTab();
      });
      this.tabRow.append(btn);
    }
  }

  private renderActiveTab() {
    this.tabBody.innerHTML = '';
    switch (this.activeTab) {
      case 'materials':
        this.renderMaterialsTab();
        break;
      case 'lighting':
        this.renderLightingTab();
        break;
      case 'furniture':
        this.renderFurnitureTab();
        break;
      case 'camera':
        this.renderCameraTab();
        break;
      case 'voice':
        this.renderVoiceTab();
        break;
      case 'export':
        this.renderExportTab();
        break;
    }
  }

  private renderMaterialsTab() {
    const wrap = makeEl('div', 'space-y-3.5');

    wrap.append(
      this.buildSwatchSection(
        'Marcenaria Principal (Bancada, Estante & Aparador)',
        WOOD_FINISHES,
        this.state.materials.wood,
        (id) => this.callbacks.onMaterialChange({ wood: id }),
      ),
      this.buildSwatchSection(
        'Revestimento de Piso',
        FLOOR_FINISHES,
        this.state.materials.floor,
        (id) => this.callbacks.onMaterialChange({ floor: id }),
      ),
      this.buildSwatchSection(
        'Laca Painel TV, Gavetas & Portas Aparador',
        ACCENT_FINISHES,
        this.state.materials.accent,
        (id) => this.callbacks.onMaterialChange({ accent: id }),
      ),
    );

    const splitGrid = makeEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3.5');
    splitGrid.append(
      this.buildSwatchSection(
        'Pintura das Paredes',
        WALL_FINISHES,
        this.state.materials.wall,
        (id) => this.callbacks.onMaterialChange({ wall: id }),
      ),
      this.buildSwatchSection(
        'Serralheria Prateleira & Puxadores',
        METAL_FINISHES,
        this.state.materials.metal,
        (id) => this.callbacks.onMaterialChange({ metal: id }),
      ),
    );
    wrap.append(splitGrid);

    this.tabBody.append(wrap);
  }

  private buildSwatchSection<T extends string>(
    title: string,
    options: FinishOption<T>[],
    selectedId: T,
    onSelect: (id: T) => void,
  ): HTMLElement {
    const section = makeEl('div', 'space-y-1.5');
    const header = makeEl(
      'div',
      'text-[11px] font-medium uppercase tracking-wider text-stone-400',
      title,
    );
    const list = makeEl('div', 'flex flex-wrap gap-1.5');

    for (const opt of options) {
      const active = opt.id === selectedId;
      const btn = makeEl(
        'button',
        active
          ? 'inline-flex items-center gap-2 min-h-[42px] px-2.5 py-1.5 rounded-xl bg-[#e5b887]/15 border border-[#e5b887] text-stone-100 text-xs font-medium transition-colors'
          : 'inline-flex items-center gap-2 min-h-[42px] px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-stone-300 text-xs transition-colors',
      );
      btn.type = 'button';

      const swatch = makeEl(
        'span',
        'w-5 h-5 rounded-full border border-white/25 shrink-0',
      );
      swatch.style.background = opt.secondarySwatch
        ? `linear-gradient(135deg, ${opt.swatch} 55%, ${opt.secondarySwatch} 100%)`
        : opt.swatch;

      const label = makeEl('span', 'whitespace-nowrap', opt.label);
      btn.append(swatch, label);
      btn.addEventListener('click', () => onSelect(opt.id));
      list.append(btn);
    }

    section.append(header, list);
    return section;
  }

  private renderLightingTab() {
    const wrap = makeEl('div', 'space-y-3.5');

    const presetRow = makeEl('div', 'grid grid-cols-2 sm:grid-cols-4 gap-2');
    for (const preset of LIGHTING_PRESETS) {
      const active = this.state.lighting.preset === preset.id;
      const btn = makeEl(
        'button',
        active
          ? 'min-h-[44px] px-3 rounded-xl bg-[#e5b887] text-[#141518] text-xs font-semibold transition-colors'
          : 'min-h-[44px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-stone-200 text-xs font-medium transition-colors',
        preset.label,
      );
      btn.type = 'button';
      btn.addEventListener('click', () => this.callbacks.onLightingPreset(preset.id));
      presetRow.append(btn);
    }

    const slidersGrid = makeEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-3');
    slidersGrid.append(
      this.buildSliderControl(
        'Luz Natural (Janela Oeste)',
        `${Math.round(this.state.lighting.daylightIntensity * 50)}%`,
        0,
        2.5,
        0.05,
        this.state.lighting.daylightIntensity,
        (val) => this.callbacks.onLightingChange({ daylightIntensity: val }),
      ),
      this.buildSliderControl(
        'Spots & Teto Interno',
        `${Math.round(this.state.lighting.interiorIntensity * 50)}%`,
        0,
        2.5,
        0.05,
        this.state.lighting.interiorIntensity,
        (val) => this.callbacks.onLightingChange({ interiorIntensity: val }),
      ),
      this.buildSliderControl(
        'Temperatura da Luz',
        `${Math.round(5500 - this.state.lighting.warmth * 2800)}K`,
        0,
        1,
        0.02,
        this.state.lighting.warmth,
        (val) => this.callbacks.onLightingChange({ warmth: val }),
      ),
      this.buildSliderControl(
        'Exposição Fotográfica',
        `${this.state.lighting.exposure.toFixed(2)} EV`,
        0.7,
        1.5,
        0.02,
        this.state.lighting.exposure,
        (val) => this.callbacks.onLightingChange({ exposure: val }),
      ),
    );

    const togglesRow = makeEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
    togglesRow.append(
      this.buildToggleButton(
        'Fitas LED (Painel TV & Estante)',
        this.state.lighting.ledStrips,
        (next) => this.callbacks.onLightingChange({ ledStrips: next }),
      ),
      this.buildToggleButton(
        'Tela Smart TV 55" Ligada',
        this.state.lighting.tvActive,
        (next) => this.callbacks.onLightingChange({ tvActive: next }),
      ),
    );

    wrap.append(presetRow, slidersGrid, togglesRow);
    this.tabBody.append(wrap);
  }

  private buildSliderControl(
    label: string,
    valueText: string,
    min: number,
    max: number,
    step: number,
    value: number,
    onInput: (val: number) => void,
  ): HTMLElement {
    const box = makeEl(
      'div',
      'bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 space-y-1.5',
    );
    const top = makeEl('div', 'flex items-center justify-between text-xs');
    const lbl = makeEl('span', 'text-stone-300', label);
    const valNode = makeEl('span', 'font-mono-num text-[#e5b887] font-medium', valueText);
    top.append(lbl, valNode);

    const input = makeEl('input', 'arch-slider w-full cursor-pointer');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    input.addEventListener('input', () => {
      const num = parseFloat(input.value);
      onInput(num);
    });

    box.append(top, input);
    return box;
  }

  private buildToggleButton(
    label: string,
    checked: boolean,
    onChange: (next: boolean) => void,
  ): HTMLElement {
    const btn = makeEl(
      'button',
      checked
        ? 'flex items-center justify-between min-h-[44px] px-3 rounded-xl bg-[#e5b887]/14 border border-[#e5b887]/50 text-stone-100 text-xs font-medium transition-colors'
        : 'flex items-center justify-between min-h-[44px] px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-stone-300 text-xs transition-colors',
    );
    btn.type = 'button';
    const text = makeEl('span', 'text-left pr-2', label);
    const pill = makeEl(
      'span',
      checked
        ? 'px-2 py-0.5 rounded-md bg-[#e5b887] text-[#141518] text-[10px] font-bold uppercase'
        : 'px-2 py-0.5 rounded-md bg-white/10 text-stone-400 text-[10px] font-semibold uppercase',
      checked ? 'Ativo' : 'Oculto',
    );
    btn.append(text, pill);
    btn.addEventListener('click', () => onChange(!checked));
    return btn;
  }

  private buildFurnitureSwapSection<T extends string>(
    title: string,
    options: FurnitureStyleOption<T>[],
    selectedId: T,
    onSelect: (id: T) => void,
  ): HTMLElement {
    const section = makeEl('div', 'space-y-1.5');
    section.append(
      makeEl(
        'div',
        'text-[11px] font-medium uppercase tracking-wider text-stone-400',
        title,
      ),
    );
    const grid = makeEl('div', 'grid grid-cols-2 sm:grid-cols-4 gap-2');
    for (const opt of options) {
      const active = opt.id === selectedId;
      const btn = makeEl(
        'button',
        active
          ? 'flex flex-col items-start justify-center min-h-[48px] px-3 py-2 rounded-xl bg-[#e5b887]/18 border border-[#e5b887] text-left transition-colors'
          : 'flex flex-col items-start justify-center min-h-[48px] px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors',
      );
      btn.type = 'button';
      btn.append(
        makeEl(
          'span',
          active ? 'text-xs font-semibold text-[#e5b887]' : 'text-xs font-medium text-stone-200',
          opt.label,
        ),
        makeEl('span', 'text-[10px] text-stone-400 leading-tight', opt.subtitle),
      );
      btn.addEventListener('click', () => onSelect(opt.id));
      grid.append(btn);
    }
    section.append(grid);
    return section;
  }

  private renderFurnitureTab() {
    const wrap = makeEl('div', 'space-y-3.5');

    wrap.append(
      this.buildFurnitureSwapSection(
        'Trocar Cadeira Executiva',
        CHAIR_STYLES,
        this.state.furniture.chairStyle,
        (chairStyle) =>
          this.callbacks.onFurnitureChange({
            chairStyle,
            showChair: chairStyle !== 'oculta',
          }),
      ),
      this.buildFurnitureSwapSection(
        'Trocar Setup de Trabalho na Bancada',
        WORKSTATION_STYLES,
        this.state.furniture.workstationStyle,
        (workstationStyle) =>
          this.callbacks.onFurnitureChange({
            workstationStyle,
            showWorkstation: workstationStyle !== 'vazia',
          }),
      ),
      this.buildFurnitureSwapSection(
        'Trocar Decoração & Esculturas (Estante / Aparador)',
        DECOR_STYLES,
        this.state.furniture.decorStyle,
        (decorStyle) =>
          this.callbacks.onFurnitureChange({
            decorStyle,
            showStagingDecor: decorStyle !== 'vazio',
          }),
      ),
    );

    const grid = makeEl('div', 'grid grid-cols-1 sm:grid-cols-3 gap-2');
    grid.append(
      this.buildToggleButton(
        'Cotas Técnicas (mm)',
        this.state.furniture.showDimensions,
        (v) => this.callbacks.onFurnitureChange({ showDimensions: v }),
      ),
      this.buildToggleButton(
        'Abrir Portas Aparador',
        this.state.furniture.openCredenzaDoors,
        (v) => this.callbacks.onFurnitureChange({ openCredenzaDoors: v }),
      ),
      this.buildToggleButton(
        'Abrir Porta Entrada',
        this.state.furniture.openEntryDoor,
        (v) => this.callbacks.onFurnitureChange({ openEntryDoor: v }),
      ),
    );

    const scheduleHeader = makeEl(
      'div',
      'text-[11px] font-medium uppercase tracking-wider text-stone-400 pt-1',
      'Memorial de Marcenaria (Cotas da Planta)',
    );
    const scheduleGrid = makeEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
    for (const item of FURNITURE_SCHEDULE) {
      const card = makeEl(
        'div',
        'bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2 space-y-0.5',
      );
      card.append(
        makeEl('div', 'text-xs font-semibold text-stone-200', item.item),
        makeEl('div', 'font-mono-num text-[11px] text-[#e5b887]', item.dimensions),
        makeEl('div', 'text-[11px] text-stone-400', item.notes),
      );
      scheduleGrid.append(card);
    }

    wrap.append(grid, scheduleHeader, scheduleGrid);
    this.tabBody.append(wrap);
  }

  private renderCameraTab() {
    const wrap = makeEl('div', 'space-y-3');

    const grid = makeEl('div', 'grid grid-cols-2 sm:grid-cols-3 gap-2');
    for (const cam of CAMERA_PRESETS) {
      const active = this.state.cameraPreset === cam.id;
      const btn = makeEl(
        'button',
        active
          ? 'min-h-[44px] px-3 py-2 rounded-xl bg-[#e5b887] text-[#141518] text-xs font-semibold text-left transition-colors'
          : 'min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-stone-200 text-xs font-medium text-left transition-colors',
        cam.label,
      );
      btn.type = 'button';
      btn.addEventListener('click', () => this.callbacks.onCameraPreset(cam.id));
      grid.append(btn);
    }

    const gyroBox = makeEl(
      'div',
      'flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white/[0.03] border border-white/10 rounded-xl p-3',
    );
    const gyroInfo = makeEl('div', 'space-y-0.5');
    gyroInfo.append(
      makeEl('div', 'text-xs font-semibold text-stone-200', 'Navegação 360° & Giroscópio'),
      makeEl(
        'div',
        'text-[11px] text-stone-400',
        'Arraste ou toque para girar 360°, pinça para zoom, WASD/setas para caminhar, ou ative o giroscópio em celulares/tablets.',
      ),
    );
    const gyroBtn = makeEl(
      'button',
      this.state.gyroEnabled
        ? 'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#e5b887] text-[#141518] text-xs font-semibold shrink-0'
        : 'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-stone-100 text-xs font-medium shrink-0',
    );
    gyroBtn.type = 'button';
    gyroBtn.append(
      makeIcon('gyro'),
      makeEl('span', undefined, this.state.gyroEnabled ? 'Desativar Giroscópio' : 'Ativar Giroscópio 360°'),
    );
    gyroBtn.addEventListener('click', () => this.callbacks.onToggleGyro());
    gyroBox.append(gyroInfo, gyroBtn);

    wrap.append(grid, gyroBox);
    this.tabBody.append(wrap);
  }

  private renderVoiceTab() {
    const wrap = makeEl('div', 'space-y-3');

    const form = makeEl('form', 'flex flex-col sm:flex-row gap-2');
    const micBtn = makeEl(
      'button',
      this.voiceListening
        ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-rose-500 text-white text-xs font-semibold shrink-0'
        : 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#e5b887] hover:bg-[#ecc599] text-[#141518] text-xs font-semibold shrink-0',
    );
    micBtn.type = 'button';
    micBtn.append(
      makeIcon('mic'),
      makeEl('span', undefined, this.voiceListening ? 'Ouvindo (Parar)' : 'Falar Comando'),
    );
    micBtn.addEventListener('click', () => this.callbacks.onVoiceToggle());

    const inputWrap = makeEl('div', 'flex flex-1 gap-2');
    const input = makeEl(
      'input',
      'flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/15 text-stone-100 placeholder:text-stone-400 text-xs focus:outline-none focus:border-[#e5b887]',
    );
    input.type = 'text';
    input.placeholder = 'Ex: Mudar madeira para nogueira e colocar modo noturno...';

    const sendBtn = makeEl(
      'button',
      'min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-stone-100 text-xs font-semibold shrink-0 disabled:opacity-50',
      this.aiBusy ? 'Aplicando...' : 'Enviar',
    );
    sendBtn.type = 'submit';
    sendBtn.disabled = this.aiBusy;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val || this.aiBusy) return;
      input.value = '';
      this.callbacks.onSubmitCommand(val);
    });

    inputWrap.append(input, sendBtn);
    form.append(micBtn, inputWrap);

    const chipsRow = makeEl('div', 'flex flex-wrap gap-1.5');
    const suggestions = [
      'Madeira Nogueira Canaletto',
      'Modo Noturno com LEDs',
      'Piso Cimento Queimado',
      'Olhar para a Estante',
      'Abrir todas as portas',
      'Mostrar medidas em mm',
    ];
    for (const s of suggestions) {
      const chip = makeEl(
        'button',
        'min-h-[36px] px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-stone-300 text-[11px] transition-colors',
        s,
      );
      chip.type = 'button';
      chip.addEventListener('click', () => this.callbacks.onSubmitCommand(s));
      chipsRow.append(chip);
    }

    const replyBox = makeEl(
      'div',
      'bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-stone-200 leading-relaxed',
      this.aiMessage,
    );

    wrap.append(form, chipsRow, replyBox);
    this.tabBody.append(wrap);
  }

  private renderExportTab() {
    const wrap = makeEl('div', 'space-y-3.5');

    // High-res PDF Card
    const pdfCard = makeEl(
      'div',
      'flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/[0.04] border border-white/10 rounded-xl p-3',
    );
    const pdfInfo = makeEl('div', 'space-y-0.5');
    pdfInfo.append(
      makeEl(
        'div',
        'text-xs font-semibold text-stone-100',
        'Relatório Arquitetônico em PDF (Alta Resolução)',
      ),
      makeEl(
        'div',
        'text-[11px] text-stone-400',
        'Gera documento A4 com 4 vistas WebGL renderizadas, paleta de texturas, cenário de luz e memorial em milímetros.',
      ),
    );
    const pdfBtn = makeEl(
      'button',
      'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#e5b887] hover:bg-[#ecc599] text-[#141518] text-xs font-semibold shrink-0 disabled:opacity-60',
    );
    pdfBtn.type = 'button';
    pdfBtn.disabled = this.pdfBusy;
    pdfBtn.append(
      makeIcon('file'),
      makeEl('span', undefined, this.pdfBusy ? 'Renderizando 4 Vistas...' : 'Exportar Relatório PDF'),
    );
    pdfBtn.addEventListener('click', async () => {
      if (this.pdfBusy) return;
      this.pdfBusy = true;
      this.renderActiveTab();
      try {
        await this.callbacks.onExportPdf();
        this.showToast('Relatório PDF exportado com sucesso.');
      } catch (err) {
        this.showToast(err instanceof Error ? err.message : 'Erro ao exportar PDF.');
      } finally {
        this.pdfBusy = false;
        this.renderActiveTab();
      }
    });
    pdfCard.append(pdfInfo, pdfBtn);

    // Offline Snapshots
    const saveForm = makeEl('form', 'flex flex-col sm:flex-row gap-2');
    const nameInput = makeEl(
      'input',
      'flex-1 min-h-[44px] px-3 rounded-xl bg-white/[0.06] border border-white/15 text-stone-100 placeholder:text-stone-400 text-xs focus:outline-none focus:border-[#e5b887]',
    );
    nameInput.type = 'text';
    nameInput.placeholder = 'Nome da proposta offline (ex: Proposta Nogueira)...';

    const saveBtn = makeEl(
      'button',
      'min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-stone-100 text-xs font-semibold shrink-0',
      'Salvar Cenário Local',
    );
    saveBtn.type = 'submit';

    const resetBtn = makeEl(
      'button',
      'min-h-[44px] px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-stone-300 text-xs font-medium shrink-0',
      'Restaurar Original',
    );
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => this.callbacks.onResetDefaults());

    saveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.callbacks.onSaveSnapshot(nameInput.value);
      nameInput.value = '';
    });
    saveForm.append(nameInput, saveBtn, resetBtn);

    wrap.append(pdfCard, saveForm);

    if (this.snapshots.length > 0) {
      const snapList = makeEl('div', 'grid grid-cols-1 sm:grid-cols-2 gap-2');
      for (const snap of this.snapshots) {
        const row = makeEl(
          'div',
          'flex items-center justify-between gap-2 bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2',
        );
        const loadBtn = makeEl('button', 'text-left flex-1 min-w-0', undefined);
        loadBtn.type = 'button';
        loadBtn.append(
          makeEl('div', 'text-xs font-semibold text-stone-200 truncate', snap.name),
          makeEl('div', 'text-[10px] text-stone-400', `Salvo offline · ${snap.savedAt}`),
        );
        loadBtn.addEventListener('click', () => this.callbacks.onLoadSnapshot(snap));

        const delBtn = makeEl(
          'button',
          'p-2 rounded-lg text-stone-400 hover:text-rose-400 hover:bg-white/5 shrink-0',
        );
        delBtn.type = 'button';
        delBtn.title = 'Remover';
        delBtn.append(makeIcon('trash'));
        delBtn.addEventListener('click', () => this.callbacks.onDeleteSnapshot(snap.id));

        row.append(loadBtn, delBtn);
        snapList.append(row);
      }
      wrap.append(snapList);
    }

    this.tabBody.append(wrap);
  }
}
