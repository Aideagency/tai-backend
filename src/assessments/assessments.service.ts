import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AssessmentEntity } from 'src/database/entities/assessment.entity';
import { AssessmentResultEntity } from 'src/database/entities/assessment-result.entity';
import { AssessmentRepository } from 'src/repository/assessments/assessment.repository';
import { AssessmentResultRepository } from 'src/repository/assessments/assessment-result.repository';
import { OnboardingRepository } from 'src/repository/onboarding/onboarding.repository';
import { CourseAccessRepository } from 'src/repository/resourses/course-access.repository';
import {
  AssessmentAnswers,
  InvalidAnswersError,
  scoreAssessment,
} from './assessment-scoring';

const resultView = (result: AssessmentResultEntity | undefined) =>
  result ? { completedAt: result.createdAt, scores: result.scores } : null;

@Injectable()
export class AssessmentsService {
  constructor(
    private readonly assessmentRepo: AssessmentRepository,
    private readonly resultRepo: AssessmentResultRepository,
    private readonly onboardingRepo: OnboardingRepository,
    private readonly accessRepo: CourseAccessRepository,
  ) {}

  async listMine(userId: number, courseId?: number) {
    const assessments = courseId
      ? await this.assessmentRepo.listPublishedForCourse(courseId)
      : await this.assessmentRepo.listPublishedForLifeStage(
          (await this.onboardingRepo.findForUser(userId))?.lifeStage ?? null,
        );
    const latest = await this.resultRepo.latestForUser(
      userId,
      assessments.map((assessment) => assessment.id),
    );
    return {
      assessments: assessments.map((assessment) => ({
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        questionCount: assessment.questions.length,
        latestResult: resultView(latest.get(assessment.id)),
      })),
    };
  }

  async getOne(userId: number, id: number) {
    const assessment = await this.findAvailable(userId, id);
    const latest = await this.resultRepo.latestForUser(userId, [id]);
    return {
      assessment: {
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        courseId: assessment.courseId,
        dimensions: assessment.dimensions,
        questions: assessment.questions,
      },
      latestResult: resultView(latest.get(id)),
    };
  }

  async submit(userId: number, id: number, answers: AssessmentAnswers) {
    const assessment = await this.findAvailable(userId, id);
    let scores;
    try {
      scores = scoreAssessment(
        assessment.dimensions,
        assessment.questions,
        answers,
      );
    } catch (error) {
      if (error instanceof InvalidAnswersError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
    const result = await this.resultRepo.record({
      userId,
      assessmentId: id,
      answers,
      scores,
    });
    return { result: resultView(result) };
  }

  private async findAvailable(
    userId: number,
    id: number,
  ): Promise<AssessmentEntity> {
    const assessment = await this.assessmentRepo.findPublished(id);
    if (!assessment) throw new NotFoundException('Assessment not found');

    if (assessment.courseId) {
      const enrolled = await this.accessRepo.hasActiveAccess(
        userId,
        assessment.courseId,
      );
      if (!enrolled) {
        throw new ForbiddenException('Enrol in the course to take its quiz');
      }
      return assessment;
    }

    if (assessment.lifeStage) {
      const onboarding = await this.onboardingRepo.findForUser(userId);
      if (onboarding?.lifeStage !== assessment.lifeStage) {
        throw new NotFoundException('Assessment not found');
      }
    }
    return assessment;
  }
}
