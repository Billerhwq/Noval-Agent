import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const REFRESH_COOKIE = 'novel_refresh';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a user and personal workspace' })
  async register(@Body() dto: RegisterDto, @Req() request: Request & { requestId?: string }, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.register(dto, this.metadata(request));
    this.setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
    return this.publicSession(result);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login and create a refresh session' })
  async login(@Body() dto: LoginDto, @Req() request: Request & { requestId?: string }, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.login(dto, this.metadata(request));
    this.setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
    return this.publicSession(result);
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate refresh token and issue a new access token' })
  async refresh(@Req() request: Request & { requestId?: string; cookies?: Record<string, string> }, @Res({ passthrough: true }) response: Response) {
    const result = await this.auth.refresh(request.cookies?.[REFRESH_COOKIE], this.metadata(request));
    this.setRefreshCookie(response, result.refreshToken, result.refreshExpiresAt);
    return this.publicSession(result);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoke the current refresh session' })
  async logout(@Req() request: Request & { requestId?: string; cookies?: Record<string, string> }, @Res({ passthrough: true }) response: Response) {
    await this.auth.logout(request.cookies?.[REFRESH_COOKIE], this.metadata(request));
    response.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  private metadata(request: Request & { requestId?: string }) {
    return {
      userAgent: request.header('user-agent')?.slice(0, 500),
      ipAddress: request.ip?.slice(0, 64),
      requestId: request.requestId,
    };
  }

  private setRefreshCookie(response: Response, token: string, expires: Date) {
    response.cookie(REFRESH_COOKIE, token, { ...this.cookieOptions(), expires });
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.get<string>('COOKIE_SECURE', 'false') === 'true',
      sameSite: 'lax' as const,
      path: '/v1/auth',
    };
  }

  private publicSession<T extends { refreshToken: string; refreshExpiresAt: Date }>(result: T) {
    const { refreshToken: _refreshToken, refreshExpiresAt: _refreshExpiresAt, ...publicResult } = result;
    return publicResult;
  }
}

