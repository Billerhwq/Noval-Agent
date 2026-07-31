import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ProjectsModule } from '../projects/projects.module';
import { StoryController } from './story.controller';
import { StoryService } from './story.service';

@Module({ imports: [AuthModule, ProjectsModule], controllers: [StoryController], providers: [StoryService] })
export class StoryModule {}

