import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CourseStatus } from 'src/database/entities/user-course-progress.entity';
import { CourseCertificateRepository } from 'src/repository/resourses/course-certificate.repository';
import { CourseRepository } from 'src/repository/resourses/course.repository';
import { UserCourseProgressRepository } from 'src/repository/resourses/user-course-progress.repository';

export interface CertificatePage {
  learnerName: string;
  courseTitle: string;
  issuedOn: string;
  code: string;
}

@Injectable()
export class CourseCertificatesService {
  constructor(
    private readonly courseRepo: CourseRepository,
    private readonly progressRepo: UserCourseProgressRepository,
    private readonly certificateRepo: CourseCertificateRepository,
  ) {}

  /** Issues the caller's certificate for a finished course, once, and returns its public link. */
  async issue(userId: number, courseId: number, origin: string) {
    const course = await this.courseRepo.findById(courseId);
    if (!course?.issuesCertificate) {
      throw new NotFoundException('This course does not issue a certificate');
    }
    const progress = await this.progressRepo.findRow(userId, courseId);
    if (progress?.status !== CourseStatus.COMPLETED) {
      throw new ForbiddenException(
        'Finish every lesson to get your certificate',
      );
    }
    const certificate = await this.certificateRepo.issueOnce(userId, courseId);
    return {
      certificate: {
        code: certificate.code,
        issuedAt: certificate.createdAt,
        url: `${origin}/certificates/${certificate.code}`,
      },
    };
  }

  /** Looks up a certificate by its unguessable code for the public certificate page. */
  async page(code: string): Promise<CertificatePage> {
    const certificate = await this.certificateRepo.findByCode(code);
    if (!certificate) throw new NotFoundException('Certificate not found');
    return {
      learnerName:
        `${certificate.user.first_name} ${certificate.user.last_name}`.trim(),
      courseTitle: certificate.course.title,
      issuedOn: certificate.createdAt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      code: certificate.code,
    };
  }
}
