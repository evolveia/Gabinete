import type {
  AccentFinishId,
  CameraPresetSpec,
  ChairStyleId,
  DecorStyleId,
  FinishOption,
  FloorFinishId,
  LightingPresetSpec,
  MetalFinishId,
  SimulatorState,
  WallFinishId,
  WoodFinishId,
  WorkstationStyleId,
} from '../types/simulator';

export const PROJECT_METADATA = {
  client: 'Luciano',
  room: 'Gabinete Executivo',
  dimensionsLabel: '3,50 m × 3,60 m · Pé-direito 2,70 m',
  areaSqm: '12,1 m²',
};

export const WOOD_FINISHES: FinishOption<WoodFinishId>[] = [
  {
    id: 'freijo_natural',
    label: 'Freijó Natural',
    swatch: '#bfa388',
    secondarySwatch: '#9e8268',
    specCode: 'MDF Freijó Puro 18/30mm',
    roughness: 0.62,
    metalness: 0.04,
  },
  {
    id: 'carvalho_europeu',
    label: 'Carvalho Europeu',
    swatch: '#d5be9e',
    secondarySwatch: '#b59c79',
    specCode: 'MDF Carvalho Hanover',
    roughness: 0.58,
    metalness: 0.03,
  },
  {
    id: 'nogueira_canaletto',
    label: 'Nogueira Canaletto',
    swatch: '#6b4a35',
    secondarySwatch: '#493020',
    specCode: 'MDF Nogueira Caiena',
    roughness: 0.52,
    metalness: 0.05,
  },
  {
    id: 'louro_mel',
    label: 'Louro Mel',
    swatch: '#b87d48',
    secondarySwatch: '#8c5a2d',
    specCode: 'Lâmina Natural Louro',
    roughness: 0.55,
    metalness: 0.04,
  },
  {
    id: 'ebano_escuro',
    label: 'Ébano Escuro',
    swatch: '#3a322d',
    secondarySwatch: '#211c19',
    specCode: 'MDF Ébano Grigio',
    roughness: 0.48,
    metalness: 0.06,
  },
];

export const FLOOR_FINISHES: FinishOption<FloorFinishId>[] = [
  {
    id: 'calacatta_gold',
    label: 'Calacatta Gold',
    swatch: '#f3eee7',
    secondarySwatch: '#c4ab8c',
    specCode: 'Porcelanato Polido 70×70cm',
    roughness: 0.16,
    metalness: 0.04,
  },
  {
    id: 'carrara_cinza',
    label: 'Carrara Cinza',
    swatch: '#e8eaed',
    secondarySwatch: '#9aa2ad',
    specCode: 'Porcelanato Acetinado 70×70cm',
    roughness: 0.24,
    metalness: 0.03,
  },
  {
    id: 'cimento_acetinado',
    label: 'Cimento Queimado',
    swatch: '#b7b5af',
    secondarySwatch: '#8b8982',
    specCode: 'Porcelanato Concreto Urbano',
    roughness: 0.48,
    metalness: 0.04,
  },
  {
    id: 'parquet_carvalho',
    label: 'Parquet Carvalho',
    swatch: '#b9936c',
    secondarySwatch: '#876342',
    specCode: 'Assoalho Vinílico Espinha',
    roughness: 0.45,
    metalness: 0.02,
  },
];

export const ACCENT_FINISHES: FinishOption<AccentFinishId>[] = [
  {
    id: 'preto_fosco',
    label: 'Preto Fosco',
    swatch: '#1c1d20',
    specCode: 'Laca Preto Seda Fosco',
    roughness: 0.44,
    metalness: 0.12,
  },
  {
    id: 'grafite_metalico',
    label: 'Grafite Urbano',
    swatch: '#3e4248',
    specCode: 'MDF Grafite Trama',
    roughness: 0.46,
    metalness: 0.18,
  },
  {
    id: 'verde_salvia',
    label: 'Verde Sálvia',
    swatch: '#53685a',
    specCode: 'Laca Sálvia Acetinada',
    roughness: 0.42,
    metalness: 0.05,
  },
  {
    id: 'azul_petroleo',
    label: 'Azul Petróleo',
    swatch: '#27404e',
    specCode: 'Laca Petróleo Fosco',
    roughness: 0.42,
    metalness: 0.08,
  },
];

export const WALL_FINISHES: FinishOption<WallFinishId>[] = [
  {
    id: 'branco_gelo',
    label: 'Branco Gelo',
    swatch: '#f2f1ed',
    specCode: 'Tinta Acrílica Fosca Neve',
    roughness: 0.88,
    metalness: 0.0,
  },
  {
    id: 'off_white_quente',
    label: 'Off-White Areia',
    swatch: '#e8e0d5',
    specCode: 'Tinta Crômio Suave',
    roughness: 0.86,
    metalness: 0.0,
  },
  {
    id: 'cinza_cimento',
    label: 'Cinza Cimento',
    swatch: '#cfd2d4',
    specCode: 'Textura Cimento Fino',
    roughness: 0.82,
    metalness: 0.02,
  },
  {
    id: 'grafite_arq',
    label: 'Grafite Escuro',
    swatch: '#4a4e54',
    specCode: 'Tinta Arquitetônica Chumbo',
    roughness: 0.84,
    metalness: 0.04,
  },
];

export const METAL_FINISHES: FinishOption<MetalFinishId>[] = [
  {
    id: 'bronze_escovado',
    label: 'Bronze Escovado',
    swatch: '#6b4735',
    specCode: 'Tubo 20×20mm Pintura Corten',
    roughness: 0.32,
    metalness: 0.82,
  },
  {
    id: 'preto_industrial',
    label: 'Aço Preto',
    swatch: '#1f2024',
    specCode: 'Tubo 20×20mm Epóxi Fosco',
    roughness: 0.36,
    metalness: 0.78,
  },
  {
    id: 'latao_dourado',
    label: 'Latão Dourado',
    swatch: '#c7a461',
    specCode: 'Metalon Latão Escovado',
    roughness: 0.24,
    metalness: 0.9,
  },
  {
    id: 'inox_escovado',
    label: 'Inox Escovado',
    swatch: '#c2c6cc',
    specCode: 'Aço Inox 304 Acetinado',
    roughness: 0.26,
    metalness: 0.92,
  },
];

export const LIGHTING_PRESETS: LightingPresetSpec[] = [
  {
    id: 'dia_natural',
    label: 'Dia Natural',
    daylightIntensity: 1.85,
    interiorIntensity: 0.95,
    warmth: 0.28,
    ledStrips: true,
    tvActive: true,
    exposure: 1.12,
    skyColor: '#dce8f5',
  },
  {
    id: 'fim_de_tarde',
    label: 'Fim de Tarde',
    daylightIntensity: 1.45,
    interiorIntensity: 1.15,
    warmth: 0.72,
    ledStrips: true,
    tvActive: true,
    exposure: 1.06,
    skyColor: '#f3d1ad',
  },
  {
    id: 'noturno',
    label: 'Noturno LED',
    daylightIntensity: 0.14,
    interiorIntensity: 1.55,
    warmth: 0.88,
    ledStrips: true,
    tvActive: true,
    exposure: 1.02,
    skyColor: '#141a29',
  },
  {
    id: 'estudio_neutro',
    label: 'Estúdio 4000K',
    daylightIntensity: 1.35,
    interiorIntensity: 1.65,
    warmth: 0.12,
    ledStrips: true,
    tvActive: true,
    exposure: 1.18,
    skyColor: '#edf1f7',
  },
];

// Room coordinate system (centered on floor at y=0):
// X: -1.75 (West wall with window) to +1.75 (East bookcase wall), doorway recess at +1.40..+1.75 north
// Z: -1.80 (North wall with TV & L-desk) to +1.80 (South wall with credenza & metal shelf)
export const CAMERA_PRESETS: CameraPresetSpec[] = [
  {
    id: 'overview',
    label: 'Perspectiva Geral',
    shortLabel: 'Geral',
    position: [2.35, 2.35, 2.55],
    target: [-0.15, 0.9, -0.1],
    fov: 48,
    mode: 'orbit',
  },
  {
    id: 'desk_tv',
    label: 'Bancada L & Painel TV',
    shortLabel: 'Bancada',
    position: [1.35, 1.48, 0.85],
    target: [-0.72, 1.05, -1.15],
    fov: 46,
    mode: 'orbit',
  },
  {
    id: 'bookcase',
    label: 'Estante 2,19 m',
    shortLabel: 'Estante',
    position: [-1.15, 1.38, 0.35],
    target: [1.55, 1.12, 0.68],
    fov: 48,
    mode: 'orbit',
  },
  {
    id: 'credenza',
    label: 'Aparador & Industrial',
    shortLabel: 'Aparador',
    position: [0.85, 1.35, -0.55],
    target: [-0.88, 1.08, 1.58],
    fov: 46,
    mode: 'orbit',
  },
  {
    id: 'top_plan',
    label: 'Planta Baixa (Topo)',
    shortLabel: 'Planta',
    position: [0.0, 5.2, 0.01],
    target: [0.0, 0.0, 0.0],
    fov: 42,
    mode: 'orbit',
  },
  {
    id: 'walk_360',
    label: 'Imersão 360° Interna',
    shortLabel: '360° Interno',
    position: [0.22, 1.56, 0.38],
    target: [-0.65, 1.28, -1.2],
    fov: 62,
    mode: 'walk_360',
  },
];

export const FURNITURE_SCHEDULE = [
  {
    item: 'Bancada Executiva em L',
    dimensions: '1570 × 1800 × 760 mm (Península L=700 mm)',
    notes: 'Gaveteiro 400 mm (3 frentes), nicho aberto 490 mm, caixa de tomadas central',
  },
  {
    item: 'Painel TV & Prateleira Superior',
    dimensions: '1570 × 1200 × 30 mm · Prateleira 1570 × 250 mm',
    notes: 'TV 55" integrada com retroiluminação LED indireta',
  },
  {
    item: 'Estante Piso-Teto Leste',
    dimensions: '2190 × 2040 (+100 rodapé) × 325 mm',
    notes: '3 colunas (800 / 800 / 500 mm) · 5 prateleiras · vãos de 384 mm',
  },
  {
    item: 'Aparador Sul (3 Portas)',
    dimensions: '1570 × 370 × 850 mm',
    notes: '3 portas em laca (1130 mm) + nicho aberto lateral (380 mm) com prateleira',
  },
  {
    item: 'Prateleira Industrial Suspensa',
    dimensions: '1570 × 270 × 800 mm',
    notes: 'Estrutura tubular 20×20 mm · 3 planos de madeira (vão 365 mm)',
  },
  {
    item: 'Porta de Acesso Frisos',
    dimensions: '820 × 2200 mm (rebaixo 350 mm)',
    notes: 'Folha em madeira mel com 5 frisos horizontais e maçaneta inox',
  },
];

export interface FurnitureStyleOption<T extends string> {
  id: T;
  label: string;
  subtitle: string;
}

export const CHAIR_STYLES: FurnitureStyleOption<ChairStyleId>[] = [
  { id: 'ergonomica_preta', label: 'Executiva Preta', subtitle: 'Encosto alto + base cromada' },
  { id: 'poltrona_caramelo', label: 'Poltrona Caramelo', subtitle: 'Couro concha + aço preto' },
  { id: 'mesh_branca', label: 'Mesh Minimalista', subtitle: 'Tela clara + alumínio' },
  { id: 'oculta', label: 'Sem Cadeira', subtitle: 'Circulação livre' },
];

export const WORKSTATION_STYLES: FurnitureStyleOption<WorkstationStyleId>[] = [
  { id: 'dual_setup', label: 'Setup Duplo CAD', subtitle: 'Notebook + Monitor 24" (Planta)' },
  { id: 'ultrabook_clean', label: 'Clean + Luminária', subtitle: 'Ultrabook + luminária articulada' },
  { id: 'imac_studio', label: 'Estúdio Tela 27"', subtitle: 'Display amplo + caderno técnico' },
  { id: 'vazia', label: 'Bancada Livre', subtitle: 'Apenas marcenaria e tomadas' },
];

export const DECOR_STYLES: FurnitureStyleOption<DecorStyleId>[] = [
  { id: 'biblioteca_completa', label: 'Acervo Completo', subtitle: 'Livros, cerâmicas e plantas' },
  { id: 'minimalista_arte', label: 'Galeria Minimalista', subtitle: 'Esculturas geométricas e volumes' },
  { id: 'biofilico', label: 'Biofílico Natural', subtitle: 'Vasos orgânicos e folhagens' },
  { id: 'vazio', label: 'Sem Decoração', subtitle: 'Estante e aparador limpos' },
];

export const DEFAULT_SIMULATOR_STATE: SimulatorState = {
  materials: {
    wood: 'freijo_natural',
    floor: 'calacatta_gold',
    accent: 'preto_fosco',
    wall: 'branco_gelo',
    metal: 'bronze_escovado',
  },
  lighting: {
    preset: 'dia_natural',
    daylightIntensity: 1.85,
    interiorIntensity: 0.95,
    warmth: 0.28,
    ledStrips: true,
    tvActive: true,
    exposure: 1.12,
  },
  furniture: {
    chairStyle: 'ergonomica_preta',
    workstationStyle: 'dual_setup',
    decorStyle: 'biblioteca_completa',
    showChair: true,
    showWorkstation: true,
    showStagingDecor: true,
    showDimensions: false,
    openCredenzaDoors: false,
    openEntryDoor: false,
  },
  cameraPreset: 'overview',
  navigationMode: 'orbit',
  gyroEnabled: false,
};
