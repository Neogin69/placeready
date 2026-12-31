import express from 'express';
import path from 'node:path';
import { PlacementLogisticModel } from './server/model';
import { validatePredictionInput } from './src/lib/validation';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Basic security headers compatible with iframe preview
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const accept = req.headers.accept ?? '';
    if (req.method === 'GET' && !req.path.startsWith('/api/') && accept.includes('text/html')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Train logistic regression model at server startup
  const model = new PlacementLogisticModel();
  console.log(
    `[PlaceReady ML] Trained (${model.isDemo ? 'demo generated data' : 'data/placements.csv'}) — ` +
      `samples=${model.metrics.sampleSize}, accuracy=${model.metrics.accuracy}%, ` +
      `precision=${model.metrics.precision}%, recall=${model.metrics.recall}%`,
  );

  app.get('/api/model-info', (_req, res) => {
    res.json({
      isDemo: model.isDemo,
      metrics: model.metrics,
    });
  });

  app.post('/api/predict', (req, res) => {
    const validation = validatePredictionInput(req.body);
    if (!validation.ok || !validation.data) {
      res.status(400).json({
        error: 'Invalid prediction inputs.',
        fields: validation.errors,
      });
      return;
    }

    const result = model.predict(validation.data);
    res.json(result);
  });

  // Unknown API routes return clean JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[PlaceReady] Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[PlaceReady] Failed to start server:', err);
  process.exit(1);
});
