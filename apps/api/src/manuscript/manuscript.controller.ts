import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { RequestUser } from '../common/request-user';
import { CreateNodeDto } from './dto/create-node.dto';
import { ReorderScenesDto } from './dto/reorder-scenes.dto';
import { RestoreRevisionDto, SaveDraftDto } from './dto/save-draft.dto';
import { UpdateScenePlanDto } from './dto/update-plan.dto';
import { ManuscriptService } from './manuscript.service';

@ApiTags('manuscript')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class ManuscriptController {
  constructor(private readonly manuscript: ManuscriptService) {}

  @Get('projects/:projectId/manuscript-tree')
  tree(@Param('projectId', new ParseUUIDPipe()) projectId: string, @CurrentUser() user: RequestUser) {
    return this.manuscript.tree(projectId, user.id);
  }

  @Post('projects/:projectId/manuscript-nodes')
  createNode(@Param('projectId', new ParseUUIDPipe()) projectId: string, @Body() dto: CreateNodeDto, @CurrentUser() user: RequestUser, @Req() request: Request & { requestId?: string }) {
    return this.manuscript.createNode(projectId, dto, user.id, request.requestId);
  }

  @Patch('scenes/:sceneId/plan')
  updatePlan(@Param('sceneId', new ParseUUIDPipe()) sceneId: string, @Body() dto: UpdateScenePlanDto, @CurrentUser() user: RequestUser) {
    return this.manuscript.updatePlan(sceneId, dto, user.id);
  }

  @Post('chapters/:chapterId/scene-order')
  reorder(@Param('chapterId', new ParseUUIDPipe()) chapterId: string, @Body() dto: ReorderScenesDto, @CurrentUser() user: RequestUser) {
    return this.manuscript.reorderScenes(chapterId, dto, user.id);
  }

  @Get('scenes/:sceneId/document')
  document(@Param('sceneId', new ParseUUIDPipe()) sceneId: string, @CurrentUser() user: RequestUser) {
    return this.manuscript.document(sceneId, user.id);
  }

  @Put('scenes/:sceneId/draft')
  saveDraft(@Param('sceneId', new ParseUUIDPipe()) sceneId: string, @Body() dto: SaveDraftDto, @Headers('idempotency-key') idempotencyKey: string | undefined, @CurrentUser() user: RequestUser, @Req() request: Request & { requestId?: string }) {
    return this.manuscript.saveDraft(sceneId, dto, idempotencyKey, user.id, request.requestId);
  }

  @Get('scenes/:sceneId/revisions')
  revisions(@Param('sceneId', new ParseUUIDPipe()) sceneId: string, @CurrentUser() user: RequestUser) {
    return this.manuscript.revisions(sceneId, user.id);
  }

  @Post('scenes/:sceneId/restore')
  restore(@Param('sceneId', new ParseUUIDPipe()) sceneId: string, @Body() dto: RestoreRevisionDto, @Headers('idempotency-key') idempotencyKey: string | undefined, @CurrentUser() user: RequestUser) {
    return this.manuscript.restore(sceneId, dto, idempotencyKey, user.id);
  }
}

