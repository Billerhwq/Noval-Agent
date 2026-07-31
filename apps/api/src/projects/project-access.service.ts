import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ProjectAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async assert(projectId: string, userId: string, write = false) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        deletedAt: null,
        workspace: { memberships: { some: { userId } } },
      },
      select: {
        id: true,
        workspaceId: true,
        lastOpenedSceneId: true,
        workspace: { select: { memberships: { where: { userId }, select: { role: true } } } },
      },
    });
    if (!project) throw new NotFoundException({ code: 'PROJECT_NOT_FOUND', message: '作品不存在。' });
    const role = project.workspace.memberships[0]?.role;
    if (write && role === 'VIEWER') {
      throw new ForbiddenException({ code: 'PROJECT_WRITE_FORBIDDEN', message: '你没有修改该作品的权限。' });
    }
    return { id: project.id, workspaceId: project.workspaceId, lastOpenedSceneId: project.lastOpenedSceneId, role };
  }
}

