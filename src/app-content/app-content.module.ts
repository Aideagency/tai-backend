import { Module } from '@nestjs/common';
import { RepositoryModule } from 'src/repository/repository.module';
import {
  AdminAppContentController,
  AppContentController,
} from './app-content.controller';
import { AppContentService } from './app-content.service';

@Module({
  imports: [RepositoryModule],
  controllers: [AppContentController, AdminAppContentController],
  providers: [AppContentService],
  exports: [AppContentService],
})
export class AppContentModule {}
