import { Module } from '@nestjs/common';
import { AdminViewsController } from './admin-views.controller';
import { AdminAuthModule } from 'src/admin/auth/admin-auth.module';
import { AdminModule } from 'src/admin/admin.module';
import { AdminViewsService } from './admin-views-service';
import { EventModule } from 'src/event/event.module';
import { ChallengesModule } from 'src/challenges/challenges.module';
import { CounsellingModule } from 'src/counselling/counselling.module';
import { BooksModule } from 'src/books/books.module';
import { CoursesModule } from 'src/courses/courses.module';
import { NuggetsModule } from 'src/nuggets/nuggets.module';
import { LearningPathModule } from 'src/learning-path/learning-path.module';
import { AppContentModule } from 'src/app-content/app-content.module';
import { PreferencesModule } from 'src/preferences/preferences.module';

@Module({
  imports: [
    AdminAuthModule,
    AdminModule,
    EventModule,
    ChallengesModule,
    CounsellingModule,
    BooksModule,
    CoursesModule,
    NuggetsModule,
    LearningPathModule,
    AppContentModule,
    PreferencesModule,
  ],
  controllers: [AdminViewsController],
  providers: [AdminViewsService],
  exports: [AdminViewsService],
})
export class AdminViewsModule {}
