import { Router } from 'express';
import { db, type Agent, type AgentLog } from '../db/index.js';
import { syncAgentStatus, getAllAgents, getAgentLogsFromSession } from '../utils/agentSync.js';
import { v4 as uuidv4 } from 'uuid';
import cron from 'node-cron';

const router = Router();

// Sync agent status every 5 seconds
cron.schedule('*/5 * * * * *', () => {
  syncAgentStatus();
});

// Also sync on startup
setTimeout(() => syncAgentStatus(), 1000);

// Get all agents status (with sync)
router.get('/', (req, res) => {
  syncAgentStatus(); // Sync before returning
  const agents = getAllAgents();
  res.json(agents);
});

// Get agent by ID
router.get('/:id', (req, res) => {
  syncAgentStatus(); // Sync before returning
  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(req.params.id) as Agent | undefined;
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  res.json(agent);
});

// Get agent logs (includes session transcript)
router.get('/:id/logs', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 50;
  const logs = getAgentLogsFromSession(req.params.id, limit);
  res.json(logs);
});

// Update agent status (internal use)
router.put('/:id/status', (req, res) => {
  const { status, current_task } = req.body;
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    UPDATE agents 
    SET status = COALESCE(?, status),
        current_task = COALESCE(?, current_task),
        last_active_at = ?,
        updated_at = ?,
        total_tasks = CASE WHEN ? = 'completed' THEN total_tasks + 1 ELSE total_tasks END
    WHERE id = ?
  `);

  stmt.run(status, current_task, now, now, status, req.params.id);

  // Log the status change
  const logStmt = db.prepare(`
    INSERT INTO agent_logs (id, agent_id, action, message, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  
  const action = status === 'working' ? 'started' : status === 'idle' ? 'completed' : 'message';
  const message = status === 'working' ? `开始任务: ${current_task}` : '任务完成';
  logStmt.run(uuidv4(), req.params.id, action, message, now);

  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(req.params.id) as Agent;
  res.json(agent);
});

// Simulate agent working (for testing)
router.post('/:id/simulate', (req, res) => {
  const { task, duration_seconds = 10 } = req.body;
  const agentId = req.params.id;
  const now = new Date().toISOString();

  // Check if agent exists
  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(agentId) as Agent | undefined;
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }

  // Set agent to working
  db.prepare(`
    UPDATE agents 
    SET status = 'working',
        current_task = ?,
        last_active_at = ?,
        updated_at = ?
    WHERE id = ?
  `).run(task || '模拟任务', now, now, agentId);

  // Log start
  const logId = uuidv4();
  db.prepare(`
    INSERT INTO agent_logs (id, agent_id, action, message, details, created_at)
    VALUES (?, ?, 'started', ?, ?, ?)
  `).run(logId, agentId, `开始执行: ${task || '模拟任务'}`, JSON.stringify({ duration_seconds }), now);

  // Schedule completion
  setTimeout(() => {
    const doneAt = new Date().toISOString();
    db.prepare(`
      UPDATE agents 
      SET status = 'idle',
          current_task = NULL,
          total_tasks = total_tasks + 1,
          updated_at = ?
      WHERE id = ?
    `).run(doneAt, agentId);

    // Log completion
    db.prepare(`
      INSERT INTO agent_logs (id, agent_id, action, message, created_at)
      VALUES (?, ?, 'completed', '任务执行完成', ?)
    `).run(uuidv4(), agentId, doneAt);

    console.log(`Agent ${agentId} completed task: ${task}`);
  }, duration_seconds * 1000);

  const updatedAgent = db.prepare('SELECT * FROM agents WHERE id = ?').get(agentId) as Agent;
  res.json({ 
    message: 'Simulation started', 
    agent: updatedAgent,
    will_complete_in: `${duration_seconds}秒`
  });
});

// Add agent log entry
router.post('/:id/logs', (req, res) => {
  const { action, message, details } = req.body;
  const now = new Date().toISOString();
  const id = uuidv4();

  const stmt = db.prepare(`
    INSERT INTO agent_logs (id, agent_id, action, message, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(id, req.params.id, action || 'message', message, details ? JSON.stringify(details) : null, now);

  res.status(201).json({ id, agent_id: req.params.id, action, message, created_at: now });
});

// Get agent statistics
router.get('/stats/summary', (req, res) => {
  syncAgentStatus();
  const stats = db.prepare(`
    SELECT 
      COUNT(CASE WHEN status = 'working' THEN 1 END) as working_count,
      COUNT(CASE WHEN status = 'idle' THEN 1 END) as idle_count,
      SUM(total_tasks) as total_tasks_completed
    FROM agents
  `).get();

  res.json(stats);
});

export default router;
