import type {
  AICommandAction,
  AICommandResponse,
  SimulatorState,
} from '../types/simulator';

export async function executeArchitecturalCommand(
  command: string,
  currentState: SimulatorState,
): Promise<AICommandResponse> {
  const trimmed = command.trim();
  if (!trimmed) {
    return { reply: 'Digite ou fale um comando.', actions: [] };
  }

  if (!navigator.onLine) {
    return parseOfflineCommand(trimmed);
  }

  try {
    const res = await fetch('/api/ai/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: trimmed, currentState }),
    });

    const data = (await res.json()) as AICommandResponse & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || `Erro ${res.status}`);
    }
    return data;
  } catch (err) {
    const offlineFallback = parseOfflineCommand(trimmed);
    if (offlineFallback.actions.length > 0) {
      return {
        reply: `${offlineFallback.reply} (modo local)`,
        actions: offlineFallback.actions,
      };
    }
    throw err;
  }
}

/**
 * Local offline parser so basic voice/text commands continue working
 * seamlessly even without internet connectivity.
 */
function parseOfflineCommand(input: string): AICommandResponse {
  const text = input.toLowerCase();
  const actions: AICommandAction[] = [];
  const notes: string[] = [];

  // Wood textures
  if (text.includes('nogueira')) {
    actions.push({ name: 'updateMaterials', args: { wood: 'nogueira_canaletto' } });
    notes.push('madeira Nogueira Canaletto');
  } else if (text.includes('carvalho')) {
    actions.push({ name: 'updateMaterials', args: { wood: 'carvalho_europeu' } });
    notes.push('madeira Carvalho Europeu');
  } else if (text.includes('ébano') || text.includes('ebano')) {
    actions.push({ name: 'updateMaterials', args: { wood: 'ebano_escuro' } });
    notes.push('madeira Ébano Escuro');
  } else if (text.includes('mel') || text.includes('louro')) {
    actions.push({ name: 'updateMaterials', args: { wood: 'louro_mel' } });
    notes.push('madeira Louro Mel');
  } else if (text.includes('freijó') || text.includes('freijo')) {
    actions.push({ name: 'updateMaterials', args: { wood: 'freijo_natural' } });
    notes.push('madeira Freijó Natural');
  }

  // Floor textures
  if (text.includes('cimento') || text.includes('concreto')) {
    actions.push({ name: 'updateMaterials', args: { floor: 'cimento_acetinado' } });
    notes.push('piso Cimento Queimado');
  } else if (text.includes('parquet') || text.includes('madeira no piso')) {
    actions.push({ name: 'updateMaterials', args: { floor: 'parquet_carvalho' } });
    notes.push('piso Parquet Carvalho');
  } else if (text.includes('carrara')) {
    actions.push({ name: 'updateMaterials', args: { floor: 'carrara_cinza' } });
    notes.push('piso Carrara Cinza');
  } else if (text.includes('calacatta') || text.includes('mármore') || text.includes('marmore')) {
    actions.push({ name: 'updateMaterials', args: { floor: 'calacatta_gold' } });
    notes.push('piso Calacatta Gold');
  }

  // Lighting presets
  if (text.includes('noturno') || text.includes('noite')) {
    actions.push({ name: 'updateLighting', args: { preset: 'noturno' } });
    notes.push('iluminação Noturna LED');
  } else if (text.includes('tarde') || text.includes('pôr do sol')) {
    actions.push({ name: 'updateLighting', args: { preset: 'fim_de_tarde' } });
    notes.push('iluminação Fim de Tarde');
  } else if (text.includes('estúdio') || text.includes('estudio')) {
    actions.push({ name: 'updateLighting', args: { preset: 'estudio_neutro' } });
    notes.push('iluminação Estúdio 4000K');
  } else if (text.includes('dia') || text.includes('natural')) {
    actions.push({ name: 'updateLighting', args: { preset: 'dia_natural' } });
    notes.push('iluminação Dia Natural');
  }

  // Camera presets
  if (text.includes('estante')) {
    actions.push({ name: 'setCameraPreset', args: { preset: 'bookcase' } });
    notes.push('vista da Estante');
  } else if (text.includes('aparador') || text.includes('prateleira')) {
    actions.push({ name: 'setCameraPreset', args: { preset: 'credenza' } });
    notes.push('vista do Aparador');
  } else if (text.includes('bancada') || text.includes('mesa') || text.includes('tv')) {
    actions.push({ name: 'setCameraPreset', args: { preset: 'desk_tv' } });
    notes.push('vista da Bancada & TV');
  } else if (text.includes('planta') || text.includes('topo') || text.includes('cima')) {
    actions.push({ name: 'setCameraPreset', args: { preset: 'top_plan' } });
    notes.push('Planta Baixa');
  } else if (text.includes('360') || text.includes('entrar') || text.includes('dentro')) {
    actions.push({ name: 'setCameraPreset', args: { preset: 'walk_360' } });
    notes.push('imersão 360°');
  } else if (text.includes('geral') || text.includes('perspectiva')) {
    actions.push({ name: 'setCameraPreset', args: { preset: 'overview' } });
    notes.push('Perspectiva Geral');
  }

  // Gyroscope
  if (text.includes('giroscópio') || text.includes('giroscopio')) {
    const off = text.includes('deslig') || text.includes('desativ') || text.includes('parar');
    actions.push({ name: 'toggleGyroscope', args: { enabled: !off } });
    notes.push(off ? 'giroscópio desativado' : 'giroscópio ativado');
  }

  // Furniture toggles & real-time object swapping
  if (text.includes('caramelo') || text.includes('poltrona')) {
    actions.push({ name: 'updateFurniture', args: { chairStyle: 'poltrona_caramelo', showChair: true } });
    notes.push('poltrona couro caramelo');
  } else if (text.includes('mesh') || text.includes('cadeira branca')) {
    actions.push({ name: 'updateFurniture', args: { chairStyle: 'mesh_branca', showChair: true } });
    notes.push('cadeira mesh minimalista');
  } else if (text.includes('cadeira preta') || text.includes('executiva')) {
    actions.push({ name: 'updateFurniture', args: { chairStyle: 'ergonomica_preta', showChair: true } });
    notes.push('cadeira executiva preta');
  }

  if (text.includes('imac') || text.includes('tela 27') || text.includes('estúdio')) {
    actions.push({ name: 'updateFurniture', args: { workstationStyle: 'imac_studio', showWorkstation: true } });
    notes.push('setup estúdio 27"');
  } else if (text.includes('luminária') || text.includes('luminaria') || text.includes('ultrabook')) {
    actions.push({ name: 'updateFurniture', args: { workstationStyle: 'ultrabook_clean', showWorkstation: true } });
    notes.push('setup clean com luminária');
  }

  if (text.includes('biofílic') || text.includes('biofilic') || text.includes('plantas')) {
    actions.push({ name: 'updateFurniture', args: { decorStyle: 'biofilico', showStagingDecor: true } });
    notes.push('decoração biofílica');
  } else if (text.includes('minimalista') || text.includes('escultura')) {
    actions.push({ name: 'updateFurniture', args: { decorStyle: 'minimalista_arte', showStagingDecor: true } });
    notes.push('decoração galeria minimalista');
  }

  if (text.includes('abrir porta')) {
    actions.push({ name: 'updateFurniture', args: { openCredenzaDoors: true, openEntryDoor: true } });
    notes.push('portas abertas');
  } else if (text.includes('fechar porta')) {
    actions.push({ name: 'updateFurniture', args: { openCredenzaDoors: false, openEntryDoor: false } });
    notes.push('portas fechadas');
  }

  if (text.includes('medida') || text.includes('cota')) {
    const hide = text.includes('ocultar') || text.includes('esconder') || text.includes('sem');
    actions.push({ name: 'updateFurniture', args: { showDimensions: !hide } });
    notes.push(hide ? 'cotas ocultadas' : 'cotas exibidas');
  }

  if (text.includes('pdf') || text.includes('relatório') || text.includes('relatorio')) {
    actions.push({ name: 'exportPdfReport', args: { includeMultiview: true } });
    notes.push('exportação PDF');
  }

  return {
    reply:
      notes.length > 0
        ? `Aplicado: ${notes.join(', ')}.`
        : 'Modo offline: tente comandos como "madeira nogueira", "modo noturno", "olhar estante", "ativar giroscópio" ou "gerar PDF".',
    actions,
  };
}
