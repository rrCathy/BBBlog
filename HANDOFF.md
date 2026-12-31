# BBBlog 项目交接总结（给下一个 agent / 人类协作）

## 一、项目现状：代码开发全部完成，验收全绿

- 技术栈：Next.js 16.5（App Router）+ TypeScript + Tailwind 4 + Vitest 5 + TipTap（React）+ node:sqlite（Node 24 内置 SQLite）。
- src/db/index.ts：DatabaseSync(path, { timeout: 10000 })，无原生依赖。
- 测试：75 个 Vitest 全过；lint 干净；npm run build（--webpack）通过。
- Docker：docker compose up -d --build 可起（node:24-alpine），容器 localhost:3000，数据在 ./data，种子管理员 admin/admin123。
- 双仓双推：origin 的 pushurl 有 GitHub（SSH）+ CodeArts（HTTPS）两个目标，一条 git push 同时推两个平台。

## 二、CodeArts 构建最后的卡，已解决

失败链：better-sqlite3 无预编译匹配 → node-gyp 编译 → Python 3.7 报 SyntaxError；改 --ignore-scripts 后 → 预编译在旧 glibc 下加载失败（GLIBC_2.29）→ 彻底换 node:sqlite。随后 next build 的 Turbopack 也因同原因失败（SWC 原生绑定需要 glibc≥2.29）—— 根治是统一改用 Webpack 构建（next build --webpack），Tailwind 由 postcss.config.mjs（@tailwindcss/postcss）处理。结果：构建命令四行（npm ci --ignore-scripts → npm run lint → npm test → npm run build）+ 末尾 tar czf bbblog.tar.gz .next/standalone .next/static public Dockerfile docker-compose.yml docs 全部绿。上传软件包步骤的「构建包路径」已正确设成 ./bbblog.tar.gz（已同步进 docs/codearts-guide.md）。

## 三、CodeArts 平台还剩的手动配置（按 bbblog/docs/codearts-guide.md）

1. 代码检查任务（代码仓 BBBlog，语言 TypeScript/JS）。
2. 编译构建任务（npm 模板，构建命令即上四行；上传包路径已改 ./bbblog.tar.gz）+ 打开「持续集成」开关。
3. 主机集群/部署：需先在华为云买 ECS（清单见第五节）；创建部署应用，shell 步骤为 cd /opt/bbblog && git pull && docker compose up -d --build。
4. 流水线：代码检查 → 编译构建 → 部署，事件触发。
5. GitHub 分支保护（main 禁止直推，功能分支+PR 已遵守）。

## 四、华为云资源清单（尚未购买，按之前规划）

- VPC bbblog-vpc（网段 192.168.0.0/16，北京四）；安全组放行 22/3000。
- ECS 按需计费 s6.medium.2（2vCPU/4GB）Ubuntu 22.04，系统盘 40GB 高IO，密钥对登录，EIP 按流量。
- RDS 可选——博客用 SQLite，技术上不需要；报告若硬性要求截图，可按需买最便宜 MySQL 单机款、截图后释放。

## 五、关键文件与事实

- 代码仓：D:\exper\bigwork\bbblog；分支：main、chore/bootstrap、feat/iter-1-core（S01-S04）、feat/iter-2-interaction（S05-S08）、feat/iter-3-admin（S09-S12）、fix/codearts-build、refactor/node-sqlite、fix/webpack-build、docs/fix-codearts-build-note——全部已在 GitHub 和 CodeArts 推送。
- 关键文件：src/db/index.ts、src/lib/auth.ts（scrypt、会话 cookie bb_session、requireAdmin）、src/lib/sanitize.ts（XSS 白名单）、src/app/api/**、src/components/（TopNav、Editor/TipTap、CommentForm/CommentList 等）、postcss.config.mjs、next.config.ts（standalone + turbopack.root）、Dockerfile、docker-compose.yml、.github/workflows/ci.yml、.env.example、README、docs/codearts-guide.md。
- 功能约定：评论默认 pending，管理员审核后才公开可见；验证码/微信登录在 Mock 模式下验证码出现在响应/UI（演示模式开关 MOCK_SMS/MOCK_WECHAT，默认 true）；微信 mock 登录名为「微信演示用户」；注册在密码登录页内（无独立注册故事）。
- GitHub MCP token 已失效（401）—— git 操作走 shell；MR 链接可在 CodeArts（如 .../newmerge?branchName=...）。
- AGENTS.md（bbblog 根）是 Next 16 自动生成的 agent 规则块，按说明应随工作提交保留。

## 六、报告（剩余 40% 分值，未写）

写「过程总结（25%）」时可用素材：12 Story / 3 迭代、双仓双推、--ignore-scripts 解决 Python 3.7 问题、node:sqlite 替换、Turbopack→Webpack 换版、上传包路径坑（/dist/* → ./bbblog.tar.gz）；「思考与建议（15%）」核心观点：native 依赖在 CI 受限环境反复失败→选 Node 内置模块；Turbopack 不能跑旧 glibc→统一 webpack；以及 auth/XSS 相关（scrypt 会话、sanitize-html 白名单）的设计取舍（此前已输出过《人工审查请求单》）。
