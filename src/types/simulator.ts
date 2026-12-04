export type WoodFinishId =
  | 'freijo_natural'
  | 'carvalho_europeu'
  | 'nogueira_canaletto'
  | 'louro_mel'
  | 'ebano_escuro';

export type FloorFinishId =
  | 'calacatta_gold'
  | 'carrara_cinza'
  | 'cimento_acetinado'
  | 'parquet_carvalho';

export type AccentFinishId =
  | 'preto_fosco'
  | 'grafite_metalico'
  | 'verde_salvia'
  | 'azul_petroleo';

export type WallFinishId =
  | 'branco_gelo'
  | 'cinza_cimento'
  | 'off_white_quente'
  | 'grafite_arq';

export type MetalFinishId =
  | 'bronze_escovado'
  | 'preto_industrial'
  | 'latao_dourado'
  | 'inox_escovado';

export type LightingPresetId =
  | 'dia_natural'
  | 'fim_de_tarde'
  | 'noturno'
  | 'estudio_neutro';

export type CameraPresetId =
  | 'overview'
  | 'desk_tv'
  | 'bookcase'
  | 'credenza'
  | 'top_plan'
  | 'walk_360';

export type NavigationMode = 'orbit' | 'walk_360';

export interface MaterialConfig {
  wood: WoodFinishId;
  floor: FloorFinishId;
  accent: AccentFinishId;
  wall: WallFinishId;
  metal: MetalFinishId;
}

export interface LightingConfig {
  preset: LightingPresetId;
  daylightIntensity: number;
  interiorIntensity: number;
  warmth: number; // 0 = cool daylight, 1 = warm 2700K
  ledStrips: boolean;
  tvActive: boolean;
  exposure: number;
}

export type ChairStyleId =
  | 'ergonomica_preta'
  | 'poltrona_caramelo'
  | 'mesh_branca'
  | 'oculta';

export type WorkstationStyleId =
  | 'dual_setup'
  | 'ultrabook_clean'
  | 'imac_studio'
  | 'vazia';

export type DecorStyleId =
  | 'biblioteca_completa'
  | 'minimalista_arte'
  | 'biofilico'
  | 'vazio';

export interface FurnitureConfig {
  chairStyle: ChairStyleId;
  workstationStyle: WorkstationStyleId;
  decorStyle: DecorStyleId;
  showChair: boolean;
  showWorkstation: boolean;
  showStagingDecor: boolean;
  showDimensions: boolean;
  openCredenzaDoors: boolean;
  openEntryDoor: boolean;
}

export interface SimulatorState {
  materials: MaterialConfig;
  lighting: LightingConfig;
  furniture: FurnitureConfig;
  cameraPreset: CameraPresetId;
  navigationMode: NavigationMode;
  gyroEnabled: boolean;
}

export interface FinishOption<T extends string> {
  id: T;
  label: string;
  swatch: string;
  secondarySwatch?: string;
  specCode: string;
  roughness: number;
  metalness: number;
}

export interface LightingPresetSpec {
  id: LightingPresetId;
  label: string;
  daylightIntensity: number;
  interiorIntensity: number;
  warmth: number;
  ledStrips: boolean;
  tvActive: boolean;
  exposure: number;
  skyColor: string;
}

export interface CameraPresetSpec {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  mode: NavigationMode;
}

export interface AICommandAction {
  name: string;
  args: Record<string, unknown>;
}

export interface AICommandResponse {
  reply: string;
  actions: AICommandAction[];
}
