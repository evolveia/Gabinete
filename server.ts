import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const architecturalTools: FunctionDeclaration[] = [
  {
    name: 'updateMaterials',
    description:
      'Altera as texturas e acabamentos dos móveis, piso, lacas, paredes ou estrutura metálica do Gabinete Luciano em tempo real.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        wood: {
          type: Type.STRING,
          description:
            'Acabamento da marcenaria principal: freijo_natural, carvalho_europeu, nogueira_canaletto, louro_mel, ebano_escuro',
        },
        floor: {
          type: Type.STRING,
          description:
            'Piso do ambiente: calacatta_gold, carrara_cinza, cimento_acetinado, parquet_carvalho',
        },
        accent: {
          type: Type.STRING,
          description:
            'Laca do painel de TV, gaveteiros e portas do aparador: preto_fosco, grafite_metalico, verde_salvia, azul_petroleo',
        },
        wall: {
          type: Type.STRING,
          description:
            'Pintura das paredes: branco_gelo, cinza_cimento, off_white_quente, grafite_arq',
        },
        metal: {
          type: Type.STRING,
          description:
            'Estrutura metálica da prateleira suspensa e puxadores: bronze_escovado, preto_industrial, latao_dourado, inox_escovado',
        },
      },
    },
  },
  {
    name: 'updateLighting',
    description:
      'Ajusta o cenário de iluminação, intensidade da luz natural da janela, iluminação interna, temperatura de cor e fitas LED.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        preset: {
          type: Type.STRING,
          description:
            'Cenário de iluminação: dia_natural, fim_de_tarde, noturno, estudio_neutro',
        },
        daylightIntensity: {
          type: Type.NUMBER,
          description: 'Intensidade da luz solar pela janela esquerda (0 a 2.5)',
        },
        interiorIntensity: {
          type: Type.NUMBER,
          description: 'Intensidade dos spots de teto internos (0 a 2.5)',
        },
        warmth: {
          type: Type.NUMBER,
          description: 'Temperatura da luz de 0 (fria 5500K) a 1 (quente 2700K)',
        },
        ledStrips: {
          type: Type.BOOLEAN,
          description: 'Liga ou desliga as fitas de LED do painel de TV e estante',
        },
        tvActive: {
          type: Type.BOOLEAN,
          description: 'Liga ou desliga a tela da Smart TV no painel',
        },
      },
    },
  },
  {
    name: 'updateFurniture',
    description:
      'Troca objetos de mobiliário em tempo real (cadeira, setup da bancada, decoração) e controla visibilidade, cotas e abertura de portas.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        chairStyle: {
          type: Type.STRING,
          description:
            'Modelo da cadeira: ergonomica_preta, poltrona_caramelo, mesh_branca, oculta',
        },
        workstationStyle: {
          type: Type.STRING,
          description:
            'Setup sobre a mesa: dual_setup, ultrabook_clean, imac_studio, vazia',
        },
        decorStyle: {
          type: Type.STRING,
          description:
            'Estilo decorativo da estante e aparador: biblioteca_completa, minimalista_arte, biofilico, vazio',
        },
        showChair: {
          type: Type.BOOLEAN,
          description: 'Exibir ou ocultar a cadeira executiva ergonômica',
        },
        showWorkstation: {
          type: Type.BOOLEAN,
          description: 'Exibir ou ocultar notebook, monitores e periféricos na mesa',
        },
        showStagingDecor: {
          type: Type.BOOLEAN,
          description: 'Exibir ou ocultar livros, vasos e objetos decorativos na estante e aparador',
        },
        showDimensions: {
          type: Type.BOOLEAN,
          description: 'Exibir ou ocultar cotas e medidas técnicas em milímetros no ambiente 3D',
        },
        openCredenzaDoors: {
          type: Type.BOOLEAN,
          description: 'Abrir ou fechar as portas pretas do aparador inferior (1570mm)',
        },
        openEntryDoor: {
          type: Type.BOOLEAN,
          description: 'Abrir ou fechar a porta de entrada em madeira (2200mm)',
        },
      },
    },
  },
  {
    name: 'setCameraPreset',
    description:
      'Move a câmera suavemente para um ângulo arquitetônico específico ou visão 360° interna.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        preset: {
          type: Type.STRING,
          description:
            'Ângulo desejado: overview, desk_tv, bookcase, credenza, top_plan, walk_360',
        },
      },
      required: ['preset'],
    },
  },
  {
    name: 'toggleGyroscope',
    description: 'Ativa ou desativa o controle 360 graus via giroscópio do dispositivo.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        enabled: {
          type: Type.BOOLEAN,
          description: 'true para ativar o giroscópio, false para desativar',
        },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'exportPdfReport',
    description: 'Inicia a geração e download do relatório arquitetônico em PDF de alta resolução.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        includeMultiview: {
          type: Type.BOOLEAN,
          description: 'Incluir múltiplos ângulos renderizados no PDF',
        },
      },
    },
  },
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ai/command', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Chave GEMINI_API_KEY não configurada no servidor. Configure em Settings > Secrets.',
      });
      return;
    }

    const { command, currentState } = req.body as {
      command?: string;
      currentState?: Record<string, unknown>;
    };

    if (!command || typeof command !== 'string') {
      res.status(400).json({ error: 'Comando inválido.' });
      return;
    }

    try {
      const systemInstruction = `Você é o assistente arquitetônico 3D do projeto "Gabinete Luciano" (escritório residencial planejado).
Especificações exatas da planta técnica:
- Ambiente: Gabinete (3,50 m x 3,60 m, pé-direito 2,70 m).
- Bancada em L com painel de TV: asa norte 1570 mm x 450 mm (gaveteiro preto 400 mm + nicho 490 mm), península 1800 mm x 700 mm (altura 760 mm, tomada embutida). Painel de TV preto fosco 1570 mm x 1200 mm com prateleira superior 1570 mm x 250 mm.
- Estante Leste piso-teto: 2190 mm de largura x 2040 mm de altura (+ rodapé 100 mm) x 325 mm de profundidade, com 3 módulos (800 mm, 800 mm e 500 mm) e nichos de 384 mm.
- Aparador Sul + Prateleira Industrial: aparador 1570 mm x 370 mm x 850 mm (3 portas pretas em 1130 mm + nicho aberto 380 mm); prateleira suspensa superior 1570 mm x 270 mm x 800 mm com estrutura metálica 20x20 mm e 3 prateleiras (vão 365 mm).
- Porta de entrada em madeira freijó/mel com frisos (2200 mm de altura) no nicho nordeste (recuo de 350 mm) e janela de correr na parede oeste.

Quando o usuário pedir alterações visuais, de materiais, iluminação, mobiliário, câmera 360°, giroscópio ou exportação PDF, chame as funções correspondentes imediatamente e responda em português claro e conciso (máximo 2 frases). Se o usuário fizer uma pergunta técnica sobre dimensões ou projeto, responda com base nas medidas acima.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Estado atual do simulador: ${JSON.stringify(currentState ?? {})}\n\nComando do usuário: "${command}"`,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: architecturalTools }],
        },
      });

      const functionCalls = (response.functionCalls ?? []).map((call) => ({
        name: call.name ?? '',
        args: (call.args ?? {}) as Record<string, unknown>,
      }));

      let reply = response.text?.trim() ?? '';
      if (!reply && functionCalls.length > 0) {
        reply = 'Ajustes aplicados instantaneamente no modelo 3D.';
      } else if (!reply) {
        reply = 'Comando processado.';
      }

      res.json({ reply, actions: functionCalls });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao consultar Gemini API.';
      console.error('Gemini API error:', error);
      res.status(502).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gabinete Luciano 3D Simulator running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
