import { Module } from '@nestjs/common';
import { CoursesModule } from 'src/courses/courses.module';
import { RepositoryModule } from 'src/repository/repository.module';
import { LearningPathAdminController } from './learning-path-admin.controller';
import { LearningPathAdminService } from './learning-path-admin.service';
import { LearningPathController } from './learning-path.controller';
import { LearningPathService } from './learning-path.service';

@Module({
  imports: [RepositoryModule, CoursesModule],
  controllers: [LearningPathController, LearningPathAdminController],
  providers: [LearningPathService, LearningPathAdminService],
  exports: [LearningPathAdminService],
})
export class LearningPathModule {}
