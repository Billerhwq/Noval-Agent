import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { RequestUser } from '../common/request-user';
import { CreateEntityDto, UpdateEntityDto } from './dto/entity.dto';
import { CreateThreadDto, UpdateThreadDto } from './dto/thread.dto';
import { StoryService } from './story.service';

@ApiTags('story')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class StoryController {
  constructor(private readonly story: StoryService) {}

  @Get('projects/:projectId/entities')
  listEntities(@Param('projectId', new ParseUUIDPipe()) projectId: string, @CurrentUser() user: RequestUser) {
    return this.story.listEntities(projectId, user.id);
  }

  @Post('projects/:projectId/entities')
  createEntity(@Param('projectId', new ParseUUIDPipe()) projectId: string, @Body() dto: CreateEntityDto, @CurrentUser() user: RequestUser) {
    return this.story.createEntity(projectId, dto, user.id);
  }

  @Patch('entities/:id')
  updateEntity(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateEntityDto, @CurrentUser() user: RequestUser) {
    return this.story.updateEntity(id, dto, user.id);
  }

  @Delete('entities/:id')
  @HttpCode(204)
  async archiveEntity(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: RequestUser) {
    await this.story.archiveEntity(id, user.id);
  }

  @Get('projects/:projectId/threads')
  listThreads(@Param('projectId', new ParseUUIDPipe()) projectId: string, @CurrentUser() user: RequestUser) {
    return this.story.listThreads(projectId, user.id);
  }

  @Post('projects/:projectId/threads')
  createThread(@Param('projectId', new ParseUUIDPipe()) projectId: string, @Body() dto: CreateThreadDto, @CurrentUser() user: RequestUser) {
    return this.story.createThread(projectId, dto, user.id);
  }

  @Patch('threads/:id')
  updateThread(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateThreadDto, @CurrentUser() user: RequestUser) {
    return this.story.updateThread(id, dto, user.id);
  }

  @Delete('threads/:id')
  @HttpCode(204)
  async archiveThread(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: RequestUser) {
    await this.story.archiveThread(id, user.id);
  }
}

