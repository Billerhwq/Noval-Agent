import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { RequestUser } from '../common/request-user';
import { CreateProjectDto } from './dto/create-project.dto';
import { ProjectsService } from './projects.service';
import { UpdateWorkPositionDto } from './dto/update-work-position.dto';

@ApiTags('projects')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.projects.listForUser(user.id);
  }

  @Get(':id')
  get(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: RequestUser) {
    return this.projects.getForUser(id, user.id);
  }

  @Post()
  create(@Body() dto: CreateProjectDto, @CurrentUser() user: RequestUser, @Req() request: Request & { requestId?: string }) {
    return this.projects.create(dto, user.id, request.requestId);
  }

  @Get(':id/dashboard')
  dashboard(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: RequestUser) {
    return this.projects.dashboard(id, user.id);
  }

  @Post(':id/work-position')
  updateWorkPosition(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateWorkPositionDto, @CurrentUser() user: RequestUser) {
    return this.projects.updateWorkPosition(id, dto.sceneId, user.id);
  }
}
