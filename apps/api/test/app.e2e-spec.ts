import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import { configureApplication } from '../src/bootstrap';
import { PrismaService } from '../src/database/prisma.service';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://not-used-in-memory';
process.env.JWT_ACCESS_SECRET = 'e2e-only-secret-with-at-least-32-characters';
process.env.COOKIE_SECURE = 'false';

class InMemoryPrisma {
  users: any[] = [];
  workspaces: any[] = [];
  memberships: any[] = [];
  projectsStore: any[] = [];
  sessions: any[] = [];
  audit: any[] = [];
  nodes: any[] = [];
  plans: any[] = [];
  revisionsStore: any[] = [];
  documents: any[] = [];
  entities: any[] = [];
  threads: any[] = [];

  private now() { return new Date(); }
  private memberFor(project: any, userId: string) { return this.memberships.find((member) => member.workspaceId === project.workspaceId && member.userId === userId); }
  private projectView(project: any, userId?: string) {
    const workspace = this.workspaces.find((item) => item.id === project.workspaceId);
    return { ...project, workspace: { name: workspace?.name, memberships: userId ? [{ role: this.memberFor(project, userId)?.role }] : [] } };
  }
  private nodeView(node: any) {
    const document = this.documents.find((item) => item.sceneId === node.id);
    const currentRevision = document ? this.revisionsStore.find((item) => item.id === document.currentRevisionId) : null;
    return { ...node, scenePlan: this.plans.find((item) => item.sceneId === node.id) || null, document: document ? { currentRevision } : null };
  }
  private applyData(target: any, data: any) {
    Object.entries(data).forEach(([field, value]: [string, any]) => {
      if (value && typeof value === 'object' && 'increment' in value) target[field] += value.increment;
      else target[field] = value;
    });
    target.updatedAt = this.now();
    return target;
  }

  user = {
    findUnique: async ({ where }: any) => this.users.find((item) => item.email === where.email || item.id === where.id) || null,
    findUniqueOrThrow: async ({ where }: any) => {
      const user = this.users.find((item) => item.id === where.id);
      if (!user) throw new Error('User not found');
      return user;
    },
    findFirst: async ({ where }: any) => this.users.find((item) => item.id === where.id && item.status === where.status) || null,
    create: async ({ data }: any) => {
      const user = { ...data, status: 'ACTIVE', createdAt: this.now(), updatedAt: this.now() };
      this.users.push(user);
      return user;
    },
  };

  workspace = {
    create: async ({ data }: any) => {
      const workspace = { id: data.id, name: data.name, createdAt: this.now(), updatedAt: this.now() };
      this.workspaces.push(workspace);
      if (data.memberships?.create) this.memberships.push({ workspaceId: data.id, ...data.memberships.create, createdAt: this.now() });
      return workspace;
    },
    findMany: async ({ where }: any) => this.workspaces
      .filter((workspace) => this.memberships.some((member) => member.workspaceId === workspace.id && member.userId === where.memberships.some.userId))
      .map((workspace) => ({ ...workspace, memberships: this.memberships.filter((member) => member.workspaceId === workspace.id).map(({ role }) => ({ role })) })),
  };

  membership = {
    findFirst: async ({ where }: any) => this.memberships.find((item) => item.userId === where.userId) || null,
    findUnique: async ({ where }: any) => this.memberships.find((item) => item.workspaceId === where.workspaceId_userId.workspaceId && item.userId === where.workspaceId_userId.userId) || null,
  };

  project = {
    create: async ({ data }: any) => {
      const project = { ...data, description: data.description || null, status: 'ACTIVE', settings: {}, lastOpenedSceneId: null, createdAt: this.now(), updatedAt: this.now(), deletedAt: null };
      this.projectsStore.push(project);
      return this.projectView(project);
    },
    findMany: async ({ where }: any) => this.projectsStore
      .filter((project) => project.deletedAt === null && this.memberFor(project, where.workspace.memberships.some.userId))
      .map((project) => this.projectView(project)),
    findFirst: async ({ where }: any) => {
      const userId = where.workspace?.memberships?.some?.userId;
      const project = this.projectsStore.find((item) => item.id === where.id && item.deletedAt === null && (!userId || this.memberFor(item, userId)));
      return project ? this.projectView(project, userId) : null;
    },
    update: async ({ where, data }: any) => this.applyData(this.projectsStore.find((item) => item.id === where.id), data),
  };

  manuscriptNode = {
    count: async ({ where }: any) => this.nodes.filter((item) => item.projectId === where.projectId && item.parentId === where.parentId).length,
    create: async ({ data }: any) => {
      const node = { ...data, parentId: data.parentId || null, version: 0, createdAt: this.now(), updatedAt: this.now() };
      this.nodes.push(node);
      return node;
    },
    findUniqueOrThrow: async ({ where }: any) => this.nodeView(this.nodes.find((item) => item.id === where.id)),
    findFirst: async ({ where }: any) => {
      const node = this.nodes.find((item) => item.id === where.id && (!where.projectId || item.projectId === where.projectId) && (!where.type || item.type === where.type));
      if (!node) return null;
      if (where.project) {
        const project = this.projectsStore.find((item) => item.id === node.projectId && item.deletedAt === null);
        const userId = where.project.workspace.memberships.some.userId;
        if (!project || !this.memberFor(project, userId)) return null;
        const view = this.nodeView(node);
        return { ...view, project: this.projectView(project, userId) };
      }
      return this.nodeView(node);
    },
    findMany: async ({ where }: any) => this.nodes
      .filter((item) => (!where.projectId || item.projectId === where.projectId) && (where.parentId === undefined || item.parentId === where.parentId) && (!where.type || item.type === where.type))
      .sort((a, b) => a.position - b.position)
      .map((item) => this.nodeView(item)),
    updateMany: async ({ where, data }: any) => {
      const matches = this.nodes.filter((item) => (!where.id || item.id === where.id) && (where.version === undefined || item.version === where.version) && (where.parentId === undefined || item.parentId === where.parentId));
      matches.forEach((item) => this.applyData(item, data));
      return { count: matches.length };
    },
    update: async ({ where, data }: any) => this.applyData(this.nodes.find((item) => item.id === where.id), data),
  };

  scenePlan = {
    create: async ({ data }: any) => {
      const plan = { goal: '', obstacle: '', turn: '', result: '', pov: '', location: '', storyTime: '', ...data, createdAt: this.now(), updatedAt: this.now() };
      this.plans.push(plan);
      return plan;
    },
    update: async ({ where, data }: any) => this.applyData(this.plans.find((item) => item.sceneId === where.sceneId), data),
  };

  draftRevision = {
    create: async ({ data }: any) => {
      const revision = { ...data, parentId: data.parentId || null, createdAt: this.now() };
      this.revisionsStore.push(revision);
      return revision;
    },
    findUnique: async ({ where }: any) => this.revisionsStore.find((item) => item.idempotencyKey === where.idempotencyKey || item.id === where.id) || null,
    findFirst: async ({ where }: any) => this.revisionsStore.find((item) => item.id === where.id && item.sceneId === where.sceneId) || null,
    findMany: async ({ where }: any) => this.revisionsStore.filter((item) => item.sceneId === where.sceneId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map((item) => ({ ...item, author: this.users.find((user) => user.id === item.authorId) })),
  };

  sceneDocument = {
    create: async ({ data }: any) => { const document = { ...data, confirmedRevisionId: null, createdAt: this.now(), updatedAt: this.now() }; this.documents.push(document); return document; },
    findUnique: async ({ where }: any) => {
      const document = this.documents.find((item) => item.sceneId === where.sceneId);
      if (!document) return null;
      return { ...document, currentRevision: this.revisionsStore.find((item) => item.id === document.currentRevisionId), confirmedRevision: document.confirmedRevisionId ? this.revisionsStore.find((item) => item.id === document.confirmedRevisionId) : null };
    },
    updateMany: async ({ where, data }: any) => {
      const matches = this.documents.filter((item) => item.sceneId === where.sceneId && item.currentRevisionId === where.currentRevisionId);
      matches.forEach((item) => this.applyData(item, data));
      return { count: matches.length };
    },
  };

  storyEntity = {
    count: async ({ where }: any) => this.entities.filter((item) => item.projectId === where.projectId && item.status !== 'ARCHIVED').length,
    findMany: async ({ where }: any) => this.entities.filter((item) => item.projectId === where.projectId && item.status !== 'ARCHIVED'),
    findUnique: async ({ where }: any) => this.entities.find((item) => item.id === where.id) || null,
    create: async ({ data }: any) => { const item = { status: 'DRAFT', ...data, createdAt: this.now(), updatedAt: this.now() }; this.entities.push(item); return item; },
    update: async ({ where, data }: any) => this.applyData(this.entities.find((item) => item.id === where.id), data),
  };

  storyThread = {
    count: async ({ where }: any) => this.threads.filter((item) => item.projectId === where.projectId && where.status.in.includes(item.status)).length,
    findMany: async ({ where }: any) => this.threads.filter((item) => item.projectId === where.projectId && item.status !== 'ARCHIVED'),
    findUnique: async ({ where }: any) => this.threads.find((item) => item.id === where.id) || null,
    create: async ({ data }: any) => { const item = { status: 'OPEN', ...data, createdAt: this.now(), updatedAt: this.now() }; this.threads.push(item); return item; },
    update: async ({ where, data }: any) => this.applyData(this.threads.find((item) => item.id === where.id), data),
  };

  refreshSession = {
    create: async ({ data }: any) => { this.sessions.push({ ...data, revokedAt: null }); return data; },
    findUnique: async ({ where }: any) => {
      const session = this.sessions.find((item) => item.tokenHash === where.tokenHash);
      return session ? { ...session, user: this.users.find((item) => item.id === session.userId) } : null;
    },
    updateMany: async ({ where, data }: any) => {
      const matches = this.sessions.filter((item) => (where.id ? item.id === where.id : item.tokenHash === where.tokenHash) && (where.revokedAt === undefined || item.revokedAt === where.revokedAt));
      matches.forEach((item) => Object.assign(item, data));
      return { count: matches.length };
    },
  };

  auditLog = { create: async ({ data }: any) => { this.audit.push(data); return data; } };
  $transaction = async (callback: any) => callback(this);
  $connect = async () => undefined;
  $disconnect = async () => undefined;
}

describe('Phase 1 HTTP closure', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(new InMemoryPrisma())
      .compile();
    app = moduleRef.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterAll(async () => app.close());

  it('completes the manuscript, revision, story and tenant-isolation journey', async () => {
    const authorA = request.agent(app.getHttpServer());
    const registrationA = await authorA.post('/v1/auth/register').send({
      email: 'author-a@example.com', displayName: '作者甲', password: 'secure-pass-1001',
    }).expect(201);
    const authA = { authorization: `Bearer ${registrationA.body.accessToken}` };

    const project = await authorA.post('/v1/projects').set(authA)
      .send({ workspaceId: registrationA.body.workspaceId, title: '潮痕' }).expect(201);
    const projectId = project.body.id;

    const volume = await authorA.post(`/v1/projects/${projectId}/manuscript-nodes`).set(authA)
      .send({ type: 'VOLUME', title: '第一部' }).expect(201);
    const chapter = await authorA.post(`/v1/projects/${projectId}/manuscript-nodes`).set(authA)
      .send({ type: 'CHAPTER', title: '第一章', parentId: volume.body.id }).expect(201);
    const sceneA = await authorA.post(`/v1/projects/${projectId}/manuscript-nodes`).set(authA)
      .send({ type: 'SCENE', title: '雨夜来客', parentId: chapter.body.id }).expect(201);
    const sceneB = await authorA.post(`/v1/projects/${projectId}/manuscript-nodes`).set(authA)
      .send({ type: 'SCENE', title: '走廊停电', parentId: chapter.body.id }).expect(201);

    const tree = await authorA.get(`/v1/projects/${projectId}/manuscript-tree`).set(authA).expect(200);
    expect(tree.body.nodes).toHaveLength(4);
    const initialDocument = await authorA.get(`/v1/scenes/${sceneA.body.id}/document`).set(authA).expect(200);
    const initialRevisionId = initialDocument.body.document.currentRevision.id;
    const blocks = [{ id: 'paragraph-1', type: 'paragraph', text: '海风吹过长街。' }];

    const saved = await authorA.put(`/v1/scenes/${sceneA.body.id}/draft`).set(authA).set('Idempotency-Key', 'save-key-0001')
      .send({ baseRevisionId: initialRevisionId, blocks }).expect(200);
    expect(saved.body.replayed).toBe(false);
    expect(saved.body.revision.wordCount).toBe(6);

    const replay = await authorA.put(`/v1/scenes/${sceneA.body.id}/draft`).set(authA).set('Idempotency-Key', 'save-key-0001')
      .send({ baseRevisionId: initialRevisionId, blocks }).expect(200);
    expect(replay.body.replayed).toBe(true);
    expect(replay.body.revision.id).toBe(saved.body.revision.id);

    const reused = await authorA.put(`/v1/scenes/${sceneA.body.id}/draft`).set(authA).set('Idempotency-Key', 'save-key-0001')
      .send({ baseRevisionId: saved.body.revision.id, blocks: [{ ...blocks[0], text: '不同内容' }] }).expect(409);
    expect(reused.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');

    const stale = await authorA.put(`/v1/scenes/${sceneA.body.id}/draft`).set(authA).set('Idempotency-Key', 'save-key-stale')
      .send({ baseRevisionId: initialRevisionId, blocks }).expect(409);
    expect(stale.body.error.code).toBe('DRAFT_CONFLICT');

    const revisions = await authorA.get(`/v1/scenes/${sceneA.body.id}/revisions`).set(authA).expect(200);
    expect(revisions.body).toHaveLength(2);
    await authorA.patch(`/v1/scenes/${sceneA.body.id}/plan`).set(authA)
      .send({ goal: '找到病历', obstacle: '门禁关闭', pov: '林默' }).expect(200)
      .expect(({ body }) => expect(body.goal).toBe('找到病历'));

    await authorA.post(`/v1/chapters/${chapter.body.id}/scene-order`).set(authA)
      .send({ sceneIds: [sceneB.body.id, sceneA.body.id], expectedVersion: 0 }).expect(201);
    const orderConflict = await authorA.post(`/v1/chapters/${chapter.body.id}/scene-order`).set(authA)
      .send({ sceneIds: [sceneA.body.id, sceneB.body.id], expectedVersion: 0 }).expect(409);
    expect(orderConflict.body.error.code).toBe('ORDER_CONFLICT');

    await authorA.post(`/v1/projects/${projectId}/work-position`).set(authA).send({ sceneId: sceneA.body.id }).expect(201);
    const positionedTree = await authorA.get(`/v1/projects/${projectId}/manuscript-tree`).set(authA).expect(200);
    expect(positionedTree.body.lastOpenedSceneId).toBe(sceneA.body.id);

    const entity = await authorA.post(`/v1/projects/${projectId}/entities`).set(authA)
      .send({ type: 'CHARACTER', name: '林默', summary: '调查记者' }).expect(201);
    await authorA.patch(`/v1/entities/${entity.body.id}`).set(authA).send({ status: 'CONFIRMED' }).expect(200);
    await authorA.get(`/v1/projects/${projectId}/entities`).set(authA).expect(200)
      .expect(({ body }) => expect(body[0].status).toBe('CONFIRMED'));

    const archivedEntity = await authorA.post(`/v1/projects/${projectId}/entities`).set(authA)
      .send({ type: 'ITEM', name: '灰色磁卡' }).expect(201);
    await authorA.delete(`/v1/entities/${archivedEntity.body.id}`).set(authA).expect(204);

    const thread = await authorA.post(`/v1/projects/${projectId}/threads`).set(authA)
      .send({ type: 'MYSTERY', title: '缺失的病历页', description: '第十八页去哪了' }).expect(201);
    await authorA.patch(`/v1/threads/${thread.body.id}`).set(authA).send({ status: 'ADVANCING' }).expect(200);
    await authorA.get(`/v1/projects/${projectId}/threads`).set(authA).expect(200)
      .expect(({ body }) => expect(body[0].status).toBe('ADVANCING'));

    const archivedThread = await authorA.post(`/v1/projects/${projectId}/threads`).set(authA)
      .send({ title: '已弃用线索' }).expect(201);
    await authorA.delete(`/v1/threads/${archivedThread.body.id}`).set(authA).expect(204);

    const dashboard = await authorA.get(`/v1/projects/${projectId}/dashboard`).set(authA).expect(200);
    expect(dashboard.body).toMatchObject({ volumes: 1, chapters: 1, scenes: 2, words: 6, entities: 1, openThreads: 1, lastOpenedSceneId: sceneA.body.id });

    const authorB = request.agent(app.getHttpServer());
    const registrationB = await authorB.post('/v1/auth/register').send({
      email: 'author-b@example.com', displayName: '作者乙', password: 'secure-pass-1002',
    }).expect(201);
    const authB = { authorization: `Bearer ${registrationB.body.accessToken}` };
    await authorB.get(`/v1/projects/${projectId}/manuscript-tree`).set(authB).expect(404);
    await authorB.get(`/v1/scenes/${sceneA.body.id}/document`).set(authB).expect(404);
    await authorB.get(`/v1/projects/${projectId}/entities`).set(authB).expect(404);
    await authorB.get(`/v1/projects/${projectId}/threads`).set(authB).expect(404);
    await authorB.get('/v1/projects').set(authB).expect(200).expect([]);

    const refreshed = await authorA.post('/v1/auth/refresh').expect(200);
    expect(refreshed.body.accessToken).toEqual(expect.any(String));
  });
});
