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

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  type: string;
  status: string;
  description?: string;
}

export type TaskType = 'notification' | 'ai_task' | 'message' | 'data_task';

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  notification: '提醒通知',
  ai_task: 'AI任务',
  message: '消息推送',
  data_task: '数据任务',
};

export const TASK_TYPE_COLORS: Record<TaskType, string> = {
  notification: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  ai_task: 'bg-purple-100 text-purple-800 border-purple-300',
  message: 'bg-blue-100 text-blue-800 border-blue-300',
  data_task: 'bg-green-100 text-green-800 border-green-300',
};

export const AGENT_EMOJIS: Record<string, string> = {
  pm: '🎯',
  architect: '📐',
  frontend: '🎨',
  backend: '⚙️',
  qa: '🧪',
  reviewer: '👀',
  docs: '📚',
};
