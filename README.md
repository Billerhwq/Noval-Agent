# 长篇小说创作 Agent

React + Vite 前端与 NestJS API。Phase 1 已形成从注册登录、创建作品到组织目录、写作保存、版本恢复和故事资料管理的完整闭环。

## 目录

```text
src/                 React 前端
apps/api/src/        NestJS API
apps/api/prisma/     Prisma ORM 模型
apps/api/sql/        可独立执行的 PostgreSQL SQL
.github/workflows/   CI
```

项目不包含 Docker 部署，也不会自动创建数据库。

## 数据库

要求 PostgreSQL 14 或更高版本。先自行创建空数据库，再依次执行：

```powershell
psql "postgresql://USER:PASSWORD@HOST:5432/DATABASE" -f apps/api/sql/phase0.sql
psql "postgresql://USER:PASSWORD@HOST:5432/DATABASE" -f apps/api/sql/phase1.sql
```

SQL 文件：[apps/api/sql/phase0.sql](apps/api/sql/phase0.sql)、[apps/api/sql/phase1.sql](apps/api/sql/phase1.sql)

它会创建以下对象：

- 用户与 Argon2id 密码哈希字段
- 创作空间和 membership
- 作品及其 workspace 归属
- 可轮换的刷新会话
- 敏感操作审计日志
- 分部、章节、场景与场景计划
- 不可变正文修订、当前版本指针和幂等保存键
- 人物、地点、物件、规则与故事线索
- 外键、唯一约束和租户查询索引

SQL 可重复执行。后端不会自动执行 DDL。

可选演示数据只写入一个你明确指定的已有作品，不创建用户或作品：

```powershell
psql "$env:DATABASE_URL" -v project_id="'<PROJECT_UUID>'" -f apps/api/sql/phase1-demo-seed.sql
```

种子内容为第一部《潮痕》、一章四场景、四项故事资料和四条线索。该命令不会覆盖其他作品。

## API 配置

在 `apps/api` 中根据 `.env.example` 创建 `.env`：

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public
JWT_ACCESS_SECRET=replace-with-at-least-32-characters
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_DAYS=30
CORS_ORIGINS=http://127.0.0.1:5173
COOKIE_SECURE=false
```

生产环境必须设置独立的强随机 `JWT_ACCESS_SECRET`，并在 HTTPS 下将 `COOKIE_SECURE` 设为 `true`。

## 安装和运行

```powershell
npm install
npm --prefix apps/api install
npm run dev:api
```

另开终端启动前端：

```powershell
npm run dev:web
```

- API：`http://127.0.0.1:3000/v1`
- OpenAPI：`http://127.0.0.1:3000/docs`
- 原交互原型：前端地址追加 `?demo=1`

## 测试

```powershell
npm run build:web
npm run build:api
npm run test:api
npm run test:e2e
```

HTTP 端到端测试使用进程内持久层，不会创建或启动数据库。它覆盖注册、刷新令牌、作品创建和跨用户数据隔离。

Phase 1 验收进一步覆盖：目录与空作品、场景计划、正文自动保存、幂等重放、幂等键误用、旧版本冲突、不可变修订、场景排序冲突、工作位置、资料与线索 CRUD、真实统计，以及所有新增数据的跨用户隔离。

## Phase 1 API

- `GET /v1/projects/:id/dashboard`：真实作品统计
- `GET /v1/projects/:id/manuscript-tree`：目录与上次写作位置
- `POST /v1/projects/:id/manuscript-nodes`：创建分部、章节或场景
- `PATCH /v1/scenes/:id/plan`：保存场景计划
- `POST /v1/chapters/:id/scene-order`：带版本保护的场景排序
- `GET /v1/scenes/:id/document`、`PUT /v1/scenes/:id/draft`：读取和幂等保存正文
- `GET /v1/scenes/:id/revisions`、`POST /v1/scenes/:id/restore`：修订列表与恢复
- `GET/POST/PATCH/DELETE` 作品资料与故事线索接口

真实登录项目只渲染 API 数据。原交互原型继续通过 `?demo=1` 独立访问。

## 安全与一致性边界

- 长期刷新令牌只保存在 HttpOnly Cookie 中，数据库仅保存 SHA-256 哈希。
- 每次刷新都会轮换令牌；旧令牌再次使用会被拒绝。
- 密码使用 Argon2id。
- 作品列表和单作品查询始终经过 workspace membership 过滤。
- 越权访问返回 404，避免泄露其他用户资源是否存在。
- 请求、注册、登录、退出和作品创建具有审计记录。
- 正文修订不可变；保存先校验当前版本，再原子移动当前版本指针。
- `Idempotency-Key` 防止网络重试生成重复修订；旧页面保存返回 `DRAFT_CONFLICT`，不会覆盖新内容。

## 演示素材

`?demo=1` 中的《雾港来信》及人物、章节和正文均为原型演示内容，不代表真实用户项目或模型效果。

演示封面使用 Wikimedia Commons 的 `Foggy forest - Rinderschinken, St. Jakob in Defereggen, Tyrol.jpg`，作者 Ted Moravec，CC0。

来源：<https://commons.wikimedia.org/wiki/File:Foggy_forest_-_Rinderschinken,_St._Jakob_in_Defereggen,_Tyrol.jpg>
