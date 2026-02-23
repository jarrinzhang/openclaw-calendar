import fs from 'fs';
import path from 'path';
import { db } from '../db/index.js';

const OPENCLAW_DIR = process.env.OPENCLAW_STATE_DIR || '/root/.openclaw';
const AGENTS_DIR = path.join(OPENCLAW_DIR, 'agents');

// Known agents configuration (including main coder agent)
const KNOWN_AGENTS = [
  { id: 'coder', name: '编程助手' },
  { id: 'pm', name: '产品经理' },
  { id: 'architect', name: '架构师' },
  { id: 'frontend', name: '前端开发' },
  { id: 'backend', name: '后端开发' },
  { id: 'qa', name: '测试工程师' },
  { id: 'reviewer', name: '代码审查' },
  { id: 'docs', name: '文档工程师' },
];

// Active threshold: consider agent working if session updated within last 30 seconds
const ACTIVE_THRESHOLD_MS = 30 * 1000;

interface SessionInfo {
  sessionId: string;
  updatedAt: number;
  lastChannel?: string;
  origin?: {
    label?: string;
    from?: string;
  };
}

interface SessionFile {
  sessions: Record<string, SessionInfo>;
}

/**
 * Sync agent status from OpenClaw session files
 */
export function syncAgentStatus(): void {
  const now = Date.now();
  
  for (const agent of KNOWN_AGENTS) {
    try {
      const sessionFile = path.join(AGENTS_DIR, agent.id, 'sessions', 'sessions.json');
      
      if (!fs.existsSync(sessionFile)) {
        // Agent has no sessions, mark as idle
        updateAgentStatus(agent.id, 'idle', null, null);
        continue;
      }
      
      const content = fs.readFileSync(sessionFile, 'utf-8');
      const data: SessionFile = JSON.parse(content);
      
      // Find the most recently updated session
      let latestSession: SessionInfo | null = null;
      let latestTime = 0;
      
      for (const [key, session] of Object.entries(data.sessions || {})) {
        if (session.updatedAt > latestTime) {
          latestTime = session.updatedAt;
          latestSession = session;
        }
      }
      
      if (!latestSession) {
        updateAgentStatus(agent.id, 'idle', null, null);
        continue;
      }
      
      // Check if session is active (updated recently)
      const isActive = (now - latestSession.updatedAt) < ACTIVE_THRESHOLD_MS;
      
      if (isActive) {
        // Agent is currently working
        const taskInfo = latestSession.origin?.label || '处理中...';
        updateAgentStatus(agent.id, 'working', taskInfo, new Date(latestSession.updatedAt).toISOString());
      } else {
        // Agent is idle
        updateAgentStatus(agent.id, 'idle', null, latestSession.updatedAt ? new Date(latestSession.updatedAt).toISOString() : null);
      }
      
    } catch (err) {
      console.error(`Failed to sync agent ${agent.id}:`, err);
    }
  }
}

function updateAgentStatus(agentId: string, status: string, currentTask: string | null, lastActiveAt: string | null): void {
  const now = new Date().toISOString();
  
  // Check if agent exists
  const existing = db.prepare('SELECT id FROM agents WHERE id = ?').get(agentId);
  
  if (!existing) {
    // Insert new agent
    const agentInfo = KNOWN_AGENTS.find(a => a.id === agentId);
    db.prepare(`
      INSERT INTO agents (id, name, status, current_task, last_active_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(agentId, agentInfo?.name || agentId, status, currentTask, lastActiveAt, now);
  } else {
    // Update existing agent
    db.prepare(`
      UPDATE agents 
      SET status = ?,
          current_task = ?,
          last_active_at = COALESCE(?, last_active_at),
          updated_at = ?
      WHERE id = ?
    `).run(status, currentTask, lastActiveAt, now, agentId);
  }
}

/**
 * Get all agent statuses from database
 */
export function getAllAgents() {
  // Ensure all known agents are in database
  for (const agent of KNOWN_AGENTS) {
    const existing = db.prepare('SELECT id FROM agents WHERE id = ?').get(agent.id);
    if (!existing) {
      db.prepare(`
        INSERT INTO agents (id, name, status) VALUES (?, ?, 'idle')
      `).run(agent.id, agent.name);
    }
  }
  
  return db.prepare('SELECT * FROM agents ORDER BY id').all();
}

/**
 * Get agent logs from both database and OpenClaw session files
 */
export function getAgentLogsFromSession(agentId: string, limit: number = 50): Array<{
  id: string;
  agent_id: string;
  action: string;
  message: string;
  details: string | null;
  created_at: string;
}> {
  // First get logs from our database
  const dbLogs = db.prepare(`
    SELECT * FROM agent_logs 
    WHERE agent_id = ? 
    ORDER BY created_at DESC 
    LIMIT ?
  `).all(agentId, limit) as Array<{
    id: string;
    agent_id: string;
    action: string;
    message: string;
    details: string | null;
    created_at: string;
  }>;
  
  // Then try to read recent messages from OpenClaw session
  try {
    const sessionFile = path.join(AGENTS_DIR, agentId, 'sessions', 'sessions.json');
    if (fs.existsSync(sessionFile)) {
      const content = fs.readFileSync(sessionFile, 'utf-8');
      const data: SessionFile = JSON.parse(content);
      
      // Find the main session
      const mainSession = data.sessions?.[`agent:${agentId}:main`];
      if (mainSession?.sessionId) {
        const transcriptPath = path.join(AGENTS_DIR, agentId, 'sessions', `${mainSession.sessionId}.jsonl`);
        
        if (fs.existsSync(transcriptPath)) {
          // Read last few lines of transcript
          const transcript = fs.readFileSync(transcriptPath, 'utf-8');
          const lines = transcript.trim().split('\n').slice(-10);
          
          for (const line of lines) {
            try {
              const entry = JSON.parse(line);
              if (entry.role === 'assistant' && entry.content) {
                const message = typeof entry.content === 'string' 
                  ? entry.content.slice(0, 200) 
                  : '执行任务中...';
                
                // Check if this log already exists
                const exists = dbLogs.some(l => l.message.includes(message.slice(0, 50)));
                if (!exists && message.length > 10) {
                  dbLogs.push({
                    id: `session-${Date.now()}-${Math.random()}`,
                    agent_id: agentId,
                    action: 'message',
                    message: `最近活动: ${message.slice(0, 100)}...`,
                    details: null,
                    created_at: new Date().toISOString(),
                  });
                }
              }
            } catch {
              // Skip invalid lines
            }
          }
        }
      }
    }
  } catch (err) {
    console.error(`Failed to read session for ${agentId}:`, err);
  }
  
  // Sort by created_at descending and limit
  return dbLogs
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);
}
