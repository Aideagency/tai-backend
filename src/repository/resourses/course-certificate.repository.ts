import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { CourseCertificateEntity } from 'src/database/entities/course-certificate.entity';

@Injectable()
export class CourseCertificateRepository extends BaseRepository<
  CourseCertificateEntity,
  Repository<CourseCertificateEntity>
> {
  protected logger = new Logger(CourseCertificateRepository.name);

  constructor(
    @InjectRepository(CourseCertificateEntity)
    repo: Repository<CourseCertificateEntity>,
  ) {
    super(repo);
  }

  async issueOnce(
    userId: number,
    courseId: number,
  ): Promise<CourseCertificateEntity> {
    await this.repository
      .createQueryBuilder()
      .insert()
      .values({ userId, courseId, code: randomUUID() })
      .orIgnore()
      .execute();
    return this.repository.findOneOrFail({ where: { userId, courseId } });
  }

  async findByCode(code: string): Promise<CourseCertificateEntity | null> {
    return this.repository.findOne({
      where: { code },
      relations: { user: true, course: true },
    });
  }
}
