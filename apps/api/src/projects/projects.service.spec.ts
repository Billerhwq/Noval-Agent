import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ProjectsService } from './projects.service';

describe('ProjectsService tenant isolation', () => {
  const project = {
    id: '0198f59b-2bc1-7000-8000-000000000001',
    workspaceId: '0198f59b-2bc1-7000-8000-000000000002',
    title: '测试作品',
  };

  function createService() {
    const prisma = {
      project: { findMany: jest.fn(), findFirst: jest.fn(), create: jest.fn() },
      membership: { findUnique: jest.fn() },
    };
    const audit = { record: jest.fn() };
    const access = { assert: jest.fn() };
    return { service: new ProjectsService(prisma as never, audit as never, access as never), prisma, audit, access };
  }

  it('always scopes project lists through workspace membership', async () => {
    const { service, prisma } = createService();
    prisma.project.findMany.mockResolvedValue([]);
    await service.listForUser('user-a');
    expect(prisma.project.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        workspace: { memberships: { some: { userId: 'user-a' } } },
      }),
    }));
  });

  it('returns not found instead of leaking another tenant project', async () => {
    const { service, prisma } = createService();
    prisma.project.findFirst.mockResolvedValue(null);
    await expect(service.getForUser(project.id, 'user-b')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('prevents viewers from creating projects', async () => {
    const { service, prisma } = createService();
    prisma.membership.findUnique.mockResolvedValue({ role: 'VIEWER' });
    await expect(service.create({ workspaceId: project.workspaceId, title: project.title }, 'user-a')).rejects.toBeInstanceOf(ForbiddenException);
  });
});
