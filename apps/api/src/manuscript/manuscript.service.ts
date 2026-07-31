import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ManuscriptNodeType, Prisma } from '@prisma/client';
import { createHash } from 'node:crypto';
import { v7 as uuidv7 } from 'uuid';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../database/prisma.service';
import { ProjectAccessService } from '../projects/project-access.service';
import { CreateNodeDto } from './dto/create-node.dto';
import { ReorderScenesDto } from './dto/reorder-scenes.dto';
import { DocumentBlockDto, RestoreRevisionDto, SaveDraftDto } from './dto/save-draft.dto';
import { UpdateScenePlanDto } from './dto/update-plan.dto';

@Injectable()
export class ManuscriptService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccessService,
    private readonly audit: AuditService,
  ) {}

  async tree(projectId: string, userId: string) {
    const project = await this.access.assert(projectId, userId);
    const nodes = await this.prisma.manuscriptNode.findMany({
      where: { projectId },
      orderBy: [{ parentId: 'asc' }, { position: 'asc' }],
      select: this.nodeSelect(),
    });
    return { nodes, lastOpenedSceneId: project.lastOpenedSceneId };
  }

  async createNode(projectId: string, dto: CreateNodeDto, userId: string, requestId?: string) {
    await this.access.assert(projectId, userId, true);
    const parent = dto.parentId
      ? await this.prisma.manuscriptNode.findFirst({ where: { id: dto.parentId, projectId }, select: { id: true, type: true } })
      : null;
    this.validateParent(dto.type, parent?.type, Boolean(dto.parentId));
    const position = await this.prisma.manuscriptNode.count({ where: { projectId, parentId: dto.parentId || null } });
    const nodeId = uuidv7();

    const node = await this.prisma.$transaction(async (transaction) => {
      await transaction.manuscriptNode.create({
        data: {
          id: nodeId,
          projectId,
          parentId: dto.parentId || null,
          type: dto.type,
          title: dto.title.trim(),
          position,
          status: dto.type === 'SCENE' ? 'DRAFTING' : 'PLANNED',
        },
      });
      if (dto.type === 'SCENE') {
        const revisionId = uuidv7();
        const blocks = [{ id: uuidv7(), type: 'paragraph', text: '' }];
        await transaction.scenePlan.create({ data: { sceneId: nodeId } });
        await transaction.draftRevision.create({
          data: {
            id: revisionId,
            sceneId: nodeId,
            authorId: userId,
            idempotencyKey: `system:init:${nodeId}`,
            content: blocks,
            plainText: '',
            checksum: this.checksum(blocks),
            wordCount: 0,
          },
        });
        await transaction.sceneDocument.create({ data: { sceneId: nodeId, currentRevisionId: revisionId } });
      }
      return transaction.manuscriptNode.findUniqueOrThrow({ where: { id: nodeId }, select: this.nodeSelect() });
    });
    await this.audit.record({ actorId: userId, action: 'manuscript.node.create', resourceType: 'manuscript_node', resourceId: nodeId, requestId });
    return node;
  }

  async updatePlan(sceneId: string, dto: UpdateScenePlanDto, userId: string) {
    const scene = await this.sceneForUser(sceneId, userId, true);
    return this.prisma.scenePlan.update({ where: { sceneId: scene.id }, data: dto });
  }

  async reorderScenes(chapterId: string, dto: ReorderScenesDto, userId: string) {
    const chapter = await this.prisma.manuscriptNode.findFirst({ where: { id: chapterId, type: 'CHAPTER' }, select: { id: true, projectId: true, version: true } });
    if (!chapter) throw new NotFoundException({ code: 'CHAPTER_NOT_FOUND', message: '章节不存在。' });
    await this.access.assert(chapter.projectId, userId, true);
    const scenes = await this.prisma.manuscriptNode.findMany({ where: { parentId: chapterId, type: 'SCENE' }, select: { id: true } });
    const existingIds = new Set(scenes.map((scene) => scene.id));
    if (dto.sceneIds.length !== scenes.length || new Set(dto.sceneIds).size !== dto.sceneIds.length || dto.sceneIds.some((id) => !existingIds.has(id))) {
      throw new BadRequestException({ code: 'INVALID_SCENE_ORDER', message: '场景顺序必须包含本章全部场景且不能重复。' });
    }

    return this.prisma.$transaction(async (transaction) => {
      const claimed = await transaction.manuscriptNode.updateMany({
        where: { id: chapterId, version: dto.expectedVersion },
        data: { version: { increment: 1 } },
      });
      if (claimed.count !== 1) {
        throw new ConflictException({ code: 'ORDER_CONFLICT', message: '场景顺序已经更新，请刷新后重试。', details: { currentVersion: chapter.version } });
      }
      await transaction.manuscriptNode.updateMany({ where: { parentId: chapterId }, data: { position: { increment: 100000 } } });
      for (const [position, id] of dto.sceneIds.entries()) {
        await transaction.manuscriptNode.update({ where: { id }, data: { position } });
      }
      return { chapterId, version: dto.expectedVersion + 1, sceneIds: dto.sceneIds };
    });
  }

  async document(sceneId: string, userId: string) {
    const scene = await this.sceneForUser(sceneId, userId);
    const document = await this.prisma.sceneDocument.findUnique({
      where: { sceneId },
      include: { currentRevision: true, confirmedRevision: true },
    });
    if (!document) throw new NotFoundException({ code: 'DOCUMENT_NOT_FOUND', message: '场景正文不存在。' });
    return { scene: { id: scene.id, title: scene.title, status: scene.status }, document };
  }

  async saveDraft(sceneId: string, dto: SaveDraftDto, idempotencyKey: string | undefined, userId: string, requestId?: string) {
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 100) {
      throw new BadRequestException({ code: 'IDEMPOTENCY_KEY_REQUIRED', message: '保存正文需要有效的 Idempotency-Key。' });
    }
    const scene = await this.sceneForUser(sceneId, userId, true);
    const plainText = dto.blocks.map((block) => block.text).join('\n\n');
    const checksum = this.checksum(dto.blocks);
    const existing = await this.prisma.draftRevision.findUnique({ where: { idempotencyKey } });
    if (existing) {
      if (existing.sceneId !== sceneId || existing.checksum !== checksum) {
        throw new ConflictException({ code: 'IDEMPOTENCY_KEY_REUSED', message: '该保存标识已经用于其他内容。' });
      }
      return { revision: existing, replayed: true };
    }
    const current = await this.prisma.sceneDocument.findUnique({ where: { sceneId }, select: { currentRevisionId: true } });
    if (!current) throw new NotFoundException({ code: 'DOCUMENT_NOT_FOUND', message: '场景正文不存在。' });
    if (current.currentRevisionId !== dto.baseRevisionId) {
      throw new ConflictException({
        code: 'DRAFT_CONFLICT',
        message: '正文已有更新，当前内容没有覆盖新版本。',
        details: { expectedRevisionId: dto.baseRevisionId, currentRevisionId: current.currentRevisionId },
      });
    }

    const revision = await this.persistRevision({ sceneId, projectId: scene.projectId, baseRevisionId: dto.baseRevisionId, blocks: dto.blocks, plainText, checksum, idempotencyKey, userId });
    await this.audit.record({ actorId: userId, action: 'draft.save', resourceType: 'draft_revision', resourceId: revision.id, requestId, metadata: { sceneId } });
    return { revision, replayed: false };
  }

  async revisions(sceneId: string, userId: string) {
    await this.sceneForUser(sceneId, userId);
    return this.prisma.draftRevision.findMany({
      where: { sceneId },
      select: { id: true, parentId: true, checksum: true, wordCount: true, createdAt: true, author: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async restore(sceneId: string, dto: RestoreRevisionDto, idempotencyKey: string | undefined, userId: string) {
    if (!idempotencyKey) throw new BadRequestException({ code: 'IDEMPOTENCY_KEY_REQUIRED', message: '恢复修订需要 Idempotency-Key。' });
    const source = await this.prisma.draftRevision.findFirst({ where: { id: dto.revisionId, sceneId } });
    if (!source) throw new NotFoundException({ code: 'REVISION_NOT_FOUND', message: '修订不存在。' });
    return this.saveDraft(sceneId, { baseRevisionId: dto.baseRevisionId, blocks: source.content as unknown as DocumentBlockDto[] }, idempotencyKey, userId);
  }

  private async persistRevision(input: { sceneId: string; projectId: string; baseRevisionId: string; blocks: DocumentBlockDto[]; plainText: string; checksum: string; idempotencyKey: string; userId: string }) {
    const revisionId = uuidv7();
    return this.prisma.$transaction(async (transaction) => {
      const revision = await transaction.draftRevision.create({
        data: {
          id: revisionId,
          sceneId: input.sceneId,
          parentId: input.baseRevisionId,
          authorId: input.userId,
          idempotencyKey: input.idempotencyKey,
          content: input.blocks as unknown as Prisma.InputJsonValue,
          plainText: input.plainText,
          checksum: input.checksum,
          wordCount: this.wordCount(input.plainText),
        },
      });
      const moved = await transaction.sceneDocument.updateMany({
        where: { sceneId: input.sceneId, currentRevisionId: input.baseRevisionId },
        data: { currentRevisionId: revisionId },
      });
      if (moved.count !== 1) {
        throw new ConflictException({ code: 'DRAFT_CONFLICT', message: '正文已有更新，当前内容没有覆盖新版本。' });
      }
      await transaction.manuscriptNode.update({ where: { id: input.sceneId }, data: { status: 'DRAFTING' } });
      await transaction.project.update({ where: { id: input.projectId }, data: { lastOpenedSceneId: input.sceneId } });
      return revision;
    });
  }

  private async sceneForUser(sceneId: string, userId: string, write = false) {
    const scene = await this.prisma.manuscriptNode.findFirst({
      where: { id: sceneId, type: 'SCENE', project: { deletedAt: null, workspace: { memberships: { some: { userId } } } } },
      select: { id: true, projectId: true, title: true, status: true, project: { select: { workspace: { select: { memberships: { where: { userId }, select: { role: true } } } } } } },
    });
    if (!scene) throw new NotFoundException({ code: 'SCENE_NOT_FOUND', message: '场景不存在。' });
    if (write && scene.project.workspace.memberships[0]?.role === 'VIEWER') {
      throw new ForbiddenException({ code: 'SCENE_WRITE_FORBIDDEN', message: '你没有修改该场景的权限。' });
    }
    return { id: scene.id, projectId: scene.projectId, title: scene.title, status: scene.status };
  }

  private validateParent(type: ManuscriptNodeType, parentType: ManuscriptNodeType | undefined, hasParent: boolean) {
    if (type === 'VOLUME' && hasParent) throw new BadRequestException({ code: 'INVALID_NODE_PARENT', message: '分部不能放在其他节点下。' });
    if (type === 'CHAPTER' && parentType !== 'VOLUME') throw new BadRequestException({ code: 'INVALID_NODE_PARENT', message: '章节必须属于一个分部。' });
    if (type === 'SCENE' && parentType !== 'CHAPTER') throw new BadRequestException({ code: 'INVALID_NODE_PARENT', message: '场景必须属于一个章节。' });
  }

  private checksum(blocks: unknown) {
    return createHash('sha256').update(JSON.stringify(blocks)).digest('hex');
  }

  private wordCount(text: string) {
    return text.match(/[\p{Script=Han}]|[A-Za-z0-9]+/gu)?.length || 0;
  }

  private nodeSelect() {
    return {
      id: true,
      projectId: true,
      parentId: true,
      type: true,
      title: true,
      position: true,
      status: true,
      version: true,
      updatedAt: true,
      scenePlan: true,
      document: { select: { currentRevision: { select: { id: true, wordCount: true, checksum: true, createdAt: true } } } },
    } as const;
  }
}
