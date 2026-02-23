import express from 'express';
import cors from 'cors';
import tasksRouter from './routes/tasks.js';
import agentsRouter from './routes/agents.js';

const app = express();
const PORT = process.env.PORT || 3200;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/v1/tasks', tasksRouter);
app.use('/api/v1/agents', agentsRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API info
app.get('/api/v1', (req, res) => {
  res.json({
    name: 'OpenClaw Calendar API',
    version: '1.0.0',
    endpoints: {
      tasks: '/api/v1/tasks',
      agents: '/api/v1/agents',
    }
  });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 OpenClaw Calendar API running on http://localhost:${PORT}`);
  console.log(`📅 API endpoints:`);
  console.log(`   - GET    /api/tasks`);
  console.log(`   - POST   /api/tasks`);
  console.log(`   - GET    /api/tasks/:id`);
  console.log(`   - PUT    /api/tasks/:id`);
  console.log(`   - DELETE /api/tasks/:id`);
  console.log(`   - GET    /api/agents`);
  console.log(`   - GET    /api/agents/:id`);
});
