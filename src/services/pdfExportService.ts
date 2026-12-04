import { jsPDF } from 'jspdf';
import {
  ACCENT_FINISHES,
  FLOOR_FINISHES,
  FURNITURE_SCHEDULE,
  LIGHTING_PRESETS,
  METAL_FINISHES,
  PROJECT_METADATA,
  WALL_FINISHES,
  WOOD_FINISHES,
} from '../config/catalog';
import type { CameraPresetId, SimulatorState } from '../types/simulator';

export interface SnapshotProvider {
  captureHighResPreset: (presetId: CameraPresetId) => string | null;
}

export async function exportArchitecturalPdf(
  state: SimulatorState,
  provider: SnapshotProvider,
): Promise<void> {
  // Capture 4 high-resolution architectural perspectives directly from WebGL
  const angles: Array<{ id: CameraPresetId; title: string }> = [
    { id: 'overview', title: '01. Perspectiva Geral Isométrica' },
    { id: 'desk_tv', title: '02. Bancada Executiva L & Painel TV' },
    { id: 'bookcase', title: '03. Estante Piso-Teto (2190 × 2040 mm)' },
    { id: 'top_plan', title: '04. Planta Baixa Humanizada' },
  ];

  const renders = angles.map((a) => ({
    ...a,
    img: provider.captureHighResPreset(a.id),
  }));

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = 297;
  const pageH = 210;
  const dateStr = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // PAGE 1: Cover Header + 2x2 High-Resolution Render Grid
  doc.setFillColor(18, 19, 23);
  doc.rect(0, 0, pageW, 24, 'F');

  doc.setTextColor(229, 184, 135);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('RELATÓRIO ARQUITETÔNICO 3D · GABINETE EXECUTIVO', 14, 11);

  doc.setTextColor(225, 222, 215);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Cliente: ${PROJECT_METADATA.client}   |   Ambiente: ${PROJECT_METADATA.room}   |   Dimensões: ${PROJECT_METADATA.dimensionsLabel}   |   Emissão: ${dateStr}`,
    14,
    18,
  );

  const cardW = 132;
  const cardH = 74;
  const positions: Array<[number, number]> = [
    [14, 31],
    [151, 31],
    [14, 117],
    [151, 117],
  ];

  renders.forEach((render, idx) => {
    const [x, y] = positions[idx];
    doc.setFillColor(246, 245, 242);
    doc.roundedRect(x, y, cardW, cardH + 9, 2, 2, 'F');
    doc.setDrawColor(218, 214, 206);
    doc.roundedRect(x, y, cardW, cardH + 9, 2, 2, 'S');

    if (render.img) {
      doc.addImage(render.img, 'JPEG', x + 1.5, y + 1.5, cardW - 3, cardH - 1, undefined, 'FAST');
    }
    doc.setTextColor(32, 34, 38);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(render.title, x + 4, y + cardH + 5.5);
  });

  doc.setTextColor(130, 128, 122);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Página 1 / 2 · Vistas Renderizadas em Alta Resolução (WebGL PBR)', 14, pageH - 5);

  // PAGE 2: Material Specifications, Lighting Setup & Millimeter Furniture Schedule
  doc.addPage('a4', 'landscape');
  doc.setFillColor(18, 19, 23);
  doc.rect(0, 0, pageW, 24, 'F');

  doc.setTextColor(229, 184, 135);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('CADERNO DE ESPECIFICAÇÕES, ACABAMENTOS E MEDIDAS', 14, 11);

  doc.setTextColor(225, 222, 215);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Cliente: ${PROJECT_METADATA.client}   |   Área Útil: ${PROJECT_METADATA.areaSqm}   |   Documento Técnico para Execução`,
    14,
    18,
  );

  // Left Column: Active Finishes & Swatches
  doc.setTextColor(28, 30, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Paleta de Materiais e Texturas Selecionadas', 14, 36);

  const wood = WOOD_FINISHES.find((w) => w.id === state.materials.wood) ?? WOOD_FINISHES[0];
  const floor = FLOOR_FINISHES.find((f) => f.id === state.materials.floor) ?? FLOOR_FINISHES[0];
  const accent = ACCENT_FINISHES.find((a) => a.id === state.materials.accent) ?? ACCENT_FINISHES[0];
  const wall = WALL_FINISHES.find((w) => w.id === state.materials.wall) ?? WALL_FINISHES[0];
  const metal = METAL_FINISHES.find((m) => m.id === state.materials.metal) ?? METAL_FINISHES[0];

  const materialRows = [
    { role: 'Marcenaria Principal', spec: wood },
    { role: 'Revestimento de Piso', spec: floor },
    { role: 'Laca Painel / Portas', spec: accent },
    { role: 'Pintura de Paredes', spec: wall },
    { role: 'Serralheria & Perfis', spec: metal },
  ];

  let my = 43;
  for (const row of materialRows) {
    doc.setFillColor(248, 247, 244);
    doc.roundedRect(14, my, 126, 16, 1.5, 1.5, 'F');
    doc.setDrawColor(222, 218, 210);
    doc.roundedRect(14, my, 126, 16, 1.5, 1.5, 'S');

    // Swatch color box
    doc.setFillColor(row.spec.swatch);
    doc.roundedRect(17, my + 3, 10, 10, 1, 1, 'F');
    doc.setDrawColor(180, 176, 168);
    doc.roundedRect(17, my + 3, 10, 10, 1, 1, 'S');

    doc.setTextColor(100, 102, 108);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(row.role, 31, my + 6);

    doc.setTextColor(25, 27, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`${row.spec.label}  —  ${row.spec.specCode}`, 31, my + 12);
    my += 19;
  }

  // Lighting Summary Box
  const lightSpec = LIGHTING_PRESETS.find((l) => l.id === state.lighting.preset);
  doc.setTextColor(28, 30, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Cenário Luminotécnico Configurado', 14, 146);

  doc.setFillColor(248, 247, 244);
  doc.roundedRect(14, 151, 126, 38, 1.5, 1.5, 'F');
  doc.setDrawColor(222, 218, 210);
  doc.roundedRect(14, 151, 126, 38, 1.5, 1.5, 'S');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(40, 42, 46);
  doc.text(`Cenário Ativo: ${lightSpec?.label ?? 'Personalizado'}`, 19, 159);
  doc.text(
    `Luz Natural (Janela Oeste): ${Math.round(state.lighting.daylightIntensity * 50)}%   |   Spots Internos: ${Math.round(state.lighting.interiorIntensity * 50)}%`,
    19,
    167,
  );
  doc.text(
    `Temperatura de Cor: ${Math.round(5500 - state.lighting.warmth * 2800)}K   |   Fitas LED: ${state.lighting.ledStrips ? 'Ligadas' : 'Desligadas'}`,
    19,
    175,
  );
  doc.text(
    `Mobiliário: Cadeira ${state.furniture.showChair ? 'Sim' : 'Oculta'} · Workstation ${state.furniture.showWorkstation ? 'Sim' : 'Oculta'} · Ambientação ${state.furniture.showStagingDecor ? 'Sim' : 'Oculta'}`,
    19,
    183,
  );

  // Right Column: Millimeter Furniture Schedule
  doc.setTextColor(28, 30, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Memorial Descritivo & Dimensões Técnicas (mm)', 151, 36);

  let fy = 43;
  for (const item of FURNITURE_SCHEDULE) {
    doc.setFillColor(248, 247, 244);
    doc.roundedRect(151, fy, 132, 22, 1.5, 1.5, 'F');
    doc.setDrawColor(222, 218, 210);
    doc.roundedRect(151, fy, 132, 22, 1.5, 1.5, 'S');

    doc.setTextColor(25, 27, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(item.item, 155, fy + 6.5);

    doc.setTextColor(148, 98, 48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(item.dimensions, 155, fy + 12.5);

    doc.setTextColor(85, 88, 94);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(item.notes, 155, fy + 18, { maxWidth: 124 });
    fy += 24.5;
  }

  doc.setTextColor(130, 128, 122);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'Página 2 / 2 · Gabinete Luciano — Simulador Arquitetônico 3D (XR Blocks / PBR)',
    14,
    pageH - 5,
  );

  doc.save(`Relatorio_3D_Gabinete_Luciano_${dateStr.replace(/\//g, '-')}.pdf`);
}
