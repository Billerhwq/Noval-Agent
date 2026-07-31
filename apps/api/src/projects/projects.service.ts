import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../database/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectAccessService } from './project-access.service';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly access: ProjectAccessService,
  ) {}

  listForUser(userId: string) {
    return this.prisma.project.findMany({
      where: {
        deletedAt: null,
        workspace: { memberships: { some: { userId } } },
      },
      select: this.projectSelect(),
      orderBy: { updatedAt: 'desc' },
    });
  }

  async dashboard(projectId: string, userId: string) {
    const access = await this.access.assert(projectId, userId);
    const [nodes, entities, openThreads] = await Promise.all([
      this.prisma.manuscriptNode.findMany({
        where: { projectId },
        select: {
          id: true,
          type: true,
          status: true,
          document: { select: { currentRevision: { select: { wordCount: true, createdAt: true } } } },
        },
      }),
      this.prisma.storyEntity.count({ where: { projectId, status: { not: 'ARCHIVED' } } }),
      this.prisma.storyThread.count({ where: { projectId, status: { in: ['OPEN', 'ADVANCING'] } } }),
    ]);
    const scenes = nodes.filter((node) => node.type === 'SCENE');
    return {
      volumes: nodes.filter((node) => node.type === 'VOLUME').length,
      chapters: nodes.filter((node) => node.type === 'CHAPTER').length,
      scenes: scenes.length,
      words: scenes.reduce((total, scene) => total + (scene.document?.currentRevision.wordCount || 0), 0),
      confirmedScenes: scenes.filter((scene) => scene.status === 'CONFIRMED').length,
      entities,
      openThreads,
      lastOpenedSceneId: access.lastOpenedSceneId,
    };
  }

  async updateWorkPosition(projectId: string, sceneId: string, userId: string) {
    await this.access.assert(projectId, userId, true);
    const scene = await this.prisma.manuscriptNode.findFirst({ where: { id: sceneId, projectId, type: 'SCENE' }, select: { id: true } });
    if (!scene) throw new NotFoundException({ code: 'SCENE_NOT_FOUND', message: '场景不存在。' });
    await this.prisma.project.update({ where: { id: projectId }, data: { lastOpenedSceneId: sceneId } });
    return { sceneId };
  }

  async getForUser(projectId: string, userId: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        deletedAt: null,
        workspace: { memberships: { some: { userId } } },
      },
      select: this.projectSelect(),
    });
    if (!project) throw new NotFoundException({ code: 'PROJECT_NOT_FOUND', message: '作品不存在。' });
    return project;
  }

  async create(dto: CreateProjectDto, userId: string, requestId?: string) {
    const membership = await this.prisma.membership.findUnique({
      where: { workspaceId_userId: { workspaceId: dto.workspaceId, userId } },
    });
    if (!membership || membership.role === 'VIEWER') {
      throw new ForbiddenException({ code: 'WORKSPACE_WRITE_FORBIDDEN', message: '你没有在该创作空间创建作品的权限。' });
    }

    const project = await this.prisma.project.create({
      data: {
        id: uuidv7(),
        workspaceId: dto.workspaceId,
        createdById: userId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
      },
      select: this.projectSelect(),
    });
    await this.audit.record({ actorId: userId, action: 'project.create', resourceType: 'project', resourceId: project.id, requestId });
    return project;
  }

  private projectSelect() {
    return {
      id: true,
      workspaceId: true,
      title: true,
      description: true,
      status: true,
      settings: true,
      createdAt: true,
      updatedAt: true,
      workspace: { select: { name: true } },
    } as const;
  }
}
