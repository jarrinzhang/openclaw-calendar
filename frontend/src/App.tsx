import { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { fetchTasks, fetchAgents } from './api';
import type { Task, Agent, CalendarEvent, TaskType } from './types';
import { TASK_TYPE_LABELS } from './types';
import AgentStatus from './components/AgentStatus';
import TaskModal from './components/TaskModal';
import { 
  CalendarDays, 
  Users, 
  Plus, 
  Bell, 
  Bot, 
  MessageSquare, 
  Database,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Menu,
  X
} from 'lucide-react';

const locales = { 'zh-CN': zhCN };
const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales });

const TASK_ICONS: Record<TaskType, React.ReactNode> = {
  notification: <Bell className="w-4 h-4" />,
  ai_task: <Bot className="w-4 h-4" />,
  message: <MessageSquare className="w-4 h-4" />,
  data_task: <Database className="w-4 h-4" />,
};

const STATUS_CONFIG: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  pending: { color: 'bg-amber-100 text-amber-700 border-amber-200', icon: <Clock className="w-3 h-3" />, label: '待执行' },
  running: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: <Loader2 className="w-3 h-3 animate-spin" />, label: '执行中' },
  completed: { color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: <CheckCircle2 className="w-3 h-3" />, label: '已完成' },
  failed: { color: 'bg-red-100 text-red-700 border-red-200', icon: <AlertCircle className="w-3 h-3" />, label: '失败' },
  cancelled: { color: 'bg-gray-100 text-gray-700 border-gray-200', icon: <AlertCircle className="w-3 h-3" />, label: '已取消' },
};

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [view, setView] = useState<'calendar' | 'agents'>('calendar');
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showTaskList, setShowTaskList] = useState(false);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const calendarEvents: CalendarEvent[] = tasks
      .filter(t => t.execute_at || t.next_run_at)
      .map(task => ({
        id: task.id,
        title: task.title,
        start: new Date(task.execute_at || task.next_run_at || ''),
        end: new Date(task.execute_at || task.next_run_at || ''),
        type: task.task_type,
        status: task.status,
        description: task.description,
      }));
    setEvents(calendarEvents);
  }, [tasks]);

  async function loadData() {
    try {
      const [tasksData, agentsData] = await Promise.all([fetchTasks(), fetchAgents()]);
      setTasks(tasksData);
      setAgents(agentsData);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleSelectEvent(event: CalendarEvent) {
    const task = tasks.find(t => t.id === event.id);
    if (task) {
      setSelectedTask(task);
      setShowModal(true);
    }
  }

  function eventStyleGetter(event: CalendarEvent) {
    const colors: Record<string, string> = {
      notification: '#f59e0b',
      ai_task: '#8b5cf6',
      message: '#3b82f6',
      data_task: '#10b981',
    };
    return {
      style: {
        backgroundColor: colors[event.type] || '#6b7280',
        borderRadius: '8px',
        color: '#fff',
        border: 'none',
        fontWeight: 500,
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      },
    };
  }

  const pendingCount = tasks.filter(t => t.status === 'pending').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const workingAgents = agents.filter(a => a.status === 'working').length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-4 md:pb-8">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 md:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-200">
                <CalendarDays className="w-5 h-5 md:w-6 md:h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg md:text-2xl font-bold gradient-text">任务日历</h1>
                <p className="text-xs text-gray-500 hidden md:block">智能任务调度 · 多Agent协作</p>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-3">
              <div className="flex bg-gray-100 p-1 rounded-xl">
                <button
                  onClick={() => setView('calendar')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    view === 'calendar' 
                      ? 'bg-white text-indigo-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <CalendarDays className="w-4 h-4" />
                  日历
                </button>
                <button
                  onClick={() => setView('agents')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                    view === 'agents' 
                      ? 'bg-white text-indigo-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Agent
                </button>
              </div>
              
              <button
                onClick={() => { setSelectedTask(null); setShowModal(true); }}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium shadow-lg shadow-indigo-200 hover:shadow-xl transition-all"
              >
                <Plus className="w-4 h-4" />
                新建
              </button>
            </div>

            {/* Mobile Menu Button */}
            <div className="flex md:hidden items-center gap-2">
              <button
                onClick={() => { setSelectedTask(null); setShowModal(true); }}
                className="w-10 h-10 flex items-center justify-center bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl"
              >
                <Plus className="w-5 h-5" />
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="w-10 h-10 flex items-center justify-center bg-gray-100 rounded-xl"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden mt-3 pt-3 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => { setView('calendar'); setMobileMenuOpen(false); }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium ${
                  view === 'calendar' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                日历
              </button>
              <button
                onClick={() => { setView('agents'); setMobileMenuOpen(false); }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium ${
                  view === 'agents' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'
                }`}
              >
                <Users className="w-4 h-4" />
                Agent
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6">
        {/* Stats Cards - 2x2 on mobile */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-4 md:mb-6">
          <div className="bg-white rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-gray-500 mb-0.5">总任务</p>
                <p className="text-2xl md:text-3xl font-bold text-gray-900">{tasks.length}</p>
              </div>
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-indigo-100 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 md:w-6 md:h-6 text-indigo-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-gray-500 mb-0.5">待执行</p>
                <p className="text-2xl md:text-3xl font-bold text-amber-600">{pendingCount}</p>
              </div>
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-amber-100 flex items-center justify-center">
                <Clock className="w-5 h-5 md:w-6 md:h-6 text-amber-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-gray-500 mb-0.5">已完成</p>
                <p className="text-2xl md:text-3xl font-bold text-emerald-600">{completedCount}</p>
              </div>
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6 text-emerald-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl md:rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs md:text-sm text-gray-500 mb-0.5">Agent</p>
                <p className="text-2xl md:text-3xl font-bold text-purple-600">{workingAgents}/{agents.length}</p>
              </div>
              <div className="w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl bg-purple-100 flex items-center justify-center">
                <Bot className="w-5 h-5 md:w-6 md:h-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {view === 'calendar' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
            {/* Calendar */}
            <div className="lg:col-span-2 bg-white rounded-xl md:rounded-2xl shadow-sm border border-gray-100 p-3 md:p-4" style={{ height: '450px' }}>
              <Calendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                onSelectEvent={handleSelectEvent}
                eventPropGetter={eventStyleGetter}
                culture="zh-CN"
                defaultView={Views.MONTH}
                messages={{
                  next: '›',
                  previous: '‹',
                  today: '今',
                  month: '月',
                  week: '周',
                  day: '日',
                }}
              />
            </div>

            {/* Task List - Desktop */}
            <div className="hidden lg:block bg-white rounded-2xl shadow-sm border border-gray-100 p-5 h-[450px] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">最近任务</h2>
                <span className="text-sm text-gray-500">{tasks.length} 个</span>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                {tasks.length === 0 ? (
                  <div className="text-center py-12">
                    <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">暂无任务</p>
                  </div>
                ) : (
                  tasks.slice(0, 8).map(task => {
                    const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
                    return (
                      <div
                        key={task.id}
                        className="group p-4 bg-gray-50 hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 rounded-xl cursor-pointer transition-all"
                        onClick={() => { setSelectedTask(task); setShowModal(true); }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-indigo-600">{TASK_ICONS[task.task_type as TaskType]}</span>
                            <span className="font-medium text-gray-900">{task.title}</span>
                          </div>
                          <span className={`flex items-center gap-1 px-2 py-1 text-xs rounded-full ${statusConfig.color}`}>
                            {statusConfig.icon}
                            {statusConfig.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-500">
                          <span>{task.execute_at ? format(new Date(task.execute_at), 'MM-dd HH:mm') : '-'}</span>
                          <span className="px-2 py-0.5 bg-white rounded-full">{TASK_TYPE_LABELS[task.task_type as TaskType]}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Task List Button - Mobile */}
            <div className="lg:hidden">
              <button
                onClick={() => setShowTaskList(!showTaskList)}
                className="w-full py-3 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center gap-2 text-gray-700 font-medium"
              >
                <CalendarDays className="w-4 h-4" />
                {showTaskList ? '收起任务列表' : `查看任务列表 (${tasks.length})`}
              </button>
              
              {showTaskList && (
                <div className="mt-3 bg-white rounded-xl shadow-sm border border-gray-100 p-4 max-h-[400px] overflow-y-auto">
                  <div className="space-y-2">
                    {tasks.length === 0 ? (
                      <div className="text-center py-8">
                        <CalendarDays className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-gray-500 text-sm">暂无任务</p>
                      </div>
                    ) : (
                      tasks.slice(0, 10).map(task => {
                        const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.pending;
                        return (
                          <div
                            key={task.id}
                            className="p-3 bg-gray-50 rounded-lg active:bg-gray-100"
                            onClick={() => { setSelectedTask(task); setShowModal(true); setShowTaskList(false); }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-medium text-sm text-gray-900">{task.title}</span>
                              <span className={`px-2 py-0.5 text-xs rounded-full ${statusConfig.color}`}>
                                {statusConfig.label}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span>{task.execute_at ? format(new Date(task.execute_at), 'MM-dd HH:mm') : '-'}</span>
                              <span>·</span>
                              <span>{TASK_TYPE_LABELS[task.task_type as TaskType]}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <AgentStatus agents={agents} />
        )}
      </main>

      {showModal && (
        <TaskModal
          task={selectedTask}
          onClose={() => { setShowModal(false); setSelectedTask(null); }}
          onSave={async (data: Partial<Task>) => {
            const API_BASE = import.meta.env.PROD ? '/api/v1' : '/api';
            if (selectedTask) {
              await fetch(`${API_BASE}/tasks/${selectedTask.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
              });
            } else {
              await fetch(`${API_BASE}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
              });
            }
            loadData();
            setShowModal(false);
            setSelectedTask(null);
          }}
          onDelete={async () => {
            if (selectedTask) {
              const API_BASE = import.meta.env.PROD ? '/api/v1' : '/api';
              await fetch(`${API_BASE}/tasks/${selectedTask.id}`, { method: 'DELETE' });
              loadData();
              setShowModal(false);
              setSelectedTask(null);
            }
          }}
        />
      )}
    </div>
  );
}
