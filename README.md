# 寿险代理人智能陪练 H5 应用

[![Vue 3](https://img.shields.io/badge/Vue-3.4+-42b883?style=flat&logo=vue.js)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=flat&logo=vite)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.18-000000?style=flat)](https://expressjs.com/)
[![SQLite](https://img.shields.io/badge/SQLite-brightgreen?style=flat)](https://www.sqlite.org/)

寿险代理人智能陪练 H5 应用 - 帮助保险代理人通过 AI 数字人技术模拟真实客户场景，练习销售话术和沟通技巧，并利用 AI 大模型实现自动评测和即时反馈。

## 功能特性

### 代理人端
- 手机号验证码登录
- 智能陪练 - 选择客户类型和场景与 AI 数字人对话
- AI 评测报告 - 自动打分、改进建议、优势/劣势分析
- 历史记录 - 查看历史陪练记录
- 个人中心 - 修改密码、查看成长分析

### 管理员端
- 场景管理 - 配置陪练场景、审核发布
- 知识库管理 - 维护产品知识、话术规范、常见问题
- 代理人管理 - 新增/禁用账号、查看数据
- 陪练记录管理

## 项目结构

```
insuTeacher_ver20260305/
├── frontend/                 # 前端 H5 应用 (Vue 3 + Vite + Vant)
│   ├── src/
│   │   ├── views/
│   │   │   ├── agent/       # 代理人端页面
│   │   │   │   ├── Home.vue         # 首页
│   │   │   │   ├── Practice.vue     # 选择客户类型/场景
│   │   │   │   ├── PracticeStart.vue # 开始陪练
│   │   │   │   ├── Report.vue        # 评测报告
│   │   │   │   ├── History.vue      # 历史记录
│   │   │   │   ├── Growth.vue        # 成长分析
│   │   │   │   └── Profile.vue      # 个人中心
│   │   │   ├── admin/       # 管理员端页面
│   │   │   │   ├── Home.vue         # 管理首页
│   │   │   │   ├── ScenarioManage.vue # 场景管理
│   │   │   │   ├── KnowledgeManage.vue # 知识库管理
│   │   │   │   ├── AgentsManage.vue  # 代理人管理
│   │   │   │   └── TrainingManage.vue # 陪练记录
│   │   │   └── common/      # 公共页面
│   │   │       └── Login.vue         # 登录页
│   │   ├── api/             # API 接口
│   │   ├── router/          # 路由配置
│   │   └── utils/           # 工具函数
│   └── package.json
│
├── backend/                  # 后端 API (Express + SQLite)
│   ├── routes/              # API 路由
│   │   ├── auth.js         # 认证接口
│   │   ├── user.js         # 用户接口
│   │   ├── customer.js     # 客户类型
│   │   ├── scenario.js     # 场景接口
│   │   ├── knowledge.js    # 知识库接口
│   │   ├── ai.js           # AI 对话/评测
│   │   └── admin.js        # 管理接口
│   ├── config/             # 配置文件
│   │   └── db.js           # SQLite 配置
│   ├── middleware/         # 中间件
│   │   └── auth.js         # JWT 认证
│   ├── utils/              # 工具函数
│   ├── data/               # 数据目录 (SQLite 数据库)
│   └── index.js            # 入口文件
│
├── 需求分析文档-寿险代理人智能陪练H5应用.md
└── README.md
```

## 技术栈

### 前端
- Vue 3
- Vite
- Vant 4 (移动端 UI 组件库)
- Vue Router
- Axios

### 后端
- Express
- SQLite (better-sqlite3)
- JWT (身份认证)
- bcryptjs (密码加密)

### AI 服务
- MiniMax API (AI 大模型)

## 快速开始

### 环境要求
- Node.js >= 16
- npm >= 8

### 安装依赖

```bash
# 安装前端依赖
cd frontend
npm install

# 安装后端依赖
cd ../backend
npm install
```

### 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
# 数据库配置 (可选，如使用 MySQL)
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=insu_teacher

# JWT 密钥
JWT_SECRET=your-secret-key

# 服务端口
PORT=8080

# AI 服务配置
ANTHROPIC_AUTH_TOKEN=your-api-token
ANTHROPIC_BASE_URL=https://api.minimaxi.com/anthropic
ANTHROPIC_MODEL=MiniMax-M2.5
```

### 启动服务

```bash
# 启动后端 (端口 8080)
cd backend
npm start

# 启动前端开发服务器 (端口 3000)
cd frontend
npm run dev
```

### 访问应用

- 前端: http://localhost:3000
- 后端 API: http://localhost:8080
- 健康检查: http://localhost:8080/api/health

## 测试账号

| 角色 | 手机号 | 密码 |
|------|--------|------|
| 管理员 | 13800000000 | admin123 |
| 代理人 | 13800000001 | 123456 |

## 客户类型

应用内置 4 种客户类型：

| 类型 | 年龄段 | 核心特点 |
|------|--------|----------|
| 年轻职场人 | 25-35岁 | 首次了解寿险，注重性价比，疑问多 |
| 中年家庭支柱 | 35-45岁 | 有家庭责任，谨慎多疑，关注细节 |
| 老年群体 | 50-60岁 | 关注健康保障，理解能力稍弱，需反复讲解 |
| 高净值人群 | 40-50岁 | 有保险基础，关注资产传承，注重专业度 |

## 陪练场景

每个客户类型包含 5 个预设场景：
- 首次拜访
- 需求分析 / 需求了解
- 产品介绍 / 产品对比 / 产品讲解
- 异议处理 / 条款详解
- 促成签单

## 评分维度

| 维度 | 分值 | 说明 |
|------|------|------|
| 话术合规性 | 30分 | 是否符合知识库中的寿险话术规范 |
| 产品准确性 | 30分 | 是否准确传递寿险相关知识 |
| 沟通流畅度 | 20分 | 对话逻辑清晰、语气贴合场景 |
| 异议处理 | 20分 | 能否精准回应客户疑问 |

## API 接口

| 模块 | 接口路径 | 说明 |
|------|----------|------|
| 认证 | /api/auth/* | 登录、验证码 |
| 用户 | /api/user/* | 代理人信息 |
| 客户类型 | /api/customer/* | 客户类型列表 |
| 场景 | /api/scenario/* | 陪练场景 |
| 知识库 | /api/knowledge/* | 知识库管理 |
| AI | /api/ai/* | AI 对话、评测 |
| 管理 | /api/admin/* | 管理员功能 |

## 部署

### 生产构建

```bash
# 前端构建
cd frontend
npm run build

# 后端部署
# 将 backend 目录部署到服务器
# 使用 PM2 或其他进程管理器运行
pm2 start index.js
```

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 代理
    location /api {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 开发指南

### 添加新页面

1. 在 `frontend/src/views/` 下创建 Vue 组件
2. 在 `frontend/src/router/index.js` 添加路由
3. 配置页面权限（如需要）

### 添加新 API

1. 在 `backend/routes/` 下创建路由文件
2. 在 `backend/index.js` 注册路由
3. 在前端 `frontend/src/api/` 添加对应接口

### 修改数据库结构

编辑 `backend/config/db.js` 中的表结构，然后重启服务。首次启动会自动初始化数据库和初始数据。

## 许可证

MIT License
