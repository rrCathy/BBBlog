# CodeArts 平台对接指南

> 对应大作业评分环节：代码托管（开发提交 5% / 代码检查 5%）、编译构建（构建配置 6% / 持续集成 5%）、部署（主机配置 6% / 部署配置 8%）、分支合并和持续交付（分支合并 5% / 持续交付流水线 5%）。
>
> 前提：CodeArts 项目已创建（项目管理阶段完成）、华为云 ECS 已购买（Ubuntu，建议 2C4G）。

## 0. 总体架构

```
本机开发 ──git push（双仓双推）──┬──> GitHub  rrCathy/BBBlog（公开仓库）
                                └──> CodeArts Repo（作业评分平台）
                                        │
                        代码检查任务 ◄──┤ 事件触发（push / 合并请求）
                                        │
                        编译构建任务（npm：lint + test + build，产物上传发布库）
                                        │
                        部署应用（ECS 主机集群：git pull + docker compose up）
                                        │
                        流水线 = 代码检查 → 编译构建 → 部署
```

## 1. 代码托管：开发提交（5%）

### 1.1 生成 CodeArts 仓库 HTTPS 密码

1. CodeArts 页面右上角头像 → 「个人设置」→ 「代码托管」→ 「HTTPS 密码」→ 设置并记住（推送代码时输入）。

### 1.2 新建代码仓

1. 项目左侧菜单 「代码托管」（CodeArts Repo）→ 「新建仓库」。
2. 仓库名 `BBBlog`，归属当前项目，选择「普通仓库」（**不要**用"导入仓库"方式建只读镜像仓，否则无法发合并请求、无法实时触发流水线）。
3. 记下仓库 HTTPS 地址，形如 `https://codehub-xxx.devcloud.huaweicloud.com/xxx/BBBlog.git`。

### 1.3 配置本机双仓双推（一次配置，之后 push 一条命令）

```bash
cd bbblog
# origin 已指向 GitHub，再给它加第二个推送地址
git remote set-url --add --push origin git@github.com:rrCathy/BBBlog.git
git remote set-url --add --push origin <CodeArts仓库HTTPS地址>

# 验证：git remote -v 应显示 origin 有两条 pushurl
git push   # 同时推送 GitHub 与 CodeArts（CodeArts 会要求输入用户名+HTTPS密码）
```

> 也可以给 CodeArts 单独 `git remote add codearts <地址>`，每次 `git push origin main && git push codearts main`，效果相同。

## 2. 代码检查（5%）

1. 左侧菜单 「代码检查」→ 「新建任务」。
2. 代码仓选择 `BBBlog`，语言勾选 **TypeScript / JavaScript**（规则集保持默认推荐集即可）。
3. 创建后点 「立即执行」，首次检查预计几分钟；结果页可看到问题分级列表。
4. 之后每次推送/合并请求会由流水线自动触发（见第 7 节）。

## 3. 编译构建：构建配置（6%）

1. 左侧菜单 「编译构建」→ 「新建任务」→ 「图形化构建」。
2. 基本信息代码源选 「Repo」→ 选择 `BBBlog` → 默认分支 `main`。
3. 构建模板选择 **npm**（Node.js 项目），构建步骤配置：

   - **Node 版本**：选择可选的最新版本（≥22.13 或 24 更佳，可消除 EBADENGINE 警告）。
   - **构建命令**（在 npm 构建步骤的自定义命令里）：

     ```bash
     npm ci --ignore-scripts
     npm run lint
     npm test
     npm run build
     ```

   > **为什么加 `--ignore-scripts`**：本项目数据库改用 Node 内置的 `node:sqlite`（Node 24），项目**不再有任何原生依赖**（无 better-sqlite3、无 node-gyp、无需编译、无需老版 Python）。`--ignore-scripts` 保留为保险（跳过未来任何意外的安装脚本），不改变依赖安装结果。同时 Node 版本请选 ≥22.13 或 24，以消除 EBADENGINE 警告。

   - **上传软件包到软件发布库**步骤：包名 `bbblog.tar.gz`，**构建包路径填 `./bbblog.tar.gz`**（模板默认的 `/dist/*` 会因找不到文件报 `DEV.CB.022001`）。构建前先在命令末尾追加打包：

     ```bash
     tar czf bbblog.tar.gz .next/standalone .next/static public Dockerfile docker-compose.yml docs
     ```

4. 点 「保存并执行」，首次构建成功后可在 「发布库」看到软件包。

### 3.1 进阶备选：容器镜像方式

若想以镜像交付，可改用模板 **DevStar-Npm-容器构建**（npm 构建 → Dockerfile 制作镜像 → 推送 SWR 容器镜像仓库），部署阶段改为 `docker pull` 镜像启动。本文档主线仍用"软件包 + ECS 上 compose 构建"方式（配置最少、效果等同）。

## 4. 编译构建：持续集成（5%）

1. 打开第 3 节的构建任务 → 「设置」→ 「执行计划 / 持续集成」。
2. 开启 **「代码提交触发执行」**，选择仓库 `BBBlog`、分支 `main`。
3. 验证：向 main 推送一次代码，构建任务会自动排队执行（流水线驱动时可关闭此开关，由流水线统一编排，见第 7 节）。

## 5. 部署：主机配置（6%）

1. 左侧菜单 「部署」→ 「目标主机」→ 「新建主机组」，名称如 `ecs-blog`。
2. 「添加主机」→ 选择已购 ECS（需在同一 VPC 或已授权），认证方式选 **密钥对**（购买 ECS 时绑定的密钥对私钥文件本机留存）。
3. 授信验证通过后，主机状态显示「可用」。
4. ECS 安全组放行 **3000** 端口（入方向 TCP）。

### 5.1 ECS 环境准备（一次性，SSH 登录 ECS 执行）

```bash
curl -fsSL https://get.docker.com | bash          # 安装 Docker + compose 插件
mkdir -p /opt/bbblog
# 首次克隆代码仓（HTTPS 方式，输入 1.1 的用户名/HTTPS密码；选择保存凭据）
git clone <CodeArts仓库HTTPS地址> /opt/bbblog
```

## 6. 部署：部署配置（8%）

1. 左侧菜单 「部署」→ 「应用管理」→ 「新建部署应用」，名称如 `bbblog-deploy`。
2. 关联主机组 `ecs-blog`。
3. 部署步骤（模板选 「空白模板」，添加自定义「执行 Shell」步骤）：

   ```bash
   cd /opt/bbblog
   git pull
   docker compose up -d --build
   sleep 5
   curl -f http://localhost:3000/ > /dev/null && echo "健康检查通过"
   ```

4. 点 「保存并执行」部署一次，浏览器访问 `http://<ECS公网IP>:3000` 验证。

## 7. 分支合并和持续交付

### 7.1 分支合并（5%，难度标记"难"）

1. 保护主分支：CodeArts Repo `BBBlog` → 「设置」→ 「分支保护」→ 保护 `main`，禁止直推、合并请求需审核。（GitHub 仓库同步在 Settings → Branches 配置 protection。）
2. 日常开发流程：

   ```bash
   git checkout -b feat/iter-1-core        # 从 main 切功能分支
   # ...开发，按 Story 提交 feat(S01) ... feat(S04)
   git push                                 # 双仓同时推送功能分支
   ```

3. CodeArts Repo → 「合并请求」→ 「新建」，源分支 `feat/iter-1-core` → 目标分支 `main`，填写标题描述 → 合并。
4. GitHub 同步开 Pull Request 并合并（两平台出现对应的合并记录）。

### 7.2 持续交付流水线（5%）

1. 左侧菜单 「流水线」→ 「新建流水线」，空白模板，名称 `bbblog-cicd`。
2. 关联仓库 `BBBlog`，默认分支 `main`。
3. 编排三个阶段：
   - **代码检查**：关联第 2 节检查任务；
   - **编译构建**：关联第 3 节构建任务；
   - **部署**：关联第 6 节部署应用。
4. 「触发设置」→ 「事件触发」：勾选 **代码提交事件（main）** 与 **合并请求事件（合并）**；再加一个「定时任务」（如每日一次）兜底。
5. 「保存并执行」一次，观察三阶段依次通过；之后每次合并请求合入 main 自动触发完整交付。

## 8. 评分项验收对照表

| 评分项 | 平台证据 | 建议截图 |
|---|---|---|
| 开发提交 5% | CodeArts Repo 提交历史、双仓同步 | 代码托管仓库首页 |
| 代码检查 5% | 检查任务执行结果 | 检查结果总览页 |
| 构建配置 6% | 构建任务步骤 + 发布库软件包 | 构建任务详情 |
| 持续集成 5% | 构建任务执行计划/自动触发记录 | 构建历史列表 |
| 主机配置 6% | 主机集群中 ECS「可用」状态 | 主机组页面 |
| 部署配置 8% | 部署应用步骤 + 执行成功记录 | 部署执行日志 |
| 分支合并 5% | 合并请求列表（功能分支→main） | 合并请求详情 |
| 流水线 5% | 流水线编排图 + 执行记录 | 流水线详情页 |

## 9. 附：GitHub 单仓直连方案（备选知识，本项目未采用）

CodeArts 也可不建自有仓、直接对接 GitHub：

- **Repo**：「新建仓库」→「导入仓库」→ GitHub（OAuth 服务扩展点或 PAT 授权）；勾选「定时同步」后成为**只读镜像仓**（24 小时同步一次，不能发合并请求）。
- **构建**：构建任务代码源可直接选 **GitHub**（需新建 GitHub 服务扩展点，OAuth 或 AccessToken 认证）。
- **流水线**：事件触发只监听 CodeArts 自有代码托管仓；若代码只在 GitHub，可通过流水线的 **Webhook 触发**地址（任意第三方 POST 调用即触发），在 GitHub Actions 里 `curl` 该地址实现实时触发。

局限：镜像仓只读导致合并请求记录只能留在 GitHub；镜像内容滞后 24 小时；多一层 Webhook 桥接。因此本项目采用第 1 节的**双仓双推**方案，六个评分环节在 CodeArts 上均有实时、原生证据。
