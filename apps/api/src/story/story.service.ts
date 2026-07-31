import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { PrismaService } from '../database/prisma.service';
import { ProjectAccessService } from '../projects/project-access.service';
import { CreateEntityDto, UpdateEntityDto } from './dto/entity.dto';
import { CreateThreadDto, UpdateThreadDto } from './dto/thread.dto';

@Injectable()
export class StoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccessService,
  ) {}

  async listEntities(projectId: string, userId: string) {
    await this.access.assert(projectId, userId);
    return this.prisma.storyEntity.findMany({ where: { projectId, status: { not: 'ARCHIVED' } }, orderBy: [{ type: 'asc' }, { updatedAt: 'desc' }] });
  }

  async createEntity(projectId: string, dto: CreateEntityDto, userId: string) {
    await this.access.assert(projectId, userId, true);
    return this.prisma.storyEntity.create({
      data: {
        id: uuidv7(),
        projectId,
        type: dto.type,
        name: dto.name.trim(),
        summary: dto.summary?.trim() || '',
        details: (dto.details || {}) as Prisma.InputJsonValue,
        sourceNodeId: dto.sourceNodeId,
      },
    });
  }

  async updateEntity(id: string, dto: UpdateEntityDto, userId: string) {
    const entity = await this.prisma.storyEntity.findUnique({ where: { id }, select: { projectId: true } });
    if (!entity) throw new NotFoundException({ code: 'ENTITY_NOT_FOUND', message: '故事资料不存在。' });
    await this.access.assert(entity.projectId, userId, true);
    return this.prisma.storyEntity.update({
      where: { id },
      data: {
        ...(dto.type ? { type: dto.type } : {}),
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.summary !== undefined ? { summary: dto.summary.trim() } : {}),
        ...(dto.details ? { details: dto.details as Prisma.InputJsonValue } : {}),
        ...(dto.sourceNodeId ? { sourceNodeId: dto.sourceNodeId } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
    });
  }

  async archiveEntity(id: string, userId: string) {
    return this.updateEntity(id, { status: 'ARCHIVED' }, userId);
  }

  async listThreads(projectId: string, userId: string) {
    await this.access.assert(projectId, userId);
    return this.prisma.storyThread.findMany({ where: { projectId, status: { not: 'ARCHIVED' } }, orderBy: { updatedAt: 'desc' } });
  }

  async createThread(projectId: string, dto: CreateThreadDto, userId: string) {
    await this.access.assert(projectId, userId, true);
    return this.prisma.storyThread.create({
      data: {
        id: uuidv7(),
        projectId,
        title: dto.title.trim(),
        type: dto.type || 'OTHER',
        description: dto.description?.trim() || '',
        startNodeId: dto.startNodeId,
        plannedPayoffNodeId: dto.plannedPayoffNodeId,
      },
    });
  }

  async updateThread(id: string, dto: UpdateThreadDto, userId: string) {
    const thread = await this.prisma.storyThread.findUnique({ where: { id }, select: { projectId: true } });
    if (!thread) throw new NotFoundException({ code: 'THREAD_NOT_FOUND', message: '伏笔不存在。' });
    await this.access.assert(thread.projectId, userId, true);
    return this.prisma.storyThread.update({
      where: { id },
      data: {
        ...(dto.title ? { title: dto.title.trim() } : {}),
        ...(dto.type ? { type: dto.type } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.startNodeId ? { startNodeId: dto.startNodeId } : {}),
        ...(dto.plannedPayoffNodeId ? { plannedPayoffNodeId: dto.plannedPayoffNodeId } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
    });
  }

  async archiveThread(id: string, userId: string) {
    return this.updateThread(id, { status: 'ARCHIVED' }, userId);
  }
}

