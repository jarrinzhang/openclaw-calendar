import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../../data/calendar.db');

// Ensure data directory exists
import fs from 'fs';
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const db = new Database(dbPath);

// Initialize tables
export function initDatabase() {
  // Tasks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      task_type TEXT DEFAULT 'notification',
      cron_expression TEXT,
      execute_at TEXT,
      repeat_rule TEXT,
      status TEXT DEFAULT 'pending',
      config TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      last_run_at TEXT,
      next_run_at TEXT
    )
  `);

  // Task execution logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS task_logs (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      status TEXT NOT NULL,
      message TEXT,
      output TEXT,
      started_at TEXT DEFAULT CURRENT_TIMESTAMP,
      finished_at TEXT,
      FOREIGN KEY (task_id) REFERENCES tasks(id)
    )
  `);

  // Agent status (cached from OpenClaw)
  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      status TEXT DEFAULT 'idle',
      last_active_at TEXT,
      current_task TEXT,
      total_tasks INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default agents if not exist
  const defaultAgents = [
    { id: 'pm', name: '产品经理' },
    { id: 'architect', name: '架构师' },
    { id: 'frontend', name: '前端开发' },
    { id: 'backend', name: '后端开发' },
    { id: 'qa', name: '测试工程师' },
    { id: 'reviewer', name: '代码审查' },
    { id: 'docs', name: '文档工程师' },
  ];

  const insertAgent = db.prepare(`
    INSERT OR IGNORE INTO agents (id, name, status) VALUES (?, ?, 'idle')
  `);

  for (const agent of defaultAgents) {
    insertAgent.run(agent.id, agent.name);
  }

  // Agent activity logs
  db.exec(`
    CREATE TABLE IF NOT EXISTS agent_logs (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      action TEXT NOT NULL,
      message TEXT,
      details TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (agent_id) REFERENCES agents(id)
    )
  `);

  console.log('Database initialized successfully');
}

// Types
export interface Task {
  id: string;
  title: string;
  description?: string;
  task_type: 'notification' | 'ai_task' | 'message' | 'data_task';
  cron_expression?: string;
  execute_at?: string;
  repeat_rule?: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  config?: string;
  created_at: string;
  updated_at: string;
  last_run_at?: string;
  next_run_at?: string;
}

export interface TaskLog {
  id: string;
  task_id: string;
  status: 'started' | 'completed' | 'failed';
  message?: string;
  output?: string;
  started_at: string;
  finished_at?: string;
}

export interface Agent {
  id: string;
  name: string;
  status: 'idle' | 'working';
  last_active_at?: string;
  current_task?: string;
  total_tasks: number;
  updated_at: string;
}

export interface AgentLog {
  id: string;
  agent_id: string;
  action: 'started' | 'completed' | 'failed' | 'message';
  message?: string;
  details?: string;
  created_at: string;
}
