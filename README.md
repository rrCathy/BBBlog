# BBBlog · 个人博客系统

《软件工程-敏捷DevOps开发方法》大作业项目。基于 Next.js 的个人博客：登录、发表文章（富文本）、评论（含审核）、归档与标签，一条 `docker compose up` 即可部署。

## 功能清单（对应 12 个 Story · 3 个迭代）

| 迭代 | Story | 功能 |
|---|---|---|
| 迭代1 | S01 | 账号密码登录（含注册） |
| 迭代1 | S02 | 文章列表展示 |
| 迭代1 | S03 | 发表文章（TipTap 富文本编辑器，支持插图上传） |
| 迭代1 | S04 | 文章详情浏览 |
| 迭代2 | S05 | 手机号验证码登录（Mock 模式） |
| 迭代2 | S06 | 微信授权登录（Mock 模式，可配置真实凭据） |
| 迭代2 | S07 | 发表评论（需登录，落库待审核） |
| 迭代2 | S08 | 评论列表展示 |
| 迭代3 | S09 | 管理员登录与鉴权 |
| 迭代3 | S10 | 文章管理（编辑/删除） |
| 迭代3 | S11 | 评论管理（审核通过/拒绝/删除） |
| 迭代3 | S12 | 归档与标签分类 |

## 技术栈

- **框架**：Next.js 16（App Router，TypeScript）——前后端一体，单进程单端口
- **数据库**：SQLite 内置于 Node 24（node:sqlite）——零原生依赖、零配置文件库，无需安装数据库服务
- **样式**：Tailwind CSS 4——极简主义设计
- **富文本**：TipTap（无头编辑器）；服务端 sanitize-html 白名单清洗防 XSS
- **认证**：scrypt 加盐哈希（node:crypto）+ SQLite 会话表 + httpOnly Cookie
- **测试**：Vitest；**CI**：GitHub Actions（lint / test / build）
- **部署**：Docker 多阶段构建 + docker compose

## 快速开始（本地开发）

```bash
npm install
npm run dev        # http://localhost:3000
```

生产模式：

```bash
npm run build
npm start
```

## Docker 部署（任何有 Docker 的机器）

```bash
docker compose up -d --build
# 访问 http://localhost:3000
```

数据（SQLite 数据库 + 上传图片）持久化在 `./data` 目录。

## 华为云 ECS 一键部署

前提：已购买 Ubuntu 弹性云服务器 ECS，安全组放行 3000 端口。

```bash
# 1. 安装 Docker（已装可跳过）
curl -fsSL https://get.docker.com | bash

# 2. 拉取代码
git clone https://github.com/rrCathy/BBBlog.git && cd BBBlog

# 3. 构建并启动
docker compose up -d --build

# 浏览器访问 http://<ECS公网IP>:3000
```

更新版本：`git pull && docker compose up -d --build`。

## 环境变量

复制 `.env.example` 为 `.env`（或由 docker-compose.yml 注入）：

| 变量 | 默认 | 说明 |
|---|---|---|
| `SESSION_DAYS` | `7` | 会话有效期（天） |
| `ADMIN_USERNAME` | `admin` | 种子管理员用户名（users 表为空时创建） |
| `ADMIN_PASSWORD` | `admin123` | 种子管理员密码 |
| `MOCK_SMS` | `true` | 验证码 Mock：`true` 时验证码直接在响应与日志中返回 |
| `MOCK_WECHAT` | `true` | 微信 Mock：`true` 时走模拟扫码授权 |
| `WECHAT_APPID` / `WECHAT_SECRET` | 空 | 配置后微信登录走真实 OAuth 流程 |
| `DATA_DIR` | `./data` | SQLite 数据库与上传文件目录 |

## 默认账号

首次启动自动创建管理员：`admin` / `admin123`（进入后台 `/admin`）。普通用户通过登录页注册或验证码登录自动建号。

## 登录方式说明（课程演示场景）

- **账号密码**：注册后直接登录。
- **手机验证码**：`MOCK_SMS=true` 时，接口响应和后端日志会直接给出 6 位验证码（模拟短信），5 分钟有效、同号 60 秒限频。接入真实短信服务商只需实现 `src/lib/sms.ts` 的 provider 接口。
- **微信登录**：`MOCK_WECHAT=true` 时展示模拟扫码确认页（以演示身份登录）。配置 `WECHAT_APPID`/`WECHAT_SECRET` 后自动切换为真实微信开放平台 OAuth2 流程。

## 项目结构

```
src/
├── app/                  # 页面（App Router）
│   ├── page.tsx          # 首页：文章列表
│   ├── article/[id]/     # 文章详情 + 评论
│   ├── login/            # 登录（三种方式）
│   ├── write/            # 富文本写作/编辑
│   ├── archive/          # 按月归档
│   ├── admin/            # 管理后台（文章/评论）
│   └── api/              # REST API（认证/文章/评论/上传）
├── components/           # UI 组件（导航/编辑器/评论区…）
├── db/                   # SQLite 建表与连接
├── lib/                  # 认证、数据访问、清洗、短信/微信服务
tests/                    # Vitest 单元 + 集成测试
docs/                     # CodeArts 对接指南、项目规划
```

## 开发约定（敏捷过程）

- 分支模型：`main` 为稳定分支，禁止直接提交；每个迭代在 `feat/iter-*` 功能分支上开发，经合并请求（GitHub PR / CodeArts MR）合入 `main`。
- 提交粒度：一个 Story 一个提交（`feat(S01): 账号密码登录`）。
- 代码同步：双仓双推——`git push` 同时推送到 GitHub（origin）与 CodeArts Repo，配置方法见 [docs/codearts-guide.md](docs/codearts-guide.md)。
- CodeArts 平台侧（代码检查/编译构建/持续集成/部署/流水线）的配置步骤：[docs/codearts-guide.md](docs/codearts-guide.md)。

## 常用命令

```bash
npm run dev      # 开发
npm run lint     # ESLint 检查
npm test         # Vitest 测试
npm run build    # 生产构建
docker compose up -d --build   # 容器部署
```
