import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ProjectsModule } from '../projects/projects.module';
import { ManuscriptController } from './manuscript.controller';
import { ManuscriptService } from './manuscript.service';

@Module({ imports: [AuthModule, ProjectsModule], controllers: [ManuscriptController], providers: [ManuscriptService] })
export class ManuscriptModule {}

