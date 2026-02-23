import type { Agent, AgentLog } from '../types';
import { AGENT_EMOJIS } from '../types';
import { 
  Bot, 
  Clock, 
  Zap, 
  CheckCircle2,
  Activity,
  X,
  MessageSquare,
  Play,
  RefreshCw
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface Props {
  agents: Agent[];
}

interface SimulateModalProps {
  agent: Agent;
  onClose: () => void;
  onStart: (task: string, duration: number) => void;
}

interface LogModalProps {
  agent: Agent;
  onClose: () => void;
}

// 扩展包含主控 coder
const ALL_AGENT_EMOJIS: Record<string, string> = {
  ...AGENT_EMOJIS,
  coder: '💻',
};

function SimulateModal({ agent, onClose, onStart }: SimulateModalProps) {
  const [task, setTask] = useState('');
  const [duration, setDuration] = useState(10);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-in overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-amber-50 to-orange-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{ALL_AGENT_EMOJIS[agent.id] || '🤖'}</span>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm md:text-base">模拟任务</h3>
                <p className="text-xs md:text-sm text-gray-500">{agent.name}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>
        
        <div className="p-4 md:p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">任务描述</label>
            <input
              type="text"
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder="输入模拟任务内容..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent text-sm md:text-base"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              持续时间: {duration}秒
            </label>
            <input
              type="range"
              min="5"
              max="60"
              value={duration}
              onChange={e => setDuration(parseInt(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>5秒</span>
              <span>60秒</span>
            </div>
          </div>
          
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => { onStart(task, duration); onClose(); }}
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white py-3 rounded-xl font-medium text-sm"
            >
              <Play className="w-4 h-4" />
              开始模拟
            </button>
            <button
              onClick={onClose}
              className="px-4 md:px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium text-sm"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LogModal({ agent, onClose }: LogModalProps) {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 3000);
    return () => clearInterval(interval);
  }, [agent.id]);

  async function loadLogs() {
    try {
      const res = await fetch(`/api/v1/agents/${agent.id}/logs`);
      if (res.ok) {
        setLogs(await res.json());
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoading(false);
    }
  }

  const ACTION_CONFIG: Record<string, { color: string; label: string }> = {
    started: { color: 'bg-blue-100 text-blue-700', label: '开始' },
    completed: { color: 'bg-emerald-100 text-emerald-700', label: '完成' },
    failed: { color: 'bg-red-100 text-red-700', label: '失败' },
    message: { color: 'bg-gray-100 text-gray-700', label: '消息' },
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl animate-slide-in overflow-hidden max-h-[85vh] flex flex-col">
        <div className="px-4 md:px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{ALL_AGENT_EMOJIS[agent.id] || '🤖'}</span>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm md:text-base">{agent.name} 活动日志</h3>
                <p className="text-xs md:text-sm text-gray-500">
                  {agent.status === 'working' ? (
                    <span className="flex items-center gap-1 text-emerald-600">
                      <Activity className="w-3 h-3 animate-pulse" />
                      {agent.current_task}
                    </span>
                  ) : (
                    '当前空闲'
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 md:gap-2">
              <button 
                onClick={loadLogs}
                className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {loading ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">暂无活动日志</p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.map(log => {
                const config = ACTION_CONFIG[log.action] || ACTION_CONFIG.message;
                return (
                  <div key={log.id} className="flex gap-2 md:gap-3 p-3 md:p-4 bg-gray-50 rounded-xl">
                    <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap h-fit ${config.color}`}>
                      {config.label}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-900 text-sm md:text-base break-words">{log.message}</p>
                      {log.details && (
                        <p className="text-xs text-gray-500 mt-1 font-mono break-all">{log.details}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(log.created_at).toLocaleString('zh-CN')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AgentStatus({ agents }: Props) {
  const workingCount = agents.filter(a => a.status === 'working').length;
  const totalTasks = agents.reduce((sum, a) => sum + a.total_tasks, 0);
  const idleCount = agents.length - workingCount;
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [showSimulate, setShowSimulate] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  async function handleSimulate(task: string, duration: number) {
    if (!selectedAgent) return;
    try {
      await fetch(`/api/v1/agents/${selectedAgent.id}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task, duration_seconds: duration }),
      });
    } catch (err) {
      console.error('Failed to simulate:', err);
    }
  }

  return (
    <div className="space-y-4 md:space-y-6 animate-fade-in">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl md:rounded-2xl p-5 md:p-6 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-24 md:w-32 h-24 md:h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex items-center justify-between">
            <div>
              <Bot className="w-8 h-8 md:w-10 md:h-10 mb-2 md:mb-4 opacity-80" />
              <div className="text-3xl md:text-4xl font-bold mb-0.5 md:mb-1">{agents.length}</div>
              <div className="text-indigo-100 text-sm md:text-base">总 Agent 数</div>
            </div>
          </div>
        </div>
        
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl md:rounded-2xl p-5 md:p-6 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-24 md:w-32 h-24 md:h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex items-center justify-between">
            <div>
              <Zap className="w-8 h-8 md:w-10 md:h-10 mb-2 md:mb-4 opacity-80" />
              <div className="text-3xl md:text-4xl font-bold mb-0.5 md:mb-1">{workingCount}</div>
              <div className="text-emerald-100 text-sm md:text-base">正在工作中</div>
            </div>
          </div>
        </div>
        
        <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl md:rounded-2xl p-5 md:p-6 text-white shadow-xl">
          <div className="absolute top-0 right-0 w-24 md:w-32 h-24 md:h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="flex items-center justify-between">
            <div>
              <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10 mb-2 md:mb-4 opacity-80" />
              <div className="text-3xl md:text-4xl font-bold mb-0.5 md:mb-1">{totalTasks}</div>
              <div className="text-amber-100 text-sm md:text-base">已完成任务</div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="bg-white rounded-xl md:rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3 md:mb-4">
          <h3 className="font-semibold text-gray-900 text-sm md:text-base">Agent 实时状态</h3>
          <div className="flex items-center gap-3 md:gap-4 text-xs md:text-sm">
            <span className="flex items-center gap-1 md:gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              工作: {workingCount}
            </span>
            <span className="flex items-center gap-1 md:gap-1.5">
              <span className="w-2 h-2 rounded-full bg-gray-300"></span>
              空闲: {idleCount}
            </span>
          </div>
        </div>
        
        <div className="flex h-2 md:h-3 rounded-full overflow-hidden bg-gray-100">
          {workingCount > 0 && (
            <div 
              className="bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500"
              style={{ width: `${(workingCount / agents.length) * 100}%` }}
            />
          )}
          {idleCount > 0 && (
            <div 
              className="bg-gray-300"
              style={{ width: `${(idleCount / agents.length) * 100}%` }}
            />
          )}
        </div>
        <p className="text-xs text-gray-400 mt-2">每5秒自动同步OpenClaw Gateway状态</p>
      </div>

      {/* Agent Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {agents.map((agent, index) => (
          <div
            key={agent.id}
            className="group bg-white rounded-xl md:rounded-2xl shadow-sm border border-gray-100 overflow-hidden card-hover animate-fade-in active:scale-[0.98] transition-transform"
            style={{ animationDelay: `${index * 50}ms` }}
            onClick={() => { setSelectedAgent(agent); setShowLogs(true); }}
          >
            <div className={`h-1.5 md:h-2 ${
              agent.status === 'working' 
                ? 'bg-gradient-to-r from-emerald-400 to-teal-500' 
                : 'bg-gray-200'
            }`} />
            
            <div className="p-3 md:p-5">
              <div className="flex items-start justify-between mb-2 md:mb-4">
                <div className="text-2xl md:text-4xl">{ALL_AGENT_EMOJIS[agent.id] || '🤖'}</div>
                <div className={`flex items-center gap-1 px-2 py-0.5 md:px-2.5 md:py-1 rounded-full text-[10px] md:text-xs font-medium ${
                  agent.status === 'working' 
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {agent.status === 'working' ? (
                    <>
                      <Activity className="w-2 h-2 md:w-3 md:h-3 animate-pulse" />
                      工作
                    </>
                  ) : (
                    <>
                      <Clock className="w-2 h-2 md:w-3 md:h-3" />
                      空闲
                    </>
                  )}
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-900 text-sm md:text-base mb-0.5">{agent.name}</h4>
                <p className="text-[10px] md:text-xs text-gray-500 font-mono truncate">{agent.id}</p>
              </div>
              
              <div className="mt-2 md:mt-4 pt-2 md:pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs md:text-sm">
                  <span className="text-gray-500">完成</span>
                  <span className="font-semibold text-gray-900">{agent.total_tasks}</span>
                </div>
              </div>
              
              {agent.current_task && (
                <div className="mt-2 md:mt-3 p-1.5 md:p-2 bg-emerald-50 rounded-lg">
                  <p className="text-[10px] md:text-xs text-emerald-700 truncate">
                    <span className="font-medium">当前：</span>
                    {agent.current_task}
                  </p>
                </div>
              )}
              
              {agent.last_active_at && (
                <div className="mt-2 text-[10px] text-gray-400">
                  最近: {new Date(agent.last_active_at).toLocaleString('zh-CN')}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modals */}
      {showSimulate && selectedAgent && (
        <SimulateModal
          agent={selectedAgent}
          onClose={() => { setShowSimulate(false); setSelectedAgent(null); }}
          onStart={handleSimulate}
        />
      )}
      
      {showLogs && selectedAgent && (
        <LogModal
          agent={selectedAgent}
          onClose={() => { setShowLogs(false); setSelectedAgent(null); }}
        />
      )}
    </div>
  );
}
