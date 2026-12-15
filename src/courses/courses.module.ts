import { forwardRef, Module } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';
import { CommonModule } from 'src/common/common.module';
import { RepositoryModule } from 'src/repository/repository.module';
import { AdminCoursesController } from './admin-courses.controller';
import { AdminCoursesService } from './admin-courses.service';
import { PaymentModule } from 'src/payment/payment.module';
import { CourseProgressService } from './course-progress.service';
import { CourseCertificatesService } from './course-certificates.service';
import { CertificatesController } from './certificates.controller';

@Module({
  providers: [
    CoursesService,
    AdminCoursesService,
    CourseProgressService,
    CourseCertificatesService,
  ],
  controllers: [
    CoursesController,
    AdminCoursesController,
    CertificatesController,
  ],
  imports: [CommonModule, RepositoryModule, forwardRef(() => PaymentModule)],
  exports: [CoursesService, AdminCoursesService, CourseProgressService],
})
export class CoursesModule {}
