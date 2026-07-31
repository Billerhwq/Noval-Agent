import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Algorithm, hash, verify } from '@node-rs/argon2';
import { Prisma, UserStatus } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { v7 as uuidv7 } from 'uuid';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

type ClientMetadata = { userAgent?: string; ipAddress?: string; requestId?: string };
type PublicUser = { id: string; email: string; displayName: string; status: UserStatus };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  async register(dto: RegisterDto, metadata: ClientMetadata) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ConflictException({ code: 'EMAIL_IN_USE', message: '该邮箱已经注册。' });

    const userId = uuidv7();
    const workspaceId = uuidv7();
    const passwordHash = await hash(dto.password, { algorithm: Algorithm.Argon2id });

    try {
      await this.prisma.$transaction(async (transaction) => {
        await transaction.user.create({
          data: { id: userId, email, displayName: dto.displayName.trim(), passwordHash },
        });
        await transaction.workspace.create({
          data: {
            id: workspaceId,
            name: `${dto.displayName.trim()}的创作空间`,
            memberships: { create: { userId, role: 'OWNER' } },
          },
        });
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({ code: 'EMAIL_IN_USE', message: '该邮箱已经注册。' });
      }
      throw error;
    }

    const user = await this.getPublicUser(userId);
    const session = await this.createSession(user, metadata);
    await this.audit.record({ actorId: user.id, action: 'auth.register', resourceType: 'user', resourceId: user.id, requestId: metadata.requestId });
    return { ...session, workspaceId };
  }

  async login(dto: LoginDto, metadata: ClientMetadata) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const valid = user ? await verify(user.passwordHash, dto.password) : false;
    if (!user || !valid || user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: '邮箱或密码不正确。' });
    }

    const publicUser = this.toPublicUser(user);
    const session = await this.createSession(publicUser, metadata);
    const membership = await this.prisma.membership.findFirst({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } });
    await this.audit.record({ actorId: user.id, action: 'auth.login', resourceType: 'user', resourceId: user.id, requestId: metadata.requestId });
    return { ...session, workspaceId: membership?.workspaceId };
  }

  async refresh(rawToken: string | undefined, metadata: ClientMetadata) {
    if (!rawToken) throw new UnauthorizedException({ code: 'REFRESH_REQUIRED', message: '登录已过期，请重新登录。' });
    const tokenHash = this.hashToken(rawToken);
    const now = new Date();
    const replacementId = uuidv7();
    const replacementRaw = this.generateRefreshToken();
    const replacementHash = this.hashToken(replacementRaw);
    const expiresAt = this.refreshExpiry();

    const user = await this.prisma.$transaction(async (transaction) => {
      const session = await transaction.refreshSession.findUnique({
        where: { tokenHash },
        include: { user: true },
      });
      if (!session || session.revokedAt || session.expiresAt <= now || session.user.status !== 'ACTIVE') {
        throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN', message: '登录已过期，请重新登录。' });
      }

      const consumed = await transaction.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { revokedAt: now, replacedById: replacementId },
      });
      if (consumed.count !== 1) {
        throw new UnauthorizedException({ code: 'REFRESH_TOKEN_REUSED', message: '登录凭据已失效，请重新登录。' });
      }

      await transaction.refreshSession.create({
        data: {
          id: replacementId,
          userId: session.userId,
          tokenHash: replacementHash,
          userAgent: metadata.userAgent,
          ipAddress: metadata.ipAddress,
          expiresAt,
        },
      });
      return this.toPublicUser(session.user);
    });

    const membership = await this.prisma.membership.findFirst({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } });
    return {
      user,
      accessToken: await this.signAccessToken(user),
      refreshToken: replacementRaw,
      refreshExpiresAt: expiresAt,
      workspaceId: membership?.workspaceId,
    };
  }

  async logout(rawToken: string | undefined, metadata: ClientMetadata) {
    if (rawToken) {
      await this.prisma.refreshSession.updateMany({
        where: { tokenHash: this.hashToken(rawToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await this.audit.record({ action: 'auth.logout', resourceType: 'session', requestId: metadata.requestId });
  }

  private async createSession(user: PublicUser, metadata: ClientMetadata) {
    const refreshToken = this.generateRefreshToken();
    const refreshExpiresAt = this.refreshExpiry();
    await this.prisma.refreshSession.create({
      data: {
        id: uuidv7(),
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        userAgent: metadata.userAgent,
        ipAddress: metadata.ipAddress,
        expiresAt: refreshExpiresAt,
      },
    });
    return {
      user,
      accessToken: await this.signAccessToken(user),
      refreshToken,
      refreshExpiresAt,
    };
  }

  private signAccessToken(user: PublicUser) {
    return this.jwt.signAsync(
      { sub: user.id, email: user.email, type: 'access' },
      { expiresIn: this.config.get<string>('ACCESS_TOKEN_TTL', '15m') as never },
    );
  }

  private generateRefreshToken() {
    return randomBytes(48).toString('base64url');
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private refreshExpiry() {
    const days = Number(this.config.get<string>('REFRESH_TOKEN_DAYS', '30'));
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  private async getPublicUser(id: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id } });
    return this.toPublicUser(user);
  }

  private toPublicUser(user: { id: string; email: string; displayName: string; status: UserStatus }): PublicUser {
    return { id: user.id, email: user.email, displayName: user.displayName, status: user.status };
  }
}
