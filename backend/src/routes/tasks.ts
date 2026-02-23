import { Router } from 'express';
import { db, initDatabase, type Task, type TaskLog } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import cron from 'node-cron';

const router = Router();

// Initialize database on first import
initDatabase();

// Get all tasks
router.get('/', (req, res) => {
  const tasks = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all() as Task[];
  res.json(tasks);
});

// Get task by ID
router.get('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as Task | undefined;
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json(task);
});

// Create task
router.post('/', (req, res) => {
  const { title, description, task_type, cron_expression, execute_at, repeat_rule, config } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }

  const id = uuidv4();
  const now = new Date().toISOString();

  // Calculate next run time
  let next_run_at = execute_at;
  if (cron_expression && cron.validate(cron_expression)) {
    const next = cron.schedule(cron_expression, () => {}).nextDate();
    next_run_at = next?.toISO() || undefined;
  }

  const stmt = db.prepare(`
    INSERT INTO tasks (id, title, description, task_type, cron_expression, execute_at, repeat_rule, config, status, created_at, updated_at, next_run_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
  `);

  stmt.run(id, title, description || null, task_type || 'notification', 
           cron_expression || null, execute_at || null, repeat_rule || null, 
           config || null, now, now, next_run_at || null);

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Task;
  res.status(201).json(task);
});

// Update task
router.put('/:id', (req, res) => {
  const { title, description, task_type, cron_expression, execute_at, repeat_rule, config, status } = req.body;
  const now = new Date().toISOString();

  const existingTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as Task | undefined;
  if (!existingTask) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const stmt = db.prepare(`
    UPDATE tasks 
    SET title = COALESCE(?, title),
        description = COALESCE(?, description),
        task_type = COALESCE(?, task_type),
        cron_expression = COALESCE(?, cron_expression),
        execute_at = COALESCE(?, execute_at),
        repeat_rule = COALESCE(?, repeat_rule),
        config = COALESCE(?, config),
        status = COALESCE(?, status),
        updated_at = ?
    WHERE id = ?
  `);

  stmt.run(title, description, task_type, cron_expression, execute_at, repeat_rule, config, status, now, req.params.id);

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as Task;
  res.json(task);
});

// Delete task
router.delete('/:id', (req, res) => {
  const existingTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!existingTask) {
    return res.status(404).json({ error: 'Task not found' });
  }

  db.prepare('DELETE FROM task_logs WHERE task_id = ?').run(req.params.id);
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.status(204).send();
});

// Get task logs
router.get('/:id/logs', (req, res) => {
  const logs = db.prepare('SELECT * FROM task_logs WHERE task_id = ? ORDER BY started_at DESC LIMIT 50')
    .all(req.params.id) as TaskLog[];
  res.json(logs);
});

// Get calendar events (for frontend calendar)
router.get('/calendar/events', (req, res) => {
  const { start, end } = req.query;
  
  let query = 'SELECT * FROM tasks WHERE status != ?cancelled?';
  const params: string[] = [];

  if (start && end) {
    query += ' AND (execute_at BETWEEN ? AND ? OR next_run_at BETWEEN ? AND ?)';
    params.push(start as string, end as string, start as string, end as string);
  }

  const tasks = db.prepare(query).all(...params) as Task[];
  
  // Transform to calendar events
  const events = tasks.map(task => ({
    id: task.id,
    title: task.title,
    start: task.execute_at || task.next_run_at,
    end: task.execute_at || task.next_run_at,
    type: task.task_type,
    status: task.status,
    description: task.description,
  }));

  res.json(events);
});

export default router;
