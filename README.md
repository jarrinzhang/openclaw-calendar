# OpenClaw 任务日历

一个现代化的任务日历系统，支持多Agent协作和实时状态监控。

## 功能特性

- 📅 **任务日历** - 可视化任务时间线，支持月/周/日视图
- 🤖 **Agent状态监控** - 实时查看子Agent工作状态
- 📝 **任务管理** - 创建、编辑、删除定时任务
- 📱 **响应式设计** - 完美适配手机和桌面端
- 🔗 **OpenClaw集成** - 与OpenClaw Gateway实时同步

## 技术栈

### 前端
- React 18 + TypeScript
- Vite
- Tailwind CSS
- React Big Calendar
- Lucide Icons

### 后端
- Node.js + Express
- TypeScript
- SQLite (better-sqlite3)
- node-cron

## 快速开始

```bash
# 安装依赖
cd backend && npm install
cd ../frontend && npm install

# 启动后端 (端口 3200)
cd backend && npm run dev

# 启动前端 (端口 3201)
cd frontend && npm run dev

# 构建生产版本
cd frontend && npm run build
```

## 项目结构

```
openclaw-calendar/
├── frontend/           # React 前端
│   ├── src/
│   │   ├── api/       # API 调用
│   │   ├── components/ # React 组件
│   │   └── types/     # TypeScript 类型
│   └── dist/          # 构建输出
│
└── backend/            # Node.js 后端
    ├── src/
    │   ├── routes/    # API 路由
    │   ├── db/        # 数据库
    │   └── utils/     # 工具函数
    └── data/          # SQLite 数据库文件
```

## API 接口

### 任务管理
- `GET /api/v1/tasks` - 获取所有任务
- `POST /api/v1/tasks` - 创建任务
- `PUT /api/v1/tasks/:id` - 更新任务
- `DELETE /api/v1/tasks/:id` - 删除任务

### Agent状态
- `GET /api/v1/agents` - 获取所有Agent状态
- `GET /api/v1/agents/:id/logs` - 获取Agent日志

## 许可证

MIT
