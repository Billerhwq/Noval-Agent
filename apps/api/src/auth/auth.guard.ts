import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from '../common/request-user';
import { PrismaService } from '../database/prisma.service';

type AccessPayload = { sub: string; email: string; type: 'access' };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.header('authorization');
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
    if (!token) throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: '请先登录。' });

    try {
      const payload = await this.jwt.verifyAsync<AccessPayload>(token);
      if (payload.type !== 'access') throw new Error('Invalid token type');
      const user = await this.prisma.user.findFirst({
        where: { id: payload.sub, status: 'ACTIVE' },
        select: { id: true, email: true, displayName: true },
      });
      if (!user) throw new Error('User unavailable');
      request.user = user;
      return true;
    } catch {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: '登录已过期，请重新登录。' });
    }
  }
}

