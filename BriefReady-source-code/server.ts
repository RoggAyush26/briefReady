import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { analyzeClientRequest } from './server/analyzeBrief.ts';
import {
  handleAiChatRequest,
  handleAiChatStream,
  type ChatRequestBody,
} from './server/aiChat.ts';
import type {
  AnalyzeRequestPayload,
  ApiBriefStatusResponse,
  ApiHealthResponse,
  ProjectBrief,
} from './src/types/brief.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    const payload: ApiHealthResponse = {
      ok: true,
      status: 'healthy',
      service: 'BriefReady',
      timestamp: new Date().toISOString(),
    };
    res.json(payload);
  });

  app.get('/api/brief', (_req, res) => {
    const payload: ApiBriefStatusResponse = {
      service: 'BriefReady',
      status: 'ready',
      analyzerMode: 'rule-based',
      endpoints: [
        { method: 'GET', path: '/api/health', description: 'Service health check' },
        { method: 'GET', path: '/api/brief', description: 'Brief analyzer status and endpoints' },
        {
          method: 'POST',
          path: '/api/brief/analyze',
          description: 'Analyze a raw client project request into an editable project brief',
        },
        {
          method: 'POST',
          path: '/api/chat',
          description: 'Briefora AI chatbot for deep project analysis and clarification updates',
        },
      ],
    };
    res.json(payload);
  });

  app.post('/api/chat', async (req, res) => {
    const result = await handleAiChatRequest(req.body as ChatRequestBody | undefined);
    res.status(result.status).json(result.body);
  });

  app.post('/api/chat/stream', async (req, res) => {
    await handleAiChatStream(req.body as ChatRequestBody | undefined, res);
  });

  app.post('/api/brief/analyze', (req, res) => {
    const body = req.body as Partial<AnalyzeRequestPayload> | undefined;
    const rawText = typeof body?.request === 'string' ? body.request.trim() : '';
    const clientName = typeof body?.clientName === 'string' ? body.clientName.trim() : undefined;

    if (!rawText) {
      res.status(400).json({
        error: 'Please enter a client project request to analyze.',
      });
      return;
    }

    if (rawText.length < 15) {
      res.status(400).json({
        error: 'Request is too short to analyze. Provide at least a sentence or two of project context.',
      });
      return;
    }

    if (rawText.length > 25000) {
      res.status(400).json({
        error: 'Request exceeds the 25,000-character limit. Please shorten the pasted text.',
      });
      return;
    }

    const brief = analyzeClientRequest(rawText, clientName);
    res.json({ brief });
  });

  const publishedBriefs = new Map<string, ProjectBrief>();

  app.post('/api/brief/publish', (req, res) => {
    const body = req.body as { brief?: ProjectBrief } | undefined;
    const incoming = body?.brief;

    if (!incoming || typeof incoming.title !== 'string' || typeof incoming.rawRequest !== 'string') {
      res.status(400).json({ error: 'Valid brief payload is required to publish.' });
      return;
    }

    const publishId = `br-${Math.random().toString(36).slice(2, 8)}`;
    const snapshot: ProjectBrief = {
      ...incoming,
      id: publishId,
      analyzedAt: new Date().toISOString(),
    };

    if (publishedBriefs.size >= 200) {
      const oldestKey = publishedBriefs.keys().next().value;
      if (oldestKey) publishedBriefs.delete(oldestKey);
    }
    publishedBriefs.set(publishId, snapshot);

    res.json({ id: publishId, brief: snapshot });
  });

  app.get('/api/brief/published/:id', (req, res) => {
    const id = req.params.id?.trim();
    if (!id || !publishedBriefs.has(id)) {
      res.status(404).json({ error: 'Published brief not found or expired.' });
      return;
    }
    res.json({ brief: publishedBriefs.get(id) });
  });

  app.get('/api/presentation/download', (_req, res) => {
    const pptPath = path.resolve(
      __dirname,
      'public',
      'BriefReady_CodeCrusaders_Presentation.pptx'
    );
    if (!fs.existsSync(pptPath)) {
      res.status(404).json({ error: 'Presentation file not found.' });
      return;
    }
    res.download(pptPath, 'BriefReady_CodeCrusaders_Presentation.pptx');
  });

  app.get('/api/docs/download', (_req, res) => {
    const docPath = path.resolve(
      __dirname,
      'public',
      'BriefReady_Backend_Architecture_Doc.docx'
    );
    if (!fs.existsSync(docPath)) {
      res.status(404).json({ error: 'Document file not found.' });
      return;
    }
    res.download(docPath, 'BriefReady_Backend_Architecture_Doc.docx');
  });

  app.get('/api/source/download', (_req, res) => {
    const zipPath = path.resolve(__dirname, 'public', 'BriefReady_source_code.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Source zip archive not found.' });
      return;
    }
    res.download(zipPath, 'BriefReady_source_code.zip');
  });

  if (IS_PRODUCTION) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
