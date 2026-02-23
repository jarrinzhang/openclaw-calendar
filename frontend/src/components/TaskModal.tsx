import { useState } from 'react';
import type { Task, TaskType } from '../types';
import { 
  X, 
  Bell, 
  Bot, 
  MessageSquare, 
  Database,
  Calendar,
  Clock,
  FileText,
  Trash2,
  Save
} from 'lucide-react';

interface Props {
  task: Task | null;
  onClose: () => void;
  onSave: (data: Partial<Task>) => Promise<void>;
  onDelete?: () => Promise<void>;
}

const TASK_TYPES: { value: TaskType; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'notification', label: '提醒通知', icon: <Bell className="w-4 h-4" />, color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { value: 'ai_task', label: 'AI任务', icon: <Bot className="w-4 h-4" />, color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { value: 'message', label: '消息推送', icon: <MessageSquare className="w-4 h-4" />, color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { value: 'data_task', label: '数据任务', icon: <Database className="w-4 h-4" />, color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
];

export default function TaskModal({ task, onClose, onSave, onDelete }: Props) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [taskType, setTaskType] = useState<TaskType>(task?.task_type || 'notification');
  const [executeAt, setExecuteAt] = useState(
    task?.execute_at ? task.execute_at.slice(0, 16) : ''
  );
  const [cronExpression, setCronExpression] = useState(task?.cron_expression || '');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await onSave({
        title,
        description,
        task_type: taskType,
        execute_at: executeAt ? new Date(executeAt).toISOString() : undefined,
        cron_expression: cronExpression || undefined,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
      <div className="bg-white rounded-2xl md:rounded-3xl shadow-2xl w-full max-w-lg mx-0 md:mx-4 animate-slide-in overflow-hidden max-h-[90vh] md:max-h-none flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">
                {task ? '编辑任务' : '创建新任务'}
              </h2>
            </div>
            <button 
              onClick={onClose} 
              className="w-8 h-8 rounded-lg bg-white hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4 md:space-y-5 overflow-y-auto flex-1">
          {/* Title */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4 text-gray-400" />
              任务名称
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              placeholder="输入任务名称..."
              required
            />
          </div>

          {/* Task Type */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Bot className="w-4 h-4 text-gray-400" />
              任务类型
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TASK_TYPES.map(type => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setTaskType(type.value)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all ${
                    taskType === type.value
                      ? `${type.color} border-current`
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {type.icon}
                  <span className="font-medium">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Execute Time */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              执行时间
            </label>
            <input
              type="datetime-local"
              value={executeAt}
              onChange={e => setExecuteAt(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Cron Expression */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <Clock className="w-4 h-4 text-gray-400" />
              周期规则 (Cron)
            </label>
            <input
              type="text"
              value={cronExpression}
              onChange={e => setCronExpression(e.target.value)}
              placeholder="0 9 * * * (每天9点执行)"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm"
            />
            <p className="mt-1.5 text-xs text-gray-500">
              格式: 分 时 日 月 周，如 "0 9 * * *" 表示每天9点
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4 text-gray-400" />
              任务描述
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
              placeholder="描述任务的具体内容..."
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading || !title}
              className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-3 rounded-xl font-medium shadow-lg shadow-indigo-200 hover:shadow-xl hover:shadow-indigo-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  保存任务
                </>
              )}
            </button>
            
            {task && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="flex items-center gap-2 px-5 py-3 bg-red-50 text-red-600 rounded-xl font-medium hover:bg-red-100 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                删除
              </button>
            )}
            
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
